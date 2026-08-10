import { describe, expect, it } from "vitest";
import { isValidAccessCode } from "./access-code";

describe("isValidAccessCode", () => {
  it("accepts the submitted code when it matches exactly", () => {
    expect(isValidAccessCode("bativert2026", "bativert2026")).toBe(true);
  });

  it("rejects a wrong code", () => {
    expect(isValidAccessCode("wrong", "bativert2026")).toBe(false);
  });

  it("fails closed when ACCESS_CODE isn't configured at all — never lets sign-ups through by accident", () => {
    expect(isValidAccessCode("anything", undefined)).toBe(false);
    expect(isValidAccessCode("anything", "")).toBe(false);
  });

  it("is case-sensitive", () => {
    expect(isValidAccessCode("BatiVert2026", "bativert2026")).toBe(false);
  });
});
