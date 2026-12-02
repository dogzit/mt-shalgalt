/**
 * Question-by-question results matrix (from the "3 (4).html" teacher page):
 * one row per student, one column per question of a single exam,
 * with per-question averages and level counts underneath.
 */
import { customExamId, getQuestionsForExam, termExamId } from "@/lib/grading";
import { storedTermToChoice, termChoiceToStored, termLabel } from "@/lib/curriculum";
import { calculateLetterGrade, countLevels } from "@/lib/levels";
import { OPTION_LETTERS, round1 } from "@/lib/format";
import type { AnswerDetail, CustomExam, Level, Question, QuestionType, StoredTerm, Submission, Variant } from "@/lib/types";

export interface ExamInfo {
  id: string;
  label: string;
  grade: number;
  term: StoredTerm;
  variant: Variant;
  count: number;
  /** Preferred column order (question ids). */
  orderIds: string[];
  codePrefix: string;
  custom?: CustomExam;
}

export interface MatrixColumn {
  qId: string;
  code: string;
  pts: number;
  skill: string;
  text: string;
  type?: QuestionType;
  /** Correct answer in matrix-cell form (option letter, accepted text), when it fits. */
  correctShort: string;
}

export type CellStatus = "correct" | "partial" | "incorrect" | "missing";

export interface MatrixCell {
  status: CellStatus;
  short: string;
  earned: number;
  pts: number;
  userText: string;
  correctText: string;
  override?: "correct" | "incorrect";
}

export interface MatrixRow {
  sub: Submission;
  cells: Record<string, MatrixCell>;
}

export interface QuestionStat {
  qId: string;
  earned: number;
  possible: number;
  avgPct: number;
}

export interface MatrixSummary {
  perQuestion: QuestionStat[];
  overallAvgPct: number;
  grandEarned: number;
  grandPossible: number;
  levelCounts: Record<Level, number>;
}

export type MatrixSort = "name_asc" | "name_desc" | "group_name_asc" | "score_desc";

const TERM_ORDER = (t: StoredTerm) => (typeof t === "number" ? t : 4);

export const examLabel = (grade: number, term: StoredTerm, variant: Variant) => `${grade}-р анги, ${termLabel(term)}, ${variant} вариант`;

export function examIdOf(s: Submission): string {
  return s.examId ?? termExamId(Number(s.grade), s.term, s.variant || "А");
}

/** Only submissions that recorded which question each answer belongs to can go in the matrix. */
export function hasMatrixData(s: Submission): boolean {
  return Array.isArray(s.details) && s.details.some((d) => !!d.qId);
}

export function termExamInfo(bank: Question[], grade: number, term: StoredTerm, variant: Variant, count = 0): ExamInfo {
  return {
    id: termExamId(grade, term, variant),
    label: examLabel(grade, term, variant),
    grade,
    term,
    variant,
    count,
    orderIds: getQuestionsForExam(bank, grade, storedTermToChoice(term), variant).map((q) => q.id),
    codePrefix: variant,
  };
}

export function customExamInfo(exam: CustomExam, count = 0): ExamInfo {
  return {
    id: customExamId(exam.id),
    label: `${exam.title} (${exam.grade}-р анги)`,
    grade: exam.grade,
    term: termChoiceToStored(exam.term),
    variant: "А",
    count,
    orderIds: exam.questionIds,
    codePrefix: "Д",
    custom: exam,
  };
}

/** Term exams that have results, plus every teacher-made exam. */
export function listExams(subs: Submission[], bank: Question[], customExams: CustomExam[]): ExamInfo[] {
  const counts = new Map<string, number>();
  const firstSub = new Map<string, Submission>();
  for (const s of subs) {
    if (!hasMatrixData(s)) continue;
    const id = examIdOf(s);
    counts.set(id, (counts.get(id) ?? 0) + 1);
    if (!firstSub.has(id)) firstSub.set(id, s);
  }
  const termExams: ExamInfo[] = [];
  for (const [id, s] of firstSub) {
    if (!id.startsWith("term:")) continue;
    termExams.push(termExamInfo(bank, Number(s.grade), s.term, s.variant || "А", counts.get(id)));
  }
  termExams.sort((a, b) => a.grade - b.grade || TERM_ORDER(a.term) - TERM_ORDER(b.term) || a.variant.localeCompare(b.variant, "mn"));
  const custom = [...customExams]
    .sort((a, b) => a.grade - b.grade || b.createdAt.localeCompare(a.createdAt))
    .map((e) => customExamInfo(e, counts.get(customExamId(e.id)) ?? 0));
  // Results of a teacher-made exam that has since been deleted stay visible.
  const known = new Set(custom.map((e) => e.id));
  const orphaned: ExamInfo[] = [];
  for (const [id, s] of firstSub) {
    if (!id.startsWith("exam:") || known.has(id)) continue;
    orphaned.push({
      id,
      label: `${s.examTitle ?? "Шалгалт"} (${s.grade}-р анги, устгагдсан)`,
      grade: Number(s.grade),
      term: s.term,
      variant: s.variant || "А",
      count: counts.get(id) ?? 0,
      orderIds: s.details.map((d) => d.qId).filter((q): q is string => !!q),
      codePrefix: "Д",
    });
  }
  return [...termExams, ...custom, ...orphaned];
}

function correctShortOf(q: Question | undefined): string {
  if (!q) return "";
  if (q.type === "single") return OPTION_LETTERS[q.correct] ?? "";
  if (q.type === "multiple") return q.correct.map((i) => OPTION_LETTERS[i]).sort().join(",");
  if (q.type === "fill") return q.acceptedAnswers[0] ?? "";
  return "";
}

/**
 * Columns follow the exam's question order. Term exams show only questions someone answered;
 * teacher-made exams always show all their questions. Questions since removed go last.
 */
export function buildColumns(subs: Submission[], bank: Question[], exam: ExamInfo): MatrixColumn[] {
  const firstSeen = new Map<string, AnswerDetail>();
  const maxPts = new Map<string, number>();
  for (const s of subs) {
    for (const d of s.details || []) {
      if (!d.qId) continue;
      if (!firstSeen.has(d.qId)) firstSeen.set(d.qId, d);
      maxPts.set(d.qId, Math.max(maxPts.get(d.qId) ?? 0, Number(d.pts) || 0));
    }
  }
  const byId = new Map(bank.map((q) => [q.id, q]));
  const ordered = [
    ...exam.orderIds.filter((id) => (exam.custom ? byId.has(id) || firstSeen.has(id) : firstSeen.has(id))),
    ...[...firstSeen.keys()].filter((id) => !exam.orderIds.includes(id)),
  ];
  return ordered.map((qId, i) => {
    const q = byId.get(qId);
    const d = firstSeen.get(qId);
    return {
      qId,
      code: `${exam.codePrefix}${i + 1}`,
      pts: maxPts.get(qId) || q?.points || d?.pts || 1,
      skill: q?.skill ?? d?.skill ?? "",
      text: q?.text ?? d?.qText ?? "",
      type: q?.type ?? d?.type,
      correctShort: correctShortOf(q),
    };
  });
}

export function cellFor(sub: Submission, col: MatrixColumn): MatrixCell {
  const d = sub.details?.find((x) => x.qId === col.qId);
  if (!d) return { status: "missing", short: "—", earned: 0, pts: col.pts, userText: "Энэ асуулт ирээгүй", correctText: "" };
  const status: CellStatus = d.isCorrect ? "correct" : d.earned > 0 ? "partial" : "incorrect";
  return {
    status,
    short: d.short || "—",
    earned: d.earned,
    pts: d.pts,
    userText: d.userText,
    correctText: d.correctText,
    ...(d.override ? { override: d.override } : {}),
  };
}

export function buildRows(subs: Submission[], columns: MatrixColumn[]): MatrixRow[] {
  return subs.map((sub) => ({ sub, cells: Object.fromEntries(columns.map((c) => [c.qId, cellFor(sub, c)])) }));
}

/** A question's average only counts students who actually got that question. */
export function summarize(rows: MatrixRow[], columns: MatrixColumn[]): MatrixSummary {
  const perQuestion = columns.map((c) => {
    let earned = 0;
    let possible = 0;
    for (const r of rows) {
      const cell = r.cells[c.qId];
      if (!cell || cell.status === "missing") continue;
      earned += cell.earned;
      possible += cell.pts;
    }
    return { qId: c.qId, earned: round1(earned), possible, avgPct: possible > 0 ? Math.round((earned / possible) * 100) : 0 };
  });
  const n = rows.length;
  return {
    perQuestion,
    overallAvgPct: n > 0 ? Math.round(rows.reduce((a, r) => a + r.sub.percentage, 0) / n) : 0,
    grandEarned: round1(rows.reduce((a, r) => a + (Number(r.sub.score) || 0), 0)),
    grandPossible: round1(rows.reduce((a, r) => a + (Number(r.sub.maxScore) || 0), 0)),
    levelCounts: countLevels(rows.map((r) => r.sub.percentage)),
  };
}

export function filterAndSort(subs: Submission[], opts: { groups: string[]; search: string; sort: MatrixSort }): Submission[] {
  const term = opts.search.trim().toLowerCase();
  const filtered = subs.filter((s) => {
    if (opts.groups.length > 0 && !opts.groups.includes(s.classGroup)) return false;
    if (term && !`${s.studentName} ${s.classGroup}`.toLowerCase().includes(term)) return false;
    return true;
  });
  const byName = (a: Submission, b: Submission) => a.studentName.localeCompare(b.studentName, "mn");
  return [...filtered].sort((a, b) => {
    switch (opts.sort) {
      case "name_asc":
        return byName(a, b);
      case "name_desc":
        return byName(b, a);
      case "score_desc":
        return b.score - a.score || byName(a, b);
      case "group_name_asc":
      default:
        return a.classGroup.localeCompare(b.classGroup, "mn", { numeric: true }) || byName(a, b);
    }
  });
}

/** Flat table for CSV: answer and points per question, then totals. */
export function exportTable(rows: MatrixRow[], columns: MatrixColumn[], summary: MatrixSummary) {
  const headers = [
    "№",
    "Бүлэг",
    "Сурагчийн нэр",
    ...columns.flatMap((c) => [`${c.code} Хариулт`, `${c.code} Оноо (${c.pts})`]),
    "Нийт оноо",
    "Дээд оноо",
    "Хувь (%)",
    "Түвшин",
  ];
  const dataRows = rows.map((r, i) => [
    i + 1,
    r.sub.classGroup,
    r.sub.studentName,
    ...columns.flatMap((c) => [r.cells[c.qId].short, r.cells[c.qId].status === "missing" ? "" : r.cells[c.qId].earned]),
    r.sub.score,
    r.sub.maxScore,
    r.sub.percentage,
    `${calculateLetterGrade(r.sub.percentage)} түвшин`,
  ]);
  const avgRow = ["", "", "Асуулт бүрийн дундаж гүйцэтгэл (%)", ...summary.perQuestion.flatMap((q) => ["", `${q.avgPct}%`]), "", "", `${summary.overallAvgPct}%`, ""];
  const totalRow = [
    "",
    "",
    "Асуулт бүрийн нийт авсан оноо",
    ...summary.perQuestion.flatMap((q) => ["", `${q.earned}/${q.possible}`]),
    summary.grandEarned,
    summary.grandPossible,
    "",
    "",
  ];
  return { headers, dataRows, avgRow, totalRow };
}
