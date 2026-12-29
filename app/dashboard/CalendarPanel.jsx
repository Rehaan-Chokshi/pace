"use client";
import {useState,useEffect,useCallback,useRef} from "react";

const messages={
 config:"Check the Calendar variables in .env.local and restart Next.js.",
 origin:"PACE_ORIGIN must match this site exactly.",
 consent:"Google access expired. Connect again.",
 database:"Check calendar.sql, the server key and Supabase access.",
 permission:"Check Calendar API access and grant both permissions.",
 google:"Google Calendar unavailable. If the Pace calendar was deleted, disconnect and reconnect.",
 login:"Sign in to Pace again.",
 busy:"Sync in progress. Retrying…"
};
export default function CalendarPanel({tasks,lessons,onBusy}){
 const [connected,setConnected]=useState(null),[label,setLabel]=useState("Checking connection…"),[working,setWorking]=useState(false);
 const running=useRef(false),pending=useRef(false),retry=useRef(null);
 const run=useCallback(async function request(action){
  if(running.current){if(action==="sync")pending.current=true;return}
  clearTimeout(retry.current);running.current=true;setWorking(true);
  try{
   const response=await fetch("/api/calendar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action})});
   const data=await response.json();
   if(data.url){window.location.assign(data.url);return}
   if(data.error){
    if(["consent","google","failed"].includes(data.error))setConnected(null);
    if(data.error==="busy")retry.current=setTimeout(()=>request("sync"),5000);
    setLabel(messages[data.error]||"Sync failed. Check your connection or reconnect.");
    return;
   }
   onBusy(data.busy);setConnected(data.connected);
   const failed=new URLSearchParams(window.location.search).get("calendar")==="failed";
   setLabel(failed?"Authorization failed. Check test users, URL and permissions.":data.connected?data.count+" upcoming today · 10 min alerts · daily sync":"Use primary calendar availability for daily planning, even when Pace is closed. Sessions go to a separate Pace calendar.");
   if(location.search.includes("calendar="))history.replaceState(null,"",location.pathname);
  }catch{setLabel("Calendar request failed. Try again.")}
  finally{
   running.current=false;setWorking(false);
   if(pending.current){pending.current=false;retry.current=setTimeout(()=>request("sync"),500)}
  }
 },[onBusy]);
 useEffect(()=>{
  const t=setTimeout(()=>run("sync"),600);
  return ()=>clearTimeout(t);
 },[tasks,lessons,run]);
 useEffect(()=>{
  if(!connected)return;
  const id=setInterval(()=>run("sync"),300000);
  return ()=>clearInterval(id)
 },[connected,run]);
 useEffect(()=>()=>clearTimeout(retry.current),[]);
 return <div className="googlebox"><h3>Google Calendar</h3>
 <p role="status">{working?"Updating…":label}</p>
 <button className="primary" disabled={working} onClick={()=>run(connected?"sync":"connect")}>{connected?"Sync now":"Connect Google Calendar"}</button>
 {connected!==false&&<button disabled={working} onClick={()=>{if(confirm("Stop syncing and remove the saved token? Existing Google events will stay."))run("disconnect")}}>Disconnect</button>}
 {connected===null&&<button disabled={working} onClick={()=>run("sync")}>Retry</button>}</div>
}

