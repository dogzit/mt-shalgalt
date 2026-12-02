import { GRADES } from "@/lib/curriculum";
import { calculateLetterGrade } from "@/lib/levels";
import type { CustomExam, Question, Submission, TermChoice } from "@/lib/types";

const isStr = (v: unknown, max = 2000): v is string => typeof v === "string" && v.length <= max;
const isStrArr = (v: unknown, maxLen = 50, maxStr = 500) => Array.isArray(v) && v.length <= maxLen && v.every((x) => isStr(x, maxStr));
const isGrade = (v: unknown) => GRADES.includes(Number(v) as (typeof GRADES)[number]);

export function isTermChoice(v: unknown): v is TermChoice {
  return v === 1 || v === 2 || v === 3 || v === "all";
}

/** Shape check for a question coming from the teacher's editor or a JSON import. */
export function validQuestion(q: unknown): q is Question {
  if (!q || typeof q !== "object") return false;
  const x = q as Record<string, unknown>;
  if (!isStr(x.id, 120) || !x.id || !isGrade(x.grade) || ![1, 2, 3].includes(Number(x.term))) return false;
  if (!isStr(x.text, 4000) || !x.text || !isStr(x.skill, 40) || typeof x.points !== "number" || x.points <= 0 || x.points > 100) return false;
  if (x.variant !== undefined && !["А", "Б", "АБ"].includes(x.variant as string)) return false;
  if (x.image !== undefined && !(isStr(x.image, 2_000_000) && (x.image as string).startsWith("data:image/"))) return false;
  switch (x.type) {
    case "single":
      return isStrArr(x.options, 10) && Number.isInteger(x.correct) && (x.correct as number) >= 0 && (x.correct as number) < (x.options as string[]).length;
    case "multiple":
      return isStrArr(x.options, 10) && Array.isArray(x.correct) && x.correct.length > 0 && x.correct.every((i) => Number.isInteger(i) && i >= 0 && i < (x.options as string[]).length);
    case "fill":
      return isStrArr(x.acceptedAnswers, 50) && (x.acceptedAnswers as string[]).length > 0;
    case "match":
      return Array.isArray(x.pairs) && x.pairs.length >= 1 && x.pairs.length <= 20 && x.pairs.every((p) => p && isStr(p.left, 300) && isStr(p.right, 300));
    case "candy":
      return (
        isStrArr(x.categories, 6) &&
        Array.isArray(x.items) &&
        x.items.length >= 1 &&
        x.items.length <= 30 &&
        x.items.every((it) => it && isStr(it.name, 200) && Number.isInteger(it.category) && it.category >= 0 && it.category < (x.categories as string[]).length)
      );
    default:
      return false;
  }
}

export function validExam(e: unknown): e is CustomExam {
  if (!e || typeof e !== "object") return false;
  const x = e as Record<string, unknown>;
  return (
    isStr(x.id, 80) &&
    !!x.id &&
    isStr(x.title, 120) &&
    (x.title as string).trim().length > 0 &&
    isGrade(x.grade) &&
    isTermChoice(x.term) &&
    Number.isInteger(x.durationMin) &&
    (x.durationMin as number) >= 5 &&
    (x.durationMin as number) <= 240 &&
    isStrArr(x.questionIds, 300, 120) &&
    typeof x.active === "boolean"
  );
}

/** Accepts submissions from a backup file / demo data, filling in what older records lack. */
export function normalizeSubmission(s: unknown): Submission | null {
  if (!s || typeof s !== "object") return null;
  const x = s as Partial<Submission>;
  if (!isStr(x.id, 120) || !x.id || !isStr(x.studentName, 120) || !isStr(x.classGroup, 20) || !isGrade(x.grade)) return null;
  const percentage = Number(x.percentage) || 0;
  return {
    ...(x as Submission),
    variant: x.variant === "Б" ? "Б" : "А",
    percentage,
    letter: calculateLetterGrade(percentage),
    score: Number(x.score) || 0,
    maxScore: Number(x.maxScore) || 0,
    durationSec: Number(x.durationSec) || 0,
    date: isStr(x.date, 40) ? x.date : "",
    details: Array.isArray(x.details) ? x.details : [],
    skillBreakdown: x.skillBreakdown && typeof x.skillBreakdown === "object" ? x.skillBreakdown : {},
  };
}
