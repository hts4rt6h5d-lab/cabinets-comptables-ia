"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { addChecklistItem, deleteChecklistItem, toggleChecklistItem, updateChecklistItem } from "@/app/actions/checklist";
import {
  alertLevelLabel,
  alertLevelTone,
  confidenceTone,
  importanceLabel,
  importanceTone,
  toneClasses,
  type Tone,
} from "@/lib/report/tone";

interface StatItem {
  value: string;
  label: string;
  tone: Tone;
}

interface QaPair {
  question: string;
  answer: string;
}

interface AlertItem {
  id: string;
  level: "critical" | "important" | "information";
  title: string;
  explanation: string;
  consequence: string | null;
  recommendedAction: string | null;
  confidence: "confirmed" | "to_verify" | "not_found";
  sourceLabel: string;
  documentId: string | null;
  page: number | null;
}

interface DeadlineItem {
  id: string;
  date: string;
  title: string;
  note: string | null;
  confidence: "confirmed" | "to_verify" | "not_found";
  sourceLabel: string;
}

interface RequirementItem {
  id: string;
  category: string;
  importance: "essential" | "important" | "standard";
  description: string;
  confidence: "confirmed" | "to_verify" | "not_found";
  sourceLabel: string;
  documentId: string | null;
  page: number | null;
}

interface ChecklistItem {
  id: string;
  label: string;
  isChecked: boolean;
  sourceLabel: string | null;
  documentId: string | null;
  page: number | null;
}

interface FinanceItem {
  id: string;
  label: string;
  valueText: string | null;
  confidence: "confirmed" | "to_verify" | "not_found";
  sourceLabel: string;
}

interface ScoringCriterion {
  id: string;
  label: string;
  weightPercent: number;
  note: string | null;
}

export interface ReportData {
  projectId: string;
  dossier: { name: string; client: string; type: string; documentsCount: number; pagesAnalyzed: number };
  stats: StatItem[];
  summaryQuick: QaPair[];
  summaryDetail: QaPair[];
  alerts: AlertItem[];
  deadlines: DeadlineItem[];
  requirements: RequirementItem[];
  checklist: ChecklistItem[];
  finance: FinanceItem[];
  scoring: { applicable: boolean; criteria: ScoringCriterion[] };
}

const TABS = [
  { id: "synthese", label: "Synthèse" },
  { id: "alertes", label: "Alertes" },
  { id: "dates", label: "Dates" },
  { id: "checklist", label: "Checklist" },
  { id: "exigences", label: "Exigences" },
  { id: "finance", label: "Finance" },
  { id: "notation", label: "Notation" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function SourceButton({
  projectId,
  documentId,
  page,
  label,
  backHref,
}: {
  projectId: string;
  documentId: string | null;
  page: number | null;
  label: string;
  backHref: string;
}) {
  if (!documentId || page === null) {
    return <span className="text-xs text-neutral-600">{label}</span>;
  }
  return (
    <Link
      href={`/dossiers/${projectId}/lecteur/${documentId}?page=${page}&back=${encodeURIComponent(backHref)}`}
      className="ml-auto inline-flex h-10 items-center gap-1.5 rounded-md border border-accent px-3.5 font-heading text-[13px] font-medium text-accent-300 hover:bg-accent/10"
    >
      Voir dans le document
    </Link>
  );
}

// The four-color reading the brief asks for: red/orange come from an
// alert's own level (critical/important); this badge supplies the other
// two — green when a fact is confirmed straight from the source text ("OK,
// rien à faire ici"), white/gray when it needs a human look, and the
// explicit "not found" sentence rather than ever guessing.
function VerifyBadge({ confidence }: { confidence: "confirmed" | "to_verify" | "not_found" }) {
  if (confidence === "not_found") {
    return <p className="text-sm text-neutral-500">Information non trouvée dans les documents analysés.</p>;
  }
  const tone = confidenceTone(confidence);
  const c = toneClasses(tone);
  const label = confidence === "confirmed" ? "Conforme" : "À vérifier humainement";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs ${c.border} ${c.text} ${c.bg}`}>
      {label}
    </span>
  );
}

function SynthesisTab({ data }: { data: ReportData }) {
  const [level, setLevel] = useState<"rapide" | "detaille">("rapide");
  const pairs = level === "rapide" ? data.summaryQuick : data.summaryDetail;

  return (
    <div className="grid gap-4">
      <div className="rounded-[14px] border border-line bg-surface p-[18px]">
        <div className="text-[11.5px] tracking-[0.08em] text-neutral-600 uppercase">{data.dossier.client}</div>
        <h2 className="my-1 text-[21px]">{data.dossier.name}</h2>
        <div className="text-[13px] text-neutral-500">
          {data.dossier.type} · {data.dossier.documentsCount} document{data.dossier.documentsCount > 1 ? "s" : ""} ·{" "}
          {data.dossier.pagesAnalyzed} pages analysées
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {data.stats.map((s) => {
          const c = toneClasses(s.tone);
          return (
            <div key={s.label} className={`rounded-[13px] border p-4 ${c.border} ${c.bg}`}>
              <div className={`text-[28px] font-semibold tracking-tight ${c.text}`}>{s.value}</div>
              <div className="mt-0.5 text-[12.5px] leading-tight text-neutral-500">{s.label}</div>
            </div>
          );
        })}
      </div>

      <div className="rounded-[14px] border border-accent-800 bg-gradient-to-br from-accent-900 to-[#1a1c2a] p-[18px]">
        <h3 className="mb-3 text-[17px]">Résumé</h3>
        <div className="mb-3.5 flex gap-1.5">
          <button
            type="button"
            onClick={() => setLevel("rapide")}
            className={`h-9 rounded-full px-3.5 font-heading text-[13px] font-medium ${level === "rapide" ? "border border-accent bg-accent/14 text-accent-200" : "border border-line-strong text-neutral-500"}`}
          >
            Résumé rapide
          </button>
          <button
            type="button"
            onClick={() => setLevel("detaille")}
            className={`h-9 rounded-full px-3.5 font-heading text-[13px] font-medium ${level === "detaille" ? "border border-accent bg-accent/14 text-accent-200" : "border border-line-strong text-neutral-500"}`}
          >
            Analyse détaillée
          </button>
        </div>
        <div className="grid gap-3.5">
          {pairs.length === 0 ? (
            <p className="text-sm text-neutral-500">Résumé non disponible.</p>
          ) : (
            pairs.map((p) => (
              <div key={p.question}>
                <div className="mb-0.5 text-xs tracking-[0.06em] text-accent-400 uppercase">{p.question}</div>
                <div className="text-[14.5px] leading-relaxed text-neutral-200">{p.answer}</div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="rounded-[14px] border border-line bg-surface px-[18px] py-4 text-[13px] leading-relaxed text-neutral-500">
        Assistant Comptable IA cite systématiquement sa source. Chaque information du rapport renvoie au document et à la page exacte
        qui la justifie.
      </div>
    </div>
  );
}

function AlertsTab({ data }: { data: ReportData }) {
  const backHref = `/dossiers/${data.projectId}/rapport`;
  if (data.alerts.length === 0) {
    return <p className="text-center text-sm text-neutral-500">Aucune alerte détectée.</p>;
  }
  return (
    <div className="grid gap-3">
      {data.alerts.map((a) => {
        const tone = alertLevelTone(a.level);
        const c = toneClasses(tone);
        return (
          <div key={a.id} className={`rounded-[14px] border p-[17px] ${c.border} ${a.level === "critical" ? "bg-crit/[.06]" : "bg-surface"}`}>
            <div className="mb-2 flex items-center gap-2">
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${c.border} ${c.text} ${c.bg}`}>
                {alertLevelLabel(a.level)}
              </span>
              {/* An alert already communicates severity via its level badge above —
                  a "Conforme" (confirmed) badge here would read as contradictory,
                  so only the uncertainty state is worth surfacing on an alert. */}
              {a.confidence === "to_verify" ? <VerifyBadge confidence={a.confidence} /> : null}
            </div>
            <h3 className="mb-2 text-[17px] leading-tight">{a.title}</h3>
            <p className="mb-3 text-sm leading-relaxed text-neutral-300">{a.explanation}</p>
            {a.consequence ? (
              <div className="mb-1.5 text-[13.5px] leading-snug text-neutral-500">
                <span className="text-neutral-600">Conséquence — </span>
                {a.consequence}
              </div>
            ) : null}
            {a.recommendedAction ? (
              <div className="mb-3 text-[13.5px] leading-snug text-neutral-300">
                <span className="text-neutral-600">À faire — </span>
                {a.recommendedAction}
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-2.5 border-t border-line pt-3">
              <span className="text-xs text-neutral-600">{a.sourceLabel}</span>
              <SourceButton projectId={data.projectId} documentId={a.documentId} page={a.page} label={a.sourceLabel} backHref={backHref} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DatesTab({ data }: { data: ReportData }) {
  if (data.deadlines.length === 0) {
    return <p className="text-center text-sm text-neutral-500">Aucune échéance détectée.</p>;
  }
  return (
    <div className="ml-2.5 grid gap-5 border-l border-line-strong pl-5.5">
      {data.deadlines.map((d) => (
        <div key={d.id} className="relative">
          <span className="absolute top-1.5 -left-[26px] h-2.5 w-2.5 rounded-full bg-accent-400" />
          <div className="text-xs tracking-wide text-accent-400 uppercase">{d.date}</div>
          <div className="mt-0.5 text-[15.5px] font-medium">{d.title}</div>
          {d.note ? <div className="mt-0.5 text-sm leading-relaxed text-neutral-500">{d.note}</div> : null}
          {/* Nearly every extracted deadline is 'confirmed' by design (the
              extractor only reports dates it actually found) — a badge on
              every row would be noise, so only the exception is worth a tag. */}
          {d.confidence !== "confirmed" ? <VerifyBadge confidence={d.confidence} /> : null}
          <div className="mt-2 text-xs text-neutral-600">{d.sourceLabel}</div>
        </div>
      ))}
    </div>
  );
}

function ChecklistTab({ data }: { data: ReportData }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimisticItems, setOptimisticItems] = useOptimistic(
    data.checklist,
    (
      state,
      action:
        | { type: "toggle"; id: string; isChecked: boolean }
        | { type: "remove"; id: string }
        | { type: "rename"; id: string; label: string },
    ) => {
      if (action.type === "toggle") {
        return state.map((item) => (item.id === action.id ? { ...item, isChecked: action.isChecked } : item));
      }
      if (action.type === "rename") {
        return state.map((item) => (item.id === action.id ? { ...item, label: action.label } : item));
      }
      return state.filter((item) => item.id !== action.id);
    },
  );
  const [newLabel, setNewLabel] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const backHref = `/dossiers/${data.projectId}/rapport`;

  const doneCount = optimisticItems.filter((i) => i.isChecked).length;
  const total = optimisticItems.length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  function handleToggle(item: ChecklistItem) {
    startTransition(async () => {
      setOptimisticItems({ type: "toggle", id: item.id, isChecked: !item.isChecked });
      await toggleChecklistItem(data.projectId, item.id, !item.isChecked);
      router.refresh();
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      setOptimisticItems({ type: "remove", id });
      await deleteChecklistItem(data.projectId, id);
      router.refresh();
    });
  }

  function handleAdd() {
    const label = newLabel.trim();
    if (!label) return;
    setNewLabel("");
    startTransition(async () => {
      await addChecklistItem(data.projectId, label);
      router.refresh();
    });
  }

  function startEditing(item: ChecklistItem) {
    setEditingId(item.id);
    setEditValue(item.label);
  }

  function commitEdit(id: string) {
    const label = editValue.trim();
    setEditingId(null);
    if (!label) return;
    startTransition(async () => {
      setOptimisticItems({ type: "rename", id, label });
      await updateChecklistItem(data.projectId, id, label);
      router.refresh();
    });
  }

  return (
    <div>
      {total > 0 ? (
        <div className="mb-4 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-gradient-to-r from-ok-line to-ok" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-[13px] whitespace-nowrap text-neutral-500">
            {doneCount} / {total} faits
          </span>
        </div>
      ) : null}

      <div className="grid gap-2">
        {optimisticItems.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-3 rounded-[10px] border border-line bg-surface px-3.5 py-3"
          >
            <button
              type="button"
              onClick={() => handleToggle(item)}
              disabled={isPending}
              aria-label={item.isChecked ? "Décocher" : "Cocher"}
              className={`flex h-6 w-6 flex-none items-center justify-center rounded-md border text-xs ${item.isChecked ? "border-ok-line bg-ok/15 text-ok" : "border-line-strong text-transparent"}`}
            >
              ✓
            </button>
            <div className="min-w-0 flex-1 text-left">
              {editingId === item.id ? (
                <input
                  type="text"
                  autoFocus
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={() => commitEdit(item.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitEdit(item.id);
                    if (e.key === "Escape") setEditingId(null);
                  }}
                  className="h-8 w-full rounded-md border border-accent bg-transparent px-2 text-sm outline-none"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => startEditing(item)}
                  className="text-left"
                  aria-label="Modifier l'action"
                >
                  <span className={`text-sm ${item.isChecked ? "text-neutral-600 line-through" : "text-text"}`}>
                    {item.label}
                  </span>
                </button>
              )}
              {item.sourceLabel ? <span className="mt-0.5 block text-xs text-neutral-600">{item.sourceLabel}</span> : null}
            </div>
            {item.documentId && item.page !== null ? (
              <Link
                href={`/dossiers/${data.projectId}/lecteur/${item.documentId}?page=${item.page}&back=${encodeURIComponent(backHref)}`}
                className="flex-none text-xs text-accent-300 hover:underline"
              >
                Source
              </Link>
            ) : null}
            <button
              type="button"
              onClick={() => handleDelete(item.id)}
              disabled={isPending}
              aria-label="Supprimer"
              className="flex-none text-neutral-600 hover:text-crit"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className="mt-3 flex gap-2">
        <input
          type="text"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleAdd();
          }}
          placeholder="Ajouter une action…"
          className="h-10 flex-1 rounded-md border border-line-strong bg-transparent px-3 text-sm outline-none focus:border-accent"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={isPending || !newLabel.trim()}
          className="h-10 rounded-md border border-accent bg-accent/14 px-3.5 text-sm font-medium text-accent-200 disabled:opacity-50"
        >
          Ajouter
        </button>
      </div>
    </div>
  );
}

function RequirementsTab({ data }: { data: ReportData }) {
  const backHref = `/dossiers/${data.projectId}/rapport`;
  if (data.requirements.length === 0) {
    return <p className="text-center text-sm text-neutral-500">Aucune exigence technique détectée.</p>;
  }
  return (
    <div className="grid gap-2.5">
      {data.requirements.map((r) => {
        const c = toneClasses(importanceTone(r.importance));
        return (
          <div key={r.id} className="rounded-xl border border-line bg-surface px-4 py-3.5">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-accent-800 bg-accent-900 px-2.5 py-0.5 text-[11px] text-accent-400">
                {r.category}
              </span>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] ${c.border} ${c.text} ${c.bg}`}>
                {importanceLabel(r.importance)}
              </span>
            </div>
            <div className="text-[14.5px] leading-snug text-neutral-200">{r.description}</div>
            <VerifyBadge confidence={r.confidence} />
            <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
              <span className="text-xs text-neutral-600">{r.sourceLabel}</span>
              <SourceButton projectId={data.projectId} documentId={r.documentId} page={r.page} label={r.sourceLabel} backHref={backHref} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function FinanceTab({ data }: { data: ReportData }) {
  if (data.finance.length === 0) {
    return <p className="text-center text-sm text-neutral-500">Aucune donnée financière détectée.</p>;
  }
  return (
    <div className="grid gap-2">
      {data.finance.map((f) => (
        <div key={f.id} className="flex flex-wrap items-start gap-3.5 rounded-xl border border-line bg-surface px-4 py-3.5">
          <div className="w-[150px] flex-none text-[13px] text-neutral-500">{f.label}</div>
          <div className="min-w-[180px] flex-1">
            {f.valueText ? (
              <div className="text-sm text-neutral-200">{f.valueText}</div>
            ) : (
              <VerifyBadge confidence="not_found" />
            )}
            <div className="mt-0.5 text-xs text-neutral-600">{f.sourceLabel}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ScoringTab({ data }: { data: ReportData }) {
  if (!data.scoring.applicable) {
    return (
      <p className="text-center text-sm text-neutral-500">
        Ce dossier ne contient pas de grille de notation pour appel d&apos;offres.
      </p>
    );
  }
  return (
    <div className="grid gap-2.5">
      {data.scoring.criteria.map((c) => (
        <div key={c.id} className="rounded-xl border border-line bg-surface px-4 py-3.5">
          <div className="text-[15px] font-medium">
            {c.weightPercent}% — {c.label}
          </div>
          {c.note ? <div className="mt-0.5 text-[13px] leading-relaxed text-neutral-500">{c.note}</div> : null}
        </div>
      ))}
    </div>
  );
}

function isTabId(value: string | undefined): value is TabId {
  return TABS.some((t) => t.id === value);
}

export function ReportTabs({ data, initialTab }: { data: ReportData; initialTab?: string }) {
  const [tab, setTab] = useState<TabId>(isTabId(initialTab) ? initialTab : "synthese");
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div>
      <div
        ref={scrollRef}
        className="sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-line bg-header px-3 py-2.5"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex-none rounded-full px-3.5 py-2 font-heading text-[13px] font-medium whitespace-nowrap ${
              tab === t.id ? "border border-accent bg-accent/14 text-accent-200" : "border border-line-strong text-neutral-500"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mx-auto max-w-[1080px] px-4 py-5">
        {tab === "synthese" ? <SynthesisTab data={data} /> : null}
        {tab === "alertes" ? <AlertsTab data={data} /> : null}
        {tab === "dates" ? <DatesTab data={data} /> : null}
        {tab === "checklist" ? <ChecklistTab data={data} /> : null}
        {tab === "exigences" ? <RequirementsTab data={data} /> : null}
        {tab === "finance" ? <FinanceTab data={data} /> : null}
        {tab === "notation" ? <ScoringTab data={data} /> : null}
      </div>
    </div>
  );
}
