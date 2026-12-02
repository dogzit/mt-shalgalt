"use client";

import { ArrowRight, Check, Lightbulb } from "lucide-react";
import { OPTION_LETTERS } from "@/lib/format";
import type { AnswerValue, ExamItem } from "@/lib/types";

interface Props {
  q: ExamItem;
  value: AnswerValue | undefined;
  onChange: (v: AnswerValue) => void;
}

const optionRow = (on: boolean) =>
  `w-full text-left min-h-14 px-3 py-2.5 rounded-xl border flex items-center gap-3.5 transition-[background-color,border-color] ${
    on ? "border-school bg-school-tint" : "border-line bg-white hover:border-school/50 hover:bg-paper"
  }`;

export function QuestionInput({ q, value, onChange }: Props) {
  if (q.type === "single") {
    return (
      <div className="space-y-2.5 max-w-[46rem]" role="radiogroup" aria-label="Хариултын сонголт">
        {q.options.map((opt, i) => {
          const on = value === i;
          return (
            <button key={i} type="button" role="radio" aria-checked={on} onClick={() => onChange(i)} className={optionRow(on)}>
              <span
                className={`w-9 h-9 rounded-md grid place-items-center text-[15px] font-extrabold shrink-0 border ${
                  on ? "bg-school border-school text-white" : "bg-paper border-line text-ink-soft"
                }`}
              >
                {OPTION_LETTERS[i] || i + 1}
              </span>
              <span className="text-base font-medium text-ink">{opt}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (q.type === "multiple") {
    const picked = Array.isArray(value) ? (value as number[]) : [];
    const toggle = (i: number) => onChange(picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i]);
    return (
      <div className="space-y-2.5 max-w-[46rem]">
        {q.options.map((opt, i) => {
          const on = picked.includes(i);
          return (
            <button key={i} type="button" role="checkbox" aria-checked={on} onClick={() => toggle(i)} className={optionRow(on)}>
              <span className={`w-9 h-9 rounded-md grid place-items-center shrink-0 border ${on ? "bg-school border-school text-white" : "bg-paper border-line"}`}>
                {on && <Check className="w-5 h-5" strokeWidth={3} />}
              </span>
              <span className="text-base font-medium text-ink">{opt}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (q.type === "fill") {
    return (
      <div className="max-w-[40rem]">
        <label htmlFor={`fill-${q.id}`} className="block text-[13px] font-semibold text-ink-soft">
          Таны хариулт
        </label>
        <input
          id={`fill-${q.id}`}
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Энд бичнэ үү"
          className="w-full h-14 px-0 bg-transparent border-0 border-b-2 border-line text-2xl font-semibold text-school placeholder:text-[#a9b5ca] placeholder:font-normal focus:outline-none focus:border-school transition-colors"
        />
        <p className="text-[13px] text-ink-soft mt-2.5 leading-relaxed">
          Том, жижиг үсэг, цэг таслал, кирилл эсвэл латин бичиг ялгахгүй. Утга нь зөв бол зөвд тооцно.
        </p>
        {q.hint && (
          <p className="mt-3 inline-flex items-start gap-2 text-sm text-half-ink bg-half rounded-lg px-3 py-2">
            <Lightbulb className="w-4 h-4 mt-0.5 shrink-0" /> {q.hint}
          </p>
        )}
      </div>
    );
  }

  if (q.type === "match") {
    const map = (value || {}) as Record<number, string>;
    return (
      <div className="max-w-[52rem]">
        <p className="text-sm text-ink-soft mb-3">Зүүн талын ойлголт бүрд тохирохыг баруун талаас сонгоно уу.</p>
        <ol className="space-y-2.5">
          {q.lefts.map((left, l) => (
            <li key={l} className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-2 md:gap-3 p-3 rounded-xl border border-line bg-white">
              <span className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-md bg-paper border border-line grid place-items-center text-sm font-bold text-ink-soft tabular-nums shrink-0">{l + 1}</span>
                <span className="text-base font-semibold text-ink">{left}</span>
              </span>
              <ArrowRight className="hidden md:block w-4 h-4 text-ink-soft" />
              <select
                aria-label={`${left}: тохирох хариулт`}
                value={map[l] ?? ""}
                onChange={(e) => {
                  const next = { ...map };
                  if (e.target.value) next[l] = e.target.value;
                  else delete next[l];
                  onChange(next);
                }}
                className={`h-11 px-3 rounded-lg border text-[15px] font-medium focus:outline-none focus:ring-2 focus:ring-school/20 transition-colors ${
                  map[l] ? "border-school bg-school-tint text-school" : "border-line bg-white text-ink"
                }`}
              >
                <option value="">Сонгох…</option>
                {q.rights.map((r, i) => (
                  <option key={i} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  // candy: sort items into two baskets
  const assign = (value || {}) as Record<number, number>;
  const basketTone = ["bg-school text-white border-school", "bg-crest-red text-white border-crest-red"];
  return (
    <div className="max-w-[52rem]">
      <p className="text-sm text-ink-soft mb-3">Зүйл бүрийг тохирох сагсанд оруулна уу.</p>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
        {q.items.map((item, i) => {
          const chosen = assign[i];
          return (
            <li key={i} className={`p-3 rounded-xl border bg-white ${chosen !== undefined ? "border-school/50" : "border-line"}`}>
              <p className="text-base font-semibold text-ink mb-2.5">{item}</p>
              <div className="flex flex-wrap gap-1.5">
                {q.categories.map((cat, c) => {
                  const on = chosen === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={on}
                      onClick={() => onChange({ ...assign, [i]: c })}
                      className={`h-8 px-3 rounded-md border text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        on ? basketTone[c % 2] : "bg-paper text-ink-soft border-line hover:text-ink"
                      }`}
                    >
                      {on && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                      {cat}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {q.categories.map((cat, c) => {
          const inside = q.items.filter((_, i) => assign[i] === c);
          return (
            <div key={c} className="rounded-xl border-2 border-dashed border-line p-3 min-h-[5.5rem]">
              <p className="flex items-center justify-between text-sm font-bold text-ink mb-2">
                <span className="inline-flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${c % 2 === 0 ? "bg-school" : "bg-crest-red"}`} />
                  {cat}
                </span>
                <span className="text-ink-soft font-semibold tabular-nums">{inside.length}</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {inside.length ? (
                  inside.map((it, k) => (
                    <span key={k} className="px-2.5 py-1 rounded-md bg-paper border border-line text-[13px] font-medium text-ink">
                      {it}
                    </span>
                  ))
                ) : (
                  <span className="text-[13px] text-[#8a96ad]">Хоосон</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
