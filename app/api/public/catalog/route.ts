import { connection } from "next/server";
import { getSetting, listExams, listQuestions } from "@/lib/server/repo";
import { handle, ok } from "@/lib/server/http";
import type { CustomExamSummary, QuestionSummary } from "@/lib/types";

/** What the student home page needs: question counts, open teacher-made exams, the logo. */
const catalog = handle(async () => {
  const [bank, exams, logo] = await Promise.all([listQuestions(), listExams(), getSetting("logo")]);
  const byId = new Map(bank.map((q) => [q.id, q]));
  const summaries: QuestionSummary[] = bank.map((q) => ({ id: q.id, grade: q.grade, term: q.term, variant: q.variant, points: q.points }));
  const openExams: CustomExamSummary[] = exams
    .filter((e) => e.active)
    .map((e) => {
      const qs = e.questionIds.map((id) => byId.get(id)).filter((q) => !!q);
      return { id: e.id, title: e.title, grade: e.grade, term: e.term, durationMin: e.durationMin, count: qs.length, points: qs.reduce((a, q) => a + q!.points, 0) };
    })
    .filter((e) => e.count > 0);
  return ok({ summaries, exams: openExams, logo });
});

// connection() marks the route as per-request; it stays outside the error wrapper so Next can see it.
export async function GET() {
  await connection();
  return catalog();
}
