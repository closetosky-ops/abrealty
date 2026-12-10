import { articleBody } from './html.js';
import { initialServices, initialStories } from './render.js';

const recordColumns = 'kind, slug, status, content, revision, cover_key, created_at, updated_at, published_at';
export const storyLimits = { title: 180, description: 420, topic: 90, location: 110, text: 40000, sourceText: 6000, alt: 180, credit: 250 };
const seedStories = new Map(initialStories.map(({ slug, body, ...content }) => [slug, {
  kind: 'story', slug, status: 'published', revision: 0,
  content: {
    ...content,
    text: body.trim().split('\n').map(line => line.trim()
      .replace(/^<h2>(.*?)<\/h2>$/, '## $1')
      .replace(/^<p>(.*?)<\/p>$/, '$1')).join('\n\n'),
  },
}]));

// Keep approved, licensed photographs on our own domain. Keys are the original
// reviewed source URLs; the stored story and its source/credit fields stay intact.
// Add only approved public photos, with the original image saved in public/assets/.
const hostedStoryCovers = new Map([
  ['https://upload.wikimedia.org/wikipedia/commons/9/94/Court_of_Honor_1893_World_Fair.jpeg', '/assets/live-here-court-of-honor-1893.jpg'],
]);

export class EditError extends Error {
  constructor(message, status = 422) {
    super(message);
    this.status = status;
  }
}

export function linkUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new EditError('Use a full web address beginning with https:// or http://.');
  }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
    throw new EditError('Use a public web address beginning with https:// or http://.');
  }
  return url.href;
}

export function storySourceText(sources) {
  return sources?.map(([label, url]) => `${label} | ${url}`).join('\n') ?? '';
}

export function validateStoryForPublication({ text, description }) {
  if (!text || !description) throw new EditError('Add the story and a short description before publishing.');
}

export function storyContent({ title, description, location, topic, text, sourceText }, status) {
  if (!title) throw new EditError('Enter a title.');
  if (status === 'published') validateStoryForPublication({ text, description });
  const sources = sourceText.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
    const divider = line.indexOf('|');
    const url = linkUrl(divider < 0 ? line : line.slice(divider + 1).trim());
    const label = divider < 0 ? '' : line.slice(0, divider).trim();
    return [label || new URL(url).hostname, url];
  });
  return { title, description, location, topic, text, sources };
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function eventContent(values, status) {
  const { title, description, category, startDate, endDate, startTime, location, beneficiary, rsvpUrl, details, recap, galleryUrl } = values;
  if (status === 'published' && (!description || !startDate)) {
    throw new EditError('Add a short description and an event date before publishing.');
  }
  if ((startDate && !validDate(startDate)) || (endDate && !validDate(endDate))) {
    throw new EditError('Enter valid dates for the event.');
  }
  if (endDate && (!startDate || endDate < startDate)) {
    throw new EditError('Choose an end date on or after the event date.');
  }
  if (startTime && (!startDate || !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime))) {
    throw new EditError('Set an event date and a valid start time.');
  }
  return {
    title, description, category, startDate, endDate, startTime, location, beneficiary, details, recap,
    rsvpUrl: rsvpUrl ? linkUrl(rsvpUrl) : '',
    galleryUrl: galleryUrl ? linkUrl(galleryUrl) : '',
  };
}

function decode(row) {
  return { ...row, content: JSON.parse(row.content) };
}

function seed(kind, slug) {
  if (kind === 'story') return seedStories.get(slug) ?? null;
  if (kind === 'page' && Object.hasOwn(initialServices, slug)) {
    return { kind, slug, status: 'published', revision: 0, content: initialServices[slug] };
  }
  return null;
}

export async function readEntry(db, kind, slug) {
  const row = await db.prepare(`SELECT ${recordColumns} FROM site_entries WHERE kind = ? AND slug = ?`)
    .bind(kind, slug).first();
  return row ? decode(row) : seed(kind, slug);
}

export async function readEntries(db, kind) {
  const { results } = await db.prepare(`SELECT ${recordColumns} FROM site_entries WHERE kind = ?
    ORDER BY COALESCE(published_at, updated_at) DESC, slug`).bind(kind).all();
  const entries = results.map(decode);
  if (kind === 'story') {
    const stored = new Set(entries.map(entry => entry.slug));
    entries.push(...Array.from(seedStories.values()).filter(entry => !stored.has(entry.slug)));
  }
  return entries;
}

export function toStory(entry) {
  const image = entry.content.image;
  const localCover = entry.status === 'published' ? hostedStoryCovers.get(image?.src) : undefined;
  return {
    ...entry.content,
    ...(localCover ? { image: { ...image, src: localCover } } : {}),
    slug: entry.slug,
    body: articleBody(entry.content.text),
    publishedAt: entry.published_at,
    updatedAt: entry.updated_at,
  };
}

export async function saveEntry(env, previous, status, content, coverKey, uploadedCover = null) {
  const { DB: db, BUCKET: bucket } = env;
  const { kind, slug, revision } = previous;
  const now = new Date().toISOString();
  const publishedAt = (kind === 'story' || kind === 'event') && status === 'published' ? previous.published_at || now : null;
  const data = JSON.stringify(content);
  const query = revision === 0
    ? db.prepare(`INSERT INTO site_entries
        (kind, slug, status, content, revision, cover_key, created_at, updated_at, published_at)
        VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?) ON CONFLICT(kind, slug) DO NOTHING`)
      .bind(kind, slug, status, data, coverKey, now, now, publishedAt)
    : db.prepare(`UPDATE site_entries SET status = ?, content = ?, revision = revision + 1,
        cover_key = ?, updated_at = ?, published_at = ? WHERE kind = ? AND slug = ? AND revision = ?`)
      .bind(status, data, coverKey, now, publishedAt, kind, slug, revision);
  try {
    const result = await query.run();
    if (!result.success) throw new Error('Site content write failed');
    if (result.meta.changes !== 1) throw new EditError('This item was updated on another device. Copy your edits before reloading the editor.', 409);
  } catch (error) {
    if (uploadedCover && error instanceof EditError) await bucket.delete(uploadedCover).catch(() => {});
    throw error;
  }
  if (bucket && previous.cover_key && previous.cover_key !== coverKey) {
    await bucket.delete(previous.cover_key).catch(() => {});
  }
}

export async function isPublishedCover(db, key) {
  const entry = await db.prepare(`SELECT 1 AS visible FROM site_entries WHERE cover_key = ?
    AND ((kind IN ('story', 'event', 'connector-story') AND status = 'published') OR (kind = 'listing' AND status = 'active')) LIMIT 1`)
    .bind(key).first();
  return Boolean(entry);
}

function detectImage(bytes) {
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
  const begins = (signature, offset = 0) => Array.from(signature).every((byte, index) => bytes[index + offset] === byte);
  if (begins([137, 80, 78, 71, 13, 10, 26, 10])) return 'image/png';
  if (begins([82, 73, 70, 70]) && begins([87, 69, 66, 80], 8)) return 'image/webp';
  throw new EditError('Choose a JPG, PNG, or WebP image.');
}

export const defaultPhotoLimit = 8 * 1024 * 1024;

export async function uploadCover(bucket, file, alt, photoLimit = defaultPhotoLimit) {
  if (file.size > photoLimit) throw new EditError(`Choose an image under ${photoLimit / (1024 * 1024)} MB.`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = detectImage(bytes);
  const coverKey = crypto.randomUUID();
  await bucket.put(coverKey, bytes, { httpMetadata: { contentType } });
  return { coverKey, image: { src: `/media/${coverKey}/`, alt } };
}
