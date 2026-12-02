"use client";

import { Check, Home, Minus, Printer, X } from "lucide-react";
import { generateStudentRecommendation } from "@/lib/analysis";
import { termExamName } from "@/lib/curriculum";
import { formatTime } from "@/lib/format";
import { LEVEL_META, calculateLetterGrade } from "@/lib/levels";
import type { Submission } from "@/lib/types";

/** The finished exam comes back like a marked notebook page: score and level in red pen. */
export function ResultView({ result: r, classConclusion, onHome }: { result: Submission; classConclusion: string; onHome: () => void }) {
  const level = calculateLetterGrade(r.percentage);
  const rec = generateStudentRecommendation(r);
  const examLabel = r.examTitle ?? `${termExamName(r.term)}, ${r.variant} вариант`;

  return (
    <div className="sheet-in max-w-4xl mx-auto space-y-5">
      <section className="sheet margin-rule overflow-hidden [--margin:36px] sm:[--margin:56px]">
        <div className="pl-[52px] sm:pl-[80px] pr-4 sm:pr-8 py-7 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-6 items-start">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ok-ink inline-flex items-center gap-1.5">
              <Check className="w-4 h-4" strokeWidth={3} /> Шалгалт бүртгэгдлээ
            </p>
            <h1 className="text-[2rem] font-extrabold tracking-[-0.02em] leading-tight text-ink mt-1.5">{r.studentName}</h1>
            <p className="text-[15px] text-ink-soft mt-1">
              {r.classGroup} анги, {examLabel}
            </p>
            <dl className="flex flex-wrap gap-x-10 gap-y-3 mt-6">
              <div>
                <dt className="text-[13px] text-ink-soft">Гүйцэтгэл</dt>
                <dd className="text-[2.25rem] font-extrabold leading-none mt-1 tabular-nums text-school">{r.percentage}%</dd>
              </div>
              <div>
                <dt className="text-[13px] text-ink-soft">Түвшин</dt>
                <dd className="text-[2.25rem] font-extrabold leading-none mt-1 tabular-nums">{level}</dd>
                <dd className="text-xs text-ink-soft mt-1">{LEVEL_META[level].range}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-ink-soft">Зарцуулсан хугацаа</dt>
                <dd className="text-[2.25rem] font-extrabold leading-none mt-1 tabular-nums">{formatTime(r.durationSec)}</dd>
              </div>
            </dl>
          </div>
          {/* Red-pen mark, the way a teacher grades a notebook page */}
          <div className="relative w-44 h-36 shrink-0 -rotate-3 select-none" aria-label={`Оноо ${r.score} / ${r.maxScore}, ${level} түвшин`}>
            <svg viewBox="0 0 176 144" className="absolute inset-0 w-full h-full" aria-hidden>
              <path d="M 92 10 C 146 6, 170 40, 166 76 C 162 116, 124 136, 82 134 C 36 132, 8 106, 10 70 C 12 34, 44 10, 104 14" fill="none" stroke="var(--color-pen)" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-pen font-hand leading-none">
              <span className="text-[3rem] font-bold">{level}</span>
              <span className="text-[1.75rem] font-bold tabular-nums">
                {r.score}/{r.maxScore}
              </span>
            </div>
          </div>
        </div>

        <div className="pl-[52px] sm:pl-[80px] pr-4 sm:pr-8 pb-7">
          <div className="rounded-xl bg-school-tint px-5 py-4">
            <p className="text-[15px] font-semibold text-ink leading-relaxed">{rec.summaryLevel}</p>
            {rec.strongText && <p className="text-sm text-ok-ink mt-2">{rec.strongText}</p>}
            <p className="text-sm text-half-ink mt-1">{rec.weakText}</p>
            <p className="text-sm text-ink-soft mt-3 pt-3 border-t border-line">
              <span className="font-semibold text-ink">{r.classGroup} ангийн дүн: </span>
              {classConclusion}
            </p>
          </div>

          <h2 className="text-[15px] font-bold text-ink mt-7 mb-3">Чадвар тус бүрийн эзэмшилт</h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
            {Object.entries(r.skillBreakdown).map(([code, v]) => {
              const pct = v.total > 0 ? Math.round((v.earned / v.total) * 100) : 0;
              return (
                <li key={code}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-bold text-school tabular-nums">{code}</span>
                    <span className="text-ink-soft tabular-nums">
                      {v.earned}/{v.total} оноо, <span className="font-semibold text-ink">{pct}%</span>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-grid overflow-hidden">
                    <div className={`h-full rounded-full ${pct >= 80 ? "bg-crest-green" : pct >= 50 ? "bg-crest-yellow" : "bg-crest-red"}`} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="no-print flex flex-wrap gap-3 mt-8">
            <button type="button" onClick={onHome} className="h-12 px-6 rounded-xl bg-school hover:bg-school-dark text-white font-bold inline-flex items-center gap-2 transition-colors">
              <Home className="w-4 h-4" />
              Нүүр хуудас
            </button>
            <button type="button" onClick={() => window.print()} className="h-12 px-5 rounded-xl border border-line bg-white text-ink font-semibold inline-flex items-center gap-2 hover:border-[#9fb2cf] transition-colors">
              <Printer className="w-4 h-4" />
              Хэвлэх
            </button>
          </div>
        </div>
      </section>

      {/* Each answer, marked in the margin */}
      <section className="sheet margin-rule [--margin:36px] sm:[--margin:56px]" aria-labelledby="answers-h">
        <h2 id="answers-h" className="pl-[52px] sm:pl-[80px] pr-4 sm:pr-6 pt-6 pb-2 text-[17px] font-bold text-ink">
          Асуулт тус бүр
        </h2>
        <ol>
          {r.details.map((d, i) => {
            const Mark = d.isCorrect ? Check : d.earned > 0 ? Minus : X;
            const tone = d.isCorrect ? "text-crest-green" : d.earned > 0 ? "text-[#b7791f]" : "text-pen";
            return (
              <li key={d.qId ?? i} className="relative pl-[52px] sm:pl-[80px] pr-4 sm:pr-6 py-4 border-t border-grid">
                <span className={`absolute left-0 w-[36px] sm:w-[56px] top-4 flex flex-col items-center ${tone}`} aria-label={d.isCorrect ? "Зөв" : d.earned > 0 ? "Хагас зөв" : "Буруу"}>
                  <Mark className="w-6 h-6" strokeWidth={3} />
                </span>
                <div className="flex items-start justify-between gap-4">
                  <p className="text-[15px] font-semibold text-ink leading-snug">
                    <span className="text-ink-soft tabular-nums mr-1.5">{i + 1}.</span>
                    {d.qText}
                  </p>
                  <span className="shrink-0 text-sm font-bold tabular-nums text-ink">
                    {d.earned}/{d.pts}
                  </span>
                </div>
                <p className="text-sm text-ink-soft mt-1.5">
                  Таны хариулт: <span className="text-school font-semibold">{d.userText}</span>
                </p>
                {!d.isCorrect && (
                  <p className="text-sm text-ink-soft mt-0.5">
                    Зөв хариулт: <span className="text-ok-ink font-semibold">{d.correctText}</span>
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
