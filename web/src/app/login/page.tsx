"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import { AuthField } from "@/components/auth/AuthField";
import { Logo } from "@/components/auth/Logo";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, undefined);

  return (
    <div className="flex flex-1 flex-col items-center justify-center overflow-auto px-6 py-8">
      <div className="animate-rise w-full max-w-[380px]">
        <Logo
          subtitle="Votre assistant IA pour gagner du temps dans votre cabinet comptable"
          className="mb-[34px]"
        />

        <h2 className="mb-1.5 text-[26px]">Connexion</h2>
        <p className="mb-6 text-sm text-neutral-500">
          Accédez à vos analyses de dossiers.
        </p>

        <form action={formAction} noValidate className="grid gap-4">
          <AuthField
            id="email"
            name="email"
            label="Adresse e-mail"
            type="email"
            autoComplete="email"
            required
            defaultValue={state?.email ?? ""}
            errors={state?.errors?.email}
          />
          <AuthField
            id="password"
            name="password"
            label="Mot de passe"
            type="password"
            autoComplete="current-password"
            required
            errors={state?.errors?.password}
          />

          {state?.message ? (
            <p className="text-sm text-crit" role="alert">
              {state.message}
            </p>
          ) : null}

          <div className="text-right">
            <Link
              href="/forgot-password"
              className="text-xs text-accent-300 hover:text-accent-200"
            >
              Mot de passe oublié ?
            </Link>
          </div>

          <button
            type="submit"
            disabled={pending}
            className="h-[52px] w-full cursor-pointer rounded-[10px] border border-accent bg-accent/14 font-heading text-base font-semibold text-accent-200 transition-colors hover:bg-accent/22 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Connexion…" : "Se connecter"}
          </button>
        </form>

        <div className="mt-[18px] text-center">
          <Link
            href="/signup"
            className="inline-block p-2.5 text-sm text-accent-300 hover:text-accent-200"
          >
            Créer mon compte
          </Link>
        </div>
      </div>
    </div>
  );
}
