import { describe, expect, it } from "vitest";
import { INITIAL_QUESTIONS } from "@/lib/data/questions";
import { gradeExam, getQuestionsForExam, isFillAnswerMatched, overrideAnswer, rescoreSubmission, scoreQuestion, termExamId } from "@/lib/grading";
import { prepareExamItems, toOriginalAnswers, toPublicQuestion } from "@/lib/exam-items";
import { buildColumns, buildRows, customExamInfo, filterAndSort, listExams, summarize, termExamInfo } from "@/lib/matrix";
import { makeDemoSubmissions } from "@/lib/demo";
import { calculateLetterGrade } from "@/lib/levels";
import type { CustomExam, Question, SingleQuestion, Submission } from "@/lib/types";

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const single: SingleQuestion = {
  id: "t1", grade: 8, term: 1, variant: "А", skill: "8.1а", type: "single", points: 2,
  text: "?", options: ["a", "b", "c", "d"], correct: 2,
};
const meta = { studentName: "x", classGroup: "8А", grade: 8, term: 1 as const, variant: "А" as const, durationSec: 5, examId: termExamId(8, 1, "А") };

describe("exam items sent to students", () => {
  it("never include the answer", () => {
    for (const q of INITIAL_QUESTIONS) {
      const pub = JSON.stringify(toPublicQuestion(q));
      expect(pub).not.toMatch(/"correct"|"acceptedAnswers"|"pairs"|"category"/);
    }
  });

  it("map shuffled answers back to the bank's option letters", () => {
    const [item] = prepareExamItems([toPublicQuestion(single)], seeded(7));
    if (item.type !== "single") throw new Error("type");
    const shownCorrect = item.options.indexOf("c");
    const answers = toOriginalAnswers([item], { t1: shownCorrect });
    expect(answers.t1).toBe(2);
    expect(scoreQuestion(single, answers.t1)).toMatchObject({ earned: 2, isCorrect: true, short: "В" });
  });

  it("map shuffled candy items back too", () => {
    const candy = INITIAL_QUESTIONS.find((q) => q.type === "candy")!;
    if (candy.type !== "candy") throw new Error("type");
    const [item] = prepareExamItems([toPublicQuestion(candy)], seeded(11));
    if (item.type !== "candy") throw new Error("type");
    // Put every shown item in its true category.
    const shown = Object.fromEntries(item.items.map((name, i) => [i, candy.items.find((it) => it.name === name)!.category]));
    const d = scoreQuestion(candy, toOriginalAnswers([item], { [candy.id]: shown })[candy.id]);
    expect(d.isCorrect).toBe(true);
  });
});

describe("grading", () => {
  it("gives partial credit on multiple choice when every pick is right", () => {
    const q = { ...single, type: "multiple" as const, correct: [0, 2], points: 2 };
    expect(scoreQuestion(q, [0]).earned).toBe(1);
    expect(scoreQuestion(q, [0, 1]).earned).toBe(0);
    expect(scoreQuestion(q, [2, 0])).toMatchObject({ earned: 2, isCorrect: true, short: "А,В" });
  });

  it("matches fill answers loosely, like the original", () => {
    expect(isFillAnswerMatched("8 Бит", ["8 бит"])).toBe(true);
    expect(isFillAnswerMatched("1024, 2048", ["2048 1024"])).toBe(true);
    expect(isFillAnswerMatched("7", ["8"])).toBe(false);
  });

  it("uses the main app's I–VIII scale (VIII = 90–100%)", () => {
    expect(calculateLetterGrade(95)).toBe("VIII");
    expect(calculateLetterGrade(50)).toBe("IV");
    expect(calculateLetterGrade(10)).toBe("I");
  });

  it("totals a whole exam and keeps question ids", () => {
    const qs = getQuestionsForExam(INITIAL_QUESTIONS, 8, 1, "А");
    const sub = gradeExam(qs, {}, meta);
    expect(sub.maxScore).toBe(qs.reduce((a, q) => a + q.points, 0));
    expect(sub.score).toBe(0);
    expect(sub.details.every((d) => d.qId)).toBe(true);
  });

  it("re-scores after the teacher adds an accepted answer, and keeps hand marks", () => {
    const fill: Question = { id: "f1", grade: 8, term: 1, skill: "8.2а", type: "fill", points: 1, text: "?", acceptedAnswers: ["SSD"] };
    const sub = gradeExam([fill, single], { f1: "флаш", t1: 0 }, meta);
    expect(sub.score).toBe(0);
    const marked = overrideAnswer(sub, "t1", "correct", new Map([["t1", single]]));
    expect(marked.score).toBe(2);
    const bank = new Map<string, Question>([["f1", { ...fill, acceptedAnswers: ["SSD", "флаш"] }], ["t1", single]]);
    const re = rescoreSubmission(marked, bank);
    expect(re.score).toBe(3);
    expect(re.details.find((d) => d.qId === "t1")!.override).toBe("correct");
    const auto = overrideAnswer(re, "t1", null, bank);
    expect(auto.score).toBe(1);
  });
});

describe("matrix", () => {
  const exam = termExamInfo(INITIAL_QUESTIONS, 8, 1, "А");
  const subs = makeDemoSubmissions(INITIAL_QUESTIONS, exam, 6, seeded(3));

  it("has one column per exam question, in bank order", () => {
    const cols = buildColumns(subs, INITIAL_QUESTIONS, exam);
    expect(cols.map((c) => c.qId)).toEqual(getQuestionsForExam(INITIAL_QUESTIONS, 8, 1, "А").map((q) => q.id));
    expect(cols[0].code).toBe("А1");
  });

  it("per-question totals add up to the students' scores", () => {
    const cols = buildColumns(subs, INITIAL_QUESTIONS, exam);
    const sum = summarize(buildRows(subs, cols), cols);
    const fromCols = sum.perQuestion.reduce((a, q) => a + q.earned, 0);
    expect(Math.round(fromCols * 10) / 10).toBe(sum.grandEarned);
    expect(Object.values(sum.levelCounts).reduce((a, b) => a + b, 0)).toBe(subs.length);
  });

  it("lists term exams with results and every teacher-made exam", () => {
    const legacy = { ...subs[0], id: "old", examId: undefined, details: [] } as Submission;
    const custom: CustomExam = { id: "e1", title: "Сорил", grade: 7, term: 2, durationMin: 20, questionIds: ["q7_1_2"], active: true, createdAt: "2026-12-01" };
    const list = listExams([...subs, legacy], INITIAL_QUESTIONS, [custom]);
    expect(list.map((e) => [e.id, e.count])).toEqual([
      [termExamId(8, 1, "А"), 6],
      ["exam:e1", 0],
    ]);
    const cols = buildColumns([], INITIAL_QUESTIONS, customExamInfo(custom));
    expect(cols.map((c) => c.code)).toEqual(["Д1"]);
  });

  it("does not count a question against students who never got it", () => {
    const cols = buildColumns(subs, INITIAL_QUESTIONS, exam);
    const trimmed = { ...subs[0], details: subs[0].details.slice(1) };
    const rows = buildRows([trimmed], cols);
    const missing = cols.find((c) => c.qId === subs[0].details[0].qId)!;
    expect(rows[0].cells[missing.qId].status).toBe("missing");
    expect(summarize(rows, cols).perQuestion.find((q) => q.qId === missing.qId)!.possible).toBe(0);
  });

  it("filters by several groups and sorts by score", () => {
    const out = filterAndSort(subs, { groups: ["8А", "8Б"], search: "", sort: "score_desc" });
    expect(out.every((s) => ["8А", "8Б"].includes(s.classGroup))).toBe(true);
    expect(out.map((s) => s.score)).toEqual([...out.map((s) => s.score)].sort((a, b) => b - a));
  });
});

