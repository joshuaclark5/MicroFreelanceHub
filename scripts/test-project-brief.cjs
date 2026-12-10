const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');

function load(file, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
  }).outputText, { exports, require: id => { assert.ok(dependencies[id]); return dependencies[id]; } });
  return exports;
}
const { projectBrief } = load('app/lib/projectBrief.ts', {
  './connectedWorkspace': load('app/lib/connectedWorkspace.ts')
});
const id = n => 'aaaaaaaa-aaaa-4aaa-8aaa-' + String(n).padStart(12, '0');
const records = { projects: [{ id:id(3), client_id:id(2), stage_id:id(1), status:'active' }],
  clients:[{id:id(2),name:'Client'}], stages:[{id:id(1),name:'Delivery'}], agreements:[],
  'available-agreements':[{id:id(7),title:'Independent draft',status:'Draft'}],
  tasks:[{id:id(8),project_id:id(4),status:'open',title:'Other project',due_date:'2026-01-01'}] };
const brief = () => projectBrief(id(3), records);
assert.equal(projectBrief('invalid',records),null); assert.equal(projectBrief(id(4),records),null);
assert.equal(brief().documents.length,0); assert.equal(brief().client.name,'Client');
assert.equal(brief().stage.name,'Delivery'); assert.equal(brief().action.href,'/workspace/agreements?project='+id(3));
records.agreements.push({id:id(10),project_id:id(4),agreement_id:id(7)}, {id:id(11),project_id:id(3),agreement_id:id(9)});
assert.equal(brief().unavailable,1); assert.equal(brief().documents.length,0);
assert.equal(brief().action,null,'An unresolved agreement link must not recommend planning a task');
records.agreements.push({id:id(12),project_id:id(3),agreement_id:id(7)});
assert.equal(brief().documents.length,1); assert.equal(brief().action,null,'Keep known documents accessible, without guessing the next action');
records.agreements=records.agreements.filter(link=>link.id!==id(11));
records['available-agreements'][0].provider_sign='fixture';
assert.equal(brief().action.href,'/sow/'+id(7)); assert.equal(brief().action.label,'Review linked agreement'); assert.equal(brief().documents.length,1);
records.tasks.push({id:id(15),project_id:id(3),title:'Unscheduled',status:'open'},
  {id:id(14),project_id:id(3),title:'Due soon',due_date:'2026-12-10',status:'open'},
  {id:id(13),project_id:id(3),title:'Done task',due_date:'2026-12-08',status:'done'});
assert.equal(brief().done,1); assert.equal(brief().open.length,2);
assert.equal(brief().action.href,'/workspace/tasks?task='+id(14)); assert.equal(brief().action.reason,'Due soon');
assert.equal(projectBrief(id(3),records,true).action,null);
records.projects[0].status='archived'; assert.equal(brief().action.label,'Review project tasks');
const stages=records.stages; records.stages=[]; assert.equal(brief().action,null);
records.stages=stages; records.clients=[]; assert.equal(brief().client,undefined); assert.equal(brief().action,null);
console.log('Project brief model passed: exact relations, missing records, task order, draft handoff, archive and partial-state behavior.');
