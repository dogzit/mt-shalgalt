export type Variant = "А" | "Б";
export type QuestionVariant = Variant | "АБ";
/** A selected exam scope: one term, or "all" for the year-end exam. */
export type TermChoice = 1 | 2 | 3 | "all";
/** What a submission stores: the term number, or "Жилийн эцэс" for the year-end exam. */
export type StoredTerm = number | "Жилийн эцэс";
export type Level = "I" | "II" | "III" | "IV" | "V" | "VI" | "VII" | "VIII";
export type QuestionType = "single" | "multiple" | "fill" | "match" | "candy";

export interface SkillUnit {
  code: string;
  unit: string;
  desc: string;
  keywords?: string[];
}

export interface GradeCurriculum {
  title: string;
  subtitle: string;
  bookUrl: string;
  terms: Record<number, SkillUnit[]>;
}

interface QuestionBase {
  id: string;
  grade: number;
  term: number;
  variant?: QuestionVariant;
  pairGroup?: string;
  skill: string;
  points: number;
  text: string;
  image?: string;
}

export interface SingleQuestion extends QuestionBase {
  type: "single";
  options: string[];
  correct: number;
}
export interface MultipleQuestion extends QuestionBase {
  type: "multiple";
  options: string[];
  correct: number[];
}
export interface FillQuestion extends QuestionBase {
  type: "fill";
  acceptedAnswers: string[];
  hint?: string;
  orderIndependent?: boolean;
}
export interface MatchQuestion extends QuestionBase {
  type: "match";
  pairs: { left: string; right: string }[];
}
export interface CandyQuestion extends QuestionBase {
  type: "candy";
  categories: string[];
  items: { name: string; category: number }[];
}

export type Question = SingleQuestion | MultipleQuestion | FillQuestion | MatchQuestion | CandyQuestion;

/**
 * A question as one student sees it: question order and option order shuffled.
 * `optionOrder[i]` is the original index of the option shown at position i, so answers
 * can be reported against the teacher's (unshuffled) option letters.
 */
export type ExamQuestion = Question & { optionOrder?: number[] };

export type AnswerValue = number | number[] | string | Record<number, string> | Record<number, number>;
export type AnswerMap = Record<string, AnswerValue | undefined>;

/** A question as sent to students: everything needed to answer it, nothing that reveals the answer. */
interface PublicBase {
  id: string;
  skill: string;
  points: number;
  text: string;
  image?: string;
}
export type PublicQuestion =
  | (PublicBase & { type: "single"; options: string[] })
  | (PublicBase & { type: "multiple"; options: string[] })
  | (PublicBase & { type: "fill"; hint?: string })
  | (PublicBase & { type: "match"; lefts: string[]; rights: string[] })
  | (PublicBase & { type: "candy"; categories: string[]; items: string[] });

/** A public question as one student sees it, with options/items shuffled. `*Order[i]` = original index shown at i. */
export type ExamItem = PublicQuestion & { optionOrder?: number[]; itemOrder?: number[] };

/** An exam the teacher put together from the question bank. */
export interface CustomExam {
  id: string;
  title: string;
  grade: number;
  term: TermChoice;
  durationMin: number;
  questionIds: string[];
  active: boolean;
  createdAt: string;
}

/** Which exam a student is taking: a term exam built from the bank, or a teacher-made exam. */
export type ExamSource =
  | { kind: "term"; grade: number; term: TermChoice; variant: Variant }
  | { kind: "custom"; examId: string };

/** Light per-question info the student home page needs for counts (no text, no answers). */
export interface QuestionSummary {
  id: string;
  grade: number;
  term: number;
  variant?: QuestionVariant;
  points: number;
}

export interface CustomExamSummary {
  id: string;
  title: string;
  grade: number;
  term: TermChoice;
  durationMin: number;
  count: number;
  points: number;
}

export interface AnswerDetail {
  /** Question id — needed to line answers up in the teacher matrix. Old records lack it. */
  qId?: string;
  /** The student's answer in the bank's own (unshuffled) option order, kept so it can be re-scored. */
  raw?: AnswerValue;
  /** Set when the teacher marked this answer by hand; re-scoring leaves it alone. */
  override?: "correct" | "incorrect";
  qText: string;
  skill: string;
  type?: QuestionType;
  earned: number;
  pts: number;
  isCorrect: boolean;
  answered?: boolean;
  /** Short form for a matrix cell, e.g. "Б", "А,В", "3/4". */
  short?: string;
  userText: string;
  correctText: string;
}

export interface Submission {
  id: string;
  /** "term:8|1|А" for a term exam, "exam:<id>" for a teacher-made exam. Missing on old records. */
  examId?: string;
  examTitle?: string;
  studentName: string;
  classGroup: string;
  grade: number;
  term: StoredTerm;
  variant: Variant;
  score: number;
  maxScore: number;
  percentage: number;
  letter: Level;
  durationSec: number;
  date: string;
  skillBreakdown: Record<string, { earned: number; total: number }>;
  details: AnswerDetail[];
}
