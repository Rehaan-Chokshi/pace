import Link from "next/link";
import {redirect} from "next/navigation";
import {serverClient} from "../../lib/supabase/server";
import LoginButton from "./button";

export const metadata = { title:"Sign in · Pace" };
export default async function Login({searchParams}:{searchParams:Promise<{error?:string}>}){
  const client = await serverClient();
  const {data:{user}} = await client.auth.getUser();
  if(user) redirect("/dashboard");
  const {error} = await searchParams;
  return <main className="grid min-h-dvh bg-[#faf9f4] text-[#163f34] md:grid-cols-2">
    <section className="relative flex flex-col justify-between overflow-hidden bg-[#153e32] p-8 text-[#f7f6ed] md:p-16">
      <strong className="text-3xl tracking-tight"><span className="mr-2 text-lime-200">///</span>Pace</strong>
      <div className="relative z-10 my-12 md:mb-[35%]">
        <p className="mb-5 text-xs tracking-[.22em] text-lime-200">CAT 2027</p>
        <h1 className="font-serif text-5xl leading-[1.03] tracking-tight lg:text-7xl">One chapter<br/>at a time.</h1>
      </div>
      <svg aria-hidden="true" className="absolute inset-x-0 bottom-0 w-full" viewBox="0 0 600 230">
        <circle cx="481" cy="110" r="57" fill="#dcf3a6"/>
        {Array.from({length:18},(_,i)=><path key={i} d={`M-10 ${64+i*10} C190 ${-44+i*14} 310 ${330+i*5} 625 ${60+i*11}`} stroke="#8eb790" fill="none"/>)}
      </svg>
    </section>
    <section className="grid place-items-center px-7 py-14">
      <div className="w-full max-w-sm">
        <h2 className="text-3xl font-semibold tracking-tight">Sign in to Pace</h2>
        <p className="mb-8 mt-3 text-stone-600">Use your Google account to open your study planner.</p>
        <p className="mb-4 text-sm text-stone-600"><Link className="underline" href="/privacy">Privacy policy</Link> · <Link className="underline" href="/terms">Terms of service</Link></p>
        <LoginButton/>
        {error && <p role="alert" className="mt-4 text-red-800">Sign-in didn’t finish. Try again in the same browser. If it happens again, check the callback URLs.</p>}
        <p className="mt-6 text-sm text-stone-500">You can connect Google Calendar separately later.</p>
      </div>
    </section>
  </main>;
}

