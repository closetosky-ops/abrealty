import { EditError, defaultPhotoLimit, eventContent, linkUrl, readEntries, readEntry, saveEntry, storyContent, storyLimits, storySourceText, toStory, uploadCover } from './content.js';
import { dreamDrawDo } from './dream-draw-do.js';
import { eventLimits, formatEventDate } from './events.js';
import { getGuide } from './guides.js';
import { escapeHtml as h, htmlResponse, seeOther } from './html.js';
import { eventPage, layout, storyPage } from './render.js';

const collections = {
  story: {
    singular: 'story', heading: 'Live Here stories', indexPath: '/studio/', editPath: '/studio/stories/',
    publicPath: '/live-here/', backLabel: 'All stories', empty: 'Start with a new story.',
  },
  listing: {
    singular: 'listing', heading: 'Listings', indexPath: '/studio/listings/', editPath: '/studio/listings/',
    backLabel: 'All listings', empty: 'Add a home when you’re ready to feature it.',
    help: 'Homes marked For sale appear on the Buy page. The two most recently updated also appear on the homepage.',
  },
  event: {
    singular: 'event', heading: 'Events', indexPath: '/studio/events/', editPath: '/studio/events/',
    publicPath: '/events/', backLabel: 'All events', empty: 'Start with a draft or publish an event once you have a date.',
    help: 'Publish upcoming events and edit the same page later to add a recap or photos.',
  },
};

const collectionTabs = new Map([['stories', 'story'], ['listings', 'listing'], ['events', 'event']]);

const tabs = [
  ['story', 'Live Here stories', '/studio/'],
  ['buy', 'Buy', '/studio/buy/'],
  ['sell', 'Sell', '/studio/sell/'],
  ['listing', 'Listings', '/studio/listings/'],
  ['event', 'Events', '/studio/events/'],
  ['guide-requests', 'Guide requests', '/studio/guide-requests/'],
];
const statusLabels = { draft: 'Draft', published: 'Published', hidden: 'Draft', active: 'For sale', sold: 'Sold' };
const notices = { draft: 'Draft saved.', published: 'Story published.', event: 'Event published.', page: 'Page updated.', listing: 'Listing saved.' };
const listingLimits = { title: 150, location: 150, price: 70, description: 1200, url: 1200, alt: 180 };
const photoCreditLimits = { creditSource: 1200, creditLicense: 80, creditLicenseUrl: 1200, creditChanges: 180 };
const pageLimits = {
  label: 45, title: 140, description: 620, teaser: 350, link: 45,
  step1Title: 110, step1Copy: 900, step2Title: 110, step2Copy: 900, step3Title: 110, step3Copy: 900,
};
const requestDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Chicago' });
const requestsPerPage = 25;

function studio(selected, title, content, status = 200) {
  const links = tabs.map(([key, label, href]) => `<a href="${href}"${key === selected ? ' aria-current="location"' : ''}>${label}</a>`).join(' ');
  return htmlResponse(layout({
    title: `${title} | Site editor`,
    studio: true,
    isEditor: true,
    content: `<section class="wrap studio" aria-labelledby="studio-title">
      <div class="studio-heading"><h1 id="studio-title">Site editor</h1><a class="text-link" href="/">View website</a></div>
      <nav class="studio-tabs" aria-label="Site editor sections">${links}</nav>
      ${content}
    </section>`,
  }), status);
}

function banner(message, error = false) {
  if (!message) return '';
  return `<p class="studio-notice${error ? ' studio-error' : ''}" role="${error ? 'alert' : 'status'}">${h(message)}</p>`;
}

function field(label, key, values, options = {}) {
  const { max, required, rows, type = 'text', help } = options;
  const value = h(values[key]);
  const maxlength = type !== 'date' && type !== 'time' && max ? ` maxlength="${max}"` : '';
  const args = `id="field-${key}" name="${key}"${maxlength}${required ? ' required' : ''}${help ? ` aria-describedby="help-${key}"` : ''}`;
  return `<div class="studio-field">
    <label for="field-${key}">${h(label)}</label>
    ${help ? `<p id="help-${key}" class="studio-help">${h(help)}</p>` : ''}
    ${rows ? `<textarea ${args} rows="${rows}">${value}</textarea>` : `<input ${args} type="${type}" value="${value}">`}
  </div>`;
}

function statusSelect(value) {
  const options = ['hidden', 'active', 'sold'].map(status => `<option value="${status}"${value === status ? ' selected' : ''}>${statusLabels[status]}</option>`).join('');
  return `<div class="studio-field">
    <label for="listing-status">Status</label>
    <span class="select-control"><select id="listing-status" name="status">${options}</select></span>
  </div>`;
}

function imageFields(entry, values, limits, photoLimit) {
  const image = entry.content.image;
  return `<fieldset><legend>${entry.kind === 'listing' ? 'Listing photo' : 'Cover photo'}</legend>
    ${image ? `<div class="studio-current-image"><img src="${h(image.src ?? `/assets/${image.file}`)}" alt="${h(image.alt)}" width="150">
      <label class="studio-checkbox"><input type="checkbox" name="removePhoto" value="1"${values.removePhoto ? ' checked' : ''}> Remove this photo</label></div>` : ''}
    <div class="studio-field"><label for="cover-photo">${image ? 'Replace photo' : 'Add photo'}</label>
      <p class="studio-help" id="upload-help">JPG, PNG, or WebP, up to ${photoLimit / (1024 * 1024)} MB.</p>
      <input id="cover-photo" name="cover" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="upload-help">
    </div>
    ${field('Image description', 'alt', values, {max: limits.alt, help: 'Describe the photo for readers who use a screen reader.'})}
    ${limits.credit ? `
      ${field('Photographer or credit', 'credit', values, {max: limits.credit, help: 'Credit the creator and include the original link and reuse terms for licensed photos.'})}
      ${field('Original photo link', 'creditSource', values, {max: photoCreditLimits.creditSource, type: 'url'})}
      <div class="studio-grid">
        ${field('Photo license', 'creditLicense', values, {max: photoCreditLimits.creditLicense})}
        ${field('License link', 'creditLicenseUrl', values, {max: photoCreditLimits.creditLicenseUrl, type: 'url'})}
      </div>
      ${field('Changes to the photo', 'creditChanges', values, {max: photoCreditLimits.creditChanges, help: 'For example, “Cropped” or “Resized”.'})}` : ''}
  </fieldset>`;
}

function listEntries(kind, entries, message) {
  const { heading, editPath, publicPath, singular, help, empty } = collections[kind];
  return studio(kind, heading, `${banner(message)}
    <div class="studio-row"><div><h2>${heading}</h2>
      ${help ? `<p>${help}</p>` : ''}</div>
      <div class="studio-actions">
        ${kind === 'event' ? '<a class="button button-outline" href="/studio/event-interest/">DREAM. DRAW. DO. signups</a>' : ''}
        <a class="button button-primary" href="${editPath}new/">New ${singular}</a>
      </div>
    </div>
    ${entries.length ? `<ul class="studio-list">${entries.map(entry => {
      const path = `${editPath}${h(entry.slug)}/`;
      const date = kind === 'event' && entry.content.startDate ? ` · ${formatEventDate(entry.content.startDate, true)}` : '';
      let viewLink = '';
      if (publicPath) {
        viewLink = entry.status === 'published'
          ? `<a class="text-link" href="${publicPath}${h(entry.slug)}/">View ${singular}</a>`
          : `<a class="text-link" href="${path}preview/" aria-label="Preview ${h(entry.content.title)}">Preview ${singular}</a>`;
      }
      return `<li>
        <div><h3><a href="${path}">${h(entry.content.title)}</a></h3>
          <p class="studio-status">${statusLabels[entry.status]}${date}</p></div>
        <div class="studio-actions">
          ${viewLink}
          <a class="button button-outline" href="${path}" aria-label="Edit ${h(entry.content.title)}">Edit</a>
        </div>
      </li>`;
    }).join('')}</ul>` : `<p class="studio-empty">${empty}</p>`}`);
}

function requestPage(url) {
  const requestedPage = Number(url.searchParams.get('page') ?? '1');
  return Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage < 1e10 ? requestedPage : 1;
}

function requestPagination(path, page, more, label) {
  const previous = page === 2 ? path : `${path}?page=${page - 1}`;
  return page > 1 || more ? `<nav class="studio-actions guide-pagination" aria-label="${h(label)}">
    ${page > 1 ? `<a class="button button-outline" href="${previous}">Newer requests</a>` : ''}
    ${more ? `<a class="button button-outline" href="${path}?page=${page + 1}">Older requests</a>` : ''}
  </nav>` : '';
}

async function listGuideRequests(db, url) {
  const page = requestPage(url);
  const { results } = await db.prepare(`SELECT email, guide, requested_at FROM guide_requests
    ORDER BY requested_at DESC, guide, email LIMIT ? OFFSET ?`).bind(requestsPerPage + 1, (page - 1) * requestsPerPage).all();

  return studio('guide-requests', 'Guide requests', `
    <div class="studio-row"><div><h2>Guide requests</h2><p>Email addresses from your Buy and Sell downloads.</p></div></div>
    ${results.length ? `<ul class="studio-list">${results.slice(0, requestsPerPage).map(request => `<li>
      <div><p class="guide-request-email">${h(request.email)}</p><p class="studio-status">${h(getGuide(request.guide)?.label ?? 'Checklist')}</p></div>
      <time class="studio-status" datetime="${h(request.requested_at)}">${h(requestDate.format(new Date(request.requested_at)))}</time>
    </li>`).join('')}</ul>` : '<p class="studio-empty">Guide requests will appear here.</p>'}
    ${requestPagination('/studio/guide-requests/', page, results.length > requestsPerPage, 'Guide request pages')}`);
}

async function listEventInterest(db, url) {
  const page = requestPage(url);
  const { results } = await db.prepare(`SELECT name, email, locale, requested_at FROM event_interest
    WHERE event_slug = ? ORDER BY requested_at DESC, email LIMIT ? OFFSET ?`)
    .bind(dreamDrawDo.slug, requestsPerPage + 1, (page - 1) * requestsPerPage).all();

  return studio('event', 'DREAM. DRAW. DO. signups', `
    <div class="studio-row">
      <div><h2>DREAM. DRAW. DO. signups</h2><p>Guests who asked to hear when tickets go on sale.</p></div>
      <a class="text-link" href="/studio/events/">Back to events</a>
    </div>
    ${results.length ? `<ul class="studio-list">${results.slice(0, requestsPerPage).map(signup => `<li>
      <div><h3>${h(signup.name)}</h3><p class="guide-request-email">${h(signup.email)}</p>
        <p class="studio-status">${signup.locale === 'uk' ? 'Ukrainian' : 'English'}</p></div>
      <time class="studio-status" datetime="${h(signup.requested_at)}">${h(requestDate.format(new Date(signup.requested_at)))}</time>
    </li>`).join('')}</ul>` : '<p class="studio-empty">Event signups will appear here.</p>'}
    ${requestPagination('/studio/event-interest/', page, results.length > requestsPerPage, 'Event signup pages')}`);
}

function entryValues(entry) {
  const data = entry.content;
  if (entry.kind === 'page') {
    const [first, second, third] = data.steps;
    return { ...data, step1Title: first[0], step1Copy: first[1], step2Title: second[0], step2Copy: second[1], step3Title: third[0], step3Copy: third[1] };
  }
  return {
    ...data,
    alt: data.image?.alt ?? '',
    credit: typeof data.credit === 'string' ? data.credit : data.credit?.name ?? '',
    creditSource: data.credit?.source ?? '',
    creditLicense: data.credit?.license ?? '',
    creditLicenseUrl: data.credit?.licenseUrl ?? '',
    creditChanges: data.credit?.changes ?? (data.credit?.source ? 'Resized' : ''),
    sourceText: storySourceText(data.sources),
    status: entry.status,
  };
}

function storyFields(entry, values, photoLimit) {
  return `${field('Title', 'title', values, {max: storyLimits.title, required: true})}
    ${field('Short description', 'description', values, {max: storyLimits.description, rows: 2, help: 'Summarize the story in a sentence or two for its Live Here card and search description.'})}
    <div class="studio-grid">
      ${field('Topic', 'topic', values, {max: storyLimits.topic})}
      ${field('Location', 'location', values, {max: storyLimits.location})}
    </div>
    ${field('Story', 'text', values, {max: storyLimits.text, rows: 15, help: 'Use a blank line between paragraphs. Start a heading with ## followed by a space.'})}
    ${field('Source links', 'sourceText', values, {max: storyLimits.sourceText, rows: 4, help: 'Add one source per line. Write the source name, a vertical bar, then the full web address.'})}
    ${imageFields(entry, values, storyLimits, photoLimit)}`;
}

function listingFields(entry, values, photoLimit) {
  return `${field('Listing title or street address', 'title', values, {max: listingLimits.title, required: true})}
    <div class="studio-grid">
      ${field('City or area', 'location', values, {max: listingLimits.location})}
      ${field('Asking price', 'price', values, {max: listingLimits.price})}
    </div>
    ${field('Description', 'description', values, {max: listingLimits.description, rows: 4})}
    ${field('Link to listing', 'url', values, {max: listingLimits.url, type: 'url'})}
    ${statusSelect(values.status)}
    ${imageFields(entry, values, listingLimits, photoLimit)}`;
}

function eventFields(entry, values, photoLimit) {
  return `${field('Event name', 'title', values, {max: eventLimits.title, required: true})}
    ${field('Short description', 'description', values, {max: eventLimits.description, rows: 2, help: 'Required to publish. This appears on the event card.'})}
    ${field('Category', 'category', values, {max: eventLimits.category, help: 'For example, Fundraiser, Holiday ball or Game night.'})}
    <fieldset><legend>Date and location</legend>
      <div class="studio-grid studio-date-grid">
        ${field('Event date', 'startDate', values, {type: 'date', help: 'Required to publish.'})}
        ${field('End date', 'endDate', values, {type: 'date', help: 'For multi-day events.'})}
      </div>
      ${field('Start time (Central Time)', 'startTime', values, {type: 'time'})}
      ${field('Venue, address or city', 'location', values, {max: eventLimits.location})}
    </fieldset>
    ${field('Charity or cause supported', 'beneficiary', values, {max: eventLimits.beneficiary})}
    ${field('RSVP link', 'rsvpUrl', values, {max: eventLimits.rsvpUrl, type: 'url', help: 'Visitors use this link to register.'})}
    ${field('Event details', 'details', values, {max: eventLimits.details, rows: 7, help: 'Use a blank line between paragraphs. Start a heading with ## followed by a space.'})}
    ${imageFields(entry, values, eventLimits, photoLimit)}
    <fieldset><legend>After the event</legend>
      ${field('Recap', 'recap', values, {max: eventLimits.recap, rows: 5, help: 'Appears when the event moves to Past events.'})}
      ${field('Photo gallery link', 'galleryUrl', values, {max: eventLimits.galleryUrl, type: 'url'})}
    </fieldset>`;
}

function pageFields(values) {
  return `<fieldset><legend>Introduction</legend>
    ${field('Page label', 'label', values, {max: pageLimits.label, required: true})}
    ${field('Headline', 'title', values, {max: pageLimits.title, required: true})}
    ${field('Introductory text', 'description', values, {max: pageLimits.description, rows: 3, required: true})}
    ${field('Homepage card text', 'teaser', values, {max: pageLimits.teaser, rows: 3, required: true})}
    ${field('Contact button text', 'link', values, {max: pageLimits.link, required: true})}
  </fieldset>
  <fieldset><legend>How we’ll work together</legend>${[1, 2, 3].map(step => {
    const title = `step${step}Title`;
    const copy = `step${step}Copy`;
    return `<div class="studio-step">
      ${field(`Step ${step} title`, title, values, {max: pageLimits[title], required: true})}
      ${field(`Step ${step} description`, copy, values, {max: pageLimits[copy], rows: 3, required: true})}
    </div>`;
  }).join('')}</fieldset>`;
}

function editorPage(entry, path, values, message, photoLimit, error = null) {
  const { kind, slug, status } = entry;
  const page = kind === 'page';
  const collection = collections[kind];
  const title = page ? `Edit ${slug === 'buy' ? 'Buy' : 'Sell'}` : `${slug === 'new' ? 'New' : 'Edit'} ${collection.singular}`;
  const back = page ? `/${slug}/` : collection.indexPath;
  const button = (label, action, primary = true) => `<button class="button ${primary ? 'button-primary' : 'button-outline'}" name="action" value="${action}" type="submit">${label}</button>`;
  const submit = collection?.publicPath
    ? status === 'published'
      ? button(`Update published ${collection.singular}`, 'publish') + button('Move to drafts', 'draft', false)
      : button('Save draft', 'draft') + button(`Publish ${collection.singular}`, 'publish', false)
    : button(page ? 'Save page' : 'Save listing', 'save');
  const fields = page ? pageFields(values) : { story: storyFields, listing: listingFields, event: eventFields }[kind](entry, values, photoLimit);
  return studio(page ? slug : kind, title, `
    <div class="studio-row"><h2>${title}</h2><div class="studio-actions">
      ${collection?.publicPath && slug !== 'new' && status === 'draft' ? `<a class="text-link" href="${h(path)}preview/">Preview ${collection.singular}</a>` : ''}
      <a class="text-link" href="${back}">${page ? 'View page' : collection.backLabel}</a>
    </div></div>
    ${banner(error?.message ?? message, Boolean(error))}
    <form class="studio-form" method="post" action="${h(path)}" ${page ? '' : 'enctype="multipart/form-data"'}>
      <input type="hidden" name="revision" value="${h(values.revision ?? entry.revision)}">
      ${fields}
      <div class="studio-actions">${submit}</div>
    </form>`, error?.status ?? 200);
}

function readFormValues(form, limits) {
  const getText = key => String(form.get(key) ?? '').trim();
  return {
    ...Object.fromEntries(Object.keys(limits).map(key => [key, getText(key)])),
    revision: getText('revision'),
    status: getText('status'),
    removePhoto: form.get('removePhoto') === '1',
  };
}

function contentFrom(kind, values, action) {
  const { title, description, location } = values;
  if (!title) throw new EditError('Enter a title.');
  if (kind === 'story' || kind === 'event') {
    if (!['publish', 'draft'].includes(action)) throw new EditError(`Choose Save draft or Publish ${kind}.`);
    const status = action === 'publish' ? 'published' : 'draft';
    const data = kind === 'story' ? storyContent(values, status) : eventContent(values, status);
    return { status, data };
  }
  if (kind === 'listing') {
    if (!['hidden', 'active', 'sold'].includes(values.status)) throw new EditError('Choose a listing status.');
    if (values.status === 'active' && (!location || !values.price)) throw new EditError('Add the area and asking price before marking a home For sale.');
    return { status: values.status, data: { title, description, location, price: values.price, url: values.url ? linkUrl(values.url) : '' } };
  }
  if (Object.keys(pageLimits).some(key => !values[key])) throw new EditError('Complete each field before saving the page.');
  return { status: 'published', data: {
    label: values.label, title, description, teaser: values.teaser, link: values.link,
    steps: [1, 2, 3].map(step => [values[`step${step}Title`], values[`step${step}Copy`]]),
  } };
}

async function availableSlug(db, kind, title) {
  if (kind === 'listing') return crypto.randomUUID();
  const suffix = crypto.randomUUID().slice(0, 8);
  const base = title.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').slice(0, 72).replace(/^-+|-+$/g, '');
  if (!base || base === 'new') return `${kind}-${suffix}`;
  if (kind === 'event' && base === dreamDrawDo.slug) return `${base}-${suffix}`;
  return await readEntry(db, kind, base) ? `${base}-${suffix}` : base;
}

function photoCredit(values) {
  const { credit: name, creditSource, creditLicense: license, creditLicenseUrl, creditChanges: changes } = values;
  if (!creditSource && !license && !creditLicenseUrl && !changes) return name || null;
  return {
    name,
    source: creditSource ? linkUrl(creditSource) : '',
    license,
    licenseUrl: creditLicenseUrl ? linkUrl(creditLicenseUrl) : '',
    changes,
  };
}

async function saveFromForm(env, entry, path, form, values, limits) {
  if (String(entry.revision) !== values.revision) {
    throw new EditError('This item was updated on another device. Copy your edits before reloading the editor.', 409);
  }
  if (Object.entries(limits).some(([key, max]) => values[key].length > max)) {
    throw new EditError('One of the fields is over its character limit. Shorten it and try again.');
  }
  const { kind } = entry;
  const { status, data } = contentFrom(kind, values, form.get('action'));
  const slug = entry.slug === 'new' ? await availableSlug(env.DB, kind, data.title) : entry.slug;
  const editableImage = kind !== 'page';
  let coverKey = entry.cover_key ?? null;
  let uploaded;

  if (editableImage) {
    const file = form.get('cover');
    const image = values.removePhoto ? null : entry.content.image;
    const replacing = file && typeof file !== 'string' && file.size > 0;
    const credit = limits.credit && (replacing || (image && !image.file)) ? photoCredit(values) : null;
    if (replacing) {
      if (!env.BUCKET) throw new Error('Media storage unavailable');
      uploaded = await uploadCover(env.BUCKET, file, values.alt || data.title, env.AB_SITE_PHOTO_LIMIT);
      coverKey = uploaded.coverKey;
      data.image = uploaded.image;
    } else {
      data.image = image ? { ...image, alt: values.alt || image.alt } : null;
      if (!image) coverKey = null;
    }
    if (limits.credit) {
      data.credit = data.image?.file ? entry.content.credit : credit;
    }
  }

  await saveEntry(env, { ...entry, slug }, status, data, coverKey, uploaded?.coverKey);
  if (kind === 'page') return seeOther(`${path}?saved=page`);
  if (kind === 'listing') return seeOther('/studio/listings/?saved=listing');
  return seeOther(`${collections[kind].editPath}${slug}/?saved=${kind === 'event' && status === 'published' ? 'event' : status}`);
}

function emptyEntry(kind) {
  return { kind, slug: 'new', revision: 0, status: kind === 'listing' ? 'hidden' : 'draft', content: {} };
}

async function editEntry(request, url, env, entry) {
  const message = notices[url.searchParams.get('saved')];
  const photoLimit = env.AB_SITE_PHOTO_LIMIT ?? defaultPhotoLimit;
  if (request.method === 'GET') return editorPage(entry, url.pathname, entryValues(entry), message, photoLimit);

  const limits = {
    page: pageLimits,
    story: { ...storyLimits, ...photoCreditLimits },
    event: { ...eventLimits, ...photoCreditLimits },
    listing: listingLimits,
  }[entry.kind];
  let values = entryValues(entry);
  try {
    if (Number(request.headers.get('content-length')) > photoLimit + 2 * 1024 * 1024) {
      throw new EditError(`Choose an image under ${photoLimit / (1024 * 1024)} MB.`, 413);
    }
    const form = await request.formData();
    values = readFormValues(form, limits);
    return await saveFromForm(env, entry, url.pathname, form, values, limits);
  } catch (error) {
    if (error instanceof EditError) return editorPage(entry, url.pathname, values, null, photoLimit, error);
    console.error('Site editor save failed', error);
    return editorPage(entry, url.pathname, values, null, photoLimit, new EditError('The save could not be confirmed. Your text is still here. Check the editor before trying again.', 503));
  }
}

export async function handleStudio(request, url, env, sections) {
  const [tab, slug, action] = sections;
  const kind = collectionTabs.get(tab);
  const collection = collections[kind];
  if (request.method === 'GET' && collection?.publicPath && action === 'preview' && sections.length === 3) {
    const entry = await readEntry(env.DB, kind, slug);
    if (entry?.status === 'draft') {
      const editPath = `${collection.editPath}${entry.slug}/`;
      return htmlResponse(kind === 'story' ? storyPage(toStory(entry), true, editPath) : eventPage(entry.content, true, editPath));
    }
    return entry ? seeOther(`${collection.publicPath}${entry.slug}/`) : null;
  }
  if (sections.length > 2) return null;
  if (request.method === 'GET' && sections.length === 0) {
    return listEntries('story', await readEntries(env.DB, 'story'), notices[url.searchParams.get('saved')]);
  }
  if ((tab === 'buy' || tab === 'sell') && sections.length === 1) {
    return editEntry(request, url, env, await readEntry(env.DB, 'page', tab));
  }
  if (request.method === 'GET' && (kind === 'listing' || kind === 'event') && sections.length === 1) {
    return listEntries(kind, await readEntries(env.DB, kind), notices[url.searchParams.get('saved')]);
  }
  if (request.method === 'GET' && tab === 'guide-requests' && sections.length === 1) {
    return listGuideRequests(env.DB, url);
  }
  if (request.method === 'GET' && tab === 'event-interest' && sections.length === 1) {
    return listEventInterest(env.DB, url);
  }
  if (slug && kind) {
    const entry = slug === 'new' ? emptyEntry(kind) : await readEntry(env.DB, kind, slug);
    if (entry) return editEntry(request, url, env, entry);
  }
  return null;
}
