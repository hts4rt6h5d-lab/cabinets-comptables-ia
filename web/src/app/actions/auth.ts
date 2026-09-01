"use server";

import { redirect } from "next/navigation";
import { isValidAccessCode } from "@/lib/auth/access-code";
import { createClient } from "@/lib/supabase/server";
import {
  ForgotPasswordSchema,
  LoginSchema,
  ResetPasswordSchema,
  SignupSchema,
} from "@/lib/validation/auth";

export type FormState = {
  errors?: Record<string, string[]>;
  message?: string;
  email?: string;
} | undefined;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

// Translates the handful of Supabase Auth error codes a user can realistically
// hit into the plain-language message the brief requires ("aucune erreur
// technique incompréhensible ne doit être montrée à l'utilisateur").
function translateAuthError(code: string | undefined, fallback: string): string {
  switch (code) {
    case "invalid_credentials":
      return "Adresse e-mail ou mot de passe incorrect.";
    case "email_not_confirmed":
      return "Confirmez votre adresse e-mail avant de vous connecter — vérifiez votre boîte de réception.";
    case "user_already_exists":
    case "email_exists":
      return "Un compte existe déjà avec cette adresse e-mail.";
    case "over_email_send_rate_limit":
      return "Trop de tentatives. Réessayez dans quelques minutes.";
    case "same_password":
      return "Le nouveau mot de passe doit être différent de l'ancien.";
    default:
      return fallback;
  }
}

export async function login(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const rawEmail = formData.get("email");
  const validated = LoginSchema.safeParse({
    email: rawEmail,
    password: formData.get("password"),
  });
  if (!validated.success) {
    return {
      errors: validated.error.flatten().fieldErrors as Record<string, string[]>,
      email: typeof rawEmail === "string" ? rawEmail : undefined,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(validated.data);
  if (error) {
    return {
      message: translateAuthError(error.code, "La connexion a échoué. Réessayez."),
      email: validated.data.email,
    };
  }

  redirect("/dossiers");
}

export async function signup(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const validated = SignupSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    companyName: formData.get("companyName"),
    jobTitle: formData.get("jobTitle"),
    email: formData.get("email"),
    password: formData.get("password"),
    accessCode: formData.get("accessCode"),
  });
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors as Record<string, string[]> };
  }

  // Checked before ever calling Supabase Auth — a wrong code must not create
  // an orphaned auth user or send a confirmation email.
  //
  // Reported as an error on the accessCode field rather than as a form-wide
  // message: it names the one field at fault, and it is what tells the form
  // to clear that field alone rather than the whole sign-up.
  if (!isValidAccessCode(validated.data.accessCode, process.env.ACCESS_CODE)) {
    return { errors: { accessCode: ["Code d'accès incorrect."] } };
  }

  const { firstName, lastName, companyName, jobTitle, email, password } = validated.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        first_name: firstName,
        last_name: lastName,
        company_name: companyName,
        job_title: jobTitle,
      },
      emailRedirectTo: `${SITE_URL}/auth/confirm?next=/dossiers`,
    },
  });
  if (error) {
    return { message: translateAuthError(error.code, "La création du compte a échoué. Réessayez.") };
  }

  // A live Auth server that already has a confirmed session for this email
  // (e.g. email confirmation disabled in project settings) signs the user
  // in immediately; otherwise data.session is null until they click the
  // confirmation link, which lands on /auth/confirm.
  if (data.session) {
    redirect("/dossiers");
  }
  return { message: "confirmation_sent" };
}

export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function requestPasswordReset(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const validated = ForgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors as Record<string, string[]> };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(validated.data.email, {
    redirectTo: `${SITE_URL}/auth/confirm?next=/reset-password`,
  });
  // Deliberately return the same "sent" message whether or not the address
  // has an account — confirming account existence to an anonymous caller is
  // an enumeration risk. Failures are still logged server-side.
  if (error) {
    console.error("resetPasswordForEmail failed", error.code, error.message);
  }
  return { message: "reset_email_sent" };
}

export async function resetPassword(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const validated = ResetPasswordSchema.safeParse({ password: formData.get("password") });
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors as Record<string, string[]> };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: validated.data.password });
  if (error) {
    return { message: translateAuthError(error.code, "La réinitialisation a échoué. Réessayez.") };
  }

  redirect("/dossiers");
}
