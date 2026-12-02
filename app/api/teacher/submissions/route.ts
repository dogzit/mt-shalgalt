import { overrideAnswer, rescoreSubmission } from "@/lib/grading";
import { checkPin } from "@/lib/server/auth";
import { deleteSubmissions, getSubmission, listQuestions, listSubmissions, saveSubmissions } from "@/lib/server/repo";
import { normalizeSubmission } from "@/lib/server/validate";
import { clientIp, fail, handle, ok, pinError, readJson, teacherOnly } from "@/lib/server/http";
import type { Submission } from "@/lib/types";

interface Body {
  /** Delete results (needs the PIN again). */
  remove?: string[];
  pin?: string;
  /** Add / restore results (backup file, demo data). */
  add?: unknown[];
  /** Mark one answer by hand; mark = null hands it back to automatic scoring. */
  override?: { id: string; qId: string; mark: "correct" | "incorrect" | null };
  /** Re-score every result against the current question bank. */
  regrade?: boolean;
}

export const POST = handle(async (req: Request) => {
  const denied = await teacherOnly();
  if (denied) return denied;
  const body = await readJson<Body>(req, 4_000_000);
  if (!body) return fail("Хүсэлт буруу эсвэл хэт том байна.", 413);

  if (body.remove) {
    if (!Array.isArray(body.remove) || !body.remove.every((id) => typeof id === "string")) return fail("Хүсэлт буруу байна.");
    const err = pinError(await checkPin(String(body.pin ?? ""), clientIp(req)));
    if (err) return err;
    await deleteSubmissions(body.remove);
    return ok({ removed: body.remove });
  }

  if (body.add) {
    if (!Array.isArray(body.add)) return fail("Хүсэлт буруу байна.");
    const subs = body.add.map(normalizeSubmission).filter((s): s is Submission => s !== null);
    if (subs.length === 0) return fail("Сэргээх бичлэг олдсонгүй.");
    await saveSubmissions(subs);
    return ok({ added: subs });
  }

  if (body.override) {
    const { id, qId, mark } = body.override;
    if (typeof id !== "string" || typeof qId !== "string" || ![null, "correct", "incorrect"].includes(mark)) return fail("Хүсэлт буруу байна.");
    const sub = await getSubmission(id);
    if (!sub) return fail("Бичлэг олдсонгүй.", 404);
    const byId = new Map((await listQuestions()).map((q) => [q.id, q]));
    const updated = overrideAnswer(sub, qId, mark, byId);
    await saveSubmissions([updated]);
    return ok({ updated: [updated] });
  }

  if (body.regrade) {
    const byId = new Map((await listQuestions()).map((q) => [q.id, q]));
    // Compare what the teacher sees (points per answer), not raw JSON: Postgres reorders jsonb keys.
    const signature = (s: Submission) => `${s.score}/${s.maxScore}|${s.details.map((d) => `${d.qId}:${d.earned}:${d.pts}:${d.isCorrect ? 1 : 0}`).join(",")}`;
    const changed = (await listSubmissions())
      .map((s) => ({ before: s, after: rescoreSubmission(s, byId) }))
      .filter(({ before, after }) => signature(before) !== signature(after));
    await saveSubmissions(changed.map((c) => c.after));
    const raised = changed.filter((c) => c.after.score > c.before.score).length;
    return ok({ updated: changed.map((c) => c.after), raised });
  }

  return fail("Хүсэлт буруу байна.");
});
