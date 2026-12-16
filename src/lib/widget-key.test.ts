import { describe, expect, it } from "vitest";

import { generateWidgetKey, isWellFormedWidgetKey, resolveWidgetSlot } from "./widget-key";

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

describe("widget slots", () => {
  const env = { WIDGET_USER_ID_1: "user-1", WIDGET_USER_ID_2: "  " };

  it("maps 1-2 digit numbers to WIDGET_USER_ID_<n>", () => {
    expect(resolveWidgetSlot("1", env)).toEqual({ userId: "user-1" });
    expect(resolveWidgetSlot("01", env)).toEqual({ userId: "user-1" });
  });

  it("returns no user for unset or blank slots", () => {
    expect(resolveWidgetSlot("2", env)).toEqual({ userId: null });
    expect(resolveWidgetSlot("42", env)).toEqual({ userId: null });
  });

  it("is not a slot for anything else", () => {
    for (const p of ["999", "", "1a", "-1", "a".repeat(64), "d6d1de2d-c986-4bf9-a270-a1139556d3ef"]) {
      expect(resolveWidgetSlot(p, env)).toBeNull();
    }
  });
});
