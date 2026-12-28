"use client";
import {useState} from "react";
import {createClient} from "../../lib/supabase/client";

export default function LoginButton(){
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  async function login(){
    setBusy(true);
    setMessage("");
    try {
      const {error} = await createClient().auth.signInWithOAuth({
        provider:"google",
        options:{redirectTo:window.location.origin+"/auth/callback"}
      });
      if(error) throw error;
    } catch {
      setBusy(false);
      setMessage("Could not start Google sign-in. Check your Supabase settings and try again.");
    }
  }
  return <>
    <button disabled={busy} onClick={login} className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-lg border border-stone-300 bg-white py-3 font-medium hover:bg-stone-50 disabled:opacity-60">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.94a5.08 5.08 0 0 1-2.2 3.33v2.77h3.56c2.09-1.92 3.3-4.76 3.3-8.11Z"/>
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.56-2.77c-.98.66-2.23 1.05-3.72 1.05-2.86 0-5.29-1.93-6.16-4.53H2.16v2.85A11 11 0 0 0 12 23Z"/>
        <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.05H2.16a11 11 0 0 0 0 9.9Z"/>
        <path fill="#EA4335" d="M12 5.37c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.54 10.54 0 0 0 12 1a11 11 0 0 0-9.84 6.05L5.84 9.9C6.71 7.3 9.14 5.37 12 5.37Z"/>
      </svg>{busy?"Opening Google…":"Continue with Google"}
    </button>
    {message && <p role="alert" className="mt-4 text-red-800">{message}</p>}
  </>;
}
