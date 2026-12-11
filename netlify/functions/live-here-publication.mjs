import { getStore } from '@netlify/blobs';
import { getDatabase } from '@netlify/database';
import { photoBinding, postgresBinding } from '../lib/storage.mjs';
import { receivePublication } from '../../site/publication-sync.js';
import { importLicensedCover } from '../lib/cover-import.mjs';

export default async function publish(request, context) {
  if (context.deploy.context !== 'production') return new Response(null, { status: 404 });
  return receivePublication(request, {
    DB: postgresBinding(getDatabase().pool),
    BUCKET: photoBinding(getStore('abrealty-photos')),
  }, { importCover: importLicensedCover });
}
