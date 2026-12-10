const nf = (d: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: d, minimumFractionDigits: d });

export const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Formata número; ausência é sempre explícita ("—"), nunca zero. */
export function fmt(v: unknown, d = 0): string {
  return isNum(v) ? nf(d).format(v) : "—";
}
export function pct(v: unknown, d = 1): string {
  return isNum(v) ? `${nf(d).format(v)}%` : "—";
}
export function pp(v: unknown, d = 1): string {
  return isNum(v) ? `${v > 0 ? "+" : ""}${nf(d).format(v)} p.p.` : "—";
}
export function compact(v: unknown): string {
  if (!isNum(v)) return "—";
  const a = Math.abs(v);
  if (a >= 1e9) return `${nf(1).format(v / 1e9)} bi`;
  if (a >= 1e6) return `${nf(1).format(v / 1e6)} mi`;
  if (a >= 1e4) return `${nf(1).format(v / 1e3)} mil`;
  return nf(0).format(v);
}
export function brl(v: unknown, d = 0): string {
  return isNum(v) ? `R$ ${nf(d).format(v)}` : "—";
}
export const UNIVERSOS: Record<string, string> = {
  R1: "Núcleo criativo",
  R2: "Núcleo + criatividade aplicada",
  R3: "Ecossistema ampliado",
  LIT: "Referência ampliada (literatura)",
};
export const UNIV_COLOR: Record<string, string> = { R1: "#79B7A3", R2: "#6B91BF", R3: "#D5B56D", LIT: "#A8ADB4" };
export const UNAVAILABLE = "Dado indisponível para este recorte territorial ou período.";
