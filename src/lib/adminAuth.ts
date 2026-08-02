import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const ADMIN_COOKIE = "lemare_admin_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 8;

function getAdminAccessKey(): string | null {
  return process.env.ADMIN_ACCESS_KEY || process.env.ADMIN_SECRET_KEY || null;
}

function getAdminSessionSecret(): string | null {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_SECRET_KEY || null;
}

function hashValue(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function tokensMatch(value: string, expected: string): boolean {
  const valueBuffer = Buffer.from(value);
  const expectedBuffer = Buffer.from(expected);
  return valueBuffer.length === expectedBuffer.length && timingSafeEqual(valueBuffer, expectedBuffer);
}

function signSession(expiresAt: number, secret: string) {
  return createHmac("sha256", secret).update(String(expiresAt)).digest("base64url");
}

export function createAdminSessionToken(now = Date.now()): string {
  const secret = getAdminSessionSecret();
  if (!secret) throw new Error("ADMIN_SESSION_SECRET no está configurada.");
  const expiresAt = now + SESSION_DURATION_SECONDS * 1000;
  return `${expiresAt}.${signSession(expiresAt, secret)}`;
}

export function isAdminSessionTokenValid(token: string, now = Date.now()): boolean {
  const secret = getAdminSessionSecret();
  if (!secret) return false;
  const [rawExpiresAt, signature, ...extra] = token.split(".");
  const expiresAt = Number(rawExpiresAt);
  if (extra.length > 0 || !signature || !Number.isSafeInteger(expiresAt) || expiresAt <= now) return false;
  return tokensMatch(signature, signSession(expiresAt, secret));
}

export async function hasAdminSession(): Promise<boolean> {
  const current = (await cookies()).get(ADMIN_COOKIE)?.value;
  return Boolean(current && isAdminSessionTokenValid(current));
}

export async function createAdminSession(): Promise<void> {
  const token = createAdminSessionToken();

  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function authorizeAdminKey(key: string): Promise<boolean> {
  const expected = getAdminAccessKey();
  if (!expected || !tokensMatch(hashValue(key), hashValue(expected))) return false;
  await createAdminSession();
  return true;
}

export async function requireAdminSession(): Promise<void> {
  if (!(await hasAdminSession())) {
    throw new Error("No tienes permisos para realizar esta acción.");
  }
}

export async function destroyAdminSession(): Promise<void> {
  (await cookies()).delete(ADMIN_COOKIE);
}
