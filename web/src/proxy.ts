import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/supabase/database.types";

const PUBLIC_ROUTES = new Set([
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
]);

// Optimistic check only: it reads (and opportunistically refreshes) the
// session cookie to redirect obviously-wrong requests early. It is not the
// security boundary — every table is protected by RLS, and any Server
// Action or Server Component that touches real data re-verifies the session
// itself (see src/lib/dal.ts). See Next.js's authentication guide,
// "Optimistic checks with Proxy".
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const isAuthenticated = data?.claims != null;
  const path = request.nextUrl.pathname;
  const isPublicRoute = PUBLIC_ROUTES.has(path);

  if (!isAuthenticated && !isPublicRoute && path !== "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (isAuthenticated && (isPublicRoute || path === "/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dossiers";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|auth/confirm).*)"],
};
