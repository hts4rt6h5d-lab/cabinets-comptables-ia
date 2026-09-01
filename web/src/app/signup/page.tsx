"use client";

import Link from "next/link";
import { useActionState, useState, type ChangeEvent } from "react";
import { signup } from "@/app/actions/auth";
import { AuthField } from "@/components/auth/AuthField";

// React réinitialise le formulaire dès que l'action serveur se termine.
// Aucun champ n'étant contrôlé, une seule faute de frappe dans le code
// d'accès vidait les six autres et obligeait à tout ressaisir.
//
// Ces six-là sont donc pilotés par l'état local ci-dessous, que la
// réinitialisation ne touche pas. Le code d'accès, lui, reste volontairement
// non contrôlé : la réinitialisation le vide, ce qui est précisément le
// comportement voulu pour le seul champ à ressaisir.
//
// L'état reste strictement côté client : le mot de passe ne fait jamais
// l'aller-retour par la réponse du serveur, où il se retrouverait dans la
// charge utile de la page.
const EMPTY_FORM = {
  lastName: "",
  firstName: "",
  companyName: "",
  jobTitle: "",
  email: "",
  password: "",
};

type FormValues = typeof EMPTY_FORM;

export default function SignupPage() {
  const [state, formAction, pending] = useActionState(signup, undefined);
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);

  const update =
    (field: keyof FormValues) => (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [field]: value }));
    };

  if (state?.message === "confirmation_sent") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center overflow-auto px-6 py-8 text-center">
        <div className="animate-rise w-full max-w-[380px]">
          <h2 className="mb-1.5 text-[26px]">Vérifiez vos e-mails</h2>
          <p className="text-sm text-neutral-600">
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
          className="mb-[18px] flex items-center gap-1.5 text-sm text-neutral-600 hover:text-neutral-800"
        >
          ← Retour
        </Link>

        <h2 className="mb-1.5 text-[26px]">Créer mon compte</h2>
        <p className="mb-[22px] text-sm text-neutral-600">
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
              value={values.lastName}
              onChange={update("lastName")}
              errors={state?.errors?.lastName}
            />
            <AuthField
              id="firstName"
              name="firstName"
              label="Prénom"
              autoComplete="given-name"
              required
              value={values.firstName}
              onChange={update("firstName")}
              errors={state?.errors?.firstName}
            />
          </div>
          <AuthField
            id="companyName"
            name="companyName"
            label="Entreprise"
            autoComplete="organization"
            required
            value={values.companyName}
            onChange={update("companyName")}
            errors={state?.errors?.companyName}
          />
          <AuthField
            id="jobTitle"
            name="jobTitle"
            label="Fonction"
            autoComplete="organization-title"
            required
            value={values.jobTitle}
            onChange={update("jobTitle")}
            errors={state?.errors?.jobTitle}
          />
          <AuthField
            id="email"
            name="email"
            label="E-mail professionnel"
            type="email"
            autoComplete="email"
            required
            value={values.email}
            onChange={update("email")}
            errors={state?.errors?.email}
          />
          <AuthField
            id="password"
            name="password"
            label="Mot de passe"
            type="password"
            autoComplete="new-password"
            required
            value={values.password}
            onChange={update("password")}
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
            className="mt-2 h-[52px] w-full cursor-pointer rounded-[10px] border border-accent bg-accent font-heading text-base font-semibold text-white transition-colors hover:bg-accent-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Création…" : "Créer mon compte"}
          </button>
        </form>
      </div>
    </div>
  );
}
