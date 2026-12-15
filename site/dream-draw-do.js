import { eventHasEnded } from './events.js';
import { escapeHtml as h, htmlResponse, seeOther } from './html.js';
import { layout } from './render.js';

export const dreamDrawDo = {
  slug: 'dream-draw-do',
  title: 'DREAM. DRAW. DO.',
  startDate: '2027-01-17',
  category: 'Women’s brunch & workshop',
  location: 'Chicagoland · $75',
  description: 'A life-design experience with guided goal-setting, vision boarding and conversation over brunch. The program will be conducted in Ukrainian.',
};

const eventPath = `/events/${dreamDrawDo.slug}/`;
const languagePaths = { en: eventPath, uk: `${eventPath}?lang=uk` };
const ticketPrice = '$75';

const copy = {
  en: {
    back: 'All events',
    languageLabel: 'Event page language',
    category: 'A women’s brunch and life-design experience',
    subtitle: 'The Art of Turning Dreams into Reality.',
    description: 'Spend a Sunday over brunch, guided reflection and creative work. You’ll choose a goal that matters to you, give it shape on a vision board and leave with a first step you can put on your calendar.',
    date: 'Date',
    place: 'Location',
    region: 'Chicagoland',
    locationNote: 'Venue and start time to be announced.',
    admission: 'Ticket',
    eventLanguage: 'The event will be conducted in Ukrainian.',
    saveInterest: 'Join the interest list',
    agendaLink: 'Explore the agenda',
    agenda: 'A preview of the agenda',
    agendaIntro: 'The program will make time to reflect, create and connect over brunch. The detailed schedule will be shared with the ticket information.',
    sessions: [
      ['Dream', 'Start with guided reflection and a personal workbook. Choose a goal you want to work toward and write down why it matters to you.'],
      ['Draw', 'Use your own vision magazine to create a vision board that captures what you want to work toward.'],
      ['Do', 'Break your goal into practical steps. Decide what you’ll do first and when you’ll do it.'],
      ['Connect over brunch', 'Meet other guests, share an intention on the Connection Wall and take home your own Instax photo.'],
    ],
    speakers: 'Your host & speakers',
    hostName: 'Anastasia Bohn',
    hostRole: 'Founder and host',
    hostBio: 'Anastasia is an Illinois real estate broker with Aleksa Realty Inc. and has a background in journalism and sales. She created DREAM. DRAW. DO. to give women time to think through a goal, make a plan and meet others doing the same.',
    aboutHost: 'Meet Anastasia',
    guestSpeakers: 'Guest speakers will be introduced here as they’re confirmed.',
    registration: 'Registration',
    registrationIntro: 'Join the interest list to get the venue, schedule and ticket link when registration opens.',
    name: 'Full name',
    email: 'Email address',
    emailUse: 'We’ll use your email to share updates about this event.',
    successTitle: 'You’re on the list.',
    success: 'We’ll email you when ticket registration opens.',
    closed: 'Registration for this date has closed.',
    errors: {
      form: 'Open the event page and submit the form again.',
      name: 'Please enter your name in 100 characters or fewer.',
      email: 'Please enter a valid email address.',
      unavailable: 'We couldn’t save your signup. Please try again in a moment.',
    },
    faq: 'Frequently asked questions',
    questions: [
      ['What language will the event be in?', 'The brunch program, workshop activities and speaker sessions will all be conducted in Ukrainian.'],
      ['Where will it take place?', 'The event will be held in Chicagoland. The venue and start time will be shared with the ticket information.'],
      ['What’s included in the $75 ticket?', 'Brunch, guided workshop activities, a personal workbook, a separate vision magazine and your own Instax photo.'],
    ],
    ticketQuestion: ['How do I get a ticket?', 'Join the interest list for the ticket link. You can reserve your seat when tickets go on sale.'],
  },
  uk: {
    back: 'Усі події',
    languageLabel: 'Мова сторінки події',
    category: 'Жіночий бранч і практикум із планування життя',
    subtitle: 'Мистецтво втілювати мрії в реальність.',
    description: 'Проведіть неділю за бранчем, творчою роботою та вправами для саморефлексії. Оберіть важливу для вас ціль, візуалізуйте її на дошці бажань і заплануйте конкретний перший крок.',
    date: 'Дата',
    place: 'Місце',
    region: 'Чикаго та околиці',
    locationNote: 'Місце і час початку повідомимо згодом.',
    admission: 'Квиток',
    eventLanguage: 'Захід відбуватиметься українською мовою.',
    saveInterest: 'Дізнатися про старт продажу',
    agendaLink: 'Переглянути програму',
    agenda: 'Попередня програма',
    agendaIntro: 'У програмі буде час на роздуми, творчість і знайомства за бранчем. Детальний розклад опублікуємо разом з інформацією про квитки.',
    sessions: [
      ['Мріяти', 'Почніть із вправ для саморефлексії в робочому зошиті. Визначте ціль, до якої хочете йти, і запишіть, чому вона для вас важлива.'],
      ['Візуалізувати', 'Створіть дошку бажань. Доберіть ілюстрації зі свого журналу, щоб наочно уявити, до чого ви прагнете.'],
      ['Діяти', 'Розкладіть ціль на конкретні кроки. Вирішіть, з чого почнете і коли зробите перший крок.'],
      ['Познайомитися за бранчем', 'Познайомтеся з іншими гостями, поділіться своїм наміром на стіні знайомств і заберіть із собою власне фото Instax.'],
    ],
    speakers: 'Ведуча та запрошені спікерки',
    hostName: 'Анастасія Бон',
    hostRole: 'Засновниця та ведуча',
    hostBio: 'Анастасія працює брокеркою з нерухомості в штаті Іллінойс в Aleksa Realty Inc. і має досвід у журналістиці та продажах. Вона створила DREAM. DRAW. DO., щоб жінки могли зосередитися на власних цілях, скласти план дій і познайомитися з однодумницями.',
    aboutHost: 'Більше про Анастасію',
    guestSpeakers: 'Тут представимо запрошених спікерок, щойно підтвердимо їхню участь.',
    registration: 'Реєстрація',
    registrationIntro: 'Залиште свої контакти. Коли відкриється реєстрація, ми надішлемо вам адресу, розклад і посилання на квитки.',
    name: 'Ім’я та прізвище',
    email: 'Електронна пошта',
    emailUse: 'На цю адресу надсилатимемо новини про цей захід.',
    successTitle: 'Ви в списку.',
    success: 'Повідомимо вас поштою, щойно відкриється реєстрація на захід.',
    closed: 'Реєстрацію на цю дату закрито.',
    errors: {
      form: 'Відкрийте сторінку події та надішліть форму ще раз.',
      name: 'Вкажіть ім’я та прізвище (до 100 символів).',
      email: 'Вкажіть дійсну адресу електронної пошти.',
      unavailable: 'Не вдалося зберегти ваші дані. Спробуйте ще раз за хвилину.',
    },
    faq: 'Поширені запитання',
    questions: [
      ['Якою мовою проходитиме захід?', 'Програма бранчу, практичні вправи та виступи відбуватимуться українською мовою.'],
      ['Де відбудеться захід?', 'Захід відбудеться в Чикаго або передмісті. Місце та час початку повідомимо разом з інформацією про квитки.'],
      ['Що входить у вартість квитка за $75?', 'Бранч, практичні заняття, індивідуальний робочий зошит, окремий журнал для дошки бажань і ваше фото Instax.'],
    ],
    ticketQuestion: ['Як придбати квиток?', 'Залиште контакти, щоб отримати посилання на квитки. Ви зможете забронювати місце, коли відкриється продаж.'],
  },
};

function workshopPage(lang, isEditor, seo, { ended, joined, error, values = {} }) {
  const t = copy[lang];
  const day = new Intl.DateTimeFormat(lang, { timeZone: 'UTC', dateStyle: 'full' })
    .format(new Date(`${dreamDrawDo.startDate}T00:00:00Z`));
  const questions = ended ? t.questions : [...t.questions, t.ticketQuestion];
  const inputError = key => error === key ? ' aria-invalid="true" aria-describedby="registration-error"' : '';
  const content = `<article class="workshop">
    <div class="wrap workshop-top">
      <a class="text-link" href="/events/">${h(t.back)}</a>
      <nav class="workshop-languages" aria-label="${h(t.languageLabel)}">
        <a hreflang="en" lang="en" href="${languagePaths.en}"${lang === 'en' ? ' aria-current="page"' : ''}>English</a>
        <a hreflang="uk" lang="uk" href="${languagePaths.uk}"${lang === 'uk' ? ' aria-current="page"' : ''}>Українська</a>
      </nav>
    </div>
    <header class="workshop-hero">
      <div class="wrap workshop-grid">
        <div>
          <p class="label">${h(t.category)}</p>
          <h1 lang="en">${dreamDrawDo.title}</h1>
          <p class="workshop-subtitle">${h(t.subtitle)}</p>
          <p class="workshop-intro">${h(t.description)}</p>
          <p class="workshop-event-language">${h(t.eventLanguage)}</p>
          <div class="hero-actions">
            ${ended ? '' : `<a class="button button-ivory" href="#registration">${h(t.saveInterest)}</a>`}
            <a class="button button-light-outline" href="#agenda">${h(t.agendaLink)}</a>
          </div>
        </div>
        <div class="workshop-details">
          <dl>
            <div><dt>${h(t.date)}</dt><dd><time datetime="${dreamDrawDo.startDate}">${h(day)}</time></dd></div>
            <div><dt>${h(t.place)}</dt><dd>${h(t.region)}<span>${h(t.locationNote)}</span></dd></div>
            <div><dt>${h(t.admission)}</dt><dd>${ticketPrice}</dd></div>
          </dl>
        </div>
      </div>
    </header>
    <section class="wrap events-section" id="agenda" aria-labelledby="workshop-agenda">
      <h2 id="workshop-agenda">${h(t.agenda)}</h2>
      <p class="workshop-lead">${h(t.agendaIntro)}</p>
      <ol class="workshop-agenda" role="list">${t.sessions.map(([title, description]) =>
        `<li><h3>${h(title)}</h3><p>${h(description)}</p></li>`).join('')}</ol>
    </section>
    <section class="event-plans events-section" id="speakers" aria-labelledby="workshop-speakers">
      <div class="wrap workshop-grid workshop-host">
        <img src="/assets/anastasia-about-portrait.webp" alt="" width="1182" height="1331" loading="lazy" decoding="async">
        <div>
          <h2 id="workshop-speakers">${h(t.speakers)}</h2>
          <div class="workshop-bio">
            <p class="label">${h(t.hostRole)}</p>
            <h3>${h(t.hostName)}</h3>
            <p>${h(t.hostBio)}</p>
            <a class="text-link" href="/about/">${h(t.aboutHost)}</a>
          </div>
          <p class="workshop-guests">${h(t.guestSpeakers)}</p>
        </div>
      </div>
    </section>
    <section class="wrap events-section workshop-grid" id="registration" aria-labelledby="workshop-registration">
      <div>
        <h2 id="workshop-registration">${h(t.registration)}</h2>
        <p class="workshop-lead">${h(ended ? t.closed : t.registrationIntro)}</p>
        ${ended ? '' : `<p class="workshop-lead workshop-language-note">${h(t.eventLanguage)}</p>`}
      </div>
      ${ended ? '' : joined ? `<div class="inquiry-panel workshop-form" role="status"><h3>${h(t.successTitle)}</h3><p class="workshop-lead">${h(t.success)}</p></div>` :
        `<form class="inquiry-panel workshop-form" method="post" action="${languagePaths[lang]}#registration" aria-labelledby="workshop-registration">
          ${error ? `<p role="alert" class="workshop-form-error" id="registration-error">${h(t.errors[error])}</p>` : ''}
          <label for="workshop-name">${h(t.name)}</label>
          <input id="workshop-name" name="name" type="text" autocomplete="name" value="${h(values.name)}" maxlength="100" required${inputError('name')}>
          <label for="workshop-email">${h(t.email)}</label>
          <input id="workshop-email" name="email" type="email" autocomplete="email" value="${h(values.email)}" maxlength="254" required${inputError('email')}>
          <p class="workshop-form-help">${h(t.emailUse)}</p>
          <button class="button button-primary" type="submit">${h(t.saveInterest)}</button>
        </form>`}
    </section>
    <section class="event-plans events-section" id="faq" aria-labelledby="workshop-faq">
      <div class="wrap workshop-grid workshop-faq">
        <h2 id="workshop-faq">${h(t.faq)}</h2>
        <div>${questions.map(([question, answer]) =>
          `<details><summary>${h(question)}</summary><p>${h(answer)}</p></details>`).join('')}</div>
      </div>
    </section>
  </article>`;
  return layout({
    title: `${dreamDrawDo.title} ${t.subtitle} | Anastasia Bohn`,
    description: `${t.description} ${t.eventLanguage}`,
    active: 'events', isEditor, lang, content,
    seo: seo && { ...seo, path: languagePaths[lang], alternates: languagePaths },
  });
}

export async function serveDreamDrawDo(request, url, db, isEditor, seo) {
  const lang = url.searchParams.get('lang') === 'uk' ? 'uk' : 'en';
  const ended = eventHasEnded(dreamDrawDo);
  const render = (state, status) => htmlResponse(workshopPage(lang, isEditor, seo, { ended, ...state }), status);
  if (request.method === 'GET') return render({ joined: url.searchParams.get('joined') === '1' });
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'GET, POST' } });
  if (ended) return render({}, 410);
  if (request.headers.get('origin') !== url.origin) return render({ error: 'form' }, 403);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded') {
    return render({ error: 'form' }, 415);
  }
  if (Number(request.headers.get('content-length')) > 4096) return render({ error: 'form' }, 413);

  const body = await request.text();
  if (body.length > 4096) return render({ error: 'form' }, 413);
  const fields = new URLSearchParams(body);
  const name = fields.get('name')?.trim() ?? '';
  const email = fields.get('email')?.trim().toLowerCase() ?? '';
  const values = { name, email };
  if (!name || name.length > 100 || /\p{Cc}/u.test(name)) return render({ error: 'name', values }, 422);
  if (email.length > 254 || !/^[^\s@<>\p{Cc}]+@[^\s@<>\p{Cc}]+\.[^\s@<>\p{Cc}]+$/u.test(email)) {
    return render({ error: 'email', values }, 422);
  }

  try {
    const saved = await db.prepare(`INSERT INTO event_interest (event_slug, email, name, locale, requested_at)
      VALUES (?, ?, ?, ?, ?) ON CONFLICT(event_slug, email) DO NOTHING`)
      .bind(dreamDrawDo.slug, email, name, lang, new Date().toISOString()).run();
    if (!saved.success) throw new Error('Event signup write failed');
  } catch {
    return render({ error: 'unavailable', values }, 503);
  }

  return seeOther(`${eventPath}?${lang === 'uk' ? 'lang=uk&' : ''}joined=1#registration`);
}
