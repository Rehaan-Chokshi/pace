import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";

export function Contact(){
 return <a className="underline break-all" href="mailto:25bt04014@gsfcuniversity.ac.in">25bt04014@gsfcuniversity.ac.in</a>;
}
export default function PublicPage({children,title}:{children:ReactNode,title?:string}){
 return <div className="min-h-screen bg-[#fafbf6] text-[#163f34]">
  <div className="mx-auto max-w-6xl px-6 sm:px-12">
   <header className="flex items-center justify-between border-b border-[#dce2d9] py-6">
    <Link href="/" className="flex items-center gap-3 text-2xl font-bold tracking-tight"><Image src="/pace-logo.png" alt="" width={38} height={38} className="rounded-xl"/>Pace</Link>
    <Link href="/login" className="font-medium hover:underline">Sign in →</Link>
   </header>
   {title?<main className="mx-auto max-w-2xl py-14 leading-7 text-[#344940] [&_a]:underline [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_p]:mb-4">
    <h1 className="mb-3 font-serif text-5xl tracking-tight">{title}</h1>
    <p className="text-sm">Updated 29 December 2026</p>{children}</main>:<main>{children}</main>}
   <footer className="flex flex-wrap gap-x-6 gap-y-3 border-t border-[#dce2d9] py-8 text-sm">
    <Link href="/">Pace</Link><Link href="/privacy">Privacy policy</Link><Link href="/terms">Terms of service</Link><Contact/>
   </footer>
  </div>
 </div>;
}
