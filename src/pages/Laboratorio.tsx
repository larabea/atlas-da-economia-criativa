import { Fragment, useMemo, useState } from "react";
import { useData } from "../hooks/useData";
import { rows } from "../services/data";
import { useMeta } from "../stores/panel";
import { Figure } from "../components/Figure";
import { Block, CLASSIF, FONTE_CEMPRE } from "../components/common";
import { ErrorMsg, Loading, PageHead, Provenance } from "../components/Provenance";
import { downloadJSON } from "../utils/export";
import { fmt, pct } from "../utils/format";

const CAMS = ["1", "2", "3", "LIT"];
const CAM_NOME: Record<string, string> = { "1": "R1 núcleo", "2": "R2 aplicada", "3": "R3 ecossistema", LIT: "Somente literatura" };

/** Laboratório de Mensuração Criativa: recálculo transparente no navegador, sem alterar silenciosamente o universo. */
export default function Laboratorio() {
  const meta = useMeta();
  const tx = useData<any>("data/taxonomia.json");
  const nac = useData<any>("data/nacional.json");
  const uf = useData<any>("data/uf.json");
  const hip = useData<any[]>("data/hipoteses.json");
  const val = useData<any>("data/validacao.json");
  const tip = useData<any>("data/tipologia.json");
  const [incl, setIncl] = useState<Set<string> | null>(null);

  const classes: any[] = useMemo(() => tx.data?.classes ?? [], [tx.data]);
  const sel = useMemo(() => incl ?? new Set(classes.filter((c) => ["1", "2"].includes(c.camada)).map((c) => c.cnae_classe)), [incl, classes]);
  const ano = meta.data?.cempre.serie_B[1];
  const brCls = useMemo(() => rows<any>(nac.data?.classes).filter((r) => r.ano === ano), [nac.data, ano]);
  const ufCls = useMemo(() => rows<any>(uf.data?.classes_ultimo), [uf.data]);
  const ufSer = useMemo(() => rows<any>(uf.data?.serie).filter((r) => r.ano === ano && r.serie === "B"), [uf.data, ano]);
  const brSer = useMemo(() => rows<any>(nac.data?.serie).find((r) => r.ano === ano && r.serie === "B"), [nac.data, ano]);

  const calc = useMemo(() => {
    if (!brSer) return null;
    const brPo = brCls.filter((r) => sel.has(r.cnae_classe)).reduce((a, r) => a + (r.po ?? 0), 0);
    const share = brPo / brSer.po_total;
    const ufs = ufSer.map((u) => {
      const po = ufCls.filter((r) => r.cod_territorio === u.cod && sel.has(r.cnae_classe)).reduce((a, r) => a + (r.po ?? 0), 0);
      return { uf: u.uf, po, part: (100 * po) / u.po_total, ql: po / u.po_total / share, ql_R2: u.ql_R2 };
    }).sort((a, b) => b.ql - a.ql);
    return { brPo, part: 100 * share, ufs };
  }, [sel, brCls, ufCls, ufSer, brSer]);

  if (meta.error || tx.error) return <ErrorMsg msg={meta.error ?? tx.error ?? ""} />;
  if (!meta.data || !tx.data || !nac.data || !uf.data || !calc) return <Loading />;
  const toggle = (c: string) => { const n = new Set(sel); if (n.has(c)) n.delete(c); else n.add(c); setIncl(n); };
  const preset = (cams: string[]) => setIncl(new Set(classes.filter((c) => cams.includes(c.camada)).map((c) => c.cnae_classe)));
  const ismc = nac.data.ismc as any[];
  const custom = !["1", "1,2", "1,2,3", "1,2,3,LIT"].some((p) => { const s = new Set(classes.filter((c) => p.split(",").includes(c.camada)).map((c) => c.cnae_classe)); return s.size === sel.size && [...s].every((x) => sel.has(x)); });

  return (
    <article>
      <PageHead titulo="Laboratório de pesquisa" lede="Hipóteses e seus testes, sensibilidade classificatória, validação dos indicadores e tipologias exploratórias. Tudo o que aparece aqui é reproduzível a partir do pipeline." />

      <Block titulo="Laboratório de mensuração criativa" meta="Inclua ou exclua classes CNAE e veja como mudam a participação nacional e a especialização das UFs. A classificação usada fica registrada nos parâmetros exportados.">
        <div className="controls">
          <button className="btn ghost" onClick={() => preset(["1"])}>R1</button>
          <button className="btn ghost" onClick={() => preset(["1", "2"])}>R2</button>
          <button className="btn ghost" onClick={() => preset(["1", "2", "3"])}>R3</button>
          <button className="btn ghost" onClick={() => preset(["1", "2", "3", "LIT"])}>LIT</button>
          <button className="btn" onClick={() => downloadJSON("parametros-classificacao", { versao_coaoc: "1.0.0", ano, classes_incluidas: [...sel].sort(), personalizada: custom, resultado: { participacao_brasil: calc.part, pessoal_ocupado: calc.brPo } })}>Exportar parâmetros</button>
        </div>
        <p className="meta">Classificação em uso: {custom ? "personalizada (não equivale a nenhum recorte COAOC)" : "recorte COAOC padrão"}; {sel.size} classes. Participação no pessoal ocupado do Brasil em {ano}: <b className="num">{pct(calc.part, 2)}</b> ({fmt(calc.brPo)} pessoas).</p>
        <div className="grid">
          <div className="c5" style={{ maxHeight: 520, overflowY: "auto" }}>
            {CAMS.map((cam) => (
              <fieldset key={cam} style={{ border: 0, borderTop: "1px solid #2f343a", padding: "0.6rem 0", margin: 0 }}>
                <legend className="meta">{CAM_NOME[cam]}</legend>
                {classes.filter((c) => c.camada === cam).map((c) => (
                  <label key={c.cnae_classe} style={{ display: "flex", gap: "0.5rem", fontSize: "0.85rem", padding: "0.15rem 0" }} title={c.justificativa}>
                    <input type="checkbox" checked={sel.has(c.cnae_classe)} onChange={() => toggle(c.cnae_classe)} />
                    <span>{c.cnae_classe.slice(0, 2)}.{c.cnae_classe.slice(2, 4)}-{c.cnae_classe[4]} {c.descricao} <span className="meta">({c.grau_certeza})</span></span>
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
          <div className="c7">
            <Figure titulo="QL das UFs com a classificação escolhida" unidade="QL (Brasil = 1)" periodo={String(ano)} fonte={FONTE_CEMPRE} classificacao={custom ? "Personalizada no Laboratório" : CLASSIF}
              categoria="A" file="lab-ql-uf" height={480} nota="Pontos: QL no recorte padrão R2 para comparação." data={calc.ufs}
              option={{ tooltip: { trigger: "axis", valueFormatter: (v: any) => fmt(v, 2) }, legend: { top: 0 }, xAxis: { type: "category", data: calc.ufs.map((r) => r.uf) }, yAxis: { type: "value" },
                series: [{ name: "Classificação escolhida", type: "bar", data: calc.ufs.map((r) => r.ql), color: "#6B91BF" }, { name: "R2 padrão", type: "scatter", data: calc.ufs.map((r) => r.ql_R2), color: "#D5B56D" }] }} />
          </div>
        </div>
        <h3 style={{ marginTop: "1.5rem" }}>Sensibilidade à mensuração (ISMC) <Provenance cat="C" /></h3>
        <div className="tablewrap"><table className="data"><thead><tr><th>Medida</th><th className="r">Ano</th><th className="r">R1</th><th className="r">R2</th><th className="r">R3</th><th className="r">LIT</th><th className="r">ISMC</th></tr></thead>
          <tbody>{ismc.map((r, i) => <tr key={i}><td>{r.medida}</td><td className="r">{r.ano}</td>{["R1", "R2", "R3", "LIT"].map((u) => <td key={u} className="r num">{fmt(r.valores[u], 2)}</td>)}<td className="r num">{fmt(r.ismc, 1)}</td></tr>)}</tbody></table></div>
        <p className="meta" style={{ marginTop: "0.4rem" }}>ISMC = 100 × (máximo − mínimo) / máximo entre universos admissíveis. Não é intervalo de confiança. Correlação de Spearman entre rankings de QL das UFs: {Object.entries(nac.data.rank_spearman_ufs).map(([k, v]: any) => `${k} ${fmt(v, 2)}`).join("; ")}.</p>
      </Block>

      <Block titulo="Hipóteses" meta="Formuladas antes da análise (seção 7 da especificação) e não ajustadas aos resultados.">
        {hip.data?.map((h) => (
          <details key={h.id} style={{ borderTop: "1px solid #2f343a", padding: "0.7rem 0" }}>
            <summary style={{ cursor: "pointer" }}><b>{h.id}</b>: {h.resultado} <span className="meta">({h.status})</span></summary>
            <p className="meta" style={{ marginTop: "0.5rem" }}>{h.nota}</p>
            <pre style={{ whiteSpace: "pre-wrap", fontSize: "0.78rem", background: "#191C20", padding: "0.75rem", maxHeight: 280, overflow: "auto" }}>{JSON.stringify(h.evidencia, null, 1)}</pre>
          </details>
        )) ?? <Loading />}
      </Block>

      {val.data && (
        <Block titulo="Validação e robustez">
          <div className="grid">
            <div className="c6">
              <h3>IPEC: sensibilidade a limiares</h3>
              <div className="tablewrap"><table className="data"><thead><tr><th className="r">QL mínimo</th><th className="r">Massa crítica</th><th className="r">Municípios IPEC = 100</th><th className="r">Válidos</th></tr></thead>
                <tbody>{val.data.ipec_sensibilidade.map((r: any, i: number) => <tr key={i}><td className="r num">{fmt(r.ql_min, 2)}</td><td className="r num">{r.massa}</td><td className="r num">{fmt(r.ipec100)}</td><td className="r num">{fmt(r.validos)}</td></tr>)}</tbody></table></div>
            </div>
            <div className="c6">
              <h3>Cobertura</h3>
              <dl className="kv">{Object.entries(val.data.cobertura).map(([k, v]: any) => <Fragment key={k}><dt>{k.replace(/_/g, " ")}</dt><dd className="num">{fmt(v)}</dd></Fragment>)}</dl>
              <h3 style={{ marginTop: "1rem" }}>IPDC</h3>
              <p className="prose">{val.data.ipdc.motivo}</p>
            </div>
          </div>
          <h3 style={{ marginTop: "1.25rem" }}>Validade convergente e discriminante (Spearman, n = {fmt(val.data.correlacoes_spearman.n)})</h3>
          <CorrTable m={val.data.correlacoes_spearman.matriz} />
        </Block>
      )}

      {tip.data && (
        <Block titulo="Tipologia exploratória de municípios" meta={tip.data.nota}>
          <div className="tablewrap"><table className="data"><thead><tr><th className="r">k</th><th className="r">Silhueta</th><th className="r">Estabilidade (ARI)</th></tr></thead>
            <tbody>{tip.data.avaliacao.map((r: any) => <tr key={r.k} style={r.k === tip.data.k_escolhido ? { color: "#D5B56D" } : undefined}><td className="r">{r.k}</td><td className="r num">{fmt(r.silhueta, 3)}</td><td className="r num">{fmt(r.estabilidade_ari, 3)}</td></tr>)}</tbody></table></div>
          <div className="tablewrap" style={{ marginTop: "1rem" }}><table className="data"><thead><tr><th>Tipo</th><th className="r">Municípios</th><th className="r">QL de estabelecimentos R2 mediano</th><th className="r">IDSC de estabelecimentos mediano</th><th className="r">ICIC médio</th><th className="r">IEFC mediano</th><th className="r">População mediana</th></tr></thead>
            <tbody>{tip.data.perfil.map((r: any) => <tr key={r.tipo}><td>Tipo {r.tipo + 1}</td><td className="r num">{fmt(r.n)}</td><td className="r num">{fmt(r.ql_ul_R2, 2)}</td><td className="r num">{fmt(r.idsc_ul_R3, 1)}</td><td className="r num">{fmt(r.icic, 0)}</td><td className="r num">{pct(r.iefc, 2)}</td><td className="r num">{fmt(r.pop_mediana)}</td></tr>)}</tbody></table></div>
        </Block>
      )}
    </article>
  );
}

function CorrTable({ m }: { m: Record<string, Record<string, number>> }) {
  const k = Object.keys(m);
  return (
    <div className="tablewrap"><table className="data"><thead><tr><th></th>{k.map((x) => <th key={x} className="r">{x}</th>)}</tr></thead>
      <tbody>{k.map((r) => <tr key={r}><td>{r}</td>{k.map((c) => <td key={c} className="r num" style={{ color: Math.abs(m[r][c]) > 0.5 && r !== c ? "#D5B56D" : undefined }}>{fmt(m[r][c], 2)}</td>)}</tr>)}</tbody></table></div>
  );
}
