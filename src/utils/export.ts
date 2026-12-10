// Exportações seguras: CSV (com proteção contra CSV injection), JSON, XLSX, PNG/SVG.

const DANGEROUS = /^[=+\-@\t\r]/;

/** Neutraliza fórmulas em planilhas (OWASP CSV injection). Números não são alterados. */
export function csvCell(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return Number.isFinite(v) ? String(v).replace(".", ",") : "";
  let s = String(v);
  if (DANGEROUS.test(s)) s = `'${s}`;
  if (/[";\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCSV(records: Record<string, unknown>[], cols?: string[], note?: string): string {
  const c = cols ?? Object.keys(records[0] ?? {});
  const head = c.map(csvCell).join(";");
  const body = records.map((r) => c.map((k) => csvCell(r[k])).join(";")).join("\n");
  return (note ? `${csvCell(note)}\n` : "") + head + "\n" + body;
}

export function download(name: string, content: BlobPart, type: string): void {
  const safe = name.replace(/[^\w.\- ]+/g, "_").slice(0, 120);
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = safe;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadCSV(name: string, records: Record<string, unknown>[], cols?: string[], note?: string) {
  download(`${name}.csv`, "﻿" + toCSV(records, cols, note), "text/csv;charset=utf-8");
}

export function downloadJSON(name: string, obj: unknown) {
  download(`${name}.json`, JSON.stringify(obj, null, 1), "application/json");
}

export async function downloadXLSX(name: string, records: Record<string, unknown>[], cols?: string[]) {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const c = cols ?? Object.keys(records[0] ?? {});
  const header = c.map((k) => ({ value: k, fontWeight: "bold" as const }));
  const data = records.map((r) =>
    c.map((k) => {
      const v = r[k];
      if (typeof v === "number" && Number.isFinite(v)) return { type: Number, value: v };
      if (v === null || v === undefined) return null;
      return { type: String, value: String(v) };
    }),
  );
  await writeXlsxFile([header, ...data] as any).toFile(`${name.replace(/[^\w.\- ]+/g, "_")}.xlsx`);
}
