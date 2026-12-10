import { useEffect, useRef } from "react";
import { useData, useParam } from "../hooks/useData";
import { ErrorMsg, Loading, PageHead, Provenance } from "../components/Provenance";

const CAMPOS: [string, string][] = [
  ["definicao_conceitual", "Definição conceitual"], ["definicao_operacional", "Definição operacional"], ["formula", "Fórmula"],
  ["formula_original", "Fórmula original"], ["justificativa_adaptacao", "Justificativa da adaptação"], ["numerador", "Numerador"],
  ["denominador", "Denominador"], ["unidade", "Unidade"], ["periodicidade", "Periodicidade"], ["universo", "Universo"], ["fonte", "Fonte"],
  ["referencia", "Referência bibliográfica"], ["restricoes_territoriais", "Restrições territoriais"], ["dados_ausentes", "Regras para dados ausentes"],
  ["denominador_zero", "Regras para denominador zero"], ["interpretacao", "Interpretação"], ["limitacoes", "Limitações"], ["versao", "Versão"],
];

/** Fichas geradas a partir de config/indicators/registry.yaml (fonte única). */
export default function Indicadores() {
  const reg = useData<any>("data/indicadores.json");
  const [id] = useParam("id", "");
  const refs = useRef<Record<string, HTMLElement | null>>({});
  useEffect(() => { if (id && reg.data) refs.current[id]?.scrollIntoView({ block: "start" }); }, [id, reg.data]);
  if (reg.error) return <ErrorMsg msg={reg.error} />;
  if (!reg.data) return <Loading />;
  const ind = reg.data.indicadores as any[];
  const grupos: [string, string][] = [["A", "Consolidados na literatura"], ["B", "Adaptados"], ["C", "Propostos pelo Atlas"]];
  return (
    <article>
      <PageHead titulo="Indicadores do Atlas" lede="Fichas metodológicas completas. As siglas são identificadores operacionais, não reivindicações de ineditismo; indicadores propostos pelo Atlas estão sujeitos a validação." />
      <p className="meta">Registro versão {reg.data.versao_registro}, revisado em {reg.data.data_revisao}. Fonte única: <code>config/indicators/registry.yaml</code>.</p>
      <nav aria-label="Índice de indicadores" style={{ margin: "1rem 0 2rem" }}>
        {grupos.map(([c, n]) => (
          <p key={c} style={{ marginBottom: "0.4rem" }}><Provenance cat={c as "A"} /> {n}: {ind.filter((i) => i.categoria === c).map((i, k) => <span key={i.id}>{k > 0 && ", "}<a href={`#/indicadores?id=${i.sigla.toLowerCase().split(" ")[0]}`} onClick={(e) => { e.preventDefault(); refs.current[i.sigla.toLowerCase().split(" ")[0]]?.scrollIntoView(); }}>{i.sigla}</a></span>)}</p>
        ))}
      </nav>
      {ind.map((i) => {
        const key = i.sigla.toLowerCase().split(" ")[0];
        return (
          <section key={i.id} ref={(el) => { refs.current[key] = el; refs.current[i.id] = el; }} style={{ borderTop: "1px solid #2f343a", padding: "1.5rem 0", scrollMarginTop: "4rem" }}>
            <div style={{ display: "flex", gap: "1rem", alignItems: "baseline", flexWrap: "wrap" }}>
              <h2 style={{ fontSize: "1.5rem" }}>{i.nome}</h2><span className="meta">{i.sigla}</span><Provenance cat={i.categoria} /><span className="tag">Dimensão MDCT: {i.dimensao_mdct}</span>
            </div>
            <dl className="kv" style={{ marginTop: "1rem" }}>
              {CAMPOS.filter(([k]) => i[k]).map(([k, n]) => (
                <div key={k} style={{ display: "contents" }}><dt>{n}</dt><dd style={k.startsWith("formula") ? { fontFamily: "var(--serif)", fontSize: "1.02rem" } : undefined}>{String(i[k])}</dd></div>
              ))}
              <dt>Testes</dt><dd>{(i.testes ?? []).join("; ")}</dd>
            </dl>
          </section>
        );
      })}
    </article>
  );
}
