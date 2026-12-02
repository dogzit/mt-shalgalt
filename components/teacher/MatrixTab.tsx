"use client";

import { useMemo, useState } from "react";
import { Database, Download, FileSpreadsheet, Loader2, RefreshCw, Search, Trash2, Upload, Wand2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { PinModal } from "@/components/teacher/PinModal";
import { StudentDetailModal } from "@/components/teacher/StudentDetailModal";
import { useTeacherData } from "@/components/teacher/TeacherData";
import { Button, EmptyState, PageHeader, PenRing, StatBand, TONE, fieldCls } from "@/components/teacher/ui";
import { getSectionsForGrade } from "@/lib/curriculum";
import { makeDemoSubmissions } from "@/lib/demo";
import { dateStamp, downloadBlob, escapeHtml, toCsv, toExcelHtml } from "@/lib/format";
import { LEVEL_META, LEVEL_ORDER, calculateLetterGrade } from "@/lib/levels";
import {
  buildColumns,
  buildRows,
  examIdOf,
  exportTable,
  filterAndSort,
  hasMatrixData,
  listExams,
  summarize,
  termExamInfo,
  type CellStatus,
  type MatrixSort,
} from "@/lib/matrix";
import type { Submission } from "@/lib/types";

const EXCEL_BG: Record<CellStatus, string> = { correct: "#dcf5e3", partial: "#fdf2c4", incorrect: "#fde1e4", missing: "#f6f9ff" };
const avgTone = (pct: number): CellStatus => (pct >= 80 ? "correct" : pct >= 50 ? "partial" : "incorrect");

const SORTS: { value: MatrixSort; label: string }[] = [
  { value: "group_name_asc", label: "Бүлэг, нэрээр" },
  { value: "name_asc", label: "Нэрээр А→Я" },
  { value: "name_desc", label: "Нэрээр Я→А" },
  { value: "score_desc", label: "Оноогоор их→бага" },
];

// The margin: №, group and name stay put while the answers scroll; the red rule closes it.
const M_NO = "sm:sticky sm:left-0 sm:z-20 w-10 min-w-10";
const M_GROUP = "sm:sticky sm:left-10 sm:z-20 w-14 min-w-14";
const M_NAME = "sm:sticky sm:left-24 sm:z-20 min-w-[13.5rem] border-r-2 border-r-margin";

type PendingDelete = { kind: "exam" } | { kind: "single"; sub: Submission };

export function MatrixTab({ examId, setExamId }: { examId: string | null; setExamId: (id: string) => void }) {
  const { toast } = useApp();
  const { questions, exams: customExams, submissions, addSubmissions, removeSubmissions, regrade } = useTeacherData();
  const exams = useMemo(() => listExams(submissions, questions, customExams), [submissions, questions, customExams]);
  const legacyCount = submissions.filter((s) => !hasMatrixData(s)).length;

  const latest = submissions.find(hasMatrixData);
  const exam = exams.find((e) => e.id === examId) ?? (latest ? exams.find((e) => e.id === examIdOf(latest)) : undefined) ?? exams[0];

  const [groups, setGroups] = useState<string[]>([]);
  const [sort, setSort] = useState<MatrixSort>("group_name_asc");
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState<PendingDelete | null>(null);
  const [viewing, setViewing] = useState<{ id: string; qId?: string } | null>(null);
  const [busy, setBusy] = useState<"demo" | "regrade" | null>(null);

  const examSubs = useMemo(() => (exam ? submissions.filter((s) => hasMatrixData(s) && examIdOf(s) === exam.id) : []), [exam, submissions]);
  const columns = useMemo(() => (exam ? buildColumns(examSubs, questions, exam) : []), [exam, examSubs, questions]);
  const visible = useMemo(() => filterAndSort(examSubs, { groups, search, sort }), [examSubs, groups, search, sort]);
  const rows = useMemo(() => buildRows(visible, columns), [visible, columns]);
  const summary = useMemo(() => summarize(rows, columns), [rows, columns]);

  const groupOptions = useMemo(() => {
    if (!exam) return [];
    const set = new Set(getSectionsForGrade(exam.grade).map((s) => `${exam.grade}${s}`));
    examSubs.forEach((s) => set.add(s.classGroup));
    return [...set].sort((a, b) => a.localeCompare(b, "mn", { numeric: true }));
  }, [exam, examSubs]);

  const hardest = summary.perQuestion.filter((q) => q.possible > 0).sort((a, b) => a.avgPct - b.avgPct)[0];
  const hardestCol = hardest ? columns.find((c) => c.qId === hardest.qId) : undefined;
  const qualityCount = rows.filter((r) => r.sub.percentage >= 70).length;

  function pickExam(id: string) {
    setExamId(id);
    setGroups([]);
  }

  async function addDemo() {
    const target = exam ?? termExamInfo(questions, 8, 1, "А");
    setBusy("demo");
    const n = await addSubmissions(makeDemoSubmissions(questions, target));
    setBusy(null);
    if (n > 0) {
      setExamId(target.id);
      toast(`${n} жишээ дүн нэмэгдлээ. «Дүнг устгах»-аар буцааж арилгана.`);
    }
  }

  async function runRegrade() {
    setBusy("regrade");
    const res = await regrade();
    setBusy(null);
    if (res) {
      toast(
        res.updated === 0
          ? "Бүх дүн одоогийн асуултын сантай таарч байна. Өөрчлөгдсөн дүн алга."
          : `${res.updated} сурагчийн дүн шинэчлэгдлээ${res.raised ? `, ${res.raised} нь оноо нэмэгдсэн` : ""}.`
      );
    }
  }

  function exportExcel() {
    if (!exam || rows.length === 0) return toast("Татах дүн алга.", "error");
    const span = 6 + columns.length;
    const head = `<tr><th>№</th><th>Бүлэг</th><th>Сурагчийн нэр</th>${columns
      .map((c) => `<th>${escapeHtml(c.code)}<br/>(${c.pts} оноо)</th>`)
      .join("")}<th>Нийт оноо</th><th>Хувь</th><th>Түвшин</th></tr>`;
    const body = rows
      .map(
        (r, i) =>
          `<tr><td style="text-align:center">${i + 1}</td><td style="text-align:center;font-weight:bold;color:#0052A5">${escapeHtml(r.sub.classGroup)}</td><td><strong>${escapeHtml(
            r.sub.studentName
          )}</strong></td>${columns
            .map((c) => {
              const cell = r.cells[c.qId];
              const pts = cell.status === "missing" ? "" : `<br/>${cell.earned}/${cell.pts}`;
              return `<td style="text-align:center;background:${EXCEL_BG[cell.status]}"><strong>${escapeHtml(cell.short)}</strong>${pts}</td>`;
            })
            .join("")}<td style="text-align:center;font-weight:bold">${r.sub.score}/${r.sub.maxScore}</td><td style="text-align:center">${r.sub.percentage}%</td><td style="text-align:center;font-weight:bold">${calculateLetterGrade(
            r.sub.percentage
          )} түвшин</td></tr>`
      )
      .join("");
    const avg = `<tr class="sum"><td colspan="3">Асуулт бүрийн дундаж гүйцэтгэл (%)</td>${summary.perQuestion
      .map((q) => `<td style="text-align:center">${q.possible ? `${q.avgPct}%` : "—"}</td>`)
      .join("")}<td colspan="3" style="text-align:center">Ангийн дундаж: ${summary.overallAvgPct}%</td></tr>`;
    const tot = `<tr class="sum"><td colspan="3">Асуулт бүрийн нийт авсан оноо</td>${summary.perQuestion
      .map((q) => `<td style="text-align:center">${q.earned}/${q.possible}</td>`)
      .join("")}<td colspan="3" style="text-align:center">Нийт оноо: ${summary.grandEarned} / ${summary.grandPossible}</td></tr>`;
    const lv = `<tr><td colspan="${span}"><strong>I–VIII түвшний сурагчдын тоо:</strong> ${LEVEL_ORDER.map((l) => `${l}: ${summary.levelCounts[l]}`).join(" | ")}</td></tr>`;
    const title = `<table><tr><td colspan="${span}" class="title">НИЙСЛЭЛИЙН ЕРӨНХИЙ БОЛОВСРОЛЫН 3 ДУГААР СУРГУУЛЬ — Асуулт бүрийн нэгдсэн матриц</td></tr><tr><td colspan="${span}" class="sub">${escapeHtml(
      exam.label
    )}; ${groups.length ? `бүлэг: ${escapeHtml(groups.join(", "))}` : "бүх бүлэг"}; ${rows.length} сурагч; ${dateStamp()}</td></tr></table><br/>`;
    downloadBlob(
      toExcelHtml(
        `${title}<table><thead>${head}</thead><tbody>${body}${avg}${tot}${lv}</tbody></table>`,
        ".title{font-size:14pt;font-weight:bold;color:#0052A5;border:none}.sub{font-size:10pt;color:#334155;border:none}.sum td{background:#e2e8f0;font-weight:bold}"
      ),
      `3r_Surguuli_MT_Matrix_${exam.grade}_${dateStamp()}.xls`
    );
    toast("Матрицыг Excel файлаар татлаа.");
  }

  function exportCsv() {
    if (!exam || rows.length === 0) return toast("Татах дүн алга.", "error");
    const t = exportTable(rows, columns, summary);
    downloadBlob(toCsv([t.headers, ...t.dataRows, t.avgRow, t.totalRow]), `3r_Surguuli_MT_Matrix_${exam.grade}_${dateStamp()}.csv`);
    toast("Матрицыг CSV файлаар татлаа.");
  }

  function exportBackup() {
    const payload = { school: "Нийслэлийн ЕБ-ын 3 дугаар сургууль", subject: "Мэдээллийн технологи", exportedAt: new Date().toISOString(), count: submissions.length, submissions };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), `3r_Surguuli_MT_Dun_Noots_${dateStamp()}.json`);
    toast(`${submissions.length} дүнг нөөц файлд хадгаллаа.`);
  }

  async function importBackup(file: File) {
    try {
      const parsed = JSON.parse(await file.text());
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.submissions) ? parsed.submissions : [];
      if (list.length === 0) return toast("Файлд сэргээх дүн олдсонгүй.", "error");
      const n = await addSubmissions(list);
      if (n > 0) toast(`${n} дүн сэргээгдлээ.`);
    } catch {
      toast("Файлыг уншиж чадсангүй. Энэ системээс татсан JSON нөөц эсэхийг шалгана уу.", "error");
    }
  }

  return (
    <>
      <PageHeader
        title="Асуултын матриц"
        description="Сурагч бүрийн асуулт тус бүрийн хариулт. Улаан багана бол анги тэр асуултыг ойлгоогүй байна. Нүдэн дээр дарж хариултыг харж, гараар засна."
        actions={
          <>
            <Button onClick={exportCsv} icon={<Download className="w-4 h-4" />}>
              CSV
            </Button>
            <Button variant="success" onClick={exportExcel} icon={<FileSpreadsheet className="w-4 h-4" />}>
              Excel татах
            </Button>
          </>
        }
      />

      {/* Scope: which exam, which groups, in what order */}
      <section className="sheet px-5 py-4 mb-6 space-y-4 no-print">
        <div className="flex flex-wrap items-end gap-3">
          <label className="block min-w-[16rem] flex-1 max-w-[26rem]">
            <span className="block text-[13px] font-semibold text-ink mb-1.5">Шалгалт</span>
            <select value={exam?.id ?? ""} onChange={(e) => pickExam(e.target.value)} className={fieldCls} disabled={exams.length === 0}>
              {exams.length === 0 && <option value="">Дүн бүртгэгдээгүй байна</option>}
              {exams.some((e) => !e.custom) && (
                <optgroup label="Улирлын шалгалт">
                  {exams
                    .filter((e) => !e.custom)
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.label} ({e.count})
                      </option>
                    ))}
                </optgroup>
              )}
              {exams.some((e) => e.custom) && (
                <optgroup label="Багшийн шалгалт">
                  {exams
                    .filter((e) => e.custom)
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.label} ({e.count})
                      </option>
                    ))}
                </optgroup>
              )}
            </select>
          </label>
          <label className="block w-44">
            <span className="block text-[13px] font-semibold text-ink mb-1.5">Эрэмбэ</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as MatrixSort)} className={fieldCls}>
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block flex-1 min-w-[12rem] max-w-[18rem] relative">
            <span className="block text-[13px] font-semibold text-ink mb-1.5">Сурагч хайх</span>
            <Search className="w-4 h-4 text-ink-soft absolute left-3 bottom-3 pointer-events-none" />
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Нэрээр" className={`${fieldCls} pl-9`} />
          </label>
          <div className="flex flex-wrap gap-2 ml-auto">
            <Button onClick={runRegrade} disabled={busy !== null} icon={busy === "regrade" ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}>
              Дахин дүгнэх
            </Button>
            <Button variant="ghost" onClick={addDemo} disabled={busy !== null} icon={busy === "demo" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}>
              Жишээ дүн
            </Button>
          </div>
        </div>
        {exam && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Бүлгээр шүүх">
            <span className="text-[13px] font-semibold text-ink mr-1.5">Бүлэг</span>
            <button
              type="button"
              onClick={() => setGroups([])}
              aria-pressed={groups.length === 0}
              className={`h-8 px-3 rounded-full text-[13px] font-semibold border transition-colors ${groups.length === 0 ? "bg-ink text-white border-ink" : "bg-white text-ink border-line hover:border-[#9fb2cf]"}`}
            >
              Бүгд <span className="opacity-60 tabular-nums">{examSubs.length}</span>
            </button>
            {groupOptions.map((g) => {
              const active = groups.includes(g);
              const n = examSubs.filter((s) => s.classGroup === g).length;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroups((cur) => (cur.includes(g) ? cur.filter((x) => x !== g) : [...cur, g]))}
                  aria-pressed={active}
                  disabled={n === 0 && !active}
                  className={`h-8 px-3 rounded-full text-[13px] font-semibold border transition-colors disabled:opacity-40 ${
                    active ? "bg-school text-white border-school" : "bg-white text-ink border-line hover:border-[#9fb2cf]"
                  }`}
                >
                  {g} <span className="opacity-60 tabular-nums">{n}</span>
                </button>
              );
            })}
            {legacyCount > 0 && (
              <span className="text-xs text-ink-soft ml-auto">{legacyCount} хуучин дүнд асуулт бүрийн хариулт байхгүй тул энд орохгүй.</span>
            )}
          </div>
        )}
      </section>

      {exam && rows.length > 0 && (
        <div className="mb-6">
          <StatBand
            items={[
              { label: "Сурагч", value: rows.length },
              { label: "Дундаж гүйцэтгэл", value: `${summary.overallAvgPct}%`, tone: "text-school" },
              {
                label: "Хамгийн хүнд асуулт",
                value: hardestCol ? `${hardestCol.code}: ${hardest!.avgPct}%` : "—",
                tone: hardest && hardest.avgPct < 50 ? "text-pen" : "text-ink",
                sub: hardestCol ? `чадвар ${hardestCol.skill}` : undefined,
              },
              { label: "VI–VIII түвшин", value: qualityCount, sub: `${rows.length}-аас` },
            ]}
          />
        </div>
      )}

      {/* The sheet */}
      <section className="sheet overflow-hidden" aria-label={exam?.label ?? "Матриц"}>
        <div className="px-5 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3 border-b border-grid">
          <h2 className="text-[17px] font-bold text-ink">{exam ? exam.label : "Матриц"}</h2>
          <div className="flex flex-wrap items-center gap-4 text-[13px] text-ink-soft">
            {(
              [
                ["correct", "Зөв"],
                ["partial", "Хагас оноо"],
                ["incorrect", "Буруу"],
              ] as const
            ).map(([k, l]) => (
              <span key={k} className="inline-flex items-center gap-1.5">
                <span className={`w-3.5 h-3.5 rounded-[3px] ${TONE[k]}`} /> {l}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5">
              <span className="relative w-4 h-4">
                <PenRing className="!-inset-0.5 !w-5 !h-5" />
              </span>
              Багш зассан
            </span>
          </div>
        </div>

        {!exam || rows.length === 0 ? (
          <EmptyState
            title={exam ? "Энэ шалгалтад тохирох дүн алга." : "Одоогоор дүн бүртгэгдээгүй байна."}
            action={
              <Button variant="primary" onClick={addDemo} disabled={busy !== null} icon={<Wand2 className="w-4 h-4" />}>
                Жишээ дүн нэмж үзэх
              </Button>
            }
          >
            Сурагчид шалгалт өгөхөд энд автоматаар гарна. Туршиж үзэх бол жишээ дүн нэмээрэй; дараа нь устгаж болно.
          </EmptyState>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-0 text-left text-sm">
              <thead>
                <tr className="text-xs font-semibold text-ink-soft">
                  <th className={`${M_NO} bg-white px-2 py-3 text-center border-b border-grid`}>№</th>
                  <th className={`${M_GROUP} bg-white px-2 py-3 text-center border-b border-grid`}>Бүлэг</th>
                  <th className={`${M_NAME} bg-white px-3 py-3 border-b border-grid`}>Сурагч</th>
                  {columns.map((c) => (
                    <th key={c.qId} title={c.text} className="px-0.5 pt-3 pb-2 text-center border-b border-grid min-w-[3.75rem] align-bottom cursor-help">
                      <span className={`block text-[15px] font-extrabold ${hardestCol?.qId === c.qId ? "text-pen" : "text-ink"}`}>{c.code}</span>
                      <span className="block text-[11px] font-medium tabular-nums">{c.pts} оноо</span>
                      <span className="block text-[11px] font-semibold text-school">{c.skill}</span>
                      {c.correctShort && <span className="block text-[11px] font-semibold text-ok-ink truncate max-w-[3.5rem] mx-auto">{c.correctShort}</span>}
                    </th>
                  ))}
                  <th className="px-3 py-3 text-center border-b border-l border-grid whitespace-nowrap">Нийт</th>
                  <th className="px-3 py-3 text-center border-b border-grid">Хувь</th>
                  <th className="px-3 py-3 text-center border-b border-grid">Түвшин</th>
                  <th className="no-print px-2 py-3 border-b border-grid">
                    <span className="sr-only">Устгах</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const lv = calculateLetterGrade(r.sub.percentage);
                  return (
                    <tr key={r.sub.id} className="group">
                      <td className={`${M_NO} bg-white group-hover:bg-paper px-2 text-center text-xs text-ink-soft tabular-nums border-b border-grid`}>{i + 1}</td>
                      <td className={`${M_GROUP} bg-white group-hover:bg-paper px-2 text-center text-[13px] font-bold text-school border-b border-grid`}>{r.sub.classGroup}</td>
                      <td className={`${M_NAME} bg-white group-hover:bg-paper px-3 border-b border-grid whitespace-nowrap`}>
                        <button type="button" onClick={() => setViewing({ id: r.sub.id })} className="font-semibold text-ink hover:text-school hover:underline text-left">
                          {r.sub.studentName}
                        </button>
                      </td>
                      {columns.map((c) => {
                        const cell = r.cells[c.qId];
                        const tip =
                          cell.status === "missing"
                            ? cell.userText
                            : `Хариулт: ${cell.userText}${cell.status !== "correct" ? `\nЗөв: ${cell.correctText}` : ""}${cell.override ? "\nБагш гараар зассан" : ""}`;
                        return (
                          <td key={c.qId} className="p-[3px] border-b border-grid group-hover:bg-paper/60">
                            <button
                              type="button"
                              disabled={cell.status === "missing"}
                              onClick={() => setViewing({ id: r.sub.id, qId: c.qId })}
                              title={tip}
                              className={`relative w-full min-w-[3.5rem] h-11 rounded-[5px] flex flex-col items-center justify-center leading-tight transition-[filter,box-shadow] hover:brightness-[0.96] hover:shadow-[inset_0_0_0_1.5px_rgb(20_33_61/0.25)] ${TONE[cell.status]}`}
                            >
                              {cell.override && <PenRing />}
                              <span className="text-[13px] font-bold max-w-[4.5rem] truncate">{cell.short}</span>
                              <span className="text-[11px] tabular-nums opacity-80">{cell.status === "missing" ? "ирээгүй" : `${cell.earned}/${cell.pts}`}</span>
                            </button>
                          </td>
                        );
                      })}
                      <td className="px-3 text-center font-extrabold text-ink tabular-nums border-b border-l border-grid whitespace-nowrap">
                        {r.sub.score}/{r.sub.maxScore}
                      </td>
                      <td className="px-3 text-center font-semibold text-ink-soft tabular-nums border-b border-grid">{r.sub.percentage}%</td>
                      <td className="px-3 text-center border-b border-grid">
                        <span className={`inline-block min-w-[2.75rem] px-2 py-0.5 rounded-md font-extrabold text-xs border ${LEVEL_META[lv].badge}`}>{lv}</span>
                      </td>
                      <td className="no-print px-2 text-center border-b border-grid">
                        <button
                          type="button"
                          onClick={() => setPending({ kind: "single", sub: r.sub })}
                          className="w-8 h-8 grid place-items-center rounded-md text-[#9aa7bf] hover:text-pen hover:bg-bad transition-colors"
                          aria-label={`${r.sub.studentName}-ийн дүнг устгах`}
                          title="Устгах"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3} className={`sm:sticky sm:left-0 sm:z-20 bg-paper px-3 py-2 text-[13px] font-bold text-ink border-b border-grid border-r-2 border-r-margin`}>
                    Асуултын дундаж
                  </td>
                  {summary.perQuestion.map((q) => (
                    <td key={q.qId} className="p-[3px] bg-paper border-b border-grid">
                      {q.possible > 0 ? (
                        <span className={`w-full h-9 rounded-[5px] grid place-items-center text-[13px] font-extrabold tabular-nums ${TONE[avgTone(q.avgPct)]}`}>{q.avgPct}%</span>
                      ) : (
                        <span className="w-full h-9 grid place-items-center text-xs text-[#9aa7bf]">—</span>
                      )}
                    </td>
                  ))}
                  <td colSpan={4} className="bg-paper px-3 text-center text-[13px] font-extrabold text-ink border-b border-l border-grid whitespace-nowrap tabular-nums">
                    {summary.overallAvgPct}%
                  </td>
                </tr>
                <tr>
                  <td colSpan={3} className="sm:sticky sm:left-0 sm:z-20 bg-paper px-3 py-2.5 text-[13px] font-bold text-ink border-r-2 border-r-margin">
                    Авсан оноо
                  </td>
                  {summary.perQuestion.map((q) => (
                    <td key={q.qId} className="bg-paper px-1 py-2.5 text-center text-xs font-semibold text-ink-soft whitespace-nowrap tabular-nums">
                      {q.earned}/{q.possible}
                    </td>
                  ))}
                  <td colSpan={4} className="bg-paper px-3 text-center text-[13px] font-bold text-ink border-l border-grid whitespace-nowrap tabular-nums">
                    {summary.grandEarned} / {summary.grandPossible}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {exam && rows.length > 0 && (
          <div className="px-5 py-4 border-t border-grid flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-[13px] font-semibold text-ink">Түвшингээр</span>
            <div className="flex flex-wrap gap-1.5">
              {[...LEVEL_ORDER].reverse().map((l) => (
                <span key={l} title={LEVEL_META[l].range} className={`px-2 py-0.5 rounded-md border text-xs font-bold tabular-nums ${LEVEL_META[l].badge} ${summary.levelCounts[l] ? "" : "opacity-45"}`}>
                  {l}: {summary.levelCounts[l]}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Housekeeping, kept apart from everyday actions */}
      <div className="no-print flex flex-wrap items-center gap-2 mt-6">
        <Button size="sm" variant="ghost" onClick={exportBackup} icon={<Database className="w-3.5 h-3.5" />}>
          Бүх дүнг нөөцлөх (JSON)
        </Button>
        <label className="inline-flex items-center gap-2 h-8 px-3 rounded-lg text-[13px] font-semibold text-school hover:bg-school-tint cursor-pointer transition-colors">
          <Upload className="w-3.5 h-3.5" />
          Нөөцөөс сэргээх
          <input
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importBackup(f);
              e.target.value = "";
            }}
          />
        </label>
        {exam && examSubs.length > 0 && (
          <Button size="sm" variant="danger" className="ml-auto" onClick={() => setPending({ kind: "exam" })} icon={<Trash2 className="w-3.5 h-3.5" />}>
            Энэ шалгалтын бүх дүнг устгах
          </Button>
        )}
      </div>

      {pending && (
        <PinModal
          title={pending.kind === "exam" ? "Энэ шалгалтын бүх дүнг устгах уу?" : "Сурагчийн дүнг устгах уу?"}
          description={
            pending.kind === "exam" && exam
              ? `«${exam.label}» шалгалтын ${examSubs.length} дүн бүгд устна. Буцаах боломжгүй тул эхлээд нөөц татахыг зөвлөж байна.`
              : pending.kind === "single"
                ? `${pending.sub.studentName} (${pending.sub.classGroup})-ийн дүн устна. Буцаах боломжгүй.`
                : ""
          }
          onConfirm={async (pin) => {
            const ids = pending.kind === "single" ? [pending.sub.id] : examSubs.map((s) => s.id);
            const err = await removeSubmissions(ids, pin);
            if (!err) toast(`${ids.length} дүн устгагдлаа.`);
            return err;
          }}
          onClose={() => setPending(null)}
        />
      )}
      {viewing && <StudentDetailModal subId={viewing.id} focusQId={viewing.qId} onClose={() => setViewing(null)} />}
    </>
  );
}
