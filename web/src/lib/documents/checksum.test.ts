import { describe, expect, it } from "vitest";
import { computeChecksum } from "./checksum";

describe("computeChecksum", () => {
  it("is deterministic — the same bytes always produce the same checksum", async () => {
    const bytes = new TextEncoder().encode("%PDF-1.7 same file content");
    const a = await computeChecksum(bytes);
    const b = await computeChecksum(bytes);
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it("differs for different content — so two distinct files never collide", async () => {
    const a = await computeChecksum(new TextEncoder().encode("file A"));
    const b = await computeChecksum(new TextEncoder().encode("file B"));
    expect(a).not.toBe(b);
  });
});
