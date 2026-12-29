"use client";
import {useEffect,useRef,useState,useImperativeHandle} from "react";
import {Play,Pause,SkipForward,RotateCcw,Minimize2,Maximize2,X,Volume2,VolumeX} from "lucide-react";
import {labels,phase,tick,toggle,advance} from "./clock.mjs";
import "./pomodoro.css";

export default function Pomodoro({uid,ref}){
 const modal=useRef(null),audio=useRef(null);
 const [clock,set]=useState(null),[mini,shrink]=useState(true),[sound,mute]=useState(true);
 const key="pace.focus."+uid;
 useEffect(()=>{
  try{
   const saved=JSON.parse(sessionStorage.getItem(key));
   if(saved?.seconds&&saved.left>0&&labels[saved.mode])set(tick(saved,Date.now()));
  }catch{}
  return ()=>{audio.current?.close()};
 },[key]);
 const end=clock?.end;
 useEffect(()=>{
  try{if(clock)sessionStorage.setItem(key,JSON.stringify(clock))}catch{}
 },[clock,key]);
 useEffect(()=>{
  if(!end)return;
  function update(){
   const now=Date.now();
   set(s=>s&&tick(s,now));
  }
  const id=setInterval(update,300);
  document.addEventListener("visibilitychange",update);
  return ()=>{clearInterval(id);document.removeEventListener("visibilitychange",update)};
 },[end]);
 function enable(){
  try{audio.current??=new AudioContext();audio.current.resume().catch(()=>{})}catch{}
 }
 useEffect(()=>{
  const a=audio.current;
  if(!clock?.ready||!a||a.state!=="running"||!sound)return;
  const tone=a.createOscillator(),gain=a.createGain(),t=a.currentTime;
  tone.frequency.value=730;
  gain.gain.setValueAtTime(0.13,t);
  gain.gain.exponentialRampToValueAtTime(.0001,t+1.2);
  tone.connect(gain).connect(a.destination);tone.start();tone.stop(t+1.2);
 },[clock?.ready,sound]);
 function expand(){enable();shrink(false);modal.current.showModal()}
 function minimize(){modal.current.close();shrink(true)}
 function exit(){
  if(clock?.end&&!window.confirm("End the running timer?"))return;
  minimize();set(null);try{sessionStorage.removeItem(key)}catch{}
 }
 useImperativeHandle(ref,()=>({
  open(item){
   if(item&&(!clock?.task||clock.task.title!==item.title||clock.task.series!==item.series)){
    if(clock?.end&&!window.confirm("Replace the running timer?"))return;
    set(toggle(phase(0,0,{title:item.title,series:item.series,duration:item.minutes}),Date.now()));
   }else if(!clock)set(phase());
   expand();
  },
  forget(id){if(clock?.task?.series===id)set({...clock,task:null})}
 }));
 const s=clock||phase();
 const display=[Math.floor(s.left/60),s.left%60].map(v=>String(v).padStart(2,"0")).join(":");
 useEffect(()=>{
  if(!clock)return;
  const title=document.title;
  document.title=(s.ready?"Time’s up · ":display+" · ")+labels[s.mode]+" · Pace";
  return ()=>{document.title=title};
 },[clock,display,s.mode,s.ready]);
 function run(){enable();set(toggle(s,Date.now()))}
 const action=end?"Pause":s.left<s.seconds?"Resume":"Start";
 const icon=end?<Pause fill="currentColor"/>:<Play fill="currentColor"/>;
 return <>
 <dialog className="pmRoom" ref={modal} aria-label="Pomodoro timer" onCancel={e=>{e.preventDefault();minimize()}}>
 {clock&&<div className="pmScene" data-rest={!!s.mode}>
 <div className="pmTop"><strong>/// Pace</strong>
 <button aria-label={sound?"Mute bell":"Enable bell"} onClick={()=>{enable();mute(!sound)}}>{sound?<Volume2/>:<VolumeX/>}</button>
 <button aria-label="Minimize" onClick={minimize}><Minimize2/></button>
 <button aria-label="End session" onClick={exit}><X/></button></div>
 <section>
 <div className="pmModes">{labels.map((label,i)=><button key={label} aria-pressed={s.mode===i} onClick={()=>{
 if(i!==s.mode&&(!end||confirm("Switch intervals and reset the timer?")))set(phase(i,s.round,s.task));
 }}>{label}</button>)}</div>
 <div className="pmCaption" role="status">{s.ready?(s.mode?"Focus complete · Take a break":"Break over · Ready to focus?"):s.task?.title||"Pomodoro"}</div>
 <div role="timer" className="pmDigits">{display}</div>
 <div className="pmDots" aria-label="Focus sessions in this set">{[0,1,2,3].map(i=><i key={i} className={i<s.round||s.mode===2&&s.ready?"lit":""}/>)}</div>
 <div className="pmControls"><button aria-label="Reset interval" onClick={()=>set(phase(s.mode,s.round,s.task))}><RotateCcw/></button>
 <button className="pmGo" onClick={run}>{icon}{action}</button>
 <button aria-label="Skip interval" onClick={()=>set(advance(s))}><SkipForward/></button></div>
 {s.task?.duration&&s.task.duration!==25&&!s.mode&&!end&&s.left===s.seconds?<button className="pmDuration" onClick={()=>set(phase(0,s.round,{...s.task,minutes:s.task.minutes===s.task.duration?25:s.task.duration}))}>Use {s.task.minutes===s.task.duration?25:s.task.duration} min</button>:null}
 </section></div>}
 </dialog>
 {mini&&clock&&<div className="pmMini"><button onClick={expand}><Maximize2 size={16}/>{s.ready?"Next · ":""}{labels[s.mode]} {display}</button><button aria-label={action} onClick={run}>{icon}</button><button aria-label="End session" onClick={exit}><X/></button></div>}
 </>
}
