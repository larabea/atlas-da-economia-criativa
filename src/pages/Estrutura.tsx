import { useMemo } from "react";
import { useData, useParam } from "../hooks/useData";
import { rows } from "../services/data";
import { useMeta, useMunicipios } from "../stores/panel";
import { Figure } from "../components/Figure";
import { Block, CLASSIF, FONTE_CEMPRE, Seg, UniverseSelect } from "../components/common";
import { ErrorMsg, Loading, PageHead } from "../components/Provenance";
import { compact, fmt, isNum, pct, UNIV_COLOR, UNIVERSOS } from "../utils/format";

const CAM_COLOR: Record<string, string> = { "1": "#79B7A3", "2": "#6B91BF", "3": "#D5B56D", LIT: "#A8ADB4" };
const UNIV_CAMADAS: Record<string, string[]> = { R1: ["1"], R2: ["1", "2"], R3: ["1", "2", "3"], LIT: ["1", "2", "3", "LIT"] };

export default function Estrutura() {
  const meta = useMeta();
  const nac = useData<any>("data/nacional.json");
  const uf = useData<any>("data/uf.json");
  const tx = useData<any>("data/taxonomia.json");
  const mun = useMunicipios();
  const [u, setU] = useParam("universo", "R2");
  const [agr, setAgr] = useParam("agrupamento", "grupo");

  const classes = useMemo(() => rows<any>(nac.data?.classes), [nac.data]);
  const ufser = useMemo(() => rows<any>(uf.data?.serie), [uf.data]);
  const txc: any[] = tx.data?.classes ?? [];

  if (meta.error || nac.error || uf.error) return <ErrorMsg msg={meta.error ?? nac.error ?? uf.error ?? ""} />;
  if (!meta.data || !nac.data || !uf.data || !tx.data) return <Loading />;
  const ano = meta.data.cempre.serie_B[1];
  const cams = UNIV_CAMADAS[u];
  const inU = txc.filter((c) => cams.includes(c.camada));
  const last = classes.filter((r) => r.ano === ano);
  const byClass = new Map(last.map((r) => [r.cnae_classe, r.po]));
  const key = agr === "grupo" ? "grupo" : "segmento_firjan_correspondente";
  const agg = new Map<string, number>();
  inU.forEach((c) => agg.set(c[key], (agg.get(c[key]) ?? 0) + (byClass.get(c.cnae_classe) ?? 0)));
  const aggRows = [...agg.entries()].map(([k, v]) => ({ grupo: k, pessoal_ocupado: v })).sort((a, b) => b.pessoal_ocupado - a.pessoal_ocupado);
  const tree = inU.map((c) => ({ name: c.descricao, value: byClass.get(c.cnae_classe) ?? 0, itemStyle: { color: CAM_COLOR[c.camada] }, classe: c.cnae_classe }))
    .filter((d) => d.value > 0);

  const ufl = ufser.filter((r) => r.ano === ano && r.serie === "B").sort((a, b) => b[`ql_${u}`] - a[`ql_${u}`]);
  const icct = (nac.data.icct as any[]).filter((r) => r.universo === u);
  const icctM = icct.filter((r) => r.escala === "municípios");
  const icctU = icct.filter((r) => r.escala === "UF");
  const lz = nac.data.lorenz;
  const portes = ["até 20 mil", "20–50 mil", "50–100 mil", "100–500 mil", "500 mil ou mais"];
  const box = portes.map((p) => {
    const v = mun.list.filter((m) => m.porte === p && isNum(m.idsc_ul_R3)).map((m) => m.idsc_ul_R3 as number).sort((a, b) => a - b);
    const q = (x: number) => v[Math.floor(x * (v.length - 1))];
    return v.length ? [q(0.05), q(0.25), q(0.5), q(0.75), q(0.95)] : [];
  });

  return (
    <article>
      <PageHead titulo="Estrutura produtiva" lede="Composição setorial, especialização das unidades da federação, estabelecimentos, diversificação e concentração territorial das atividades criativas formais." />
      <div className="controls">
        <UniverseSelect value={u} onChange={setU} />
        <Seg label="Agrupamento" value={agr} onChange={setAgr} options={[{ v: "grupo", l: "Domínios (Atlas, base UNESCO)" }, { v: "firjan", l: "Segmentos da literatura" }]} />
      </div>
      {agr === "firjan" && <p className="meta">Classificação de referência: Firjan (2025), 13 segmentos em 4 áreas (p. 9). A correspondência código a código é proposta pelo Atlas; a lista oficial de códigos da Firjan não consta dos documentos consultados.</p>}

      <div className="grid">
        <div className="c7">
          <Figure titulo={`Composição do pessoal ocupado, ${UNIVERSOS[u].toLowerCase()}`} unidade="pessoas ocupadas" periodo={String(ano)} fonte={FONTE_CEMPRE}
            universo={UNIVERSOS[u]} classificacao={CLASSIF} categoria="A" file="treemap-classes" height={420}
            nota="Cada retângulo é uma classe CNAE; cor indica a camada da COAOC (verde núcleo, azul aplicada, ocre ecossistema)."
            data={tree.map((d) => ({ classe: d.classe, descricao: d.name, pessoal_ocupado: d.value }))}
            option={{ tooltip: { formatter: (p: any) => `${p.name}<br/>${fmt(p.value)} pessoas` },
              series: [{ type: "treemap", roam: false, nodeClick: false, breadcrumb: { show: false }, width: "100%", height: "100%",
                label: { show: true, formatter: "{b}", fontSize: 11, color: "#111315", overflow: "truncate" }, itemStyle: { borderColor: "#111315", borderWidth: 1, gapWidth: 1 }, data: tree }] }} />
        </div>
        <div className="c5">
          <Figure titulo={agr === "grupo" ? "Por domínio" : "Por segmento de referência"} unidade="pessoas ocupadas" periodo={String(ano)} fonte={FONTE_CEMPRE}
            universo={UNIVERSOS[u]} classificacao={agr === "grupo" ? CLASSIF : "Classificação de referência: Firjan (2025), correspondência proposta pelo Atlas"} categoria="A" file="por-grupo" height={420}
            data={aggRows} option={{ tooltip: { trigger: "axis", axisPointer: { type: "shadow" } }, grid: { left: 8, right: 40, top: 8, bottom: 8, containLabel: true },
              xAxis: { type: "value", axisLabel: { formatter: (v: number) => compact(v) } }, yAxis: { type: "category", inverse: true, data: aggRows.map((r) => r.grupo) },
              series: [{ type: "bar", data: aggRows.map((r) => r.pessoal_ocupado), itemStyle: { color: UNIV_COLOR[u] }, label: { show: true, position: "right", formatter: (p: any) => compact(p.value), color: "#A8ADB4" } }] }} />
        </div>
      </div>

      <Block titulo="Especialização das unidades da federação">
        <Figure titulo={`Quociente locacional por UF, ${UNIVERSOS[u].toLowerCase()}`} unidade="QL (Brasil = 1)" periodo={String(ano)} fonte={FONTE_CEMPRE}
          universo={UNIVERSOS[u]} classificacao={CLASSIF} categoria="A" file="ql-uf"
          nota="Dados de classe divulgados integralmente no nível UF. A linha marca QL = 1."
          data={ufl} dataCols={["uf", "po_total", `po_${u}`, `part_${u}`, `ql_${u}`]}
          option={{ tooltip: { trigger: "axis", valueFormatter: (v: any) => fmt(v, 2) }, xAxis: { type: "category", data: ufl.map((r) => r.uf) }, yAxis: { type: "value" },
            series: [{ type: "bar", data: ufl.map((r) => ({ value: r[`ql_${u}`], itemStyle: { color: r[`ql_${u}`] >= 1 ? "#79B7A3" : "#5b6067" } })),
              markLine: { silent: true, symbol: "none", lineStyle: { color: "#D5B56D", type: "dashed" }, data: [{ yAxis: 1 }], label: { formatter: "QL = 1", color: "#D5B56D" } } }] }} />
      </Block>

      <Block titulo="Concentração territorial" meta="ICCT compara a concentração (HHI) do emprego criativo com a do emprego total no mesmo conjunto de territórios.">
        <div className="grid">
          <div className="c6">
            <Figure titulo="ICCT ao longo do tempo" unidade="razão HHI criativo / HHI total" periodo={`${icct[0]?.ano ?? ""}–${ano}`} fonte={FONTE_CEMPRE}
              universo={UNIVERSOS[u]} classificacao={CLASSIF} categoria="B" indicador="icct" file="icct"
              nota="Séries A e B separadas; municípios com sigilo entram pela soma divulgada (limite inferior)." data={icct}
              option={{ tooltip: { trigger: "axis", valueFormatter: (v: any) => fmt(v, 2) }, legend: { top: 0 },
                xAxis: { type: "category", data: [...new Set(icct.map((r) => String(r.ano)))] }, yAxis: { type: "value" },
                series: [["municípios", icctM, "#6B91BF"], ["UF", icctU, "#D5B56D"]].flatMap(([n, d, c]: any) => ["A", "B"].map((s) => ({
                  name: `Entre ${n}`, type: "line", color: c, connectNulls: false,
                  data: [...new Set(icct.map((r) => r.ano))].map((a) => { const r = d.find((x: any) => x.ano === a && x.serie === s); return r ? r.icct : null; }) }))) }} />
          </div>
          <div className="c6">
            <Figure titulo="Curvas de Lorenz entre municípios" unidade="proporção acumulada" periodo={String(lz.ano)} fonte={FONTE_CEMPRE}
              universo={UNIVERSOS.R2} classificacao={CLASSIF} categoria="A" file="lorenz"
              nota="Concentração territorial (municípios ordenados), não desigualdade individual." data={lz.criativo_R2.map((p: number[], i: number) => ({ pop: p[0], criativo: p[1], total: lz.total[i]?.[1] }))}
              option={{ tooltip: { trigger: "axis", valueFormatter: (v: any) => pct(100 * v, 1) }, legend: { top: 0 },
                xAxis: { type: "value", min: 0, max: 1, axisLabel: { formatter: (v: number) => `${v * 100}%` }, name: "municípios" },
                yAxis: { type: "value", min: 0, max: 1, axisLabel: { formatter: (v: number) => `${v * 100}%` } },
                series: [{ name: "Igualdade", type: "line", showSymbol: false, data: [[0, 0], [1, 1]], lineStyle: { type: "dashed", color: "#5b6067" }, color: "#5b6067" },
                  { name: "Emprego total", type: "line", showSymbol: false, data: lz.total, color: "#A8ADB4" },
                  { name: "Emprego criativo R2", type: "line", showSymbol: false, data: lz.criativo_R2, color: "#79B7A3" }] }} />
          </div>
        </div>
      </Block>

      <Block titulo="Diversificação setorial criativa por porte municipal">
        <Figure titulo="IDSC de estabelecimentos por classe de tamanho da população" unidade="0–100" periodo={String(ano)} fonte={FONTE_CEMPRE} universo={UNIVERSOS.R3}
          classificacao={CLASSIF} categoria="B" indicador="idsc" file="idsc-porte"
          nota="Caixas: percentis 25–75; bigodes: percentis 5–95. Entropia de Shannon normalizada por ln 7 (K fixo)."
          option={{ tooltip: { trigger: "item" }, xAxis: { type: "category", data: portes }, yAxis: { type: "value", min: 0, max: 100 },
            series: [{ type: "boxplot", data: box, itemStyle: { color: "#1f3347", borderColor: "#6B91BF" } }] }} />
      </Block>
    </article>
  );
}
