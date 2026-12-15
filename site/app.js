import { hasEditorAccess } from './account.js';
import { isPublishedCover, readEntries, readEntry, toStory } from './content.js';
import { dreamDrawDo, serveDreamDrawDo } from './dream-draw-do.js';
import { handleStudio } from './editor.js';
import { splitEvents } from './events.js';
import { sendGuide } from './guides.js';
import { escapeHtml as h, htmlResponse } from './html.js';
import { aboutPage, eventPage, eventsPage, homePage, journalPage, layout, servicePage, storyPage } from './render.js';
import { robotsFile, sitemapFile } from './seo.js';
import { journalEntries, journalEntry } from './publication-sync.js';

function messagePage(title, message, status, link = '', isEditor = false) {
  return htmlResponse(layout({
    title: `${title} | Anastasia Bohn`,
    isEditor,
    content: `<section class="wrap section-space"><h1>${h(title)}</h1><p class="page-deck">${h(message)}</p>${link}</section>`,
  }), status);
}

function notFound(isEditor = false) {
  return messagePage('Page not found', 'Try the menu above to find the page you’re looking for.', 404, '', isEditor);
}

async function media(request, env, key, isEditor) {
  if (!/^[0-9a-f-]{36}$/.test(key) || !env.BUCKET) return new Response(null, { status: 404 });
  // Authorization is checked even on conditional GETs, so a withdrawn cover
  // does not remain publicly available from a shared or browser cache.
  if (!isEditor && !(await isPublishedCover(env.DB, key))) {
    return new Response(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } });
  }
  const object = await env.BUCKET.get(key);
  if (!object) return new Response(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } });
  const headers = {
    'Content-Type': object.httpMetadata?.contentType ?? 'application/octet-stream',
    'Cache-Control': isEditor ? 'private, no-store' : 'private, no-cache, must-revalidate',
    'X-Content-Type-Options': 'nosniff',
  };
  // Stored cover keys are unique and immutable. A public visitor can reuse
  // the decoded image only after the server checks that it is still published.
  if (!isEditor) {
    const etag = `"${key}"`;
    headers.ETag = etag;
    if (request.headers.get('If-None-Match')?.split(',').map(value => value.trim())
      .some(value => value === etag || value === 'W/' + etag || value === '*')) {
      await object.body?.cancel?.().catch(() => {});
      return new Response(null, { status: 304, headers });
    }
  }
  if (request.method === 'HEAD') {
    await object.body?.cancel?.().catch(() => {});
    return new Response(null, { headers });
  }
  return new Response(object.body, { headers });
}

async function publishedStories(db) {
  return (await journalEntries(db, readEntries)).filter(entry => entry.status === 'published').map(toStory);
}

async function activeListings(db) {
  return (await readEntries(db, 'listing')).filter(entry => entry.status === 'active').map(entry => entry.content);
}

async function publishedEvents(db) {
  const entries = await readEntries(db, 'event');
  const events = entries.filter(entry => entry.status === 'published' && entry.slug !== dreamDrawDo.slug)
    .map(({ content, slug }) => ({ ...content, slug }));
  return splitEvents([...events, dreamDrawDo]);
}

const chatGPTEditor = {
  instruction: 'Use the ChatGPT account that owns this website.',
  label: 'Sign in with ChatGPT',
  denied: 'Open the editor using the ChatGPT account that owns this site.',
};

export async function serveSite(request, env, user, signInPath, guideAssets = {}, editor = chatGPTEditor) {
  const url = new URL(request.url);
  const segments = url.pathname.split('/').filter(Boolean);
  const [section, slug] = segments;
  const isEditor = hasEditorAccess(env, user);
  const origin = env.AB_SITE_ORIGIN;
  const seo = origin ? { origin, indexable: env.AB_SITE_INDEXABLE === true && url.origin === origin } : null;
  const pageSeo = path => seo && { ...seo, path };

  try {
    if (section === 'studio') {
      if (!user) {
        return messagePage('Sign in to the site editor', editor.instruction, 401,
          `<p class="page-deck"><a class="button button-primary" href="${h(signInPath)}" target="_top">${h(editor.label)}</a></p>`);
      }
      if (!isEditor) return messagePage('Editor access is for the site owner', editor.denied, 403);
      if (request.method === 'POST' && request.headers.get('origin') !== url.origin) {
        return messagePage('Open the site editor to save', 'Open the editor directly and submit your edit again.', 403, '', true);
      }
      return (await handleStudio(request, url, env, segments.slice(1))) ?? notFound(true);
    }
    if (section === 'guides' && segments.length === 2) {
      return (await sendGuide(request, url, env.DB, slug, guideAssets[slug])) ?? notFound(isEditor);
    }
    if (section === 'media' && slug && segments.length === 2 && ['GET', 'HEAD'].includes(request.method)) {
      return await media(request, env, slug, isEditor);
    }
    if (section === 'events' && slug === dreamDrawDo.slug && segments.length === 2) {
      return await serveDreamDrawDo(request, url, env.DB, isEditor, seo);
    }
    if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } });

    if (url.pathname === '/robots.txt') return robotsFile(seo);
    if (url.pathname === '/sitemap.xml' && seo) {
      const [stories, events] = await Promise.all([publishedStories(env.DB), publishedEvents(env.DB)]);
      return sitemapFile(origin, stories, [...events.upcoming, ...events.past]);
    }
    if (segments.length === 0) {
      const [buy, sell, stories, listings, events] = await Promise.all([
        readEntry(env.DB, 'page', 'buy'),
        readEntry(env.DB, 'page', 'sell'),
        publishedStories(env.DB),
        activeListings(env.DB),
        publishedEvents(env.DB),
      ]);
      return htmlResponse(homePage({ buy: buy.content, sell: sell.content }, stories, isEditor, listings, events.upcoming[0], pageSeo('/')));
    }
    if (section === 'about' && segments.length === 1) {
      return htmlResponse(aboutPage(isEditor, pageSeo('/about/')));
    }
    if (segments.length === 1 && (section === 'buy' || section === 'sell')) {
      const [page, listings] = await Promise.all([
        readEntry(env.DB, 'page', section), section === 'buy' ? activeListings(env.DB) : [],
      ]);
      return htmlResponse(servicePage(page.content, section, listings, isEditor, pageSeo(`/${section}/`)));
    }
    if (section === 'live-here' && segments.length === 1) {
      return htmlResponse(journalPage(await publishedStories(env.DB), isEditor, pageSeo('/live-here/')));
    }
    if (section === 'live-here' && segments.length === 2) {
      const story = await journalEntry(env.DB, slug);
      if (story?.status === 'published') {
        return htmlResponse(storyPage(toStory(story), isEditor, '', pageSeo(`/live-here/${encodeURIComponent(story.slug)}/`)));
      }
    }
    if (section === 'events' && segments.length === 1) {
      return htmlResponse(eventsPage(await publishedEvents(env.DB), isEditor, pageSeo('/events/')));
    }
    if (section === 'events' && segments.length === 2) {
      const entry = await readEntry(env.DB, 'event', slug);
      if (entry?.status === 'published') {
        return htmlResponse(eventPage(entry.content, isEditor, '', pageSeo(`/events/${encodeURIComponent(entry.slug)}/`)));
      }
    }
    return notFound(isEditor);
  } catch (error) {
    console.error('Site page failed', error);
    return messagePage('The page is temporarily unavailable', 'Refresh the page in a moment.', 503, '', isEditor);
  }
}
