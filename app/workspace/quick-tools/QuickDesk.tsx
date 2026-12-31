'use client'

import {useRef,useState} from 'react'
import {steps} from './flow'
import {client} from './client'
import {moneyTools} from './moneyTools'
import {schedule} from './schedule'
import {studio} from './studio'
import {prepare,type Values,type Tool} from './kit'

const groups:[string,Tool[]][]=[
  ['Clients & projects',client],['Estimates & money',moneyTools],
  ['Scheduling & team',schedule],['Planning & delivery',studio]
]
const tools=groups.flatMap(([,items])=>items)
const initial=tools.find(t=>t.id===8) || tools[0]

export default function QuickDesk(){
  const [packet,setPacket]=useState<Record<number,string>>({})
  const [reference,setReference]=useState('')
  const [tool,setTool]=useState(initial)
  const [values,setValues]=useState<Values>({})
  const [query,setQuery]=useState('')
  const [result,setResult]=useState('')
  const [error,setError]=useState('')
  const [reset,setReset]=useState(false)
  const [estimatedPrice,setEstimatedPrice]=useState(false)
  const title=useRef<HTMLHeadingElement>(null)
  const resultHeading=useRef<HTMLHeadingElement>(null)
  const matches=tools.filter(t=>(t.title+' '+t.hint).toLowerCase().includes(query.trim().toLowerCase()))
  function update(patch:Values,fromEstimate=false){
    // An edited price belongs to the user. A copied price belongs to the
    // estimate until the user overrides it or changes a pricing input.
    if('amount' in patch)setEstimatedPrice(fromEstimate)
    else if(estimatedPrice && ['hours','rate','costs','job'].some(
      key=>key in patch && patch[key]!==values[key]
    )){
      patch={...patch,amount:''}
      setEstimatedPrice(false)
    }
    // Drop every affected result, even if it is not currently visible.
    setPacket(old=>Object.fromEntries(Object.entries(old).filter(([id])=>
      !tools.find(t=>t.id===Number(id))!.fields.some(([key])=>key in patch && patch[key]!==values[key])
    )))
    setValues(old=>({...old,...patch}))
  }
  function invalidate(){setError('');setResult('');setReset(false)}
  function change(t:Tool,focus=false,context=''){
    setReference(context)
    invalidate();setTool(t);setQuery('')
    if(focus)requestAnimationFrame(()=>title.current?.focus())
  }
  function download(text=tool.title+'\n\n'+result+'\n',file='MFH-worksheet-'+tool.id+'.txt'){
    const a=document.createElement('a')
    const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
    a.href=url;a.download=file
    a.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  return <>
    <div className="qd-switch">
      <label>Choose a tool
        <select id="qd-tool" value={tool.id} onChange={e=>change(tools.find(t=>t.id===Number(e.target.value))!)}>
          {groups.map(([name,items])=><optgroup key={name} label={name}>{items.map(t=><option value={t.id} key={t.id}>{t.title}</option>)}</optgroup>)}
        </select>
      </label>
      <a href="#qd-directory">Browse all {tools.length} tools ↓</a>
      {reset?<div className="qd-action"><button onClick={()=>{setEstimatedPrice(false);setReference('');setPacket({});setValues({});setQuery('');invalidate();title.current?.focus()}}>Yes, clear everything</button><button onClick={()=>setReset(false)}>Keep entries</button></div>
      :<button onClick={()=>setReset(true)}>Clear all entries</button>}
    </div>
    <div className="qd-pair">
      <section>
        <h2 tabIndex={-1} ref={title}>{tool.title}</h2><p>{tool.hint}</p>
        {estimatedPrice&&tool.fields.some(([key])=>['hours','rate','costs','job'].includes(key))&&
          <p className="qd-fine">Changing the project, hours, rate or expenses clears the copied service price and results that use it.</p>}
        {reference&&<aside className="qd-reference">
          <strong>From the previous tool</strong>
          <pre>{reference}</pre>
          <p className="qd-fine">For reference only. Not included in the result. Cleared when you switch tools.</p>
          <button onClick={()=>{setReference('');title.current?.focus()}}>Dismiss reference</button>
        </aside>}
        <form method="dialog" key={tool.id} autoComplete="off" onSubmit={e=>{
          e.preventDefault()
          invalidate()
          try{
            setResult(prepare(tool,values))
            requestAnimationFrame(()=>resultHeading.current?.focus())
          }catch(err){setError(err instanceof Error?err.message:'Please check your entries.')}
        }}>
          {tool.fields.map(([key,label,kind,hint])=>{
            const props={name:key,required:true,placeholder:hint,value:values[key]??'',autoComplete:'off',
              onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>{
                const value=e.currentTarget.value
                invalidate();update({[key]:value})
              }}
            return <label key={key}>{label}
              {kind==='lines'?<textarea rows={3} maxLength={1600} {...props}/>:
                kind==='date'||kind==='time'||kind==='text'?<input type={kind} maxLength={180} {...props}/>:
                <input type="number" min={kind==='integer'?1:0} max={kind==='integer'?365:kind==='percent'?100:1000000}
                  step={kind==='integer'?1:'0.01'} {...props}/>}
            </label>
          })}
          {error&&<p role="alert">{error}</p>}
          <button className="qd-primary" type="submit">Get result</button>
        </form>
      </section>
      <section className="qd-paper">
        <span>WORKSHEET</span>
        <h2 tabIndex={-1} ref={resultHeading}>{result?'Your result':'Ready when you are'}</h2>
        {result?<><pre id="qd-result">{result}</pre><button onClick={()=>download()}>Download text file</button>
          <button disabled={!!packet[tool.id]} onClick={()=>setPacket(old=>({...old,[tool.id]:result}))}>
            {packet[tool.id]?'Added to project packet':'Add to project packet'}
          </button>
          <h3>Continue with this work</h3>
          <div className="qd-links">
            {steps(tool.id,values,result).map(({to,copy,note,reference:context})=>{
              const target=tools.find(t=>t.id===to)!
              const replace=copy&&Object.keys(copy).some(k=>values[k]&&values[k]!==copy[k])
              return <button key={to+":"+(note||"")} onClick={()=>{
                if(replace&&!window.confirm('Replace the matching entries in '+target.title+'? This also updates tools sharing those fields.'))return
                if(copy)update(copy,tool.id===7)
                change(target,true,context)
              }}>{target.title}{note?' — '+note:''}</button>
            })}
          </div>
</>:
          <p>Fill in the fields and choose Get result. You can then download a text file.</p>}
      </section>
    </div>
    {Object.keys(packet).length>0&&<section className="qd-packet">
      <h2>Project packet</h2>
      <p>These are separate snapshots. Copied details do not update automatically. Changing a field removes results that use it. Check prices and dates before downloading. Clear all entries before starting another project.</p>
      {tools.filter(t=>packet[t.id]).map(t=><details key={t.id}>
        <summary>{t.title}</summary>
        <pre>{packet[t.id]}</pre>
        <button onClick={()=>setPacket(old=>{
          const rest={...old};delete rest[t.id];return rest
        })}>Remove {t.title}</button>
      </details>)}
      <button onClick={()=>download('Project packet - independent snapshots. Review copied details, prices and dates before use.\n\n'+tools.filter(t=>packet[t.id]).map(t=>t.title+'\n\n'+packet[t.id]).join('\n\n---\n\n'),'MFH-project-packet.txt')}>Download project packet ({Object.keys(packet).length})</button>
    </section>}
    <section id="qd-directory">
      <h2>All quick tools</h2>
      <label>Search tools<input type="search" placeholder="Try invoice or meeting" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      {!matches.length&&<p role="status">No tools match. <button onClick={()=>setQuery('')}>Clear search</button></p>}
      {groups.map(([name,items])=>{
        const found=items.filter(t=>matches.includes(t))
        return found.length?<div key={name}><h3>{name}</h3><div className="qd-links">
          {found.map(t=><button key={t.id} aria-pressed={tool===t} onClick={()=>change(t,true)}>{t.title}</button>)}
        </div></div>:null
      })}
    </section>
  </>
}
