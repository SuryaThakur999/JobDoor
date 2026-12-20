import { createServer } from 'node:http';
import { readFileSync, mkdirSync, chmodSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { timingSafeEqual, randomBytes, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { makeDiscovery, parseFeed } from './discovery.mjs';
import { blankWorkspace, DEMO_JOBS, fingerprint } from './public/domain.mjs';

const ROOT=fileURLToPath(new URL('.',import.meta.url));
const PORT=Number(process.env.BEWERBUNGSDESK_PORT||'3965');
if(!Number.isInteger(PORT)||PORT<1024||PORT>65535)throw Error('Invalid localhost port');
const ORIGIN=`http://127.0.0.1:${PORT}`, HOST=`127.0.0.1:${PORT}`;
const rawDiskDir=process.env.BEWERBUNGSDESK_DATA;
if(rawDiskDir&&!process.env.BEWERBUNGSDESK_DISCOVERY_FIXTURE)throw Error('Disk mode is a synthetic QA-only path; use the default in-memory preview.');
const storageMode=rawDiskDir?'synthetic-qa-disk':'session';
process.umask(0o077);
const memory=storageMode==='session';
const storeFile=memory?':memory:':join(resolve(rawDiskDir),'workspace.db');
if(!memory)mkdirSync(resolve(rawDiskDir),{recursive:true,mode:0o700});
const db=new DatabaseSync(storeFile);
if(!memory)chmodSync(storeFile,0o600);
db.exec('PRAGMA journal_mode=DELETE; PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY CHECK (id=1), revision INTEGER NOT NULL, state TEXT NOT NULL); CREATE TABLE IF NOT EXISTS rehearsal (id TEXT PRIMARY KEY, digest TEXT NOT NULL, expires INTEGER NOT NULL, receipt TEXT);');
db.prepare('INSERT OR IGNORE INTO workspace VALUES(1,0,?)').run(JSON.stringify(blankWorkspace()));
const getState=()=>{const row=db.prepare('SELECT revision,state FROM workspace WHERE id=1').get();return {revision:row.revision,state:JSON.parse(row.state)};};
const assets=new Map([
 ['/', ['index.html','text/html; charset=utf-8']], ['/jobdoor.svg',['jobdoor.svg','image/svg+xml']], ['/app.css',['app.css','text/css; charset=utf-8']], ['/app.mjs',['app.mjs','text/javascript; charset=utf-8']], ['/domain.mjs',['domain.mjs','text/javascript; charset=utf-8']], ['/labels.mjs',['labels.mjs','text/javascript; charset=utf-8']], ['/readiness.mjs',['readiness.mjs','text/javascript; charset=utf-8']], ['/backup.mjs',['backup.mjs','text/javascript; charset=utf-8']], ['/handoff.mjs',['handoff.mjs','text/javascript; charset=utf-8']], ['/print-clean.mjs',['print-clean.mjs','text/javascript; charset=utf-8']]
]);
const discovery=getDiscovery();
function getDiscovery(){
 const fixture=process.env.BEWERBUNGSDESK_DISCOVERY_FIXTURE;
 if(fixture){const jobs=parseFeed(JSON.parse(readFileSync(fixture,'utf8')));return async()=>({source:'Arbeitnow (test fixture)',retrieved:new Date().toISOString(),cached:false,fixture:true,jobs});}
 return makeDiscovery();
}
const csrf=randomBytes(32).toString('hex');
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};
const json=(r,code,obj)=>{r.writeHead(code,{...headers,'Content-Type':'application/json; charset=utf-8'});r.end(JSON.stringify(obj));};
const isObject=(x)=>x&&typeof x==='object'&&!Array.isArray(x);
const tokenMatches=(x)=>Buffer.byteLength(x??'')===csrf.length&&timingSafeEqual(Buffer.from(x),Buffer.from(csrf));
async function readJson(req,max=1500000){if(!String(req.headers['content-type']).startsWith('application/json'))throw Error('content_type');let len=0;const bytes=[];for await(const b of req){len+=b.length;if(len>max)throw Error('too_large');bytes.push(b);}return JSON.parse(Buffer.concat(bytes));}
const allowedStates=new Set(['interested','draft','review','applied','interview','closed']);
function stateOK(s){return isObject(s)&&s.version===1&&['de','en'].includes(s.locale)&&typeof s.demo==='boolean'&&typeof s.sandboxEnabled==='boolean'&&isObject(s.profile)&&Array.isArray(s.profile.evidence)&&s.profile.evidence.length<=120&&Array.isArray(s.jobs)&&s.jobs.length<=300&&s.jobs.every(j=>isObject(j)&&typeof j.id==='string'&&typeof j.company==='string'&&typeof j.title==='string'&&typeof j.description==='string'&&Array.isArray(j.requirements)&&j.requirements.every(r=>typeof r==='string'))&&new Set(s.jobs.map(j=>j.id)).size===s.jobs.length&&isObject(s.entries)&&Object.values(s.entries).every(e=>isObject(e)&&allowedStates.has(e.stage))&&isObject(s.drafts)&&isObject(s.approvals)&&Array.isArray(s.receipts)&&s.receipts.length<=300;}
function validPlan(plan){if(!isObject(plan)||plan.provider!=='sandbox'||plan.recipient!=='training@example.invalid')return false;const demo=DEMO_JOBS.find(j=>j.id===plan.id);return Boolean(demo&&demo.company===plan.company&&demo.title===plan.role&&plan.source==='demo only'&&['letter','resume','answers'].every(key=>typeof plan[key]==='string'&&plan[key].length<=12000)&&plan.letter.trim()&&plan.resume.trim());}
const app=createServer(async(req,res)=>{
 try{
  if(req.headers.host!==HOST||req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&req.headers.origin!==ORIGIN))return json(res,403,{error:'wrong_origin'});
  const url=new URL(req.url,ORIGIN); const pathname=url.pathname;
  if(req.method==='GET'&&assets.has(pathname)){
    const [file,type]=assets.get(pathname);res.writeHead(200,{...headers,'Content-Type':type});res.end(readFileSync(join(ROOT,'public',file)));return;
  }
  if(req.method==='GET'&&pathname==='/api/state')return json(res,200,{...getState(),csrf,storageMode});
  if(req.method!=='POST')return json(res,404,{error:'route_missing'});
  if(req.headers.origin!==ORIGIN||!tokenMatches(req.headers['x-desk-token']))return json(res,403,{error:'approval_required'});
  if(pathname==='/api/discovery'){
    const payload=await readJson(req,4096);if(!isObject(payload)||payload.load!==true||Object.keys(payload).length!==1)return json(res,400,{error:'approval_required'});
    try{return json(res,200,await discovery());}catch(error){return json(res,error.message==='source_rate_limit'?429:503,{error:'source_unavailable'});}
  }
  if(pathname==='/api/reset'){
    const {revision,confirmed}=await readJson(req,4096);if(confirmed!==true||!Number.isSafeInteger(revision))return json(res,400,{error:'approval_required'});
    let next;db.exec('BEGIN IMMEDIATE');try{const current=getState();if(current.revision!==revision){db.exec('ROLLBACK');return json(res,409,{error:'state_conflict'});}
      next={...blankWorkspace({demo:false}),locale:current.state.locale};db.prepare('UPDATE workspace SET state=?, revision=revision+1 WHERE id=1').run(JSON.stringify(next));db.exec('DELETE FROM rehearsal; COMMIT');
    }catch(e){db.exec('ROLLBACK');throw e;}return json(res,200,{revision:revision+1,state:next});
  }
  if(pathname==='/api/state'){
    const {revision,state}=await readJson(req);
    if(!Number.isSafeInteger(revision)||!stateOK(state))return json(res,400,{error:'wrong_state'});
    const revised=db.prepare('UPDATE workspace SET state=?, revision=revision+1 WHERE id=1 AND revision=?').run(JSON.stringify(state),revision);
    if(revised.changes!==1)return json(res,409,{error:'state_conflict'});
    if(!state.sandboxEnabled||!state.demo)db.prepare('DELETE FROM rehearsal WHERE receipt IS NULL').run();
    return json(res,200,{revision:revision+1});
  }
  if(pathname==='/api/rehearsal/approve'||pathname==='/api/rehearsal/send'){
    const {plan,confirmed,id}=await readJson(req,70000);const {state}=getState();
    if(!state.sandboxEnabled||!state.demo||!validPlan(plan)||confirmed!==true)return json(res,403,{error:'sandbox_refused'});
    const digest=await fingerprint(plan);
    if(pathname.endsWith('/approve')){
      const approvalId=randomUUID(),expires=Date.now()+10*60*1000;
      db.prepare('DELETE FROM rehearsal WHERE receipt IS NULL AND expires < ?').run(Date.now());
      db.prepare('INSERT INTO rehearsal VALUES(?,?,?,NULL)').run(approvalId,digest,expires);
      return json(res,200,{approvalId,expires});
    }
    if(typeof id!=='string')return json(res,400,{error:'wrong_approval'});
    const record=db.prepare('SELECT digest,expires,receipt FROM rehearsal WHERE id=?').get(id);
    if(!record||record.digest!==digest)return json(res,409,{error:'package_changed'});
    if(record.receipt)return json(res,200,{...JSON.parse(record.receipt),duplicate:true});
    if(record.expires<Date.now())return json(res,403,{error:'approval_expired'});
    const prior=db.prepare('SELECT receipt FROM rehearsal WHERE digest=? AND receipt IS NOT NULL LIMIT 1').get(digest);
    if(prior)return json(res,200,{...JSON.parse(prior.receipt),duplicate:true});
    // Fixture adapter only. No sockets, email, employer URLs or AI provider calls.
    const receipt={id:randomUUID(),at:new Date().toISOString(),jobId:plan.id,status:'rehearsed',transport:'sandbox',delivered:false};
    db.prepare('UPDATE rehearsal SET receipt=? WHERE id=?').run(JSON.stringify(receipt),id);
    return json(res,200,receipt);
  }
  return json(res,404,{error:'route_missing'});
 }catch(err){if(!res.headersSent)json(res,err.message==='too_large'?413:400,{error:'request_invalid'});}
});
app.listen(PORT,'127.0.0.1',()=>{console.log(`JobDoor local: ${ORIGIN}`);});
