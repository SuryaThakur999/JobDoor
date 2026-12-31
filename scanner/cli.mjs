#!/usr/bin/env node
// Scan employer boards for fresh listings.
//   node scanner/cli.mjs --markets leipzig,berlin,frankfurt --out listings.json
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { withBlood } from './blood.mjs';
import { scanMarkets } from './scan.mjs';

const args=process.argv.slice(2);
const arg=(name,def)=>{const i=args.indexOf(`--${name}`);return i>=0?args[i+1]??def:def;};
const flag=name=>args.includes(`--${name}`);

const marketIds=String(arg('markets','leipzig,berlin,frankfurt')).split(',').map(x=>x.trim()).filter(Boolean);
const out=arg('out','');
const details=!flag('no-details');
const detailLimit=Number(arg('detail-limit','12'));
const port=Number(arg('port','9417'));

// Descriptions already read are reused, so a repeat scan only renders what is new.
const cacheFile=arg('cache','.scan-cache.json');
const cache=new Map(!flag('fresh')&&existsSync(cacheFile)?Object.entries(JSON.parse(readFileSync(cacheFile,'utf8'))):[]);
const result=await withBlood({port,workers:Number(arg('workers','2')),inFlight:Number(arg('in-flight','8')),log:flag('verbose')?m=>process.stderr.write(m+'\n'):()=>{}},async blood=>
  scanMarkets({marketIds,details,detailLimit,cache,blood,log:flag('verbose')?m=>process.stderr.write(m+'\n'):()=>{}}));
if(details)writeFileSync(cacheFile,JSON.stringify(Object.fromEntries(result.cache)));

const {stats,jobs}=result;
process.stdout.write(`${stats.listings} listings from ${stats.boardsOk}/${stats.boards} boards in ${(stats.ms/1000).toFixed(1)}s (${stats.withAdText} with ad text; ${stats.rendered} pages rendered, ${stats.cacheHits} reused)\n`);
if(stats.boardsFailed)process.stdout.write(`boards that failed: ${stats.boardsFailed} ${JSON.stringify(stats.failures)}\n`);
if(out){writeFileSync(out,JSON.stringify({scannedAt:new Date().toISOString(),stats,jobs},null,1));process.stdout.write(`written ${out}\n`);}
