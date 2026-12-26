'use strict';
// Actual-source integrated CRM expected-close regression. Read-only.
// node scripts/test-crm-close-display.cjs [repo-path]
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),{test}=require('node:test');
const {createRequire}=require('node:module');
const repo=process.argv.slice(2).find(x=>!x.startsWith('--'))||path.resolve(__dirname,'..');
const req=createRequire(path.join(repo,'package.json'));
const ts=req('typescript'),React=req('react'),{renderToStaticMarkup}=req('react-dom/server');
const rel='app/components/workspace-crm/CrmWorkspace.tsx';
const original=fs.readFileSync(path.join(repo,rel),'utf8').replace(/\r\n/g,'\n');
function applyPatch(source,patch){
 const lines=source.split('\n');if(lines.at(-1)==='')lines.pop();
 const diff=patch.replace(/\r\n/g,'\n').split('\n');
 assert.equal(diff.shift(),'--- a/'+rel);assert.equal(diff.shift(),'+++ b/'+rel);
 const result=[];let cursor=0;
 for(let i=0;i<diff.length;){
  if(diff[i]===''&&i===diff.length-1)break;
  const h=/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(diff[i++]);assert.ok(h,'Expected hunk header');
  const start=Number(h[1])-1;assert.ok(start>=cursor);result.push(...lines.slice(cursor,start));cursor=start;
  let oldCount=0,newCount=0;
  while(i<diff.length&&!diff[i].startsWith('@@')&&!(diff[i]===''&&i===diff.length-1)){
   const line=diff[i++],kind=line[0],body=line.slice(1);
   assert.ok([' ','+','-'].includes(kind),'Unexpected patch directive');
   if(kind!=='+' ){assert.equal(lines[cursor++],body,'Patch context drift');oldCount++;}
   if(kind!=='-'){result.push(body);newCount++;}
  }
  assert.equal(oldCount,Number(h[2]??1));assert.equal(newCount,Number(h[4]??1));
 }
 result.push(...lines.slice(cursor));return result.join('\n')+'\n';
}
const integrated=true;
const candidate=integrated?original:applyPatch(original,fs.readFileSync(path.join(__dirname,'impl.patch'),'utf8'));
const ast=ts.createSourceFile('CrmWorkspace.tsx',candidate,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
assert.equal(ast.parseDiagnostics.length,0,'Full proposed component must parse');
const helper=ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='ExpectedClose');
assert.ok(helper,'ExpectedClose helper must exist in actual proposed source');
let card;
function visit(n){if(ts.isJsxElement(n)&&n.openingElement.tagName.getText(ast)==='article')card=n;ts.forEachChild(n,visit);}
visit(ast);assert.ok(card,'Actual CRM card JSX must exist');
const helperText=helper.getText(ast),cardText=card.getText(ast);
function evaluate(source,globals={}){
 const compiled=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX},reportDiagnostics:true});
 assert.equal((compiled.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
 const exports={};vm.runInNewContext(compiled.outputText,{exports,require:req,Date,Number,...globals});return exports;
}
const lib=evaluate(fs.readFileSync(path.join(repo,'app/lib/workspaceCrm.ts'),'utf8'));
const subject=evaluate('export '+helperText+`\nexport function Card(row:any,data:any){const disabled=true,actor={current:data.actorId};const editRow=()=>{throw Error('Unexpected mutation')},timeline=editRow;const validId=()=>false;const Link='a';return (${cardText});}`,{crmMoney:lib.crmMoney});
const render=value=>renderToStaticMarkup(React.createElement(subject.ExpectedClose,{value}));
const base={clientId:'12345678-1234-1234-1234-123456789abc',title:'Synthetic test opportunity',stage:'lead',amountMinor:null,currency:'USD',expectedClose:null,followUp:null,reason:''};
const validDates=['2000-01-01','2000-02-29','2024-02-29','2026-12-26','2026-12-31','2096-02-29','2099-12-31'];
const invalidDates=[null,undefined,'',false,0,20261226,{},[],new Date('2026-12-26'),'2026-02-29','2026-02-30','2026-04-31','2026-00-10','2026-13-01','2026-01-00','2026-01-32','1900-02-29','1999-12-31','2100-01-01','2100-02-29','2026-1-01','2026-01-1','26-01-01',' 2026-12-26','2026-12-26 ','2026-12-26\n','2026-12-26T00:00:00Z','2026-12-26T00:00:00-05:00','12/26/2026','<img src=x onerror=alert(1)>','Invalid Date'];
test('valid date-only values render unchanged with semantic time',()=>{for(const date of validDates){const html=render(date);assert.ok(html.includes(`<time dateTime="${date}">${date}</time>`),html);assert.ok(html.includes('EXPECTED CLOSE'));assert.ok(!html.includes('Not set'));}});
test('invalid and missing dates render neutral fallback without a time element',()=>{for(const value of invalidDates){const html=render(value);assert.ok(html.includes('<strong>Not set</strong>'),String(value));assert.ok(!html.includes('<time'));assert.ok(!html.includes('<img'));}});
test('display contract agrees with existing actual-source input validation across 38,400 date candidates',()=>{for(let year=2000;year<=2099;year++)for(let month=1;month<=12;month++)for(let day=1;day<=32;day++){
 const value=`${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
 let accepted=true;try{lib.opportunityInput({...base,expectedClose:value});}catch{accepted=false;}
 const tree=subject.ExpectedClose({value});const content=tree.props.children[1].props.children;
 assert.equal(React.isValidElement(content),accepted,value);if(accepted){assert.equal(content.type,'time');assert.equal(content.props.dateTime,value);assert.equal(content.props.children,value);}
}});
test('date-only output is timezone-independent',()=>{const before=process.env.TZ;try{const expected=validDates.map(render);for(const tz of ['UTC','America/Los_Angeles','Pacific/Kiritimati','America/New_York']){process.env.TZ=tz;assert.deepEqual(validDates.map(render),expected);}}finally{if(before===undefined)delete process.env.TZ;else process.env.TZ=before;}});
test('actual CRM card binds expected_close separately from preserved follow_up',()=>{for(const stage of lib.crmStages){const row={id:'test',client_id:base.clientId,title:base.title,stage,amount_minor:null,currency:'USD',expected_close:'2026-12-26',follow_up:'2027-01-10'};const html=renderToStaticMarkup(subject.Card(row,{actorId:'actor',clients:[{id:base.clientId,name:'Synthetic client'}]}));assert.equal((html.match(/EXPECTED CLOSE/g)||[]).length,1);assert.ok(html.includes('<time dateTime="2026-12-26">2026-12-26</time>'));assert.ok(html.includes('<span>NEXT FOLLOW-UP</span><strong>2027-01-10</strong>'));assert.ok(!/overdue|urgent|due today|due soon|days? (left|late)|close now/i.test(html));}});
test('actual closed cards keep neutral fallback and never invent a date',()=>{for(const stage of ['won','lost'])for(const value of [null,'2026-02-30']){const html=renderToStaticMarkup(subject.Card({id:'test',client_id:base.clientId,title:base.title,stage,amount_minor:null,currency:'USD',expected_close:value,follow_up:null},{actorId:'actor',clients:[]}));assert.ok(html.includes('<span>EXPECTED CLOSE</span><strong>Not set</strong>'));assert.ok(html.includes('Not scheduled'));assert.ok(!html.includes('<time'));assert.ok(!/overdue|urgent|due soon|due today/i.test(html));}});
test('proposed source has no dates inferred from follow-up or current time',()=>{assert.ok(cardText.includes('<ExpectedClose value={row.expected_close}/>'));assert.ok(!/follow_up|stage|Date\.now|new Date\(\)|fetch\(|onClick|useEffect|useState/.test(helperText));});
test('patch only adds helper and expected-close binding; all prior production source is unchanged',()=>{if(integrated)return;assert.equal(candidate.replace(helperText+'\n','').replace('<ExpectedClose value={row.expected_close}/>',''),original);});
console.log('Mode: '+(integrated?'integrated actual source':'actual repository source + in-memory impl.patch')+'; no repository files written.');
