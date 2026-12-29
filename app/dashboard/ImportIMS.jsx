"use client";
import {useState} from "react";
import {createClient} from "../../lib/supabase/client";
import {parseTimetable,record,overlaps} from "./timetable.mjs";

async function readLink(url){
 const u=new URL(url);
 if(u.protocol!=="https:"||u.username||u.password)throw Error("Use a public HTTPS link.");
 u.hash="";
 if(["imsindia.com","www.imsindia.com","myimsv3.imsindia.com"].includes(u.hostname)){
  const response=await fetch("/api/ims",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url:u.href})});
  if(response.ok)return (await response.json()).html;
 }
 try{
  const r=await fetch(u,{credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(9000)});
  if(!r.ok||!r.body)throw Error();
  const reader=r.body.getReader(),decoder=new TextDecoder();
  let html="",size=0;
  for(;;){
   const {value,done}=await reader.read();if(done)break;
   size+=value.length;
   if(size>2000000){await reader.cancel();throw Error()}
   html+=decoder.decode(value,{stream:true});
  }
  return html+decoder.decode();
 }catch{throw Error("This site blocked the link or requires a login. Save the page as HTML and upload it here.")}
}
export default function ImportIMS({uid,today,chapters,lessons,setLessons}){
 const [batch,setBatch]=useState("27CA03"),[url,setUrl]=useState(""),[rows,show]=useState([]);
 const [message,report]=useState(""),[busy,lock]=useState(false);
 const chosen=rows.filter(r=>r.checked);
 function patch(index,change){show(old=>old.map((r,i)=>i===index?{...r,...change}:r))}
 async function read(file){
  if(!file&&!url.trim())return;
  show([]);lock(true);report("Reading schedule…");
  try{
   if(file?.size>2000000)throw Error("Choose a file smaller than 2 MB.");
   const input=file?await file.text():await readLink(url.trim());
   const data=parseTimetable(input,chapters,batch);
   const reserved=[...lessons];
   const list=data.rows.map(r=>{
    const x=record(r,uid),conflict=reserved.some(l=>overlaps(l,x));
    if(!conflict)reserved.push(x);
    return {...r,checked:!conflict&&r.date>=today,conflict};
   });
   show(list);
   report(data.batch+" · "+list.length+" lessons found · "+data.skipped+" unreadable. Past classes are unchecked. Selecting them with a chapter can add overdue exercises.");
  }catch(e){report(e.message)}finally{lock(false)}
 }
 async function save(){
  lock(true);
  try{
   const payload=chosen.map(x=>record(x,uid));
   if(payload.some((x,i)=>[...lessons,...payload.slice(0,i)].some(l=>overlaps(x,l))))throw Error("Two classes overlap. Remove the older one or adjust the selection.");
   const db=createClient();
   const {data,error}=await db.from("pace_lessons").upsert(payload,{onConflict:"user_id,starts_at,title",ignoreDuplicates:true}).select();
   if(error)throw error;
   setLessons(old=>[...old,...data].sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at)));
   show([]);report(data.length+" lessons saved. Check the list below.");
  }catch(e){report(e.message||"Import failed. Refresh and retry.")}finally{lock(false)}
 }
 return <div className="imsbox">
  <h3>Import monthly timetable</h3>
  <p>Choose an HTML file or paste a public link. Leave the batch blank to read all rows. Times are IST.</p>
  <fieldset disabled={busy} className="fields">
   <label>Batch<input value={batch} onChange={e=>{setBatch(e.target.value);show([]);report("")}} maxLength={20}/></label>
   <label>Saved timetable<input type="file" accept=".html,.htm,text/html" onChange={e=>{const f=e.target.files?.[0];if(f)read(f);e.target.value=""}}/></label>
   <label>Public link<input type="url" placeholder="https://…" value={url} onChange={e=>{setUrl(e.target.value);show([]);report("")}}/></label>
   <button type="button" disabled={!url.trim()} onClick={()=>read(null)}>Preview link →</button>
   <p role="status">{message}</p>
   {rows.length>0&&<>
    <p>Review chapter matches. Unmatched lessons reserve class time without assigning a study step. Repeated parts share one exercise per chapter.</p>
    {rows.map((r,i)=><div className="imsrow" key={i}>
     <label><input type="checkbox" disabled={r.conflict} checked={r.checked} onChange={e=>patch(i,{checked:e.target.checked})}/> {r.date} · {r.start}–{r.end}<br/><strong>{r.title}</strong></label>
     <p>{r.location} {r.conflict?"· Overlaps another lesson. Skipped.":r.date<today?"· Past":""}</p>
     <select aria-label={"Chapter for "+r.title} disabled={r.conflict} value={r.chapter} onChange={e=>patch(i,{chapter:e.target.value})}>
      <option value="">Reserve class time only</option>
      {chapters.map(c=><option key={c.code} value={c.code}>{c.code} · {c.title}</option>)}
     </select>
    </div>)}
    <p>Once a month has any saved lesson, its default Tue/Thu/Sat blocks are replaced. Check all future dates before importing. Existing lessons stay in place.</p>
    <button className="primary" disabled={!chosen.length} onClick={save}>Import {chosen.length} selected</button>
    <button onClick={()=>{show([]);report("")}}>Cancel</button>
   </>}
  </fieldset>
 </div>
}
