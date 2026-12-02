import { getSkillsForGradeTerm } from "@/lib/curriculum";
import type { Question, Submission } from "@/lib/types";

/** Picks the curriculum skill whose keywords/description best match the question text. */
export function aiDetectSkillForQuestion(grade: number, term: number | string, text: string): string {
  const skills = getSkillsForGradeTerm(grade, term);
  if (skills.length === 0) return `${grade}.1а`;
  const txt = (text || "").toLowerCase();
  let best = skills[0].code;
  let bestScore = -1;
  for (const s of skills) {
    let score = 0;
    for (const kw of s.keywords || []) if (txt.includes(kw.toLowerCase())) score += 3;
    for (const w of s.desc.toLowerCase().split(/[\s,().]+/).filter((w) => w.length >= 4)) if (txt.includes(w)) score += 1;
    if (score > bestScore) {
      bestScore = score;
      best = s.code;
    }
  }
  return best;
}

export function generateStudentRecommendation(sub: Submission) {
  const skills = getSkillsForGradeTerm(sub.grade, sub.term === "Жилийн эцэс" ? "all" : sub.term);
  const entries = Object.entries(sub.skillBreakdown || {}).map(([code, v]) => ({
    code,
    pct: v.total > 0 ? Math.round((v.earned / v.total) * 100) : 0,
    desc: skills.find((s) => s.code === code)?.desc ?? "",
  }));
  const strong = entries.filter((e) => e.pct >= 80);
  const moderate = entries.filter((e) => e.pct >= 50 && e.pct < 80);
  const weak = entries.filter((e) => e.pct < 50);

  let summaryLevel: string;
  if (sub.percentage >= 90) summaryLevel = "Онцгой сайн эзэмшсэн (VIII түвшин). Олимпиадын болон ахисан түвшний бодлогоор чадвараа гүнзгийрүүлэх зөвлөмжтэй.";
  else if (sub.percentage >= 80) summaryLevel = "Сайн эзэмшсэн (VII түвшин). Жижиг алдаануудаа хянаж, бие даан дадлага хийвэл дээд түвшинд хүрэх бүрэн боломжтой.";
  else if (sub.percentage >= 60) summaryLevel = "Дундаж буюу хангалттай түвшин (V–VI түвшин). Онолын ойлголтоо практик жишээтэй холбон бататгах шаардлагатай.";
  else if (sub.percentage >= 50) summaryLevel = "Суурь түвшинд эзэмшсэн (IV түвшин). Сурах бичгийн үндсэн сэдвүүдийг дахин уншиж, нөхөх даалгавар ажиллана уу.";
  else summaryLevel = "Нэмэлт дэмжлэг шаардлагатай (I–III түвшин). Багшаас ганцаарчилсан зөвлөгөө авч, суурь чадваруудаа сэргээн давтана уу.";

  const weakText =
    weak.length > 0
      ? `Дахин давтах чадвар: ${weak.map((w) => `${w.code} (${w.pct}%)`).join(", ")}.`
      : moderate.length > 0
        ? `Бататгах чадвар: ${moderate.map((m) => `${m.code} (${m.pct}%)`).join(", ")}.`
        : "Бүх чадварыг жигд өндөр түвшинд эзэмшсэн байна.";
  const strongText = strong.length > 0 ? `Сайн эзэмшсэн чадвар: ${strong.map((s) => `${s.code} (${s.pct}%)`).join(", ")}.` : "";

  return { summaryLevel, weakText, strongText, fullText: `${summaryLevel} ${strongText} ${weakText}`.trim() };
}

export function generateClassAnalysis(subs: Submission[], gradeFilter: string, classGroupFilter: string) {
  if (subs.length === 0) {
    return {
      title: "Мэдээлэл хараахан бүртгэгдээгүй байна",
      conclusion: "Сонгосон анги, бүлэгт шалгалт өгсөн сурагч одоогоор алга байна.",
      recommendation: "Сурагчдаар шалгалт өгүүлсний дараа анги тус бүрийн дүгнэлт автоматаар бодогдоно.",
    };
  }
  const avg = Math.round(subs.reduce((s, x) => s + x.percentage, 0) / subs.length);
  const passRate = Math.round((subs.filter((x) => x.percentage >= 50).length / subs.length) * 100);
  const qualityRate = Math.round((subs.filter((x) => x.percentage >= 70).length / subs.length) * 100);

  const skillMap: Record<string, { earned: number; total: number }> = {};
  for (const sub of subs) {
    for (const [code, v] of Object.entries(sub.skillBreakdown || {})) {
      const m = (skillMap[code] ??= { earned: 0, total: 0 });
      m.earned += v.earned;
      m.total += v.total;
    }
  }
  const skillArr = Object.entries(skillMap)
    .map(([code, v]) => ({ code, pct: v.total > 0 ? Math.round((v.earned / v.total) * 100) : 0 }))
    .sort((a, b) => a.pct - b.pct);
  const weakest = skillArr[0];
  const strongest = skillArr[skillArr.length - 1];
  const low = subs.filter((s) => s.percentage < 50).map((s) => `${s.studentName} (${s.classGroup})`);

  const title =
    classGroupFilter !== "all" ? `${classGroupFilter} бүлэг` : gradeFilter !== "all" ? `${gradeFilter}-р ангийн нэгдсэн дүн` : "Нийт 6–12-р ангийн нэгдсэн дүн";

  const conclusion =
    `${title}-ийн ${subs.length} сурагчийн дундаж гүйцэтгэл ${avg}%, амжилт (IV–VIII түвшин) ${passRate}%, чанар (VI–VIII түвшин) ${qualityRate}% байна.` +
    (strongest ? ` Хамгийн сайн эзэмшсэн чадвар: ${strongest.code} (${strongest.pct}%).` : "") +
    (weakest ? ` Хамгийн бага гүйцэтгэлтэй чадвар: ${weakest.code} (${weakest.pct}%).` : "");

  let recommendation =
    weakest && weakest.pct < 70
      ? `Дараагийн бататгах хичээлээр «${weakest.code}» чадварын агуулгыг жишээ бодлого, схем ашиглан дахин тайлбарлах шаардлагатай.`
      : "Ангийн суралцахуйн зорилтын эзэмшилт жигд сайн байгаа тул дараагийн ахисан түвшний бүтээлч даалгаварт шилжихийг зөвлөж байна.";
  if (low.length > 0) {
    recommendation += ` Нэмэлт давтлагад хамруулах сурагчид (${low.length}): ${low.slice(0, 6).join(", ")}${low.length > 6 ? " гэх мэт" : ""}.`;
  }
  return { title, conclusion, recommendation };
}

/**
 * Parses pasted numbered questions, assigns a skill to each and splits equivalent
 * items (same skill + type + points) alternately into variant А and Б.
 */
export function parseBulkQuestions(rawText: string, grade: number, term: number): Question[] {
  const blocks = rawText.split(/\n(?=\s*\d+[.)]\s+)/).map((b) => b.trim()).filter(Boolean);
  const ansRe = /\(?\s*(?:хариу|зөв хариу|answer)\s*[:-]\s*([^)\n]+)\)?/i;

  const parsed = blocks.map((block) => {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    let title = lines[0].replace(/^\d+[.)]\s*/, "").trim();
    let inlineAns = "";
    const m = block.match(ansRe);
    if (m) {
      inlineAns = m[1].trim();
      title = title.replace(ansRe, "").trim();
    }
    const optLines = lines.slice(1).filter((l) => /^[а-гa-d1-4][.)]\s*/i.test(l));
    const skill = aiDetectSkillForQuestion(grade, term, block);
    if (optLines.length >= 2) {
      let correct = 0;
      const options = optLines.map((ol, i) => {
        let t = ol.replace(/^[а-гa-d1-4][.)]\s*/i, "").trim();
        if (t.includes("*") || t.includes("✓") || /\(зөв\)/i.test(t)) {
          correct = i;
          t = t.replace(/[*✓]|\(зөв\)/gi, "").trim();
        }
        return t;
      });
      return { grade, term, skill, type: "single" as const, points: 1, text: title, options, correct };
    }
    const acceptedAnswers = inlineAns ? inlineAns.split(/[/|]/).map((s) => s.trim()).filter(Boolean) : ["хариулт"];
    return { grade, term, skill, type: "fill" as const, points: 2, orderIndependent: true, text: title, acceptedAnswers, hint: `AI чадвар: ${skill}` };
  });

  const buckets: Record<string, typeof parsed> = {};
  for (const item of parsed) (buckets[`${item.skill}_${item.type}_${item.points}`] ??= []).push(item);

  const out: Question[] = [];
  for (const [key, group] of Object.entries(buckets)) {
    group.forEach((item, idx) => {
      out.push({
        ...item,
        id: `q_ai_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        variant: idx % 2 === 0 ? "А" : "Б",
        pairGroup: `ai_${key}_${Math.floor(idx / 2)}`,
      });
    });
  }
  return out;
}

/** Re-splits a grade+term's questions into А/Б, alternating within the same skill and points. */
export function autoBalanceVariants(bank: Question[], grade: number, term: number): Question[] {
  const target = bank.filter((q) => q.grade === grade && q.term === term);
  const sorted = [...target].sort((a, b) => a.skill.localeCompare(b.skill) || a.points - b.points);
  const map = new Map(sorted.map((q, i) => [q.id, i % 2 === 0 ? ("А" as const) : ("Б" as const)]));
  return bank.map((q) => (map.has(q.id) ? { ...q, variant: map.get(q.id) } : q));
}
