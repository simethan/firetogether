import crypto from "node:crypto";

/** 256-bit random key, hex encoded (64 chars). */
export function generateWidgetKey() {
  return crypto.randomBytes(32).toString("hex");
}

const WIDGET_KEY_PATTERN = /^[0-9a-f]{64}$/;

/** Cheap shape check so malformed keys never reach the database. */
export function isWellFormedWidgetKey(key: string) {
  return WIDGET_KEY_PATTERN.test(key);
}

const WIDGET_SLOT_PATTERN = /^\d{1,2}$/;

/**
 * Numbered widget slots: /api/widget/summary/<n> answers for the user in the
 * server env var WIDGET_USER_ID_<n>. Returns:
 *   - null when the param isn't a slot (treat it as a widget key),
 *   - { userId: null } for a slot with no env var set (404),
 *   - { userId } otherwise.
 * The number itself is never used as a user id.
 */
export function resolveWidgetSlot(
  param: string,
  env: Record<string, string | undefined> = process.env,
): { userId: string | null } | null {
  if (!WIDGET_SLOT_PATTERN.test(param)) return null;
  const userId = env[`WIDGET_USER_ID_${Number(param)}`]?.trim();
  return { userId: userId || null };
}
