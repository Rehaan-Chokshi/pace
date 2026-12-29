"use client";
import ImportIMS from "./ImportIMS";
import "./ims.css";
import CalendarPanel from "./CalendarPanel";
import {useState,useEffect,useRef} from "react";
import {Pencil,Repeat2,Check,Plus,Play,BookOpen,CalendarDays,ListChecks,GraduationCap,LogOut,X} from "lucide-react";
import {createClient} from "../../lib/supabase/client";
import {arrange,dateOf,time,steps} from "./schedule.mjs";
import "./planner.css";
import Syllabus from "./Syllabus";

import {RoutineList,RoutineEditor} from "./Routines";
import {routines,template,builtin,templateDate} from "./routines.mjs";

const links=[["Today",CalendarDays],["Tasks",ListChecks],["Syllabus",BookOpen],["IMS",GraduationCap]];
function Timer({session,stop}){
 const [left,setLeft]=useState(session.minutes*60);
 useEffect(()=>{
  const end=Date.now()+session.minutes*60000;
  const clock=setInterval(()=>setLeft(Math.max(0,Math.ceil((end-Date.now())/1000))),500);
  return ()=>clearInterval(clock);
 },[session]);
 return <div className="focusbar">{session.title} · {left?time(left):"Time’s up"} <button onClick={stop} aria-label="Stop timer"><X size={18}/></button></div>
}
export default function Planner({uid,email,today,chapters,initial,classes,logout}){
 const [tasks,setTasks]=useState(initial),[lessons,setLessons]=useState(classes);
 const [tab,go]=useState("Today"),[busy,lock]=useState(false),[error,warn]=useState("");
 const [timer,start]=useState(null),dialog=useRef(null);
 const [slots,setSlots]=useState([]);
 const [editing,setEditing]=useState(null);
 const list=routines(tasks);
 function edit(r){
  warn("");setEditing(r);
 }
 async function saveRule(rule,remove=false){
  const success=await write(async db=>{
   const q=db.from("pace_tasks");
   if(remove&&!builtin(rule.id)){
    const {error}=await q.delete().eq("user_id",uid).eq("id",rule.id).eq("kind","daily").eq("planned_date",templateDate).select("id").single();
    if(error)throw error;
    setTasks(old=>old.filter(t=>t.id!==rule.id));
   }else{
    const row=template({...rule,disabled:remove},uid,today);
    const {data,error}=await q.upsert(row,{onConflict:"user_id,id"}).select().single();
    if(error)throw error;
    setTasks(old=>old.filter(t=>t.id!==rule.id).concat(data));
   }
  });
  if(success){
   if(timer?.series===rule.id)start(null);
   setEditing(null);
   if(!remove&&(rule.start>today||!rule.days.includes(new Date(today).getUTCDay())))go("Tasks");
  }
 }
 const rows=arrange(today,chapters,tasks,lessons,slots),items=rows.filter(x=>!x.fixed);
 const n=items.filter(x=>x.completed_at).length,total=tasks.filter(x=>x.kind==="chapter"&&x.completed_at).length;
 const days=Math.max(0,(Date.parse("2027-11-28")-Date.parse(today))/86400000);
 const complete=c=>tasks.filter(x=>x.chapter===c.code&&x.completed_at).length;
 async function write(action){
  if(busy)return false;
  lock(true);warn("");
  try{await action(createClient());return true}
  catch(e){warn(e.message||"Save failed. Reload and try again.");return false}
  finally{lock(false)}
 }
 useEffect(()=>{
  const check=setInterval(()=>{if(dateOf(Date.now())!==today)window.location.reload()},60000);
  return ()=>clearInterval(check);
 },[today]);
 useEffect(()=>{
  const pending=initial.filter(x=>x.kind==="personal"&&!x.important&&!x.completed_at&&x.planned_date<today);
  if(!pending.length)return;
  const db=createClient();
  db.from("pace_tasks").update({planned_date:today}).eq("user_id",uid).eq("kind","personal").eq("important",false).is("completed_at",null).lt("planned_date",today)
   .then(({error})=>{if(error)warn(error.message);else setTasks(prev=>prev.map(t=>pending.some(p=>p.id===t.id)&&!t.completed_at?{...t,planned_date:today}:t))});
 },[today,uid,initial]);
 function resetChapter(c){
  return write(async db=>{
   const ids=tasks.filter(t=>t.kind==="chapter"&&t.chapter===c.code&&t.completed_at).map(t=>t.id);
   if(!ids.length)return;
   const {data,error}=await db.from("pace_tasks").delete().eq("user_id",uid)
    .eq("kind","chapter").eq("chapter",c.code).in("id",ids).select("id");
   if(error)throw error;
   setTasks(prev=>prev.filter(t=>!data.some(row=>row.id===t.id)));
  });
 }
 function tick(x,day=today,manual=false){
  return write(async db=>{
   // The database has a one-minute minimum. Anytime rows display and count zero.
   const data={user_id:uid,title:x.title,kind:x.kind,minutes:x.anytime?1:x.minutes,important:!!x.important,
    due_date:x.due_date||day,planned_date:day,completed_at:x.completed_at?null:new Date().toISOString()};
   let q=db.from("pace_tasks");
   if(x.kind==="chapter"&&x.completed_at)q=q.delete().eq("user_id",uid).eq("id",x.id);
   else if(x.kind==="personal")q=q.update(data).eq("user_id",uid).eq("id",x.id);
   else if(x.kind==="daily")q=q.upsert({...data,id:x.id},{onConflict:"user_id,id"});
   else {
    const extra=manual?{starts_at:new Date().toISOString()}:{};
    q=q.insert({...data,...extra,chapter:x.chapter,step:x.step});
   }
   const {data:saved,error}=await q.select().single();if(error)throw error;
   setTasks(prev=>prev.filter(t=>t.id!==saved.id).concat(x.kind==="chapter"&&x.completed_at?[]:[saved]));
  });
 }
 function add(e,lesson=false){
  e.preventDefault();const form=e.currentTarget,f=Object.fromEntries(new FormData(form));
  write(async db=>{
   if(lesson&&f.start>=f.end)throw Error("Choose an end time after the start.");
   const payload=lesson?{chapter:f.code,title:"IMS · "+chapters.find(c=>c.code===f.code).title,
    starts_at:f.date+"T"+f.start+":00+05:30",ends_at:f.date+"T"+f.end+":00+05:30"}:
    {kind:"personal",title:f.title.trim(),minutes:Number(f.minutes),important:!!f.priority,due_date:f.date,planned_date:f.date};
   const {data,error}=await db.from(lesson?"pace_lessons":"pace_tasks").insert({...payload,user_id:uid}).select().single();
   if(error)throw error;
   if(lesson)setLessons(prev=>[...prev,data].sort((a,b)=>a.starts_at.localeCompare(b.starts_at)));
   else {setTasks(prev=>[...prev,data]);dialog.current.close();if(f.date>today)go("Tasks")}
   form.reset();
  });
 }
 function remove(x,lesson){
  if(!confirm("Remove "+x.title+"?"))return;
  write(async db=>{
   const {error}=await db.from(lesson?"pace_lessons":"pace_tasks").delete().eq("user_id",uid).eq("id",x.id).select().single();
   if(error)throw error;
   (lesson?setLessons:setTasks)(prev=>prev.filter(t=>t.id!==x.id));
  });
 }
 return <main className="pace">
 <header><b><i>///</i> Pace</b><button className="primary" onClick={()=>dialog.current.showModal()}><Plus size={17}/> Add task</button></header>
 <div className="shell"><nav>{links.map(([label,Icon])=><button className={tab===label?"sel":""} key={label} onClick={()=>go(label)}><Icon size={18}/>{label}</button>)}
 <form action={logout}><button title={email} aria-label="Sign out"><LogOut size={17}/><span>Sign out</span></button></form></nav>
 <section key={tab}>
 <small>{new Date(today).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"})} · IST</small>
 <h1>{tab==="Today"?"Today’s plan":tab}</h1>
 {error&&<p role="alert">{error}</p>}
 {tab==="Today"&&<><div className="line"><strong>{n} of {items.length} done</strong><span>{items.filter(x=>x.completed_at).reduce((a,x)=>a+x.minutes,0)} min completed</span></div>
 <progress value={n} max={items.length}/>
 {rows.map(x=><div className={"entry "+(x.fixed?"routine":"")} key={x.id||x.chapter||x.title+x.s+x.e}>
 <time className={x.anytime?"noTime":""}>{x.anytime?"Anytime":x.logged?"Done":x.s===null?"Full":time(x.s)}</time>
 {!x.fixed&&<button className={"circle "+(x.completed_at?"checked":"")} disabled={busy} aria-label={"Toggle "+x.title} aria-pressed={!!x.completed_at} onClick={()=>tick(x)}>{x.completed_at&&<Check size={14}/>}</button>}
 <div><strong className={x.completed_at?"strike":""}>{x.title}</strong>
 <p className={x.important||x.conflict?"urgent":""}>{x.conflict&&"Overlap · "}{x.anytime?"Routine":x.fixed?"Until "+time(x.e):[x.tag,x.step&&steps[x.step-1],x.minutes+" min",x.s===null&&"No free slot"].filter(Boolean).join(" · ")}</p></div>
 <div className="seriesAction">
 {x.series&&<button className="routineEdit" title="Edit routine" aria-label={"Edit routine "+x.title} onClick={()=>edit(list.find(r=>r.id===x.series))}><Pencil size={15}/></button>}
 {!x.fixed&&!x.completed_at&&!x.anytime&&<button aria-label={"Start "+x.title} title="Start timer" onClick={()=>start({...x})}><Play size={16}/></button>}</div></div>)}</>}
 {tab==="Tasks"&&<><RoutineList list={list} today={today} lessons={lessons} edit={edit}/><p>Flexible tasks move to today when you open the dashboard. Important deadlines stay visible.</p>
 {!tasks.some(x=>x.kind==="personal")&&<p>No personal tasks yet. Use Add task to create one.</p>}
 {tasks.filter(x=>x.kind==="personal").sort((a,b)=>a.planned_date.localeCompare(b.planned_date)).map(x=><div key={x.id} className="entry"><div><strong>{x.title}</strong><p>{x.completed_at?"Done":x.important?"Important":"Flexible"} · {x.planned_date} · {x.minutes} min</p></div><button disabled={busy} aria-label="Delete task" onClick={()=>remove(x,false)}><X size={18}/></button></div>)}</>}
 {tab==="Syllabus"&&<Syllabus chapters={chapters} tasks={tasks} today={today} lessons={lessons}
    rows={items} busy={busy} tick={tick} reset={resetChapter} error={error} start={start}/>}
 {tab==="IMS"&&<><ImportIMS uid={uid} today={today} chapters={chapters} lessons={lessons} setLessons={setLessons}/><h3>Manual lessons</h3><p>Default classes run Tue, Thu and Sat from 16:00 to 18:00. Enter every lesson for a month once you start replacing that month’s defaults.</p>
 <form onSubmit={e=>add(e,true)} className="fields"><label>Chapter<select name="code">{chapters.map(c=><option key={c.code} value={c.code}>{c.code} · {c.title}</option>)}</select></label>
 <label>Date<input name="date" type="date" defaultValue={today} required/></label>
 <label>Start<input name="start" type="time" defaultValue="16:00" required/></label><label>End<input name="end" type="time" defaultValue="18:00" required/></label>
 <button className="primary" disabled={busy}>Add lesson</button></form>
 {lessons.map(x=><div className="entry" key={x.id}><div>{x.title}<p>{new Date(x.starts_at).toLocaleString("en-GB",{timeZone:"Asia/Kolkata"})}</p></div><button aria-label="Remove lesson" disabled={busy} onClick={()=>remove(x,true)}><X size={18}/></button></div>)}</>}
 </section>
 <aside><article><small>CAT · 28 Nov 2027</small><h2>{days} <span>days left</span></h2>
 <svg viewBox="0 0 260 90" aria-hidden="true"><circle cx="193" cy="39" r="23" fill="#e4efaf"/>{Array.from({length:13},(_,i)=><path key={i} d={`M-8 ${42+i*4} Q50 ${-22+i*9} 130 ${50+i*4} T280 ${22+i*6}`} stroke="#9ebba3" fill="none"/>)}</svg></article><CalendarPanel tasks={tasks} lessons={lessons} onBusy={setSlots}/>
 <h3>Study progress</h3><p>{total} of {chapters.length*7} steps</p>
 {["QA","LRDI","VARC"].map(s=>{const list=chapters.filter(c=>c.subject===s),num=list.reduce((a,c)=>a+complete(c),0);return <div key={s}><div className="line"><b>{s}</b>{num}/{list.length*7}</div><progress max={list.length*7} value={num}/></div>})}
 </aside></div>
 {editing&&<RoutineEditor initial={editing} today={today} lessons={lessons} save={saveRule} close={()=>{warn("");setEditing(null)}} busy={busy} error={error}/>}
 <dialog ref={dialog}><form className="fields" onSubmit={e=>add(e)}><div className="line"><h3>Add task</h3><button type="button" aria-label="Close" onClick={()=>dialog.current.close()}><X/></button></div>
 <button type="button" className="repeatLink" onClick={()=>{const form=dialog.current.querySelector("form");const f=new FormData(form);dialog.current.close();edit({title:String(f.get("title")||""),start:f.get("date")||today,minutes:Number(f.get("minutes"))||30});form.reset()}}><Repeat2 size={16}/> Repeat every day or on selected days →</button>
 <label>Task<input name="title" required maxLength={130} placeholder="Review arithmetic notes"/></label>
 <label>Date<input name="date" type="date" min={today} defaultValue={today} required/></label>
 <label>Minutes<input name="minutes" type="number" min="5" max="240" defaultValue="30" required/></label>
 <label><input type="checkbox" name="priority"/> Important · keep deadline</label>
 {error&&<p role="alert">{error}</p>}<button className="primary" disabled={busy}>Save task</button></form></dialog>
 {timer&&<Timer key={timer.title} session={timer} stop={()=>start(null)}/>}</main>
}
