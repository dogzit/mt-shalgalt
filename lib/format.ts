export const OPTION_LETTERS = ["А", "Б", "В", "Г", "Д", "Е"];

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function dateStamp(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function dateTimeString(d = new Date()): string {
  return `${dateStamp(d)} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function escapeHtml(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** CSV with a BOM so Excel opens Cyrillic correctly. Every cell is quoted. */
export function toCsv(rows: (string | number)[][]): Blob {
  const text = rows
    .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
  return new Blob(["﻿", text], { type: "text/csv;charset=utf-8;" });
}

/** An HTML table that Excel opens as a .xls sheet. */
export function toExcelHtml(inner: string, extraCss = ""): Blob {
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="UTF-8" /><style>
body { font-family: Arial, sans-serif; }
table { border-collapse: collapse; }
th, td { border: 1px solid #475569; padding: 6px 8px; font-size: 11pt; }
th { background-color: #0052A5; color: #ffffff; font-weight: bold; }
${extraCss}
</style></head><body>${inner}</body></html>`;
  return new Blob(["﻿", html], { type: "application/vnd.ms-excel;charset=utf-8;" });
}
