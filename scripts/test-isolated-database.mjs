// Optional development-only PGlite runtime, installed outside the app package.
// This creates and restores a new in-memory PostgreSQL-compatible database;
// it cannot access any hosted database, real account, or existing data.
import fs from "node:fs";
import path from "node:path";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const moduleDir=process.env.PGLITE_MODULE_DIR;
if(!moduleDir)throw new Error("Set PGLITE_MODULE_DIR to the separately installed @electric-sql/pglite directory.");
const {PGlite}=await import(pathToFileURL(path.join(moduleDir,"dist/index.js")).href);
const {pgcrypto}=await import(pathToFileURL(path.join(moduleDir,"dist/contrib/pgcrypto.js")).href);
const db=new PGlite({extensions:{pgcrypto}});
const setup=`
create role anon; create role authenticated; create schema auth; create schema storage;
create table auth.users(id uuid primary key,email text,aud text,role text,raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.sub',true),''),nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
create function auth.role() returns text language sql stable as $$select current_setting('role',true)$$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,owner uuid);
alter table storage.objects enable row level security;
create function storage.foldername(p text) returns text[] language sql immutable as $$ select string_to_array(p,'/') $$;
grant usage on schema auth,storage,public to anon,authenticated;
grant execute on function auth.uid(),auth.role() to anon,authenticated;
grant all on storage.objects to authenticated;
`;
await db.exec(setup);
for(const file of fs.readdirSync('supabase/migrations').sort()){
 try{await db.exec(fs.readFileSync('supabase/migrations/'+file,'utf8'));console.log('PASS migration',file)}catch(e){console.error('FAIL migration',file,e);process.exit(1)}
}
for(const file of fs.readdirSync('supabase/tests').sort()){
 try{await db.exec(fs.readFileSync('supabase/tests/'+file,'utf8')); console.log('PASS suite',file)}catch(e){console.error('FAIL suite',file,e);process.exit(1)}
}

// Commit a set of synthetic records before the snapshot; check those same
// records, role boundaries, and replay identity after restoring a fresh instance.
const actor="38000000-0000-4000-8000-000000000001",other="38000000-0000-4000-8000-000000000002",key="38000000-0000-4000-8000-000000000010";
const payload=JSON.stringify({title:"Recovery fixture",body:"Synthetic recovery data only",topic:null,audience:"limited",mode:"anonymous",allowed:["support"],draft:null,revision:null});
const seed= `
insert into auth.users(id,email,aud,role,raw_user_meta_data) values
 ('${actor}','restore-owner@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
 ('${other}','restore-other@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}');
`;
function scope(id){return `set role authenticated; set request.jwt.claim.sub='${id}';set request.jwt.claims='{"sub":"${id}","role":"authenticated"}';`;}
await db.exec(seed);
await db.exec(scope(actor));
const query="select public.apply_member_mutation('publish_post',$1,$2::jsonb,$3) as post";
const original=(await db.query(query,[key,payload,actor])).rows[0].post;
await db.exec("insert into public.journal_key_checks(user_id,nonce,ciphertext) values(auth.uid(),repeat('ab',24),repeat('cd',32));insert into public.encrypted_journal_entries(id,user_id,format_version,nonce,ciphertext) values('38000000-0000-4000-8000-000000000011',auth.uid(),2,repeat('ef',24),repeat('42',40));");
await db.exec("reset role;");
const snapshot=await db.dumpDataDir("gzip");
assert.ok(snapshot.size>0);
await db.close();
const restored=new PGlite({loadDataDir:snapshot,extensions:{pgcrypto}});
try {
 await restored.exec(scope(actor));
 const replay=(await restored.query(query,[key,payload,actor])).rows[0].post;
 assert.equal(replay,original);
 const post=(await restored.query("select public.get_community_post($1) as post",[original])).rows[0].post;
 assert.equal(post.body,"Synthetic recovery data only");
 const envelope=(await restored.query("select format_version,ciphertext from public.encrypted_journal_entries")).rows;
 assert.deepEqual(envelope,[{format_version:2,ciphertext:"42".repeat(40)}]);
 await restored.exec("reset role;");
 await restored.exec(scope(other));
 assert.equal((await restored.query("select public.get_community_post($1) as post",[original])).rows[0].post,null);
 assert.equal((await restored.query("select * from public.encrypted_journal_entries")).rows.length,0);
 assert.equal((await restored.query("select has_table_privilege('authenticated','public.member_mutation_receipts','SELECT') as allowed")).rows[0].allowed,false);
 await restored.exec("reset role;");
 assert.equal((await restored.query("select count(*)::int as n from public.community_posts where id=$1",[original])).rows[0].n,1);
 console.log("PASS fresh database snapshot restore: owner-visible data, encrypted envelope, isolated account, and replay receipt");
} finally {await restored.close();}

