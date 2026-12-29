import {routines,occurs,occurrence} from "./routines.mjs";
export const steps=["Class exercise","Base Camp","Practice exercise","Climb","BMT","Summit questions","Mastery test"];
export const dateOf = stamp=>new Date(stamp).toLocaleDateString("sv-SE",{timeZone:"Asia/Kolkata"});
export const time = n=>[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,"0")).join(":");
// A user may record any stage independently or reopen an earlier one.
export function nextStep(code,tasks){
  const completed=new Set(tasks.filter(t=>t.kind==="chapter"&&t.chapter===code&&t.completed_at).map(t=>t.step));
  return steps.findIndex((_,i)=>!completed.has(i+1))+1;
}
export function arrange(day,catalog,tasks,lessons,busy=[]){
  const seed=Date.parse(day)/86400000;
  const rows=[], taught=new Map(), blocked=[];
  function block(s,e,title,p=0){
    rows.push({title,s,e,fixed:true});blocked.push([s-p,e+p]);
  }
  const base=Date.parse(day+"T00:00:00+05:30");
  for(const [s,e] of busy)block(s,e,"Google Calendar · Busy");
  for(const l of lessons){
    const d=dateOf(l.starts_at),e=(Date.parse(l.ends_at)-base)/60000;
    if(d===day)block((Date.parse(l.starts_at)-base)/60000,e,l.title,30);
    if(d<=day&&l.chapter)taught.set(l.chapter,{d,e});
  }
  const flexible=[];
  for(const rule of routines(tasks)){
    if(!occurs(rule,day,lessons)||rule.skip===day)continue;
    const task=occurrence(rule,day,tasks);
    if(rule.mode==="flex"){flexible.push(task);continue}
    if(rule.mode==="any"){
      rows.push({...task,anytime:true,s:null,e:null,tag:"Anytime"});
      continue;
    }
    const s=rule.at,e=s+rule.minutes,p=rule.padding||0;
    const conflict=rows.some(x=>x.s!==null&&x.s<e&&x.e>s);
    rows.push({...task,s,e,fixed:rule.block,tag:"Fixed time",conflict});
    blocked.push([s-p,e+p]);
  }
  function slot(task,tag,from=480,optional=false){
    let s=Math.max(480,from);
    for(const [a,b] of blocked.sort((x,y)=>x[0]-y[0]))if(s<b&&s+task.minutes>a)s=b;
    const e=s+task.minutes;
    if(e>1350&&optional&&!task.completed_at)return false;
    if(e<=1350)blocked.push([s,e+5]);
    rows.push({...task,s:e>1350?null:s,e,tag});return true;
  }
  const seen=new Set();
  function study(c,i,urgent=false,from=480,existing=null){
    const t=existing||{title:c.title,chapter:c.code,step:i,minutes:urgent?45:40,important:urgent,kind:"chapter"};
    if(slot(t,urgent?"IMS":c.subject,from,!urgent))seen.add(c.code);
  }
  const done=tasks.filter(x=>x.kind==="chapter"&&x.completed_at);
  for(const x of done.filter(x=>x.planned_date===day)){
    const c=catalog.find(c=>c.code===x.chapter);
    if(!c)continue;
    // Extra work logged directly from the syllabus must not reserve a future slot.
    if(x.starts_at){
      rows.push({...x,tag:c.subject,s:null,logged:true});
      seen.add(c.code);
    }else study(c,x.step,x.important,taught.get(c.code)?.e||480,x);
  }
  for(const [code,l] of taught){
    const c=catalog.find(c=>c.code===code);
    if(c&&!done.some(x=>x.chapter===code&&x.step===1))study(c,1,true,l.e);
  }
  const personal=tasks.filter(x=>x.kind==="personal"&&(x.completed_at?x.planned_date===day:x.planned_date<=day))
    .sort((a,b)=>a.due_date.localeCompare(b.due_date)||a.id.localeCompare(b.id));
  for(const t of personal.filter(x=>x.important))slot(t,t.due_date<day?"Overdue":"Important");
  for(const t of flexible)slot(t,"Routine");
  for(const t of personal.filter(x=>!x.important))slot(t,t.due_date<day?"Moved from "+t.due_date:"Personal");
  for(let i=0;i<3;i++){
    const subject=["QA","LRDI","VARC"][(seed+i)%3];
    if(rows.some(r=>r.tag===subject))continue;
    const pool=catalog.filter(c=>c.subject===subject&&!seen.has(c.code)&&(c.module<=2||taught.has(c.code)||done.some(x=>x.chapter===c.code)))
      .map(c=>({c,n:done.filter(x=>x.chapter===c.code).length})).filter(x=>x.n<7)
      .sort((a,b)=>Number(taught.has(b.c.code))-Number(taught.has(a.c.code))||b.n-a.n);
    if(pool.length){const {c,n}=pool[0];study(c,nextStep(c.code,done))}
  }
  return rows.sort((a,b)=>(a.s??1500)-(b.s??1500));
}
