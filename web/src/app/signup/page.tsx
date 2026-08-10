"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signup } from "@/app/actions/auth";
import { AuthField } from "@/components/auth/AuthField";

export default function SignupPage() {
  const [state, formAction, pending] = useActionState(signup, undefined);

  if (state?.message === "confirmation_sent") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center overflow-auto px-6 py-8 text-center">
        <div className="animate-rise w-full max-w-[380px]">
          <h2 className="mb-1.5 text-[26px]">Vérifiez vos e-mails</h2>
          <p className="text-sm text-neutral-500">
            Nous vous avons envoyé un lien de confirmation. Ouvrez-le pour
            activer votre compte.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center overflow-auto px-6 py-8">
      <div className="animate-rise w-full max-w-[420px]">
        <Link
          href="/login"
          className="mb-[18px] flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-400"
        >
          ← Retour
        </Link>

        <h2 className="mb-1.5 text-[26px]">Créer mon compte</h2>
        <p className="mb-[22px] text-sm text-neutral-500">
          Quelques informations, rien de plus.
        </p>

        <form action={formAction} noValidate className="grid gap-3.5">
          <div className="grid grid-cols-2 gap-3.5">
            <AuthField
              id="lastName"
              name="lastName"
              label="Nom"
              autoComplete="family-name"
              required
              errors={state?.errors?.lastName}
            />
            <AuthField
              id="firstName"
              name="firstName"
              label="Prénom"
              autoComplete="given-name"
              required
              errors={state?.errors?.firstName}
            />
          </div>
          <AuthField
            id="companyName"
            name="companyName"
            label="Entreprise"
            autoComplete="organization"
            required
            errors={state?.errors?.companyName}
          />
          <AuthField
            id="jobTitle"
            name="jobTitle"
            label="Fonction"
            autoComplete="organization-title"
            required
            errors={state?.errors?.jobTitle}
          />
          <AuthField
            id="email"
            name="email"
            label="E-mail professionnel"
            type="email"
            autoComplete="email"
            required
            errors={state?.errors?.email}
          />
          <AuthField
            id="password"
            name="password"
            label="Mot de passe"
            type="password"
            autoComplete="new-password"
            required
            errors={state?.errors?.password}
          />
          <AuthField
            id="accessCode"
            name="accessCode"
            label="Code d'accès"
            autoComplete="off"
            required
            errors={state?.errors?.accessCode}
          />

          {state?.message && state.message !== "confirmation_sent" ? (
            <p className="text-sm text-crit" role="alert">
              {state.message}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={pending}
            className="mt-2 h-[52px] w-full cursor-pointer rounded-[10px] border border-accent bg-accent/14 font-heading text-base font-semibold text-accent-200 transition-colors hover:bg-accent/22 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Création…" : "Créer mon compte"}
          </button>
        </form>
      </div>
    </div>
  );
}
