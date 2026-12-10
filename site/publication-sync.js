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

async function verified(request) {
  const signature = request.headers.get('X-Live-Here-Signature');
  if (!signature || signature.length > 100 || Number(request.headers.get('content-length')) > bodyLimit) return null;
  const body = await request.text();
  if (body.length > bodyLimit) return null;
  try {
    const key = await crypto.subtle.importKey('spki', bytes(publicKey),
      { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, bytes(signature), new TextEncoder().encode(body))) return null;
    const data = JSON.parse(body);
    if (data.version !== 1 || !Number.isSafeInteger(data.issuedAt) || Math.abs(Date.now() - data.issuedAt) > 300000) return null;
    return data;
  } catch {
    return null;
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
  await env.BUCKET.put(key, photo, { httpMetadata: { contentType: mime } });
  await Promise.all(Array.from({ length: parts }, (_, index) =>
    env.BUCKET.delete(`${key}.part.${index}`).catch(() => {})));
}

export async function receivePublication(request, env) {
  if (request.method !== 'POST') return response(405);
  const data = await verified(request);
  if (!data) return response(403);
  try {
    if (data.type === 'photo-part') return await storePart(env, data);
    const { slug, revision, status, content, updated_at, published_at, cover } = data;
    if (data.type !== 'story' || typeof slug !== 'string' || !slugPattern.test(slug) || slug.length > 82 ||
        !Number.isSafeInteger(revision) || revision < 1 || !['published', 'draft'].includes(status) ||
        typeof updated_at !== 'string' || !Number.isFinite(Date.parse(updated_at))) return response(400);
    const published = status === 'published';
    const coverKey = published ? cover?.key ?? null : null;
    if (published && (!Number.isFinite(Date.parse(published_at)) || !validContent(content, coverKey))) return response(400);
    const current = await readEntry(env.DB, kind, slug);
    if (current && current.revision >= revision) return response(204);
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
