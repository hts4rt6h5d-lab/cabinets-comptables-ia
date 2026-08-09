import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";

// Creates a new Supabase client per request, backed by the Next.js cookie
// jar. Server Components can't write cookies (Next.js throws), so `setAll`
// is a no-op there — proxy.ts is what actually persists a refreshed session;
// this fallback just keeps the client usable for reads.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // called from a Server Component — proxy.ts refreshes instead.
          }
        },
      },
    },
  );
}
