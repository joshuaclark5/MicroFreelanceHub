const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(path,require){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports,require,console});return exports;}
const helper=load('app/lib/agreementInsertRetry.ts',require);
let owner='owner',rows=[],calls=0,mode='ok';
const db={auth:{getUser:async()=>({data:{user:owner?{id:owner}:null}})},from(){let filters={},payload;return {select(){return this},eq(k,v){filters[k]=v;return this},maybeSingle:async()=>({data:rows.find(r=>r.id===filters.id&&r.user_id===filters.user_id)||null}),insert(p){payload=p;return this},async single(){calls++;if(mode==='quota')return {error:{code:'23514',message:'private'}};if(rows.some(r=>r.id===payload.id))return {error:{code:'23505',message:'private'}};rows.push(payload);if(mode==='lost')throw Error('private transport detail');return {data:payload}}}}};
const {POST}=load('app/api/sow/route.ts',name=>name==='next/server'?{NextResponse:{json:(body,opts)=>({body,status:opts.status})}}:name==='slugify'?{default:s=>s.toLowerCase()}:name.includes('supabaseServer')?{createClient:()=>db}:name.includes('agreementInsertRetry')?helper:require(name));
const id='fdb69364-e322-460f-a8d5-b89d1078e1ce';const send=body=>POST({json:async()=>body});
(async()=>{
 owner=null;assert.equal((await send({})).status,401);assert.equal(calls,0);owner='owner';
 for(const body of [{},null,{request_id:'not-a-uuid'},{request_id:5}])assert.equal((await send(body)).status,400);
 assert.equal(calls,0);mode='lost';const first=await send({request_id:id,client_name:'Original',user_id:'attacker'});assert.equal(first.status,200);assert.equal(rows.length,1);assert.equal(rows[0].user_id,'owner');
 mode='quota';const retry=await send({request_id:id,client_name:'Changed'});assert.equal(retry.body.slug,first.body.slug);assert.equal(rows[0].client_name,'Original');assert.equal(calls,1);
 assert.equal((await send({request_id:'14ee96ef-d213-4139-bda8-63d4cb314dbc'})).status,409);
 owner='other';mode='ok';const denied=await send({request_id:id});assert.equal(denied.status,503);assert.ok(!JSON.stringify(denied).includes('private'));assert.equal(rows.length,1);
 console.log('PASS legacy actual handler: auth, required stable UUID, lost response recovery, same-ID replay at quota, original content retained, owner binding/isolation, quota409, sanitized uncertain503. Mock transport; no hosted writes.');
})().catch(e=>{console.error(e);process.exitCode=1});
