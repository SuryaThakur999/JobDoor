#!/usr/bin/env node
// Local scan service for the app: fresh listings on demand, one warm browser service.
//   node scanner/serve.mjs --port 4177
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { BloodService } from './blood.mjs';
import { scanMarkets } from './scan.mjs';
import { markets } from './boards.mjs';

const args=process.argv.slice(2);
const arg=(name,def)=>{const i=args.indexOf(`--${name}`);return i>=0?args[i+1]??def:def;};
const PORT=Number(arg('port','4177'));
const TTL=Number(arg('ttl','600'))*1000;
const blood=new BloodService({workers:Number(arg('workers','2')),inFlight:Number(arg('in-flight','8'))});
await blood.start();

let cache=new Map();let lastScan=0;let running=null;
async function scan(marketIds){
  if(running)return running;
  running=(async()=>{
    const {stats,jobs}=await scanMarkets({marketIds,blood,details:true});
    cache=new Map([[marketIds.join(','),{stats,jobs,at:Date.now()}]]);
    lastScan=Date.now();return {stats,jobs};
  })().finally(()=>{running=null;});
  return running;
}
// Board reads the browser tab makes today, answered by the local engine instead:
// one warm page service, one cache, no CORS and no per-host connection limit.
const BOARD_HOSTS=/^(boards-api\.greenhouse\.io|api\.lever\.co|api\.ashbyhq\.com|api\.smartrecruiters\.com|jobicy\.com|api\.yubhub\.co|[a-z0-9-]+\.jobs\.personio\.(de|com)|[a-z0-9-]+\.pinpointhq\.com|[a-z0-9-]+\.teamtailor\.com|[a-z0-9-]+\.recruitee\.com)$/i;
const pageCache=new Map();
const PAGE_TTL=5*60*1000;
async function readPage(url){
  const hit=pageCache.get(url);
  if(hit&&Date.now()-hit.at<PAGE_TTL)return {...hit,cached:true};
  let body='',content_type='';
  // Machine feeds come back as bytes; pages that need JavaScript go through the engine.
  try{
    const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000),headers:{Accept:'application/json, text/xml;q=0.9, text/plain;q=0.8, */*;q=0.5'}});
    const ct=r.headers.get('content-type')||'';
    if(r.ok&&/json|xml|text\/plain/i.test(ct)&&!/html/i.test(ct)){body=await r.text();content_type=ct;}
  }catch{}
  if(!body){const page=await blood.text(url);body=String(page.content||'');content_type=page.content_type||'';}
  const head=body.trimStart()[0];
  const type=head==='{'||head==='['?'application/json; charset=utf-8':head==='<'?'application/xml; charset=utf-8':(content_type||'text/plain; charset=utf-8');
  const entry={body,type,at:Date.now()};
  pageCache.set(url,entry);
  return {...entry,cached:false};
}
const json=(res,code,obj)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'*','Cache-Control':'no-store'});res.end(JSON.stringify(obj));};

const server=createServer(async(req,res)=>{
  const url=new URL(req.url,`http://127.0.0.1:${PORT}`);
  try{
    if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type'});return res.end();}
    if(url.pathname==='/proxy'){
      const target=url.searchParams.get('url')||'';
      let host;try{host=new URL(target).hostname;}catch{return json(res,400,{error:'bad_url'});}
      if(!BOARD_HOSTS.test(host))return json(res,403,{error:'host_not_allowed'});
      const page=await readPage(target);
      res.writeHead(200,{'Content-Type':page.type,'Access-Control-Allow-Origin':'*','Cache-Control':'no-store','X-JobDoor-Engine':page.cached?'cache':'blood'});
      return res.end(page.body);
    }
    if(url.pathname==='/health')return json(res,200,{ok:true,markets:Object.keys(markets),cachedAt:lastScan||null});
    if(url.pathname==='/listings'){
      const marketIds=String(url.searchParams.get('markets')||'leipzig').split(',').filter(m=>markets[m]);
      if(!marketIds.length)return json(res,400,{error:'unknown_market'});
      const key=marketIds.join(',');
      const hit=cache.get(key);
      if(hit&&Date.now()-hit.at<TTL)return json(res,200,{...hit,stats:{...hit.stats,cached:true}});
      const {stats,jobs}=await scan(marketIds);
      return json(res,200,{at:Date.now(),stats,jobs});
    }
    json(res,404,{error:'not_found'});
  }catch(e){json(res,500,{error:String(e.message||e)});}
});
// Keep the boards the app asks for warm, so its scan resolves from cache.
setInterval(()=>{
  for(const [target,entry] of pageCache){
    if(Date.now()-entry.at>240000)readPage(target).catch(()=>{});
  }
},60000).unref();
server.listen(PORT,'127.0.0.1',()=>process.stdout.write(`scan service on http://127.0.0.1:${PORT}\n`));
const stop=async()=>{server.close();await blood.stop();process.exit(0);};
process.on('SIGINT',stop);process.on('SIGTERM',stop);
