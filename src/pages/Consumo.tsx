import { useMemo } from "react";
import { useData } from "../hooks/useData";
import { rows } from "../services/data";
import { useMeta } from "../stores/panel";
import { Figure } from "../components/Figure";
import { Block, FONTE_CEMPRE } from "../components/common";
import { Blocked, ErrorMsg, Loading, PageHead } from "../components/Provenance";
import { fmt } from "../utils/format";

const CIRC = { "59138": "Distribuição cinematográfica", "59146": "Exibição cinematográfica", "47610": "Varejo de livros, jornais e revistas", "47628": "Varejo de discos e mídias", "77225": "Aluguel de mídias" } as Record<string, string>;

export default function Consumo() {
  const meta = useMeta();
  const nac = useData<any>("data/nacional.json");
  const uf = useData<any>("data/uf.json");
  const cls = useMemo(() => [...rows<any>(nac.data?.classes_A), ...rows<any>(nac.data?.classes)].filter((r) => r.cnae_classe in CIRC), [nac.data]);
  const ufc = useMemo(() => rows<any>(uf.data?.classes_ultimo).filter((r) => r.cnae_classe === "59146"), [uf.data]);
  const ufser = useMemo(() => rows<any>(uf.data?.serie), [uf.data]);
  if (meta.error || nac.error) return <ErrorMsg msg={meta.error ?? nac.error ?? ""} />;
  if (!meta.data || !nac.data || !uf.data) return <Loading />;
  const ano = meta.data.cempre.serie_B[1];
  const anos = [...new Set(cls.map((r) => r.ano))].sort();
  const ufName = new Map(ufser.map((r) => [r.cod, r.uf]));
  const ufpop = new Map(ufser.filter((r) => r.ano === ano).map((r) => [r.cod, r.po_total]));
  const exib = ufc.map((r) => ({ uf: ufName.get(r.cod_territorio), po: r.po, por_100mil_ocupados: (100000 * (r.po ?? 0)) / (ufpop.get(r.cod_territorio) ?? 1) }))
    .sort((a, b) => b.por_100mil_ocupados - a.por_100mil_ocupados);
  return (
    <article>
      <PageHead titulo="Consumo e circulação" lede="Infraestrutura formal de distribuição e circulação de bens culturais captada pelo CEMPRE. Dados de consumo das famílias e de público ainda não foram integrados." />
      <Block titulo="Pessoal ocupado em atividades de circulação" meta="Classes da camada de ecossistema (R3) ligadas à distribuição, exibição e varejo de bens culturais.">
        <Figure titulo="Circulação de bens culturais, Brasil" unidade="pessoas ocupadas" periodo={`${anos[0]}–${anos[anos.length - 1]}`} fonte={FONTE_CEMPRE} classificacao="COAOC v1.0, camada R3"
          categoria="A" file="circulacao-br" nota="Séries A (até 2021) e B (desde 2022) não comparáveis." data={cls}
          option={{ tooltip: { trigger: "axis" }, legend: { top: 0 }, xAxis: { type: "category", data: anos.map(String) }, yAxis: { type: "value" },
            series: Object.entries(CIRC).map(([k, n], i) => ({ name: n, type: "line", color: ["#5b6067", "#79B7A3", "#6B91BF", "#D5B56D", "#CB846B"][i],
              data: anos.map((a) => cls.find((r) => r.ano === a && r.cnae_classe === k)?.po ?? null) })) }} />
      </Block>
      <Block titulo="Exibição cinematográfica nas UFs">
        <Figure titulo="Pessoal ocupado em exibição cinematográfica por 100 mil ocupados" unidade="pessoas por 100 mil ocupados" periodo={String(ano)} fonte={FONTE_CEMPRE} categoria="A" file="exibicao-uf"
          nota="Indicador de presença de infraestrutura formal de exibição; não mede público nem bilheteria (ANCINE não integrada)." data={exib}
          option={{ tooltip: { trigger: "axis", valueFormatter: (v: any) => fmt(v, 1) }, xAxis: { type: "category", data: exib.map((r) => r.uf) }, yAxis: { type: "value" },
            series: [{ type: "bar", data: exib.map((r) => r.por_100mil_ocupados), itemStyle: { color: "#79B7A3" } }] }} />
      </Block>
      <Blocked titulo="Consumo cultural das famílias, público e bilheteria">
        POF (gastos domiciliares) e ANCINE (salas, público, bilheteria) não foram integradas nesta versão. A POF tem período de referência 2017–2018 e não será apresentada como dado atual.
        O Atlas não infere demanda a partir de seguidores em redes sociais.
      </Blocked>
    </article>
  );
}
