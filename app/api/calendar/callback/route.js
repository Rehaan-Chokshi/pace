import {NextResponse} from "next/server";
import {config,context,seal,open,token,scopes} from "../google";
export async function GET(req){
 const {origin,redirect_uri}=config();
 let status="failed";
 try{
  const {uid,links}=await context();
  const state=JSON.parse(open(uid,req.cookies.get("pace_oauth")?.value));
  const p=req.nextUrl.searchParams;
  if(state.exp<Date.now()||state.nonce!==p.get("state")||!p.get("code"))throw Error();
  const t=await token({code:p.get("code"),code_verifier:state.verifier,grant_type:"authorization_code",redirect_uri});
  if(!t.refresh_token||!scopes.every(s=>t.scope?.split(" ").includes(s)))throw Error();
  const {error}=await links.upsert({user_id:uid,sealed:seal(uid,t.refresh_token)});
  if(error)throw Error();
  status="connected";
 }catch{}
 const response=NextResponse.redirect(origin+"/dashboard?calendar="+status);
 response.cookies.delete("pace_oauth");response.headers.set("Cache-Control","no-store");return response;
}
