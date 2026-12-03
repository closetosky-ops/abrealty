const header = document.querySelector('#site-header');
const toggle = document.querySelector('#menu-toggle');
const navigation = document.querySelector('#site-nav');

function setMenu(open) {
  header.dataset.menu = open ? 'open' : 'closed';
  toggle.setAttribute('aria-expanded', String(open));
}

setMenu(false);
toggle.hidden = false;
document.documentElement.classList.add('has-fixed-nav');
toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') === 'false'));
navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
header.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && header.dataset.menu === 'open') {
    setMenu(false);
    toggle.focus();
  }
});

const guideForm = document.querySelector('[data-guide-form]');
if (guideForm) {
  const guideButton = guideForm.querySelector('button[type="submit"]');
  const panel = guideForm.parentElement;
  const status = panel.querySelector('[data-guide-status]');
  const download = panel.querySelector('[data-guide-download]');

  guideForm.addEventListener('submit', async event => {
    event.preventDefault();
    guideButton.disabled = true;
    status.textContent = 'Preparing your PDF…';
    try {
      const response = await fetch(guideForm.action, {
        method: 'POST',
        body: new URLSearchParams(new FormData(guideForm)),
      });
      const contentType = response.headers.get('content-type') ?? '';
      if (!response.ok || !contentType.startsWith('application/pdf')) {
        status.textContent = !response.ok && contentType.startsWith('text/plain')
          ? await response.text() : 'The PDF is temporarily unavailable. Try again in a moment.';
        return;
      }
      download.href = URL.createObjectURL(await response.blob());
      guideForm.hidden = true;
      status.textContent = 'Your PDF is ready.';
      download.hidden = false;
      download.focus();
    } catch {
      status.textContent = 'The request was interrupted. Try again in a moment.';
    } finally {
      guideButton.disabled = false;
    }
  });
}

const form = document.querySelector('#inquiry-form');
if (form) {
  const intent = document.querySelector('#inquiry-intent');
  const review = document.querySelector('#inquiry-review');
  const reviewTitle = document.querySelector('#review-title');
  const draft = document.querySelector('#text-draft');
  const openTexts = document.querySelector('#open-texts');
  const smsLink = openTexts.getAttribute('href');
  const status = document.querySelector('#copy-status');
  const subjects = new Map([
    ['buy', 'buying a home'],
    ['sell', 'selling a home'],
    ['both', 'buying and selling'],
    ['explore', 'exploring my options'],
  ]);

  const chosenIntent = new URLSearchParams(location.search).get('intent');
  if (intent && subjects.has(chosenIntent)) intent.value = chosenIntent;
  form.hidden = false;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = new FormData(form);
    const name = values.get('name')?.trim();
    const note = values.get('message').trim();
    const subject = form.dataset.subject ?? subjects.get(values.get('intent'));
    if (!subject) return;

    const introduction = [
      name ? `Hi Anastasia, I’m ${name}.` : 'Hi Anastasia!',
      `I’d like to talk about ${subject}.`,
    ].join(' ');
    const details = Array.from(form.querySelectorAll('[data-draft-label]'), field => {
      const value = field.value.trim();
      return value ? `${field.dataset.draftLabel}: ${value}` : '';
    }).filter(Boolean);
    draft.value = [introduction, ...details, note].filter(Boolean).join(details.length ? '\n' : ' ');

    openTexts.href = `${smsLink}?body=${encodeURIComponent(draft.value)}`;
    status.textContent = '';
    form.hidden = true;
    review.hidden = false;
    reviewTitle.focus();
  });

  document.querySelector('#edit-inquiry').addEventListener('click', () => {
    review.hidden = true;
    form.hidden = false;
    (intent ?? form.elements.namedItem('area')).focus();
  });

  document.querySelector('#copy-text').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(draft.value);
      status.textContent = 'Text copied.';
    } catch {
      draft.focus();
      draft.select();
      status.textContent = 'Text selected. Copy it, then open your messaging app.';
    }
  });
}

const journalPlace = document.querySelector('#journal-place');
if (journalPlace) {
  const cards = document.querySelectorAll('[data-story-place]');
  const count = document.querySelector('#journal-count');
  function filterStories() {
    let visible = 0;
    for (const card of cards) {
      card.hidden = Boolean(journalPlace.value && card.dataset.storyPlace !== journalPlace.value);
      if (!card.hidden) visible += 1;
    }
    count.textContent = visible === 1 ? '1 story shown' : `${visible} stories shown`;
  }

  journalPlace.addEventListener('change', filterStories);
  filterStories();
  document.querySelector('#journal-filter').hidden = false;
}
