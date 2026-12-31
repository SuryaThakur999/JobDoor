import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readBoard } from './providers.mjs';
import { pool } from './blood.mjs';

const ok=(body,type='application/json')=>async()=>({ok:true,status:200,headers:{get:()=>type},text:async()=>body});

test('greenhouse reads the documented feed',async()=>{
  const jobs=await readBoard({provider:'greenhouse',slug:'staffbase',label:'Staffbase'},{fetcher:ok(JSON.stringify({jobs:[{id:8940906002,title:'Customer Success Manager',absolute_url:'https://job-boards.greenhouse.io/staffbase/jobs/8940906002',location:{name:'Berlin, Germany'},content:'<p>Own <b>accounts</b></p>',first_published:'2026-12-01'}]}))});
  assert.equal(jobs.length,1);
  assert.equal(jobs[0].title,'Customer Success Manager');
  assert.equal(jobs[0].location,'Berlin, Germany');
  assert.equal(jobs[0].description,'Own accounts');
});

test('lever keeps location and plain description',async()=>{
  const jobs=await readBoard({provider:'lever',slug:'veeva',label:'Veeva',location:'Berlin'},{fetcher:ok(JSON.stringify([{id:'abc-1',text:'Marketing Manager',hostedUrl:'https://jobs.lever.co/veeva/abc-1',categories:{location:'Berlin',allLocations:['Berlin','Munich']},descriptionPlain:'Run campaigns',createdAt:1765000000000}]))});
  assert.equal(jobs[0].location,'Berlin; Munich');
  assert.equal(jobs[0].description,'Run campaigns');
});

test('personio xml lists every position',async()=>{
  const xml=`<?xml version="1.0"?><workzag-jobs><position><id>2747359</id><subcompany>Adragos</subcompany><office>Leipzig</office><additionalOffices><office>Sachsen</office></additionalOffices><name>Pharmakant</name><jobDescriptions><jobDescription><name>Tasks</name><value><![CDATA[<p>Mix</p>]]></value></jobDescription></jobDescriptions><employmentType>permanent</employmentType><applyUrl>https://adragos-leipzig.jobs.personio.de/job/2747359</applyUrl></position></workzag-jobs>`;
  const jobs=await readBoard({provider:'personio',slug:'adragos-leipzig',label:'Adragos',tld:'de'},{fetcher:ok(xml,'text/xml')});
  assert.equal(jobs.length,1);
  assert.equal(jobs[0].title,'Pharmakant');
  assert.equal(jobs[0].location,'Leipzig; Sachsen');
  assert.match(jobs[0].description,/Mix/);
});

test('rendered board reads posting links through the page service',async()=>{
  const blood={links:async()=>({data:[
    {url:'https://adragos-leipzig.jobs.personio.de/job/1600433',text:'Leitung Personal (m/w/d)'},
    {url:'https://adragos-leipzig.jobs.personio.de/',text:'Alle Stellen'},
  ]})};
  const jobs=await readBoard({provider:'personio-html',label:'Adragos',url:'https://adragos-leipzig.jobs.personio.de/',mode:'render'},{blood});
  assert.equal(jobs.length,1);
  assert.equal(jobs[0].id,'1600433');
  assert.equal(jobs[0].title,'Leitung Personal (m/w/d)');
});

test('a failing board does not fail the pool',async()=>{
  const out=await pool([1,2,3],2,async n=>{if(n===2)throw Error('boom');return n*2;});
  assert.deepEqual(out[0],2);
  assert.equal(out[1].error,'boom');
  assert.deepEqual(out[2],6);
});
