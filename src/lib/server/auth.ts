import crypto from "node:crypto";
import { cookies } from "next/headers";

const MEMBER_COOKIE = "sv_member_session";
const OPERATOR_COOKIE = "sv_operator_session";

function secretKey() {
  return process.env.SESSION_SECRET || "securevault-dev-fallback-secret-change-in-production";
}

export function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(secret, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifySecret(secret: string, stored: string | null | undefined): boolean {
  if (!stored || !stored.startsWith("scrypt:")) return false;
  const parts = stored.split(":");
  if (parts.length !== 3) return false;
  const [, salt, hex] = parts;
  const derived = crypto.scryptSync(secret, salt, 64);
  const expected = Buffer.from(hex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export type MemberTokenPayload = {
  accountId: string;
  orgId: string;
  email: string;
  name: string;
  exp: number;
};

export type OperatorTokenPayload = {
  operatorId: string;
  email: string;
  name: string;
  role: string;
  exp: number;
};

function signPayload(payload: object): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secretKey()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function verifyToken<T extends { exp: number }>(token: string | undefined): T | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac("sha256", secretKey()).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
    if (typeof parsed.exp !== "number" || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function setMemberCookie(payload: Omit<MemberTokenPayload, "exp">, remember: boolean) {
  const ttlMs = remember ? 30 * 24 * 3600 * 1000 : 12 * 3600 * 1000;
  const token = signPayload({ ...payload, exp: Date.now() + ttlMs });
  const jar = await cookies();
  jar.set(MEMBER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(remember ? { maxAge: Math.floor(ttlMs / 1000) } : {}),
  });
}

export async function getMemberSession(): Promise<MemberTokenPayload | null> {
  const jar = await cookies();
  return verifyToken<MemberTokenPayload>(jar.get(MEMBER_COOKIE)?.value);
}

export async function clearMemberCookie() {
  const jar = await cookies();
  jar.set(MEMBER_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}

export async function setOperatorCookie(payload: Omit<OperatorTokenPayload, "exp">, remember: boolean) {
  const ttlMs = remember ? 14 * 24 * 3600 * 1000 : 8 * 3600 * 1000;
  const token = signPayload({ ...payload, exp: Date.now() + ttlMs });
  const jar = await cookies();
  jar.set(OPERATOR_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(remember ? { maxAge: Math.floor(ttlMs / 1000) } : {}),
  });
}

export async function getOperatorSession(): Promise<OperatorTokenPayload | null> {
  const jar = await cookies();
  return verifyToken<OperatorTokenPayload>(jar.get(OPERATOR_COOKIE)?.value);
}

export async function clearOperatorCookie() {
  const jar = await cookies();
  jar.set(OPERATOR_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}
