import { NextResponse } from "next/server";

import { createServiceClient } from "@/lib/supabase/admin";
import { DEFAULT_TIME_ZONE } from "@/lib/timezone-constants";
import { isWellFormedWidgetKey } from "@/lib/widget-key";
import { loadWidgetSummary } from "@/lib/widget-summary";

// Token-free summary for the iPhone Home Screen widget.
//
// The widget can't send headers, so the secret is the per-user widget key in
// the path. It is read-only (separate from the shortcut token) and can be
// regenerated or turned off on the Shortcut page. Nothing else is read from
// the request, and only aggregate numbers are returned.
export const dynamic = "force-dynamic";

// Short CDN cache so the widget is fast; a regenerated key stops working
// within about two minutes at most.
const CACHE_CONTROL = "public, max-age=0, s-maxage=60, stale-while-revalidate=60";

function error(status: number, message: string) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(_request: Request, ctx: { params: Promise<{ key: string }> }) {
  const { key } = await ctx.params;

  // Unknown and malformed keys look the same, so keys can't be probed.
  if (!isWellFormedWidgetKey(key)) {
    return error(404, "Not found.");
  }

  const admin = createServiceClient();
  const { data: user, error: userError } = await admin
    .from("users")
    .select("id, couple_id")
    .eq("widget_key", key)
    .maybeSingle();

  if (userError) {
    return error(500, "Summary data could not be loaded.");
  }
  if (!user?.couple_id) {
    return error(404, "Not found.");
  }

  const summary = await loadWidgetSummary(admin, user, DEFAULT_TIME_ZONE);
  if (!summary) {
    return error(500, "Summary data could not be loaded.");
  }

  return NextResponse.json(summary, {
    status: 200,
    headers: { "Cache-Control": CACHE_CONTROL },
  });
}
