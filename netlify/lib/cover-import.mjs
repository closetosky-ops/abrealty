// Server-side importer for licensed cover photos. Only the signed editorial
// receiver calls this module. No draft record or image is persisted here.
import { lookup } from 'node:dns/promises';
import https from 'node:https';
import { isIP } from 'node:net';
import ipaddr from 'ipaddr.js';
import sharp from 'sharp';

export const MAX_ORIGINAL_BYTES = 16 * 1024 * 1024;
export const MAX_COVER_BYTES = 1024 * 1024;
const MAX_EDGE = 1600;
const MAX_PIXELS = 32_000_000;
const TRANSFER_TIMEOUT_MS = 13_000;
const MIME_FORMAT = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp' };
const REDIRECTS = new Set([301, 302, 303, 307, 308]);

export class CoverImportError extends Error {
  constructor(message, status = 422) {
    super(message);
    this.name = 'CoverImportError';
    this.status = status;
  }
}

function invalidUrl() {
  return new CoverImportError('Use a direct public HTTPS URL for a licensed JPG, PNG, or WebP photograph.');
}

export function publicPhotoUrl(value) {
  if (typeof value !== 'string' || value.length > 1800) throw invalidUrl();
  let url;
  try { url = new URL(value); } catch { throw invalidUrl(); }
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      isIP(host) || host.includes(':') || !host.includes('.') ||
      /(?:^|\.)(?:localhost|local|internal|test|invalid|onion|home\.arpa)$/.test(host)) throw invalidUrl();
  url.hash = '';
  return url;
}

const deniedV4 = ['192.0.0.0/24', '192.88.99.0/24', '198.18.0.0/15']
  .map(cidr => ipaddr.parseCIDR(cidr));
const globalV6 = ipaddr.parseCIDR('2000::/3');
const deniedV6 = ['2001::/23', '2001:db8::/32', '2002::/16', '3fff::/20']
  .map(cidr => ipaddr.parseCIDR(cidr));

export function publicAddress(value) {
  try {
    const address = ipaddr.parse(value);
    if (address.range() !== 'unicast') return false;
    if (address.kind() === 'ipv4') return !deniedV4.some(cidr => address.match(cidr));
    return address.match(globalV6) && !deniedV6.some(cidr => address.match(cidr));
  } catch { return false; }
}

function remaining(deadline) {
  const ms = deadline - Date.now();
  if (ms <= 0) throw new CoverImportError('The photo source took too long to respond. Try again or choose another licensed file.', 504);
  return ms;
}

async function resolvePublic(url, deadline, resolve = lookup) {
  let timer;
  try {
    const records = await Promise.race([
      resolve(url.hostname, { all: true, verbatim: true }),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new CoverImportError('The photo source did not respond in time.', 504)), remaining(deadline));
      }),
    ]);
    if (!Array.isArray(records) || !records.length ||
        records.some(record => ![4, 6].includes(record.family) || !publicAddress(record.address))) {
      throw invalidUrl();
    }
    // Pin one checked public DNS answer to the actual TLS connection; never
    // resolve the host a second time during the request. Prefer IPv4 when offered.
    return records.find(record => record.family === 4) ?? records[0];
  } catch (error) {
    if (error instanceof CoverImportError) throw error;
    throw new CoverImportError('The photo host could not be reached. Check the original image URL.', 502);
  } finally { clearTimeout(timer); }
}

function directRequest(url, address, deadline) {
  return new Promise((resolve, reject) => {
    const signal = AbortSignal.timeout(remaining(deadline));
    const req = https.request(url, {
      method: 'GET',
      signal,
      agent: false,
      autoSelectFamily: false,
      family: address.family,
      lookup: (_host, options, callback) => {
        if (options?.all) callback(null, [address]);
        else callback(null, address.address, address.family);
      },
      headers: {
        'User-Agent': 'LiveHereEditorial/1.0 (https://abohnrealty.com/; licensed cover photo importer)',
        Accept: 'image/jpeg,image/png,image/webp,application/octet-stream;q=0.5',
        'Accept-Encoding': 'identity',
      },
    }, res => {
      const status = res.statusCode;
      if (REDIRECTS.has(status)) {
        const location = res.headers.location;
        res.destroy();
        if (!location) return reject(new CoverImportError('The photo source returned an invalid redirect.'));
        return resolve({ location });
      }
      if (status !== 200) {
        res.destroy();
        return reject(new CoverImportError('The photo source did not provide an accessible image (HTTP ' + status + '). Use a working licensed file.', 422));
      }
      const mime = String(res.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (!mime || (!Object.hasOwn(MIME_FORMAT, mime) && mime !== 'application/octet-stream') ||
          (res.headers['content-encoding'] && res.headers['content-encoding'] !== 'identity')) {
        res.destroy();
        return reject(new CoverImportError('The photo URL must return a direct JPG, PNG, or WebP image, not a web page.'));
      }
      const length = Number(res.headers['content-length']);
      if (Number.isFinite(length) && length > MAX_ORIGINAL_BYTES) {
        res.destroy();
        return reject(new CoverImportError('The original photo is over 16 MB. Use a smaller licensed version.', 413));
      }
      const chunks = [];
      let received = 0;
      res.on('data', chunk => {
        received += chunk.length;
        if (received > MAX_ORIGINAL_BYTES) {
          reject(new CoverImportError('The original photo is over 16 MB. Use a smaller licensed version.', 413));
          res.destroy();
        } else chunks.push(chunk);
      });
      res.on('end', () => resolve({ bytes: Buffer.concat(chunks), mime }));
      res.on('error', reject);
      res.on('aborted', () => reject(new CoverImportError('The photo download ended early. Try again.', 502)));
    });
    req.on('error', error => reject(error instanceof CoverImportError ? error :
      new CoverImportError(signal.aborted ? 'The photo source took too long to respond.' : 'The photo source could not be downloaded.', signal.aborted ? 504 : 502)));
    req.end();
  });
}

// Expose dependency injection only to in-process tests, not request parameters.
export async function downloadPublicPhoto(value, { resolve = lookup, request = directRequest } = {}) {
  const deadline = Date.now() + TRANSFER_TIMEOUT_MS;
  let url = publicPhotoUrl(value);
  for (let count = 0; count <= 3; count += 1) {
    const address = await resolvePublic(url, deadline, resolve);
    const result = await request(url, address, deadline);
    if (!result.location) return result;
    if (count === 3) throw new CoverImportError('The photo URL has too many redirects.');
    try { url = publicPhotoUrl(new URL(result.location, url).href); }
    catch { throw invalidUrl(); }
  }
  throw new CoverImportError('The photo URL has too many redirects.');
}

function signature(bytes) {
  if (bytes.length >= 4 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'jpeg';
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  if (bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

export async function optimizePhoto(input, mime) {
  const bytes = Buffer.from(input);
  if (!bytes.length || bytes.length > MAX_ORIGINAL_BYTES) {
    throw new CoverImportError('Choose a nonempty original image under 16 MB.', 413);
  }
  const format = signature(bytes);
  if (!format || (mime !== 'application/octet-stream' && MIME_FORMAT[mime] !== format)) {
    throw new CoverImportError('The photo file is invalid or is not a supported JPG, PNG, or WebP image.');
  }
  const options = { failOn: 'error', limitInputPixels: MAX_PIXELS, pages: 1 };
  try {
    const metadata = await sharp(bytes, options).metadata();
    if (metadata.format !== format || !metadata.width || !metadata.height ||
        metadata.width * metadata.height > MAX_PIXELS || (metadata.pages ?? 1) !== 1) {
      throw new CoverImportError('Choose a single still photograph under 32 megapixels.');
    }
    // Preserve the full composition, honor camera orientation, and never enlarge.
    // JPEG works on old and new browsers; preserve transparency with WebP.
    const alpha = Boolean(metadata.hasAlpha);
    const target = Math.min(MAX_COVER_BYTES, Math.max(64 * 1024, bytes.length));
    let smallest = null;
    for (const [edge, quality] of [[MAX_EDGE, 84], [MAX_EDGE, 76], [1400, 72], [1200, 65]]) {
      let pipeline = sharp(bytes, options).autoOrient()
        .resize({ width: edge, height: edge, fit: 'inside', withoutEnlargement: true })
        .toColourspace(metadata.space === 'b-w' && !alpha ? 'b-w' : 'srgb');
      pipeline = alpha ? pipeline.webp({ quality, effort: 3 }) : pipeline.jpeg({ quality, progressive: true, mozjpeg: true });
      // Strip unnecessary EXIF/GPS metadata in the web copy; attribution remains
      // in the story's original credit and source records.
      const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });
      const result = {
        bytes: data, mime: alpha ? 'image/webp' : 'image/jpeg',
        width: info.width, height: info.height, originalBytes: bytes.length,
      };
      if (data.length <= target) return result;
      if (!smallest || data.length < smallest.bytes.length) smallest = result;
    }
    if (smallest?.bytes.length <= MAX_COVER_BYTES) return smallest;
    throw new CoverImportError('The photo could not be reduced to a suitable web file. Choose a smaller licensed version.', 413);
  } catch (error) {
    if (error instanceof CoverImportError) throw error;
    throw new CoverImportError('The source file could not be decoded as a valid still photograph.');
  }
}

export async function importLicensedCover(url) {
  const { bytes, mime } = await downloadPublicPhoto(url);
  return optimizePhoto(bytes, mime);
}
