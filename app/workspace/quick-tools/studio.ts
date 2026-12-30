import {type Tool,shift} from './kit'

const lines=(text:string)=>text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
const checks=(text:string)=>lines(text).map(x=>'[ ] '+x).join('\n')
export const studio:Tool[]=[
  {id:26,title:'Field checklist',hint:'Turn one task per line into a pocket checklist for the job site.',
    fields:[['job','Project','text'],['fieldTasks','Tasks, one per line','lines']],
    make:v=>v.job+' • '+lines(v.fieldTasks).length+' tasks\n\n'+checks(v.fieldTasks)},
  {id:27,title:'Follow-up dates',hint:'Choose the starting date, spacing and number of reminders. Nothing is sent.',
    fields:[['job','Project','text'],['date','Starting date','date'],['gap','Days between reminders','integer'],['repeat','Number of reminders','integer']],
    make:v=>v.job+'\n'+Array.from({length:+v.repeat},(_,i)=>shift(v.date,(i+1)*+v.gap)+' — Follow-up '+(i+1)).join('\n')},
  {id:28,title:'Workflow outline',hint:'Write the steps of a repeatable process. This is a plan, not an active automation.',
    fields:[['trigger','Start when','text','A proposal is approved'],['steps','Steps, one per line','lines'],['stop','Stop when','text']],
    make:v=>['START: '+v.trigger,...lines(v.steps).map((x,i)=>(i+1)+' → '+x),'STOP: '+v.stop].join('\n')},
  {id:29,title:'Status message',hint:'Compose a project update using a local template, without an AI service.',
    fields:[['job','Project','text'],['progress','What changed','text'],['next','Next step','text'],['date','Target date','date']],
    make:v=>'Subject: '+v.job+' update\n\nHello,\n\nHere’s the latest on '+v.job+': '+v.progress+'\n\nNext step: '+v.next+'\nTarget date: '+v.date+'\n\nPlease let me know if you have questions.'},
  {id:30,title:'Meeting agenda',hint:'Divide meeting time across the topics you list.',
    fields:[['job','Project','text'],['topics','Topics, one per line','lines'],['minutes','Total minutes','integer']],
    make:v=>{
      const a=lines(v.topics),m=+v.minutes
      if(m<a.length)throw Error('Allow at least one minute per topic.')
      return v.job+' • '+m+' min\n'+a.map((x,i)=>(Math.floor(m/a.length)+(i<m%a.length?1:0))+' min — '+x).join('\n')+'\n\nDecisions:\nAction items:'
    }},
  {id:31,title:'Integration payload',hint:'Format an event as JSON for a developer to review. No webhook is called.',
    fields:[['event','Event name','text','project.started'],['job','Project','text'],['date','Event date','date']],
    make:v=>JSON.stringify({event:v.event,project:v.job,date:v.date},null,2)},
  {id:32,title:'Event seating',hint:'Count the tables you need and seats left over.',
    fields:[['guests','Guests','integer'],['seats','Seats per table','integer']],
    make:v=>{const n=Math.ceil(+v.guests/+v.seats);return n+' tables for '+v.guests+' guests\n'+(n*+v.seats- +v.guests)+' spare seats at '+v.seats+' per table.'}},
  {id:33,title:'Business introduction',hint:'Prepare a short introduction for an estimate or welcome email.',
    fields:[['business','Business','text'],['offer','What you do','text'],['audience','Who you help','text'],['invite','Suggested next step','text']],
    make:v=>v.business+'\n\nWe help '+v.audience+' with '+v.offer+'.\n\n'+v.invite},
  {id:34,title:'Import field check',hint:'Check a list of column names for missing or repeated fields. Use headers only, not records.',
    fields:[['expected','Required column names, one per line','lines'],['actual','Your column names, one per line','lines']],
    make:v=>{
      const a=lines(v.actual.toLowerCase()),b=lines(v.expected.toLowerCase())
      return 'Missing: '+(b.filter(x=>!a.includes(x)).join(', ')||'None')+'\nRepeated: '+([...new Set(a.filter((x,i)=>a.indexOf(x)!==i))].join(', ')||'None')+'\nAdditional: '+(a.filter(x=>!b.includes(x)).join(', ')||'None')
    }},
  {id:35,title:'Delivery review',hint:'Compare planned deliverables with finished items by name. Nothing is published.',
    fields:[['job','Project','text'],['planned','Planned items, one per line','lines'],['finished','Completed items, one per line','lines']],
    make:v=>{
      const plan=[...new Set(lines(v.planned.toLowerCase()))],done=lines(v.finished.toLowerCase())
      const remaining=plan.filter(x=>!done.includes(x))
      return v.job+' • '+(plan.length-remaining.length)+' of '+plan.length+' matched\n\n'+(remaining.length?'Still to review:\n'+checks(remaining.join('\n')):'All listed items match. Review quality before delivery.')
    }}
]
