import type { Mun } from "../stores/panel";
import { brl, fmt, isNum, pct, pp } from "./format";
import { quantileBins, thresholdBins, type Bin } from "../maps/ChoroplethMap";

export type Metric = {
  id: string; label: string; unidade: string; categoria: "A" | "B" | "C"; fonte: string; periodo: (ano: number, meta: any) => string;
  get: (m: Mun) => number | null; f: (v: unknown) => string; bins: (vals: number[]) => Bin[]; universo?: string; nota?: string;
};

const SEQ = ["#1f3347", "#2d4d6b", "#3f6c95", "#6B91BF", "#a9c3e3"];
const DIV = ["#7d4a3a", "#b07a66", "#4a4f55", "#5c9483", "#9fd8c4"];
const CEMPRE = "IBGE/CEMPRE (SIDRA 9528, 9509)";
const ok = (m: Mun, u: string) => (m[`sigilo_${u}`] === 0 ? (m[`ql_${u}`] as number | null) : null);

export const METRICS: Metric[] = [
  { id: "ql_ul_R2", label: "Quociente locacional de estabelecimentos (R2)", unidade: "QL (Brasil = 1)", categoria: "A", fonte: CEMPRE, universo: "R2",
    periodo: (a) => String(a), get: (m) => m.ql_ul_R2 ?? null, f: (v) => fmt(v, 2),
    bins: () => thresholdBins([0.5, 1, 1.5, 2.5], ["#4a3a35", "#7d5a4d", "#3d6458", "#5c9483", "#9fd8c4"], (v) => fmt(v, 1)),
    nota: "Calculado sobre unidades locais, que o IBGE divulga sem sigilo: cobre todos os municípios. Mede presença de estabelecimentos, não de pessoas ocupadas." },
  ...(["R1", "R2", "R3"] as const).map((u): Metric => ({
    id: `ql_${u}`, label: `Quociente locacional (${u})`, unidade: "QL (Brasil = 1)", categoria: "A", fonte: CEMPRE, universo: u,
    periodo: (a) => String(a), get: (m) => ok(m, u), f: (v) => fmt(v, 2),
    bins: () => thresholdBins([0.5, 1, 1.5, 2.5], ["#4a3a35", "#7d5a4d", "#3d6458", "#5c9483", "#9fd8c4"], (v) => fmt(v, 1)),
    nota: "Municípios com células em sigilo estatístico no universo não têm QL publicado.",
  })),
  { id: "part_R2", label: "Participação criativa no pessoal ocupado (R2)", unidade: "%", categoria: "A", fonte: CEMPRE, universo: "R2",
    periodo: (a) => String(a), get: (m) => (m.sigilo_R2 === 0 ? m.part_R2 : null), f: (v) => pct(v, 2),
    bins: (v) => quantileBins(v, SEQ, (x) => fmt(x, 1)) },
  { id: "po_R2", label: "Pessoal ocupado criativo (R2), soma divulgada", unidade: "pessoas", categoria: "A", fonte: CEMPRE, universo: "R2",
    periodo: (a) => String(a), get: (m) => m.po_R2, f: (v) => fmt(v), bins: () => thresholdBins([10, 50, 250, 2000], SEQ, (x) => fmt(x)),
    nota: "Em municípios com sigilo, a soma é limite inferior." },
  { id: "idrc_ul", label: "IDRC de estabelecimentos (R2)", unidade: "p.p.", categoria: "C", fonte: CEMPRE, universo: "R2",
    periodo: (_a, meta) => `${meta.cempre.serie_B[0]}–${meta.cempre.serie_B[1]}`, get: (m) => m.idrc_ul ?? null, f: (v) => pp(v),
    bins: () => thresholdBins([-20, -5, 5, 20], DIV, (x) => fmt(x, 0)), nota: "Unidades locais; exige 10 ou mais estabelecimentos criativos no ano inicial. Positivo não implica crescimento absoluto positivo." },
  { id: "idsc_R3", label: "IDSC: diversificação setorial criativa", unidade: "0–100", categoria: "B", fonte: CEMPRE, universo: "R3",
    periodo: (a) => String(a), get: (m) => m.idsc_R3, f: (v) => fmt(v, 1), bins: (v) => quantileBins(v, SEQ, (x) => fmt(x, 0)),
    nota: "Pessoal ocupado; K fixo = 7 grupos. Não calculado quando há células em sigilo no universo R3." },
  { id: "idsc_ul_R3", label: "IDSC de estabelecimentos (R3)", unidade: "0–100", categoria: "B", fonte: CEMPRE, universo: "R3",
    periodo: (a) => String(a), get: (m) => m.idsc_ul_R3 ?? null, f: (v) => fmt(v, 1), bins: (v) => quantileBins(v, SEQ, (x) => fmt(x, 0)),
    nota: "Diversificação das unidades locais entre os 7 grupos; cobertura completa." },
  { id: "ipec_B", label: "IPEC: persistência da especialização (2022–2024)", unidade: "%", categoria: "C", fonte: CEMPRE, universo: "R2",
    periodo: (_a, meta) => `${meta.cempre.serie_B[0]}–${meta.cempre.serie_B[1]}`, get: (m) => m.ipec_B, f: (v) => pct(v, 0),
    bins: () => thresholdBins([1, 34, 67, 100], ["#2a2e33", "#3f6c95", "#5c88b8", "#86aad6", "#79B7A3"], (x) => fmt(x, 0)) },
  { id: "icic", label: "ICIC: capacidades institucionais para a criatividade", unidade: "0–100", categoria: "C", fonte: "IBGE/MUNIC 2021",
    periodo: () => "2021", get: (m) => m.icic, f: (v) => fmt(v, 0),
    bins: () => thresholdBins([12.5, 37.5, 62.5, 87.5], ["#3a3f45", "#3f6c95", "#5c88b8", "#86aad6", "#c4d8f0"], (x) => fmt(x, 0)) },
  { id: "iefc", label: "IEFC: esforço fiscal cultural", unidade: "% da despesa liquidada", categoria: "C", fonte: "Tesouro Nacional/SICONFI (DCA Anexo I-E)",
    periodo: (_a, meta) => String(meta.siconfi_ano), get: (m) => m.iefc, f: (v) => pct(v, 2),
    bins: () => thresholdBins([0.25, 0.5, 1, 2], SEQ, (x) => fmt(x, 2)) },
  { id: "cultura_real_pc", label: "Despesa cultural real por habitante", unidade: "R$ por habitante (preços constantes)", categoria: "A",
    fonte: "SICONFI; IBGE; IPCA/BCB", periodo: (_a, meta) => `${meta.siconfi_ano} (preços de ${meta.precos_base})`, get: (m) => m.cultura_real_pc, f: (v) => brl(v, 2),
    bins: (v) => quantileBins(v, SEQ, (x) => fmt(x, 0)) },
  { id: "salic_captado_pc", label: "Captação Lei de Incentivo por habitante", unidade: "R$ por habitante (preços constantes)", categoria: "A",
    fonte: "MinC/SALIC", periodo: (_a, meta) => `coortes ${meta.salic_coortes?.join(", ")}`, get: (m) => m.salic_captado_pc, f: (v) => brl(v, 2),
    bins: () => thresholdBins([0.5, 5, 20, 80], SEQ, (x) => fmt(x, 1)), nota: "Município do proponente; municípios sem projetos aparecem como sem dado." },
];

export const LISA_COLORS: Record<string, string> = {
  "Alto-Alto": "#79B7A3", "Baixo-Baixo": "#3f6c95", "Alto-Baixo": "#D5B56D", "Baixo-Alto": "#CB846B", "Não significativo": "#3a3f45",
};

export function values(list: Mun[], m: Metric): Map<number, number | null> {
  return new Map(list.map((x) => [x.cod_mun, m.get(x)]));
}
export function finite(list: Mun[], m: Metric): number[] {
  return list.map(m.get).filter(isNum);
}
