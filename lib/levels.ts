import type { Level } from "@/lib/types";

/** 8-level scale from the main app: VIII is the top level (90–100%). */
export const LEVEL_ORDER: Level[] = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

export const LEVEL_META: Record<Level, { range: string; badge: string; hex: string }> = {
  VIII: { range: "90–100%", badge: "bg-emerald-100 text-emerald-800 border-emerald-300", hex: "#10b981" },
  VII: { range: "80–89%", badge: "bg-teal-100 text-teal-800 border-teal-300", hex: "#14b8a6" },
  VI: { range: "70–79%", badge: "bg-blue-100 text-school border-blue-300", hex: "#0052A5" },
  V: { range: "60–69%", badge: "bg-indigo-100 text-indigo-800 border-indigo-300", hex: "#6366f1" },
  IV: { range: "50–59%", badge: "bg-amber-100 text-amber-800 border-amber-300", hex: "#f59e0b" },
  III: { range: "40–49%", badge: "bg-orange-100 text-orange-800 border-orange-300", hex: "#f97316" },
  II: { range: "30–39%", badge: "bg-rose-100 text-rose-700 border-rose-300", hex: "#fb7185" },
  I: { range: "0–29%", badge: "bg-red-100 text-red-900 border-red-300", hex: "#dc2626" },
};

export function calculateLetterGrade(pct: number): Level {
  if (pct >= 90) return "VIII";
  if (pct >= 80) return "VII";
  if (pct >= 70) return "VI";
  if (pct >= 60) return "V";
  if (pct >= 50) return "IV";
  if (pct >= 40) return "III";
  if (pct >= 30) return "II";
  return "I";
}

export function countLevels(percentages: number[]): Record<Level, number> {
  const counts = Object.fromEntries(LEVEL_ORDER.map((l) => [l, 0])) as Record<Level, number>;
  for (const p of percentages) counts[calculateLetterGrade(p)]++;
  return counts;
}
