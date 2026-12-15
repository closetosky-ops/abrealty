import { escapeHtml as h } from './html.js';

const siteName = 'Anastasia Bohn';
const publicPages = ['/', '/buy/', '/sell/', '/about/', '/live-here/', '/events/'];

export function siteOrigin(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash) {
      return url.origin;
    }
  } catch {
    return '';
  }
  return '';
}

export function seoHead(title, description, seo) {
  const robots = seo?.indexable ? 'index, follow, max-image-preview:large' : 'noindex, nofollow';
  const tags = [`<meta name="robots" content="${robots}">`];
  if (!seo) return tags[0];

  const url = new URL(seo.path, seo.origin).href;
  const imagePath = seo.image?.src || (seo.image?.file ? `/assets/${seo.image.file}` : '');
  const image = imagePath && URL.canParse(imagePath, seo.origin) ? new URL(imagePath, seo.origin) : null;
  const photoUrl = image?.protocol === 'https:' ? image.href : '';
  tags.push(
    `<link rel="canonical" href="${h(url)}">`,
    `<meta property="og:type" content="${seo.article ? 'article' : 'website'}">`,
    `<meta property="og:site_name" content="${siteName}">`,
    `<meta property="og:title" content="${h(title)}">`,
    `<meta property="og:description" content="${h(description)}">`,
    `<meta property="og:url" content="${h(url)}">`,
  );
  if (seo.alternates) {
    for (const [language, path] of Object.entries(seo.alternates)) {
      tags.push(`<link rel="alternate" hreflang="${h(language)}" href="${h(new URL(path, seo.origin).href)}">`);
    }
  }
  if (photoUrl) {
    tags.push(
      `<meta property="og:image" content="${h(photoUrl)}">`,
      `<meta property="og:image:alt" content="${h(seo.image.alt)}">`,
      '<meta name="twitter:card" content="summary_large_image">',
    );
  }

  let data;
  if (seo.article) {
    const { title: headline, publishedAt, updatedAt } = seo.article;
    data = {
      '@type': 'Article',
      headline,
      description,
      mainEntityOfPage: url,
      author: { '@type': 'Person', name: siteName, url: new URL('/about/', seo.origin).href },
      ...(photoUrl ? { image: photoUrl } : {}),
      ...(publishedAt ? { datePublished: publishedAt } : {}),
      ...(publishedAt && updatedAt ? { dateModified: updatedAt } : {}),
    };
  } else if (seo.path === '/') {
    data = { '@type': 'WebSite', name: siteName, url };
  }
  if (data) {
    const json = JSON.stringify({ '@context': 'https://schema.org', ...data }).replaceAll('<', '\\u003c');
    tags.push(`<script type="application/ld+json">${json}</script>`);
  }
  return tags.join('\n  ');
}

export function robotsFile(seo) {
  const sitemap = seo?.indexable ? `\nSitemap: ${seo.origin}/sitemap.xml\n` : '';
  return new Response(`User-agent: *\nAllow: /\n${sitemap}`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export function sitemapFile(origin, stories, events) {
  const paths = [
    ...publicPages,
    ...stories.map(({ slug }) => `/live-here/${encodeURIComponent(slug)}/`),
    ...events.map(({ slug }) => `/events/${encodeURIComponent(slug)}/`),
  ];
  const urls = paths.map(path => `  <url><loc>${h(new URL(path, origin).href)}</loc></url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
