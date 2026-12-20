import assert from 'node:assert/strict';
import {test} from 'node:test';
import {tailorCv,intakeListing,kitFilename} from '../src/lib/application-kit.mjs';
const input='Alina Beispiel\nExperience · Example Co.\n- Coordinated student events and their budgets.\n- Built SQL queries and Python dashboards.\n\nEducation\nBA, 2025\n- Used Excel for an economics project.';
test('reorders only within a bullet list and preserves every CV line',()=>{
 const r=tailorCv(input,[{cv:'Built SQL queries and Python dashboards.'},{cv:'Used Excel for an economics project.'}]);
 assert.equal(r.reordered,true);assert.equal(r.highlighted,2);assert.match(r.lines.map(x=>x.value).join('\n'),/Example Co\.\n- Built SQL.*\n- Coordinated/);assert.deepEqual(r.lines.map(x=>x.value).sort(),input.split('\n').sort());
});
test('does not move ambiguous wraps or invent the job-only requirement',()=>{const text='Alina Beispiel\nRole\n- Worked as an editor.\n- Built SQL queries for internal use\n  with oversight.';const r=tailorCv(text,[{cv:'Built SQL queries for internal use'},{cv:'Led SAP integrations for the employer.'}]);assert.equal(r.reordered,false);assert.equal(r.highlighted,1);assert.equal(r.lines.map(x=>x.value).join('\n'),text);});
test('safe listing lead and neutral filename',()=>{assert.equal(intakeListing('https://www.arbeitnow.com/jobs/companies/C/one-42?cv=secret#apply'),'https://www.arbeitnow.com/jobs/companies/C/one-42');for(const url of ['javascript:alert(1)','https://arbeitnow.com@evil.example/jobs/x','https://evil.example/jobs/x','http://arbeitnow.com/jobs/x','https://arbeitnow.com:9443/jobs/x','https://arbeitnow.com/jobs/../transfer'])assert.equal(intakeListing(url),'');assert.equal(kitFilename('Éléa / München', 'cv','pdf'),'cv-elea-munchen.pdf');});
