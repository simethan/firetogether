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
