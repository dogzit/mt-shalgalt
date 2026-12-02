import { describe, expect, it } from "vitest";
import { isFillAnswerMatched } from "@/lib/grading";
import { INITIAL_QUESTIONS } from "@/lib/data/questions";

const ok = (user: string, accepted: string[]) => expect(isFillAnswerMatched(user, accepted), `"${user}" vs ${JSON.stringify(accepted)}`).toBe(true);
const no = (user: string, accepted: string[]) => expect(isFillAnswerMatched(user, accepted), `"${user}" vs ${JSON.stringify(accepted)}`).toBe(false);

describe("lenient fill-in answers", () => {
  it("accepts the teacher's example: HDD / hard written as хатуу хард диск", () => {
    const acc = ["HDD", "hard"];
    ok("хатуу хард диск", acc);
    ok("Хатуу диск", acc);
    ok("hatuu hard disk", acc);
    ok("hard disk drive", acc);
    ok("харддиск", acc);
    ok("хард", acc);
  });

  it("accepts Cyrillic/Latin spellings, suffixes and small typos", () => {
    ok("CPU", ["Central Processing Unit"]);
    ok("central procesing unit", ["Central Processing Unit"]);
    ok("Random Access Memory", ["RAM"]);
    ok("техник хангамжийн", ["техник хангамж"]);
    ok("давталтай", ["давталттай"]);
    ok("hardware", ["техник", "техник хангамж"]);
    ok("массив", ["array"]);
    ok("8 bit", ["8", "найм"]);
    ok("50-70 см", ["50", "60", "70", "50 см"]);
  });

  it("still rejects wrong answers", () => {
    no("програм хангамж", ["техник", "техник хангамж", "hardware"]);
    no("бит", ["байт", "byte"]);
    no("байт", ["бит", "bit"]);
    no("18", ["8", "найм", "8 бит"]);
    no("30-50", ["50", "60", "70"]);
    no("гаргах", ["Оролтын", "оруулах", "input"]);
    no("SSD", ["HDD", "hard"]);
    no("", ["HDD"]);
    no("Random Access Memory", ["Read Only Memory"]);
  });

  it("keeps every accepted answer in the original bank correct", () => {
    for (const q of INITIAL_QUESTIONS) {
      if (q.type !== "fill") continue;
      for (const a of q.acceptedAnswers) expect(isFillAnswerMatched(a, q.acceptedAnswers, q), `${q.id}: ${a}`).toBe(true);
    }
  });
});
