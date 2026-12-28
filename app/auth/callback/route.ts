import { NextResponse } from "next/server";
import { serverClient } from "../../../lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  let path = "/login?error=callback";
  if (code) {
    const client = await serverClient();
    const {error} = await client.auth.exchangeCodeForSession(code);
    if (!error) path = "/dashboard";
  }
  const response = NextResponse.redirect(new URL(path,url.origin));
  response.headers.set("Cache-Control","private, no-store");
  return response;
}
