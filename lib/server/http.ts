import { NextResponse } from "next/server";
import { isTeacher, type PinCheck } from "@/lib/server/auth";

export const ok = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

/** Parses a JSON body, refusing anything larger than `maxBytes`. */
export async function readJson<T>(req: Request, maxBytes = 200_000): Promise<T | null> {
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

/** Returns an error response unless the request comes from a signed-in teacher. */
export async function teacherOnly(): Promise<NextResponse | null> {
  return (await isTeacher()) ? null : fail("Багшийн эрхээр нэвтэрнэ үү.", 401);
}

export function pinError(check: PinCheck): NextResponse | null {
  if (check.result === "locked") return fail("Олон удаа буруу оруулсан тул 15 минут түр хаагдлаа. Дараа дахин оролдоно уу.", 429);
  if (check.result === "wrong")
    return fail(
      check.remaining <= 3 ? `Нууц үг буруу байна. ${check.remaining} оролдлого үлдлээ.` : "Нууц үг буруу байна. Том, жижиг үсэг ялгахгүй.",
      403
    );
  return null;
}

/** Wraps a handler so unexpected errors come back as a readable JSON message. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      console.error(err);
      return fail("Серверт алдаа гарлаа. Дахин оролдоно уу.", 500);
    }
  };
}
