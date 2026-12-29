"use client";
import {useEffect,useRef,useState} from "react";
import {Plus,Repeat2,Pencil,Trash2,X} from "lucide-react";
import {week,labels,occurs,builtin,validate} from "./routines.mjs";
import {time} from "./schedule.mjs";
import "./routines.css";

const choices=[["any","Anytime"],["fixed","Fixed time"],["flex","Find a slot"]];
function description(r){
 const days=r.days.length===7?"Every day":week.filter(d=>r.days.includes(d)).map(d=>labels[d]).join(", ");
 const timing=r.mode==="any"?"Anytime":(r.mode==="fixed"?time(r.at)+" · ":"Flexible · ")+r.minutes+" min";
 return days+" · "+timing;
}
export function RoutineList({list,today,lessons,edit}){
 return <div className="seriesList">
  <div className="seriesTitle"><h3>Recurring tasks</h3><button onClick={()=>edit({})}><Plus size={16}/> New routine</button></div>
  <p>Select any recurring task to edit it, skip today or stop repeating.</p>
  {list.map(r=><button className="seriesLine" key={r.id} onClick={()=>edit(r)}>
   <span><strong>{r.title}</strong><span>{description(r)}</span>
    {r.start>today&&<span>Starts {r.start}</span>}
    {r.skip===today&&<span>Skipped today</span>}
    {r.ims&&!occurs(r,today,lessons)&&<span>Used in months without an IMS timetable</span>}
   </span>
   <Pencil size={16}/>
  </button>)}
  <h3>One-time tasks</h3>
 </div>
}
export function RoutineEditor({initial,today,lessons,save,close,busy,error}){
 const dialog=useRef(null);
 const [r,set]=useState({title:"",days:week,mode:"any",minutes:30,at:540,start:today,...initial});
 const [note,show]=useState("");
 const change=p=>{set(old=>({...old,...p}));show("")};
 useEffect(()=>{
  const el=dialog.current;el.showModal();
  return ()=>el.close();
 },[]);
 function submit(e){
  e.preventDefault();
  const problem=validate(r);
  if(problem){show(problem);return}
  save({...r,id:r.id||crypto.randomUUID()});
 }
 const editing=!!initial.id;
 const canSkip=editing&&occurs(initial,today,lessons);
 const fixedBlock=builtin(r.id)?.block&&r.mode==="fixed";
 return <dialog className="seriesEditor" ref={dialog} aria-labelledby="series-title" onCancel={e=>{e.preventDefault();if(!busy)close()}}>
  <form onSubmit={submit}>
   <div className="seriesTitle"><h3 id="series-title">{editing?"Edit routine":"New recurring task"}</h3>
    <button type="button" aria-label="Close" disabled={busy} onClick={close}><X size={19}/></button></div>
   <fieldset disabled={busy}>
    <label>Task name<input type="text" value={r.title} maxLength={130} required placeholder="Read for 20 minutes" onChange={e=>change({title:e.target.value})}/></label>
    <div className="seriesTitle"><strong>{r.days.length===7?"Every day":"Repeat on"}</strong>
     <button type="button" aria-pressed={r.days.length===7} onClick={()=>change({days:r.days.length===7?[]:week})}><Repeat2 size={14}/>{r.days.length===7?"Clear days":"Every day"}</button>
    </div>
    <div className="seriesWeek">{week.map(d=><button key={d} type="button" aria-pressed={r.days.includes(d)}
      onClick={()=>change({days:r.days.includes(d)?r.days.filter(n=>n!==d):[...r.days,d]})}>{labels[d]}</button>)}</div>
    <label>Starts on<input type="date" required value={r.start||today} min={initial.start||today} max="9999-12-30" onChange={e=>change({start:e.target.value})}/></label>
    <div className="seriesOptions">{choices.map(([mode,name])=><button type="button" key={mode} aria-pressed={r.mode===mode}
      onClick={()=>change({mode,at:r.at??540,minutes:r.minutes||30})}>{name}</button>)}</div>
    <div className="seriesTimes">
    {r.mode==="fixed"&&<label>Start time · IST<input type="time" required value={r.at==null?"":time(r.at)}
     onChange={e=>change({at:e.target.value?Number(e.target.value.slice(0,2))*60+Number(e.target.value.slice(3,5)):null})}/></label>}
    {r.mode!=="any"&&<label>Minutes<input type="number" required min="1" max="1440" value={r.minutes||""} onChange={e=>change({minutes:Number(e.target.value)})}/></label>}
    </div>
    <p>{r.mode==="any"?"Check off whenever you like. No minutes or Calendar event will be added.":r.mode==="flex"?"Pace finds a free slot between 08:00 and 22:30.":fixedBlock?"This routine reserves time in Pace without a checkbox.":"Stays at your chosen time. Overlaps are flagged in Today’s plan."}</p>
    {r.padding>0&&r.mode==="fixed"&&<p>Includes {r.padding} minutes of travel time on each side.</p>}
    {r.ims&&<p>Imported or manually added IMS lessons override this default for their month.</p>}
    {(note||error)&&<p role="alert">{note||error}</p>}
    <button className="primary" type="submit">{busy?"Saving…":editing?"Save changes":"Create routine"}</button>
    {editing&&<div className="seriesActions">
     {canSkip&&<button type="button" onClick={()=>save({...initial,skip:initial.skip===today?"":today})}>{initial.skip===today?"Restore today":"Skip today"}</button>}
     <button type="button" className="danger" onClick={()=>{
      if(confirm("Remove “"+initial.title+"” from today and all future plans? Past completion records will stay saved."))save(initial,true);
     }}><Trash2 size={15}/>Delete routine</button>
    </div>}
   </fieldset>
  </form>
 </dialog>
}
