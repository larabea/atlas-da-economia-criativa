import { useMemo } from "react";
import { useData } from "../hooks/useData";
import { useMeta, useMunicipios } from "../stores/panel";
import { Figure } from "../components/Figure";
import { Block } from "../components/common";
import { ErrorMsg, Loading, PageHead } from "../components/Provenance";
import { fmt, isNum, pct } from "../utils/format";

const COMP: Record<string, string> = {
  orgao_gestor: "Órgão gestor de cultura", conselho: "Conselho municipal de cultura", conselho_ativo: "Conselho ativo",
  fundo: "Fundo municipal de cultura", plano: "Plano municipal de cultura", secretaria_exclusiva: "Secretaria exclusiva de cultura",
  lei_patrimonio: "Lei de proteção ao patrimônio", conferencia_4anos: "Conferência de cultura (últimos 4 anos)",
};

export default function Governanca() {
  const meta = useMeta();
  const gov = useData<any>("data/governanca.json");
  const hip = useData<any[]>("data/hipoteses.json");
  const mun = useMunicipios();

  const iefcPorIcic = useMemo(() => [0, 25, 50, 75, 100].map((v) => {
    const x = mun.list.filter((m) => m.icic === v && isNum(m.iefc)).map((m) => m.iefc as number).sort((a, b) => a - b);
    return { icic: v, n: x.length, mediana: x.length ? x[Math.floor(x.length / 2)] : null };
  }), [mun.list]);

  if (meta.error || gov.error) return <ErrorMsg msg={meta.error ?? gov.error ?? ""} />;
  if (!meta.data || !gov.data) return <Loading />;
  const G = gov.data;
  const comps = Object.keys(COMP).filter((k) => G.componentes[k]);
  const h5 = hip.data?.find((h) => h.id === "H5");

  return (
    <article>
      <PageHead titulo="Governança e instituições" lede="Instrumentos de gestão cultural presentes nos municípios e o esforço fiscal em cultura. O módulo descreve capacidades formais; não avalia gestões nem partidos." />

      <div className="grid">
        <div className="c7">
          <Figure titulo="Presença de instrumentos de gestão cultural" unidade="municípios" periodo="2021" fonte="IBGE, MUNIC 2021, bloco Cultura" categoria="A" file="munic-componentes"
            nota="Recusa e 'não informou' são mostrados à parte: não equivalem a 'não possui'." height={360}
            data={comps.map((k) => ({ instrumento: COMP[k], ...G.componentes[k] }))}
            option={{ tooltip: { trigger: "axis", axisPointer: { type: "shadow" } }, legend: { top: 0 }, grid: { left: 8, right: 16, top: 30, bottom: 8, containLabel: true },
              xAxis: { type: "value" }, yAxis: { type: "category", inverse: true, data: comps.map((k) => COMP[k]) },
              series: [["sim", "Possui", "#79B7A3"], ["nao", "Não possui", "#3a3f45"], ["ausente", "Não informado", "#CB846B"]].map(([k, n, c]) => ({
                name: n, type: "bar", stack: "s", color: c, data: comps.map((x) => G.componentes[x][k]) })) }} />
        </div>
        <div className="c5">
          <Figure titulo="Distribuição do ICIC" unidade="municípios" periodo="2021" fonte="IBGE, MUNIC 2021" categoria="C" indicador="icic" file="icic-dist"
            nota="ICIC = 100 × instrumentos presentes / 4 (pesos iguais, especificação exploratória). Ausências não viram zero." height={360}
            data={G.icic_distribuicao}
            option={{ tooltip: { trigger: "axis" }, xAxis: { type: "category", data: G.icic_distribuicao.map((r: any) => (r.valor === null ? "Parcial" : fmt(r.valor))) }, yAxis: { type: "value" },
              series: [{ type: "bar", data: G.icic_distribuicao.map((r: any) => ({ value: r.n, itemStyle: { color: r.valor === null ? "#CB846B" : "#6B91BF" } })) }] }} />
        </div>
      </div>

      <Block titulo="Capacidades por porte municipal">
        <div className="tablewrap"><table className="data"><thead><tr><th>Porte</th><th className="r">Municípios</th><th className="r">ICIC médio</th><th className="r">IEFC mediano ({meta.data.siconfi_ano})</th></tr></thead>
          <tbody>{G.icic_por_porte.filter((r: any) => r.porte !== "nan").map((r: any) => <tr key={r.porte}><td>{r.porte}</td><td className="r num">{fmt(r.n)}</td><td className="r num">{fmt(r.icic, 1)}</td><td className="r num">{pct(r.iefc, 2)}</td></tr>)}</tbody></table></div>
      </Block>

      <Block titulo="Instrumentos formais e esforço fiscal" meta="Mediana do IEFC entre municípios com cada valor de ICIC (validade convergente exploratória).">
        <Figure titulo="IEFC mediano segundo o ICIC" unidade="% da despesa liquidada" periodo={`MUNIC 2021; SICONFI ${meta.data.siconfi_ano}`} fonte="IBGE/MUNIC; Tesouro/SICONFI" categoria="C" file="iefc-icic"
          data={iefcPorIcic} option={{ tooltip: { trigger: "axis", valueFormatter: (v: any) => pct(v, 2) }, xAxis: { type: "category", data: iefcPorIcic.map((r) => `ICIC ${r.icic} (n=${r.n})`) }, yAxis: { type: "value" },
            series: [{ type: "bar", data: iefcPorIcic.map((r) => r.mediana), itemStyle: { color: "#79B7A3" } }] }} />
      </Block>

      {h5 && (
        <Block titulo="H5: capacidades institucionais e especialização criativa" meta={h5.nota}>
          {Object.values(h5.evidencia).map((mod: any, i) => (
            <div key={i} style={{ marginBottom: "1.5rem" }}>
              <p className="meta">{mod.especificacao}. n = {fmt(mod.n)}; R² = {fmt(mod.r2, 3)}.</p>
              <div className="tablewrap"><table className="data"><thead><tr><th>Termo</th><th className="r">Coeficiente</th><th className="r">Erro-padrão</th><th className="r">IC 95%</th><th className="r">p</th></tr></thead>
                <tbody>{mod.coeficientes.map((c: any) => <tr key={c.termo}><td>{c.termo}</td><td className="r num">{fmt(c.coef, 4)}</td><td className="r num">{fmt(c.ep, 4)}</td><td className="r num">[{fmt(c.ic_inf, 4)}; {fmt(c.ic_sup, 4)}]</td><td className="r num">{c.p < 0.001 ? "< 0,001" : fmt(c.p, 3)}</td></tr>)}</tbody></table></div>
            </div>
          ))}
          <p className="prose">Resultado: {h5.resultado}. Trata-se de associação condicional em corte transversal; não identifica efeito causal dos instrumentos sobre a especialização.</p>
        </Block>
      )}
    </article>
  );
}
