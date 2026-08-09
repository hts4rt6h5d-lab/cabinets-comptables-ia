import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  profile: {
    id: string;
    organizationId: string;
    firstName: string;
    lastName: string;
    jobTitle: string;
    email: string;
    role: "owner" | "admin" | "member";
  };
  organization: {
    id: string;
    name: string;
  };
};

// The secure check: verifies the JWT against the Auth server (not just the
// cookie's presence) and loads the profile/org RLS actually scopes queries
// to. Cached per request so calling it from multiple Server Components in
// the same render doesn't cost multiple round trips. This is what Server
// Actions and data-fetching code must call — proxy.ts only does an
// optimistic redirect, it is not this check.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, organization_id, first_name, last_name, job_title, email, role")
    .eq("id", claims.claims.sub)
    .single();
  if (!profile) return null;

  const { data: organization } = await supabase
    .from("organizations")
    .select("id, name")
    .eq("id", profile.organization_id)
    .single();
  if (!organization) return null;

  return {
    profile: {
      id: profile.id,
      organizationId: profile.organization_id,
      firstName: profile.first_name,
      lastName: profile.last_name,
      jobTitle: profile.job_title,
      email: profile.email,
      role: profile.role,
    },
    organization,
  };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
