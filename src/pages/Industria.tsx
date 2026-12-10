import { Block } from "../components/common";
import { Blocked, PageHead, Provenance } from "../components/Provenance";
import { Figure } from "../components/Figure";
import { useData } from "../hooks/useData";
import { rows } from "../services/data";
import { fmt, pct } from "../utils/format";

const GRUPOS: Record<string, string> = { especializados: "Especializados", integrados: "Integrados", suporte: "Suporte" };

function RaisResultados({ d }: { d: any }) {
  const t = (d.trident as any[]).filter((r) => r.ano === d.ano);
  const v = (g: string) => t.find((r) => r.grupo === g)?.vinculos ?? null;
  const total = ["especializados", "integrados", "suporte"].reduce((a, g) => a + (v(g) ?? 0), 0);
  const itci = rows<any>(d.itci).filter((r) => r.vinculos_industria >= 500).sort((a, b) => b.itci - a.itci).slice(0, 25);
  const div = [...(d.iicc_divisao as any[])].sort((a, b) => b.iicc - a.iicc).slice(0, 20);
  return (
    <>
      <Block titulo={`Creative Trident, Brasil, ${d.ano}`} meta={d.nota}>
        <div className="ledger">
          {Object.entries(GRUPOS).map(([g, l]) => <div key={g}><div className="v num">{fmt(v(g))}</div><div className="l">{l} ({pct(total ? (100 * (v(g) ?? 0)) / total : null, 1)} do emprego criativo)</div></div>)}
        </div>
      </Block>
      <Block titulo="ITCI por município (indústria de transformação)" meta="Municípios com pelo menos 500 vínculos na indústria de transformação.">
        <Figure titulo="Maiores ITCI" unidade="% dos vínculos industriais" periodo={String(d.ano)} fonte="MTE/RAIS" classificacao="COAOC v1.0" categoria="C" indicador="itci" file="itci-municipios"
          data={itci} option={{ tooltip: { trigger: "axis" }, grid: { left: 8, right: 16, top: 8, bottom: 8, containLabel: true }, xAxis: { type: "value" },
            yAxis: { type: "category", inverse: true, data: itci.map((r) => String(r.cod_mun6)) }, series: [{ type: "bar", data: itci.map((r) => r.itci), itemStyle: { color: "#6B91BF" } }] }} />
      </Block>
      <Block titulo="IICC por divisão CNAE">
        <Figure titulo="Intensidade de ocupações criativas por divisão" unidade="% dos vínculos" periodo={String(d.ano)} fonte="MTE/RAIS" classificacao="COAOC v1.0" categoria="C" indicador="iicc" file="iicc-divisoes"
          data={div} option={{ tooltip: { trigger: "axis" }, grid: { left: 8, right: 16, top: 8, bottom: 8, containLabel: true }, xAxis: { type: "value" },
            yAxis: { type: "category", inverse: true, data: div.map((r) => `Divisão ${r.divisao}`) }, series: [{ type: "bar", data: div.map((r) => r.iicc), itemStyle: { color: "#79B7A3" } }] }} />
      </Block>
    </>
  );
}

export default function Industria() {
  const rais = useData<any>("data/rais.json");
  const nodes = [
    { name: "Ocupações criativas" }, { name: "Ocupações não criativas" },
    { name: "Setores criativos" }, { name: "Setores não criativos" },
  ];
  return (
    <article>
      <PageHead titulo="Criatividade na indústria" lede="Quanto da criatividade brasileira trabalha fora dos setores criativos? A abordagem Creative Trident separa três grupos mutuamente exclusivos de trabalhadores; o Atlas a operacionaliza por território com a RAIS." />
      <div className="prose">
        <p>A abordagem Creative Trident foi proposta por Higgs, Cunningham e Bakhshi (2008) e desenvolvida por Cunningham e Potts (2015, citados em Firjan, 2025, p. 55).
          Ela distingue: (1) ocupações criativas em setores criativos (especializados); (2) ocupações criativas em setores não criativos (integrados);
          (3) ocupações não criativas em setores criativos (suporte). A abordagem não é do Atlas; a contribuição própria está na operacionalização territorial com a COAOC,
          nos indicadores ITCI e IICC e nos cruzamentos com governança e financiamento.</p>
        <p>O Mapeamento da Firjan (2025, p. 56) aplica essa leitura à escala nacional para 2023. O Atlas pretende estendê-la a municípios, regiões imediatas e à série temporal.</p>
      </div>
      {rais.data?.disponivel ? <RaisResultados d={rais.data} /> : (
      <Blocked titulo="Resultados aguardando a RAIS (cruzamento CNAE × CBO)">
        A matriz CNAE × CBO só existe nos microdados de vínculos da RAIS, distribuídos por FTP. Nada nesta página é estimado ou preenchido até o processamento local.
        Após executar <code>python -m pipeline rais --anos 2023</code> e <code>python -m pipeline publicar</code>, esta página exibirá a composição dos três grupos,
        o ITCI municipal e a intensidade de ocupações criativas (IICC) por divisão CNAE.
      </Blocked>)}
      <Block titulo="Desenho analítico">
        <Figure titulo="Estrutura do Creative Trident (esquema, sem dados)" unidade="não se aplica" periodo="não se aplica" fonte="Higgs, Cunningham e Bakhshi (2008)" file="trident-esquema"
          nota="Diagrama conceitual: as larguras são iguais por construção e não representam quantidades." height={280}
          option={{ series: [{ type: "sankey", left: 8, right: 160, data: nodes, nodeGap: 18, lineStyle: { color: "source", opacity: 0.35 }, label: { color: "#cfcdc6" },
            links: [{ source: "Ocupações criativas", target: "Setores criativos", value: 1 }, { source: "Ocupações criativas", target: "Setores não criativos", value: 1 }, { source: "Ocupações não criativas", target: "Setores criativos", value: 1 }],
            itemStyle: { color: "#6B91BF" } }] }} />
        <div className="tablewrap" style={{ marginTop: "1rem" }}><table className="data"><thead><tr><th>Indicador</th><th>Proveniência</th><th>Definição</th></tr></thead>
          <tbody>
            <tr><td>ITCI</td><td><Provenance cat="C" /></td><td>100 × vínculos em ocupações criativas na indústria de transformação / vínculos totais da indústria (versão adicional restrita a classes não criativas)</td></tr>
            <tr><td>IICC</td><td><Provenance cat="C" /></td><td>100 × vínculos em ocupações criativas / vínculos totais, por CNAE, segmento, território e ano</td></tr>
          </tbody></table></div>
      </Block>
    </article>
  );
}
