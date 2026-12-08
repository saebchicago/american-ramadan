import { createHash } from "node:crypto";

export function hashDeviceToken(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function isDeviceTokenHash(value: string): boolean {
  return /^[a-f0-9]{64}$/.test(value);
}
