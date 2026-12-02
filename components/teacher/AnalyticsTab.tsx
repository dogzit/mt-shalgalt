"use client";

import { useMemo, useState } from "react";
import { Download, FileSpreadsheet, Printer, Trash2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { SchoolCrest } from "@/components/SchoolLogo";
import { AnalyticsCharts } from "@/components/teacher/AnalyticsCharts";
import { PinModal } from "@/components/teacher/PinModal";
import { StudentDetailModal } from "@/components/teacher/StudentDetailModal";
import { useTeacherData } from "@/components/teacher/TeacherData";
import { Button, EmptyState, Field, PageHeader, Panel, Segmented, StatBand, fieldCls } from "@/components/teacher/ui";
import { generateClassAnalysis, generateStudentRecommendation } from "@/lib/analysis";
import { GRADES, getSectionsForGrade, termLabel } from "@/lib/curriculum";
import { dateStamp, downloadBlob, escapeHtml, formatTime, round1, toCsv, toExcelHtml } from "@/lib/format";
import { LEVEL_META, LEVEL_ORDER, calculateLetterGrade, countLevels } from "@/lib/levels";
import type { Submission } from "@/lib/types";

export interface AdminFilters {
  grade: string;
  classGroup: string;
  term: string;
  variant: string;
  letter: string;
  search: string;
  sortBy: string;
}

export const DEFAULT_FILTERS: AdminFilters = { grade: "all", classGroup: "all", term: "all", variant: "all", letter: "all", search: "", sortBy: "date_desc" };

function applyFilters(all: Submission[], f: AdminFilters): Submission[] {
  const out = all.filter(
    (s) =>
      (f.grade === "all" || String(s.grade) === f.grade) &&
      (f.classGroup === "all" || s.classGroup === f.classGroup) &&
      (f.term === "all" || String(s.term) === f.term) &&
      (f.variant === "all" || (s.variant || "А") === f.variant) &&
      (f.letter === "all" || calculateLetterGrade(s.percentage) === f.letter) &&
      (!f.search || s.studentName.toLowerCase().includes(f.search.toLowerCase()))
  );
  const byName = (a: Submission, b: Submission) => a.studentName.localeCompare(b.studentName, "mn");
  return out.sort((a, b) => {
    switch (f.sortBy) {
      case "name_desc":
        return byName(b, a);
      case "class_asc":
        return a.classGroup.localeCompare(b.classGroup, "mn", { numeric: true }) || byName(a, b);
      case "score_desc":
        return b.percentage - a.percentage;
      case "score_asc":
        return a.percentage - b.percentage;
      case "date_desc":
        return b.date.localeCompare(a.date);
      default:
        return byName(a, b);
    }
  });
}

const avg = (xs: Submission[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b.percentage, 0) / xs.length) : 0);
const examName = (s: Submission) => s.examTitle ?? `${termLabel(s.term)}, ${s.variant || "А"}`;

export function AnalyticsTab({ filters: f, setFilters }: { filters: AdminFilters; setFilters: (f: AdminFilters) => void }) {
  const { toast } = useApp();
  const { submissions: all, removeSubmissions } = useTeacherData();
  const [viewing, setViewing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Submission | null>(null);
  const filtered = useMemo(() => applyFilters(all, f), [all, f]);
  const analysis = generateClassAnalysis(filtered, f.grade, f.classGroup);

  const update = (key: keyof AdminFilters, val: string) => setFilters({ ...f, [key]: val, ...(key === "grade" ? { classGroup: "all" } : {}) });

  const n = filtered.length;
  const avgPct = avg(filtered);
  const passRate = n ? Math.round((filtered.filter((x) => x.percentage >= 50).length / n) * 100) : 0;
  const qualityRate = n ? Math.round((filtered.filter((x) => x.percentage >= 70).length / n) * 100) : 0;
  const levelCounts = countLevels(filtered.map((s) => s.percentage));
  const totalEarned = round1(filtered.reduce((s, x) => s + (Number(x.score) || 0), 0));
  const totalMax = round1(filtered.reduce((s, x) => s + (Number(x.maxScore) || 0), 0));
  const avgScore = n ? round1(totalEarned / n) : 0;
  const sections = f.grade !== "all" ? getSectionsForGrade(Number(f.grade)).map((s) => `${f.grade}${s}`) : [];
  const scopeLabel = f.classGroup !== "all" ? `${f.classGroup} бүлэг` : f.grade !== "all" ? `${f.grade}-р анги` : "6–12-р анги";

  function exportCsv() {
    const headers = ["№", "Сурагчийн нэр", "Анги бүлэг", "Шалгалт", "Улирал", "Вариант", "Авсан оноо", "Нийт оноо", "Хувь (%)", "Үнэлгээний түвшин", "Хугацаа", "Чадварын үзүүлэлт", "Зөвлөмж дүгнэлт", "Огноо"];
    const rows = filtered.map((r, i) => {
      const lv = calculateLetterGrade(r.percentage);
      return [
        i + 1, r.studentName, r.classGroup, r.examTitle ?? "", String(r.term), r.variant || "А", r.score, r.maxScore, `${r.percentage}%`,
        `${lv} түвшин (${LEVEL_META[lv].range})`, formatTime(r.durationSec),
        Object.entries(r.skillBreakdown || {}).map(([k, v]) => `${k}:${v.earned}/${v.total}`).join(" | "),
        generateStudentRecommendation(r).fullText, r.date,
      ];
    });
    downloadBlob(toCsv([headers, ...rows]), `3r_Surguuli_MT_Dun_Dugnelt_${dateStamp()}.csv`);
    toast("Дүнг CSV файлаар татлаа.");
  }

  function exportExcel() {
    const body = filtered
      .map((r, i) => {
        const lv = calculateLetterGrade(r.percentage);
        const skills = Object.entries(r.skillBreakdown || {})
          .map(([k, v]) => `${k}:${v.total ? Math.round((v.earned / v.total) * 100) : 0}%`)
          .join(" • ");
        return `<tr><td style="text-align:center">${i + 1}</td><td><strong>${escapeHtml(r.studentName)}</strong></td><td style="text-align:center;font-weight:bold;color:#0052A5">${escapeHtml(
          r.classGroup
        )}</td><td>${escapeHtml(examName(r))}</td><td style="text-align:center">${r.score}</td><td style="text-align:center">${r.maxScore}</td><td style="text-align:center;font-weight:bold">${
          r.percentage
        }%</td><td style="text-align:center;font-weight:bold">${lv} түвшин (${LEVEL_META[lv].range})</td><td style="text-align:center">${formatTime(r.durationSec)}</td><td>${escapeHtml(
          skills
        )}</td><td>${escapeHtml(generateStudentRecommendation(r).fullText)}</td><td style="text-align:center">${escapeHtml(r.date)}</td></tr>`;
      })
      .join("");
    const levelCells = LEVEL_ORDER.map(
      (lv) => `<td style="text-align:center;background:#f8fafc"><strong>${lv} (${LEVEL_META[lv].range})</strong><br/>${levelCounts[lv]} сурагч (${n ? Math.round((levelCounts[lv] / n) * 100) : 0}%)</td>`
    ).join("");
    const html = `<table>
<tr><td colspan="12" class="title">НИЙСЛЭЛИЙН ЕРӨНХИЙ БОЛОВСРОЛЫН 3 ДУГААР СУРГУУЛЬ</td></tr>
<tr><td colspan="12" class="sub">Мэдээллийн технологийн шалгалтын дүн, чадварын шинжилгээ ба зөвлөмж; ${escapeHtml(scopeLabel)}; ${dateStamp()}</td></tr>
<tr><td colspan="12" style="background:#eff6ff;font-size:10pt"><strong>Дүгнэлт:</strong> ${escapeHtml(analysis.conclusion)} <strong>Зөвлөмж:</strong> ${escapeHtml(analysis.recommendation)}</td></tr>
<tr><td colspan="12" style="border:none;height:8px"></td></tr>
<thead><tr><th>№</th><th>Сурагчийн овог, нэр</th><th>Анги бүлэг</th><th>Шалгалт</th><th>Авсан оноо</th><th>Нийт оноо</th><th>Хувь (%)</th><th>Түвшин (I–VIII)</th><th>Хугацаа</th><th>Чадварын үзүүлэлт</th><th>Зөвлөмж дүгнэлт</th><th>Огноо</th></tr></thead>
<tbody>${body}<tr class="total-row"><td colspan="4" style="text-align:right">НИЙЛБЭР / ДУНДАЖ:</td><td style="text-align:center">${totalEarned} (дундаж ${avgScore})</td><td style="text-align:center">${totalMax}</td><td style="text-align:center">${avgPct}%</td><td colspan="5">Нийт ${n} сурагч</td></tr></tbody>
</table><br/><table><tr><th colspan="8">ҮНЭЛГЭЭНИЙ 8 ТҮВШНИЙ ТООЛЛОГО (I–VIII)</th></tr><tr>${levelCells}</tr></table>`;
    downloadBlob(
      toExcelHtml(html, ".title{font-size:14pt;font-weight:bold;color:#0052A5;border:none}.sub{font-size:10pt;color:#334155;border:none}.total-row td{background-color:#e2e8f0;font-weight:bold}"),
      `3r_Surguuli_MT_Dun_Dugnelt_${dateStamp()}.xls`
    );
    toast("Дүнг Excel файлаар татлаа.");
  }

  return (
    <>
      <PageHeader
        title="Үнэлгээ ба дүгнэлт"
        description={`${scopeLabel}: ${n} дүн. Анги, бүлэг, улирлаар шүүхэд дүгнэлт, зөвлөмж автоматаар шинэчлэгдэнэ.`}
        actions={
          <>
            <Button variant="success" onClick={exportExcel} icon={<FileSpreadsheet className="w-4 h-4" />}>
              Excel татах
            </Button>
            <Button onClick={exportCsv} icon={<Download className="w-4 h-4" />}>
              CSV
            </Button>
            <Button onClick={() => window.print()} icon={<Printer className="w-4 h-4" />}>
              Тайлан хэвлэх
            </Button>
          </>
        }
      />

      {/* Print-only header */}
      <div className="print-only mb-5 border-b-2 border-school pb-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-14 h-16">
              <SchoolCrest />
            </div>
            <div>
              <h1 className="text-base font-extrabold uppercase text-school">Нийслэлийн ерөнхий боловсролын 3 дугаар сургууль</h1>
              <p className="text-xs font-bold">Мэдээллийн технологийн шалгалтын нэгдсэн үнэлгээ, дүгнэлтийн тайлан</p>
              <p className="text-[11px] mt-0.5">{scopeLabel}</p>
            </div>
          </div>
          <div className="text-right text-[11px] leading-relaxed">
            <p>Хэвлэсэн: {dateStamp()}</p>
            <p>
              Шалгуулагч {n}, дундаж {avgPct}%, амжилт {passRate}%, чанар {qualityRate}%
            </p>
            <p>{LEVEL_ORDER.map((l) => `${l}:${levelCounts[l]}`).join(" ")}</p>
          </div>
        </div>
        <p className="text-[11px] mt-2">
          <strong>Дүгнэлт:</strong> {analysis.conclusion} <strong>Зөвлөмж:</strong> {analysis.recommendation}
        </p>
      </div>

      <Panel className="no-print mb-4" bodyClassName="p-5 space-y-4">
        <div className="overflow-x-auto -mx-1 px-1">
          <Segmented
            label="Анги"
            value={f.grade}
            onChange={(v) => update("grade", v)}
            options={[
              { value: "all", label: <>Бүгд <span className="opacity-60 tabular-nums">{all.length}</span></> },
              ...GRADES.map((g) => ({
                value: String(g),
                label: (
                  <>
                    {g}-р анги <span className="opacity-60 tabular-nums">{all.filter((s) => Number(s.grade) === g).length}</span>
                  </>
                ),
              })),
            ]}
          />
        </div>
        {sections.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => update("classGroup", "all")}
              aria-pressed={f.classGroup === "all"}
              className={`px-3 py-1 rounded-full text-sm font-semibold border transition ${f.classGroup === "all" ? "bg-ink text-white border-ink" : "bg-white text-ink border-line hover:border-[#9fb2cf]"}`}
            >
              Бүх бүлэг
            </button>
            {sections.map((cg) => {
              const subs = all.filter((s) => s.classGroup === cg);
              const active = f.classGroup === cg;
              return (
                <button
                  key={cg}
                  type="button"
                  onClick={() => update("classGroup", active ? "all" : cg)}
                  aria-pressed={active}
                  className={`px-3 py-1 rounded-full text-sm font-semibold border transition ${
                    active ? "bg-school text-white border-school" : subs.length ? "bg-white text-ink border-line hover:border-[#9fb2cf]" : "bg-white text-[#8a96ad] border-line"
                  }`}
                >
                  {cg}
                  {subs.length > 0 && <span className="opacity-70 tabular-nums font-medium"> {avg(subs)}%</span>}
                </button>
              );
            })}
          </div>
        )}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <Field label="Улирал">
            <select value={f.term} onChange={(e) => update("term", e.target.value)} className={fieldCls}>
              <option value="all">Бүгд</option>
              <option value="1">1-р улирал</option>
              <option value="2">2-р улирал</option>
              <option value="3">3-р улирал</option>
              <option value="Жилийн эцэс">Жилийн эцэс</option>
            </select>
          </Field>
          <Field label="Вариант">
            <select value={f.variant} onChange={(e) => update("variant", e.target.value)} className={fieldCls}>
              <option value="all">А ба Б</option>
              <option value="А">А вариант</option>
              <option value="Б">Б вариант</option>
            </select>
          </Field>
          <Field label="Түвшин">
            <select value={f.letter} onChange={(e) => update("letter", e.target.value)} className={fieldCls}>
              <option value="all">Бүх түвшин</option>
              {[...LEVEL_ORDER].reverse().map((l) => (
                <option key={l} value={l}>
                  {l} ({LEVEL_META[l].range})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Эрэмбэ">
            <select value={f.sortBy} onChange={(e) => update("sortBy", e.target.value)} className={fieldCls}>
              <option value="date_desc">Сүүлд өгснөөр</option>
              <option value="name_asc">Нэрээр А→Я</option>
              <option value="class_asc">Бүлгээр</option>
              <option value="score_desc">Оноо их→бага</option>
              <option value="score_asc">Оноо бага→их</option>
            </select>
          </Field>
          <Field label="Сурагч хайх">
            <input type="search" value={f.search} onChange={(e) => update("search", e.target.value)} placeholder="Нэр" className={fieldCls} />
          </Field>
        </div>
      </Panel>

      <div className="mb-4">
        <StatBand
          items={[
            { label: "Шалгуулагч", value: n, sub: `дундаж ${avgScore} оноо` },
            { label: "Дундаж гүйцэтгэл", value: `${avgPct}%`, tone: "text-school" },
            { label: "Амжилт (IV–VIII)", value: `${passRate}%`, tone: "text-ok-ink" },
            { label: "Чанар (VI–VIII)", value: `${qualityRate}%`, tone: "text-ink" },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4 mb-4 items-start">
        <Panel title="Түвшний хуваарилалт" description="I (0–29%) – VIII (90–100%)" className="xl:col-span-3">
          {n === 0 ? (
            <p className="text-sm text-ink-soft">Шүүлтэд тохирох дүн алга.</p>
          ) : (
            <>
              <div className="flex h-9 rounded-lg overflow-hidden ring-1 ring-line" role="img" aria-label={LEVEL_ORDER.map((l) => `${l}: ${levelCounts[l]}`).join(", ")}>
                {LEVEL_ORDER.map((l) =>
                  levelCounts[l] > 0 ? (
                    <div
                      key={l}
                      style={{ width: `${(levelCounts[l] / n) * 100}%`, background: LEVEL_META[l].hex }}
                      className="flex items-center justify-center text-[11px] font-bold text-white min-w-0"
                      title={`${l} түвшин: ${levelCounts[l]} сурагч`}
                    >
                      {(levelCounts[l] / n) * 100 >= 7 ? l : ""}
                    </div>
                  ) : null
                )}
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 mt-3">
                {LEVEL_ORDER.map((l) => (
                  <div key={l} className="text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm" style={{ background: LEVEL_META[l].hex }} />
                      <span className="text-xs font-bold text-ink">{l}</span>
                    </div>
                    <p className="text-sm font-bold tabular-nums text-ink">{levelCounts[l]}</p>
                    <p className="text-[11px] text-ink-soft tabular-nums">{n ? Math.round((levelCounts[l] / n) * 100) : 0}%</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </Panel>
        <Panel title={`Дүгнэлт: ${analysis.title}`} className="xl:col-span-2">
          <p className="text-sm text-ink leading-relaxed">{analysis.conclusion}</p>
          <p className="text-sm text-ok-ink leading-relaxed mt-4 rounded-lg bg-ok px-3.5 py-3">{analysis.recommendation}</p>
        </Panel>
      </div>

      {n > 0 && <AnalyticsCharts filtered={filtered} gradeFilter={f.grade} />}

      <Panel title="Дүнгийн бүртгэл" description="Нэр дээр дарж хариулт, зөвлөмжийг харна." className="print-container" bodyClassName="">
        {n === 0 ? (
          <EmptyState title="Шүүлтэд тохирох дүн алга.">Шүүлтүүрээ өөрчлөх эсвэл сурагчдаар шалгалт өгүүлнэ үү.</EmptyState>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs font-semibold text-ink-soft border-b border-line bg-paper">
                  {["№", "Сурагч", "Бүлэг", "Шалгалт", "Оноо", "Хувь", "Түвшин", "Хугацаа", "Зөвлөмж"].map((h) => (
                    <th key={h} className="py-2.5 px-3 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                  <th className="no-print py-2.5 px-3">
                    <span className="sr-only">Үйлдэл</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((s, i) => {
                  const lv = calculateLetterGrade(s.percentage);
                  const rec = generateStudentRecommendation(s);
                  return (
                    <tr key={s.id} className="hover:bg-paper">
                      <td className="py-2.5 px-3 text-[#8a96ad] tabular-nums">{i + 1}</td>
                      <td className="py-2.5 px-3 font-semibold text-ink whitespace-nowrap">
                        <button type="button" onClick={() => setViewing(s.id)} className="hover:text-school hover:underline text-left">
                          {s.studentName}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 font-bold text-school">{s.classGroup}</td>
                      <td className="py-2.5 px-3 text-ink-soft whitespace-nowrap">{examName(s)}</td>
                      <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                        {s.score}/{s.maxScore}
                      </td>
                      <td className="py-2.5 px-3 font-semibold tabular-nums">{s.percentage}%</td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded-md font-bold text-xs border ${LEVEL_META[lv].badge}`}>{lv}</span>
                      </td>
                      <td className="py-2.5 px-3 text-ink-soft tabular-nums">{formatTime(s.durationSec)}</td>
                      <td className="py-2.5 px-3 text-xs text-ink-soft max-w-[260px]" title={rec.fullText}>
                        {rec.weakText}
                      </td>
                      <td className="no-print py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => setDeleting(s)}
                          className="p-1.5 rounded-md text-[#8a96ad] hover:text-pen hover:bg-bad"
                          aria-label={`${s.studentName}-ийн дүнг устгах`}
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
                <tr className="border-t-2 border-line bg-paper font-semibold text-ink">
                  <td colSpan={4} className="py-2.5 px-3 text-right text-xs">
                    Нийлбэр / дундаж
                  </td>
                  <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                    {totalEarned}/{totalMax}
                  </td>
                  <td className="py-2.5 px-3 tabular-nums">{avgPct}%</td>
                  <td colSpan={4} className="py-2.5 px-3 text-xs text-ink-soft">
                    Амжилт {passRate}%, чанар {qualityRate}%
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        <div className="print-only mt-8 pt-4 px-5 pb-5">
          <div className="grid grid-cols-2 gap-8 text-xs">
            <p className="font-bold">Шалгалт авсан багш: _______________________ / МТ-ийн багш /</p>
            <p className="font-bold text-right">Хянасан сургалтын менежер: _______________________</p>
          </div>
        </div>
      </Panel>

      {viewing && <StudentDetailModal subId={viewing} onClose={() => setViewing(null)} />}
      {deleting && (
        <PinModal
          title="Сурагчийн дүнг устгах уу?"
          description={`${deleting.studentName} (${deleting.classGroup})-ийн дүн устна. Буцаах боломжгүй.`}
          onConfirm={async (pin) => {
            const err = await removeSubmissions([deleting.id], pin);
            if (!err) toast("Дүн устгагдлаа.");
            return err;
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
