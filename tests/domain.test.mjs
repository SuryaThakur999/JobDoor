import assert from 'node:assert/strict';
import test from 'node:test';
import { assessReadiness, exampleDescription, GUIDANCE } from '../public/readiness.mjs';
import { blankWorkspace, readJob, evidenceMatch, draftText, externalLink, csvExport, planFor, fingerprint, canRehearse, DEMO_JOBS } from '../public/domain.mjs';
const read=(text,key)=>assessReadiness(text).find(r=>r.key===key).evidence;
const doc={letter:'Hello from a fixture',answers:'Demo answer'};
const state=blankWorkspace();const plan=planFor(DEMO_JOBS[0],state.profile,doc);
test('extracts exact B2 German requirement',()=>assert.deepEqual(read(exampleDescription.de,'german'),[{quote:'Mindestvoraussetzung: Deutsch B2.',rank:'required',level:'B2'}]));
test('online post can be English but explicitly require German',()=>{assert.equal(read('This posting is in English. German at C1 is required.','german')[0].level,'C1');});
test('optional skill stays optional',()=>assert.equal(read(exampleDescription.de,'english')[0].rank,'bonus'));
test('absence never implies permission to work',()=>assert.deepEqual(read(exampleDescription.en,'authorization'),[]));
test('two languages in a clause are not silently mapped to the same level',()=>assert.deepEqual(read('German or English at B2 is required.','german')[0],{quote:'German or English at B2 is required.',rank:'alternative',level:''}));
test('free-text signals ambiguous wording instead of making legal determination',()=>assert.equal(read('Our local team discusses visa sponsorship.','authorization')[0].rank,'mentioned'));
test('detects explicit German exemption',()=>assert.equal(read('German is not required.','german')[0].rank,'notRequired'));
test('official guidance points at vetted sources',()=>assert.match(GUIDANCE.academic.url,/^https:\/\/www\.bamf\.de\//));
test('refuses scripts, plaintext URLs and URL credentials',()=>{for(const url of ['javascript:alert(1)','http://example.org','https://user:secret@example.org'])assert.equal(externalLink(url),'');});
test('makes local role records only after title, company and text are present',()=>{assert.throws(()=>readJob({title:'Developer'}),/job_missing/);assert.equal(readJob({title:'Developer',company:'Test',description:'Demo',requirements:['SQL','SQL']}).requirements.length,1);});
test('fit coverage counts evidence only and says unknown if no requirements',()=>{const m=evidenceMatch(DEMO_JOBS[0],state.profile);assert.equal(m.matches,2);assert.equal(m.total,3);assert.equal(evidenceMatch({},state.profile).coverage,null);});
test('no invented accomplishments in draft output',()=>{const d=draftText(DEMO_JOBS[0],{name:'A',evidence:[]},'de');assert.doesNotMatch(d.letter,/Queried|Forecasting/);assert.doesNotMatch(d.letter,/Ergänze|\[Dein Name\]/);});
test('approved package fingerprint changes with exact questionnaire or CV fields',async()=>{assert.notEqual(await fingerprint(plan),await fingerprint({...plan,answers:'Changed'}));assert.notEqual(await fingerprint(plan),await fingerprint({...plan,resume:'Changed'}));});
test('rehearsal requires flag, synthetic job, unchanged approval and freshness',async()=>{const base={enabled:true,demo:true,job:DEMO_JOBS[0],plan,approval:{expires:99,digest:await fingerprint(plan)},now:50};assert.equal(await canRehearse(base),true);for(const change of [{enabled:false},{now:100},{demo:false},{plan:{...plan,letter:'New'}}])assert.equal(await canRehearse({...base,...change}),false);});
test('CSV notes cannot be interpreted as spreadsheet formulas',()=>assert.match(csvExport({[DEMO_JOBS[0].id]:{stage:'draft',notes:'=1+1'}},DEMO_JOBS),/"'=1\+1"/));
test('preserves independently scoped CEFR levels and document-language choices',()=>{
 let v=assessReadiness('Sehr gutes Deutsch (mindestens C1) und gutes Englisch (mindestens B2)');
 assert.equal(v[0].evidence[0].level,'C1');assert.equal(v[1].evidence[0].level,'B2');
 assert.deepEqual(read('CV and cover letter (English or German)','german'),[]);
 assert.deepEqual(read('Average grade of 2.0 (or non-German equivalent)','german'),[]);
 assert.equal(read('German skills are a plus','german')[0].rank,'bonus');
});
test('holds permit and sponsorship inference at the exact statement',()=>{
 assert.equal(read('An already existing residence and work permit for Germany are not necessarily required.','authorization')[0].rank,'ambiguous');
 assert.equal(read('We cannot sponsor a visa.','authorization')[0].rank,'restriction');
});
test('keeps a degree language version and permission different from an explicit rule',()=>{
 assert.equal(read('Fluency (minimum C1) in English and German is required for this role','german')[0].level,'C1');
 assert.equal(read('Fluency (minimum C1) in English and German is required for this role','english')[0].level,'C1');
});
test('scope keeps experience requirements and optional tools separate',()=>{
 const input="Who you are\n- have hands-on programming experience, ideally in Java.\n- want broad experience.\nBonus:\n- Experience with React\n- First practical experience through relevant internships (ideally in the automotive industry)";
 const evidence=read(input,'experience');assert.ok(evidence.some(e=>e.rank==='listed'&&e.quote.includes('hands-on programming')));assert.ok(evidence.some(e=>e.rank==='bonus'&&e.quote.includes('React')));assert.ok(!evidence.some(e=>e.quote.startsWith('want broad')));
});
test('near-graduation language prevents inference of mandatory graduation at application',()=>{
 const input='Du bist Absolvent:in oder beabsichtigst, in Kürze dein Studium zu beenden?\nErfolgreich abgeschlossenes Studium der Informatik\n## Dein Skillset:\nErfolgreich abgeschlossenes Studium der Informatik\nDeutsch (C1) und gutes Englisch\nErste praktische Erfahrung durch Praktika';
 assert.ok(read(input,'education').some(e=>e.rank==='timing'));assert.ok(read(input,'education').some(e=>e.rank==='listed'));assert.ok(read(input,'education').every(e=>e.rank!=='required'));
 assert.equal(read(input,'german')[0].rank,'listed');assert.equal(read(input,'german')[0].level,'C1');
});
test('CEFR under shared hard wording stays scoped and no source line is manufactured',()=>{
 const q='Fluency in German (C2 level) and English is needed.';assert.equal(read(q,'german')[0].level,'C2');assert.equal(read(q,'german')[0].rank,'required');assert.equal(read(q,'english')[0].level,'');
});
test('an optional toolkit clause does not soften a separate hands-on AI criterion',()=>{
 const clause='Familiarity with cloud services is a plus, and you have hands-on experience building modern AI applications';
 const evidence=read(`Experience and Skills:\n- ${clause}`,'experience');
 assert.deepEqual(evidence.map(e=>[e.rank,e.quote]),[['listed','you have hands-on experience building modern AI applications']]);
});
