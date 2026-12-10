// Motor determinístico de análises: cada frase corresponde a um resultado calculado.
// Estrutura: resultado observado → interpretação → limitação. Sem IA, sem causalidade inferida.
import { fmt, isNum, pct, pp } from "./format";

export type Insight = { observado: string; interpretacao?: string; limitacao?: string };

export function variacao(a: number, b: number): number | null {
  return isNum(a) && isNum(b) && a !== 0 ? (100 * (b - a)) / a : null;
}

export function crescimentoRelativo(nome: string, a0: number, a1: number, t0: number, t1: number, ano0: number, ano1: number): Insight | null {
  const gc = variacao(a0, a1), gt = variacao(t0, t1);
  if (gc === null || gt === null) return null;
  const d = gc - gt;
  return {
    observado: `Entre ${ano0} e ${ano1}, o pessoal ocupado em ${nome} variou ${pct(gc)}, ante ${pct(gt)} do pessoal ocupado total (diferença de ${pp(d)}).`,
    interpretacao: Math.abs(d) < 0.5
      ? "As duas taxas são praticamente equivalentes no período."
      : d > 0 ? "O conjunto criativo ganhou participação na estrutura ocupacional." : "O conjunto criativo perdeu participação na estrutura ocupacional.",
    limitacao: "Comparação dentro da mesma série do CEMPRE; pessoal ocupado inclui sócios e proprietários e não equivale a vínculos da RAIS.",
  };
}

export function concentracao(icct: number, ano: number, escala: string): Insight | null {
  if (!isNum(icct)) return null;
  return {
    observado: `Em ${ano}, o índice de concentração criativa territorial (ICCT) entre ${escala} foi ${fmt(icct, 2)}.`,
    interpretacao: icct > 1
      ? `O emprego criativo está ${fmt(icct, 1)} vezes mais concentrado (em termos de HHI) do que o emprego total no mesmo conjunto territorial.`
      : "O emprego criativo é menos concentrado do que o emprego total.",
    limitacao: "Somas municipais excluem células desidentificadas pelo sigilo estatístico (limite inferior).",
  };
}

export function especializacao(n: number, nPeq: number, total: number, ano: number): Insight {
  return {
    observado: `${fmt(n)} dos ${fmt(total)} municípios com dados apresentam QL ≥ 1 e pelo menos 50 pessoas ocupadas no universo núcleo + aplicada em ${ano}; ${fmt(nPeq)} deles têm menos de 100 mil habitantes.`,
    interpretacao: "Especialização relativa não é sinônimo de massa crítica nem de competitividade; ver persistência (IPEC) e dinamismo (IDRC).",
    limitacao: "Limiares de QL e massa crítica são parâmetros operacionais testados em análise de sensibilidade.",
  };
}
