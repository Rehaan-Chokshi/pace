import { cookies } from "next/headers";
import { connection } from "next/server";

export async function serverClient() {
  await connection();

  const { createServerClient } = await import("@supabase/ssr");
  const jar = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return jar.getAll();
        },
        setAll(items) {
          try {
            items.forEach(({ name, value, options }) => {
              jar.set(name, value, options);
            });
          } catch {
            // Read-only server component
          }
        },
      },
    }
  );
}