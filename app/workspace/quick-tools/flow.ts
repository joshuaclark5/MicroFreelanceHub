import {money, type Values} from './kit'
import type {InvoiceDocument} from '../../lib/workspaceInvoices'

const cents=(v:string)=>Math.round(Number(v)*100)
export function servicePrice(v:Values){
  const labor=Math.round(cents(v.hours)*cents(v.rate)/100)
  return {labor,total:labor+cents(v.costs)}
}
export function breakdown(v:Values){
  const base=cents(v.amount)
  const tax=Math.round(base*cents(v.moneyToolsTax)/10000)
  return {base,tax}
}

// Construct only from the fields on a validated Invoice breakdown. No implicit
// seller, due date, deposit, discount, or client association from other tools.
export function draftLines(v:Values):InvoiceDocument['lines']{
  const {base,tax}=breakdown(v)
  const lines=[{description:v.job.trim(),quantity:1,unitMinor:base}]
  if(tax>0)lines.push({description:'Tax ('+v.moneyToolsTax.trim()+'%)',quantity:1,unitMinor:tax})
  return lines
}

type Step={to:number;copy?:Values;note?:string;reference?:string}

function forecastStep(key:string,amount:number,label:string):Step{
  const note=label+' '+money(amount/100)
  if(amount>100000000)return {to:16,note:note+' (reference only)',reference:note+'. Above the input limit. Enter a smaller period manually.'}
  return {to:16,copy:{[key]:(amount/100).toFixed(2)},note}
}
const next:Record<number,number[]>={
  1:[5,19],2:[4,7,8],3:[8],4:[2,8],5:[26,35],6:[29,11],7:[8,15],8:[9,12,11,1],
  9:[1,11],10:[9],11:[12,14],12:[9,11],13:[16],14:[15],15:[8,24],16:[13],
  18:[14],19:[21,22,23],20:[19],21:[22,19],22:[19],23:[19],24:[20],
  25:[27],26:[35],27:[29],28:[5],29:[27],30:[5],31:[28],32:[19],33:[8],34:[2],35:[6,11]
}
export function steps(id:number,v:Values,result=""):Step[]{
  if(id===17){
    return (['A','B'] as const).map(plan=>forecastStep('moneyToolsOutflow',
      cents(v['moneyToolsPlan'+plan])*Number(v.moneyToolsMonths),
      'Use plan '+plan+' total as outflow for '+v.moneyToolsMonths+' months:'))
  }
  return next[id].map((to):Step=>{
    if(id===13)return forecastStep('moneyToolsInflow',cents(v.moneyToolsPeriodPrice)*Number(v.moneyToolsPeriods),
      'Use total as inflow for '+v.moneyToolsPeriods+' periods:')
    if(id===16)return {to,copy:{moneyToolsPeriodPrice:v.moneyToolsInflow,moneyToolsPeriods:'1'},
      note:'Start with expected inflow as one period: '+money(Number(v.moneyToolsInflow))}
    if(id===25)return {to,reference:'Reply subject: '+v.scheduleSubject,note:'Keep the reply subject in view'}
    if(id===31)return {to,copy:{trigger:v.event},note:'Use event as the trigger'}
    if(id===32)return {to,copy:{scope:'Set up '+Math.ceil(+v.guests/+v.seats)+' tables for '+v.guests+' guests, '+v.seats+' seats per table.'},
      note:'Use seating setup as the work description'}
    if(id===34)return {to,reference:result,note:'Keep the field check in view while writing the brief'}
    if(id===7){
      const {total}=servicePrice(v)
      if(total<=100000000)return {to,copy:{amount:(total/100).toFixed(2)},note:'Use estimate '+money(total/100)+' as project price'}
      return {to,note:'Estimate exceeds the price limit. Enter a price manually.'}
    }
    if(id===5&&to===26)return {to,copy:{fieldTasks:v.clientTasks},note:'Use task list'}
    if(to===35)return {to,copy:{planned:id===5?v.clientTasks:v.fieldTasks},note:'Use tasks as planned items'}
    if(id===28)return {to,copy:{clientTasks:v.steps},note:'Use steps as tasks'}
    if(id===30)return {to,copy:{clientTasks:v.topics},note:'Use topics as tasks'}
    if(id===20||id===23)return {to,copy:{scheduleTime:v.scheduleStart},note:'Use start time '+v.scheduleStart}
    if(id===15&&to===24)return {to,copy:{schedulePlanned:v.hours},note:'Use '+v.hours+' hours as planned time'}
    return {to}
  })
}
