import { NextResponse } from "next/server";

import { createServiceClient } from "@/lib/supabase/admin";
import { DEFAULT_TIME_ZONE } from "@/lib/timezone-constants";
import { isWellFormedWidgetKey, resolveWidgetSlot } from "@/lib/widget-key";
import { loadWidgetSummary } from "@/lib/widget-summary";

// Token-free summary for the iPhone Home Screen widget.
//
// The widget can't send headers, so the secret is the per-user widget key in
// the path. Alternatively, a small number in the path is a public slot that
// answers for the user in WIDGET_USER_ID_<n> (no secret; anyone with the URL
// can read that user's totals). It is read-only (separate from the shortcut token) and can be
// regenerated or turned off on the Shortcut page. Nothing else is read from
// the request, and only aggregate numbers are returned.
export const dynamic = "force-dynamic";

// Short CDN cache so the widget is fast; a regenerated key stops working
// within about two minutes at most.
const CACHE_CONTROL = "public, max-age=0, s-maxage=60, stale-while-revalidate=60";

function error(status: number, message: string) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(_request: Request, ctx: { params: Promise<{ param: string }> }) {
  const { param } = await ctx.params;
  const admin = createServiceClient();

  const slot = resolveWidgetSlot(param);
  let lookup;
  if (slot) {
    if (!slot.userId) {
      return error(404, "Not found.");
    }
    lookup = admin.from("users").select("id, couple_id").eq("id", slot.userId);
  } else {
    // Unknown and malformed keys look the same, so keys can't be probed.
    if (!isWellFormedWidgetKey(param)) {
      return error(404, "Not found.");
    }
    lookup = admin.from("users").select("id, couple_id").eq("widget_key", param);
  }

  const { data: user, error: userError } = await lookup.maybeSingle();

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
