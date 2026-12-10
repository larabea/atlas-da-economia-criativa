import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useData } from "../hooks/useData";
import { rows } from "../services/data";
import { useMeta, useMunicipios, type Mun } from "../stores/panel";
import { EChart } from "../charts/EChart";
import { ErrorMsg, Loading, Unavailable } from "../components/Provenance";
import { TIPOS } from "./Relatorios";
import { brl, fmt, isNum, pct, pp, UNIVERSOS } from "../utils/format";
import { crescimentoRelativo, type Insight } from "../utils/insights";

/** Relatório imprimível (PDF via navegador). Toda afirmação quantitativa deriva dos dados carregados. */
export default function Relatorio() {
  const [q] = useSearchParams();
  const tipo = q.get("tipo") ?? "panorama";
  const u = ["R1", "R2", "R3", "LIT"].includes(q.get("universo") ?? "") ? (q.get("universo") as string) : "R2";
  const uf = Number(q.get("uf") ?? 33);
  const cod = Number(q.get("cod") ?? 0);
  const cod2 = Number(q.get("cod2") ?? 0);
  const meta = useMeta();
  const mun = useMunicipios();
  const nac = useData<any>("data/nacional.json");
  const ufd = useData<any>("data/uf.json");
  const hip = useData<any[]>("data/hipoteses.json");
  const val = useData<any>("data/validacao.json");
  const t = TIPOS.find((x) => x.id === tipo);
  const ufRows = useMemo(() => rows<any>(ufd.data?.serie), [ufd.data]);
  const brRows = useMemo(() => rows<any>(nac.data?.serie), [nac.data]);

  if (meta.error || mun.error) return <ErrorMsg msg={meta.error ?? mun.error ?? ""} />;
  if (!meta.data || !mun.data || !nac.data || !ufd.data || !hip.data || !val.data) return <Loading />;
  if (!t || t.bloqueado) return <Unavailable>Tipo de relatório indisponível. <Link to="/relatorios">Voltar à Central</Link>.</Unavailable>;
  const M = meta.data;
  const [a0, a1] = M.cempre.serie_B;
  const m1 = mun.byCod.get(cod);
  const m2 = mun.byCod.get(cod2);
  const escopo: Mun[] = (() => {
    if (t.escopo === "br") return mun.list;
    if (t.escopo === "rj") return mun.list.filter((x) => x.cod_uf === 33);
    if (t.escopo === "mun" && m1) return [m1, ...(tipo === "comparativo" && m2 ? [m2] : [])];
    if (t.escopo === "qualquer" && m1) return [m1];
    return mun.list.filter((x) => x.cod_uf === uf);
  })();
  const territorio = t.escopo === "br" ? "Brasil" : t.escopo === "rj" ? "Estado do Rio de Janeiro" : m1 && (t.escopo === "mun" || t.escopo === "qualquer") ? `${m1.nome} (${m1.uf})${tipo === "comparativo" && m2 ? ` e ${m2.nome} (${m2.uf})` : ""}` : escopo[0]?.uf ? `Unidade da federação: ${escopo[0].uf}` : "—";
  const brA0 = brRows.find((r) => r.serie === "B" && r.ano === a0);
  const brA1 = brRows.find((r) => r.serie === "B" && r.ano === a1);
  const ufA0 = ufRows.find((r) => r.cod === (escopo[0]?.cod_uf ?? uf) && r.ano === a0 && r.serie === "B");
  const ufA1 = ufRows.find((r) => r.cod === (escopo[0]?.cod_uf ?? uf) && r.ano === a1 && r.serie === "B");
  const sum = (k: string) => escopo.reduce((a, x) => a + (isNum(x[k]) ? x[k] : 0), 0);

  const exec: (Insight | null)[] = [];
  if (t.escopo === "br" && brA0 && brA1) exec.push(crescimentoRelativo(UNIVERSOS[u].toLowerCase(), brA0[`po_${u}`], brA1[`po_${u}`], brA0.po_total, brA1.po_total, a0, a1));
  if ((t.escopo === "uf" || t.escopo === "rj") && ufA0 && ufA1) exec.push(crescimentoRelativo(`${UNIVERSOS[u].toLowerCase()} na UF`, ufA0[`po_${u}`], ufA1[`po_${u}`], ufA0.po_total, ufA1.po_total, a0, a1));
  escopo.slice(0, 2).forEach((m) => {
    if (escopo.length <= 2) exec.push({ observado: `${m.nome}: QL ${u} de ${m[`sigilo_${u}`] === 0 ? fmt(m[`ql_${u}`], 2) : "indisponível (sigilo)"} em ${a1}; IDRC de estabelecimentos de ${pp(m.idrc_ul)} entre ${a0} e ${a1}; ICIC ${fmt(m.icic, 0)}; IEFC ${pct(m.iefc, 2)}.`, limitacao: "QL não mede competitividade; ICIC mede presença formal de instrumentos." });
  });
  const espec = escopo.filter((m) => m[`sigilo_${u}`] === 0 && (m[`ql_${u}`] ?? 0) >= 1 && (m[`po_${u}`] ?? 0) >= M.massa_critica);
  if (escopo.length > 2) exec.push({ observado: `${fmt(espec.length)} de ${fmt(escopo.length)} municípios do recorte têm QL ≥ 1 e massa crítica ≥ ${M.massa_critica} no universo ${u} (${a1}).`, interpretacao: "Especialização relativa não implica dinamismo ou persistência.", limitacao: "Municípios com sigilo estatístico não entram na contagem." });

  const top = [...escopo].filter((m) => m[`sigilo_${u}`] === 0 && isNum(m[`ql_${u}`])).sort((a, b) => b[`po_${u}`] - a[`po_${u}`]).slice(0, 25);
  const ufSerie = ufRows.filter((r) => r.cod === (escopo[0]?.cod_uf ?? uf)).sort((a, b) => a.ano - b.ano);
  const serie = t.escopo === "br" ? brRows : ufSerie;
  const anos = serie.map((r) => String(r.ano));
  const showSerie = !["municipal", "comparativo"].includes(tipo) && serie.length > 0;

  return (
    <article className="report">
      <div className="noprint controls"><button className="btn" onClick={() => window.print()}>Imprimir ou salvar em PDF</button><Link to="/relatorios">Voltar à Central de relatórios</Link></div>
      <section className="cover">
        <div>
          <p className="meta">Atlas da Economia Criativa Brasileira</p>
          <h1 style={{ marginTop: "2rem" }}>{t.nome}</h1>
          <p className="lede" style={{ marginTop: "1rem" }}>{territorio}</p>
        </div>
        <dl className="kv">
          <dt>Classificação</dt><dd>COAOC v1.0, universo {u} ({UNIVERSOS[u]})</dd>
          <dt>Dados de referência</dt><dd>CEMPRE/IBGE {a0}–{a1}; MUNIC 2021; SICONFI {M.siconfi_ano}; SALIC coortes {M.salic_coortes.join(", ")}</dd>
          <dt>Gerado em</dt><dd>{new Date().toLocaleDateString("pt-BR")} (dados processados em {new Date(M.gerado_em).toLocaleDateString("pt-BR")})</dd>
          <dt>Versão metodológica</dt><dd>{M.versao_metodologica}</dd>
          <dt>Autoria</dt><dd>Lara Beatriz de Carvalho Silva. Elaboração do Atlas da Economia Criativa Brasileira.</dd>
        </dl>
      </section>

      <section><h2>Sumário</h2>
        <ol className="prose"><li>Sumário executivo</li><li>Contextualização</li><li>Metodologia</li><li>Indicadores</li>{showSerie && <li>Evolução</li>}<li>Análise territorial</li><li>Limitações</li><li>Referências</li><li>Anexo: classificação</li></ol>
      </section>

      <section className="pagebreak"><h2>1. Sumário executivo</h2>
        {exec.filter(Boolean).map((i, k) => <div key={k} className="prose"><p>{i!.observado}</p>{i!.interpretacao && <p className="meta">Interpretação: {i!.interpretacao}</p>}{i!.limitacao && <p className="meta">Limitação: {i!.limitacao}</p>}</div>)}
      </section>

      <section><h2>2. Contextualização</h2>
        <p className="prose">Este relatório aplica o Modelo Multidimensional de Dinâmicas Criativas Territoriais (MDCT), proposta analítica do Atlas, às dimensões com dados integrados nesta versão: estrutura produtiva, governança, financiamento e dinamismo. Trabalho e talentos, transversalidade industrial, inovação e ativos territoriais dependem de bases ainda não processadas (RAIS, Novo CAGED, INPI, INEP) e não são estimados.</p>
      </section>

      <section><h2>3. Metodologia</h2>
        <p className="prose">Atividades criativas delimitadas pela COAOC v1.0 (classes CNAE 2.0, três camadas aninhadas). Pessoal ocupado em unidades locais do CEMPRE/IBGE; células desidentificadas por sigilo são tratadas como ausentes (somas municipais são limites inferiores). Quociente locacional conforme Isard (1960); IDRC, IPEC, ICIC e IEFC são propostas operacionais do Atlas, versão 1.0, sujeitas a validação. Séries do CEMPRE até 2021 e desde 2022 não são encadeadas.</p>
      </section>

      <section><h2>4. Indicadores</h2>
        <table className="data"><thead><tr><th>Município</th><th className="r">População</th><th className="r">Pessoal ocupado {u}</th><th className="r">QL {u}</th><th className="r">IDRC</th><th className="r">ICIC</th><th className="r">IEFC</th><th className="r">Captação SALIC</th></tr></thead>
          <tbody>{(escopo.length <= 2 ? escopo : top).map((m) => <tr key={m.cod_mun}><td>{m.nome} ({m.uf})</td><td className="r num">{fmt(m.populacao)}</td><td className="r num">{fmt(m[`po_${u}`])}</td><td className="r num">{m[`sigilo_${u}`] === 0 ? fmt(m[`ql_${u}`], 2) : "—"}</td><td className="r num">{pp(m.idrc_ul)}</td><td className="r num">{fmt(m.icic, 0)}</td><td className="r num">{pct(m.iefc, 2)}</td><td className="r num">{brl(m.salic_captado_real)}</td></tr>)}</tbody></table>
        {escopo.length > 2 && <p className="meta">Os 25 municípios com maior pessoal ocupado criativo sem sigilo no recorte ({fmt(escopo.length)} municípios no total). Total divulgado no recorte: {fmt(sum(`po_${u}`))} pessoas.</p>}
      </section>

      {showSerie && (
        <section><h2>5. Evolução</h2>
          <EChart ariaLabel="Participação criativa" height={300} option={{ animation: false, tooltip: { trigger: "axis" }, xAxis: { type: "category", data: anos }, yAxis: { type: "value", axisLabel: { formatter: (v: number) => `${v}%` } },
            series: ["A", "B"].map((s) => ({ type: "line", name: `Participação ${u}`, color: "#3f6c95", data: serie.map((r) => (r.serie === s ? r[`part_${u}`] : null)) })) }} />
          <p className="meta">Participação do universo {u} no pessoal ocupado total. Fonte: CEMPRE/IBGE. Quebra de série entre 2021 e 2022.</p>
        </section>
      )}

      <section><h2>6. Análise territorial</h2>
        {tipo === "validacao" ? (
          <div className="prose"><p>Sensibilidade do IPEC: {val.data.ipec_sensibilidade.map((r: any) => `QL ≥ ${r.ql_min} e massa ≥ ${r.massa}: ${r.ipec100} municípios`).join("; ")}.</p><p>{val.data.ipdc.motivo}</p></div>
        ) : (
          <div className="prose">{hip.data.filter((h) => h.status.startsWith("testada")).map((h) => <p key={h.id}><b>{h.id}</b> ({h.resultado}). {h.nota}</p>)}</div>
        )}
      </section>

      <section><h2>7. Limitações</h2>
        <ul className="prose"><li>Cobertura limitada ao emprego formal em unidades locais; informalidade e MEI sem empregados não são captados.</li><li>Sigilo estatístico reduz a amostra municipal e enviesa-a para municípios maiores.</li><li>Associações estatísticas não identificam efeitos causais.</li><li>Presença formal de instrumentos não equivale a capacidade efetiva.</li></ul>
      </section>

      <section><h2>8. Referências</h2>
        <ul className="prose" style={{ fontSize: "0.9rem" }}>
          <li>FIRJAN. Mapeamento da Indústria Criativa no Brasil. Rio de Janeiro: Firjan, 2025.</li>
          <li>FIRJAN. Economia criativa: conceitos, debates e perspectivas. Rio de Janeiro: Firjan SENAI SESI, 2026.</li>
          <li>IBGE. Cadastro Central de Empresas. Rio de Janeiro: IBGE. Tabelas SIDRA 1685, 6450, 9509, 9528.</li>
          <li>IBGE. Pesquisa de Informações Básicas Municipais: MUNIC 2021. Rio de Janeiro: IBGE, 2022.</li>
          <li>ISARD, W. Methods of regional analysis. Cambridge: MIT Press, 1960.</li>
          <li>RAMALHO, P. V. L.; FIGUEIREDO, J. L. de. Análise da distribuição espacial da economia criativa no Brasil. Geosul, v. 41, n. 97, p. 31-56, 2026.</li>
        </ul>
      </section>
      <section><h2>Anexo: classificação</h2><p className="prose">Lista completa de códigos CNAE e CBO, justificativas e graus de certeza em config/taxonomies (COAOC v1.0) e na página Metodologia do Atlas.</p></section>
    </article>
  );
}
