import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useData, useParam } from "../hooks/useData";
import { useMeta, useMunicipios, type Mun } from "../stores/panel";
import { Figure } from "../components/Figure";
import { Block, CLASSIF, FONTE_CEMPRE } from "../components/common";
import { ErrorMsg, Loading, PageHead } from "../components/Provenance";
import { fmt, isNum, pct, pp, UNIVERSOS } from "../utils/format";

const REG_COLOR: Record<string, string> = { Norte: "#79B7A3", Nordeste: "#D5B56D", Sudeste: "#6B91BF", Sul: "#CB846B", "Centro-Oeste": "#A8ADB4" };
const QUAD = (ql: number, d: number) => (ql >= 1 ? (d >= 0 ? "Especialização com dinamismo relativo positivo" : "Especialização com dinamismo relativo negativo")
  : (d >= 0 ? "Baixa especialização com dinamismo relativo positivo" : "Baixa especialização com dinamismo relativo negativo"));

export default function Dinamicas() {
  const nav = useNavigate();
  const meta = useMeta();
  const mun = useMunicipios();
  const uf = useData<any>("data/uf.json");
  const esp = useData<any>("data/espacial.json");
  const [massa, setMassa] = useParam("massa", "10");
  const [regiao, setRegiao] = useParam("regiao", "todas");
  const [persist, setPersist] = useState(false);
  const [div, setDiv] = useState("0");

  const pts = useMemo(() => mun.list.filter((m) => isNum(m.ql_ul_R2) && isNum(m.idrc_ul) && (m.ul_R2 ?? 0) >= Number(massa)
    && (regiao === "todas" || m.regiao === regiao) && (!persist || m.ipec_B === 100) && (m.idsc_ul_R3 ?? 0) >= Number(div)), [mun.list, massa, regiao, persist, div]);

  if (meta.error || mun.error) return <ErrorMsg msg={meta.error ?? mun.error ?? ""} />;
  if (!meta.data || !mun.data) return <Loading />;
  const [a0, a1] = meta.data.cempre.serie_B;
  const counts = new Map<string, number>();
  pts.forEach((m) => counts.set(QUAD(m.ql_ul_R2 as number, m.idrc_ul as number), (counts.get(QUAD(m.ql_ul_R2 as number, m.idrc_ul as number)) ?? 0) + 1));
  const regs = Object.keys(REG_COLOR);
  const ss = (uf.data?.shift_share_B ?? []) as any[];
  const ssSorted = [...ss].sort((a, b) => b.diferencial - a.diferencial);

  return (
    <article>
      <PageHead titulo="Dinâmicas territoriais" lede="Especialização, dinamismo relativo, persistência e decomposição do crescimento. A matriz é uma ferramenta de leitura, não uma classificação de desempenho." />

      <Block titulo="Matriz de Dinâmicas Criativas Territoriais" meta={`Unidades locais (estabelecimentos), universo R2. Eixo horizontal: QL de estabelecimentos (${a1}). Eixo vertical: IDRC de estabelecimentos ${a0}–${a1}. Tamanho: estabelecimentos criativos. Cor: região.`}>
        <div className="controls">
          <label className="ctl">Base mínima (estabelecimentos R2 no ano final)
            <select value={massa} onChange={(e) => setMassa(e.target.value)}>{["10", "20", "50", "100", "500"].map((v) => <option key={v}>{v}</option>)}</select></label>
          <label className="ctl">Região
            <select value={regiao} onChange={(e) => setRegiao(e.target.value)}><option value="todas">Todas</option>{regs.map((r) => <option key={r}>{r}</option>)}</select></label>
          <label className="ctl">Diversificação mínima (IDSC de estabelecimentos)
            <select value={div} onChange={(e) => setDiv(e.target.value)}>{["0", "20", "40", "60"].map((v) => <option key={v}>{v}</option>)}</select></label>
          <label className="ctl" style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
            <input type="checkbox" checked={persist} onChange={(e) => setPersist(e.target.checked)} /> Apenas especialização persistente (IPEC = 100)</label>
        </div>
        <Figure titulo="Especialização × dinamismo relativo" unidade="QL (escala log); IDRC em p.p." periodo={`${a0}–${a1}`} fonte={FONTE_CEMPRE}
          universo={UNIVERSOS.R2} classificacao={CLASSIF} categoria="C" indicador="idrc" file="matriz-dinamicas" height={520}
          nota="Estabelecimentos são divulgados sem sigilo; o IDRC exige ao menos 10 estabelecimentos criativos no ano inicial. Com pessoal ocupado, o sigilo deixaria poucos municípios comparáveis. Baixo QL com IDRC positivo não identifica, por si, polo emergente."
          data={pts.map((m) => ({ cod_mun: m.cod_mun, municipio: m.nome, uf: m.uf, regiao: m.regiao, ql_estabelecimentos_R2: m.ql_ul_R2, idrc_estabelecimentos: m.idrc_ul, g_estab_criativos: m.g_ul_criativo, g_estab_total: m.g_ul_total, estabelecimentos_R2: m.ul_R2, quadrante: QUAD(m.ql_ul_R2 as number, m.idrc_ul as number) }))}
          onClick={(p: any) => p?.data?.[3] && nav(`/municipio/${p.data[3]}`)}
          option={{
            tooltip: { formatter: (p: any) => `<b>${p.data[4]}</b><br/>QL ${fmt(p.data[0], 2)}; IDRC ${pp(p.data[1])}<br/>Estabelecimentos R2: ${fmt(p.data[2])}` },
            legend: { top: 0 },
            xAxis: { type: "log", name: "QL", min: 0.05, nameLocation: "end", splitLine: { lineStyle: { color: "#24282d" } } },
            yAxis: { type: "value", name: "IDRC (p.p.)", min: (v: any) => Math.max(Math.floor(v.min / 25) * 25, -100), max: (v: any) => Math.min(Math.ceil(v.max / 25) * 25, 150), axisLabel: { formatter: (x: number) => fmt(x, 0) } },
            series: regs.map((r) => ({
              name: r, type: "scatter", color: REG_COLOR[r], itemStyle: { opacity: 0.75 },
              symbolSize: (d: number[]) => Math.max(4, Math.min(40, Math.sqrt(d[2]) / 1.5)),
              data: pts.filter((m) => m.regiao === r).map((m) => [m.ql_ul_R2, m.idrc_ul, m.ul_R2, m.cod_mun, `${m.nome} (${m.uf})`]),
              markLine: r === regs[0] ? { silent: true, symbol: "none", lineStyle: { color: "#5b6067", type: "dashed" }, label: { show: false }, data: [{ xAxis: 1 }, { yAxis: 0 }] } : undefined,
            })),
          }} />
        <div className="tablewrap" style={{ marginTop: "1rem" }}><table className="data"><thead><tr><th>Quadrante</th><th className="r">Municípios</th></tr></thead>
          <tbody>{[...counts.entries()].sort().map(([k, v]) => <tr key={k}><td>{k}</td><td className="r num">{fmt(v)}</td></tr>)}</tbody></table></div>
        <p className="meta" style={{ marginTop: "0.5rem" }}>Clique em um ponto para abrir a ficha municipal.</p>
      </Block>

      <Block titulo="Decomposição shift-share por UF" meta={`Variação do pessoal ocupado R2 entre ${a0} e ${a1}, somada classe a classe (referência: Brasil). Dunn (1960).`}>
        {ss.length ? (
          <Figure titulo="Componentes nacional, estrutural e diferencial" unidade="pessoas ocupadas" periodo={`${a0}–${a1}`} fonte={FONTE_CEMPRE}
            universo={UNIVERSOS.R2} classificacao={CLASSIF} categoria="A" indicador="shift_share" file="shift-share-uf" height={440}
            nota="O componente diferencial é contábil: não mede efeito de política pública. A identidade contábil fecha em todas as UFs (diferenças só de arredondamento)."
            data={ssSorted} dataCols={["uf", "variacao", "nacional", "estrutural", "diferencial", "classes_usadas", "residuo_identidade"]}
            option={{ tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (v: any) => fmt(v) }, legend: { top: 0 },
              xAxis: { type: "category", data: ssSorted.map((r) => r.uf) }, yAxis: { type: "value" },
              series: [["nacional", "Crescimento nacional", "#5b6067"], ["estrutural", "Estrutural", "#6B91BF"], ["diferencial", "Diferencial", "#79B7A3"]].map(([k, n, c]) => ({
                name: n, type: "bar", stack: "s", color: c, data: ssSorted.map((r) => r[k]) })) }} />
        ) : <Loading />}
      </Block>

      <Block titulo="Autocorrelação espacial" meta="Sensibilidade do I de Moran global à matriz de vizinhança (log(1+QL R2), municípios sem sigilo).">
        {esp.data ? (
          <div className="tablewrap"><table className="data"><thead><tr><th>Matriz</th><th className="r">I de Moran</th><th className="r">E[I]</th><th className="r">z (permutação)</th><th className="r">p (999 permutações)</th><th className="r">n</th></tr></thead>
            <tbody>{Object.entries(esp.data.matrizes).map(([k, r]: any) => <tr key={k}><td>{{ queen: "Queen (contiguidade)", rook: "Rook (contiguidade)", knn: "6 vizinhos mais próximos" }[k as string]}</td><td className="r num">{fmt(r.I, 3)}</td><td className="r num">{fmt(r.EI, 4)}</td><td className="r num">{fmt(r.z_sim, 1)}</td><td className="r num">{r.p_sim < 0.001 ? "< 0,001" : fmt(r.p_sim, 3)}</td><td className="r num">{fmt(r.n)}</td></tr>)}</tbody></table></div>
        ) : <Loading />}
        <p className="meta" style={{ marginTop: "0.6rem" }}>Mapa LISA disponível no <Link to="/territorial?indicador=ql_R2">Atlas territorial</Link>. Referências: Moran (1950); Anselin (1995).</p>
      </Block>

      <Block titulo="Persistência da especialização">
        <PersistTable list={mun.list} />
      </Block>
    </article>
  );
}

function PersistTable({ list }: { list: Mun[] }) {
  const pers = list.filter((m) => m.ipec_A === 100 && m.ipec_B === 100).sort((a, b) => (a.populacao ?? 0) - (b.populacao ?? 0));
  const small = pers.filter((m) => (m.populacao ?? 0) < 100000);
  return (
    <div>
      <p className="prose">{fmt(pers.length)} municípios mantiveram especialização com massa crítica em todos os anos válidos das duas séries (2017–2021 e 2022–2024); {fmt(small.length)} têm menos de 100 mil habitantes.</p>
      <div className="tablewrap"><table className="data"><thead><tr><th>Município</th><th>UF</th><th className="r">População</th><th className="r">QL R2</th><th className="r">Pessoal ocupado R2</th></tr></thead>
        <tbody>{small.slice(0, 30).map((m) => <tr key={m.cod_mun}><td><Link to={`/municipio/${m.cod_mun}`}>{m.nome}</Link></td><td>{m.uf}</td><td className="r num">{fmt(m.populacao)}</td><td className="r num">{fmt(m.ql_R2, 2)}</td><td className="r num">{fmt(m.po_R2)}</td></tr>)}</tbody></table></div>
      <p className="meta" style={{ marginTop: "0.5rem" }}>Primeiros 30 municípios com menos de 100 mil habitantes, em ordem crescente de população. {pct(100 * small.length / Math.max(1, pers.length), 0)} dos persistentes são de pequeno ou médio porte.</p>
    </div>
  );
}
