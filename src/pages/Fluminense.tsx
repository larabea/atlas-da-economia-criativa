import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useData, useParam } from "../hooks/useData";
import { rows } from "../services/data";
import { useMeta, useMunicipios, type Mun } from "../stores/panel";
import { ChoroplethMap } from "../maps/ChoroplethMap";
import { Figure } from "../components/Figure";
import { DataTable } from "../components/DataTable";
import { Block, CLASSIF, FONTE_CEMPRE } from "../components/common";
import { ErrorMsg, Loading, PageHead } from "../components/Provenance";
import { finite, METRICS, values } from "../utils/metrics";
import { fmt, isNum, pct, pp, UNIVERSOS } from "../utils/format";

const COMP_UFS = ["RJ", "SP", "MG", "ES"];

export default function Fluminense() {
  const nav = useNavigate();
  const meta = useMeta();
  const mun = useMunicipios();
  const uf = useData<any>("data/uf.json");
  const [mid, setMid] = useParam("indicador", "ql_R2");
  const [rgint, setRgint] = useState("todas");
  const m = METRICS.find((x) => x.id === mid) ?? METRICS[1];
  const rj = useMemo(() => mun.list.filter((x) => x.cod_uf === 33), [mun.list]);
  const sel = useMemo(() => (rgint === "todas" ? rj : rj.filter((x) => x.rgint === rgint)), [rj, rgint]);
  const vals = useMemo(() => values(rj, m), [rj, m]);
  const bins = useMemo(() => m.bins(finite(rj, m)), [rj, m]);
  const ufser = useMemo(() => rows<any>(uf.data?.serie), [uf.data]);

  if (meta.error || mun.error) return <ErrorMsg msg={meta.error ?? mun.error ?? ""} />;
  if (!meta.data || !mun.data) return <Loading />;
  const ano = meta.data.cempre.serie_B[1];
  const rgints = [...new Set(rj.map((x) => x.rgint))].sort();
  const totR2 = rj.reduce((a, x) => a + (x.po_R2 ?? 0), 0);
  const capital = rj.find((x) => x.cod_mun === 3304557);
  const espec = rj.filter((x) => (x.ql_R2 ?? 0) >= 1 && (x.po_R2 ?? 0) >= meta.data.massa_critica);
  const comp = ufser.filter((r) => COMP_UFS.includes(r.uf) && r.serie === "B");
  const anosB = [...new Set(comp.map((r) => r.ano))].sort();
  const inst = (k: keyof Mun) => rj.filter((x) => x[k] === 1).length;

  return (
    <article>
      <PageHead titulo="Economia criativa fluminense" lede="Diagnóstico dos 92 municípios do estado do Rio de Janeiro, separando ativos observáveis, resultados econômicos, condições institucionais e o que não é mensurado." />
      <p className="meta prose">
        Referência bibliográfica: Firjan, <i>Mapa Rio Soft Power</i> (2025), que analisou 20 municípios com abordagem qualitativa e quantitativa e escala de pontuação própria (p. 13–19).
        Este módulo não reproduz aquela escala, não é atualização oficial do estudo e não usa contagem de ativos como medida de soft power.
      </p>

      <div className="ledger">
        <div><div className="v num">{fmt(totR2)}</div><div className="l">pessoas ocupadas no universo R2 no estado (soma divulgada, {ano})</div></div>
        <div><div className="v num">{pct(capital ? (100 * (capital.po_R2 ?? 0)) / totR2 : null, 0)}</div><div className="l">desse total está na capital</div></div>
        <div><div className="v num">{fmt(espec.length)}</div><div className="l">municípios fluminenses especializados com massa crítica</div></div>
        <div><div className="v num">{fmt(inst("conselho"))} / 92</div><div className="l">municípios com conselho municipal de cultura (MUNIC 2021)</div></div>
      </div>

      <Block titulo="Mapa fluminense">
        <div className="controls">
          <label className="ctl">Indicador<select value={m.id} onChange={(e) => setMid(e.target.value)}>{METRICS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
        </div>
        <Figure titulo={m.label} unidade={m.unidade} periodo={m.periodo(ano, meta.data)} fonte={m.fonte} universo={m.universo ? UNIVERSOS[m.universo] : undefined}
          classificacao="COAOC v1.0" categoria={m.categoria} nota={m.nota} file={`rj-${m.id}`} data={rj.map((x) => ({ cod_mun: x.cod_mun, municipio: x.nome, [m.id]: m.get(x) }))}>
          <ChoroplethMap values={vals} bins={bins} labels={new Map(rj.map((x) => [x.cod_mun, x.nome]))} focusUF={33} className="short" ariaLabel={`Mapa do Rio de Janeiro: ${m.label}`}
            tip={(c) => { const x = mun.byCod.get(c); return x ? `<b>${x.nome}</b><br/>${m.label}: ${m.f(m.get(x))}<br/>Região intermediária: ${x.rgint}` : ""; }}
            onSelect={(c) => nav(`/municipio/${c}`)} />
        </Figure>
      </Block>

      <Block titulo="Rio de Janeiro em comparação com o Sudeste" meta="Participação do universo R2 no pessoal ocupado e quociente locacional, série 2022 em diante.">
        <Figure titulo="Participação criativa (R2) nas UFs do Sudeste" unidade="% do pessoal ocupado" periodo={`${anosB[0]}–${anosB[anosB.length - 1]}`} fonte={FONTE_CEMPRE}
          universo={UNIVERSOS.R2} classificacao={CLASSIF} categoria="A" file="sudeste-part" data={comp} dataCols={["uf", "ano", "po_R2", "part_R2", "ql_R2"]}
          option={{ tooltip: { trigger: "axis", valueFormatter: (v: any) => pct(v, 2) }, legend: { top: 0 }, xAxis: { type: "category", data: anosB.map(String) }, yAxis: { type: "value" },
            series: COMP_UFS.map((u, i) => ({ name: u, type: "line", color: ["#D5B56D", "#6B91BF", "#79B7A3", "#CB846B"][i], data: anosB.map((a) => comp.find((r) => r.uf === u && r.ano === a)?.part_R2 ?? null) })) }} />
      </Block>

      <Block titulo="Diagnóstico dos 92 municípios">
        <div className="controls"><label className="ctl">Região geográfica intermediária
          <select value={rgint} onChange={(e) => setRgint(e.target.value)}><option value="todas">Todas</option>{rgints.map((r) => <option key={r}>{r}</option>)}</select></label></div>
        <DataTable caption={`Fontes: CEMPRE/IBGE ${ano}; MUNIC 2021; SICONFI ${meta.data.siconfi_ano}; SALIC. Clique no nome para abrir a ficha.`} pageSize={100} data={sel as any[]} cols={[
          { key: "nome", label: "Município", fmt: (v) => v },
          { key: "rgint", label: "Região intermediária" },
          { key: "populacao", label: "População", num: true, fmt: (v) => fmt(v) },
          { key: "po_R2", label: "Pessoal ocupado R2", num: true, fmt: (v, r: any) => `${fmt(v)}${r.sigilo_R2 ? "*" : ""}` },
          { key: "ql_R2", label: "QL R2", num: true, fmt: (v, r: any) => (r.sigilo_R2 === 0 ? fmt(v, 2) : "—") },
          { key: "idrc_ul", label: "IDRC estab.", num: true, fmt: (v) => pp(v) },
          { key: "icic", label: "ICIC", num: true, fmt: (v) => fmt(v, 0) },
          { key: "iefc", label: "IEFC", num: true, fmt: (v) => pct(v, 2) },
          { key: "lei_patrimonio", label: "Lei de patrimônio", fmt: (v) => (v === 1 ? "Sim" : v === 0 ? "Não" : "—") },
        ]} />
        <p className="meta">* Soma com classes em sigilo (limite inferior). <Link to="/municipio/3304557">Abrir ficha da capital</Link>.</p>
      </Block>

      <Block titulo="Separação analítica">
        <div className="grid">
          <div className="c6"><h3>Ativos observáveis integrados</h3><p className="prose">Legislação de proteção ao patrimônio ({inst("lei_patrimonio")} municípios), instrumentos de gestão cultural e infraestrutura de circulação captada pelo CEMPRE (exibição cinematográfica, varejo de livros e discos).</p></div>
          <div className="c6"><h3>Resultados econômicos</h3><p className="prose">Pessoal ocupado, especialização, dinamismo e persistência (CEMPRE). {fmt(rj.filter((x) => isNum(x.idrc_ul) && (x.idrc_ul as number) > 0).length)} de {fmt(rj.filter((x) => isNum(x.idrc_ul)).length)} municípios com base suficiente tiveram estabelecimentos criativos crescendo acima do total (IDRC de estabelecimentos positivo).</p></div>
          <div className="c6"><h3>Condições institucionais</h3><p className="prose">ICIC médio estadual de {fmt(rj.reduce((a, x) => a + (x.icic ?? 0), 0) / Math.max(1, rj.filter((x) => isNum(x.icic)).length), 0)}; {inst("fundo")} municípios com fundo e {inst("plano")} com plano de cultura.</p></div>
          <div className="c6"><h3>Não mensurado nesta versão</h3><p className="prose">Reputação, imagem e percepção externa (dimensões centrais do conceito de soft power), patrimônio imaterial, equipamentos culturais georreferenciados, indicações geográficas (INPI) e ensino superior (INEP). A ausência de medida não indica ausência do ativo.</p></div>
        </div>
      </Block>
    </article>
  );
}
