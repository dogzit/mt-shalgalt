import { getSectionsForGrade, storedTermToChoice } from "@/lib/curriculum";
import { gradeExam } from "@/lib/grading";
import type { ExamInfo } from "@/lib/matrix";
import type { AnswerMap, AnswerValue, Question, Submission } from "@/lib/types";

const DEMO_NAMES = [
  "Бат-Эрдэнэ Тэмүүлэн",
  "Энхжин Саруул",
  "Мөнхзул Халиун",
  "Отгонбаяр Дөлгөөн",
  "Цэцэгмаа Уранчимэг",
  "Ганзориг Билгүүн",
  "Дорж Анужин",
  "Ганбат Мөнх-Эрдэнэ",
  "Сүхбаатар Номин",
  "Амарсайхан Болд",
];

function demoAnswer(q: Question, ability: number, rand: () => number): AnswerValue | undefined {
  if (rand() < 0.04) return undefined; // occasionally left blank
  const ok = () => rand() < ability;
  switch (q.type) {
    case "single": {
      if (ok()) return q.correct;
      const wrong = q.options.map((_, i) => i).filter((i) => i !== q.correct);
      return wrong[Math.floor(rand() * wrong.length)] ?? q.correct;
    }
    case "multiple": {
      if (ok()) return [...q.correct];
      if (q.correct.length > 1 && rand() < 0.5) return q.correct.slice(0, 1); // partly right
      const wrong = q.options.map((_, i) => i).find((i) => !q.correct.includes(i));
      return wrong === undefined ? [...q.correct] : [q.correct[0], wrong];
    }
    case "fill":
      return ok() ? q.acceptedAnswers[0] : "мэдэхгүй";
    case "match":
      return Object.fromEntries(q.pairs.map((p, i) => [i, ok() ? p.right : q.pairs[(i + 1) % q.pairs.length].right]));
    case "candy":
      return Object.fromEntries(q.items.map((it, i) => [i, ok() ? it.category : 1 - it.category]));
  }
}

/** Simulated students for one exam, scored by the real grader — for trying out the matrix. */
export function makeDemoSubmissions(bank: Question[], exam: ExamInfo, count = 8, rand: () => number = Math.random): Submission[] {
  const byId = new Map(bank.map((q) => [q.id, q]));
  const qs = exam.orderIds.map((id) => byId.get(id)).filter((q): q is Question => !!q);
  if (qs.length === 0) return [];
  const sections = getSectionsForGrade(exam.grade);
  const now = Date.now();
  return Array.from({ length: count }, (_, i) => {
    const ability = 0.3 + rand() * 0.68;
    const answers: AnswerMap = Object.fromEntries(qs.map((q) => [q.id, demoAnswer(q, ability, rand)]));
    return gradeExam(qs, answers, {
      id: `demo_${now}_${i}`,
      examId: exam.id,
      ...(exam.custom ? { examTitle: exam.custom.title } : {}),
      studentName: DEMO_NAMES[i % DEMO_NAMES.length],
      classGroup: `${exam.grade}${sections[i % Math.min(3, sections.length)]}`,
      grade: exam.grade,
      term: storedTermToChoice(exam.term),
      variant: exam.variant,
      durationSec: Math.round(600 + rand() * 1700),
      now: new Date(now - i * 60000),
    });
  });
}
