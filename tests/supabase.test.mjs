import test from 'node:test';
import assert from 'node:assert/strict';
import { saveCv,getCvFile,getCvMetadata,deleteCv } from '../lib/services/cvStorage.js';
import { usersRepository,applicationsRepository } from '../lib/repositories/index.js';

test('Supabase adapter uses the private bucket and server key (mock HTTP)',async t=>{
  const env = {...process.env};
  t.after(()=>{process.env=env});
  Object.assign(process.env,{DATA_DRIVER:'supabase',SUPABASE_URL:'https://test.supabase.co',SUPABASE_SECRET_KEY:'sb_secret_offline'});
  const docs = new Map();
  let bytes;
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    assert.equal(opts.headers.apikey, 'sb_secret_offline');
    const {pathname,searchParams:q}=new URL(url);
    if(pathname.startsWith('/storage/')){
      assert.ok(pathname.includes('/cvscreen-private'));
      if(opts.method==='POST') bytes=opts.body;
      if(opts.method==='DELETE') bytes=null;
      if(opts.method==='GET'){
        assert.ok(pathname.includes('/authenticated/'));
        return new Response(bytes);
      }
      return Response.json({});
    }
    if(pathname.endsWith('/rpc/cvscreen_next')) return Response.json(1);
    assert.equal(pathname,'/rest/v1/cvscreen_records');
    if(opts.method==='POST'){
      const r=JSON.parse(opts.body);
      docs.set(r.id,r);
      return new Response(null,{status:201});
    }
    const rows=[...docs.values()].filter(r=>'eq.'+r.kind===q.get('kind') &&
      (!q.has('id') || 'eq.'+r.id===q.get('id')) &&
      (!q.has('data->>email') || 'eq.'+r.data.email===q.get('data->>email')));
    if(opts.method==='DELETE') rows.forEach(r=>docs.delete(r.id));
    return Response.json(rows);
  });
  const user=await usersRepository.create({email:'test@example.org'});
  assert.equal((await usersRepository.getByEmail('TEST@example.org')).id,user.id);
  assert.match((await applicationsRepository.create({userId:user.id})).trackingId,/^APP-\d{4}-00001$/);
  const cv={cvId:'test-1',name:'test.pdf',ext:'.pdf',bytes:Buffer.from('fixture'),userId:user.id};
  await saveCv(cv);
  assert.equal((await getCvMetadata(cv.cvId)).userId,user.id);
  assert.deepEqual((await getCvFile(cv.cvId)).bytes,cv.bytes);
  await deleteCv(cv.cvId);
  assert.equal(await getCvMetadata(cv.cvId),null);
  assert.equal(bytes,null);
});
