import {adminClient} from "../../calendar/google";
import {syncUser} from "../../calendar/run-sync";
import {dateOf} from "../../../dashboard/schedule.mjs";
import {authorized,daily} from "./jobs.mjs";

export async function GET(request){
 if(!authorized(request.headers.get("authorization"),process.env.CRON_SECRET))
  return new Response("Unauthorized",{status:401});
 try{
  const result=await daily(adminClient(),dateOf(Date.now()),syncUser,Date.now()+225000);
  console.info("Pace daily",result);
  return Response.json(result,{status:result.failed||result.partial?503:200,headers:{"Cache-Control":"private, no-store"}});
 }catch{
  return Response.json({error:"Daily sync failed. Check deployment settings and Supabase access."},{status:500});
 }
}
