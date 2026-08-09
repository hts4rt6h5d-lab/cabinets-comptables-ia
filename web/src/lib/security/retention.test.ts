import { describe, expect, it } from "vitest";
import { isPastRetention } from "./retention";

describe("isPastRetention", () => {
  it("is not past retention the day before expiry", () => {
    const createdAt = new Date("2026-01-01T00:00:00Z");
    const now = new Date("2026-06-30T00:00:00Z");
    expect(isPastRetention(createdAt, 6, now)).toBe(false);
  });

  it("is past retention once the retention period has fully elapsed", () => {
    const createdAt = new Date("2026-01-01T00:00:00Z");
    const now = new Date("2026-07-02T00:00:00Z");
    expect(isPastRetention(createdAt, 6, now)).toBe(true);
  });

  it("never expires when retentionMonths is 0 (no policy configured)", () => {
    const createdAt = new Date("2020-01-01T00:00:00Z");
    const now = new Date("2026-01-01T00:00:00Z");
    expect(isPastRetention(createdAt, 0, now)).toBe(false);
  });
});
