import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod";
import { buildProjectCorpus } from "@/lib/ai/corpus";
import {
  CHECKLIST_GENERATOR_PROMPT,
  CLASSIFIER_PROMPT,
  DEADLINE_EXTRACTOR_PROMPT,
  FINANCIAL_EXTRACTOR_PROMPT,
  OBLIGATION_EXTRACTOR_PROMPT,
  RISK_ANALYZER_PROMPT,
  SCORING_EXTRACTOR_PROMPT,
  SUMMARIZER_PROMPT,
  TECHNICAL_REQUIREMENT_EXTRACTOR_PROMPT,
} from "@/lib/ai/prompts";
import { runStructuredTask } from "@/lib/ai/run-task";
import {
  alertsSchema,
  checklistSchema,
  classificationSchema,
  deadlinesSchema,
  financialSchema,
  requirementsSchema,
  scoringSchema,
  summarySchema,
} from "@/lib/ai/schemas";
import type { AnalysisSectionType, Database, Json, PipelineStatus } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

type Supabase = SupabaseClient<Database>;

// Analyses still "in flight" — used both to detect an already-running
// analysis (idempotence: a double-click on "Lancer l'analyse" must not spawn
// a second, costly run) and to compute the final pipeline status.
const ACTIVE_STATUSES: PipelineStatus[] = ["queued", "processing", "extracting", "analyzing", "consolidating"];

interface PipelineContext {
  supabase: Supabase;
  organizationId: string;
  projectId: string;
  analysisId: string;
  corpusText: string;
  documentIdByFileName: Map<string, string>;
}

function resolveSourceDocumentId(ctx: PipelineContext, fileName: string): string | null {
  return ctx.documentIdByFileName.get(fileName) ?? null;
}

interface SectionOutcome {
  sectionType: AnalysisSectionType;
  ok: boolean;
}

async function runSection<S extends z.ZodType>(
  ctx: PipelineContext,
  sectionType: AnalysisSectionType,
  prompt: string,
  schema: S,
  persist: (data: z.infer<S>, ctx: PipelineContext) => Promise<void>,
): Promise<SectionOutcome> {
  const { supabase, organizationId, analysisId } = ctx;

  await supabase.from("analysis_sections").insert({
    organization_id: organizationId,
    analysis_id: analysisId,
    section_type: sectionType,
    status: "processing",
    started_at: new Date().toISOString(),
  });

  const result = await runStructuredTask({
    systemPrompt: prompt,
    userContent: ctx.corpusText,
    schema,
  });

  if (!result.ok) {
    await supabase
      .from("analysis_sections")
      .update({
        status: "failed",
        attempt_count: result.attempts,
        error_message: result.error,
        completed_at: new Date().toISOString(),
      })
      .eq("analysis_id", analysisId)
      .eq("section_type", sectionType);
    return { sectionType, ok: false };
  }

  try {
    await persist(result.data, ctx);
  } catch {
    await supabase
      .from("analysis_sections")
      .update({
        status: "failed",
        attempt_count: result.attempts,
        error_message: "persist_failed",
        completed_at: new Date().toISOString(),
      })
      .eq("analysis_id", analysisId)
      .eq("section_type", sectionType);
    return { sectionType, ok: false };
  }

  await supabase
    .from("analysis_sections")
    .update({
      status: "completed",
      attempt_count: result.attempts,
      raw_output: result.data as unknown as Json,
      completed_at: new Date().toISOString(),
    })
    .eq("analysis_id", analysisId)
    .eq("section_type", sectionType);
  return { sectionType, ok: true };
}

async function persistClassification(data: z.infer<typeof classificationSchema>, ctx: PipelineContext) {
  const { data: project } = await ctx.supabase
    .from("projects")
    .select("client_name")
    .eq("id", ctx.projectId)
    .single();

  await ctx.supabase
    .from("projects")
    .update({
      document_family: data.document_family,
      document_type: data.document_type,
      // Don't override a client name the user already typed in at creation —
      // only fill it in from the AI when the user left it blank.
      ...(project && !project.client_name && data.client_name ? { client_name: data.client_name } : {}),
    })
    .eq("id", ctx.projectId);
}

// Summary has no dedicated report table — its two Q&A lists are read
// straight back from analysis_sections.raw_output for the report UI (Étape
// 8), so persisting is a no-op beyond the raw_output write runSection already does.
async function persistSummary() {}

async function persistAlerts(data: z.infer<typeof alertsSchema>, ctx: PipelineContext) {
  if (data.alerts.length === 0) return;
  const { error } = await ctx.supabase.from("alerts").insert(
    data.alerts.map((alert) => ({
      organization_id: ctx.organizationId,
      project_id: ctx.projectId,
      analysis_id: ctx.analysisId,
      level: alert.level,
      title: alert.title,
      explanation: alert.explanation,
      consequence: alert.consequence || null,
      recommended_action: alert.recommended_action || null,
      confidence: alert.confidence,
      source_document_id: resolveSourceDocumentId(ctx, alert.source_document),
      source_page: alert.source_page,
      source_section: alert.source_section,
    })),
  );
  if (error) throw error;
}

async function persistDeadlines(data: z.infer<typeof deadlinesSchema>, ctx: PipelineContext) {
  const rows = data.deadlines
    .map((deadline) => {
      const parsed = new Date(deadline.event_date);
      if (Number.isNaN(parsed.getTime())) return null;
      return {
        organization_id: ctx.organizationId,
        project_id: ctx.projectId,
        analysis_id: ctx.analysisId,
        title: deadline.title,
        event_at: parsed.toISOString(),
        note: deadline.note || null,
        confidence: deadline.confidence,
        source_document_id: resolveSourceDocumentId(ctx, deadline.source_document),
        source_page: deadline.source_page,
      };
    })
    // The event_at column is NOT NULL — a date the model failed to express
    // in a parseable format is dropped rather than stored as a guess.
    .filter((row): row is NonNullable<typeof row> => row !== null);
  if (rows.length === 0) return;
  const { error } = await ctx.supabase.from("deadlines").insert(rows);
  if (error) throw error;
}

async function persistRequirements(data: z.infer<typeof requirementsSchema>, ctx: PipelineContext) {
  if (data.requirements.length === 0) return;
  const { error } = await ctx.supabase.from("requirements").insert(
    data.requirements.map((req) => ({
      organization_id: ctx.organizationId,
      project_id: ctx.projectId,
      analysis_id: ctx.analysisId,
      category: req.category,
      importance: req.importance,
      description: req.description,
      confidence: req.confidence,
      source_document_id: resolveSourceDocumentId(ctx, req.source_document),
      source_page: req.source_page,
    })),
  );
  if (error) throw error;
}

async function persistFinancial(data: z.infer<typeof financialSchema>, ctx: PipelineContext) {
  if (data.items.length === 0) return;
  const { error } = await ctx.supabase.from("financial_items").insert(
    data.items.map((item) => ({
      organization_id: ctx.organizationId,
      project_id: ctx.projectId,
      analysis_id: ctx.analysisId,
      label: item.label,
      value_text: item.value_text,
      confidence: item.confidence,
      source_document_id: resolveSourceDocumentId(ctx, item.source_document),
      source_page: item.source_page,
    })),
  );
  if (error) throw error;
}

async function persistScoring(data: z.infer<typeof scoringSchema>, ctx: PipelineContext) {
  if (!data.applicable || data.criteria.length === 0) return;
  const { error } = await ctx.supabase.from("scoring_criteria").insert(
    data.criteria.map((criterion) => ({
      organization_id: ctx.organizationId,
      project_id: ctx.projectId,
      analysis_id: ctx.analysisId,
      label: criterion.label,
      weight_percent: criterion.weight_percent,
      note: criterion.note || null,
      source_document_id: resolveSourceDocumentId(ctx, criterion.source_document),
      source_page: criterion.source_page,
    })),
  );
  if (error) throw error;
}

async function persistChecklist(data: z.infer<typeof checklistSchema>, ctx: PipelineContext) {
  if (data.items.length === 0) return;
  const { error } = await ctx.supabase.from("checklist_items").insert(
    data.items.map((item) => ({
      organization_id: ctx.organizationId,
      project_id: ctx.projectId,
      analysis_id: ctx.analysisId,
      label: item.label,
      source_document_id: resolveSourceDocumentId(ctx, item.source_document),
      source_page: item.source_page,
    })),
  );
  if (error) throw error;
}

// Orchestrates the full IA pipeline for one dossier: build the corpus, run
// the 9 automatic tasks concurrently (each independent — none depends on
// another's output), persist each into its semantic table, and compute an
// overall status where one failed section degrades the analysis to
// 'partial_failure' instead of failing the whole dossier.
export async function runAnalysis(projectId: string): Promise<void> {
  const supabase = await createClient();

  const { data: project } = await supabase
    .from("projects")
    .select("id, organization_id")
    .eq("id", projectId)
    .single();
  if (!project) return;

  // Idempotence: a double-click (or a retried background invocation) must
  // not launch a second, costly analysis while one is already running.
  const { data: existingActive } = await supabase
    .from("analyses")
    .select("id")
    .eq("project_id", projectId)
    .in("status", ACTIVE_STATUSES)
    .limit(1)
    .maybeSingle();
  if (existingActive) return;

  const { data: analysis } = await supabase
    .from("analyses")
    .insert({
      organization_id: project.organization_id,
      project_id: projectId,
      status: "analyzing",
      started_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (!analysis) return;

  await supabase.from("projects").update({ status: "analyzing" }).eq("id", projectId);

  const corpus = await buildProjectCorpus(supabase, projectId);
  if (!corpus.text) {
    await supabase
      .from("analyses")
      .update({
        status: "failed",
        error_message: "no_extracted_text",
        completed_at: new Date().toISOString(),
      })
      .eq("id", analysis.id);
    await supabase.from("projects").update({ status: "failed" }).eq("id", projectId);
    return;
  }

  const ctx: PipelineContext = {
    supabase,
    organizationId: project.organization_id,
    projectId,
    analysisId: analysis.id,
    corpusText: corpus.text,
    documentIdByFileName: new Map(corpus.documents.map((doc) => [doc.fileName, doc.id])),
  };

  const outcomes = await Promise.all([
    runSection(ctx, "classification", CLASSIFIER_PROMPT, classificationSchema, persistClassification),
    runSection(ctx, "summary", SUMMARIZER_PROMPT, summarySchema, persistSummary),
    runSection(ctx, "obligations", OBLIGATION_EXTRACTOR_PROMPT, alertsSchema, persistAlerts),
    runSection(ctx, "risks", RISK_ANALYZER_PROMPT, alertsSchema, persistAlerts),
    runSection(ctx, "deadlines", DEADLINE_EXTRACTOR_PROMPT, deadlinesSchema, persistDeadlines),
    runSection(
      ctx,
      "technical_requirements",
      TECHNICAL_REQUIREMENT_EXTRACTOR_PROMPT,
      requirementsSchema,
      persistRequirements,
    ),
    runSection(ctx, "financial", FINANCIAL_EXTRACTOR_PROMPT, financialSchema, persistFinancial),
    runSection(ctx, "scoring", SCORING_EXTRACTOR_PROMPT, scoringSchema, persistScoring),
    runSection(ctx, "checklist", CHECKLIST_GENERATOR_PROMPT, checklistSchema, persistChecklist),
  ]);

  const failedSections = outcomes.filter((outcome) => !outcome.ok).map((outcome) => outcome.sectionType);
  const finalStatus: PipelineStatus =
    failedSections.length === 0 ? "completed" : failedSections.length === outcomes.length ? "failed" : "partial_failure";

  await supabase
    .from("analyses")
    .update({
      status: finalStatus,
      pages_total: corpus.pageCount,
      pages_processed: corpus.pageCount,
      error_message: failedSections.length > 0 ? `sections_failed: ${failedSections.join(", ")}` : null,
      completed_at: new Date().toISOString(),
    })
    .eq("id", analysis.id);

  await supabase.from("projects").update({ status: finalStatus }).eq("id", projectId);
}
