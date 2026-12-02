import { generateClassAnalysis } from "@/lib/analysis";
import { gradeExam } from "@/lib/grading";
import { resolveExam } from "@/lib/server/resolve-exam";
import { listSubmissionsForGroup, saveSubmissions } from "@/lib/server/repo";
import { fail, handle, ok, readJson } from "@/lib/server/http";
import type { AnswerMap, ExamSource } from "@/lib/types";

interface Body {
  source: ExamSource;
  lastName: string;
  firstName: string;
  section: string;
  durationSec: number;
  answers: AnswerMap;
}

/** Grades a finished exam on the server and stores it. */
export const POST = handle(async (req: Request) => {
  const body = await readJson<Body>(req, 300_000);
  if (!body) return fail("Хүсэлт буруу байна.");
  const exam = await resolveExam(body.source);
  if (!exam) return fail("Энэ шалгалт олдсонгүй эсвэл хаагдсан байна.", 404);

  const lastName = String(body.lastName ?? "").trim().replace(/\s+/g, " ");
  const firstName = String(body.firstName ?? "").trim().replace(/\s+/g, " ");
  if (!lastName || !firstName || lastName.length > 60 || firstName.length > 60) return fail("Овог, нэрээ зөв оруулна уу.");
  if (!exam.sections.includes(body.section)) return fail("Бүлгээ сонгоно уу.");

  const ids = new Set(exam.questions.map((q) => q.id));
  const raw = body.answers && typeof body.answers === "object" ? body.answers : {};
  const answers: AnswerMap = Object.fromEntries(Object.entries(raw).filter(([k]) => ids.has(k)));
  const maxSec = exam.durationMin * 60 + 120;
  const durationSec = Math.min(maxSec, Math.max(0, Math.round(Number(body.durationSec) || 0)));

  const submission = gradeExam(exam.questions, answers, {
    examId: exam.examId,
    examTitle: exam.title,
    studentName: `${lastName} ${firstName}`,
    classGroup: `${exam.grade}${body.section}`,
    grade: exam.grade,
    term: exam.term,
    variant: exam.variant,
    durationSec,
  });
  await saveSubmissions([submission]);

  const classSubs = await listSubmissionsForGroup(submission.classGroup);
  const { conclusion } = generateClassAnalysis(classSubs, String(exam.grade), submission.classGroup);
  return ok({ submission, classConclusion: conclusion });
});
