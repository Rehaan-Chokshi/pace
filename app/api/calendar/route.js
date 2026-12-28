import {NextResponse} from "next/server";
import {randomBytes,randomUUID,createHash} from "node:crypto";
import {context,config,calendar,scopes,seal,open,token} from "./google";
import {publish} from "./sync.mjs";
import {dateOf} from "../../dashboard/schedule.mjs";
export async function POST(req){
 try{
  const {origin,client_id,redirect_uri}=config();
  if(req.headers.get("origin")!==origin)return Response.json({error:"origin"},{status:403});
  const {db,uid,links}=await context();
  const {action}=await req.json();
  if(action==="connect"){
   const nonce=randomBytes(32).toString("hex"),verifier=randomBytes(48).toString("base64url");
   const query=new URLSearchParams({client_id,redirect_uri,response_type:"code",access_type:"offline",prompt:"consent select_account",scope:scopes.join(" "),state:nonce,code_challenge_method:"S256",code_challenge:createHash("sha256").update(verifier).digest("base64url")});
   const r=NextResponse.json({url:"https://accounts.google.com/o/oauth2/v2/auth?"+query});
   r.cookies.set("pace_oauth",seal(uid,JSON.stringify({nonce,verifier,exp:Date.now()+600000})),{httpOnly:true,secure:origin.startsWith("https:"),sameSite:"lax",path:"/",maxAge:600});
   return r;
  }
  if(action==="disconnect"){
   const {error}=await links.delete().eq("user_id",uid);
   if(error)throw Error("database");
   return Response.json({connected:false,busy:[]});
  }
  if(action!=="sync")throw Error("invalid");
  const lease=randomUUID();
  const {data:link,error}=await links.update({lease_id:lease,lease_until:new Date(Date.now()+90000).toISOString()}).eq("user_id",uid).lt("lease_until",new Date().toISOString()).select().maybeSingle();
  if(error)throw Error("database");
  if(!link){
    const check=await links.select("user_id").eq("user_id",uid).maybeSingle();
    if(check.error)throw Error("database");
    if(check.data)throw Error("busy");
    return Response.json({connected:false,busy:[]});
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
   return Response.json({connected:true,...await publish(api,id,day,c.data,t.data,l.data,now)});
  }finally{
   await links.update({lease_until:"epoch",lease_id:null}).eq("user_id",uid).eq("lease_id",lease);
  }
 }catch(e){
  const known=["config","database","permission","google","consent","busy","login"];
  return Response.json({error:known.includes(e.message)?e.message:"failed"},{status:400});
 }
}
