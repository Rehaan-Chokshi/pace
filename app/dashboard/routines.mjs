// Recurring definitions share the existing RLS-protected pace_tasks table.
// An open-ended daily template is fetched by both existing agenda queries.
// Isolate its versioned storage format here. Completion records stay ordinary
// daily rows, keyed by a stable series prefix and an eight-digit local date.
export const templateDate="9999-12-31";
export const week=[1,2,3,4,5,6,0];
export const labels=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const defaults=[
 ["Read the newspaper",week,30],
 ["Memorise tables",week,10],
 ["Solve Sudoku",week,15],
 ["Gym",[1,2,3,4,5,6],90,390],
 ["College",[1,2,3,4,5],360,570,30],
 ["Lunch",[6,0],60,780],
 ["Dinner",week,45,1215],
 ["IMS class",[2,4,6],120,960,30]
].map(([title,days,minutes,at,padding=0],i)=>({
 id:"0000000"+i+"-1111-4000-8000-000000000000",title,days,minutes,at:at??null,
 mode:at==null?"flex":"fixed",padding,block:i>=3,legacy:i<3?i:null,ims:i===7,start:"",skip:""
}));
export const builtin=id=>defaults.find(r=>r.id===id);
export function validate(rule){
 if(!rule.title?.trim()||rule.title.length>130)return "Enter a task name.";
 if(!Array.isArray(rule.days)||!rule.days.length||!rule.days.every(d=>week.includes(d)))return "Select at least one weekday.";
 if(!["any","fixed","flex"].includes(rule.mode))return "Choose a time option.";
 if(rule.mode!=="any"&&(!Number.isInteger(rule.minutes)||rule.minutes<1||rule.minutes>1440))return "Choose a duration from 1 to 1440 minutes.";
 if(rule.mode==="fixed"&&(!Number.isInteger(rule.at)||rule.at<0||rule.at+rule.minutes>1440))return "The task must finish by midnight.";
 return "";
}
export function template(r,uid,today){
 const error=validate(r);
 if(error)throw Error(error);
 const meta={v:1,name:r.title.trim(),days:r.days,mode:r.mode,at:r.at,skip:r.skip||"",disabled:!!r.disabled};
 return {id:r.id,user_id:uid,kind:"daily",due_date:r.start||today,planned_date:templateDate,
  title:JSON.stringify(meta),minutes:r.mode==="any"?1:r.minutes};
}
export function routines(tasks){
 const map=new Map(defaults.map(r=>[r.id,r]));
 for(const t of tasks){
  if(t.kind!=="daily"||t.planned_date!==templateDate)continue;
  try{
   const m=JSON.parse(t.title),base=builtin(t.id);
   if(m.v!==1||typeof m.name!=="string")continue;
   if(m.disabled){map.delete(t.id);continue}
   const r={...base,id:t.id,title:m.name,days:m.days,mode:m.mode,at:m.at,skip:m.skip,start:t.due_date,
    minutes:m.mode==="any"?0:t.minutes,block:!!base?.block&&m.mode==="fixed"};
   if(!validate(r))map.set(r.id,r);
  }catch{continue}
 }
 return [...map.values()].sort((a,b)=>a.id.localeCompare(b.id));
}
export function occurs(r,day,lessons){
 if(r.start>day||!r.days.includes(new Date(day).getUTCDay()))return false;
 return !r.ims||!lessons.some(l=>new Date(l.starts_at).toLocaleDateString("sv-SE",{timeZone:"Asia/Kolkata"}).slice(0,7)===day.slice(0,7));
}
export function occurrence(r,day,tasks){
 const suffix=day.replaceAll("-","");
 const id=r.legacy!=null?"00000000-0000-4000-8000-"+suffix+"000"+r.legacy:r.id.slice(0,28)+suffix;
 return {id,kind:"daily",title:r.title,minutes:r.minutes,series:r.id,
   completed_at:tasks.find(x=>x.kind==="daily"&&x.id===id)?.completed_at||null};
}
