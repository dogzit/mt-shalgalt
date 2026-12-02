"use client";

import { BarElement, CategoryScale, Chart as ChartJS, Filler, LineElement, LinearScale, PointElement, Tooltip } from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import { Panel } from "@/components/teacher/ui";
import { getSectionsForGrade } from "@/lib/curriculum";
import type { Submission } from "@/lib/types";

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Filler, Tooltip);
ChartJS.defaults.font.family = "var(--font-golos), system-ui, sans-serif";
ChartJS.defaults.color = "#475569";

const noLegend = { legend: { display: false } };
const grid = { color: "#e9eef4" };

export function AnalyticsCharts({ filtered, gradeFilter }: { filtered: Submission[]; gradeFilter: string }) {
  const classGroups: Record<string, number[]> = {};
  if (gradeFilter !== "all") for (const sec of getSectionsForGrade(Number(gradeFilter))) classGroups[`${gradeFilter}${sec}`] = [];
  for (const s of filtered) (classGroups[s.classGroup] ??= []).push(s.percentage);
  const classLabels = Object.keys(classGroups).sort((a, b) => a.localeCompare(b, "mn", { numeric: true }));
  const classAvgs = classLabels.map((k) => (classGroups[k].length ? Math.round(classGroups[k].reduce((a, b) => a + b, 0) / classGroups[k].length) : 0));

  const skillTotals: Record<string, { earned: number; total: number }> = {};
  for (const s of filtered) {
    for (const [code, v] of Object.entries(s.skillBreakdown || {})) {
      const t = (skillTotals[code] ??= { earned: 0, total: 0 });
      t.earned += v.earned;
      t.total += v.total;
    }
  }
  const skillLabels = Object.keys(skillTotals).sort();
  const skillPcts = skillLabels.map((k) => (skillTotals[k].total ? Math.round((skillTotals[k].earned / skillTotals[k].total) * 100) : 0));
  const sample = filtered.slice(0, 20);

  return (
    <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
      <Panel title="Бүлэг тус бүрийн дундаж" description="Бүлгүүдийн дундаж гүйцэтгэл, %">
        <div className="h-60">
          <Bar
            data={{ labels: classLabels, datasets: [{ label: "Дундаж %", data: classAvgs, backgroundColor: "#0052A5", borderRadius: 6, maxBarThickness: 36 }] }}
            options={{ responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100, grid }, x: { grid: { display: false } } }, plugins: noLegend }}
          />
        </div>
      </Panel>
      <Panel title="Чадвар тус бүрийн эзэмшилт" description="Хөтөлбөрийн код бүрээр; ногоон 80%+, цэнхэр 65–79%, шар 65%-иас доош">
        <div className="h-60">
          <Bar
            data={{
              labels: skillLabels,
              datasets: [{ label: "Эзэмшилт %", data: skillPcts, backgroundColor: skillPcts.map((p) => (p >= 80 ? "#16a34a" : p >= 65 ? "#0052A5" : "#eab308")), borderRadius: 4 }],
            }}
            options={{ indexAxis: "y", responsive: true, maintainAspectRatio: false, scales: { x: { beginAtZero: true, max: 100, grid }, y: { grid: { display: false } } }, plugins: noLegend }}
          />
        </div>
      </Panel>
      <Panel title="Сурагч тус бүрийн гүйцэтгэл" description={`Жагсаалтын эхний ${sample.length} сурагч, %`} className="lg:col-span-2">
        <div className="h-56">
          <Line
            data={{
              labels: sample.map((s) => s.studentName.split(" ").pop() ?? s.studentName),
              datasets: [
                { label: "Гүйцэтгэл %", data: sample.map((s) => s.percentage), borderColor: "#0052A5", backgroundColor: "rgba(0, 82, 165, 0.10)", fill: true, tension: 0.3, pointRadius: 3 },
              ],
            }}
            options={{ responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100, grid }, x: { grid: { display: false } } }, plugins: noLegend }}
          />
        </div>
      </Panel>
    </div>
  );
}
