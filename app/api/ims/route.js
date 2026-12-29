import {serverClient} from "../../../lib/supabase/server";
export async function POST(req){
 const fail=(status)=>Response.json({error:"Save the timetable as HTML and upload the file."},{status});
 if(req.headers.get("origin")!==process.env.PACE_ORIGIN||!req.headers.get("origin"))return fail(403);
 const db=await serverClient();
 if(!(await db.auth.getUser()).data.user)return fail(401);
 try{
  const {url}=await req.json();
  const u=new URL(url);
  const hosts=["imsindia.com","www.imsindia.com","myimsv3.imsindia.com"];
  if(u.protocol!=="https:"||u.port||u.username||u.password||!hosts.includes(u.hostname))return fail(403);
  const r=await fetch(u,{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(9000),headers:{Accept:"text/html"}});
  if(!r.ok||!r.headers.get("content-type")?.includes("text/html")||!r.body)return fail(422);
  const reader=r.body.getReader(),decoder=new TextDecoder();
  let html="",n=0;
  for(;;){
   const {value,done}=await reader.read();if(done)break;
   n+=value.length;
   if(n>2000000){await reader.cancel();return fail(413)}
   html+=decoder.decode(value,{stream:true});
  }
  return Response.json({html:html+decoder.decode()},{headers:{"Cache-Control":"private, no-store"}});
 }catch{return fail(422)}
}
