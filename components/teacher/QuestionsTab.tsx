"use client";

import { useState } from "react";
import { Download, Loader2, Pencil, Scale, Trash2, Upload, Wand2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { QuestionBuilder } from "@/components/teacher/QuestionBuilder";
import { useTeacherData } from "@/components/teacher/TeacherData";
import { Button, PageHeader, Panel, Segmented } from "@/components/teacher/ui";
import { autoBalanceVariants, parseBulkQuestions } from "@/lib/analysis";
import { dateStamp, downloadBlob } from "@/lib/format";
import type { Question, QuestionType } from "@/lib/types";

const TYPE_LABEL: Record<QuestionType, string> = {
  single: "Нэг сонголт",
  multiple: "Олон сонголт",
  fill: "Нөхөх",
  match: "Харгалзуулах",
  candy: "Ангилах",
};

export function QuestionsTab() {
  const { toast } = useApp();
  const { questions, saveQuestions } = useTeacherData();
  const [grade, setGrade] = useState(8);
  const [term, setTerm] = useState(1);
  const [variantFilter, setVariantFilter] = useState<"all" | "А" | "Б">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bulkText, setBulkText] = useState("");
  const [armedDelete, setArmedDelete] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const editing = editingId ? (questions.find((q) => q.id === editingId) ?? null) : null;
  const list = questions.filter((q) => q.grade === grade && q.term === term && (variantFilter === "all" || (q.variant || "А") === variantFilter));

  async function runBulk() {
    if (!bulkText.trim()) return toast("Асуултын текстээ эхлээд хуулж оруулна уу.", "error");
    const created = parseBulkQuestions(bulkText.trim(), grade, term);
    if (created.length === 0) return toast("Асуулт танигдсангүй. Мөр бүрийг «1.», «2.» гэх мэтээр дугаарлана уу.", "error");
    setBusy("bulk");
    if (await saveQuestions({ upsert: created })) {
      setBulkText("");
      const a = created.filter((q) => q.variant === "А").length;
      toast(`${created.length} асуулт нэмэгдлээ: А вариант ${a}, Б вариант ${created.length - a}. Зөв хариултыг нэг бүрчлэн шалгана уу.`);
    }
    setBusy(null);
  }

  async function balance() {
    if (questions.filter((q) => q.grade === grade && q.term === term).length < 2) return toast("Тэнцвэржүүлэхэд дор хаяж 2 асуулт хэрэгтэй.", "error");
    const next = autoBalanceVariants(questions, grade, term);
    const changed = next.filter((q, i) => q.variant !== questions[i].variant);
    setBusy("balance");
    if (await saveQuestions({ upsert: changed })) toast(`${grade}-р анги, ${term}-р улирлын асуултуудыг чадвар, оноогоор нь А, Б вариантад тэнцүү хуваалаа.`);
    setBusy(null);
  }

  async function save(q: Question, isNew: boolean) {
    const ok = await saveQuestions({ upsert: [q] });
    if (ok) {
      if (!isNew) setEditingId(null);
      toast(isNew ? `Асуулт нэмэгдлээ (${q.variant} вариант, ${q.skill}).` : "Асуулт хадгалагдлаа. Өмнөх дүнд нөлөөлүүлэх бол матрицаас «Дахин дүгнэх»-ийг дарна уу.");
    }
    return ok;
  }

  async function remove(id: string) {
    if (armedDelete !== id) return setArmedDelete(id);
    setBusy(id);
    if (await saveQuestions({ remove: [id] })) {
      if (editingId === id) setEditingId(null);
      toast("Асуулт устгагдлаа.");
    }
    setBusy(null);
    setArmedDelete(null);
  }

  async function importJson(file: File) {
    try {
      const parsed = JSON.parse(await file.text());
      if (!Array.isArray(parsed) || parsed.length === 0) return toast("Файлд асуулт олдсонгүй.", "error");
      setBusy("import");
      if (await saveQuestions({ upsert: parsed })) toast(`${parsed.length} асуулт сан руу нэгтгэгдлээ (ижил дугаартай асуулт шинэчлэгдэнэ).`);
    } catch {
      toast("Файлыг уншиж чадсангүй. Энэ системээс татсан JSON эсэхийг шалгана уу.", "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Асуултын сан"
        description={`Нийт ${questions.length} асуулт. Улирлын шалгалт эндээс анги, улирал, вариантаар автоматаар бүрдэнэ.`}
        actions={
          <>
            <Button
              onClick={() => {
                downloadBlob(new Blob([JSON.stringify(questions, null, 2)], { type: "application/json" }), `3r_Surguuli_MT_Test_San_${dateStamp()}.json`);
                toast("Асуултын санг JSON файлаар татлаа.");
              }}
              icon={<Download className="w-4 h-4" />}
            >
              JSON татах
            </Button>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-white text-ink border border-line hover:bg-paper cursor-pointer">
              {busy === "import" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              JSON оруулах
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void importJson(file);
                  e.target.value = "";
                }}
              />
            </label>
          </>
        }
      />

      <Panel
        title="Текстээс асуулт оруулах"
        description={`Word, PDF-ээс хуулсан дугаарласан асуултуудыг ${grade}-р анги, ${term}-р улиралд нэмнэ. Чадварын кодыг агуулгаар нь автоматаар оноож, ижил төстэй асуултыг А, Б вариантад хуваана.`}
        className="mb-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-3 items-end">
          <textarea
            rows={4}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            aria-label="Асуултын текст"
            placeholder={"1. Мэдээллийг хэмжих хамгийн бага нэгж юу вэ? (Хариу: бит)\n2. 4Гб флаш дискэнд хэдэн Мб багтах вэ?\nа. 1024\nб. 4096*\nв. 2048"}
            className="w-full px-3 py-2.5 rounded-lg border border-line text-sm focus:outline-none focus:border-school focus:ring-2 focus:ring-school/20"
          />
          <Button variant="primary" onClick={runBulk} disabled={busy === "bulk"} icon={busy === "bulk" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}>
            Асуулт болгох
          </Button>
        </div>
        <p className="text-xs text-ink-soft mt-2">Зөв хариултын ард * тавина, эсвэл «(Хариу: …)» гэж бичнэ.</p>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <QuestionBuilder
          key={`${editingId ?? "new"}-${grade}-${term}`}
          grade={grade}
          term={term}
          editing={editing}
          onChangeGradeTerm={(g, t) => {
            setGrade(g);
            setTerm(t);
            setEditingId(null);
          }}
          onCancelEdit={() => setEditingId(null)}
          onSave={save}
          toast={toast}
        />

        <section className="lg:col-span-6 bg-white rounded-2xl border border-line p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-bold text-ink">
                {grade}-р анги, {term}-р улирал <span className="text-[#8a96ad] font-medium tabular-nums">({list.length})</span>
              </h2>
              <p className="text-xs text-ink-soft">Сурагчдад харагдах асуултууд</p>
            </div>
            <Button size="sm" onClick={balance} disabled={busy === "balance"} icon={busy === "balance" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Scale className="w-3.5 h-3.5" />}>
              А/Б тэнцвэржүүлэх
            </Button>
          </div>
          <div className="mb-3">
            <Segmented
              size="sm"
              label="Вариант"
              value={variantFilter}
              onChange={setVariantFilter}
              options={[
                { value: "all", label: "Бүгд" },
                { value: "А", label: "А вариант" },
                { value: "Б", label: "Б вариант" },
              ]}
            />
          </div>

          <ul className="space-y-2 overflow-y-auto max-h-[720px] pr-1 flex-1">
            {list.length === 0 ? (
              <li className="text-center py-12 text-ink-soft text-sm">Энэ улиралд асуулт алга. Зүүн талын маягтаар эсвэл текстээс нэмнэ үү.</li>
            ) : (
              list.map((q, i) => (
                <li key={q.id} className={`p-3.5 rounded-xl border transition ${editingId === q.id ? "border-school bg-school-tint/50" : "border-line hover:border-[#9fb2cf]"}`}>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <p className="text-xs text-ink-soft">
                      <span className="font-bold text-ink tabular-nums">#{i + 1}</span>
                      <span className={`ml-2 px-1.5 py-0.5 rounded font-bold ${(q.variant || "А") === "Б" ? "bg-ink/10 text-ink" : "bg-school-tint text-school"}`}>
                        {q.variant || "А"}
                      </span>
                      <span className="ml-2">
                        {TYPE_LABEL[q.type]}, {q.skill}, <span className="tabular-nums">{q.points}</span> оноо
                      </span>
                    </p>
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={() => setEditingId(q.id)} title="Засах" aria-label="Засах" className="p-1.5 rounded-md text-ink-soft hover:text-school hover:bg-school-tint">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(q.id)}
                        onBlur={() => setArmedDelete(null)}
                        title="Устгах"
                        aria-label={armedDelete === q.id ? "Дахин дарж устгана" : "Устгах"}
                        className={`p-1.5 rounded-md transition ${armedDelete === q.id ? "bg-pen text-white text-xs font-bold px-2" : "text-ink-soft hover:text-pen hover:bg-bad"}`}
                      >
                        {busy === q.id ? <Loader2 className="w-4 h-4 animate-spin" /> : armedDelete === q.id ? "Устгах уу?" : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-ink mb-1.5">{q.text}</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {q.image && <img src={q.image} alt="" className="max-h-20 rounded-lg border border-line mb-1.5" />}
                  <p className="text-xs text-ink-soft">
                    {q.type === "single" && <>Зөв: <strong className="text-ok-ink">{q.options[q.correct]}</strong></>}
                    {q.type === "multiple" && <>Зөв: <strong className="text-ok-ink">{q.correct.map((idx) => q.options[idx]).join(", ")}</strong></>}
                    {q.type === "fill" && <>Зөв: <strong className="text-ok-ink">{q.acceptedAnswers.join(" / ")}</strong></>}
                    {q.type === "match" && <>{q.pairs.length} хос харгалзуулах</>}
                    {q.type === "candy" && <>Сагс: {q.categories.join(" ба ")} ({q.items.length} зүйл)</>}
                  </p>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>
    </>
  );
}
