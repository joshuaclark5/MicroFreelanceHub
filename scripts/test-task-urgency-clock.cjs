const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),ts=require('typescript');
process.env.TZ='America/New_York';
const source=fs.readFileSync('app/workspace/Workspace.tsx','utf8');
const start=source.indexOf(' useEffect(()=>{',source.indexOf('const [taskToday,'));
const end=source.indexOf(' },[section]);',start)+' },[section]);'.length;
assert.ok(start>0&&end>start);
const clock=source.slice(start,end),helper={};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('app/lib/overviewTasks.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:helper,Date});
let instant='2026-12-27T04:59:59Z',day=null,cleanup,callback,intervals=0,cleared=0;
const listeners=new Map(),documentListeners=new Map();
class ClockDate extends Date {constructor(...args){super(...(args.length?args:[instant]));}}
const browser={setInterval(fn,ms){assert.equal(ms,30000);callback=fn;intervals++;return 123;},clearInterval(id){assert.equal(id,123);cleared++;},addEventListener(k,f){listeners.set(k,f);},removeEventListener(k,f){assert.equal(listeners.get(k),f);listeners.delete(k);}};
const document={addEventListener(k,f){documentListeners.set(k,f);},removeEventListener(k,f){assert.equal(documentListeners.get(k),f);documentListeners.delete(k);}};
const run=(section,window=browser)=>vm.runInNewContext(clock,{section,window,document,Date:ClockDate,browserCalendarDate:helper.browserCalendarDate,setTaskToday:v=>{day=v;},useEffect:f=>{cleanup=f();}});
run('clients');assert.equal(intervals,0);assert.equal(day,null);
run('tasks',undefined); // undefined default is browser in this harness; explicit SSR below.
assert.equal(intervals,1);assert.equal(day,'2026-12-26');
instant='2026-12-27T05:00:00Z';callback();assert.equal(day,'2026-12-27');
instant='2027-01-01T05:00:00Z';listeners.get('focus')();assert.equal(day,'2027-01-01');
instant='2026-03-08T07:00:00Z';documentListeners.get('visibilitychange')();assert.equal(day,'2026-03-08');
instant='2026-11-01T06:00:00Z';callback();assert.equal(day,'2026-11-01');
instant='2026-12-26T04:00:00Z';listeners.get('focus')();assert.equal(day,'2026-12-25');
assert.equal(intervals,1);cleanup();assert.equal(cleared,1);assert.equal(listeners.size,0);assert.equal(documentListeners.size,0);
let ssrWrites=0;vm.runInNewContext(clock,{section:'tasks',setTaskToday:()=>ssrWrites++,useEffect:f=>f()});assert.equal(ssrWrites,0);
assert.match(source,/useState<string\|null>\(null\)/);
console.log('PASS actual-source task clock: one shared timer, local midnight/year/DST/focus/visibility refresh, cleanup, non-task and SSR guards.');
