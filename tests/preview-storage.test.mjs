import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const entry=fileURLToPath(new URL('../server.mjs',import.meta.url));
const fixture=fileURLToPath(new URL('./fixtures/public-feed.json',import.meta.url));
async function reservePort(){
 const s=createServer();s.listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;
 await new Promise((res,rej)=>s.close(e=>e?rej(e):res()));return p;
}
function start(dir,port,extra={}){
 const env={...process.env};delete env.BEWERBUNGSDESK_DATA;delete env.BEWERBUNGSDESK_DISCOVERY_FIXTURE;
 return spawn(process.execPath,[entry],{cwd:dir,env:{...env,BEWERBUNGSDESK_PORT:String(port),HOME:dir,...extra},stdio:['ignore','pipe','pipe']});
}
async function ready(child){
 let trace=''; const ac=new AbortController();
 const done=once(child,'exit',{signal:ac.signal}).then(()=>{throw new Error('Preview exited before readiness');});
 const listen=new Promise(resolve=>child.stdout.on('data',data=>{trace+=data;if(trace.includes('JobDoor local:'))resolve();}));
 let timer;try{await Promise.race([done,listen,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Preview start timeout')),6000);})]);}finally{clearTimeout(timer);ac.abort();}
}
async function stop(child){if(!child||child.exitCode!==null||child.signalCode!==null)return;const exited=once(child,'exit');child.kill();await exited;}
async function read(base){const r=await fetch(base+'/api/state');assert.equal(r.status,200);return r.json();}
async function save(base,prev,name){
 const response=await fetch(base+'/api/state',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','X-Desk-Token':prev.csrf},body:JSON.stringify({revision:prev.revision,state:{...prev.state,profile:{...prev.state.profile,name}}})});
 assert.equal(response.status,200);
}

test('normal preview preserves same-process data without creating workspace files, and restart starts fresh',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'desk-session-'));const port=await reservePort();const base=`http://127.0.0.1:${port}`;let child;
 try{
  child=start(dir,port);await ready(child);
  const initial=await read(base);assert.equal(initial.storageMode,'session');await save(base,initial,'SYNTHETIC_STORAGE_PROBE');
  assert.equal((await read(base)).state.profile.name,'SYNTHETIC_STORAGE_PROBE');
  assert.deepEqual(await readdir(dir),[]);
  await stop(child);child=start(dir,port);await ready(child);
  assert.equal((await read(base)).state.profile.name,initial.state.profile.name);
  assert.deepEqual(await readdir(dir),[]);
 }finally{await stop(child);await rm(dir,{recursive:true,force:true});}
});

test('disk QA requires a fixture, is labeled, and persists only in the requested disposable directory',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'desk-synthetic-'));const port=await reservePort();const base=`http://127.0.0.1:${port}`;const disk=join(dir,'qa-db');let child;
 try{
  child=start(dir,port,{BEWERBUNGSDESK_DATA:disk});
  assert.notEqual((await once(child,'exit'))[0],0);
  assert.deepEqual(await readdir(dir),[]);
  child=start(dir,port,{BEWERBUNGSDESK_DATA:disk,BEWERBUNGSDESK_DISCOVERY_FIXTURE:fixture});await ready(child);
  const initial=await read(base);assert.equal(initial.storageMode,'synthetic-qa-disk');await save(base,initial,'SYNTHETIC_DISK_QA');
  await stop(child); assert.ok((await readFile(join(disk,'workspace.db'))).includes('SYNTHETIC_DISK_QA'));
  child=start(dir,port,{BEWERBUNGSDESK_DATA:disk,BEWERBUNGSDESK_DISCOVERY_FIXTURE:fixture});await ready(child);
  assert.equal((await read(base)).state.profile.name,'SYNTHETIC_DISK_QA');
 }finally{await stop(child);await rm(dir,{recursive:true,force:true});}
});
