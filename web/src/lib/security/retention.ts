// Pure eligibility check for the organization's configurable document
// retention policy (organizations.document_retention_months). Scheduling
// the actual deletion (a periodic job that calls deleteProject/
// deleteDocument for eligible rows) is a Vercel Cron concern deferred to
// Étape 11 — this is the building block it will call.
export function isPastRetention(createdAt: Date, retentionMonths: number, now: Date = new Date()): boolean {
  if (retentionMonths <= 0) return false;
  const expiry = new Date(createdAt);
  expiry.setMonth(expiry.getMonth() + retentionMonths);
  return expiry.getTime() <= now.getTime();
}
