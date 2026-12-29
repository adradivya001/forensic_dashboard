import { cookies } from "next/headers";
import crypto from "crypto";

export const SESSION_COOKIE_NAME = "a1_admin_session";

function getAdminKey(): string {
  return process.env.ADMIN_API_KEY || "";
}

function signToken(secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update("a1-forensics-admin-authenticated")
    .digest("hex");
}

function safeEqual(aStr: string, bStr: string): boolean {
  if (!aStr || !bStr) return false;
  const a = Buffer.from(aStr);
  const b = Buffer.from(bStr);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyAdminKey(inputKey: string): boolean {
  return safeEqual(inputKey, getAdminKey());
}

export function verifyAdminCredentials(
  email: string,
  password: string
): boolean {
  const expectedEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const expectedPassword = process.env.ADMIN_PASSWORD || "";
  if (!expectedEmail || !expectedPassword) return false;
  return (
    safeEqual(email.trim().toLowerCase(), expectedEmail) &&
    safeEqual(password, expectedPassword)
  );
}

export function createSessionValue(): string {
  const key = getAdminKey();
  if (!key) throw new Error("ADMIN_API_KEY is not configured");
  return signToken(key);
}

export async function isAuthenticated(): Promise<boolean> {
  const key = getAdminKey();
  if (!key) return false;
  const cookieStore = await cookies();
  const session = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!session) return false;
  const expected = signToken(key);
  const a = Buffer.from(session);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
