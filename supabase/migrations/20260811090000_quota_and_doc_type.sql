-- Monthly usage quota — one full dossier analysis counts as one use. Stored
-- per organization (not per user) so teammates share one plan, and as a
-- plain integer column (not a separate "plans" table) since there is
-- currently exactly one tier; upgrading a customer later is one UPDATE, and
-- a real plans table can be introduced without breaking this column if
-- multiple paid tiers are ever needed.
alter table public.organizations
  add column monthly_analysis_quota integer not null default 100 check (monthly_analysis_quota > 0);

-- doc_type already existed on documents (unused) — comment documents its
-- purpose now that the upload form lets the user pick a category from the
-- brief's list, or leave it null for "je ne sais pas" (automatic
-- classification takes over during analysis).
comment on column public.documents.doc_type is
  'User-selected document category at upload time (one of the fixed list in the upload form), or null when the user chose "Je ne sais pas" — automatic classification fills document_family/document_type on the project regardless.';
