import { describe, expect, it } from "vitest";

import { buildWidgetSummary } from "./widget-summary";
import type { Budget, Category, Expense, User } from "./types";

const members = [
  { id: "u1", couple_id: "c", email: "a@x", name: "Alice", created_at: "" },
  { id: "u2", couple_id: "c", email: "b@x", name: "Bob", created_at: "" },
] as User[];
const categories = [{ id: "food", couple_id: "c", name: "Food", icon: "", is_default: true, created_at: "" }] as Category[];
const expense = (over: Partial<Expense>) =>
  ({ id: Math.random().toString(), couple_id: "c", user_id: "u1", category_id: "food", amount: 10, description: "secret note", expense_date: "2026-12-01", split_type: "equal", custom_ratio: null, created_at: "", ...over }) as Expense;

describe("buildWidgetSummary", () => {
  it("returns only aggregate fields", () => {
    const result = buildWidgetSummary({
      userId: "u1",
      members,
      categories,
      expenses: [expense({ amount: 30 }), expense({ amount: 12.5, split_type: "personal" }), expense({ user_id: "u2", amount: 20 })],
      budgets: [
        { id: "b1", couple_id: "c", category_id: null, month: "2026-12-01", amount: 1000, funded_amount: 800, is_shared: true },
        { id: "b2", couple_id: "c", category_id: "food", month: "2026-12-01", amount: 300, funded_amount: 150, is_shared: true },
      ] as Budget[],
    });
    expect(result).toEqual({
      spend: { overall: 62.5, mine: 42.5, shared: 50, personal: 12.5 },
      budget: { totalTarget: 1300, totalFunded: 950 },
      topCategory: { name: "Food", amount: 62.5 },
    });
    const json = JSON.stringify(result);
    expect(json).not.toMatch(/Alice|Bob|secret|u1/);
  });

  it("keeps overall numeric with no data", () => {
    const result = buildWidgetSummary({ userId: "u1", members, categories, expenses: [], budgets: [] });
    expect(result.spend.overall).toBe(0);
    expect(result.budget).toEqual({ totalTarget: null, totalFunded: null });
    expect(result.topCategory).toBeNull();
  });
});
