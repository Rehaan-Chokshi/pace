import "server-only";
import {randomUUID} from "node:crypto";
import {calendar,open,token} from "./google";
import {publish} from "./sync.mjs";
import {dateOf} from "../../dashboard/schedule.mjs";

// Interactive requests and background work take the same per-user lease.
export async function syncUser({db,uid,links}){
  const lease=randomUUID();
  const {data:link,error}=await links.update({lease_id:lease,lease_until:new Date(Date.now()+180000).toISOString()}).eq("user_id",uid).lt("lease_until",new Date().toISOString()).select().maybeSingle();
  if(error)throw Error("database");
  if(!link){
    const check=await links.select("user_id").eq("user_id",uid).maybeSingle();
    if(check.error)throw Error("database");
    if(check.data)throw Error("busy");
    return {connected:false,busy:[]};
  }
  try{
   const refresh_token=open(uid,link.sealed);
   const api=calendar((await token({refresh_token,grant_type:"refresh_token"})).access_token);
   let id=link.calendar_id;
   if(!id){
    id=(await api("calendars","POST",{summary:"Pace · CAT 2027",timeZone:"Asia/Kolkata"})).id;
    const saved=await links.update({calendar_id:id}).eq("user_id",uid).eq("lease_id",lease).select("user_id").single();
    if(saved.error)throw Error("database");
   }
   const now=Date.now(),day=dateOf(now);
   const [c,t,l]=await Promise.all([db.from("pace_chapters").select("*").order("position"),
    db.from("pace_tasks").select("*").eq("user_id",uid).or("kind.neq.daily,planned_date.gte."+day).order("id"),
    db.from("pace_lessons").select("*").eq("user_id",uid).order("starts_at")]);
   if([c,t,l].some(x=>x.error||x.data.length>=1000)||!c.data.length)throw Error("database");
   return {connected:true,...await publish(api,id,day,c.data,t.data,l.data,now)};
  }finally{
   await links.update({lease_until:"epoch",lease_id:null}).eq("user_id",uid).eq("lease_id",lease);
  }
}
