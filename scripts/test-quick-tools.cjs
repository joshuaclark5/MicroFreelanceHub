// Run from repository root: node scripts/test-quick-tools.cjs
const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript')
function load(name,kit){
  const js=ts.transpileModule(fs.readFileSync('app/workspace/quick-tools/'+name+'.ts','utf8'),
    {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2017}}).outputText
  const output={}
  new Function('exports','require',js)(output,id=>{assert.equal(id,'./kit');return kit})
  return output
}
const kit=load('kit'),tools=['client','moneyTools','schedule','studio'].flatMap(n=>load(n,kit)[n])
assert.deepEqual(tools.map(t=>t.id),Array.from({length:35},(_,i)=>i+1))
assert.equal(new Set(tools.map(t=>t.title)).size,35)
const sample=t=>Object.fromEntries(t.fields.map(([key,,kind])=>[key,
  kind==='date'?'2028-02-29':kind==='time'?(key==='scheduleEnd'?'11:00':'10:00'):
  kind==='text'?'Studio':kind==='lines'?'One\nTwo':'2']))
for(const tool of tools){
  const v=sample(tool)
  assert.equal(tool.fields.length,Object.keys(v).length)
  const text=kit.prepare(tool,v)
  assert.ok(text.trim().length>5&&!/undefined|NaN|Infinity/.test(text),tool.title)
  for(const [key,,type] of tool.fields){
    assert.throws(()=>kit.prepare(tool,{...v,[key]:'  '}))
    if(!['text','lines'].includes(type))assert.throws(()=>kit.prepare(tool,{...v,[key]:'-1'}))
  }
}
const get=(n,patch)=>kit.prepare(tools[n-1],{...sample(tools[n-1]),...patch})
assert.match(get(3,{amount:'0.05',clientProbability:'10'}),/Weighted estimate: \$0\.01/)
assert.match(get(7,{hours:'1.15',rate:'0.10',costs:'0'}),/total: \$0\.12/)
assert.match(get(10,{amount:'100',extraHours:'2',rate:'5',extraCosts:'3'}),/\$113\.00/)
assert.match(get(11,{amount:'100.01',moneyToolsTax:'7.5'}),/Total: \$107\.51/)
assert.match(get(12,{amount:'99.99',moneyToolsDeposit:'50'}),/\$50\.00[\s\S]*\$49\.99/)
assert.throws(()=>get(12,{moneyToolsDeposit:'101'}))
assert.throws(()=>get(19,{date:'2027-02-29'}))
assert.throws(()=>get(20,{scheduleStart:'11:00'}))
assert.throws(()=>get(20,{scheduleDuration:'0'}))
assert.throws(()=>get(22,{scheduleCount:'53'}))
assert.match(get(22,{}),/2028-03-07/)
assert.match(get(24,{}),/No capacity/)
assert.throws(()=>get(30,{minutes:'1'}))
assert.equal(JSON.parse(get(31,{job:'A"B'})).project,'A"B')
assert.match(get(34,{actual:'a\na'}),/Repeated: a/)
console.log('PASS 35 worksheets, input guards, rounding, date, capacity, payload and field checks')
