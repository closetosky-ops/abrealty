import { eventHasEnded, formatEventDate, formatEventTime } from './events.js';
import { articleBody, escapeHtml as h } from './html.js';
import { getGuide } from './guides.js';
import { seoHead } from './seo.js';

const phone = '+13126311234';
const displayPhone = '(312) 631-1234';
const brokerLicense = '475221077';
const instagram = 'https://www.instagram.com/closetosky/';
const storyDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'America/Chicago' });

const eventsPhoto = {
  file: 'chicagoland-events.webp', width: 1280, height: 853,
  alt: 'Candlelit table with white flowers and a burgundy runner beside city windows',
};
const eventIdeas = [
  ['Holiday charity ball', 'An evening to dress up, dance and raise money for a local cause.'],
  ['Mafia & game nights', 'A night of social deduction, board games and meeting new people.'],
  ['Community fundraisers', 'Get together with neighbors and support local nonprofits and community projects.'],
];

const portraits = {
  home: {
    file: 'anastasia-about-portrait.webp', width: 1182, height: 1331,
    alt: 'Portrait of Anastasia Bohn in a white ruffled blouse',
  },
  about: {
    file: 'anastasia-buyer-portrait.webp', width: 1086, height: 1448,
    alt: 'Anastasia Bohn holding a patterned coffee mug',
  },
  buy: {
    file: 'anastasia-home-portrait.webp', width: 1122, height: 1402,
    alt: 'Anastasia Bohn holding the edge of her glasses',
  },
  sell: {
    file: 'anastasia-seller-portrait.webp', width: 1086, height: 1448,
    alt: 'Anastasia Bohn looking at her laptop',
  },
};

const serviceInquiries = {
  buy: {
    id: 'home-search',
    title: 'Start a home search',
    description: 'Tell me where you’re looking, what you’d like to spend, and what you need in a home. I’ll use that to help you narrow the search and decide what’s worth touring.',
    formTitle: 'Search details',
    subject: 'starting a home search',
    detailLabel: 'Price range',
    detailExample: '$350k to $450k',
    noteLabel: 'What do you need in a home?',
    noteExample: 'Bedrooms, parking, commute, or anything that matters to you',
  },
  sell: {
    id: 'home-pricing',
    title: 'What could your home sell for?',
    description: 'I’ll look at recent comparable sales and ask about your home’s condition and updates. We can talk through a price range, what’s worth fixing, and when to list.',
    formTitle: 'Your home and timing',
    subject: 'pricing my home for sale',
    detailLabel: 'When you’d like to sell',
    detailExample: 'Spring or undecided',
    noteLabel: 'Tell me about your home',
    noteExample: 'An address if you’d like to share it, property type, or recent updates',
  },
};

export const initialStories = [
  {
    slug: 'ukrainian-village',
    title: 'The buildings that tell Ukrainian Village’s story',
    location: 'Ukrainian Village, Chicago',
    topic: 'Culture & history',
    description: 'Workers’ cottages, two-flats and a museum collection trace the history of a Near West Side neighborhood.',
    image: { file: 'ukrainian-village.webp', width: 1200, height: 800, alt: 'Ornate brick and stone house in Chicago’s Ukrainian Village' },
    credit: {
      name: 'Adam Jones, Ph.D.',
      source: 'https://commons.wikimedia.org/wiki/File:Ukrainian_Village_Architecture_-_Chicago_-_Illinois_-_USA_-_01.jpg',
      license: 'CC BY-SA 3.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    },
    body: `
      <p>The name Ukrainian Village points to one part of the neighborhood’s history. On the blocks that make up its landmark district, the buildings tell a longer story. The City of Chicago’s landmark description traces settlement by German, Polish and Ukrainian immigrants from the late nineteenth century into the early twentieth.</p>
      <h2>Pay attention to the scale of the houses</h2>
      <p>Look for how quickly the scale of the buildings changes along the same street. Small workers’ cottages sit near two- and three-flats, single-family houses and larger apartment buildings. The mix is one reason the city designated the district a Chicago Landmark in 2002. On a walk, the doors and the number of floors are a good place to start. Then look up at the details above the windows and along the roofline.</p>
      <p>There’s also a connection to Chicago’s rebuilding after the Great Fire. According to the city, early developer William D. Kerfoot was behind nearly a third of the buildings in the district. You can look at buildings of very different sizes and still be seeing pieces of the same development history.</p>
      <h2>Take the story indoors on Superior Street</h2>
      <p>The Ukrainian National Museum at 2249 W. Superior St. was founded in 1952 by displaced scholars and community members. Its folk art, fine art and archives give another view of the history, through things people made, kept or brought with them.</p>
      <p>The city describes the district as irregularly bounded by Haddon, Damen, Rice and Western. Use the landmark description for a closer look at those boundaries, and check the museum’s visitor information before going.</p>`,
    sources: [
      ['City of Chicago · Ukrainian Village District', 'https://webapps1.chicago.gov/landmarksweb/web/districtdetails.htm?disId=30'],
      ['Ukrainian National Museum · History', 'https://ukrainiannationalmuseum.org/history-2/'],
      ['Ukrainian National Museum · Visitor information', 'https://ukrainiannationalmuseum.org/'],
    ],
  },
  {
    slug: 'pullman',
    title: 'How Pullman’s factory shaped a neighborhood',
    location: 'Pullman, Chicago',
    topic: 'Architecture & history',
    description: 'A row of brick houses, a hotel and a factory tell the story of a company that designed a town around work.',
    image: { file: 'pullman.webp', width: 800, height: 600, alt: 'Brick rowhouses alongside a tree-lined sidewalk in Pullman' },
    credit: {
      name: 'Payton Chung',
      source: 'https://commons.wikimedia.org/wiki/File:Pullman_rowhouses.jpg',
      license: 'CC BY 2.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    },
    body: `
      <p>In Pullman, the rowhouses and the former railroad-car factory make more sense when you look at them together. The Pullman Palace Car Company began building the town in 1880, with the factory and the homes for its workers planned as parts of the same project. The National Park Service traces how that design influenced both the look of the neighborhood and the lives of the people who lived there.</p>
      <h2>Look at what repeats along the block</h2>
      <p>Architect Solon Spencer Beman and landscape architect Nathan Barrett designed the buildings and grounds. The rowhouses shared a family resemblance in brick and scale, with streets in front and service alleys behind them. The company separated the housing from the industrial buildings. Curving paths and open spaces, including Arcade Park, interrupted the more regular residential blocks.</p>
      <p>The Hotel Florence and the former factory’s Administration Clock Tower show how much more the company built than the factory itself. Many of the homes remain private residences. A visit can begin at the national historical park’s visitor center, where the site’s exhibits explain the relationship between the workplaces, streets and homes.</p>
      <h2>Follow the story from design to labor</h2>
      <p>The company was both employer and landlord. It charged rent for the homes it built near the factory, giving it a role in workers’ lives outside of work. The Pullman Strike and Boycott of 1894 put those relationships at the center of a national labor dispute. That history is part of what the park preserves alongside the architecture.</p>
      <p>Check the park’s visit page for current visitor center hours, tours and access before heading out.</p>`,
    sources: [
      ['National Park Service · The Town of Pullman', 'https://www.nps.gov/pull/learn/historyculture/the-town-of-pullman.htm'],
      ['National Park Service · History & Culture', 'https://www.nps.gov/pull/learn/historyculture/index.htm'],
      ['National Park Service · Plan Your Visit', 'https://www.nps.gov/pull/planyourvisit/index.htm'],
    ],
  },
];

export const initialServices = {
  buy: {
    label: 'Buy a home',
    title: 'Start with how you want to live.',
    description: 'From the first tour to closing day, I’ll help you compare homes, ask the right questions and make a decision at your own pace.',
    teaser: 'Clarify what matters, tour with a purpose and know what to look for when a place feels right.',
    link: 'Plan a home search',
    steps: [
      ['Set your priorities', 'Tell me what’s prompting the move, what you need from a home and where you’re flexible. We’ll use that conversation to shape a search around your priorities and timeline.'],
      ['Tour with a purpose', 'We’ll compare the layout, condition and day-to-day practicalities. Bring the measurements, commute questions or other details that matter to you.'],
      ['Work through the details', 'When you’re ready, we’ll review comparable sales and talk through the terms you want to offer. I’ll help you keep track of the steps from an accepted offer to closing.'],
    ],
  },
  sell: {
    label: 'Sell a home',
    title: 'Get your home ready for its next chapter.',
    description: 'We’ll look at comparable sales, agree on what’s worth preparing and set a timeline that works for you.',
    teaser: 'Look at comparable sales, decide what to prepare and create a practical plan to bring your home to market.',
    link: 'Talk about selling',
    steps: [
      ['Understand your starting point', 'We’ll walk through your home, your timeline and the sales most useful for understanding what buyers are seeing in your market.'],
      ['Decide what to prepare', 'We’ll prioritize the work most likely to help buyers see the home clearly, from small fixes and decluttering to photography and showing preparation.'],
      ['Review offers and next steps', 'We’ll look at the full terms of each offer, including timing and contingencies, so you can weigh the tradeoffs and make an informed choice.'],
    ],
  },
};

const pageChrome = {
  en: {
    home: 'Anastasia Bohn, home', menu: 'Menu', navigation: 'Main navigation',
    buy: 'Buy', sell: 'Sell', events: 'Events', about: 'About', contact: 'Let’s talk',
    skip: 'Skip to content', tagline: 'A luxury feel for every deal',
    broker: 'Illinois Real Estate Broker · IL License #', editor: 'Site editor',
  },
  uk: {
    home: 'Anastasia Bohn, головна сторінка', menu: 'Меню', navigation: 'Головна навігація',
    buy: 'Купівля', sell: 'Продаж', events: 'Події', about: 'Про мене', contact: 'Зв’язатися',
    skip: 'Перейти до вмісту', tagline: 'Вишуканий підхід до кожної угоди',
    broker: 'Брокерка з нерухомості штату Іллінойс · Ліцензія № ', editor: 'Редактор сайту',
  },
};

function navigation(active, words) {
  const links = [
    [words.buy, '/buy/', 'buy'], [words.sell, '/sell/', 'sell'], ['Live Here', '/live-here/', 'journal'],
    [words.events, '/events/', 'events'], [words.about, '/about/', 'about'],
  ];

  return `<header class="site-header" id="site-header">
    <div class="wrap header-row">
      <a class="brand" href="/" aria-label="${words.home}">
        <img src="/assets/anastasia-light.svg" width="349" height="64" alt="Anastasia Bohn">
      </a>
      <button class="menu-toggle" id="menu-toggle" type="button" aria-controls="site-nav" aria-expanded="false" hidden>
        <span class="menu-icon" aria-hidden="true"></span> ${words.menu}
      </button>
      <nav class="site-nav" id="site-nav" aria-label="${words.navigation}">
        ${links.map(([label, href, key]) => `<a href="${href}"${active && key === active ? ' aria-current="location"' : ''}>${label}</a>`).join('\n        ')}
        <a class="button button-primary nav-contact" href="/#contact">${words.contact}</a>
      </nav>
    </div>
  </header>`;
}

function footer(journal, isEditor, words) {
  return `<footer class="site-footer">
    <div class="wrap footer-row">
      <div>
        <a class="brand footer-brand" href="/" aria-label="${words.home}">
          <img src="/assets/anastasia-dark.svg" width="349" height="64" alt="Anastasia Bohn" loading="lazy">
        </a>
        ${journal ? '' : `<p class="brand-tagline">${words.tagline}</p>`}
      </div>
      <div class="footer-details">
        ${journal
          ? '<p>Live Here is Anastasia Bohn’s local journal.</p><a href="/live-here/#about-journal">About the journal</a>'
          : `<p>${words.broker}${brokerLicense}</p><p class="brokerage">Aleksa Realty Inc.</p><a href="tel:${phone}">${displayPhone}</a>`}
        ${isEditor ? `<a href="/studio/">${words.editor}</a>` : ''}
      </div>
    </div>
  </footer>`;
}

export function layout({ title, description = '', active, journal = false, studio = false, isEditor = false, lang = 'en', content, seo, image, article }) {
  const words = pageChrome[lang];
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${h(description)}">
  ${seoHead(title, description, seo && { ...seo, image, article })}
  <meta name="theme-color" content="#fdf8f1">
  <title>${h(title)}</title>
  <link rel="icon" href="/assets/icon.png" type="image/png">
  <link rel="preload" href="/assets/noto-serif-display.woff" as="font" type="font/woff" crossorigin>
  <link rel="stylesheet" href="/styles.css">
  ${studio ? '<link rel="stylesheet" href="/studio.css">' : ''}
  <script src="/site.js" defer></script>
</head>
<body${studio ? ' class="studio-page"' : ''}>
  <a class="skip-link" href="#main">${words.skip}</a>
  ${navigation(active, words)}
  <main id="main" tabindex="-1">
    ${content}
  </main>
  ${footer(journal, isEditor, words)}
</body>
</html>\n`;
}

function imageMarkup(image, eager = false) {
  const { file, src, width, height, alt } = image;
  const dimensions = width && height ? ` width="${width}" height="${height}"` : '';
  const referrer = src?.startsWith('https://') ? ' referrerpolicy="no-referrer"' : '';
  return `<img src="${h(src ?? `/assets/${file}`)}" alt="${h(alt)}"${dimensions}${referrer} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

function creditLine(story) {
  if (!story.credit) return '';
  const optimization = story.image?.webOptimized ? ' · Web display copy resized/compressed only.' : '';
  if (typeof story.credit === 'string') return h(story.credit) + optimization;
  const { name, source, license, licenseUrl, changes = 'Resized' } = story.credit;
  const author = source ? `<a href="${h(source)}">${h(name || 'Photo source')}</a>` : h(name);
  const terms = licenseUrl ? `<a href="${h(licenseUrl)}">${h(license || 'License')}</a>` : h(license);
  return [name ? `Photo by ${author}` : author, terms, h(changes)].filter(Boolean).join(' · ') + optimization;
}

function storyMeta(story) {
  return [story.location, story.topic].filter(Boolean).map(h).join(' <span aria-hidden="true">·</span> ');
}

function storyCards(stories) {
  if (stories.length === 0) return '<p class="journal-deck">Check back for new stories from Live Here.</p>';
  return `<div class="story-grid">
    ${stories.map(story => `<article class="story-card" data-story-place="${h(story.location?.trim() ?? '')}">
      <a class="story-link" href="/live-here/${h(story.slug)}/">
        ${story.image ? `<div class="story-card-image">${imageMarkup(story.image)}</div>` : ''}
        ${story.location || story.topic ? `<p class="label story-topic">${storyMeta(story)}</p>` : ''}
        <h3>${h(story.title)}</h3>
      </a>
      <p>${h(story.description)}</p>
      ${story.credit ? `<p class="photo-credit">${creditLine(story)}</p>` : ''}
    </article>`).join('\n    ')}
  </div>`;
}

function inquiryPanel(intent) {
  const request = serviceInquiries[intent];
  const fields = request ? `<div class="form-row">
      <label for="inquiry-area">City or neighborhood
        <input id="inquiry-area" name="area" type="text" maxlength="140" data-draft-label="Area" placeholder="Chicago or La Grange" required>
      </label>
      <label for="inquiry-detail">${h(request.detailLabel)} <span class="optional">Optional</span>
        <input id="inquiry-detail" name="detail" type="text" maxlength="100" data-draft-label="${h(request.detailLabel)}" placeholder="${h(request.detailExample)}">
      </label>
    </div>` : `<div class="form-row">
      <label for="inquiry-name">Name
        <input id="inquiry-name" name="name" type="text" autocomplete="name" maxlength="100" placeholder="Your name">
      </label>
      <label for="inquiry-intent">I’m interested in
        <span class="select-control">
          <select id="inquiry-intent" name="intent" required>
            <option value="" disabled selected>Choose one</option>
            <option value="buy">Buying a home</option>
            <option value="sell">Selling a home</option>
            <option value="both">Buying and selling</option>
            <option value="explore">Exploring my options</option>
          </select>
        </span>
      </label>
    </div>`;
  return `<div class="inquiry-panel">
    <form id="inquiry-form"${request ? ` data-subject="${h(request.subject)}"` : ''} hidden>
      <h3 class="form-title">${h(request?.formTitle ?? 'Write me a text')}</h3>
      ${fields}
      <label for="inquiry-message">${h(request?.noteLabel ?? 'What’s on your mind?')} <span class="optional">Optional</span>
        <textarea id="inquiry-message" name="message" rows="4" maxlength="600" placeholder="${h(request?.noteExample ?? 'Timing, areas you’re considering, or a question')}"></textarea>
      </label>
      <button class="button button-primary" type="submit">Review text</button>
      ${request ? '<p class="inquiry-note">Review the draft, then send it from your messaging app.</p>' : ''}
    </form>
    <section id="inquiry-review" aria-labelledby="review-title" hidden>
      <h3 class="form-title" id="review-title" tabindex="-1">Your text draft</h3>
      <label class="sr-only" for="text-draft">Message to Anastasia</label>
      <textarea id="text-draft" rows="6" readonly></textarea>
      <div class="review-actions">
        <a class="button button-primary" id="open-texts" href="sms:${phone}">Open texts</a>
        <button class="button button-outline" id="copy-text" type="button">Copy text</button>
        <button class="text-link" id="edit-inquiry" type="button">Edit</button>
      </div>
      <p class="copy-status" id="copy-status" aria-live="polite"></p>
    </section>
    <noscript><h3 class="form-title">Get in touch</h3><a class="text-link" href="sms:${phone}">Text Anastasia at ${displayPhone}</a></noscript>
  </div>`;
}

function contact() {
  return `<section class="contact section-space" id="contact" aria-labelledby="contact-title">
    <div class="wrap contact-layout">
      <div class="contact-copy">
        <h2 id="contact-title">Tell me about <em>your move</em></h2>
        <p>Where are you looking? When would you like to move? A couple of details are enough to start a conversation.</p>
        <div class="direct-links">
          <a class="button button-ivory" href="tel:${phone}">Call ${displayPhone}</a>
          <a class="text-link" href="sms:${phone}">Text Anastasia</a>
        </div>
        <p class="social-link"><a href="${instagram}">Instagram @closetosky</a></p>
      </div>
      ${inquiryPanel()}
    </div>
  </section>`;
}

export function homePage(services, stories, isEditor, listings = [], nextEvent = null, seo) {
  return layout({
    title: 'Anastasia Bohn | Chicagoland Real Estate',
    description: 'Anastasia Bohn is an Illinois real estate broker with Aleksa Realty Inc. Make a plan to buy or sell in Chicago and the suburbs.',
    content: home(services, stories, listings, nextEvent),
    seo,
    image: portraits.home,
    isEditor,
  });
}

function home(services, stories, listings, nextEvent) {
  return `<section class="home-hero" aria-labelledby="hero-title">
    <div class="wrap home-hero-layout">
      <figure class="home-hero-photo">${imageMarkup(portraits.home, true)}</figure>
      <div class="home-hero-copy">
        <h1 id="hero-title">Find your place <em>in Chicagoland.</em></h1>
        <p class="page-deck">I’m Anastasia Bohn, an Illinois real estate broker with Aleksa Realty Inc. I’ll help you narrow your home search or make a plan to sell.</p>
        <div class="hero-actions">
          <a class="button button-ivory" href="/buy/">Buy a home</a>
          <a class="text-link" href="/sell/">Sell my home</a>
        </div>
      </div>
    </div>
  </section>

  ${listingsSection(listings, 2)}
  <section class="work section-space" id="work" aria-labelledby="work-title">
    <div class="wrap work-layout">
      <h2 id="work-title">Buyer and seller resources</h2>
      <div class="service-grid">
        <article class="service-card">
          <h3>${h(services.buy.label)}</h3>
          <p>${h(services.buy.teaser)}</p>
          <div class="work-links">
            <a class="text-link" href="/buy/#home-search">Start a home search</a>
            <a class="text-link" href="/buy/#free-checklist">Get the tour checklist</a>
          </div>
        </article>
        <article class="service-card">
          <h3>${h(services.sell.label)}</h3>
          <p>${h(services.sell.teaser)}</p>
          <div class="work-links">
            <a class="text-link" href="/sell/#home-pricing">Talk about pricing</a>
            <a class="text-link" href="/sell/#free-checklist">Get the prep checklist</a>
          </div>
        </article>
      </div>
    </div>
  </section>

  <section class="about section-space" id="about" aria-labelledby="about-title">
    <div class="wrap about-layout">
      <figure class="about-photo">${imageMarkup(portraits.about)}</figure>
      <div class="about-copy">
        <img class="about-signature" src="/assets/signature-burgundy.svg" alt="" width="160" height="110" loading="lazy">
        <h2 id="about-title">Hi, I’m Anastasia.</h2>
        <p>My background in sales leadership and journalism taught me to listen closely, ask better questions, and explain complicated choices in plain language. That’s how I work with buyers and sellers in Chicagoland.</p>
        <a class="text-link" href="/about/">Meet Anastasia</a>
      </div>
    </div>
  </section>

  <section class="home-journal section-space" id="notes" aria-labelledby="journal-title">
    <div class="wrap">
      <div class="section-heading">
        <div><p class="label">The local journal</p><h2 id="journal-title">Live Here</h2></div>
        <a class="button button-outline" href="/live-here/">Read the journal</a>
      </div>
      <p class="journal-deck">Neighborhood history, architecture and culture from Chicago, the suburbs and Northwest Indiana.</p>
      ${storyCards(stories.slice(0, 2))}
    </div>
  </section>

  <section class="home-events section-space" id="events" aria-labelledby="home-events-title">
    <div class="wrap home-events-inner">
      <h2 id="home-events-title">Events</h2>
      <div>
        ${nextEvent
          ? `<p class="label">Next event · ${eventDates(nextEvent, true)}</p>
            <h3><a href="/events/${h(nextEvent.slug)}/">${h(nextEvent.title)}</a></h3>`
          : '<p>Join me around Chicagoland for game nights, holiday celebrations and fundraisers for local causes.</p>'}
        <a class="button button-outline" href="/events/">Explore events</a>
      </div>
    </div>
  </section>

  ${contact()}`;
}

export function aboutPage(isEditor, seo) {
  const content = `<section class="about about-profile section-space" aria-labelledby="profile-title">
    <div class="wrap about-layout">
      <div class="about-copy">
        <p class="label">Illinois real estate broker</p>
        <h1 id="profile-title">Meet Anastasia Bohn</h1>
        <p class="page-deck">I help Chicagoland buyers and sellers make sense of the details. Whether you’re comparing homes or deciding how to prepare yours for sale, I’ll help you understand your options and choose a next step.</p>
        <p>Broker with <strong>Aleksa Realty Inc.</strong><br>IL License #${brokerLicense}</p>
        <a class="button button-primary" href="/#contact">Let’s talk about your move</a>
      </div>
      <figure class="about-photo">${imageMarkup(portraits.about, true)}</figure>
    </div>
  </section>

  <section class="wrap section-space about-experience" aria-labelledby="experience-title">
    <h2 id="experience-title">How I work with clients</h2>
    <div class="service-grid">
      <section class="service-card" aria-labelledby="sales-title">
        <h3 id="sales-title">Sales and leadership</h3>
        <p>I led and coached sales teams as an assistant store manager and store manager at a Fortune 500 telecommunications company. In my current role, I meet with Chicago-area customers in their homes, listen to what they need, and help them compare their options.</p>
        <p>When we look at a home or review an offer, I’ll walk you through the price, timing, and terms. We’ll talk about what you can negotiate and what matters most to you.</p>
      </section>
      <section class="service-card" aria-labelledby="journalism-title">
        <h3 id="journalism-title">Journalism and research</h3>
        <p>I earned my journalism degree in Ukraine and worked in media communications. Interviewing taught me to pay attention to what people say and follow up on what’s missing. Writing taught me to check the details and explain what I find.</p>
        <p>I bring that same approach to a move. I’ll help you understand what comparable sales tell us, follow up on your questions about a home, and make sure you know what we’ve learned before you decide.</p>
      </section>
    </div>
  </section>

  <section class="about section-space" aria-labelledby="about-chicago-title">
    <div class="wrap process-layout">
      <h2 id="about-chicago-title">Why I call Chicagoland home</h2>
      <div class="about-copy">
        <p>I grew up in Ukraine, lived in Poland, and made the Chicago area home. When I travel, I like to see how people spend an ordinary day. I bring that curiosity to <em>Live Here</em>, my local journal about the people, buildings, and stories around Chicagoland and Northwest Indiana.</p>
        <p class="languages">English <span aria-hidden="true">·</span> <span lang="uk">Українська</span></p>
        <a class="text-link" href="/live-here/">Read Live Here</a>
      </div>
    </div>
  </section>

  <section class="service-contact" aria-labelledby="about-contact-title">
    <div class="wrap"><h2 id="about-contact-title">Make a plan for your next move.</h2><a class="button button-ivory" href="/#contact">Get in touch</a></div>
  </section>`;
  return layout({
    title: 'About Anastasia Bohn | Chicagoland Real Estate',
    description: 'Meet Anastasia Bohn, an Illinois real estate broker with Aleksa Realty Inc. and a background in sales leadership and journalism.',
    seo,
    image: portraits.about,
    active: 'about',
    content,
    isEditor,
  });
}

function listingsSection(listings, limit = listings.length) {
  if (!listings.length) return '';
  return `<section class="section-space listings" id="listings" aria-labelledby="listings-title">
    <div class="wrap">
      <div class="section-heading">
        <h2 id="listings-title">Currently for Sale</h2>
        ${listings.length > limit ? '<a class="button button-outline" href="/buy/#listings">See all listed homes</a>' : ''}
      </div>
      <div class="story-grid">${listings.slice(0, limit).map(listing => `<article class="story-card listing-card">
        ${listing.image ? `<div class="story-card-image">${imageMarkup(listing.image)}</div>` : ''}
        <div class="listing-details">
          <p class="label">${h(listing.location)}</p>
          <h3>${h(listing.title)}</h3>
          <p class="listing-price">${h(listing.price)}</p>
          ${listing.description ? `<p>${h(listing.description)}</p>` : ''}
          <a class="text-link" href="${h(listing.url || '/?intent=buy#contact')}">${listing.url ? 'View listing' : 'Ask about this home'}</a>
        </div>
      </article>`).join('\n')}</div>
    </div>
  </section>`;
}

function guideOffer(intent) {
  const guide = getGuide(intent);
  return `<section class="guide-offer section-space" id="free-checklist" aria-labelledby="guide-title">
    <div class="wrap guide-layout">
      <div>
        <p class="label">Free printable checklist</p>
        <h2 id="guide-title">${h(guide.title)}</h2>
        <p class="page-deck">${h(guide.summary)}</p>
      </div>
      <div class="guide-panel">
        <form data-guide-form method="post" action="/guides/${intent}/" aria-describedby="guide-use">
          <label for="guide-email">Email address</label>
          <input id="guide-email" name="email" type="email" maxlength="254" autocomplete="email" placeholder="you@example.com" required>
          <button type="submit" class="button button-primary">Get the free PDF</button>
          <p id="guide-use" class="guide-note">Download the checklist right away. ${h(guide.followUp)}</p>
        </form>
        <p class="guide-status" role="status" aria-live="polite" data-guide-status></p>
        <a class="button button-primary" data-guide-download download="${h(guide.filename)}" hidden>Download your PDF</a>
      </div>
    </div>
  </section>`;
}

export function servicePage(service, intent, listings, isEditor, seo) {
  const link = `/?intent=${intent}#contact`;
  const request = serviceInquiries[intent];
  const portrait = intent === 'sell' ? portraits.sell : portraits.buy;

  const content = `<section class="service-hero">
    <div class="wrap service-hero-layout">
      <div>
        <p class="label">${h(service.label)}</p>
        <h1>${h(service.title)}</h1>
        <p class="page-deck">${h(service.description)}</p>
        <div class="hero-actions">
          <a class="button button-primary" href="#${request.id}">${h(service.link)}</a>
          <a class="text-link" href="#free-checklist">Free checklist</a>
        </div>
      </div>
      <figure class="service-photo">${imageMarkup(portrait, true)}</figure>
    </div>
  </section>
  ${listingsSection(listings)}
  <section class="service-inquiry section-space" id="${request.id}" aria-labelledby="service-inquiry-title">
    <div class="wrap contact-layout">
      <div>
        <h2 id="service-inquiry-title">${h(request.title)}</h2>
        <p class="page-deck">${h(request.description)}</p>
      </div>
      ${inquiryPanel(intent)}
    </div>
  </section>
  <section class="section-space" aria-labelledby="process-title">
    <div class="wrap process-layout">
      <h2 id="process-title">How we’ll work together</h2>
      <div class="process-steps">
        ${service.steps.map(([title, copy]) => `<section><h3>${h(title)}</h3><p>${h(copy)}</p></section>`).join('\n        ')}
      </div>
    </div>
  </section>
  ${guideOffer(intent)}
  <section class="service-contact">
    <div class="wrap"><h2>Let’s make a plan.</h2><a class="button button-ivory" href="${link}">${h(service.link)}</a></div>
  </section>`;
  return layout({ title: `${service.title} | Anastasia Bohn`, description: service.description, active: intent, content, isEditor, seo, image: portrait });
}

function placeFilter(stories) {
  const places = [...new Set(stories.map(story => story.location?.trim()).filter(Boolean))]
    .sort((first, second) => first.localeCompare(second));
  if (places.length < 2) return '';
  return `<div class="journal-filter" id="journal-filter" hidden>
    <label for="journal-place">Filter by place</label>
    <span class="select-control">
      <select id="journal-place">
        <option value="">All places</option>
        ${places.map(place => `<option value="${h(place)}">${h(place)}</option>`).join('\n        ')}
      </select>
    </span>
    <p class="sr-only" id="journal-count" role="status"></p>
  </div>`;
}

export function journalPage(stories, isEditor, seo) {
  const content = `<section class="journal-masthead">
    <div class="wrap">
      <p class="label">Chicagoland &amp; Northwest Indiana</p>
      <h1>Live Here</h1>
      <p class="page-deck">A local journal about the people, places and details worth a closer look.</p>
      <a class="text-link journal-about-link" href="#about-journal">About the journal</a>
    </div>
  </section>
  <section class="section-space journal-stories" aria-labelledby="stories-title">
    <div class="wrap">
      <div class="section-heading"><h2 id="stories-title">Latest stories</h2>${placeFilter(stories)}</div>
      ${storyCards(stories)}
    </div>
  </section>
  <section class="section-space journal-about" id="about-journal" aria-labelledby="about-journal-title">
    <div class="wrap journal-about-inner">
      <h2 id="about-journal-title">About Live Here</h2>
      <div>
        <p>Live Here is an independent local journal by Anastasia Bohn. It covers the history, architecture, cultural traditions and everyday life of Chicago, the suburbs and Northwest Indiana.</p>
        <p>Stories are chosen for their local interest. Have a detail, correction or story tip to share? <a href="${instagram}">Find Anastasia on Instagram.</a></p>
      </div>
    </div>
  </section>`;
  return layout({
    title: 'Live Here | Chicagoland Journal by Anastasia Bohn',
    description: 'An independent local journal covering history, architecture and culture in Chicago, the suburbs and Northwest Indiana.',
    active: 'journal', journal: true, content, isEditor, seo, image: stories[0]?.image,
  });
}

export function storyPage(story, isEditor, draftEditorPath = '', seo) {
  const location = storyMeta(story);
  const date = Number.isFinite(Date.parse(story.publishedAt))
    ? ` <span aria-hidden="true">·</span> <time datetime="${h(story.publishedAt)}">${storyDate.format(new Date(story.publishedAt))}</time>`
    : '';
  const content = `${previewBanner(draftEditorPath)}<article class="journal-article">
    <header class="article-header wrap">
      <a class="text-link journal-back" href="/live-here/">Live Here</a>
      ${location ? `<p class="label">${location}</p>` : ''}
      <h1>${h(story.title)}</h1>
      <p class="page-deck">${h(story.description)}</p>
      <p class="article-byline">By <a href="/about/">Anastasia Bohn</a>${date}</p>
    </header>
    ${story.image ? `<figure class="article-photo wrap">
      ${imageMarkup(story.image, true)}
      ${story.credit ? `<figcaption class="photo-credit">${creditLine(story)}</figcaption>` : ''}
    </figure>` : ''}
    <div class="article-body">
      ${story.body}
      ${story.sources.length ? `<section class="sources" aria-labelledby="sources-title">
        <h2 id="sources-title">Sources &amp; visitor information</h2>
        <ul>${story.sources.map(([label, href]) => `<li><a href="${h(href)}">${h(label)}</a></li>`).join('')}</ul>
      </section>` : ''}
      <a class="button button-outline" href="/live-here/">More from Live Here</a>
    </div>
  </article>`;
  return layout({
    title: `${story.title} | Live Here`,
    description: story.description,
    active: 'journal',
    journal: true,
    content,
    isEditor,
    seo,
    image: story.image,
    article: story,
  });
}

function previewBanner(path) {
  if (!path) return '';
  return `<div class="story-preview">
    <div class="wrap story-preview-row"><strong>Draft preview</strong><a class="text-link" href="${h(path)}">Back to editor</a></div>
  </div>`;
}

function eventDates(event, compact = false) {
  const { startDate, endDate } = event;
  if (!startDate) return 'To be announced';
  const multiDay = endDate && endDate !== startDate;
  const date = value => `<time datetime="${h(value)}">${h(formatEventDate(value, compact || multiDay))}</time>`;
  return multiDay ? `${date(startDate)} – ${date(endDate)}` : date(startDate);
}

function eventCards(events, past = false) {
  return `<ul class="event-list">
    ${events.map(event => {
      const link = past && (event.recap || event.galleryUrl) ? 'View recap' : 'Event details';
      return `<li><article class="event-card">
        <p class="event-card-date">${eventDates(event, true)}${event.startTime ? `<span class="event-card-time">${h(formatEventTime(event.startTime))}</span>` : ''}</p>
        <div class="event-card-copy">
          ${event.category ? `<p class="label">${h(event.category)}</p>` : ''}
          <h3>${h(event.title)}</h3>
          <p>${h(event.description)}</p>
          ${event.location ? `<p class="event-card-location">${h(event.location)}</p>` : ''}
          <div class="direct-links event-card-actions">
            <a class="text-link" href="/events/${h(event.slug)}/" aria-label="${link} for ${h(event.title)}">${link}</a>
            ${!past && event.rsvpUrl ? `<a class="button button-outline" href="${h(event.rsvpUrl)}" aria-label="RSVP for ${h(event.title)}">RSVP</a>` : ''}
          </div>
        </div>
        ${event.image ? `<figure class="event-card-image">
          ${imageMarkup(event.image)}
          ${event.credit ? `<figcaption class="photo-credit">${creditLine(event)}</figcaption>` : ''}
        </figure>` : ''}
      </article></li>`;
    }).join('')}
  </ul>`;
}

export function eventsPage({ upcoming, past }, isEditor, seo) {
  const intro = 'Women’s workshops, game nights, holiday celebrations and gatherings that support local causes around Chicagoland.';
  const content = `<section class="hero event-hero" aria-labelledby="events-title">
    <div class="hero-copy">
      <p class="label">Chicagoland</p>
      <h1 id="events-title">Events</h1>
      <p class="hero-intro">${intro}</p>
      <div class="hero-actions">
        ${upcoming.length
          ? '<a class="button button-primary" href="#upcoming">Upcoming events</a>'
          : '<a class="button button-primary" href="#event-ideas">Event ideas</a>'}
        <a class="button button-outline" href="#past">Past events</a>
      </div>
    </div>
    <figure class="hero-photo">${imageMarkup(eventsPhoto, true)}<figcaption>Illustrative event setting</figcaption></figure>
  </section>
  <section id="upcoming" class="wrap section-space events-section" aria-labelledby="upcoming-title">
    <h2 id="upcoming-title">Upcoming events</h2>
    ${upcoming.length ? eventCards(upcoming) : '<p class="event-empty">No confirmed dates yet. Check here for dates and RSVP links.</p>'}
  </section>
  <section class="event-plans events-section" id="event-ideas" aria-labelledby="ideas-title">
    <div class="wrap">
      <h2 id="ideas-title">Event ideas</h2>
      <p class="event-empty">These are ideas for future gatherings. Confirmed dates go under Upcoming events.</p>
      <ul class="event-ideas">${eventIdeas.map(([name, description]) => `<li><h3>${h(name)}</h3><p>${h(description)}</p></li>`).join('')}</ul>
      <a class="text-link event-ideas-contact" href="sms:${phone}">Text me an event idea</a>
    </div>
  </section>
  <section id="past" class="wrap section-space events-section" aria-labelledby="past-title">
    <h2 id="past-title">Past events</h2>
    ${past.length ? eventCards(past, true) : '<p class="event-empty">Photos and recaps will appear here after events.</p>'}
  </section>`;
  return layout({ title: 'Chicagoland Events | Anastasia Bohn', description: intro, active: 'events', content, isEditor, seo, image: eventsPhoto });
}

export function eventPage(event, isEditor, draftEditorPath = '', seo) {
  const past = eventHasEnded(event);
  const showRecap = past && (event.recap || event.galleryUrl);
  const content = `${previewBanner(draftEditorPath)}<article class="journal-article event-article">
    <header class="article-header wrap">
      <a class="text-link journal-back" href="/events/#${past ? 'past' : 'upcoming'}">All events</a>
      ${event.category ? `<p class="label">${h(event.category)}</p>` : ''}
      <h1>${h(event.title)}</h1>
      ${event.description ? `<p class="page-deck">${h(event.description)}</p>` : ''}
      <dl class="event-facts">
        <div><dt>Date</dt><dd>${eventDates(event)}${event.startTime ? `<br>${h(formatEventTime(event.startTime))}` : ''}</dd></div>
        ${event.location ? `<div><dt>Location</dt><dd>${h(event.location)}</dd></div>` : ''}
        ${event.beneficiary ? `<div><dt>Supporting</dt><dd>${h(event.beneficiary)}</dd></div>` : ''}
      </dl>
      ${!past && event.rsvpUrl ? `<a class="button button-primary" href="${h(event.rsvpUrl)}">RSVP</a>` : ''}
    </header>
    ${event.image ? `<figure class="article-photo wrap">
      ${imageMarkup(event.image, true)}
      ${event.credit ? `<figcaption class="photo-credit">${creditLine(event)}</figcaption>` : ''}
    </figure>` : ''}
    ${event.details || showRecap ? `<div class="article-body">
      ${event.details ? articleBody(event.details) : ''}
      ${showRecap ? `<section class="event-recap" aria-labelledby="recap-title">
        <h2 id="recap-title">Event recap</h2>
        ${event.recap ? articleBody(event.recap) : ''}
        ${event.galleryUrl ? `<a class="button button-outline" href="${h(event.galleryUrl)}">View event photos</a>` : ''}
      </section>` : ''}
    </div>` : ''}
  </article>`;
  return layout({ title: `${event.title} | Anastasia Bohn Events`, description: event.description, active: 'events', content, isEditor, seo, image: event.image });
}
