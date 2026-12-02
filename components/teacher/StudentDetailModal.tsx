"use client";

import { useState } from "react";
import { Check, Loader2, Printer, RotateCcw, X } from "lucide-react";
import { Modal } from "@/components/Modal";
import { useTeacherData } from "@/components/teacher/TeacherData";
import { generateStudentRecommendation } from "@/lib/analysis";
import { termLabel } from "@/lib/curriculum";
import { LEVEL_META, calculateLetterGrade } from "@/lib/levels";


/** One student's answer sheet. The teacher can mark any answer right or wrong by hand. */
export function StudentDetailModal({ subId, focusQId, onClose }: { subId: string; focusQId?: string; onClose: () => void }) {
  const { submissions, markAnswer } = useTeacherData();
  const sub = submissions.find((s) => s.id === subId);
  const [busy, setBusy] = useState<string | null>(null);
  if (!sub) return null;

  const lv = calculateLetterGrade(sub.percentage);
  const rec = generateStudentRecommendation(sub);

  async function mark(qId: string, m: "correct" | "incorrect" | null) {
    setBusy(qId);
    await markAnswer(sub!.id, qId, m);
    setBusy(null);
  }

  return (
    <Modal onClose={onClose} className="max-w-3xl max-h-[88vh] flex flex-col" label="Сурагчийн шалгалтын хуудас">
      <div className="p-5 border-b border-line flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-ink">
            {sub.studentName} <span className="font-medium text-ink-soft">({sub.classGroup})</span>
          </h3>
          <p className="text-sm text-ink-soft mt-0.5">
            {sub.examTitle ?? `${termLabel(sub.term)}, ${sub.variant} вариант`}. Оноо {sub.score}/{sub.maxScore} ({sub.percentage}%),{" "}
            <span className={`px-1.5 py-0.5 rounded border text-xs font-bold ${LEVEL_META[lv].badge}`}>{lv} түвшин</span>. {sub.date}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Хаах" className="p-2 rounded-lg text-[#8a96ad] hover:bg-paper shrink-0">
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="p-5 overflow-y-auto space-y-3">
        <div className="p-4 rounded-xl bg-school-tint">
          <p className="text-sm font-semibold text-ink">{rec.summaryLevel}</p>
          {rec.strongText && <p className="text-sm text-ok-ink mt-1">{rec.strongText}</p>}
          <p className="text-sm text-half-ink mt-1">{rec.weakText}</p>
        </div>
        {sub.details.length === 0 ? (
          <p className="text-sm text-ink-soft">
            Асуулт бүрийн хариулт хадгалагдаагүй. Чадварын задаргаа:{" "}
            {Object.entries(sub.skillBreakdown || {})
              .map(([k, v]) => `${k}: ${v.earned}/${v.total}`)
              .join(", ")}
          </p>
        ) : (
          sub.details.map((d, i) => {
            const tone = d.isCorrect ? "border-[#a7dcb7] bg-ok/50" : d.earned > 0 ? "border-[#ecd27a] bg-half/50" : "border-[#f3c4c8] bg-bad/40";
            return (
              <div key={d.qId ?? i} className={`p-3.5 rounded-xl border ${tone} ${focusQId && d.qId === focusQId ? "ring-2 ring-school" : ""}`}>
                <div className="flex justify-between gap-3 text-sm font-semibold text-ink mb-1">
                  <span>
                    {i + 1}. <span className="text-ink-soft font-medium">[{d.skill}]</span> {d.qText}
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {d.earned}/{d.pts}
                  </span>
                </div>
                <p className="text-sm text-ink">
                  <span className="text-ink-soft">Хариулт:</span> {d.userText}
                </p>
                {!d.isCorrect && (
                  <p className="text-sm text-ok-ink mt-0.5">
                    <span className="text-ink-soft">Зөв хариулт:</span> {d.correctText}
                  </p>
                )}
                {d.qId && (
                  <div className="no-print flex flex-wrap items-center gap-2 mt-2">
                    {d.override && <span className="text-[11px] font-semibold text-school">Багш гараар {d.override === "correct" ? "зөв" : "буруу"} гэж тэмдэглэсэн</span>}
                    {busy === d.qId ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#8a96ad]" />
                    ) : (
                      <>
                        {!(d.isCorrect && d.override === "correct") && (
                          <button
                            type="button"
                            onClick={() => mark(d.qId!, "correct")}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold border border-[#a7dcb7] text-ok-ink bg-white hover:bg-ok"
                          >
                            <Check className="w-3.5 h-3.5" /> Зөв гэж тооцох
                          </button>
                        )}
                        {!(d.override === "incorrect") && d.earned > 0 && (
                          <button
                            type="button"
                            onClick={() => mark(d.qId!, "incorrect")}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold border border-[#f3c4c8] text-pen bg-white hover:bg-bad"
                          >
                            <X className="w-3.5 h-3.5" /> Буруу гэж тооцох
                          </button>
                        )}
                        {d.override && (
                          <button
                            type="button"
                            onClick={() => mark(d.qId!, null)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold border border-line text-ink bg-white hover:bg-paper"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Автоматаар дүгнэх
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
      <div className="p-4 border-t border-line flex justify-between items-center">
        <button
          type="button"
          onClick={() => window.print()}
          className="px-3.5 py-2 rounded-lg text-school font-semibold text-sm inline-flex items-center gap-1.5 hover:bg-school-tint"
        >
          <Printer className="w-4 h-4" />
          Хэвлэх
        </button>
        <button type="button" onClick={onClose} className="px-5 py-2 rounded-lg bg-ink text-white text-sm font-semibold">
          Хаах
        </button>
      </div>
    </Modal>
  );
}

