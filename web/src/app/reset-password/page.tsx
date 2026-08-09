"use client";

import { useActionState } from "react";
import { resetPassword } from "@/app/actions/auth";
import { AuthField } from "@/components/auth/AuthField";

export default function ResetPasswordPage() {
  const [state, formAction, pending] = useActionState(resetPassword, undefined);

  return (
    <div className="flex flex-1 flex-col items-center justify-center overflow-auto px-6 py-8">
      <div className="animate-rise w-full max-w-[380px]">
        <h2 className="mb-1.5 text-[26px]">Nouveau mot de passe</h2>
        <p className="mb-6 text-sm text-neutral-500">
          Choisissez un nouveau mot de passe pour votre compte.
        </p>

        <form action={formAction} noValidate className="grid gap-4">
          <AuthField
            id="password"
            name="password"
            label="Nouveau mot de passe"
            type="password"
            autoComplete="new-password"
            required
            errors={state?.errors?.password}
          />

          {state?.message ? (
            <p className="text-sm text-crit" role="alert">
              {state.message}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={pending}
            className="h-[52px] w-full cursor-pointer rounded-[10px] border border-accent bg-accent/14 font-heading text-base font-semibold text-accent-200 transition-colors hover:bg-accent/22 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Enregistrement…" : "Enregistrer"}
          </button>
        </form>
      </div>
    </div>
  );
}
