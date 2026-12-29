import {NextResponse} from "next/server";
import {randomBytes,createHash} from "node:crypto";
import {context,config,scopes,seal} from "./google";
import {syncUser} from "./run-sync";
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
  return Response.json(await syncUser({db,uid,links}));
 }catch(e){
  const known=["config","database","permission","google","consent","busy","login"];
  return Response.json({error:known.includes(e.message)?e.message:"failed"},{status:400});
 }
}

