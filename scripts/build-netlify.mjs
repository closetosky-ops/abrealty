import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { siteOrigin } from '../site/seo.js';

const projectPath = new URL('../', import.meta.url);
const destination = new URL('netlify/dist/static/', projectPath);
await mkdir(new URL('netlify/dist/', projectPath), { recursive: true });
await rm(destination, { recursive: true, force: true });
await cp(new URL('public/', projectPath), destination, { recursive: true });

const accountScript = await readFile(new URL('netlify/client/account.js', projectPath), 'utf8');
const siteFile = new URL('site.js', destination);
await writeFile(siteFile, `${await readFile(siteFile, 'utf8')}\n\n${accountScript}`);

const files = {
  buy: 'chicagoland-home-tour-checklist.pdf',
  sell: 'photo-ready-home-checklist.pdf',
};
const guides = Object.fromEntries(await Promise.all(Object.entries(files).map(async ([intent, file]) => {
  const data = await readFile(new URL(`site/downloads/${file}`, projectPath));
  if (data.subarray(0, 5).toString() !== '%PDF-') throw new Error(`Invalid PDF: ${file}`);
  return [intent, `data:application/pdf;base64,${data.toString('base64')}`];
})));
await writeFile(new URL('netlify/dist/guides.mjs', projectPath), `export default ${JSON.stringify(guides)};\n`);
const origin = siteOrigin(process.env.AB_SITE_URL || process.env.URL);
await writeFile(new URL('netlify/dist/site-origin.mjs', projectPath), `export default ${JSON.stringify(origin)};\n`);
console.log('Prepared Netlify static files and bundled PDF guides.');
