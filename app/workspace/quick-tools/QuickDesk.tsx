'use client'

import {useRef,useState} from 'react'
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
  const [tool,setTool]=useState(initial)
  const [values,setValues]=useState<Values>({})
  const [query,setQuery]=useState('')
  const [result,setResult]=useState('')
  const [error,setError]=useState('')
  const [reset,setReset]=useState(false)
  const title=useRef<HTMLHeadingElement>(null)
  const resultHeading=useRef<HTMLHeadingElement>(null)
  const matches=tools.filter(t=>(t.title+' '+t.hint).toLowerCase().includes(query.trim().toLowerCase()))
  function invalidate(){setError('');setResult('');setReset(false)}
  function change(t:Tool,focus=false){
    invalidate();setTool(t);setQuery('')
    if(focus)requestAnimationFrame(()=>title.current?.focus())
  }
  function download(){
    const a=document.createElement('a')
    const url=URL.createObjectURL(new Blob([tool.title+'\n\n'+result+'\n'],{type:'text/plain;charset=utf-8'}))
    a.href=url;a.download='MFH-worksheet-'+tool.id+'.txt'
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
      {reset?<div className="qd-action"><button onClick={()=>{setValues({});setQuery('');invalidate();title.current?.focus()}}>Yes, clear everything</button><button onClick={()=>setReset(false)}>Keep entries</button></div>
      :<button onClick={()=>setReset(true)}>Clear all entries</button>}
    </div>
    <div className="qd-pair">
      <section>
        <h2 tabIndex={-1} ref={title}>{tool.title}</h2><p>{tool.hint}</p>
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
                invalidate();setValues(old=>({...old,[key]:value}))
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
        {result?<><pre id="qd-result">{result}</pre><button onClick={download}>Download text file</button>
          <p className="qd-fine">Check the details before using this result. Editing a field clears this output.</p></>:
          <p>Fill in the fields and choose Get result. You can then download a text file.</p>}
      </section>
    </div>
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
