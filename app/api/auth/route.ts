import { connection } from "next/server";
import { checkPin, endTeacherSession, isTeacher, startTeacherSession, usingDefaultPin } from "@/lib/server/auth";
import { clientIp, handle, ok, pinError, readJson } from "@/lib/server/http";

/** Is this browser signed in as the teacher? */
const me = handle(async () => {
  const teacher = await isTeacher();
  // Only a signed-in teacher learns whether the default PIN is still in use.
  return ok({ teacher, defaultPin: teacher ? await usingDefaultPin() : false });
});

// connection() marks the route as per-request; it stays outside the error wrapper so Next can see it.
export async function GET() {
  await connection();
  return me();
}

/** Sign in with the teacher PIN. */
export const POST = handle(async (req: Request) => {
  const body = await readJson<{ pin: string }>(req, 1000);
  const result = await checkPin(String(body?.pin ?? ""), clientIp(req));
  const err = pinError(result);
  if (err) return err;
  await startTeacherSession();
  return ok({ teacher: true, defaultPin: await usingDefaultPin() });
});

/** Sign out. */
export const DELETE = handle(async () => {
  await endTeacherSession();
  return ok({ teacher: false });
});
