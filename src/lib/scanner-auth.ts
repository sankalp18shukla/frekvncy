import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { q1 } from "./db";

const cookie = "frk_door";
const duration = 12 * 3600;
function signature(text: string) {
  return createHmac("sha256", process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD!)
    .update("scanner:" + process.env.SCANNER_PIN + ":" + text).digest("hex");
}
function configured() {
  return /^\d{6}$/.test(process.env.SCANNER_PIN || "") && (process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD);
}
export async function scannerAccess() {
  const value = (await cookies()).get(cookie)?.value;
  if (!value || !configured()) return false;
  const [exp] = value.split(".");
  if (!/^\d+$/.test(exp) || Number(exp) <= Date.now()) return false;
  const expected = Buffer.from(exp + "." + signature(exp));
  return Buffer.byteLength(value) === expected.length && timingSafeEqual(Buffer.from(value), expected);
}
export async function unlockScanner(pin: string) {
  if (!configured()) return "Scanner access has not been configured.";
  if (!/^\d{6}$/.test(pin)) return "Enter all six digits.";
  const valid = timingSafeEqual(Buffer.from(pin), Buffer.from(process.env.SCANNER_PIN!));
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  // Bounded buckets avoid retaining addresses or accumulating per-attempt records.
  const bucket = parseInt(signature("address:" + ip).slice(0,4),16);
  const window = Math.floor(Date.now() / 300000);
  const limit = await q1<{attempts:number}>(
    `INSERT INTO scanner_limits AS old (bucket,window_start,attempts) VALUES (?,?,?)
     ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN old.window_start=excluded.window_start
       THEN old.attempts+excluded.attempts ELSE excluded.attempts END,
       window_start=excluded.window_start RETURNING attempts`, [bucket, window, valid ? 0 : 1]);
  if (!limit || limit.attempts >= 8) return "Too many attempts. Try again in five minutes.";
  if (!valid) return "Incorrect PIN. Try again.";
  const exp = String(Date.now() + duration*1000);
  (await cookies()).set(cookie, exp + "." + signature(exp), {
    path:"/", httpOnly:true, sameSite:"strict", secure:process.env.NODE_ENV==="production", maxAge:duration,
  });
  return null;
}
export async function lockScanner() {
  (await cookies()).delete(cookie);
}
