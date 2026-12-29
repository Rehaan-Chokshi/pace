import "server-only";
import {createClient} from "@supabase/supabase-js";
import {randomBytes,createCipheriv,createDecipheriv} from "node:crypto";
import {serverClient} from "../../../lib/supabase/server";

export const scopes=["calendar.freebusy","calendar.app.created"].map(x=>"https://www.googleapis.com/auth/"+x);
export function config(){
 const {PACE_ORIGIN:origin,GOOGLE_CLIENT_ID:client_id,GOOGLE_CLIENT_SECRET:client_secret,PACE_TOKEN_KEY:key,SUPABASE_SERVICE_ROLE_KEY:admin}=process.env;
 if(!origin||!client_id||!client_secret||!admin||!/^[a-f0-9]{64}$/i.test(key||""))throw Error("config");
 return {origin,client_id,client_secret,key:Buffer.from(key,"hex"),admin,redirect_uri:origin+"/api/calendar/callback"};
}
export function adminClient(){
 const {admin}=config();
 return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,admin,{auth:{persistSession:false,autoRefreshToken:false}});
}
export async function context(){
 const db=await serverClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)throw Error("login");
 const links=adminClient().from("pace_google_links");
 return {db,uid:user.id,links};
}
export function seal(uid,text){
 const iv=randomBytes(12),cipher=createCipheriv("aes-256-gcm",config().key,iv);
 cipher.setAAD(Buffer.from(uid));
 return Buffer.concat([iv,cipher.update(text,"utf8"),cipher.final(),cipher.getAuthTag()]).toString("base64url");
}
export function open(uid,value){
 const b=Buffer.from(value,"base64url"),c=createDecipheriv("aes-256-gcm",config().key,b.subarray(0,12));
 c.setAAD(Buffer.from(uid));c.setAuthTag(b.subarray(-16));
 return Buffer.concat([c.update(b.subarray(12,-16)),c.final()]).toString("utf8");
}
export async function token(params){
 const {client_id,client_secret}=config();
 const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",body:new URLSearchParams({client_id,client_secret,...params}),signal:AbortSignal.timeout(9000),cache:"no-store"});
 if(!r.ok)throw Error("consent");
 return r.json();
}
export function calendar(access){
 return async(path,method="GET",body)=>{
 const r=await fetch("https://www.googleapis.com/calendar/v3/"+path,{method,headers:{Authorization:"Bearer "+access,"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(9000),cache:"no-store"});
 if(!r.ok)throw Error(r.status===403?"permission":"google");
 return r.status===204?null:r.json();
 };
}

