"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/shortcut/copy-button";

type Props = {
  widgetUrl: string | null;
};

export function WidgetLinkManager({ widgetUrl }: Props) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function update(method: "PUT" | "DELETE", success: string) {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/widget/key", { method });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Something went wrong");
      }
      setMessage({ type: "success", text: success });
      router.refresh();
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Something went wrong" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <span className="font-medium text-foreground">Your widget link</span>
          {widgetUrl ? <CopyButton text={widgetUrl} label="Copy" copiedLabel="Copied!" /> : null}
        </div>
        <div className="break-all rounded-xl border border-border bg-muted/30 p-3 font-mono text-xs text-foreground">
          {widgetUrl || "No widget link yet — create one below."}
        </div>
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-muted-foreground">
          Anyone with this link can see this month&apos;s spending and budget totals (no transactions or names).
          It can&apos;t add expenses. Generate a new link if it leaks; the old one stops working within a couple of minutes.
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => update("PUT", widgetUrl ? "New widget link generated!" : "Widget link created!")}
          disabled={saving}
        >
          {saving ? "Working…" : widgetUrl ? "Generate new link" : "Create widget link"}
        </Button>
        {widgetUrl ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => update("DELETE", "Widget link turned off.")}
            disabled={saving}
          >
            Turn off
          </Button>
        ) : null}
      </div>

      {message && (
        <p className={`text-xs ${message.type === "success" ? "text-emerald-500" : "text-destructive"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
