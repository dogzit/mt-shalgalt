import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { MAX_FAILURES, clearFailures, getSetting, recentFailures, recordFailure, setSetting } from "@/lib/server/repo";

const COOKIE = "mt_teacher";
const MAX_AGE_SEC = 12 * 60 * 60;

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error("AUTH_SECRET тохируулаагүй байна.");
  return s;
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

function verifyToken(token: string): boolean {
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp)) return false;
  if (Number(exp) < Date.now() / 1000) return false;
  return safeEqual(sig, sign(exp));
}

export async function isTeacher(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  return !!token && verifyToken(token);
}

export async function startTeacherSession() {
  const exp = String(Math.floor(Date.now() / 1000) + MAX_AGE_SEC);
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SEC,
  });
}

export async function endTeacherSession() {
  (await cookies()).delete(COOKIE);
}

/** PINs ignore case and surrounding spaces, so "Bagsh2026 " works like "bagsh2026". */
const normalizePin = (pin: string) => pin.trim().toLowerCase();

function hashPin(pin: string): string {
  const salt = randomBytes(16).toString("base64url");
  return `${salt}:${scryptSync(normalizePin(pin), salt, 32).toString("base64url")}`;
}

/** The PIN set in the teacher settings, or TEACHER_PIN from the environment until one is set. */
async function pinMatches(pin: string): Promise<boolean> {
  const stored = await getSetting("pin_hash");
  if (stored) {
    const [salt, hash] = stored.split(":");
    return safeEqual(scryptSync(normalizePin(pin), salt, 32).toString("base64url"), hash);
  }
  const envPin = process.env.TEACHER_PIN;
  return !!envPin && safeEqual(normalizePin(pin), normalizePin(envPin));
}

export type PinCheck = { result: "ok" } | { result: "wrong"; remaining: number } | { result: "locked" };

/** Checks a PIN with a lockout after repeated wrong tries from one address. */
export async function checkPin(pin: string, ip: string): Promise<PinCheck> {
  const failures = await recentFailures(ip);
  if (failures >= MAX_FAILURES) return { result: "locked" };
  if (typeof pin === "string" && pin.length <= 64 && (await pinMatches(pin))) {
    if (failures > 0) await clearFailures(ip);
    return { result: "ok" };
  }
  await recordFailure(ip);
  const remaining = MAX_FAILURES - failures - 1;
  return remaining <= 0 ? { result: "locked" } : { result: "wrong", remaining };
}

/** True until the teacher sets their own PIN in the settings. */
export async function usingDefaultPin(): Promise<boolean> {
  return !(await getSetting("pin_hash"));
}

export async function changePin(pin: string) {
  await setSetting("pin_hash", hashPin(pin));
}
