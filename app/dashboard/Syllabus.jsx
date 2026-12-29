"use client";
import {useState} from "react";
import {ChevronDown, Play, RotateCcw, Search} from "lucide-react";
import {dateOf, nextStep, steps} from "./schedule.mjs";
import "./syllabus.css";

export default function Syllabus({chapters,tasks,today,lessons,rows,busy,tick,reset,error,start}){
 const [query,search]=useState("");
 const [subject,filter]=useState("All");
 const [moduleId,choose]=useState("All");
 const [status,limit]=useState("All");
 const [expanded,expand]=useState("");
 const [day,setDay]=useState(today);
 const [notice,notify]=useState("");
 const done=tasks.filter(t=>t.kind==="chapter"&&t.completed_at);
 const visible=chapters.map(c=>{
  const records=done.filter(t=>t.chapter===c.code);
  const next=nextStep(c.code,records);
  const taught=c.module<=2||records.length>0||lessons.some(l=>l.chapter===c.code&&dateOf(l.starts_at)<=today);
  return {...c,records,next,taught};
 }).filter(c=>(moduleId==="All"||String(c.module)===moduleId)
   &&(subject==="All"||c.subject===subject)
   &&(status==="All"||status===(c.next===0?"Complete":c.records.length?"In progress":"Not started"))
   &&(c.code+" "+c.title).toLowerCase().includes(query.trim().toLowerCase()));
 function open(code){
  expand(expanded===code?"":code);notify("");setDay(today);
 }
 async function change(c,step,record,planned){
  if(!record&&(!day||day>today))return;
  notify("");
  const item=record||planned||{kind:"chapter",chapter:c.code,step,title:c.title,minutes:40};
  if(await tick(item,day,!planned)){
   notify(c.title+" · "+steps[step-1]+(record?" reopened":" saved"));
  }
 }
 async function restart(c){
  if(!window.confirm("Remove all "+c.records.length+" saved completions for "+c.title+"? This also removes their study minutes and cannot be undone."))return;
  if(await reset(c))notify(c.title+" reset");
 }
 return <div className="course">
  <div className="courseSearch"><Search size={17} aria-hidden="true"/>
   <input type="search" value={query} onChange={e=>search(e.target.value)} placeholder="Find a chapter or code" aria-label="Find a chapter or code"/>
  </div>
  <div className="courseFilters">
   <select aria-label="Module" value={moduleId} onChange={e=>choose(e.target.value)}>
    <option value="All">All modules</option>
    {[1,2,3,4].map(m=><option value={m} key={m}>Module {m}</option>)}
   </select>
   <select aria-label="Subject" value={subject} onChange={e=>filter(e.target.value)}>
    <option value="All">All subjects</option>
    {["QA","LRDI","VARC"].map(s=><option key={s}>{s}</option>)}
   </select>
   <select aria-label="Progress" value={status} onChange={e=>limit(e.target.value)}>
    <option value="All">All progress</option>
    {["Not started","In progress","Complete"].map(s=><option key={s}>{s}</option>)}
   </select>
  </div>
  <div className="courseInfo"><span>{visible.length} of {chapters.length} chapters</span>
   <button onClick={()=>{search("");choose("All");filter("All");limit("All")}}>Clear filters</button></div>
  {!visible.length&&<p>No matching chapters. Try clearing your filters.</p>}
  <p className="sr-only" role="status">{busy?"Saving…":notice}</p>
  {visible.map((c,index)=>{
   const active=c.code===expanded,n=c.records.length;
   return <div key={c.code}>
    {visible[index-1]?.module!==c.module&&<h2>Module {c.module}</h2>}
    <div className={active?"unit unitOpen":"unit"}>
     <button className="unitHead" aria-expanded={active} onClick={()=>open(c.code)}>
      <span className="unitText"><strong>{c.title}</strong>
       <span>{c.code} · {!c.next?"Complete":!c.taught?"Awaiting IMS class":"Next · "+steps[c.next-1]}</span>
      </span>
      <span className="unitCount">{n}/7 · {Math.round(n/7*100)}%
       <progress aria-label={c.title+" progress"} value={n} max={7}/></span>
      <ChevronDown size={17} aria-hidden="true"/>
     </button>
     {active&&<div className="unitBody">
      <label className="unitDate">Study date
       <input type="date" max={today} value={day} onChange={e=>setDay(e.target.value)} />
      </label>
      <p>Tick a step to save it. Untick to reopen it. {c.taught?"":"Recording a step also unlocks this chapter for planning."}</p>
      {steps.map((label,i)=>{
       const step=i+1,record=c.records.find(x=>x.step===step);
       const planned=rows.find(x=>x.chapter===c.code&&x.step===step);
       return <div className="unitStep" key={label}>
        <label>
         <input type="checkbox" checked={!!record} disabled={busy||(!record&&(!day||day>today))}
          onChange={()=>change(c,step,record,planned)}/>
         <span>{label}<span className="stepMeta">{record?record.planned_date:planned?"Today’s plan":c.next===step?"Next step":"Practice"} · {record?.minutes||planned?.minutes||40} min</span></span>
        </label>
        {!record&&<button aria-label={"Start "+label} title="Start focus timer" onClick={()=>start({title:c.title+" · "+label,minutes:planned?.minutes||40})}><Play size={16}/></button>}
       </div>
      })}
      <div className="courseInfo"><span role="status">{busy?"Saving…":error||notice}</span>
       <button disabled={busy||!n} onClick={()=>restart(c)}><RotateCcw size={14}/>Reset chapter</button></div>
     </div>}
    </div>
   </div>
  })}
 </div>
}
