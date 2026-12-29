import {timingSafeEqual} from "node:crypto";

export function authorized(header,secret){
 if(!secret||secret.length<16||!header)return false;
 const a=Buffer.from(header),b=Buffer.from("Bearer "+secret);
 return a.length===b.length&&timingSafeEqual(a,b);
}
export async function daily(db,day,sync,deadline){
 // No user IDs or calendar content in responses or logs.
 const {error,count}=await db.from("pace_tasks")
  .update({planned_date:day},{count:"exact"})
  .eq("kind","personal").eq("important",false)
  .is("completed_at",null).lt("planned_date",day);
 if(error)throw Error("rollover");
 const stats={day,moved:count,synced:0,failed:0,busy:0,partial:false};
 let after;
 for(;;){
  let q=db.from("pace_google_links").select("user_id").order("user_id").limit(40);
  if(after)q=q.gt("user_id",after);
  const {data,error}=await q;
  if(error)throw Error("list");
  for(let i=0;i<data.length;i+=4){
   if(Date.now()>=deadline){stats.partial=true;return stats}
   await Promise.all(data.slice(i,i+4).map(async ({user_id:uid})=>{
    try{
     const result=await sync({db,uid,links:db.from("pace_google_links")});
     if(result.connected)stats.synced++;
    }catch(e){
     if(e.message==="busy") stats.busy++;
     else stats.failed++;
    }
   }));
  }
  if(data.length<40)return stats;
  after=data.at(-1).user_id;
 }
}
