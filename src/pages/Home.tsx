import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useData } from "../hooks/useData";
import { rows } from "../services/data";
import { useMeta, useMunicipios } from "../stores/panel";
import { ChoroplethMap, thresholdBins } from "../maps/ChoroplethMap";
import { Figure } from "../components/Figure";
import { Block, CLASSIF, FONTE_CEMPRE, InsightList } from "../components/common";
import { ErrorMsg, Loading, Provenance } from "../components/Provenance";
import { compact, fmt, pct, UNIV_COLOR, UNIVERSOS } from "../utils/format";
import { concentracao, crescimentoRelativo, especializacao } from "../utils/insights";

export const QL_BINS = thresholdBins([0.5, 1, 1.5, 2.5], ["#4a3a35", "#7d5a4d", "#3d6458", "#5c9483", "#9fd8c4"], (v) => fmt(v, 1));

export default function Home() {
  const nav = useNavigate();
  const meta = useMeta();
  const mun = useMunicipios();
  const nac = useData<any>("data/nacional.json");
  const hip = useData<any[]>("data/hipoteses.json");

  const serie = useMemo(() => rows<any>(nac.data?.serie), [nac.data]);
  const vals = useMemo(() => new Map(mun.list.map((m) => [m.cod_mun, m.ql_ul_R2 ?? null])), [mun.list]);
  const labels = useMemo(() => new Map(mun.list.map((m) => [m.cod_mun, `${m.nome} (${m.uf})`])), [mun.list]);

  if (meta.error || mun.error || nac.error) return <ErrorMsg msg={meta.error ?? mun.error ?? nac.error ?? ""} />;
  if (!meta.data || !mun.data || !nac.data) return <Loading />;

  const M = meta.data;
  const ultimo = M.cempre.serie_B[1];
  const primeiro = M.cempre.serie_B[0];
  const b = serie.filter((r) => r.serie === "B");
  const last = b.find((r) => r.ano === ultimo);
  const first = b.find((r) => r.ano === primeiro);
  const icct = (nac.data.icct as any[]).find((r) => r.serie === "B" && r.ano === ultimo && r.universo === "R2" && r.escala === "municípios");
  const espec = mun.list.filter((m) => (m.ql_R2 ?? 0) >= 1 && (m.po_R2 ?? 0) >= M.massa_critica);
  const especPeq = espec.filter((m) => (m.populacao ?? 0) < 100000);
  const comDados = mun.list.filter((m) => m.po_total !== null).length;
  const icicVals = mun.list.map((m) => m.icic).filter((v): v is number => v !== null);
  const icicMedia = icicVals.reduce((a, v) => a + v, 0) / (icicVals.length || 1);

  // Uma série por (universo, série CEMPRE), com o mesmo nome: a linha não atravessa a quebra de 2021→2022.
  const linhas = ["R1", "R2", "R3"].flatMap((u) => ["A", "B"].map((s) => ({
    name: UNIVERSOS[u], type: "line", symbolSize: 5, color: UNIV_COLOR[u], connectNulls: false,
    data: serie.map((r) => (r.serie === s ? r[`part_${u}`] : null)),
  })));
  const anos = serie.map((r) => String(r.ano));

  return (
    <article>
      <div className="hero">
        <div>
          <p className="dateline">Dados de referência: CEMPRE/IBGE {ultimo} (municípios), MUNIC 2021, SICONFI {M.siconfi_ano ?? "—"}, SALIC coortes {M.salic_coortes?.join(", ") || "—"}.</p>
          <h1>Atlas da Economia Criativa Brasileira</h1>
          <p className="lede">
            Uma infraestrutura aberta de pesquisa sobre onde a economia criativa se localiza no Brasil, como se especializa,
            cresce e se sustenta, e quais condições institucionais e de financiamento acompanham esse desenvolvimento.
          </p>
          <p className="prose meta" style={{ fontSize: "0.92rem" }}>
            Todos os números vêm de registros públicos processados por um pipeline reprodutível. Quando um dado não existe para o recorte,
            o Atlas diz isso em vez de estimá-lo.
          </p>
          <div className="ledger" style={{ marginTop: "1.5rem" }}>
            <div><div className="v num">{compact(last?.po_R2)}</div><div className="l">pessoas ocupadas no núcleo e na criatividade aplicada, {ultimo}</div></div>
            <div><div className="v num">{pct(last?.part_R2, 2)}</div><div className="l">do pessoal ocupado total em unidades locais formais</div></div>
            <div><div className="v num">{fmt(icct?.icct, 2)}</div><div className="l">ICCT entre municípios: concentração criativa relativa ao emprego total</div></div>
            <div><div className="v num">{fmt(espec.length)}</div><div className="l">municípios especializados com massa crítica ({fmt(especPeq.length)} com menos de 100 mil habitantes)</div></div>
          </div>
        </div>
        <Figure nivel={2} titulo="Especialização criativa por município" subtitulo={`Quociente locacional de estabelecimentos, núcleo + criatividade aplicada (R2), ${ultimo}`}
          unidade="QL (Brasil = 1)" periodo={String(ultimo)} fonte={FONTE_CEMPRE} universo={UNIVERSOS.R2} classificacao={CLASSIF} categoria="A"
          nota="Calculado sobre unidades locais (estabelecimentos), que o IBGE divulga sem sigilo, o que permite cobrir todos os municípios. O QL de pessoal ocupado, sujeito a sigilo, está no Atlas territorial. QL não mede competitividade." file="mapa-ql-estabelecimentos-r2"
          data={mun.list.map((m) => ({ cod_mun: m.cod_mun, municipio: m.nome, uf: m.uf, ql_estabelecimentos_R2: m.ql_ul_R2, unidades_locais_R2: m.ul_R2, ql_pessoal_R2: m.sigilo_R2 === 0 ? m.ql_R2 : null, po_R2: m.po_R2, sigilo: m.sigilo_R2 }))}>
          <ChoroplethMap values={vals} bins={QL_BINS} labels={labels} ariaLabel="Mapa coroplético do quociente locacional criativo por município"
            tip={(c) => { const m = mun.byCod.get(c); return m ? `<b>${m.nome} (${m.uf})</b><br/>QL de estabelecimentos R2: ${fmt(m.ql_ul_R2, 2)}<br/>Unidades locais criativas: ${fmt(m.ul_R2)}<br/>Pessoal ocupado criativo: ${fmt(m.po_R2)}${m.sigilo_R2 ? " (limite inferior)" : ""}` : ""; }}
            onSelect={(c) => nav(`/municipio/${c}`)} legendNoData="Dado indisponível" />
        </Figure>
      </div>

      <Block titulo="Evolução da participação criativa" meta="As duas séries do CEMPRE não são comparáveis entre si: a de 2022 em diante incorpora a migração das declarações para o eSocial.">
        <Figure titulo="Participação no pessoal ocupado total, por universo" unidade="% do pessoal ocupado" periodo={`${anos[0]}–${ultimo}`}
          fonte={FONTE_CEMPRE} classificacao={CLASSIF} universo="R1, R2 e R3 (cumulativos)" file="evolucao-participacao" categoria="A"
          nota="A área sombreada marca a quebra de série (2021→2022). Valores de anos diferentes de séries diferentes não devem ser comparados."
          data={serie} dataCols={["ano", "serie", "po_total", "po_R1", "po_R2", "po_R3", "part_R1", "part_R2", "part_R3"]}
          option={{
            tooltip: { trigger: "axis", valueFormatter: (v: any) => pct(v, 2) },
            legend: { top: 0 },
            xAxis: { type: "category", data: anos },
            yAxis: { type: "value", axisLabel: { formatter: (v: number) => `${v}%` } },
            series: linhas.map((l, i) => ({ ...l, markArea: i === 0 ? { silent: true, itemStyle: { color: "rgba(203,132,107,0.12)" }, data: [[{ xAxis: "2021" }, { xAxis: "2022" }]] } : undefined })),
          }} />
        <div style={{ marginTop: "1.5rem" }}>
          <InsightList items={[
            first && last ? crescimentoRelativo("núcleo + criatividade aplicada", first.po_R2, last.po_R2, first.po_total, last.po_total, primeiro, ultimo) : null,
            icct ? concentracao(icct.icct, ultimo, "municípios") : null,
            especializacao(espec.length, especPeq.length, comDados, ultimo),
          ]} />
        </div>
      </Block>

      <div className="grid" style={{ marginTop: "3rem" }}>
        <section className="c6">
          <h2>Dinâmicas criativas territoriais</h2>
          <p className="prose">A matriz cruza especialização (QL) e dinamismo relativo (IDRC) para separar especialização com crescimento,
            especialização em retração e territórios emergentes sem massa crítica.</p>
          <Link to="/dinamicas">Abrir a matriz de dinâmicas</Link>
        </section>
        <section className="c6">
          <h2>Transversalidade industrial</h2>
          <p className="prose">A leitura de ocupações criativas dentro da indústria (abordagem Creative Trident) depende do cruzamento CNAE × CBO da RAIS.
            O conector está pronto; os resultados aparecem após a execução local do pipeline RAIS.</p>
          <Link to="/industria">Ver o desenho da análise</Link>
        </section>
        <section className="c6">
          <h2>Economia criativa fluminense</h2>
          <p className="prose">Diagnóstico dos 92 municípios do Rio de Janeiro: especialização, governança cultural, esforço fiscal e ativos observáveis.</p>
          <Link to="/rio-de-janeiro">Abrir o diagnóstico fluminense</Link>
        </section>
        <section className="c6">
          <h2>Capacidades institucionais</h2>
          <p className="prose">Em média, os municípios têm {fmt(icicMedia, 0)} de 100 no ICIC (órgão gestor, conselho, fundo e plano de cultura, MUNIC 2021).
            Presença formal não equivale a capacidade efetiva.</p>
          <Link to="/governanca">Ver governança e instituições</Link>
        </section>
      </div>

      <Block titulo="Indicadores do Atlas" meta="Cada indicador declara sua proveniência: consolidado na literatura, adaptado ou proposto pelo Atlas.">
        <div className="tablewrap">
          <table className="data">
            <thead><tr><th>Indicador</th><th>Proveniência</th><th>Situação nesta versão</th></tr></thead>
            <tbody>
              {[
                ["QL, Shift-share, HHI, Gini, Theil, Moran", "A", "Calculados (CEMPRE, SICONFI, SALIC)"],
                ["IDSC, ICCT, IDFT", "B", "IDSC e ICCT calculados; IDFT aguarda INEP e Novo CAGED"],
                ["IDRC, IPEC, IRCC, ICIC, IEFC, IACF, ISMC", "C", "Calculados"],
                ["ITCI, IICC, IVOC, IREC", "C", "Implementados e testados; aguardam RAIS/CAGED"],
                ["IPDC (experimental)", "C", "Não publicado: cobertura insuficiente em 3 de 7 dimensões"],
              ].map(([n, c, s]) => <tr key={n}><td>{n}</td><td><Provenance cat={c as "A" | "B" | "C"} /></td><td>{s}</td></tr>)}
            </tbody>
          </table>
        </div>
        <p style={{ marginTop: "0.75rem" }}><Link to="/indicadores">Abrir as fichas metodológicas</Link></p>
      </Block>

      <Block titulo="Hipóteses em teste">
        {hip.data ? (
          <div className="tablewrap"><table className="data"><thead><tr><th>Hipótese</th><th>Situação</th><th>Resultado</th></tr></thead>
            <tbody>{hip.data.map((h) => <tr key={h.id}><td>{h.id}</td><td>{h.status}</td><td>{h.resultado}</td></tr>)}</tbody></table></div>
        ) : <Loading />}
        <p style={{ marginTop: "0.75rem" }}><Link to="/laboratorio">Ver evidências no Laboratório de pesquisa</Link></p>
      </Block>

      <Block titulo="Estudos, fontes e metodologia">
        <div className="grid">
          <div className="c4"><h3>Relatório técnico inaugural</h3><p className="meta">Dinâmicas da Economia Criativa Brasileira, com ênfase no Rio de Janeiro (PDF).</p><Link to="/relatorios">Central de relatórios</Link></div>
          <div className="c4"><h3>Biblioteca de dados</h3><p className="meta">Catálogo de fontes com status testado, hashes e downloads.</p><Link to="/dados">Abrir a biblioteca</Link></div>
          <div className="c4"><h3>Metodologia</h3><p className="meta">Modelo MDCT, classificação COAOC, fórmulas, validação e limitações.</p><Link to="/metodologia">Ler a metodologia</Link></div>
        </div>
      </Block>
    </article>
  );
}
