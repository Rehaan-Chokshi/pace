import Link from "next/link";
import PublicPage from "./PublicPage";
export const metadata={title:"Pace · CAT 2027 study planner",description:"Plan CAT study sessions around classes and Google Calendar. Track each chapter across seven practice steps."};
export default function Home(){
 return <PublicPage>
  <section className="grid items-center gap-12 py-14 md:grid-cols-[1.2fr_1fr] lg:gap-20 lg:py-24">
   <div>
    <p className="text-xs font-bold uppercase tracking-[.2em]">CAT 2027 study planner</p>
    <h1 className="my-6 font-serif text-5xl leading-[1.04] tracking-tight sm:text-7xl">Make room<br/>for practice.</h1>
    <p className="max-w-md text-lg leading-8 text-[#496357]">Pace fits study sessions around your classes and daily commitments. Pick up each chapter where you left off, from class exercise to mastery test.</p>
    <Link className="mt-8 inline-block rounded-lg bg-[#163f34] px-6 py-4 font-semibold text-white hover:bg-[#265d48]" href="/dashboard">Open my planner →</Link>
   </div>
   <div className="overflow-hidden rounded-3xl bg-[#153e32] text-[#f6f8ed]">
    <div className="px-7 pt-8 sm:px-10"><p className="mb-6 text-xs font-semibold uppercase tracking-widest text-[#def3aa]">A sample afternoon · IST</p>
    {["16:00|IMS class|2 hours","18:30|Triangles I|Class exercise · 45 min","19:20|Reading for purpose|Base Camp · 40 min"].map(row=>{
     const [t,a,b]=row.split("|");return <div key={t} className="flex gap-6 border-t border-white/20 py-4"><span className="text-[#def3aa] tabular-nums">{t}</span><div>{a}<p className="mt-1 text-sm text-white/75">{b}</p></div></div>})}</div>
    <svg aria-hidden="true" viewBox="0 0 400 120" className="w-full"><circle cx="308" cy="47" r="31" fill="#def3aa"/>{Array.from({length:14},(_,i)=><path key={i} d={`M-10 ${60+i*6} Q80 ${-36+i*12} 200 ${69+i*5} T420 ${30+i*7}`} stroke="#9ebba3" fill="none"/>)}</svg>
   </div>
  </section>
  <section className="grid gap-8 border-t border-[#dce2d9] py-10 md:grid-cols-2">
   <div><h2 className="mb-3 text-xl font-semibold">Track 74 chapters</h2><p>Work through seven steps per chapter across QA, LRDI and VARC. Use the focus timer and mark tasks complete to see your progress.</p></div>
   <div><h2 className="mb-3 text-xl font-semibold">Connect Google Calendar if you like</h2><p>Pace checks busy times on your primary calendar and manages upcoming sessions and reminders in a separate Pace calendar. You can plan without connecting Calendar.</p></div>
  </section>
 </PublicPage>;
}
