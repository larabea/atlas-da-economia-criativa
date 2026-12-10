import { useData } from "../hooks/useData";
import { useMeta, useMunicipios } from "../stores/panel";
import { Figure } from "../components/Figure";
import { Block, CLASSIF, FONTE_CEMPRE } from "../components/common";
import { Blocked, ErrorMsg, Loading, PageHead } from "../components/Provenance";
import { fmt, isNum, pct } from "../utils/format";

export default function Resiliencia() {
  const meta = useMeta();
  const nac = useData<any>("data/nacional.json");
  const uf = useData<any>("data/uf.json");
  const mun = useMunicipios();
  if (meta.error || nac.error) return <ErrorMsg msg={meta.error ?? nac.error ?? ""} />;
  if (!meta.data || !nac.data || !uf.data) return <Loading />;
  const ir = (nac.data.ircc as any[]).filter((r) => r.retracao !== null).sort((a, b) => (b.ircc ?? -1e9) - (a.ircc ?? -1e9));
  const iru = (uf.data.ircc as any[]).sort((a, b) => (b.ircc ?? -1e9) - (a.ircc ?? -1e9));
  const idrc = mun.list.filter((m) => isNum(m.idrc_ul));
  const pos = idrc.filter((m) => (m.idrc_ul as number) > 0).length;
  const [a0, a1] = meta.data.cempre.serie_B;
  return (
    <article>
      <PageHead titulo="Dinamismo e resiliência" lede="Como as atividades criativas atravessaram a retração de 2020 e como o emprego criativo se move em relação ao emprego total." />
      <Block titulo="Recuperação após a retração de 2020 (IRCC)" meta="Evento documentado: pandemia de covid-19. E_pre = 2019, E_min = 2020, E_t = 2021, série A do CEMPRE (sem quebra). IRCC só é calculado onde a retração foi de pelo menos 1%; com quedas menores o índice é instável.">
        <div className="grid">
          <div className="c6">
            <Figure titulo="IRCC por domínio, Brasil" unidade="% da perda recuperada" periodo="2019–2021" fonte={FONTE_CEMPRE} classificacao={CLASSIF} categoria="C" indicador="ircc" file="ircc-dominios"
              nota="100 = recuperou o estoque de 2019; > 100 superou; negativo = piora adicional. Domínios sem retração de pelo menos 1% em 2020 não têm IRCC." data={ir} dataCols={["grupo", "e2019", "e2020", "e2021", "retracao", "ircc"]}
              option={{ tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (v: any) => fmt(v, 0) }, grid: { left: 8, right: 30, top: 8, bottom: 8, containLabel: true },
                xAxis: { type: "value" }, yAxis: { type: "category", inverse: true, data: ir.map((r) => r.grupo) },
                series: [{ type: "bar", data: ir.map((r) => ({ value: r.ircc, itemStyle: { color: (r.ircc ?? 0) >= 100 ? "#79B7A3" : "#CB846B" } })),
                  markLine: { silent: true, symbol: "none", data: [{ xAxis: 100 }], lineStyle: { color: "#D5B56D", type: "dashed" } } }] }} />
          </div>
          <div className="c6">
            <Figure titulo="IRCC do universo R2 por UF" unidade="% da perda recuperada" periodo="2019–2021" fonte={FONTE_CEMPRE} classificacao={CLASSIF} categoria="C" file="ircc-uf"
              nota="UFs sem retração de pelo menos 1% do emprego criativo em 2020 não aparecem. Valores muito altos indicam queda pequena seguida de expansão." data={iru} dataCols={["uf", "e2019", "e2020", "e2021", "ircc"]}
              option={{ tooltip: { trigger: "axis", valueFormatter: (v: any) => fmt(v, 0) }, xAxis: { type: "category", data: iru.filter((r) => isNum(r.ircc)).map((r) => r.uf) }, yAxis: { type: "value" },
                series: [{ type: "bar", data: iru.filter((r) => isNum(r.ircc)).map((r) => ({ value: r.ircc, itemStyle: { color: r.ircc >= 100 ? "#79B7A3" : "#CB846B" } })),
                  markLine: { silent: true, symbol: "none", data: [{ yAxis: 100 }], lineStyle: { color: "#D5B56D", type: "dashed" } } }] }} />
          </div>
        </div>
      </Block>
      <Block titulo="Dinamismo relativo recente">
        <p className="prose">Entre {a0} e {a1}, {fmt(pos)} de {fmt(idrc.length)} municípios com dados comparáveis ({pct((100 * pos) / Math.max(1, idrc.length), 0)}) tiveram o número de estabelecimentos criativos (R2) crescendo acima do total de estabelecimentos.
          A medida usa unidades locais, divulgadas sem sigilo, e exige ao menos 10 estabelecimentos criativos em {a0}. Em pessoal ocupado, o sigilo estatístico deixa poucos municípios comparáveis (ver cobertura no Laboratório).</p>
      </Block>
      <Blocked titulo="Projeções (ETS, SARIMA) não produzidas">
        As séries anuais disponíveis têm quebra metodológica em 2022 (três pontos na série atual) e são insuficientes para backtesting com validação temporal.
        Previsões mensais dependem do Novo CAGED, aguardando execução local. A especificação proíbe produzir previsões com séries insuficientes.
      </Blocked>
    </article>
  );
}
