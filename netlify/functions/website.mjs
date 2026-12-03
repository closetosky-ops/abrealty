import { getDeployStore, getStore } from '@netlify/blobs';
import { getDatabase } from '@netlify/database';
import { getUser } from '@netlify/identity';
import guideAssets from '../dist/guides.mjs';
import { serveSite } from '../../site/app.js';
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
  const photos = preview ? photoBinding(getDeployStore('abrealty-photos'), production) : photoBinding(production);
  const env = {
    ...editorSettings,
    AB_SITE_PHOTO_LIMIT: 4 * 1024 * 1024,
    DB: postgresBinding(getDatabase().pool),
    BUCKET: photos,
  };
  return serveSite(request, env, editorUser(await getUser()), loginPath, guideAssets, signInCopy);
}
