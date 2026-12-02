"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, ImageIcon, Loader2, Send, SkipForward } from "lucide-react";
import { Modal } from "@/components/Modal";
import { QuestionInput } from "@/components/student/QuestionInput";
import { formatTime } from "@/lib/format";
import { termExamName } from "@/lib/curriculum";
import { isAnswered } from "@/lib/grading";
import type { AnswerMap, AnswerValue, ExamItem, QuestionType, TermChoice, Variant } from "@/lib/types";

const TYPE_LABEL: Record<QuestionType, string> = {
  single: "Нэг зөв хариулт сонгоно",
  multiple: "Хэд хэдэн зөв хариулт сонгоно",
  fill: "Хариултаа бичнэ",
  match: "Зөв харгалзуулна",
  candy: "Зүйлсийг сагсанд ангилна",
};

interface Props {
  items: ExamItem[];
  index: number;
  setIndex: (i: number) => void;
  answers: AnswerMap;
  setAnswer: (qId: string, v: AnswerValue) => void;
  secondsLeft: number;
  studentName: string;
  classGroup: string;
  variant: Variant;
  term: TermChoice;
  title?: string;
  submitting: boolean;
  onSubmit: () => void;
}

export function ExamView({ items: qs, index, setIndex, answers, setAnswer, secondsLeft, studentName, classGroup, variant, term, title, submitting, onSubmit }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const q = qs[index];
  const answered = qs.map((x) => isAnswered(answers[x.id]));
  const answeredCount = answered.filter(Boolean).length;
  const nextOpen = (() => {
    for (let k = 1; k <= qs.length; k++) {
      const i = (index + k) % qs.length;
      if (!answered[i]) return i;
    }
    return -1;
  })();
  const lowTime = secondsLeft <= 300;
  const timeUp = secondsLeft <= 0;
  const examLabel = title ?? `${termExamName(term)}, ${variant} вариант`;

  return (
    <div className="sheet-in">
      {/* Status: who, what, how much time */}
      <div className="sheet sticky top-[4.75rem] z-30 px-4 sm:px-5 py-3 mb-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-3 min-w-0 basis-full sm:basis-0 sm:flex-1">
          <span className="w-10 h-10 rounded-lg bg-school text-white font-extrabold grid place-items-center text-sm shrink-0">{classGroup}</span>
          <div className="min-w-0">
            <p className="font-bold text-ink truncate">{studentName}</p>
            <p className="text-[13px] text-ink-soft truncate">{examLabel}</p>
          </div>
        </div>
        <p className="text-sm text-ink-soft tabular-nums">
          <span className="font-bold text-ink">{answeredCount}</span> / {qs.length} хариулсан
        </p>
        <div className={`inline-flex items-center gap-2 tabular-nums ${lowTime ? "text-pen" : "text-ink"}`} role="timer" aria-live={lowTime ? "polite" : "off"}>
          <Clock3 className="w-5 h-5" />
          <span className="text-[1.75rem] font-extrabold leading-none tracking-[-0.02em]">{formatTime(secondsLeft)}</span>
        </div>
        <button
          type="button"
          onClick={() => (timeUp ? onSubmit() : setConfirming(true))}
          disabled={submitting}
          className="ml-auto sm:ml-0 h-10 px-4 rounded-lg bg-crest-green hover:brightness-95 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 transition-[filter]"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          {submitting ? "Илгээж байна…" : timeUp ? "Дахин илгээх" : "Дуусгах"}
        </button>
      </div>

      {/* Answer squares, edge to edge on the grid */}
      <nav aria-label="Асуултууд" className="sheet px-4 sm:px-5 py-4 mb-4 flex flex-wrap items-center justify-between gap-4">
        <ol className="flex flex-wrap pl-px pt-px">
          {qs.map((item, i) => {
            const current = i === index;
            const done = answered[i];
            return (
              <li key={item.id} className="-ml-px -mt-px">
                <button
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Асуулт ${i + 1}${done ? ", хариулсан" : ""}`}
                  aria-current={current ? "step" : undefined}
                  className={`relative w-10 h-10 border text-sm font-bold tabular-nums transition-colors ${
                    done ? "bg-school border-school-dark text-white" : "bg-white border-line text-ink hover:bg-school-tint"
                  } ${current ? "z-10 outline outline-2 outline-offset-[-2px] outline-pen" : ""}`}
                >
                  {i + 1}
                </button>
              </li>
            );
          })}
        </ol>
        {nextOpen === -1 ? (
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-ok-ink">
            <CheckCircle2 className="w-4 h-4" /> Бүх асуултад хариулсан
          </span>
        ) : nextOpen !== index ? (
          <button
            type="button"
            onClick={() => setIndex(nextOpen)}
            className="h-10 pl-3 pr-4 rounded-lg bg-crest-yellow text-ink text-sm font-bold inline-flex items-center gap-2 hover:brightness-95 transition-[filter]"
          >
            <SkipForward className="w-4 h-4" />
            Хариулаагүй: {nextOpen + 1}-р асуулт
          </button>
        ) : null}
      </nav>

      {/* The question, on a notebook sheet: number in the margin */}
      <article className="sheet margin-rule [--margin:52px] sm:[--margin:88px] mb-5" aria-labelledby={`q-${q.id}`}>
        <div className="absolute left-0 top-0 w-[52px] sm:w-[88px] pt-6 flex flex-col items-center gap-1">
          <span className="text-[1.75rem] sm:text-[2.75rem] font-extrabold leading-none text-school tabular-nums tracking-[-0.03em]">{index + 1}</span>
          <span className="text-[11px] sm:text-xs font-semibold text-ink-soft tabular-nums text-center leading-tight">{q.points} оноо</span>
        </div>
        <div className="pl-[68px] sm:pl-[112px] pr-4 sm:pr-8 py-6 min-h-[20rem]">
          <p className="text-[13px] font-semibold text-ink-soft mb-2">
            {TYPE_LABEL[q.type]}. Чадвар {q.skill}
          </p>
          <h2 id={`q-${q.id}`} className="text-[1.125rem] sm:text-[1.375rem] font-bold leading-snug text-ink mb-6 max-w-[62ch]">
            {q.text}
          </h2>

          {q.image && (
            <figure className="mb-6">
              <button
                type="button"
                onClick={() => setLightbox(q.image!)}
                className="block rounded-xl border border-line bg-paper p-2 cursor-zoom-in hover:border-school/50 transition-colors"
                aria-label="Зургийг томруулах"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={q.image} alt="Асуултын зураг" className="max-h-64 max-w-full rounded-lg object-contain" />
              </button>
              <figcaption className="text-xs text-ink-soft mt-1.5 inline-flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5" /> Зураг дээр дарж томруулна
              </figcaption>
            </figure>
          )}

          <QuestionInput key={q.id} q={q} value={answers[q.id]} onChange={(v) => setAnswer(q.id, v)} />
        </div>
      </article>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIndex(Math.max(0, index - 1))}
          disabled={index === 0}
          className="h-12 px-5 rounded-xl border border-line bg-white text-ink font-semibold inline-flex items-center gap-2 disabled:opacity-40 hover:border-[#9fb2cf] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Өмнөх
        </button>
        {index < qs.length - 1 ? (
          <button
            type="button"
            onClick={() => setIndex(index + 1)}
            className="h-12 px-6 rounded-xl bg-school hover:bg-school-dark text-white font-bold inline-flex items-center gap-2 shadow-[var(--shadow-lift)] transition-colors"
          >
            Дараагийн асуулт
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={submitting}
            className="h-12 px-6 rounded-xl bg-crest-green hover:brightness-95 disabled:opacity-60 text-white font-bold inline-flex items-center gap-2 shadow-[var(--shadow-lift)] transition-[filter]"
          >
            <Send className="w-4 h-4" />
            Шалгалтаа илгээх
          </button>
        )}
      </div>

      {confirming && (
        <Modal onClose={() => setConfirming(false)} label="Шалгалт илгээх">
          <div className="p-6">
            <h3 className="text-xl font-extrabold text-ink">Шалгалтаа илгээх үү?</h3>
            <p className="text-[15px] text-ink-soft mt-2 leading-relaxed">Илгээсний дараа хариултаа өөрчлөх боломжгүй. Дүн, зөвлөмж тань шууд гарна.</p>
            {answeredCount < qs.length && (
              <p className="mt-4 rounded-lg bg-half text-half-ink text-sm font-semibold px-3.5 py-2.5">
                {qs.length - answeredCount} асуултад хариулаагүй байна.
              </p>
            )}
            <div className="flex gap-2.5 mt-6">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="flex-1 h-11 rounded-lg border border-line text-ink font-semibold hover:bg-paper transition-colors"
              >
                Буцаж шалгах
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirming(false);
                  onSubmit();
                }}
                className="flex-1 h-11 rounded-lg bg-crest-green text-white font-bold hover:brightness-95 transition-[filter]"
              >
                Тийм, илгээх
              </button>
            </div>
          </div>
        </Modal>
      )}

      {lightbox && (
        <div className="fixed inset-0 bg-ink/80 flex items-center justify-center z-50 p-4" onClick={() => setLightbox(null)} role="dialog" aria-label="Томруулсан зураг">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightbox} alt="Томруулсан зураг" className="max-w-full max-h-[90vh] rounded-xl shadow-2xl bg-white p-2" />
        </div>
      )}
    </div>
  );
}
