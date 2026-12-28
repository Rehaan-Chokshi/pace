import Planner from "./Planner";
import {redirect} from "next/navigation";
import {serverClient} from "../../lib/supabase/server";

export const metadata = {title:"My study plan · Pace"};
async function signOut(){
  "use server";
  const client = await serverClient();
  const {error} = await client.auth.signOut({scope:"local"});
  if(error) throw new Error("Sign-out failed. Try again.");
  redirect("/login");
}
export default async function Dashboard(){
  const client = await serverClient();
  const {data:{user}} = await client.auth.getUser();
  if(!user) redirect("/login");
  const today=new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Kolkata"});
  const [chapters,lessons,tasks]=await Promise.all([
    client.from("pace_chapters").select("*").order("position"),
    client.from("pace_lessons").select("*").eq("user_id",user.id).order("starts_at"),
    client.from("pace_tasks").select("*").eq("user_id",user.id)
      .or(`kind.neq.daily,planned_date.gte.${today}`).order("id")
  ]);
  if(chapters.error||lessons.error||tasks.error||!chapters.data?.length||tasks.data.length>=1000)
    return <p role="alert">Could not load the full plan. Check Supabase access and the 1,000-row query limit.</p>;
  return <Planner uid={user.id} email={user.email||""} today={today} chapters={chapters.data} initial={tasks.data} classes={lessons.data} logout={signOut}/>;
}
