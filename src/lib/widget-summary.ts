import type { SupabaseClient } from "@supabase/supabase-js";

import { calculateDashboardSummary, getCurrentMonthValue, getMonthStartDate } from "@/lib/finance";
import type { Budget, Category, Expense, User } from "@/lib/types";

export type WidgetSummary = {
  spend: {
    overall: number;
    mine: number | null;
    shared: number | null;
    personal: number | null;
  };
  budget: {
    totalTarget: number | null;
    totalFunded: number | null;
  };
  topCategory: {
    name: string;
    amount: number;
  } | null;
};

function money(value: number) {
  return Math.round(value * 100) / 100;
}

/**
 * Builds the Home Screen widget payload for one user from the current month's
 * rows. Spend figures use the same maths as /api/shortcuts/summary; budget
 * totals match the Budgets page ("Target" = amount, "Funded" = funded_amount).
 * Only aggregate numbers and a category name leave this function — no
 * transactions, notes or people's names.
 */
export function buildWidgetSummary({
  userId,
  members,
  categories,
  expenses,
  budgets,
}: {
  userId: string;
  members: User[];
  categories: Category[];
  expenses: Expense[];
  budgets: Budget[];
}): WidgetSummary {
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const userById = new Map(members.map((member) => [member.id, member]));

  const summary = calculateDashboardSummary({
    expenses: expenses.map((expense) => ({
      ...expense,
      categories: categoryById.get(expense.category_id ?? "") ?? undefined,
      users: userById.get(expense.user_id ?? "") ?? undefined,
    })),
    users: members,
    budgets,
    categories,
  });

  const mine = expenses
    .filter((expense) => expense.user_id === userId)
    .reduce((total, expense) => total + Number(expense.amount), 0);

  const totalTarget = budgets.reduce((sum, b) => sum + (Number(b.amount) || 0), 0);
  const totalFunded = budgets.reduce((sum, b) => sum + (Number(b.funded_amount) || 0), 0);
  const top = summary.categorySummaries[0] ?? null;

  return {
    spend: {
      overall: money(Number(summary.totalSpent) || 0),
      mine: money(mine),
      shared: money(summary.sharedSpent),
      personal: money(summary.personalSpent),
    },
    budget: {
      totalTarget: budgets.length ? money(totalTarget) : null,
      totalFunded: budgets.length ? money(totalFunded) : null,
    },
    topCategory: top ? { name: top.name, amount: money(top.amount) } : null,
  };
}

type ServiceClient = SupabaseClient;

/**
 * Loads the current month's rows for the user's couple and builds the widget
 * payload. Returns null if the user has no couple or a query fails.
 */
export async function loadWidgetSummary(
  admin: ServiceClient,
  user: { id: string; couple_id: string | null },
  timeZone: string,
): Promise<WidgetSummary | null> {
  if (!user.couple_id) return null;

  const currentMonthStart = getMonthStartDate(getCurrentMonthValue(timeZone));

  const [members, categories, expenses, budgets] = await Promise.all([
    admin
      .from("users")
      .select("id, couple_id, email, name, created_at")
      .eq("couple_id", user.couple_id)
      .order("created_at", { ascending: true }),
    admin
      .from("categories")
      .select("id, couple_id, name, icon, is_default, created_at")
      .eq("couple_id", user.couple_id)
      .order("is_default", { ascending: false })
      .order("name", { ascending: true }),
    admin
      .from("expenses")
      .select("id, couple_id, user_id, category_id, amount, expense_date, split_type, custom_ratio, created_at")
      .eq("couple_id", user.couple_id)
      .gte("expense_date", currentMonthStart),
    admin
      .from("budgets")
      .select("id, couple_id, category_id, month, amount, funded_amount, is_shared")
      .eq("couple_id", user.couple_id)
      .eq("month", currentMonthStart),
  ]);

  if (members.error || categories.error || expenses.error || budgets.error) {
    return null;
  }

  return buildWidgetSummary({
    userId: user.id,
    members: (members.data ?? []) as User[],
    categories: (categories.data ?? []) as Category[],
    expenses: (expenses.data ?? []) as Expense[],
    budgets: (budgets.data ?? []) as Budget[],
  });
}
