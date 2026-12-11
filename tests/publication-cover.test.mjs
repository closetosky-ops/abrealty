import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';
import { receivePublication } from '../site/publication-sync.js';
import { serveSite } from '../site/app.js';

test('signed importer, approved media repair and withdrawal preserve editorial state and privacy', async () => {
  const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const verificationKey=Buffer.from(await crypto.subtle.exportKey('spki',keys.publicKey)).toString('base64');
  const sql=new DatabaseSync(':memory:');
  sql.exec('CREATE TABLE site_entries(kind text not null,slug text not null,status text not null,content text not null,revision integer not null,cover_key text,created_at text not null,updated_at text not null,published_at text,PRIMARY KEY(kind,slug))');
  const DB={prepare(query){const s=sql.prepare(query);return{bind(...args){return{first:async()=>s.get(...args)??null,all:async()=>({results:s.all(...args)}),run:async()=>({success:true,meta:{changes:s.run(...args).changes}})}}}}};
  const photos=new Map();
  const BUCKET={get:async k=>photos.has(k)?{body:photos.get(k).data,httpMetadata:photos.get(k).meta}:null,put:async(k,data,{httpMetadata})=>photos.set(k,{data,meta:httpMetadata}),delete:async k=>photos.delete(k)};
  const env={DB,BUCKET,AB_SITE_ORIGIN:'https://abohnrealty.com',AB_SITE_INDEXABLE:true};
  const jpeg=await sharp({create:{width:1200,height:675,channels:3,background:'#657684'}}).jpeg().toBuffer();
  const photo=Uint8Array.from(jpeg);
  let imports=0;
  const options={verificationKey,importCover:async()=>{imports++;return{bytes:photo,mime:'image/jpeg',width:1200,height:675,originalBytes:photo.length*2}}};
  async function send(data){
    const body=JSON.stringify({...data,issuedAt:Date.now(),version:1});
    const signature=Buffer.from(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},keys.privateKey,new TextEncoder().encode(body))).toString('base64');
    return receivePublication(new Request('https://example.com',{method:'POST',headers:{'X-Live-Here-Signature':signature},body}),env,options);
  }
  const url='https://images.example.com/example.jpg';
  assert.equal((await receivePublication(new Request('https://example.com',{method:'POST',body:JSON.stringify({type:'cover-import',url})}),env,options)).status,403);
  assert.equal(imports,0);
  const imported=await send({type:'cover-import',url});
  assert.equal(imported.status,200);assert.deepEqual(new Uint8Array(await imported.arrayBuffer()),photo);
  assert.equal(imports,1);assert.equal(photos.size,0);assert.equal(sql.prepare('SELECT count(*) AS count FROM site_entries').get().count,0);

  const slug='approved-story'; const date='2026-01-01T00:00:00.000Z';
  const credit='Approved photo creator, source, license';
  const original={title:'Approved story',description:'Approved deck',topic:'Art',location:'Chicago',text:'Approved story body',sources:[['Original source','https://example.com/license']],image:{src:url,alt:'Exact photo'},credit};
  const story={type:'story',slug,revision:3,status:'published',updated_at:date,published_at:date,content:original};
  assert.equal((await send(story)).status,204);
  const key='aaaa1111-1111-1111-1111-111111111111'; const local='/media/'+key+'/';
  const hash=Buffer.from(await crypto.subtle.digest('SHA-256',photo)).toString('hex');
  const cover={key,parts:1,length:photo.length,mime:'image/jpeg',sha256:hash};
  assert.equal((await send({type:'photo-part',key,index:0,data:Buffer.from(photo).toString('base64')})).status,204);
  const page=(path,request={})=>serveSite(new Request('https://abohnrealty.com'+path,request),env,null,'/studio/');
  assert.equal((await page(local)).status,404);
  const image={src:local,alt:original.image.alt,sourceUrl:url,width:1200,height:675,webOptimized:true,originalBytes:photo.length*2,storedBytes:photo.length};
  assert.equal((await send({...story,content:{...original,image:{...image,sourceUrl:'https://images.example.com/different.jpg'}},cover})).status,409);
  // Even if a same-revision payload contains different article fields, repair uses
  // the existing approved record and changes only the location of its exact cover.
  assert.equal((await send({...story,content:{...original,image,text:'Do not replace the existing text',credit:'Do not replace credit'},cover})).status,204);
  let row=sql.prepare('SELECT * FROM site_entries WHERE slug=?').get(slug);
  assert.equal(row.revision,3);assert.equal(row.status,'published');assert.equal(row.updated_at,date);assert.equal(row.published_at,date);
  assert.deepEqual({...JSON.parse(row.content),image:original.image},original);
  const response=await page(local);assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'image/jpeg');
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()),photo);
  const etag=response.headers.get('etag');assert.equal((await page(local,{headers:{'If-None-Match':etag}})).status,304);
  const html=await (await page('/live-here/'+slug+'/')).text();assert.ok(html.includes(local));assert.ok(html.includes(credit));assert.ok(html.includes('Approved story body'));
  assert.equal((await send({...story,content:{...original,image},cover})).status,204);
  assert.equal((await send({type:'story',slug,revision:4,status:'draft',updated_at:date,published_at:null})).status,204);
  assert.equal((await page(local,{headers:{'If-None-Match':etag}})).status,404);
  assert.equal((await page('/live-here/'+slug+'/')).status,404);
  assert.equal((await send({...story,content:{...original,image},cover})).status,204);
  assert.equal((await page(local)).status,404);
  sql.close();
});
