import assert from 'node:assert/strict';
import { test } from 'node:test';
import sharp from 'sharp';
import { CoverImportError, downloadPublicPhoto, optimizePhoto, publicAddress, publicPhotoUrl } from '../netlify/lib/cover-import.mjs';

test('only direct public HTTPS URLs and globally routable addresses are allowed', () => {
  for (const value of [
    'http://example.com/a.jpg', 'https://localhost/a.jpg', 'https://127.0.0.1/a.jpg',
    'https://2130706433/a.jpg', 'https://[::1]/a.jpg', 'https://local.internal/a.jpg',
    'https://user:secret@example.com/a.jpg', 'https://example.com:444/a.jpg',
    'file:///etc/passwd', 'https://foo.localhost/a.jpg', 'https://metadata/a.jpg',
  ]) assert.throws(() => publicPhotoUrl(value), CoverImportError, value);
  assert.equal(publicPhotoUrl('https://images.example.com/a.jpg?width=1600').hostname, 'images.example.com');
  for (const address of [
    '127.0.0.1','10.1.2.3','172.16.0.1','192.168.1.1','169.254.169.254',
    '100.64.1.2','192.0.2.1','192.0.0.1','198.18.0.1','224.0.0.1','240.1.2.3',
    '::','::1','::ffff:127.0.0.1','fe80::1','fc00::1','2001:db8::1','2002:7f00:1::1',
  ]) assert.equal(publicAddress(address), false,address);
  assert.equal(publicAddress('8.8.8.8'), true);
  assert.equal(publicAddress('2606:4700:4700::1111'), true);
});

test('mixed private/public DNS answers, redirect to a private host and unsafe URL are rejected before requesting it', async () => {
  let calls = 0;
  const request = async () => { calls++; return { location: 'https://redirect.example.com/image.jpg' }; };
  await assert.rejects(() => downloadPublicPhoto('https://images.example.com/photo.jpg', {
    resolve: async () => [{address:'8.8.8.8',family:4},{address:'127.0.0.1',family:4}],
    request,
  }), CoverImportError);
  assert.equal(calls, 0);
  await assert.rejects(() => downloadPublicPhoto('https://images.example.com/photo.jpg', {
    resolve: async host => [{ address: host.startsWith('redirect') ? '169.254.169.254' : '8.8.8.8', family:4 }],
    request: async (url, pinned) => { calls++; assert.equal(pinned.address,'8.8.8.8');return {location:'https://redirect.example.com/image.jpg'}; },
  }), CoverImportError);
  assert.equal(calls,1);
  await assert.rejects(() => downloadPublicPhoto('https://images.example.com/photo.jpg', {
    resolve: async () => [{address:'8.8.8.8',family:4}],
    request: async () => ({location:'https://127.0.0.1/photo.jpg'}),
  }), CoverImportError);
});

test('real still photo is resized without crop, metadata stripped, speed bounded, safe MIME', async () => {
  const original=await sharp({create:{width:2600,height:1300,channels:3,background:'#654634'}}).jpeg().withMetadata().toBuffer();
  const photo=await optimizePhoto(original,'image/jpeg');
  assert.deepEqual([photo.width,photo.height],[1600,800]);
  assert.equal(photo.originalBytes,original.length);assert.ok(photo.bytes.length<=1024*1024);
  const info=await sharp(photo.bytes).metadata();assert.equal(info.format,'jpeg');assert.equal(info.exif,undefined);
  const alpha=await sharp({create:{width:100,height:200,channels:4,background:{r:30,g:80,b:90,alpha:0.5}}}).png().toBuffer();
  const transparent=await optimizePhoto(alpha,'image/png');
  assert.deepEqual([transparent.width,transparent.height],[100,200]);assert.equal((await sharp(transparent.bytes).metadata()).hasAlpha,true);
  await assert.rejects(()=>optimizePhoto(Buffer.from('<html>not a photo</html>'),'image/jpeg'),CoverImportError);
  await assert.rejects(()=>optimizePhoto(original,'image/png'),CoverImportError);
  await assert.rejects(()=>optimizePhoto(Buffer.alloc(16*1024*1024+1),'image/jpeg'),CoverImportError);
});
