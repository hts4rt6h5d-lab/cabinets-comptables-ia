import Link from "next/link";
import { Logo } from "@/components/auth/Logo";
import { AI_DISCLAIMER } from "@/lib/report/copy";

// L'écran Bienvenue : la première chose que voit un visiteur non connecté.
// Cette page renvoyait un redirect("/login") inconditionnel, si bien que
// l'écran n'apparaissait jamais — alors que le proxy réserve bien "/" aux
// visiteurs anonymes (voir lib/auth/routing.ts). Un utilisateur déjà
// connecté n'arrive pas ici : le proxy l'envoie sur /dossiers.
//
// Principe 10 — ce qui est décrit ci-dessous est ce que l'application fait
// réellement aujourd'hui. Les fonctionnalités comptables (factures,
// rapprochement bancaire, détection d'anomalies, documents manquants) ne
// sont pas implémentées : elles ne sont donc pas annoncées ici.
const STEPS = [
  {
    title: "Créez un dossier et importez vos documents",
    detail: "PDF, Word, Excel, CSV ou image. Plusieurs documents peuvent appartenir au même dossier.",
  },
  {
    title: "Lancez l'analyse",
    detail: "L'IA lit l'ensemble du dossier et en extrait les points, les échéances et les montants qu'il contient.",
  },
  {
    title: "Remontez à la source",
    detail: "Chaque élément du rapport cite son document et sa page, et s'ouvre à l'endroit exact.",
  },
];

export default function WelcomePage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center overflow-auto px-6 py-10">
      <div className="animate-rise w-full max-w-[440px]">
        <Logo
          subtitle="Votre assistant IA pour gagner du temps dans votre cabinet comptable"
          className="mb-[34px]"
        />

        <h1 className="mb-2 text-[30px] leading-tight">Bienvenue</h1>
        <p className="mb-7 text-[15px] leading-relaxed text-neutral-600">
          Assistant Comptable IA lit les documents de vos dossiers et vous rend un rapport sourcé : chaque
          information renvoie au document et à la page exacte qui la justifie.
        </p>

        <ol className="mb-7 grid gap-3.5">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex gap-3.5 rounded-[14px] border border-line bg-surface px-4 py-3.5">
              <span
                aria-hidden
                className="flex h-6 w-6 flex-none items-center justify-center rounded-full border border-line-strong font-heading text-xs font-semibold text-neutral-600"
              >
                {index + 1}
              </span>
              <div>
                <div className="text-[14.5px] font-medium">{step.title}</div>
                <p className="mt-0.5 text-[13px] leading-relaxed text-neutral-600">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>

        {/* Principe 1 — l'IA n'est jamais présentée comme infaillible, y
            compris sur l'écran qui donne la première impression. */}
        <p className="mb-7 border-l-2 border-line-strong pl-3.5 text-[13px] leading-relaxed text-neutral-600">
          {AI_DISCLAIMER}
        </p>

        {/* Principe 8 — une seule action évidente : la création de compte.
            La connexion reste accessible, en retrait. */}
        <Link
          href="/signup"
          className="flex h-[52px] w-full items-center justify-center rounded-[10px] border border-accent bg-accent font-heading text-base font-semibold text-white transition-colors hover:bg-accent-700"
        >
          Créer mon compte
        </Link>

        <p className="mt-[18px] text-center text-sm text-neutral-600">
          Vous avez déjà un compte ?{" "}
          <Link href="/login" className="p-1 text-accent-700 hover:text-accent-800">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
}
