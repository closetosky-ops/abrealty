import { getDeployStore, getStore } from '@netlify/blobs';
import { getDatabase } from '@netlify/database';
import { getUser } from '@netlify/identity';
import guideAssets from '../dist/guides.mjs';
import siteOrigin from '../dist/site-origin.mjs';
import { serveSite } from '../../site/app.js';
import { receivePublication } from '../../site/publication-sync.js';
import { handleEditorAccount, editorUser, loginPath, signInCopy } from '../lib/identity.mjs';
import { photoBinding, postgresBinding } from '../lib/storage.mjs';

export const config = {
  path: ['/', '/*'],
  excludedPath: ['/.netlify/*'],
  preferStatic: true,
};

export default async function website(request, context) {
  const editorSettings = { AB_SITE_EDITOR_EMAIL: process.env.AB_SITE_EDITOR_EMAIL };
  const account = await handleEditorAccount(request, editorSettings);
  if (account) return account;

  const production = getStore('abrealty-photos');
  const preview = context.deploy.context !== 'production';
  const publicDomain = siteOrigin && !new URL(siteOrigin).hostname.endsWith('.netlify.app');
  const photos = preview ? photoBinding(getDeployStore('abrealty-photos'), production) : photoBinding(production);
  const env = {
    ...editorSettings,
    AB_SITE_PHOTO_LIMIT: 4 * 1024 * 1024,
    AB_SITE_ORIGIN: siteOrigin,
    AB_SITE_INDEXABLE: !preview && Boolean(publicDomain),
    DB: postgresBinding(getDatabase().pool),
    BUCKET: photos,
  };
  if (new URL(request.url).pathname === '/api/live-here-publication/') {
    if (preview) return new Response(null, { status: 404 });
    return receivePublication(request, env);
  }
  return serveSite(request, env, editorUser(await getUser()), loginPath, guideAssets, signInCopy);
}
