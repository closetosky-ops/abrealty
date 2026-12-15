import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { serveSite } from '../site/app.js';

const origin = 'https://abohnrealty.com';
const eventUrl = '/events/dream-draw-do/';
const interestUrl = '/studio/event-interest/';
const editorEmail = 'editor@example.com';

function website(t) {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-15T15:30:00Z') });
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  for (const file of ['20261203030000_website.sql', '20261215061500_event_interest.sql']) {
    sql.exec(readFileSync(new URL(`../netlify/database/migrations/${file}`, import.meta.url), 'utf8'));
  }
  const env = {
    AB_SITE_ORIGIN: origin,
    AB_SITE_INDEXABLE: true,
    AB_SITE_EDITOR_EMAIL: editorEmail,
    DB: {
      prepare(query) {
        const statement = sql.prepare(query);
        return {
          bind(...params) {
            return {
              async first() { return statement.get(...params) ?? null; },
              async all() { return { results: statement.all(...params) }; },
              async run() { return { success: true, meta: statement.run(...params) }; },
            };
          },
        };
      },
    },
  };
  return {
    sql,
    page: (path, init, user = null) => serveSite(new Request(origin + path, init), env, user, '/studio/sign-in/'),
  };
}

function signup(name, email, source = origin) {
  return {
    method: 'POST',
    headers: { origin: source },
    body: new URLSearchParams({ name, email }),
  };
}

test('the workshop is discoverable in English and the full Ukrainian route has its own language metadata', async t => {
  const { page } = website(t);
  const events = await (await page('/events/')).text();
  assert.match(events, /id="upcoming"[\s\S]*DREAM\. DRAW\. DO\.[\s\S]*id="past"/);
  assert.match(events, /The program will be conducted in Ukrainian/);
  assert.match(await (await page('/sitemap.xml')).text(), /<loc>https:\/\/abohnrealty\.com\/events\/dream-draw-do\/<\/loc>/);

  const en = await (await page(eventUrl)).text();
  assert.match(en, /<html lang="en">/);
  assert.match(en, /The Art of Turning Dreams into Reality\./);
  assert.match(en, /hreflang="uk" href="https:\/\/abohnrealty\.com\/events\/dream-draw-do\/\?lang=uk"/);
  const uk = await (await page(eventUrl + '?lang=uk')).text();
  assert.match(uk, /<html lang="uk">/);
  assert.match(uk, /Захід відбуватиметься українською мовою/);
  assert.match(uk, /Попередня програма[\s\S]*Анастасія Бон[\s\S]*Ім’я та прізвище[\s\S]*Електронна пошта[\s\S]*Поширені запитання/);
  assert.match(uk, /action="\/events\/dream-draw-do\/\?lang=uk#registration"/);
});

test('both languages save interest once per email and the owner alone can view the list', async t => {
  const { page, sql } = website(t);
  const en = await page(eventUrl, signup('Test Guest', 'guest@example.com'));
  assert.equal(en.status, 303);
  assert.equal(en.headers.get('location'), eventUrl + '?joined=1#registration');
  const uk = await page(eventUrl + '?lang=uk', signup('Тестова гостя', 'guest-uk@example.com'));
  assert.equal(uk.status, 303);
  assert.equal(uk.headers.get('location'), eventUrl + '?lang=uk&joined=1#registration');
  assert.match(await (await page(uk.headers.get('location'))).text(), /Ви в списку/);
  assert.equal((await page(eventUrl + '?lang=uk', signup('Repeat', ' GUEST@example.com '))).status, 303);
  assert.deepEqual(sql.prepare('SELECT name, locale FROM event_interest ORDER BY locale').all().map(row => ({ ...row })), [
    { name: 'Test Guest', locale: 'en' },
    { name: 'Тестова гостя', locale: 'uk' },
  ]);

  const anonymous = await page(interestUrl);
  assert.equal(anonymous.status, 401);
  assert.doesNotMatch(await anonymous.text(), /guest@example\.com/);
  assert.equal((await page(interestUrl, {}, { userId: 'someone', email: 'someone@example.com' })).status, 403);
  const owner = await page(interestUrl, {}, { userId: 'owner', email: editorEmail });
  assert.equal(owner.status, 200);
  assert.match(owner.headers.get('cache-control'), /private, no-store/);
  assert.match(await owner.text(), /Тестова гостя[\s\S]*guest-uk@example\.com[\s\S]*Ukrainian/);
});

test('invalid and off-site submissions fail before writing, and registration closes after the Chicago event date', async t => {
  const { page, sql } = website(t);
  const invalid = await page(eventUrl + '?lang=uk', signup('Тестова гостя', 'broken'));
  assert.equal(invalid.status, 422);
  const html = await invalid.text();
  assert.match(html, /Вкажіть дійсну адресу електронної пошти/);
  assert.match(html, /value="Тестова гостя"/);
  assert.equal((await page(eventUrl, signup('Guest', 'guest@example.com', 'https://example.com'))).status, 403);

  t.mock.timers.setTime(new Date('2027-01-18T06:01:00Z').getTime());
  assert.equal((await page(eventUrl, signup('Guest', 'guest@example.com'))).status, 410);
  assert.equal(sql.prepare('SELECT count(*) AS total FROM event_interest').get().total, 0);
  const events = await (await page('/events/')).text();
  assert.match(events, /id="past"[\s\S]*DREAM\. DRAW\. DO\./);
});
