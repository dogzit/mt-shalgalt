import { getSectionsForGrade } from "@/lib/curriculum";
import { DEFAULT_EXAM_MINUTES, customExamId, getQuestionsForExam, termExamId } from "@/lib/grading";
import { termChoiceToStored } from "@/lib/curriculum";
import { listExams, listQuestions } from "@/lib/server/repo";
import { isTermChoice } from "@/lib/server/validate";
import type { ExamSource, Question, TermChoice, Variant } from "@/lib/types";

export interface ResolvedExam {
  examId: string;
  title?: string;
  grade: number;
  term: TermChoice;
  variant: Variant;
  durationMin: number;
  questions: Question[];
  sections: string[];
}

/** Turns what the student picked into the exact question list, or null if it isn't available. */
export async function resolveExam(source: ExamSource | null | undefined): Promise<ResolvedExam | null> {
  if (!source || typeof source !== "object") return null;
  const bank = await listQuestions();

  if (source.kind === "custom") {
    if (typeof source.examId !== "string") return null;
    const exam = (await listExams()).find((e) => e.id === source.examId && e.active);
    if (!exam) return null;
    const byId = new Map(bank.map((q) => [q.id, q]));
    const questions = exam.questionIds.map((id) => byId.get(id)).filter((q): q is Question => !!q);
    if (questions.length === 0) return null;
    return {
      examId: customExamId(exam.id),
      title: exam.title,
      grade: exam.grade,
      term: exam.term,
      variant: "А",
      durationMin: exam.durationMin,
      questions,
      sections: getSectionsForGrade(exam.grade),
    };
  }

  if (source.kind === "term") {
    const grade = Number(source.grade);
    const term = source.term;
    const variant = source.variant;
    if (!isTermChoice(term) || (variant !== "А" && variant !== "Б") || !(grade >= 6 && grade <= 12)) return null;
    const questions = getQuestionsForExam(bank, grade, term, variant);
    if (questions.length === 0) return null;
    return {
      examId: termExamId(grade, termChoiceToStored(term), variant),
      grade,
      term,
      variant,
      durationMin: DEFAULT_EXAM_MINUTES,
      questions,
      sections: getSectionsForGrade(grade),
    };
  }
  return null;
}
