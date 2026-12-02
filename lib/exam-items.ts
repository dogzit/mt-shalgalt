import { shuffleArray } from "@/lib/grading";
import type { AnswerMap, ExamItem, PublicQuestion, Question } from "@/lib/types";

/** Strips everything that would give the answer away. Runs on the server. */
export function toPublicQuestion(q: Question): PublicQuestion {
  const base = { id: q.id, skill: q.skill, points: q.points, text: q.text, ...(q.image ? { image: q.image } : {}) };
  switch (q.type) {
    case "single":
    case "multiple":
      return { ...base, type: q.type, options: q.options };
    case "fill":
      return { ...base, type: "fill", ...(q.hint ? { hint: q.hint } : {}) };
    case "match":
      return {
        ...base,
        type: "match",
        lefts: q.pairs.map((p) => p.left),
        rights: [...new Set(q.pairs.map((p) => p.right))].sort((a, b) => a.localeCompare(b, "mn")),
      };
    case "candy":
      return { ...base, type: "candy", categories: q.categories, items: q.items.map((it) => it.name) };
  }
}

/** Each student gets their own question order, option order and candy order. */
export function prepareExamItems(qs: PublicQuestion[], rand: () => number = Math.random): ExamItem[] {
  return shuffleArray(qs, rand).map((q): ExamItem => {
    if (q.type === "single" || q.type === "multiple") {
      const order = shuffleArray(q.options.map((_, i) => i), rand);
      return { ...q, options: order.map((i) => q.options[i]), optionOrder: order };
    }
    if (q.type === "candy") {
      const order = shuffleArray(q.items.map((_, i) => i), rand);
      return { ...q, items: order.map((i) => q.items[i]), itemOrder: order };
    }
    return { ...q };
  });
}

/** Converts answers given on the shuffled screen back to the bank's own option / item order. */
export function toOriginalAnswers(items: ExamItem[], shown: AnswerMap): AnswerMap {
  const out: AnswerMap = {};
  for (const q of items) {
    const v = shown[q.id];
    if (v === undefined) continue;
    if (q.type === "single" && typeof v === "number") out[q.id] = q.optionOrder ? q.optionOrder[v] : v;
    else if (q.type === "multiple" && Array.isArray(v)) out[q.id] = (v as number[]).map((i) => (q.optionOrder ? q.optionOrder[i] : i));
    else if (q.type === "candy" && v && typeof v === "object") {
      out[q.id] = Object.fromEntries(
        Object.entries(v as Record<number, number>).map(([shownIdx, cat]) => [q.itemOrder ? q.itemOrder[Number(shownIdx)] : Number(shownIdx), cat])
      );
    } else out[q.id] = v;
  }
  return out;
}
