import { CURRICULUM_DATA, GRADE_SECTIONS } from "@/lib/data/curriculum-data";
import type { SkillUnit, StoredTerm, TermChoice } from "@/lib/types";

export { CURRICULUM_DATA, GRADE_SECTIONS };

export const GRADES = [6, 7, 8, 9, 10, 11, 12] as const;
export const FINAL_TERM_LABEL = "Жилийн эцэс";

export function getSectionsForGrade(grade: number): string[] {
  return GRADE_SECTIONS[Number(grade)] || ["А", "Б", "В", "Г", "Д"];
}

export type SkillWithTerm = SkillUnit & { termLabel: string };

/** Skills for a grade and term; term "all" (year-end exam) covers all three terms. */
export function getSkillsForGradeTerm(grade: number, term: TermChoice | number | string): SkillWithTerm[] {
  const g = CURRICULUM_DATA[Number(grade)];
  if (!g) return [];
  if (String(term) === "all" || String(term) === "4") {
    return [1, 2, 3].flatMap((t) => (g.terms[t] || []).map((x) => ({ ...x, termLabel: `${t}-р улирал` })));
  }
  return (g.terms[Number(term)] || []).map((x) => ({ ...x, termLabel: `${term}-р улирал` }));
}

export function termChoiceToStored(t: TermChoice): StoredTerm {
  return t === "all" ? FINAL_TERM_LABEL : t;
}

export function storedTermToChoice(t: StoredTerm): TermChoice {
  return t === FINAL_TERM_LABEL ? "all" : (Number(t) as 1 | 2 | 3);
}

export function termLabel(t: StoredTerm): string {
  return t === FINAL_TERM_LABEL ? "Жилийн эцэс" : `${t}-р улирал`;
}

/** "1-р улирлын шалгалт" / "Жилийн эцсийн шалгалт" */
export function termExamName(t: StoredTerm | TermChoice): string {
  return t === FINAL_TERM_LABEL || t === "all" ? "Жилийн эцсийн шалгалт" : `${t}-р улирлын шалгалт`;
}
