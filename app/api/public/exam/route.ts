import { toPublicQuestion } from "@/lib/exam-items";
import { resolveExam } from "@/lib/server/resolve-exam";
import { fail, handle, readJson, ok } from "@/lib/server/http";
import type { ExamSource } from "@/lib/types";

/** The questions of one exam, without answers. */
export const POST = handle(async (req: Request) => {
  const body = await readJson<{ source: ExamSource }>(req, 2000);
  const exam = await resolveExam(body?.source);
  if (!exam) return fail("Энэ шалгалт олдсонгүй эсвэл хаагдсан байна.", 404);
  return ok({
    examId: exam.examId,
    title: exam.title,
    variant: exam.variant,
    durationMin: exam.durationMin,
    questions: exam.questions.map(toPublicQuestion),
  });
});
