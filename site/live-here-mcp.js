import { hasEditorAccess } from './account.js';
import {
  EditError, linkUrl, readEntries, readEntry, saveEntry,
  storyContent, storyLimits, storySourceText, validateStoryForPublication,
} from './content.js';

const slugPattern = '^[a-z0-9]+(?:-[a-z0-9]+)*$';
const storySelector = {
  slug: { type: 'string', description: 'Stable story URL name.', pattern: slugPattern, maxLength: 82 },
};
const expectedRevision = {
  type: 'integer', minimum: 0, description: 'Revision from the editor tools. Use 0 for a new draft.',
};
const editableFields = {
  title: 'Story title.',
  description: 'Short description for the journal card.',
  topic: 'Story topic.',
  location: 'Place covered by the story.',
  text: 'Article text with blank lines between paragraphs and ## for section headings.',
};
const listFilter = ['all', 'draft', 'published'];

const tools = [
  {
    name: 'list_live_here_stories',
    description: 'List this owner’s Live Here stories and drafts with their status, revision, and links.',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: listFilter },
        limit: { type: 'integer', minimum: 1, maximum: 50 },
      },
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'get_live_here_story',
    description: 'Read a saved Live Here story, including the draft preview link, text, sources, and photo credit.',
    inputSchema: { type: 'object', properties: storySelector, required: ['slug'] },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'save_live_here_draft',
    description: 'Create or update a private Live Here draft. Share its preview link with the owner for review. Fields you omit on an edit retain their saved values.',
    inputSchema: {
      type: 'object',
      properties: {
        ...storySelector,
        expected_revision: expectedRevision,
        ...Object.fromEntries(Object.entries(editableFields).map(([name, description]) => [
          name, { type: 'string', description, maxLength: storyLimits[name] },
        ])),
        source_text: {
          type: 'string', maxLength: storyLimits.sourceText,
          description: 'One source per line in the format Author or outlet | full source URL. Include the original photo page when using a linked cover.',
        },
        cover: {
          type: 'object',
          description: 'A photo you have permission to use, with a stable public image URL. Omit to keep the saved cover.',
          properties: {
            url: { type: 'string', maxLength: 1800, description: 'Public HTTPS URL of the image file.' },
            alt: { type: 'string', maxLength: storyLimits.alt, description: 'Short description of the photo.' },
            credit: { type: 'string', maxLength: storyLimits.credit, description: 'Photographer, source, and license where applicable.' },
          },
          required: ['url', 'alt', 'credit'],
        },
      },
      required: ['slug', 'expected_revision'],
    },
    annotations: { destructiveHint: false },
  },
  {
    name: 'publish_reviewed_live_here_story',
    description: 'Publish the exact saved draft revision the owner reviewed. Use only when the owner explicitly asks you to publish that reviewed draft.',
    inputSchema: {
      type: 'object',
      properties: {
        ...storySelector,
        expected_revision: { ...expectedRevision, minimum: 1, description: 'Exact revision the owner reviewed.' },
      },
      required: ['slug', 'expected_revision'],
    },
    annotations: { destructiveHint: false },
  },
];

function storySummary(entry, origin) {
  const { slug, status, revision, content } = entry;
  const editorPath = `/studio/stories/${slug}/`;
  return {
    slug, status, revision, title: content.title,
    editor_url: new URL(editorPath, origin).href,
    ...(status === 'draft'
      ? { preview_url: new URL(`${editorPath}preview/`, origin).href }
      : { story_url: new URL(`/live-here/${slug}/`, origin).href }),
  };
}

function checkedText(value, limit, label) {
  if (typeof value !== 'string' || value.trim().length > limit) {
    throw new EditError(`${label} must be text with up to ${limit} characters.`);
  }
  return value.trim();
}

function coverFrom(cover) {
  if (!cover || typeof cover !== 'object' || Array.isArray(cover)) throw new EditError('Provide the photo URL, description and credit.');
  const src = linkUrl(checkedText(cover.url, 1800, 'Photo URL'));
  if (!src.startsWith('https://')) throw new EditError('Use a public HTTPS photo URL.');
  const alt = checkedText(cover.alt, storyLimits.alt, 'Image description');
  const credit = checkedText(cover.credit, storyLimits.credit, 'Photo credit');
  if (!alt || !credit) throw new EditError('Add the photo description and credit.');
  return { image: { src, alt }, credit };
}

async function runTool(name, args, env, origin) {
  if (name === 'list_live_here_stories') {
    const { status = 'all', limit = 20 } = args;
    if (!listFilter.includes(status) || !Number.isInteger(limit) || limit < 1 || limit > 50) {
      throw new EditError('Choose a story status and a limit from 1 to 50.');
    }
    const entries = (await readEntries(env.DB, 'story')).filter(entry => status === 'all' || entry.status === status);
    return { count: entries.length, stories: entries.slice(0, limit).map(entry => storySummary(entry, origin)) };
  }
  if (typeof args.slug !== 'string' || args.slug.length > 82 || args.slug === 'new' || !new RegExp(slugPattern, 'u').test(args.slug)) {
    throw new EditError('Use a story URL name made of lowercase letters, numbers and hyphens.');
  }
  const { slug, expected_revision: expected } = args;
  const entry = await readEntry(env.DB, 'story', slug);
  if (name === 'get_live_here_story') {
    if (!entry) throw new EditError('That Live Here story could not be found.', 404);
    const { description, location, topic, text, sources, image, credit } = entry.content;
    return { ...storySummary(entry, origin), description, location, topic, text, sources, image, credit };
  }
  if (!Number.isSafeInteger(expected) || expected < 0) throw new EditError('Provide the saved story’s revision.');

  if (name === 'publish_reviewed_live_here_story') {
    if (!entry) throw new EditError('That Live Here draft could not be found.', 404);
    if (entry.status === 'published') throw new EditError('That story is already published.', 409);
    if (entry.revision !== expected) {
      throw new EditError('The draft changed since review. Open its preview again before publishing.', 409);
    }
    validateStoryForPublication(entry.content);
    if (!entry.content.sources?.length) throw new EditError('Add the story’s source links before publishing from chat.');
    if (entry.content.image && !entry.content.credit) throw new EditError('Add the photo credit before publishing from chat.');
    await saveEntry(env, entry, 'published', entry.content, entry.cover_key ?? null);
    return storySummary({ ...entry, status: 'published', revision: expected + 1 }, origin);
  }

  if (entry?.status === 'published') throw new EditError('That story is published. Open Site editor to edit it or move it to drafts.', 409);
  const previous = entry ?? { kind: 'story', slug, revision: 0, content: {} };
  if (previous.revision !== expected) throw new EditError('The draft changed. Read its saved revision before editing it again.', 409);
  const values = Object.fromEntries(Object.keys(editableFields).map(key => [
    key, Object.hasOwn(args, key) ? checkedText(args[key], storyLimits[key], key) : previous.content[key] ?? '',
  ]));
  values.sourceText = Object.hasOwn(args, 'source_text')
    ? checkedText(args.source_text, storyLimits.sourceText, 'Sources')
    : storySourceText(previous.content.sources);
  const content = {
    ...previous.content,
    ...storyContent(values, 'draft'),
    ...(Object.hasOwn(args, 'cover') ? coverFrom(args.cover) : {}),
  };
  const coverKey = Object.hasOwn(args, 'cover') ? null : previous.cover_key ?? null;
  await saveEntry(env, previous, 'draft', content, coverKey);
  return storySummary({ ...previous, status: 'draft', content, revision: expected + 1 }, origin);
}

function rpcResponse(id, value) {
  return Response.json({ jsonrpc: '2.0', id, ...value }, { headers: { 'Cache-Control': 'no-store' } });
}

function toolResult(text, isError = false) {
  return { content: [{ type: 'text', text }], ...(isError ? { isError: true } : {}) };
}

export async function handleLiveHereMcp(request, env) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  const maxBytes = 512 * 1024;
  if (Number(request.headers.get('content-length')) > maxBytes) return new Response(null, { status: 413 });

  let message;
  try {
    const body = await request.text();
    if (body.length > maxBytes) return new Response(null, { status: 413 });
    message = JSON.parse(body);
  } catch {
    return rpcResponse(null, { error: { code: -32700, message: 'Invalid JSON.' } });
  }
  const { id = null, method, params } = message ?? {};
  if (message?.jsonrpc !== '2.0' || typeof method !== 'string'
      || (id !== null && typeof id !== 'number' && typeof id !== 'string')) {
    return rpcResponse(null, { error: { code: -32600, message: 'Invalid request.' } });
  }
  if (method === 'server/discover') {
    return rpcResponse(id, { result: { supportedVersions: ['2026-07-28'], capabilities: { tools: {} } } });
  }
  if (method === 'tools/list') return rpcResponse(id, { result: { tools } });
  if (method !== 'tools/call') {
    return rpcResponse(id, { error: { code: -32601, message: 'Method not found.' } });
  }

  // Sites verifies and injects the caller’s identity for requests to /mcp.
  const user = {
    userId: request.headers.get('oai-authenticated-user-id'),
    email: request.headers.get('oai-authenticated-user-email'),
  };
  if (!hasEditorAccess(env, user)) {
    return rpcResponse(id, { result: toolResult('Sign in with the account that owns this website to use Live Here tools.', true) });
  }
  const { name, arguments: args = {} } = params ?? {};
  if (!tools.some(tool => tool.name === name) || !args || typeof args !== 'object' || Array.isArray(args)) {
    return rpcResponse(id, { error: { code: -32602, message: 'Invalid tool name or arguments.' } });
  }
  try {
    const result = await runTool(name, args, env, new URL(request.url).origin);
    return rpcResponse(id, { result: toolResult(JSON.stringify(result)) });
  } catch (error) {
    if (error instanceof EditError) return rpcResponse(id, { result: toolResult(error.message, true) });
    console.error('Live Here tool failed', error);
    return rpcResponse(id, { result: toolResult('The change could not be confirmed. Check Site editor before trying again.', true) });
  }
}
