import { linkUrl, readEntry } from './content.js';

const publicKey = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEKYN51DIyCYNml87lm8UOgAbdQaKjgLCvUlUjf5w90jI2m8nISovD5p4DiANdB8JbQhbpZITgbhHggLuFb2nxWA==';
const kind = 'connector-story';
const keyPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const mimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
const partSize = 1024 * 1024;
const bodyLimit = 1600000;
const response = status => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

function bytes(value) {
  return Uint8Array.from(atob(value), character => character.charCodeAt(0));
}

async function verified(request, verificationKey = publicKey) {
  const signature = request.headers.get('X-Live-Here-Signature');
  if (!signature || signature.length > 100 || Number(request.headers.get('content-length')) > bodyLimit) return null;
  const body = await request.text();
  if (body.length > bodyLimit) return null;
  try {
    const key = await crypto.subtle.importKey('spki', bytes(verificationKey),
      { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, bytes(signature), new TextEncoder().encode(body))) return null;
    const data = JSON.parse(body);
    if (data.version !== 1 || !Number.isSafeInteger(data.issuedAt) || Math.abs(Date.now() - data.issuedAt) > 300000) return null;
    return data;
  } catch {
    return null;
  }
}

function validImportedImage(image, coverKey) {
  try {
    return image?.src === `/media/${coverKey}/` &&
      typeof image.alt === 'string' && image.alt.length > 0 &&
      typeof image.sourceUrl === 'string' && linkUrl(image.sourceUrl).startsWith('https://') &&
      image.webOptimized === true &&
      [image.width, image.height].every(value => Number.isInteger(value) && value >= 1 && value <= 1600) &&
      Number.isInteger(image.originalBytes) && image.originalBytes > 0 && image.originalBytes <= 16 * 1024 * 1024 &&
      Number.isInteger(image.storedBytes) && image.storedBytes > 0 && image.storedBytes <= partSize;
  } catch { return false; }
}

async function importedCoverResponse(data, importer) {
  if (typeof importer !== 'function') return response(503);
  if (typeof data.url !== 'string' || data.url.length > 1800) return response(400);
  try {
    const photo = await importer(data.url);
    if (!photo?.bytes || !Number.isInteger(photo.bytes.length) || photo.bytes.length < 1 ||
        photo.bytes.length > partSize || !mimeTypes.includes(photo.mime)) throw new Error('Invalid optimized photo');
    return new Response(photo.bytes, { headers: {
      'Content-Type': photo.mime,
      'Content-Length': String(photo.bytes.length),
      'X-Live-Here-Image-Width': String(photo.width),
      'X-Live-Here-Image-Height': String(photo.height),
      'X-Live-Here-Original-Bytes': String(photo.originalBytes),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    } });
  } catch (error) {
    // Only the importer's bounded, safe error messages leave the receiver.
    const known = error?.name === 'CoverImportError' && [413, 422, 502, 504].includes(error.status);
    if (!known) console.error('Live Here cover import failed');
    return Response.json({ error: known ? error.message : 'The cover could not be imported. Please try again.' }, {
      status: known ? error.status : 503, headers: { 'Cache-Control': 'no-store' },
    });
  }
}

function validContent(content, coverKey) {
  if (!content || !['title', 'description', 'location', 'topic', 'text'].every(key => typeof content[key] === 'string') ||
      !content.title || !content.description || !content.text || !Array.isArray(content.sources)) return false;
  try {
    if (!content.sources.every(source => Array.isArray(source) && typeof source[0] === 'string' && linkUrl(source[1]))) return false;
    if (content.image) {
      if (typeof content.image.alt !== 'string') return false;
      if (coverKey) {
        if (content.image.src !== `/media/${coverKey}/`) return false;
        if (Object.hasOwn(content.image, 'sourceUrl') && !validImportedImage(content.image, coverKey)) return false;
      } else if (content.image.file) {
        if (!/^[a-z0-9-]+\.(?:webp|jpg|jpeg|png)$/.test(content.image.file) || content.image.src) return false;
      } else if (!linkUrl(content.image.src).startsWith('https://')) return false;
    } else if (coverKey) return false;
    if (content.credit && typeof content.credit === 'object') {
      if (content.credit.source) linkUrl(content.credit.source);
      if (content.credit.licenseUrl) linkUrl(content.credit.licenseUrl);
    }
    return true;
  } catch { return false; }
}

async function storePart(env, data) {
  const { key, index } = data;
  if (!keyPattern.test(key) || !Number.isInteger(index) || index < 0 || index >= 8 ||
      typeof data.data !== 'string' || data.data.length > Math.ceil(partSize / 3) * 4) return response(400);
  const part = bytes(data.data);
  if (!part.length || part.length > partSize) return response(400);
  if (!await env.BUCKET.get(key)) {
    await env.BUCKET.put(`${key}.part.${index}`, part, { httpMetadata: { contentType: 'application/octet-stream' } });
  }
  return response(204);
}

async function storeCover(env, cover) {
  const { key, parts, length, mime } = cover;
  if (!keyPattern.test(key) || !Number.isInteger(length) || length <= 0 || length > 8 * partSize ||
      parts !== Math.ceil(length / partSize) || !mimeTypes.includes(mime)) throw new Error('Invalid publication cover.');
  if (await env.BUCKET.get(key)) return;
  const photo = new Uint8Array(length);
  for (let index = 0; index < parts; index += 1) {
    const part = await env.BUCKET.get(`${key}.part.${index}`);
    if (!part) throw new Error('Publication cover part is missing.');
    const data = new Uint8Array(await new Response(part.body).arrayBuffer());
    const remaining = length - index * partSize;
    if (data.length !== Math.min(remaining, partSize)) throw new Error('Incorrect publication cover length.');
    photo.set(data, index * partSize);
  }
  if (cover.sha256 !== undefined) {
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', photo)),
      value => value.toString(16).padStart(2, '0')).join('');
    if (!/^[0-9a-f]{64}$/.test(cover.sha256) || digest !== cover.sha256) throw new Error('Incorrect publication cover checksum.');
  }
  await env.BUCKET.put(key, photo, { httpMetadata: { contentType: mime } });
  await Promise.all(Array.from({ length: parts }, (_, index) =>
    env.BUCKET.delete(`${key}.part.${index}`).catch(() => {})));
}

// A media repair at the same revision may only replace the exact previously
// approved remote photograph with its stored copy. It cannot alter text,
// credits, sources, status, dates, or the editorial revision.
async function repairSameRevisionCover(env, current, content, cover) {
  const key = cover?.key;
  if (!key || !content?.image) return response(204);
  if (current.status !== 'published') return response(409);
  if (current.cover_key) {
    if (current.cover_key !== key || current.content.image?.src !== `/media/${key}/`) return response(409);
    await storeCover(env, cover);
    return response(204);
  }
  const image = content.image;
  const oldImage = current.content.image;
  if (!validImportedImage(image, key) || image.storedBytes !== cover.length ||
      oldImage?.src !== image.sourceUrl || oldImage.alt !== image.alt || oldImage.file) return response(409);
  await storeCover(env, cover);
  const next = { ...current.content, image: {
    ...oldImage, src: image.src, sourceUrl: image.sourceUrl, alt: oldImage.alt,
    width: image.width, height: image.height, webOptimized: true,
    originalBytes: image.originalBytes, storedBytes: image.storedBytes,
  } };
  const result = await env.DB.prepare(`UPDATE site_entries SET content = ?, cover_key = ?
    WHERE kind = ? AND slug = ? AND revision = ? AND status = 'published' AND cover_key IS NULL`)
    .bind(JSON.stringify(next), key, kind, current.slug, current.revision).run();
  if (!result.success) throw new Error('Cover repair write failed.');
  if (result.meta.changes === 1) return response(204);
  const latest = await readEntry(env.DB, kind, current.slug);
  return response(latest?.revision > current.revision || latest?.cover_key === key ? 204 : 409);
}

export async function receivePublication(request, env, options = {}) {
  if (request.method !== 'POST') return response(405);
  const data = await verified(request, options.verificationKey ?? publicKey);
  if (!data) return response(403);
  try {
    if (data.type === 'cover-import') return await importedCoverResponse(data, options.importCover);
    if (data.type === 'photo-part') return await storePart(env, data);
    const { slug, revision, status, content, updated_at, published_at, cover } = data;
    if (data.type !== 'story' || typeof slug !== 'string' || !slugPattern.test(slug) || slug.length > 82 ||
        !Number.isSafeInteger(revision) || revision < 1 || !['published', 'draft'].includes(status) ||
        typeof updated_at !== 'string' || !Number.isFinite(Date.parse(updated_at))) return response(400);
    const published = status === 'published';
    const coverKey = published ? cover?.key ?? null : null;
    if (published && (!Number.isFinite(Date.parse(published_at)) || !validContent(content, coverKey))) return response(400);
    const current = await readEntry(env.DB, kind, slug);
    if (current && current.revision > revision) return response(204);
    if (current && current.revision === revision) {
      return published && coverKey
        ? await repairSameRevisionCover(env, current, content, cover)
        : response(204);
    }
    if (coverKey && content.image?.webOptimized && content.image.storedBytes !== cover.length) return response(400);
    if (coverKey) await storeCover(env, cover);
    const result = await env.DB.prepare(`INSERT INTO site_entries
      (kind, slug, status, content, revision, cover_key, created_at, updated_at, published_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(kind, slug) DO UPDATE SET status = excluded.status, content = excluded.content,
        revision = excluded.revision, cover_key = excluded.cover_key, updated_at = excluded.updated_at,
        published_at = excluded.published_at
      WHERE site_entries.revision < excluded.revision`)
      .bind(kind, slug, status, published ? JSON.stringify(content) : '{}', revision, coverKey,
        updated_at, updated_at, published ? published_at : null).run();
    if (!result.success) throw new Error('Publication write failed.');
    return response(204);
  } catch (error) {
    console.error('Live Here publication delivery failed', error);
    return response(503);
  }
}

export async function journalEntry(db, slug) {
  const [local, mirrored] = await Promise.all([readEntry(db, 'story', slug), readEntry(db, kind, slug)]);
  return local?.revision > 0 ? local : mirrored ?? local;
}

export async function journalEntries(db, readEntries) {
  const [local, mirrored] = await Promise.all([readEntries(db, 'story'), readEntries(db, kind)]);
  const entries = new Map(local.map(entry => [entry.slug, entry]));
  for (const entry of mirrored) {
    if (!(entries.get(entry.slug)?.revision > 0)) entries.set(entry.slug, entry);
  }
  return Array.from(entries.values()).sort((a, b) =>
    (Date.parse(b.published_at || b.updated_at) || 0) - (Date.parse(a.published_at || a.updated_at) || 0));
}
