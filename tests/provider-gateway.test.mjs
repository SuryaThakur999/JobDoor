import test from 'node:test';import assert from 'node:assert/strict';
import { makeInferenceScope, inferenceDigest, runApprovedInference, CHATGPT_RESPONSES, LOCAL_MODEL_CHAT, completedText } from '../provider-gateway.mjs';
const scope=makeInferenceScope({provider:'chatgpt',account:'test-profile',model:'not-a-real-model',locale:'de',jobText:'German role with SQL.',evidence:[{id:'e1',quote:'SQL used in a synthetic record.',email:'discard@example.invalid'}]});
const sample={draft:'Entwurf für eine Beispielstelle.',evidenceIds:['e1'],openQuestions:['Ein Beispiel prüfen.']};
const identity={account:scope.account,verified:true,planEnabled:true,paidOverageDisabled:true,models:[scope.model],scopes:['chatgpt.tokens.use.direct'],token:'fixture-only-not-a-secret'};
const consent=s=>({confirmed:true,expires:100000,digest:inferenceDigest(s)});
const ev=(type,rest={})=>`data: ${JSON.stringify({type,...rest})}\r\n\r\n`;
const good=new TextEncoder().encode(ev('response.output_text.delta',{delta:JSON.stringify(sample)})+ev('response.completed'));
const fixtureWithChunks=async()=>new Response(new ReadableStream({start(c){for(let i=0;i<good.length;i+=11)c.enqueue(good.slice(i,i+11));c.close();}}));
test('ChatGPT account transport uses the documented endpoint, no store, and no tools',async()=>{
 const r=await runApprovedInference({scope,consent:consent(scope),identity,now:100,transport:async(url,opts)=>{assert.equal(url,CHATGPT_RESPONSES);assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');const body=JSON.parse(opts.body);assert.equal(body.store,false);assert.equal(body.stream,true);assert.deepEqual(Object.keys(body).sort(),['input','instructions','model','store','stream']);assert.doesNotMatch(opts.body,/discard@example.invalid|test-profile/);return fixtureWithChunks();}});
 assert.deepEqual(r,{...sample,needsHumanReview:true});
});
test('changed content, expiry and unverified plan never contact providers',async()=>{
 let hit=0;const transport=async()=>{hit++;throw Error('unexpected connection');};
 await assert.rejects(runApprovedInference({scope:{...scope,jobText:'Changed'},consent:consent(scope),identity,now:100,transport}),/approval_required/);
 await assert.rejects(runApprovedInference({scope,consent:consent(scope),identity,now:100000,transport}),/approval_required/);
 await assert.rejects(runApprovedInference({scope,consent:consent(scope),identity:{...identity,paidOverageDisabled:false},now:100,transport}),/account_not_verified/);
 await assert.rejects(runApprovedInference({scope,consent:consent(scope),identity:{...identity,account:'wrong'},now:100,transport}),/account_not_verified/);
 assert.equal(hit,0);
});
test('partial stream and delayed quota error cannot become success',async()=>{
 await assert.rejects(completedText(new Response(ev('response.output_text.delta',{delta:'partial'})).body),/incomplete_stream/);
 await assert.rejects(completedText(new Response(ev('response.output_text.delta',{delta:'partial'})+ev('response.failed',{response:{error:{code:'subscription_sharing_usage_limit_exceeded'}}})).body),/plan_limit/);
});
test('an invalid evidence reference and provider error are not silently retried',async()=>{
 let hit=0; const malformed=ev('response.output_text.delta',{delta:JSON.stringify({...sample,evidenceIds:['invented']})})+ev('response.completed');
 await assert.rejects(runApprovedInference({scope,consent:consent(scope),identity,now:100,transport:async()=>{hit++;return new Response(malformed);}}),/invalid_output/);assert.equal(hit,1);
});
test('locally verified Ollama is the only local route, and it uses structured outputs',async()=>{
 const local={...scope,provider:'ollama',account:'local-user',model:'fixture:2b'};const localId={account:local.account,cloudDisabled:true,verifiedSidecar:true,models:[local.model]};let hit=0;
 const transport=async(url,opts)=>{hit++;assert.equal(url,LOCAL_MODEL_CHAT);const b=JSON.parse(opts.body);assert.equal(b.format.additionalProperties,false);assert.equal(b.stream,false);assert.equal(opts.headers.Authorization,undefined);return new Response(JSON.stringify({done:true,message:{content:JSON.stringify(sample)}}));};
 await assert.rejects(runApprovedInference({scope:local,consent:consent(local),identity:{...localId,cloudDisabled:false},now:100,transport}),/local_model_not_verified/);
 assert.deepEqual(await runApprovedInference({scope:local,consent:consent(local),identity:localId,now:100,transport}),{...sample,needsHumanReview:true});assert.equal(hit,1);
});
