import { calculateLetterGrade } from "@/lib/levels";
import { OPTION_LETTERS, dateTimeString, round1 } from "@/lib/format";
import { termChoiceToStored } from "@/lib/curriculum";
import { lenientFillMatch } from "@/lib/fill-match";
import type {
  AnswerDetail,
  AnswerMap,
  AnswerValue,
  FillQuestion,
  Question,
  QuestionVariant,
  StoredTerm,
  Submission,
  TermChoice,
  Variant,
} from "@/lib/types";

export const DEFAULT_EXAM_MINUTES = 40;

type BankLike = { grade: number; term: number; variant?: QuestionVariant };

/** Questions for a grade + term ("all" = year-end) + variant, plus questions shared by both variants. */
export function getQuestionsForExam<T extends BankLike>(bank: T[], grade: number, term: TermChoice, variant: Variant): T[] {
  const byGradeTerm = bank.filter(
    (q) => Number(q.grade) === Number(grade) && (term === "all" || String(q.term) === String(term))
  );
  const hasVariants = byGradeTerm.some((q) => q.variant === "А" || q.variant === "Б");
  if (!hasVariants) return byGradeTerm;
  const forVariant = byGradeTerm.filter((q) => q.variant === variant || q.variant === "АБ" || !q.variant);
  return forVariant.length > 0 ? forVariant : byGradeTerm;
}

export const termExamId = (grade: number, term: StoredTerm, variant: Variant) => `term:${grade}|${term}|${variant}`;
export const customExamId = (id: string) => `exam:${id}`;

export function shuffleArray<T>(arr: T[], rand: () => number = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ---------------------------------------------------------------------------
// Fill-in answer matching
// ---------------------------------------------------------------------------
export function normalizeTextAnswer(str: string): string {
  return String(str || "")
    .toLowerCase()
    .replace(/[.,;:/\\|!@#$%^&*()_+=[\]{}<>?~`"'-]+/g, " ")
    .replace(/\b(мб|mb|мегабайт)\b/g, " мб ")
    .replace(/\b(кб|kb|килобайт)\b/g, " кб ")
    .replace(/\b(гб|gb|гигабайт)\b/g, " гб ")
    .replace(/\b(тб|tb|терабайт)\b/g, " тб ")
    .replace(/\b(байт|byte|bytes)\b/g, " байт ")
    .replace(/\b(бит|bit|bits)\b/g, " бит ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractFillNumbers(str: string): number[] {
  const matches = String(str || "").match(/-?\d+(?:[.,]\d+)?/g) || [];
  return matches.map((n) => Number(n.replace(",", "."))).filter((n) => !Number.isNaN(n));
}

export function isFillAnswerMatched(userAnswer: string, acceptedAnswers: string[] | string, q?: Pick<FillQuestion, "orderIndependent">): boolean {
  const normUser = normalizeTextAnswer(userAnswer);
  if (!normUser) return false;
  const compactUser = normUser.replace(/\s+/g, "");
  const userTokens = new Set(normUser.split(" ").filter(Boolean));
  const accList = Array.isArray(acceptedAnswers) ? acceptedAnswers : [acceptedAnswers];

  // 1. Number sets, in any order, with or without units (from the original app).
  const userNums = extractFillNumbers(userAnswer);
  const targetNums = Array.from(new Set(accList.flatMap(extractFillNumbers)));
  const hasLettersOtherThanUnits = /[а-яөүa-z]{3,}/i.test(
    String(userAnswer || "").replace(/\b(мб|кб|гб|тб|байт|бит|mb|kb|gb|tb|byte|bytes|bit|bits)\b/gi, "")
  );
  if (targetNums.length >= 2 && userNums.length >= targetNums.length && !hasLettersOtherThanUnits) {
    const pool = [...userNums];
    const allPresent = targetNums.every((t) => {
      const idx = pool.findIndex((u) => Math.abs(u - t) < 1e-6);
      if (idx === -1) return false;
      pool.splice(idx, 1);
      return true;
    });
    if (allPresent) return true;
  }

  // 2. Exact / compact / all-words-present (original), then 3. the lenient matcher
  //    (Cyrillic/Latin spelling, synonyms, suffixes, small typos, acronyms).
  const strict = accList.some((acc) => {
    const normAcc = normalizeTextAnswer(acc);
    if (!normAcc) return false;
    if (normUser === normAcc || compactUser === normAcc.replace(/\s+/g, "")) return true;
    const accTokens = Array.from(new Set(normAcc.split(" ").filter(Boolean)));
    if (accTokens.length > 1 && accTokens.every((t) => userTokens.has(t) || compactUser.includes(t))) return true;
    return q?.orderIndependent === true && accTokens.length >= 2 && accTokens.every((t) => userTokens.has(t));
  });
  return strict || lenientFillMatch(userAnswer, accList);
}

export function isAnswered(val: AnswerValue | undefined): boolean {
  if (val === undefined || val === null || val === "") return false;
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === "object") return Object.keys(val).length > 0;
  return true;
}

/**
 * Scores one question. `raw` is in the bank's own order (option / item indices as stored),
 * so option letters in `short` match what the teacher sees in the question bank.
 */
export function scoreQuestion(q: Question, raw: AnswerValue | undefined): AnswerDetail {
  const pts = Number(q.points) || 1;
  let earned = 0;
  let isCorrect = false;
  let userText = "Хариулаагүй";
  let correctText = "";
  let short = "—";
  const answered = isAnswered(raw);

  if (q.type === "single") {
    correctText = q.options[q.correct];
    if (typeof raw === "number" && q.options[raw] !== undefined) {
      userText = q.options[raw];
      short = OPTION_LETTERS[raw] ?? String(raw + 1);
      if (raw === q.correct) {
        earned = pts;
        isCorrect = true;
      }
    }
  } else if (q.type === "multiple") {
    const corr = [...q.correct].sort((a, b) => a - b);
    correctText = corr.map((i) => q.options[i]).join(", ");
    const u = Array.isArray(raw) ? [...new Set(raw as number[])].filter((i) => q.options[i] !== undefined).sort((a, b) => a - b) : [];
    if (u.length > 0) {
      userText = u.map((i) => q.options[i]).join(", ");
      short = u.map((i) => OPTION_LETTERS[i] ?? String(i + 1)).join(",");
      if (JSON.stringify(corr) === JSON.stringify(u)) {
        earned = pts;
        isCorrect = true;
      } else if (u.every((x) => corr.includes(x))) {
        earned = round1((u.length / corr.length) * pts);
      }
    }
  } else if (q.type === "fill") {
    correctText = q.acceptedAnswers.join(" / ");
    if (typeof raw === "string" && raw.trim() !== "") {
      userText = raw.trim().slice(0, 300);
      short = userText.length > 14 ? userText.slice(0, 13) + "…" : userText;
      if (isFillAnswerMatched(raw, q.acceptedAnswers, q)) {
        earned = pts;
        isCorrect = true;
      }
    }
  } else if (q.type === "match") {
    correctText = q.pairs.map((p) => `${p.left} → ${p.right}`).join("; ");
    const map = (raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}) as Record<number, string>;
    let right = 0;
    const userPairs: string[] = [];
    q.pairs.forEach((p, i) => {
      if (typeof map[i] === "string" && map[i]) {
        userPairs.push(`${p.left} → ${map[i]}`);
        if (map[i] === p.right) right++;
      }
    });
    if (userPairs.length > 0) {
      userText = userPairs.join("; ");
      short = `${right}/${q.pairs.length}`;
    }
    earned = round1((right / q.pairs.length) * pts);
    isCorrect = right === q.pairs.length;
  } else if (q.type === "candy") {
    correctText = q.items.map((it) => `${it.name} (${q.categories[it.category]})`).join("; ");
    const map = (raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}) as Record<number, number>;
    let right = 0;
    const picks: string[] = [];
    q.items.forEach((it, i) => {
      if (typeof map[i] === "number" && q.categories[map[i]] !== undefined) {
        picks.push(`${it.name} → ${q.categories[map[i]]}`);
        if (map[i] === it.category) right++;
      }
    });
    if (picks.length > 0) {
      userText = picks.join("; ");
      short = `${right}/${q.items.length}`;
    }
    earned = round1((right / q.items.length) * pts);
    isCorrect = right === q.items.length;
  }

  return {
    qId: q.id,
    ...(answered ? { raw } : {}),
    qText: q.text,
    skill: q.skill,
    type: q.type,
    earned,
    pts,
    isCorrect,
    answered,
    short,
    userText,
    correctText,
  };
}

/** Score, percentage, level and skill breakdown from the details. */
export function withTotals<T extends Omit<Submission, "score" | "maxScore" | "percentage" | "letter" | "skillBreakdown">>(sub: T): T & Pick<Submission, "score" | "maxScore" | "percentage" | "letter" | "skillBreakdown"> {
  let score = 0;
  let maxScore = 0;
  const skillBreakdown: Submission["skillBreakdown"] = {};
  for (const d of sub.details) {
    score = round1(score + d.earned);
    maxScore += d.pts;
    const sb = (skillBreakdown[d.skill] ??= { earned: 0, total: 0 });
    sb.total += d.pts;
    sb.earned = round1(sb.earned + d.earned);
  }
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  return { ...sub, score, maxScore, percentage, letter: calculateLetterGrade(percentage), skillBreakdown };
}

export interface GradeMeta {
  studentName: string;
  classGroup: string;
  grade: number;
  term: TermChoice;
  variant: Variant;
  durationSec: number;
  examId: string;
  examTitle?: string;
  now?: Date;
  id?: string;
}

export function gradeExam(qs: Question[], answers: AnswerMap, meta: GradeMeta): Submission {
  const now = meta.now ?? new Date();
  return withTotals({
    id: meta.id ?? `sub_${now.getTime()}_${Math.random().toString(36).slice(2, 8)}`,
    examId: meta.examId,
    ...(meta.examTitle ? { examTitle: meta.examTitle } : {}),
    studentName: meta.studentName,
    classGroup: meta.classGroup,
    grade: meta.grade,
    term: termChoiceToStored(meta.term),
    variant: meta.variant,
    durationSec: meta.durationSec,
    date: dateTimeString(now),
    details: qs.map((q) => scoreQuestion(q, answers[q.id])),
  });
}

/** Apply a teacher's hand mark to one answer. */
function applyOverride(d: AnswerDetail): AnswerDetail {
  if (d.override === "correct") return { ...d, earned: d.pts, isCorrect: true };
  if (d.override === "incorrect") return { ...d, earned: 0, isCorrect: false };
  return d;
}

/**
 * Re-scores a submission against the current question bank (after the teacher adds accepted
 * answers or fixes a key). Answers the teacher marked by hand keep their mark.
 */
export function rescoreSubmission(sub: Submission, byId: Map<string, Question>): Submission {
  const details = sub.details.map((d) => {
    if (d.override) return applyOverride(d);
    const q = d.qId ? byId.get(d.qId) : undefined;
    if (!q) return d;
    if (d.raw !== undefined) return scoreQuestion(q, d.raw);
    // Older records kept only the text of written answers.
    if (q.type === "fill" && d.answered !== false && d.userText && d.userText !== "Хариулаагүй") {
      const ok = isFillAnswerMatched(d.userText, q.acceptedAnswers, q);
      return { ...d, earned: ok ? d.pts : 0, isCorrect: ok };
    }
    return d;
  });
  return withTotals({ ...sub, details });
}

/** Marks one answer correct / incorrect by hand, or (mark = null) hands it back to automatic scoring. */
export function overrideAnswer(sub: Submission, qId: string, mark: "correct" | "incorrect" | null, byId: Map<string, Question>): Submission {
  const details = sub.details.map((d) => {
    if (d.qId !== qId) return d;
    if (mark) return applyOverride({ ...d, override: mark });
    const { override: _drop, ...rest } = d;
    void _drop;
    const q = byId.get(qId);
    if (q && rest.raw !== undefined) return scoreQuestion(q, rest.raw);
    if (q?.type === "fill" && rest.userText && rest.userText !== "Хариулаагүй") {
      const ok = isFillAnswerMatched(rest.userText, q.acceptedAnswers, q);
      return { ...rest, earned: ok ? rest.pts : 0, isCorrect: ok };
    }
    return rest;
  });
  return withTotals({ ...sub, details });
}
