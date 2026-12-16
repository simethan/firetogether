import { describe, expect, it } from "vitest";

import { generateWidgetKey, isWellFormedWidgetKey } from "./widget-key";

describe("widget key", () => {
  it("generates unique 64-char hex keys", () => {
    const a = generateWidgetKey();
    const b = generateWidgetKey();
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).not.toBe(b);
    expect(isWellFormedWidgetKey(a)).toBe(true);
  });

  it("rejects anything else, including user ids", () => {
    for (const bad of ["", "abc", "d6d1de2d-c986-4bf9-a270-a1139556d3ef", "G".repeat(64), "a".repeat(65), "A".repeat(64)]) {
      expect(isWellFormedWidgetKey(bad)).toBe(false);
    }
  });
});
