const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),ts=require('typescript'),assert=require('node:assert/strict');
let slots=[],cursor=0,effects=[],pending=[],dirty=false,timer;
const react={
 useState(initial){const i=cursor++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v;dirty=true;}];},
 useEffect(fn,deps){const i=cursor++;if(!effects[i]||deps.some((v,j)=>v!==effects[i][j])){effects[i]=deps;pending.push(fn);}},
 useMemo(fn){cursor++;return fn();}
};
const values=new Map(),writes=[];
const storage={getItem:k=>values.get(k)||null,setItem:(k,v)=>{writes.push([k,v]);values.set(k,v);}};
const win={localStorage:storage,setInterval:fn=>{timer=fn;return 1;},clearInterval(){}};
const cache=new Map();
function load(file){
 file=path.resolve(file);if(cache.has(file))return cache.get(file);
 const out={};cache.set(file,out);
 const requireLocal=name=>{
  if(name==='react')return react;
  if(name==='react/jsx-runtime')return {jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props}),Fragment:'fragment'};
  if(name.endsWith('.css'))return {};
  if(name.endsWith('/TimezoneSelect'))return {default:'TimezoneSelect'};
  if(name.startsWith('.')){const resolved=path.resolve(path.dirname(file),name);return load(fs.existsSync(resolved+'.ts')?resolved+'.ts':resolved+'.tsx');}
  throw Error('Unexpected dependency: '+name);
 };
 vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports:out,require:requireLocal,Intl,Date,window:win,console},{filename:file});
 return out;
}
const h=load('app/lib/calendarDisplayPreference.ts');
const {businessTimezone}=load('app/lib/businessTimezone.ts');
const canonical=z=>businessTimezone(z);
for(const [zone,date,offset] of [
 ['UTC','2026-01-01','UTC+00:00'],['America/New_York','2026-01-01','UTC-05:00'],
 ['America/New_York','2026-07-01','UTC-04:00'],['Asia/Kolkata','2026-07-01','UTC+05:30'],
 ['Asia/Kathmandu','2026-07-01','UTC+05:45'],['Australia/Lord_Howe','2026-01-01','UTC+11:00'],
 ['Australia/Lord_Howe','2026-07-01','UTC+10:30']
])assert.equal(h.currentUtcOffset(zone,new Date(date+'T12:00:00Z')),offset);
let p=h.readDisplayPreference('A',()=>storage,'Asia/Kathmandu');
assert.equal(p.zone,canonical('Asia/Kathmandu'));assert.equal(writes.length,0);
for(const bad of ['Mars/Olympus','+05:30',' GMT','America/New_York ',''])assert.equal(h.chooseDisplayPreference(p,'A',bad,()=>storage),p);
assert.equal(h.chooseDisplayPreference(p,'B','UTC',()=>storage),p);
p=h.chooseDisplayPreference(p,'A','America/New_York',()=>storage);
assert.equal(h.readDisplayPreference('A',()=>storage).zone,p.zone);
assert.notEqual(h.displayPreferenceKey('A'),h.displayPreferenceKey('B'));
const denied=()=>{throw Error('denied');};
assert.equal(h.readDisplayPreference('A',denied).status,'temporary');
assert.equal(h.chooseDisplayPreference(p,'A','UTC',denied).status,'temporary');
assert.equal(h.chooseDisplayPreference(h.readDisplayPreference('',denied),'','UTC',denied).status,'unknown');
values.set(h.displayPreferenceKey('corrupt'),'not-a-zone');
assert.equal(h.readDisplayPreference('corrupt',()=>storage,'Asia/Kolkata').zone,canonical('Asia/Kolkata'));
function reset(){slots=[];cursor=0;effects=[];pending=[];dirty=false;}
function render(fn,flush=true){
 cursor=0;dirty=false;let result=fn();
 if(flush){let rounds=0;while(pending.length||dirty){assert.ok(rounds++<12,'render settles');const tasks=pending;pending=[];tasks.forEach(fn=>fn());cursor=0;dirty=false;result=fn();}}
 return result;
}
reset();let actor='';let state=render(()=>h.useCalendarDisplayPreference(actor));const before=writes.length;
assert.equal(state.zone,h.browserDisplayZone());assert.match(state.disclosure,/identity unavailable/);
actor='A';state=render(()=>h.useCalendarDisplayPreference(actor),false);
assert.equal(state.ready,false);state.selectZone('UTC');assert.equal(writes.length,before);
state=render(()=>h.useCalendarDisplayPreference(actor));assert.equal(state.zone,canonical('America/New_York'));
actor='';state=render(()=>h.useCalendarDisplayPreference(actor));assert.equal(writes.length,before);
actor='A';state=render(()=>h.useCalendarDisplayPreference(actor));assert.equal(state.zone,canonical('America/New_York'));assert.equal(writes.length,before);
values.set(h.displayPreferenceKey('B'),'Asia/Kathmandu');
actor='B';state=render(()=>h.useCalendarDisplayPreference(actor),false);assert.equal(state.ready,false);
state.selectZone('America/New_York');assert.equal(values.get(h.displayPreferenceKey('B')),'Asia/Kathmandu');
state=render(()=>h.useCalendarDisplayPreference(actor));assert.equal(state.zone,canonical('Asia/Kathmandu'));
state.selectZone('Asia/Kolkata');state=render(()=>h.useCalendarDisplayPreference(actor));
assert.equal(values.get(h.displayPreferenceKey('B')),canonical('Asia/Kolkata'));
win.localStorage={getItem(){throw Error('denied');},setItem(){throw Error('denied');}};
reset();state=render(()=>h.useCalendarDisplayPreference('A'));state.selectZone('Asia/Kathmandu');
state=render(()=>h.useCalendarDisplayPreference('A'));assert.equal(state.zone,canonical('Asia/Kathmandu'));assert.match(state.disclosure,/temporary and is not saved/);win.localStorage=storage;
const Calendar=load('app/components/SchedulingCalendar.tsx').default;
const records={bookings:[{id:'b',attendee:'Synthetic',status:'confirmed',starts_at:'2026-01-01T00:30:00Z',ends_at:'2026-01-01T01:00:00Z',timezone:'UTC',answers:{}}],
 availability:[{id:'r',title:'Synthetic hours',timezone:'Asia/Kathmandu',active:true,weekday:4,start_minute:540,end_minute:600}]};
const snapshot=JSON.stringify(records);Object.freeze(records.bookings[0]);Object.freeze(records.availability[0]);Object.freeze(records.bookings);Object.freeze(records.availability);
function nodes(node){if(!node||typeof node!=='object')return [];if(Array.isArray(node))return node.flatMap(nodes);return [node,...nodes(node.props?.children)];}
function textOf(node){if(node==null||node===false)return '';if(Array.isArray(node))return node.map(textOf).join('');if(typeof node==='object')return textOf(node.props?.children);return String(node);}
reset();let props={...records,actorId:'A',displayMonth:'2026-01',onMonthChange:()=>{}};
let tree=render(()=>Calendar(props));
assert.ok(nodes(tree).some(n=>n.type==='h3'&&textOf(n)==='January 2026'));
let selector=nodes(tree).find(n=>n.type==='TimezoneSelect');
selector.props.onChange('UTC');tree=render(()=>Calendar(props));
assert.equal(values.get(h.displayPreferenceKey('A')),'UTC');
const shortcut=nodes(tree).find(n=>n.type==='button'&&textOf(n)==='View hours in Asia/Kathmandu');
assert.ok(shortcut);shortcut.props.onClick();tree=render(()=>Calendar(props));
assert.equal(values.get(h.displayPreferenceKey('A')),canonical('Asia/Kathmandu'));
assert.ok(textOf(tree).includes('UTC+05:45 now'));
props={...props,displayMonth:'2027-02'};tree=render(()=>Calendar(props));
assert.ok(nodes(tree).some(n=>n.type==='h3'&&textOf(n)==='February 2027'));
const savedWrites=writes.length;
props={...props,actorId:'',bookings:[],availability:[]};tree=render(()=>Calendar(props));
props={...props,...records,actorId:'A'};tree=render(()=>Calendar(props));
assert.equal(nodes(tree).find(n=>n.type==='TimezoneSelect').props.value,canonical('Asia/Kathmandu'));
assert.equal(writes.length,savedWrites);assert.equal(JSON.stringify(records),snapshot);
assert.ok(typeof timer==='function');timer();tree=render(()=>Calendar(props));
for(const [file,pattern] of [
 ['app/workspace/scheduling/page.tsx',/SchedulingCalendar actorId=\{data.actorId\}/],
 ['app/workspace/scheduling/calendar/page.tsx',/SchedulingCalendar actorId=\{!busy&&!error\?data\?\.actorId\|\|'' :''\}/]
]){
 const source=fs.readFileSync(file,'utf8');
 if(file.includes('/calendar/'))assert.ok(source.includes("actorId={actor.current}"),"retain the verified actor during reload so temporary display preferences survive");
 else assert.match(source,pattern);
}
for(const file of ['app/lib/calendarDisplayPreference.ts','app/components/SchedulingCalendar.tsx'])assert.doesNotMatch(fs.readFileSync(file,'utf8'),/\bfetch\s*\(|XMLHttpRequest|sendBeacon/);
console.log('PASS actual-source helper/hook/component: browser default, per-actor reload, missing identity, denied storage, invalid IANA, transition/load no-writes, both controls, controlled month, UTC/DST/fractional offsets, immutable records, page wiring, no network.');
