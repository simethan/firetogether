import { NextResponse } from "next/server";

import { createServiceClient } from "@/lib/supabase/admin";
import { DEFAULT_TIME_ZONE } from "@/lib/timezone-constants";
import { getCurrentMonthValue, getMonthStartDate } from "@/lib/finance";
import { buildWidgetSummary } from "@/lib/widget-summary";
import type { Budget, Category, Expense, User } from "@/lib/types";

// Token-free summary for the iPhone Home Screen widget.
//
// Deliberately reads nothing from the request (no headers, cookies, query or
// path params): it always answers for the single user named by the
// server-side WIDGET_USER_ID env var, and only returns aggregate numbers.
export const dynamic = "force-dynamic";

const CACHE_CONTROL = "public, max-age=0, s-maxage=60, stale-while-revalidate=300";

function serverError(message: string) {
  return NextResponse.json(
    { error: message },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET() {
  const widgetUserId = process.env.WIDGET_USER_ID?.trim();
  if (!widgetUserId) {
    return serverError("WIDGET_USER_ID is not configured.");
  }

  const admin = createServiceClient();
  const { data: user, error: userError } = await admin
    .from("users")
    .select("id, couple_id")
    .eq("id", widgetUserId)
    .maybeSingle();

  if (userError || !user?.couple_id) {
    return serverError("Widget user could not be loaded.");
  }

  const currentMonthStart = getMonthStartDate(getCurrentMonthValue(DEFAULT_TIME_ZONE));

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
    return serverError("Summary data could not be loaded.");
  }

  const summary = buildWidgetSummary({
    userId: user.id,
    members: (members.data ?? []) as User[],
    categories: (categories.data ?? []) as Category[],
    expenses: (expenses.data ?? []) as Expense[],
    budgets: (budgets.data ?? []) as Budget[],
  });

  return NextResponse.json(summary, {
    status: 200,
    headers: { "Cache-Control": CACHE_CONTROL },
  });
}
