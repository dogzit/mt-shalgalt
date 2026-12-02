"use client";

import { useState } from "react";
import { Edit3, ImageIcon, Loader2, PlusCircle, Save, Sparkles } from "lucide-react";
import { aiDetectSkillForQuestion } from "@/lib/analysis";
import { GRADES, getSkillsForGradeTerm } from "@/lib/curriculum";
import { shrinkImage } from "@/lib/image";
import type { Question, QuestionType, QuestionVariant } from "@/lib/types";

interface Form {
  variant: QuestionVariant;
  skill: string;
  type: QuestionType;
  points: number;
  text: string;
  image: string;
  options: string[];
  correctSingle: number;
  correctMulti: number[];
  fillAnswers: string;
  fillHint: string;
  pairs: { left: string; right: string }[];
  candyCats: string[];
  candyItems: { name: string; category: number }[];
}

const pad = <T,>(arr: T[], n: number, fill: () => T) => [...arr, ...Array.from({ length: Math.max(0, n - arr.length) }, fill)].slice(0, Math.max(n, arr.length));

function formFrom(q: Question | null, defaultSkill: string): Form {
  return {
    variant: q?.variant ?? "А",
    skill: q?.skill ?? defaultSkill,
    type: q?.type ?? "single",
    points: q?.points ?? 2,
    text: q?.text ?? "",
    image: q?.image ?? "",
    options: pad(q && (q.type === "single" || q.type === "multiple") ? q.options : ["Сонголт 1", "Сонголт 2", "Сонголт 3", "Сонголт 4"], 4, () => ""),
    correctSingle: q?.type === "single" ? q.correct : 0,
    correctMulti: q?.type === "multiple" ? q.correct : [0],
    fillAnswers: q?.type === "fill" ? q.acceptedAnswers.join(", ") : "",
    fillHint: q?.type === "fill" ? (q.hint ?? "") : "",
    pairs: pad(q?.type === "match" ? q.pairs : [], 3, () => ({ left: "", right: "" })),
    candyCats: q?.type === "candy" ? q.categories : ["1-р сагс (Оруулах)", "2-р сагс (Гаргах)"],
    candyItems: pad(
      q?.type === "candy"
        ? q.items
        : [
            { name: "🍬 Чихэр 1", category: 0 },
            { name: "🍬 Чихэр 2", category: 1 },
            { name: "🍬 Чихэр 3", category: 0 },
            { name: "🍬 Чихэр 4", category: 1 },
          ],
      4,
      () => ({ name: "", category: 0 })
    ),
  };
}

/** Builds a question from the form, or returns the message to show. */
function toQuestion(f: Form, grade: number, term: number, id: string): Question | string {
  const text = f.text.trim();
  if (!text) return "Асуултын өгүүлбэрийг заавал бичнэ үү!";
  const base = {
    id,
    grade,
    term,
    variant: f.variant,
    skill: f.skill || aiDetectSkillForQuestion(grade, term, text),
    points: Number(f.points) || 1,
    text,
    ...(f.image ? { image: f.image } : {}),
  };
  if (f.type === "single" || f.type === "multiple") {
    const filled = f.options.map((o, i) => ({ o: o.trim(), i })).filter((x) => x.o);
    if (filled.length < 2) return "Дор хаяж 2 хариултын хувилбар оруулна уу!";
    const options = filled.map((x) => x.o);
    const newIndex = (orig: number) => filled.findIndex((x) => x.i === orig);
    if (f.type === "single") {
      const correct = newIndex(f.correctSingle);
      if (correct < 0) return "Зөв хариултыг сонгож тэмдэглэнэ үү!";
      return { ...base, type: "single", options, correct };
    }
    const correct = f.correctMulti.map(newIndex).filter((i) => i >= 0).sort((a, b) => a - b);
    if (correct.length === 0) return "Зөв хариултыг сонгож тэмдэглэнэ үү!";
    return { ...base, type: "multiple", options, correct };
  }
  if (f.type === "fill") {
    const acceptedAnswers = f.fillAnswers.split(",").map((s) => s.trim()).filter(Boolean);
    if (acceptedAnswers.length === 0) return "Зөв хариултыг оруулна уу!";
    return { ...base, type: "fill", acceptedAnswers, orderIndependent: true, hint: f.fillHint.trim() };
  }
  if (f.type === "match") {
    const pairs = f.pairs.map((p) => ({ left: p.left.trim(), right: p.right.trim() })).filter((p) => p.left && p.right);
    if (pairs.length < 2) return "Дор хаяж 2 харгалзах хос оруулна уу!";
    return { ...base, type: "match", pairs };
  }
  const items = f.candyItems.map((it) => ({ name: it.name.trim(), category: it.category })).filter((it) => it.name);
  if (items.length < 2) return "Дор хаяж 2 чихрийн өгөгдөл оруулна уу!";
  return { ...base, type: "candy", categories: [f.candyCats[0].trim() || "1-р сагс", f.candyCats[1].trim() || "2-р сагс"], items };
}

const input = "px-3 py-2 rounded-xl border border-line text-xs sm:text-sm bg-white font-medium";

export function QuestionBuilder({
  grade,
  term,
  editing,
  onChangeGradeTerm,
  onCancelEdit,
  onSave,
  toast,
}: {
  grade: number;
  term: number;
  editing: Question | null;
  onChangeGradeTerm: (g: number, t: number) => void;
  onCancelEdit: () => void;
  onSave: (q: Question, isNew: boolean) => Promise<boolean>;
  toast: (m: string, kind?: "ok" | "error") => void;
}) {
  const units = getSkillsForGradeTerm(grade, term);
  const [f, setF] = useState<Form>(() => formFrom(editing, units[0]?.code ?? ""));
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((cur) => ({ ...cur, [k]: v }));

  const skillOptions = units.some((u) => u.code === f.skill) || !f.skill ? units : [...units, { code: f.skill, desc: "", unit: "", termLabel: "" }];

  async function save() {
    const id = editing?.id ?? `q_${grade}_${term}_${Date.now()}`;
    const result = toQuestion(f, grade, term, id);
    if (typeof result === "string") return toast(result, "error");
    setSaving(true);
    const ok = await onSave(result, !editing);
    setSaving(false);
    if (ok && !editing) setF(formFrom(null, units[0]?.code ?? ""));
  }

  async function pickImage(file: File | undefined) {
    if (!file) return;
    try {
      const url = await shrinkImage(file);
      if (url.length > 1_900_000) return toast("Зураг хэт том байна. Жижиг зураг сонгоно уу.", "error");
      set("image", url);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Зургийг уншиж чадсангүй.", "error");
    }
  }

  return (
    <section className="lg:col-span-6 bg-white rounded-2xl border border-line p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-bold text-ink flex items-center gap-2">
          {editing ? <Edit3 className="w-5 h-5 text-school" /> : <PlusCircle className="w-5 h-5 text-school" />}
          <span>{editing ? "Асуулт засах" : "Шинэ асуулт нэмэх"}</span>
        </h2>
        {editing && (
          <button type="button" onClick={onCancelEdit} className="text-xs font-bold text-pen hover:underline">
            Засвар болих
          </button>
        )}
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2.5">
          <label>
            <span className="block text-xs font-bold text-ink mb-1">Анги</span>
            <select value={grade} onChange={(e) => onChangeGradeTerm(Number(e.target.value), term)} className="w-full px-3 py-2.5 rounded-xl border border-line text-xs sm:text-sm font-bold bg-paper">
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}-р анги
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="block text-xs font-bold text-ink mb-1">Улирал</span>
            <select value={term} onChange={(e) => onChangeGradeTerm(grade, Number(e.target.value))} className="w-full px-3 py-2.5 rounded-xl border border-line text-xs sm:text-sm font-bold bg-paper">
              {[1, 2, 3].map((t) => (
                <option key={t} value={t}>
                  {t}-р улирал
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="block text-xs font-bold text-ink mb-1">Вариант (А/Б)</span>
            <select value={f.variant} onChange={(e) => set("variant", e.target.value as QuestionVariant)} className="w-full px-3 py-2.5 rounded-xl border border-line text-xs sm:text-sm font-bold bg-blue-50 text-school">
              <option value="А">А вариант</option>
              <option value="Б">Б вариант</option>
              <option value="АБ">А ба Б (Нийтлэг)</option>
            </select>
          </label>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="qb-skill" className="block text-xs font-bold text-ink">
              Суралцахуйн зорилт (Чадварын код)
            </label>
            <button
              type="button"
              onClick={() => {
                const s = aiDetectSkillForQuestion(grade, term, f.text);
                set("skill", s);
                toast(`Чадвар автоматаар оноолоо: ${s}`);
              }}
              className="text-[11px] font-extrabold text-school hover:underline flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              <span>Чадварыг автоматаар таних</span>
            </button>
          </div>
          <select id="qb-skill" value={f.skill} onChange={(e) => set("skill", e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-line text-xs font-bold bg-paper">
            {skillOptions.map((u) => (
              <option key={u.code} value={u.code}>
                {u.code} — {u.desc.slice(0, 68)}
                {u.desc.length > 68 ? "…" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <label className="col-span-2">
            <span className="block text-xs font-bold text-ink mb-1">Даалгаврын төрөл</span>
            <select value={f.type} onChange={(e) => set("type", e.target.value as QuestionType)} className="w-full px-3 py-2.5 rounded-xl border border-line text-xs sm:text-sm font-bold bg-blue-50 text-school">
              <option value="single">1. Нэг сонголттой тест</option>
              <option value="multiple">2. Олон сонголттой тест</option>
              <option value="fill">3. Нөхөх даалгавар</option>
              <option value="match">4. Зөв харгалзуулах</option>
              <option value="candy">5. Чихэр ангилах тоглоом</option>
            </select>
          </label>
          <label>
            <span className="block text-xs font-bold text-ink mb-1">Оноо</span>
            <input
              type="number"
              min={1}
              max={10}
              value={f.points}
              onChange={(e) => set("points", Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl border border-line text-sm font-extrabold text-center"
            />
          </label>
        </div>

        <label className="block">
          <span className="block text-xs font-bold text-ink mb-1">
            Асуултын өгүүлбэр <span className="text-pen">*</span>
          </span>
          <textarea
            rows={3}
            value={f.text}
            onChange={(e) => set("text", e.target.value)}
            placeholder="Асуултаа дэлгэрэнгүй бичнэ үү..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm font-medium focus:ring-2 focus:ring-school outline-none"
          />
        </label>

        <div className="bg-paper p-3.5 rounded-2xl border border-line">
          <label className="text-xs font-bold text-ink mb-1.5 flex items-center gap-1.5">
            <ImageIcon className="w-4 h-4 text-school" />
            <span>Зураг хавсаргах (Сонголтоор — блок схем, дэлгэцийн зураг гэх мэт)</span>
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              pickImage(e.target.files?.[0]);
              e.target.value = "";
            }}
            className="text-xs text-ink-soft file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-100 file:text-school hover:file:bg-blue-200"
          />
          {f.image && (
            <div className="mt-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.image} alt="Асуултын зураг" className="max-h-28 rounded-xl border border-line" />
              <button type="button" onClick={() => set("image", "")} className="text-[11px] text-pen font-bold mt-1">
                Зураг устгах
              </button>
            </div>
          )}
        </div>

        <div className="bg-blue-50/40 p-4 rounded-2xl border border-blue-100">
          {(f.type === "single" || f.type === "multiple") && (
            <>
              <p className="text-xs font-extrabold text-ink mb-2">
                {f.type === "single" ? "Хариултын хувилбарууд (Зөв 1 хариуг дугуй товчоор сонгоно уу):" : "Хариултын хувилбарууд (Зөв хариунуудыг чагтална уу):"}
              </p>
              <div className="space-y-2">
                {f.options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type={f.type === "single" ? "radio" : "checkbox"}
                      name="qb-correct"
                      aria-label={`${i + 1}-р хувилбар зөв`}
                      checked={f.type === "single" ? f.correctSingle === i : f.correctMulti.includes(i)}
                      onChange={() =>
                        f.type === "single"
                          ? set("correctSingle", i)
                          : set("correctMulti", f.correctMulti.includes(i) ? f.correctMulti.filter((x) => x !== i) : [...f.correctMulti, i])
                      }
                      className="w-4 h-4 accent-school"
                    />
                    <input
                      value={opt}
                      onChange={(e) => set("options", f.options.map((o, k) => (k === i ? e.target.value : o)))}
                      placeholder={`Хувилбар ${i + 1}`}
                      className={`flex-1 ${input}`}
                    />
                  </div>
                ))}
              </div>
            </>
          )}

          {f.type === "fill" && (
            <div className="space-y-2.5">
              <label className="block">
                <span className="block text-xs font-bold text-ink mb-1">Зөвшөөрөгдөх зөв хариултууд (таслалаар тусгаарлана)</span>
                <input value={f.fillAnswers} onChange={(e) => set("fillAnswers", e.target.value)} placeholder="Жишээ: 8, найм, 8 бит" className={`w-full ${input} font-bold`} />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-ink mb-1">Сурагчид харагдах зөвлөмж (Сонголтоор)</span>
                <input value={f.fillHint} onChange={(e) => set("fillHint", e.target.value)} placeholder="Жишээ: Зөвхөн тоогоор бичнэ үү" className={`w-full ${input}`} />
              </label>
            </div>
          )}

          {f.type === "match" && (
            <>
              <p className="text-xs font-extrabold text-ink mb-2">Зөв харгалзах хосуудыг оруулна уу:</p>
              <div className="space-y-2">
                {f.pairs.map((p, i) => (
                  <div key={i} className="grid grid-cols-2 gap-2">
                    <input
                      value={p.left}
                      onChange={(e) => set("pairs", f.pairs.map((x, k) => (k === i ? { ...x, left: e.target.value } : x)))}
                      placeholder={`Зүүн тал ${i + 1}`}
                      className={input}
                    />
                    <input
                      value={p.right}
                      onChange={(e) => set("pairs", f.pairs.map((x, k) => (k === i ? { ...x, right: e.target.value } : x)))}
                      placeholder={`Тохирох утга ${i + 1}`}
                      className={input}
                    />
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => set("pairs", [...f.pairs, { left: "", right: "" }])} className="mt-2 text-[11px] font-bold text-school hover:underline">
                + Хос нэмэх
              </button>
            </>
          )}

          {f.type === "candy" && (
            <div className="space-y-3">
              <p className="text-[13px] font-semibold text-ink">Хоёр сагсны нэр ба ангилах зүйлс:</p>
              <div className="grid grid-cols-2 gap-2">
                {[0, 1].map((c) => (
                  <input
                    key={c}
                    value={f.candyCats[c]}
                    onChange={(e) => set("candyCats", f.candyCats.map((x, k) => (k === c ? e.target.value : x)))}
                    placeholder={`${c + 1}-р сагсны нэр`}
                    className={`${input} font-bold ${c === 0 ? "border-school text-school" : "border-crest-red text-pen"}`}
                  />
                ))}
              </div>
              <div className="space-y-2">
                {f.candyItems.map((it, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      value={it.name}
                      onChange={(e) => set("candyItems", f.candyItems.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))}
                      placeholder={`Чихэр ${i + 1}`}
                      className={`flex-1 ${input}`}
                    />
                    <select
                      aria-label={`Чихэр ${i + 1}-ийн сагс`}
                      value={it.category}
                      onChange={(e) => set("candyItems", f.candyItems.map((x, k) => (k === i ? { ...x, category: Number(e.target.value) } : x)))}
                      className="px-2.5 py-1.5 rounded-xl border border-line text-xs font-bold bg-white"
                    >
                      <option value={0}>1-р сагс</option>
                      <option value={1}>2-р сагс</option>
                    </select>
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => set("candyItems", [...f.candyItems, { name: "", category: 0 }])} className="text-[11px] font-bold text-school hover:underline">
                + Чихэр нэмэх
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="w-full py-3 rounded-xl bg-school hover:bg-school-dark disabled:opacity-60 text-white font-bold text-sm transition flex items-center justify-center gap-2"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{editing ? "Өөрчлөлтийг хадгалах" : "Тестийн санд нэмэх"}</span>
        </button>
      </div>
    </section>
  );
}
