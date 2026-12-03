import { createHash, randomBytes } from "node:crypto";

/** Zufälliger, URL-tauglicher Token (256 Bit). */
export function neuerToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Gespeichert wird nur der Hash, nie der Token selbst. */
export function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
