import { SCREEN_TO_DESIGN } from "@/lib/report/copy";

// Principe 10 — un écran ou une section pas encore conçue le dit
// explicitement. Elle n'affiche jamais de faux contenu, de chiffres de
// démonstration ni de squelette qui laisserait croire qu'une analyse a eu
// lieu.
export function ScreenToDesign({ note }: { note?: string }) {
  return (
    <div className="rounded-[14px] border border-dashed border-line-strong bg-surface-2 px-5 py-10 text-center">
      <p className="font-heading text-sm font-medium text-neutral-700">{SCREEN_TO_DESIGN}</p>
      {note ? <p className="mx-auto mt-1.5 max-w-[46ch] text-[13px] leading-relaxed text-neutral-600">{note}</p> : null}
    </div>
  );
}
