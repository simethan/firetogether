import { NextResponse } from "next/server";

import { getAuthUserId } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/admin";
import { generateWidgetKey } from "@/lib/widget-key";

// Manage the signed-in user's widget key. PUT creates or replaces it (the old
// widget link stops working); DELETE turns the widget link off.

async function setWidgetKey(widgetKey: string | null) {
  const authUserId = await getAuthUserId();
  if (!authUserId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createServiceClient();
  const { data, error } = await admin
    .from("users")
    .update({ widget_key: widgetKey })
    .eq("id", authUserId)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Could not update the widget link." }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT() {
  return setWidgetKey(generateWidgetKey());
}

export async function DELETE() {
  return setWidgetKey(null);
}
