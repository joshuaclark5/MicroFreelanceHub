type Kind = 'text'|'lines'|'date'|'time'|'money'|'integer'|'decimal'|'percent'
export type Values = Record<string,string>
export type Tool = {
  id:number; title:string; hint:string
  fields:[string,string,Kind,string?][]
  make:(v:Values)=>string
}
export const money=(n:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n)
export function shift(date:string,days:number){
  const d=new Date(date+'T12:00:00Z')
  d.setUTCDate(d.getUTCDate()+days)
  if(!Number.isFinite(d.getTime())||d.getUTCFullYear()>9999||d.getUTCFullYear()<1) throw Error('Choose a date closer to today.')
  return d.toISOString().slice(0,10)
}
export function prepare(tool:Tool,values:Values){
  const data:Values={}
  for(const [key,label,type] of tool.fields){
    const value=(values[key]||'').trim()
    if(!value) throw Error('Please fill in: '+label+'.')
    if(type==='date'&&(!/^\d{4}-\d{2}-\d{2}$/.test(value)||shift(value,0)!==value))throw Error('Enter a valid date for '+label+'.')
    if(type==='time'&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))throw Error('Enter a valid time for '+label+'.')
    if(['decimal','money','integer','percent'].includes(type)){
      const max=type==='integer'?365:type==='percent'?100:1000000
      if(!/^(?:\d+\.?\d{0,2}|\.\d{1,2})$/.test(value)||Number(value)>max||(type==='integer'&&(!Number.isInteger(+value)||+value<1))){
        throw Error(label+': '+(type==='integer'?'enter a whole number from 1 to 365.':'enter 0 to '+max+' with up to two decimal places.'))
      }
    }
    if((key==='hours'||key==='extraHours')&&+value>100000)throw Error('Enter 100,000 hours or fewer.')
    data[key]=value
  }
  return tool.make(data)
}
