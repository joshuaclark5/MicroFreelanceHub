const assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText, file);
const { tableOptions, projectTableRows } = require('../app/lib/projectTable.ts');
const projects = [
 { id:'p1', name:'Brand 10', stage_id:'s2', client_id:'c1', status:'active' },
 { id:'p2', name:'Brand 2', stage_id:'s1', client_id:'c2', status:'archived' },
 { id:'p3', name:'Follow-up', stage_id:'gone', client_id:'gone', status:'active' },
];
const tasks = [
 {id:'t1',project_id:'p1',status:'done',due_date:'2026-06-01'},
 {id:'t3',project_id:'p1',status:'open',due_date:'2026-12-05'},
 {id:'t2',project_id:'p1',status:'open',due_date:'2026-12-05'},
 {id:'t4',project_id:'p1',status:'open',due_date:null},
 {id:'t5',project_id:'p2',status:'open',due_date:'2026-12-04'},
 {id:'t6',project_id:'other',status:'open',due_date:'2026-11-30'}
];
const run=(query='',partial=false)=>projectTableRows(projects,[{id:'c1',name:'Zed'},{id:'c2',name:'Alpha'}],
 [{id:'s1',name:'Inquiry'},{id:'s2',name:'Delivery'}],tasks,tableOptions(new URLSearchParams(query)),'2026-12-05',partial);
const ids=rows=>rows.map(r=>r.project.id);
assert.deepEqual(ids(run()),['p2','p1','p3']);
assert.deepEqual(ids(run('order=name')),['p2','p1','p3']);
assert.deepEqual(ids(run('order=client')),['p2','p3','p1']);
assert.deepEqual(ids(run('status=active&stage=s2&attention=today')),['p1']);
assert.deepEqual(ids(run('stage=missing')),[]);
assert.deepEqual(ids(run('attention=late')),['p2']);
assert.deepEqual(ids(run('attention=none')),['p3']);
assert.deepEqual(ids(run('attention=none',true)),[]);
assert.equal(run('attention=today')[0].next.id,'t2');
assert.equal(run('attention=today')[0].open,3);
assert.equal(run('attention=none')[0].stage,'Stage unavailable');
assert.deepEqual(tableOptions(new URLSearchParams('status=invalid&order=invalid&attention=invalid')),
 {status:'',stage:'',attention:'',sort:'due'});
assert.deepEqual(ids(run()),['p2','p1','p3']);
assert.deepEqual(projects.map(p=>p.id),['p1','p2','p3']);
console.log('PASS project worklist: date and compound filters, name/client sorts, missing relations, deterministic next task, partial-load handling and no input mutation.');
