// Gates sign-up behind a shared access code while the app is in
// preproduction/private beta. Fails closed: if ACCESS_CODE isn't configured
// at all, no code can ever be accepted — a misconfigured environment must
// never silently let sign-ups through.
export function isValidAccessCode(submitted: string, expected: string | undefined): boolean {
  if (!expected) return false;
  return submitted === expected;
}
