import {validTaskDate} from './overviewTasks';

type RecordRow = {id:string; [field:string]:any};
export type ProjectTableRow<T extends RecordRow = RecordRow> = {
  project:T; client:string; stage:string; next:RecordRow|null; open:number;
};
export const tableStatuses = ['active','archived'] as const;
export const tableAttention = ['late','today','none'] as const;
export const tableSorts = ['due','name','client'] as const;
const choice = <T extends string>(v:string|null,values:readonly T[],fallback:T|'') =>
  values.includes(v as T) ? v as T : fallback;

export function tableOptions(params:Pick<URLSearchParams,'get'>){
  return {status:choice(params.get('status'),tableStatuses,''),stage:params.get('stage')||'',
    attention:choice(params.get('attention'),tableAttention,''),sort:choice(params.get('order'),tableSorts,'due')};
}
const dueKey=(task?:RecordRow|null)=> validTaskDate(task?.due_date)? String(task!.due_date) : '\uffff';
const text=(v:unknown)=>typeof v==='string'?v:'';
const cmp=(a:string,b:string)=>a.localeCompare(b,'en',{numeric:true,sensitivity:'base'});

export function projectTableRows<T extends RecordRow>(projects:T[], clients:RecordRow[], stages:RecordRow[], tasks:RecordRow[],
  options:ReturnType<typeof tableOptions>,today:string, incomplete:boolean):ProjectTableRow<T>[] {
  const clientNames=new Map(clients.map(c=>[c.id,text(c.name)])),stageNames=new Map(stages.map(s=>[s.id,text(s.name)]));
  const openByProject=new Map<string,{count:number;next:RecordRow}>();
  for(const task of tasks){
    if(task.status!=='open')continue;
    const group=openByProject.get(task.project_id);
    if(!group){openByProject.set(task.project_id,{count:1,next:task});continue;}
    group.count++;
    const a=dueKey(task),b=dueKey(group.next);
    if(a<b||(a===b&&task.id<group.next.id))group.next=task;
  }
  const result:ProjectTableRow<T>[]=[];
  for(const project of projects){
    if(options.status&&options.status!==project.status||options.stage&&options.stage!==project.stage_id)continue;
    const group=openByProject.get(project.id),next=group?.next||null;
    // With a partial load, absence of a task is not evidence that there is none.
    if(options.attention==='none'&&(group||incomplete))continue;
    if(options.attention==='late'&&!(today&&dueKey(next)<today))continue;
    if(options.attention==='today'&&!(today&&dueKey(next)===today))continue;
    result.push({project,client:clientNames.get(project.client_id)||'Client unavailable',
      stage:stageNames.get(project.stage_id)||'Stage unavailable',next,open:group?.count||0});
  }
  return result.sort((a,b)=>{
    const dateA=dueKey(a.next),dateB=dueKey(b.next);
    const first=options.sort==='client'?cmp(a.client,b.client):options.sort==='due'?(dateA<dateB?-1:dateA>dateB?1:0):0;
    return first||cmp(text(a.project.name),text(b.project.name))||cmp(a.project.id,b.project.id);
  });
}
