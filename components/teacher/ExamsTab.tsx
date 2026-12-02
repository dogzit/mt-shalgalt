"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Grid3x3, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { useTeacherData } from "@/components/teacher/TeacherData";
import { Button, EmptyState, Field, PageHeader, Panel, Segmented, fieldCls } from "@/components/teacher/ui";
import { GRADES } from "@/lib/curriculum";
import { customExamId } from "@/lib/grading";
import { examIdOf } from "@/lib/matrix";
import type { CustomExam, Question, QuestionType, TermChoice } from "@/lib/types";

const TYPE_LABEL: Record<QuestionType, string> = {
  single: "Нэг сонголт",
  multiple: "Олон сонголт",
  fill: "Нөхөх",
  match: "Харгалзуулах",
  candy: "Ангилах",
};
const termText = (t: TermChoice) => (t === "all" ? "Жилийн эцэс" : `${t}-р улирал`);

function newExam(grade = 8): CustomExam {
  return {
    id: `ex_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    title: "",
    grade,
    term: 1,
    durationMin: 40,
    questionIds: [],
    active: true,
    createdAt: "",
  };
}

function ExamEditor({ initial, onDone }: { initial: CustomExam; onDone: () => void }) {
  const { toast } = useApp();
  const { questions, saveExam } = useTeacherData();
  const [e, setE] = useState<CustomExam>(initial);
  const [termFilter, setTermFilter] = useState<"all" | "1" | "2" | "3">(initial.term === "all" ? "all" : (String(initial.term) as "1" | "2" | "3"));
  const [variantFilter, setVariantFilter] = useState<"all" | "А" | "Б">("all");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const selected = e.questionIds.map((id) => byId.get(id)).filter((q): q is Question => !!q);
  const points = selected.reduce((a, q) => a + q.points, 0);
  const pool = questions.filter(
    (q) =>
      q.grade === e.grade &&
      (termFilter === "all" || String(q.term) === termFilter) &&
      (variantFilter === "all" || (q.variant ?? "А") === variantFilter || q.variant === "АБ") &&
      (!search.trim() || `${q.text} ${q.skill}`.toLowerCase().includes(search.trim().toLowerCase()))
  );
  const set = <K extends keyof CustomExam>(k: K, v: CustomExam[K]) => setE((cur) => ({ ...cur, [k]: v }));
  const toggle = (id: string) => set("questionIds", e.questionIds.includes(id) ? e.questionIds.filter((x) => x !== id) : [...e.questionIds, id]);
  const move = (i: number, d: -1 | 1) => {
    const ids = [...e.questionIds];
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    set("questionIds", ids);
  };

  async function save() {
    if (!e.title.trim()) return toast("Шалгалтын нэрийг бичнэ үү.", "error");
    if (selected.length === 0) return toast("Дор хаяж нэг асуулт сонгоно уу.", "error");
    setSaving(true);
    const ok = await saveExam({ ...e, questionIds: selected.map((q) => q.id) });
    setSaving(false);
    if (ok) {
      toast(initial.createdAt ? "Шалгалт хадгалагдлаа." : `«${e.title.trim()}» шалгалт үүслээ${e.active ? "; сурагчид одоо өгөх боломжтой" : ""}.`);
      onDone();
    }
  }

  return (
    <Panel
      title={initial.createdAt ? "Шалгалт засах" : "Шинэ шалгалт"}
      description="Асуултын сангаас сонгоно. Сурагч бүрд асуултын дараалал холилдож гарна."
      actions={
        <button type="button" onClick={onDone} aria-label="Хаах" className="p-1.5 rounded-lg text-[#8a96ad] hover:text-ink hover:bg-paper">
          <X className="w-5 h-5" />
        </button>
      }
      className="mb-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-5">
        <div className="md:col-span-12 lg:col-span-4">
          <Field label="Шалгалтын нэр">
            <input value={e.title} onChange={(ev) => set("title", ev.target.value)} maxLength={120} placeholder="Жишээ: 8-р анги, 2-р улирлын сорил" className={fieldCls} autoFocus />
          </Field>
        </div>
        <div className="md:col-span-3 lg:col-span-2">
          <Field label="Анги">
            <select
              value={e.grade}
              onChange={(ev) => {
                const g = Number(ev.target.value);
                setE((cur) => ({ ...cur, grade: g, questionIds: cur.questionIds.filter((id) => byId.get(id)?.grade === g) }));
              }}
              className={fieldCls}
            >
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}-р анги
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="md:col-span-3 lg:col-span-2">
          <Field label="Хамрах хугацаа">
            <select value={String(e.term)} onChange={(ev) => set("term", (ev.target.value === "all" ? "all" : Number(ev.target.value)) as TermChoice)} className={fieldCls}>
              <option value="1">1-р улирал</option>
              <option value="2">2-р улирал</option>
              <option value="3">3-р улирал</option>
              <option value="all">Жилийн эцэс</option>
            </select>
          </Field>
        </div>
        <div className="md:col-span-3 lg:col-span-2">
          <Field label="Хугацаа (минут)">
            <input
              type="number"
              min={5}
              max={240}
              value={e.durationMin}
              onChange={(ev) => set("durationMin", Math.max(5, Math.min(240, Math.round(Number(ev.target.value) || 0))))}
              className={`${fieldCls} tabular-nums`}
            />
          </Field>
        </div>
        <div className="md:col-span-3 lg:col-span-2 flex md:items-end">
          <label className="inline-flex items-center gap-2 text-sm font-semibold text-ink py-2">
            <input type="checkbox" checked={e.active} onChange={(ev) => set("active", ev.target.checked)} className="w-4 h-4 accent-school" />
            Сурагчдад нээлттэй
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h3 className="text-sm font-bold text-ink">Асуултын сан ({e.grade}-р анги)</h3>
            <button
              type="button"
              onClick={() => set("questionIds", [...e.questionIds, ...pool.map((q) => q.id).filter((id) => !e.questionIds.includes(id))])}
              className="text-xs font-semibold text-school hover:underline disabled:opacity-40"
              disabled={pool.length === 0}
            >
              Харагдаж буй {pool.length}-г бүгдийг нэмэх
            </button>
          </div>
          <div className="flex flex-wrap gap-2 mb-3">
            <Segmented
              size="sm"
              label="Улирал"
              value={termFilter}
              onChange={setTermFilter}
              options={[
                { value: "all", label: "Бүх улирал" },
                { value: "1", label: "1" },
                { value: "2", label: "2" },
                { value: "3", label: "3" },
              ]}
            />
            <Segmented
              size="sm"
              label="Вариант"
              value={variantFilter}
              onChange={setVariantFilter}
              options={[
                { value: "all", label: "А, Б" },
                { value: "А", label: "А" },
                { value: "Б", label: "Б" },
              ]}
            />
            <input type="search" value={search} onChange={(ev) => setSearch(ev.target.value)} placeholder="Хайх" aria-label="Асуулт хайх" className={`${fieldCls} !w-40 !py-1`} />
          </div>
          <ul className="border border-line rounded-xl divide-y divide-line max-h-[460px] overflow-y-auto">
            {pool.length === 0 && <li className="p-4 text-sm text-ink-soft">Энэ шүүлтэд тохирох асуулт алга. «Асуултын сан» хэсгээс шинээр нэмж болно.</li>}
            {pool.map((q) => {
              const on = e.questionIds.includes(q.id);
              return (
                <li key={q.id}>
                  <label className={`flex items-start gap-3 p-3 cursor-pointer ${on ? "bg-school-tint/60" : "hover:bg-paper"}`}>
                    <input type="checkbox" checked={on} onChange={() => toggle(q.id)} className="mt-1 w-4 h-4 accent-school shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-sm text-ink line-clamp-2">{q.text}</span>
                      <span className="block text-xs text-ink-soft mt-0.5">
                        {q.term}-р улирал, {q.variant ?? "А"} вариант, {TYPE_LABEL[q.type]}, {q.skill}, <span className="tabular-nums">{q.points}</span> оноо
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-sm font-bold text-ink">
              Сонгосон: <span className="tabular-nums">{selected.length}</span> асуулт, <span className="tabular-nums">{points}</span> оноо
            </h3>
            {selected.length > 0 && (
              <button type="button" onClick={() => set("questionIds", [])} className="text-xs font-semibold text-ink-soft hover:text-pen">
                Цэвэрлэх
              </button>
            )}
          </div>
          {selected.length === 0 ? (
            <p className="border border-dashed border-line rounded-xl p-6 text-sm text-ink-soft text-center">Зүүн талаас асуултаа чагтлаад нэмнэ үү.</p>
          ) : (
            <ol className="border border-line rounded-xl divide-y divide-line max-h-[500px] overflow-y-auto">
              {selected.map((q, i) => (
                <li key={q.id} className="flex items-center gap-2 p-2.5">
                  <span className="w-8 text-center text-xs font-bold text-school tabular-nums shrink-0">Д{i + 1}</span>
                  <span className="flex-1 min-w-0 text-sm text-ink truncate" title={q.text}>
                    {q.text}
                  </span>
                  <span className="text-xs text-ink-soft tabular-nums shrink-0">{q.points}</span>
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Дээш" className="p-1 rounded text-[#8a96ad] hover:text-ink disabled:opacity-30">
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === selected.length - 1} aria-label="Доош" className="p-1 rounded text-[#8a96ad] hover:text-ink disabled:opacity-30">
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => toggle(q.id)} aria-label="Хасах" className="p-1 rounded text-[#8a96ad] hover:text-pen">
                    <X className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-line">
        <Button onClick={onDone}>Болих</Button>
        <Button variant="primary" onClick={save} disabled={saving} icon={saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}>
          {initial.createdAt ? "Хадгалах" : "Шалгалт үүсгэх"}
        </Button>
      </div>
    </Panel>
  );
}

export function ExamsTab({ openMatrix, openQuestions }: { openMatrix: (examId: string) => void; openQuestions: () => void }) {
  const { toast } = useApp();
  const { exams, questions, submissions, saveExam, removeExam } = useTeacherData();
  const [editing, setEditing] = useState<CustomExam | null>(null);
  const [armed, setArmed] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const resultCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of submissions) m.set(examIdOf(s), (m.get(examIdOf(s)) ?? 0) + 1);
    return m;
  }, [submissions]);

  async function toggleActive(e: CustomExam) {
    setBusy(e.id);
    if (await saveExam({ ...e, active: !e.active })) toast(e.active ? `«${e.title}» хаагдлаа; сурагчдад харагдахгүй.` : `«${e.title}» нээгдлээ; сурагчид өгөх боломжтой.`);
    setBusy(null);
  }

  async function remove(e: CustomExam) {
    if (armed !== e.id) return setArmed(e.id);
    setBusy(e.id);
    if (await removeExam(e.id)) toast(`«${e.title}» устгагдлаа. Өгсөн дүнгүүд хэвээр үлдэнэ.`);
    setBusy(null);
    setArmed(null);
  }

  return (
    <>
      <PageHeader
        title="Шалгалтууд"
        description="Асуултын сангаас сонгож шинэ шалгалт үүсгэнэ. Нээлттэй шалгалтыг сурагчид нүүр хуудсанд ангиа сонгоод «Багшийн шалгалт» хэсгээс өгнө."
        actions={
          !editing && (
            <Button variant="primary" onClick={() => setEditing(newExam())} icon={<Plus className="w-4 h-4" />}>
              Шинэ шалгалт
            </Button>
          )
        }
      />

      {editing && <ExamEditor key={editing.id} initial={editing} onDone={() => setEditing(null)} />}

      <Panel title="Багшийн үүсгэсэн шалгалтууд" bodyClassName="">
        {exams.length === 0 ? (
          <EmptyState
            title="Одоогоор шалгалт үүсгээгүй байна."
            action={
              !editing && (
                <Button variant="primary" onClick={() => setEditing(newExam())} icon={<Plus className="w-4 h-4" />}>
                  Эхний шалгалтаа үүсгэх
                </Button>
              )
            }
          >
            Улирлын шалгалтууд асуултын сангаас автоматаар үүсдэг. Тусгай сорил, давтлагын шалгалт хийх бол энд үүсгэнэ үү.
          </EmptyState>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold text-ink-soft border-b border-line">
                  <th className="px-5 py-2.5">Нэр</th>
                  <th className="px-3 py-2.5">Анги</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">Асуулт / оноо</th>
                  <th className="px-3 py-2.5">Хугацаа</th>
                  <th className="px-3 py-2.5">Дүн</th>
                  <th className="px-3 py-2.5">Төлөв</th>
                  <th className="px-5 py-2.5 text-right">
                    <span className="sr-only">Үйлдэл</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {exams.map((e) => {
                  const qs = e.questionIds.map((id) => byId.get(id)).filter((q) => !!q);
                  const missing = e.questionIds.length - qs.length;
                  const n = resultCount.get(customExamId(e.id)) ?? 0;
                  return (
                    <tr key={e.id} className="hover:bg-paper">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-ink">{e.title}</p>
                        <p className="text-xs text-ink-soft">
                          {termText(e.term)}
                          {missing > 0 && <span className="text-pen">, {missing} асуулт сангаас устсан</span>}
                        </p>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">{e.grade}-р анги</td>
                      <td className="px-3 py-3 tabular-nums whitespace-nowrap">
                        {qs.length} / {qs.reduce((a, q) => a + q!.points, 0)}
                      </td>
                      <td className="px-3 py-3 tabular-nums whitespace-nowrap">{e.durationMin} мин</td>
                      <td className="px-3 py-3 tabular-nums">{n}</td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={e.active}
                          onClick={() => toggleActive(e)}
                          disabled={busy === e.id}
                          className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                            e.active ? "bg-ok text-ok-ink border-[#a7dcb7]" : "bg-school-tint/60 text-ink-soft border-line"
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${e.active ? "bg-crest-green" : "bg-[#8a96ad]"}`} />
                          {e.active ? "Нээлттэй" : "Хаалттай"}
                        </button>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" onClick={() => openMatrix(customExamId(e.id))} icon={<Grid3x3 className="w-3.5 h-3.5" />}>
                            Матриц
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditing(e)} icon={<Pencil className="w-3.5 h-3.5" />}>
                            Засах
                          </Button>
                          <Button
                            size="sm"
                            variant={armed === e.id ? "danger" : "ghost"}
                            onClick={() => remove(e)}
                            onBlur={() => setArmed(null)}
                            disabled={busy === e.id}
                            className={armed === e.id ? "" : "!text-ink-soft hover:!text-pen"}
                            icon={busy === e.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          >
                            {armed === e.id ? "Дахин дарж устгана" : "Устгах"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <p className="text-sm text-ink-soft mt-4">
        Шалгалтад шинэ асуулт хэрэгтэй бол эхлээд{" "}
        <button type="button" onClick={openQuestions} className="font-semibold text-school hover:underline">
          Асуултын сан
        </button>{" "}
        хэсэгт нэмнэ үү.
      </p>
    </>
  );
}
