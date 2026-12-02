"use client";

import { BookOpen, CalendarDays, ClipboardList, Clock3, ListChecks, Loader2, Play, Sigma, UserRound } from "lucide-react";
import { CURRICULUM_DATA, GRADES, getSectionsForGrade, getSkillsForGradeTerm, termExamName } from "@/lib/curriculum";
import { DEFAULT_EXAM_MINUTES, getQuestionsForExam } from "@/lib/grading";
import type { CustomExamSummary, QuestionSummary, TermChoice } from "@/lib/types";

export type VariantChoice = "А" | "Б" | "random";

interface Props {
  summaries: QuestionSummary[];
  customExams: CustomExamSummary[];
  mode: "term" | "custom";
  setMode: (m: "term" | "custom") => void;
  customExam: CustomExamSummary | undefined;
  setCustomId: (id: string) => void;
  grade: number;
  setGrade: (g: number) => void;
  term: TermChoice;
  setTerm: (t: TermChoice) => void;
  variant: VariantChoice;
  setVariant: (v: VariantChoice) => void;
  lastName: string;
  setLastName: (v: string) => void;
  firstName: string;
  setFirstName: (v: string) => void;
  section: string;
  setSection: (s: string) => void;
  starting: boolean;
  onStart: () => void;
}

const termText = (t: TermChoice) => (t === "all" ? "Жилийн эцэс" : `${t}-р улирал`);

const lineInput =
  "w-full h-11 px-0 bg-transparent border-0 border-b-2 border-line text-lg font-semibold text-school placeholder:text-[#9aa7bf] placeholder:font-normal focus:outline-none focus:border-school transition-colors";

export function StudentHome(p: Props) {
  const { summaries, grade: g, term: t, variant: v, mode, customExam } = p;
  const skillTerm = mode === "custom" && customExam ? customExam.term : t;
  const units = getSkillsForGradeTerm(g, skillTerm);
  const preview = getQuestionsForExam(summaries, g, t, v === "random" ? "А" : v);
  const sections = getSectionsForGrade(g);
  const countA = getQuestionsForExam(summaries, g, t, "А").length;
  const countB = getQuestionsForExam(summaries, g, t, "Б").length;
  const spec =
    mode === "custom" && customExam
      ? { minutes: customExam.durationMin, count: customExam.count, points: customExam.points }
      : { minutes: DEFAULT_EXAM_MINUTES, count: preview.length, points: preview.reduce((s, q) => s + (Number(q.points) || 1), 0) };
  const canStart = spec.count > 0;
  const examName = mode === "custom" && customExam ? customExam.title : termExamName(t);

  return (
    <div className="sheet-in">
      <div className="mb-8">
        <h1 className="text-[2rem] sm:text-[2.5rem] font-extrabold tracking-[-0.025em] leading-[1.1] text-ink text-balance">Мэдээллийн технологийн шалгалт</h1>
        <p className="text-base text-ink-soft mt-2 max-w-[60ch]">Ангиа сонгоод, нэрээ бичиж шалгалтаа эхлүүлнэ үү. Асуултын дараалал сурагч бүрд өөр байна.</p>
      </div>

      {/* Grade: seven squares on the grid */}
      <section aria-labelledby="grade-h" className="mb-8">
        <div className="flex items-baseline justify-between gap-3 mb-3">
          <h2 id="grade-h" className="text-[15px] font-bold text-ink">
            Анги
          </h2>
          <a href={CURRICULUM_DATA[g].bookUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-school hover:underline inline-flex items-center gap-1.5">
            <BookOpen className="w-4 h-4" />
            {g}-р ангийн сурах бичиг
          </a>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 sm:gap-3" role="radiogroup" aria-label="Анги">
          {GRADES.map((gn) => {
            const active = gn === g;
            const n = summaries.filter((q) => q.grade === gn).length;
            return (
              <button
                key={gn}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => p.setGrade(gn)}
                className={`aspect-square sm:aspect-[5/4] rounded-xl border text-left p-3 flex flex-col justify-between transition-[background-color,border-color,box-shadow] ${
                  active ? "bg-school border-school text-white shadow-[var(--shadow-lift)]" : "bg-white border-line text-ink hover:border-school/60 hover:shadow-[var(--shadow-sheet)]"
                }`}
              >
                <span className="text-[2rem] sm:text-[2.5rem] font-extrabold leading-none tracking-[-0.03em] tabular-nums">{gn}</span>
                <span className={`text-xs font-medium leading-tight ${active ? "text-blue-100" : "text-ink-soft"}`}>
                  анги
                  <span className="hidden sm:inline">, {n} асуулт</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Which exam */}
        <section aria-labelledby="exam-h" className="lg:col-span-7 sheet p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h2 id="exam-h" className="text-[17px] font-bold text-ink">
              Шалгалт
            </h2>
            {p.customExams.length > 0 && (
              <div role="tablist" aria-label="Шалгалтын төрөл" className="inline-flex p-1 gap-1 rounded-[10px] bg-school-tint/70 border border-line">
                {(
                  [
                    ["term", "Улирлын"],
                    ["custom", `Багшийн (${p.customExams.length})`],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={mode === m}
                    onClick={() => p.setMode(m)}
                    className={`h-8 px-3 rounded-md text-sm font-semibold transition-colors ${mode === m ? "bg-white text-school shadow-[0_1px_2px_rgb(20_33_61/0.12)]" : "text-ink-soft hover:text-ink"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {mode === "custom" && customExam ? (
            <div role="radiogroup" aria-label="Багшийн шалгалт" className="space-y-2">
              {p.customExams.map((e) => {
                const sel = e.id === customExam.id;
                return (
                  <button
                    key={e.id}
                    type="button"
                    role="radio"
                    aria-checked={sel}
                    onClick={() => p.setCustomId(e.id)}
                    className={`w-full text-left px-4 py-3.5 rounded-xl border flex items-center gap-4 transition-colors ${
                      sel ? "border-school bg-school-tint/60" : "border-line hover:border-school/50"
                    }`}
                  >
                    <ClipboardList className={`w-5 h-5 shrink-0 ${sel ? "text-school" : "text-ink-soft"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold text-ink">{e.title}</span>
                      <span className="block text-[13px] text-ink-soft mt-0.5 tabular-nums">
                        {termText(e.term)}, {e.count} асуулт, {e.points} оноо, {e.durationMin} минут
                      </span>
                    </span>
                    <span aria-hidden className={`w-5 h-5 rounded-full border-2 shrink-0 grid place-items-center ${sel ? "border-school" : "border-line"}`}>
                      {sel && <span className="w-2.5 h-2.5 rounded-full bg-school" />}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div role="radiogroup" aria-label="Улирал" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {([1, 2, 3, "all"] as const).map((tn) => {
                const sel = tn === t;
                const n = tn === "all" ? summaries.filter((q) => q.grade === g).length : summaries.filter((q) => q.grade === g && q.term === tn).length;
                return (
                  <button
                    key={tn}
                    type="button"
                    role="radio"
                    aria-checked={sel}
                    onClick={() => p.setTerm(tn)}
                    className={`h-[4.5rem] px-3 rounded-xl border text-left flex flex-col justify-center transition-colors ${
                      sel ? "border-school bg-school text-white" : "border-line bg-white text-ink hover:border-school/50"
                    }`}
                  >
                    <span className="font-bold text-[15px]">{tn === "all" ? "Жилийн эцэс" : `${tn}-р улирал`}</span>
                    <span className={`text-xs mt-0.5 tabular-nums ${sel ? "text-blue-100" : "text-ink-soft"}`}>{tn === "all" ? `бүх улирал, ${n} асуулт` : `${n} асуулт`}</span>
                  </button>
                );
              })}
            </div>
          )}

          <details open className="group mt-6 border-t border-grid pt-4">
            <summary className="flex items-center justify-between gap-3 cursor-pointer list-none text-[15px] font-semibold text-ink">
              <span className="inline-flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-school" />
                Энэ шалгалтаар шалгах чадвар
                <span className="text-ink-soft font-medium tabular-nums">({units.length})</span>
              </span>
              <span className="text-sm text-school group-open:hidden">Харах</span>
              <span className="text-sm text-school hidden group-open:inline">Хураах</span>
            </summary>
            <ul className="mt-3 space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {units.map((u) => (
                <li key={u.code} className="flex gap-3 text-sm leading-snug">
                  <span className="shrink-0 w-12 font-bold text-school tabular-nums">{u.code}</span>
                  <span className="text-ink">{u.desc}</span>
                </li>
              ))}
            </ul>
          </details>
        </section>

        {/* Who is taking it — a notebook sheet with its margin rule */}
        <section aria-labelledby="who-h" className="lg:col-span-5 sheet margin-rule [--margin:22px] sm:[--margin:52px] pl-10 sm:pl-[4.5rem] pr-4 sm:pr-6 py-6">
          <UserRound aria-hidden className="hidden sm:block absolute left-[15px] top-[1.65rem] w-5 h-5 text-pen" />
          <h2 id="who-h" className="text-[17px] font-bold text-ink mb-5">
            Сурагч
          </h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-5">
            <label className="block">
              <span className="block text-[13px] font-semibold text-ink-soft">Овог</span>
              <input value={p.lastName} onChange={(e) => p.setLastName(e.target.value)} maxLength={60} autoComplete="family-name" placeholder="Батболд" className={lineInput} />
            </label>
            <label className="block">
              <span className="block text-[13px] font-semibold text-ink-soft">Нэр</span>
              <input
                value={p.firstName}
                onChange={(e) => p.setFirstName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !p.starting && canStart && p.onStart()}
                maxLength={60}
                autoComplete="given-name"
                placeholder="Тэмүүлэн"
                className={lineInput}
              />
            </label>
          </div>

          <div className="mt-6">
            <span className="block text-[13px] font-semibold text-ink-soft mb-2">Бүлэг</span>
            <div role="radiogroup" aria-label="Бүлэг" className="flex flex-wrap gap-0">
              {sections.map((sec) => {
                const sel = p.section === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    role="radio"
                    aria-checked={sel}
                    onClick={() => p.setSection(sec)}
                    className={`w-11 h-11 sm:w-12 sm:h-12 -ml-px first:ml-0 first:rounded-l-lg last:rounded-r-lg border text-[15px] font-bold transition-colors relative ${
                      sel ? "bg-school border-school text-white z-10" : "bg-white border-line text-ink hover:bg-school-tint"
                    }`}
                  >
                    {g}
                    {sec}
                  </button>
                );
              })}
            </div>
          </div>

          {mode === "term" && (
            <div className="mt-6">
              <span className="block text-[13px] font-semibold text-ink-soft mb-2">Вариант</span>
              <div role="radiogroup" aria-label="Вариант" className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["А", "А вариант", `${countA} асуулт`],
                    ["Б", "Б вариант", `${countB} асуулт`],
                    ["random", "Санамсаргүй", "А эсвэл Б"],
                  ] as const
                ).map(([val, label, sub]) => {
                  const sel = v === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      role="radio"
                      aria-checked={sel}
                      onClick={() => p.setVariant(val)}
                      className={`h-14 rounded-lg border px-2 flex flex-col items-center justify-center transition-colors ${
                        sel ? "border-school bg-school-tint text-school" : "border-line text-ink hover:border-school/50"
                      }`}
                    >
                      <span className="text-sm font-bold">{label}</span>
                      <span className="text-[11px] text-ink-soft tabular-nums">{sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <dl className="mt-7 grid grid-cols-3 border-y border-grid py-3">
            {[
              [Clock3, "Хугацаа", `${spec.minutes} мин`],
              [CalendarDays, "Асуулт", `${spec.count}`],
              [Sigma, "Нийт оноо", `${spec.points}`],
            ].map(([Icon, label, val]) => {
              const I = Icon as typeof Clock3;
              return (
                <div key={label as string}>
                  <dt className="text-xs text-ink-soft inline-flex items-center gap-1.5">
                    <I className="w-3.5 h-3.5" />
                    {label as string}
                  </dt>
                  <dd className="text-xl font-extrabold text-ink tabular-nums mt-0.5">{val as string}</dd>
                </div>
              );
            })}
          </dl>

          {canStart ? (
            <button
              type="button"
              onClick={p.onStart}
              disabled={p.starting}
              className="mt-6 w-full min-h-14 py-2 px-4 rounded-xl bg-school hover:bg-school-dark disabled:opacity-60 text-white inline-flex items-center justify-center gap-3 shadow-[var(--shadow-lift)] transition-colors"
            >
              {p.starting ? <Loader2 className="w-5 h-5 animate-spin shrink-0" /> : <Play className="w-5 h-5 fill-current shrink-0" />}
              <span className="text-left leading-tight min-w-0">
                <span className="block text-base font-bold">Шалгалт эхлүүлэх</span>
                <span className="block text-[13px] text-blue-100 truncate">
                  {g}
                  {p.section}, {examName}
                </span>
              </span>
            </button>
          ) : (
            <p className="mt-6 rounded-xl bg-half text-half-ink text-sm font-medium px-4 py-3">Энэ улиралд одоогоор асуулт алга. Багш асуулт нэмсний дараа шалгалт өгөх боломжтой.</p>
          )}
        </section>
      </div>
    </div>
  );
}
