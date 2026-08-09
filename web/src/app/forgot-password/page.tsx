"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset } from "@/app/actions/auth";
import { AuthField } from "@/components/auth/AuthField";

export default function ForgotPasswordPage() {
  const [state, formAction, pending] = useActionState(
    requestPasswordReset,
    undefined,
  );

  if (state?.message === "reset_email_sent") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center overflow-auto px-6 py-8 text-center">
        <div className="animate-rise w-full max-w-[380px]">
          <h2 className="mb-1.5 text-[26px]">Vérifiez vos e-mails</h2>
          <p className="mb-6 text-sm text-neutral-500">
            Si un compte existe avec cette adresse, vous recevrez un lien
            pour choisir un nouveau mot de passe.
          </p>
          <Link href="/login" className="text-sm text-accent-300 hover:text-accent-200">
            Retour à la connexion
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center overflow-auto px-6 py-8">
      <div className="animate-rise w-full max-w-[380px]">
        <Link
          href="/login"
          className="mb-[18px] flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-400"
        >
          ← Retour
        </Link>

        <h2 className="mb-1.5 text-[26px]">Mot de passe oublié</h2>
        <p className="mb-6 text-sm text-neutral-500">
          Indiquez votre adresse e-mail, nous vous enverrons un lien de
          réinitialisation.
        </p>

        <form action={formAction} noValidate className="grid gap-4">
          <AuthField
            id="email"
            name="email"
            label="Adresse e-mail"
            type="email"
            autoComplete="email"
            required
            errors={state?.errors?.email}
          />

          <button
            type="submit"
            disabled={pending}
            className="h-[52px] w-full cursor-pointer rounded-[10px] border border-accent bg-accent/14 font-heading text-base font-semibold text-accent-200 transition-colors hover:bg-accent/22 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Envoi…" : "Envoyer le lien"}
          </button>
        </form>
      </div>
    </div>
  );
}
