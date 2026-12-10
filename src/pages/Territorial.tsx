import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMeta, useMunicipios, type Mun } from "../stores/panel";
import { useParam } from "../hooks/useData";
import { ChoroplethMap } from "../maps/ChoroplethMap";
import { Figure } from "../components/Figure";
import { DataTable } from "../components/DataTable";
import { Seg } from "../components/common";
import { ErrorMsg, Loading, PageHead } from "../components/Provenance";
import { finite, LISA_COLORS, METRICS, values } from "../utils/metrics";
import { fmt, isNum, pct, pp, UNIVERSOS } from "../utils/format";

type View = "mapa" | "grafico" | "tabela" | "ficha";

export default function Territorial() {
  const nav = useNavigate();
  const meta = useMeta();
  const mun = useMunicipios();
  const [mid, setMid] = useParam("indicador", "ql_ul_R2");
  const [uf, setUf] = useParam("uf", "todas");
  const [view, setView] = useParam("visao", "mapa");
  const [lisa, setLisa] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const m = METRICS.find((x) => x.id === mid) ?? METRICS[1];
  const ufs = useMemo(() => [...new Map(mun.list.map((x) => [x.cod_uf, x.uf])).entries()].sort((a, b) => a[1].localeCompare(b[1])), [mun.list]);
  const list = useMemo(() => (uf === "todas" ? mun.list : mun.list.filter((x) => String(x.cod_uf) === uf)), [mun.list, uf]);
  const vals = useMemo(() => values(list, m), [list, m]);
  const bins = useMemo(() => m.bins(finite(list, m)), [list, m]);
  const cat = useMemo(() => (lisa ? new Map(list.map((x) => [x.cod_mun, LISA_COLORS[x.lisa ?? ""] ?? "#24282d"])) : undefined), [lisa, list]);
  const labels = useMemo(() => new Map(list.map((x) => [x.cod_mun, x.nome])), [list]);

  if (meta.error || mun.error) return <ErrorMsg msg={meta.error ?? mun.error ?? ""} />;
  if (!meta.data || !mun.data) return <Loading />;
  const ano = meta.data.cempre.serie_B[1];
  const periodo = m.periodo(ano, meta.data);
  const s = sel ? mun.byCod.get(sel) : undefined;
  const sorted = [...list].filter((x) => isNum(m.get(x))).sort((a, b) => (m.get(b) as number) - (m.get(a) as number));
  const disp = list.filter((x) => isNum(m.get(x))).length;

  return (
    <article>
      <PageHead titulo="Atlas territorial" lede="Especialização, concentração, dinamismo, governança e financiamento em cada um dos 5.570 municípios, com filtros por unidade da federação e alternância entre mapa, gráfico, tabela e ficha." />
      <div className="controls">
        <label className="ctl">Indicador
          <select value={m.id} onChange={(e) => { setMid(e.target.value); setLisa(false); }}>
            {METRICS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
        </label>
        <label className="ctl">Unidade da federação
          <select value={uf} onChange={(e) => setUf(e.target.value)}>
            <option value="todas">Brasil (todas)</option>
            {ufs.map(([c, s]) => <option key={c} value={String(c)}>{s}</option>)}
          </select>
        </label>
        <Seg<View> label="Visualização" value={view as View} onChange={setView}
          options={[{ v: "mapa", l: "Mapa" }, { v: "grafico", l: "Gráfico" }, { v: "tabela", l: "Tabela" }, { v: "ficha", l: "Ficha" }]} />
        {view === "mapa" && m.id === "ql_ul_R2" && (
          <label className="ctl" style={{ flexDirection: "row", display: "flex", gap: "0.4rem", alignItems: "center" }}>
            <input type="checkbox" checked={lisa} onChange={(e) => setLisa(e.target.checked)} /> Agrupamentos espaciais (LISA)
          </label>
        )}
      </div>
      <p className="meta">{fmt(disp)} de {fmt(list.length)} municípios com valor publicado neste indicador.</p>

      {view === "mapa" && (
        <Figure nivel={2} titulo={lisa ? "Agrupamentos espaciais locais (LISA) do QL de estabelecimentos criativos" : m.label} unidade={lisa ? "classe LISA" : m.unidade} periodo={periodo}
          fonte={m.fonte} universo={m.universo ? UNIVERSOS[m.universo] : undefined} classificacao="COAOC v1.0" categoria={lisa ? "A" : m.categoria}
          nota={lisa ? "log(1+QL de estabelecimentos R2), vizinhança Queen, 9.999 permutações, correção FDR a 5%. Cobertura completa." : m.nota} file={`mapa-${m.id}`}
          data={list.map((x) => ({ cod_mun: x.cod_mun, municipio: x.nome, uf: x.uf, [m.id]: m.get(x), lisa: x.lisa }))}>
          <ChoroplethMap values={vals} bins={lisa ? undefined : bins} categorical={cat} labels={labels} selected={sel}
            focusUF={uf === "todas" ? null : Number(uf)} ariaLabel={`Mapa de ${m.label}`}
            tip={(c) => { const x = mun.byCod.get(c); return x ? `<b>${x.nome} (${x.uf})</b><br/>${m.label}: ${lisa ? x.lisa ?? "sem dado" : m.f(m.get(x))}` : ""; }}
            onSelect={(c) => { setSel(c); }} />
          {lisa && <div className="legend">{Object.entries(LISA_COLORS).map(([k, c]) => <span key={k}><i style={{ background: c }} />{k}</span>)}<span><i style={{ background: "#24282d" }} />Sem dado</span></div>}
        </Figure>
      )}
      {view === "mapa" && s && <QuickFicha m={s} onOpen={() => nav(`/municipio/${s.cod_mun}`)} />}

      {view === "grafico" && (
        <Figure nivel={2} titulo={`${m.label}: distribuição`} unidade={m.unidade} periodo={periodo} fonte={m.fonte} categoria={m.categoria} file={`hist-${m.id}`}
          nota="Histograma dos municípios com valor publicado; 40 intervalos de igual amplitude entre os percentis 1 e 99."
          option={histOption(finite(list, m), m.f)} height={380} />
      )}
      {view === "tabela" && (
        <DataTable caption={`${m.label} (${periodo}). Fonte: ${m.fonte}.`} data={list as any[]} cols={[
          { key: "nome", label: "Município" }, { key: "uf", label: "UF" }, { key: "porte", label: "Porte" },
          { key: "populacao", label: "População", num: true, fmt: (v) => fmt(v) },
          { key: m.id, label: m.label, num: true, fmt: (_v, r) => m.f(m.get(r as Mun)) },
          { key: "po_R2", label: "Pessoal ocupado R2", num: true, fmt: (v) => fmt(v) },
          { key: "sigilo_R2", label: "Células em sigilo", num: true, fmt: (v) => fmt(v) },
        ]} />
      )}
      {view === "ficha" && (
        <div>
          <p className="prose">Escolha um município no mapa ou na lista ordenada abaixo (maiores valores de {m.label.toLowerCase()}).</p>
          <ol style={{ columns: "18rem", paddingLeft: "1.2rem" }}>
            {sorted.slice(0, 60).map((x) => <li key={x.cod_mun}><Link to={`/municipio/${x.cod_mun}`}>{x.nome} ({x.uf})</Link> <span className="meta num">{m.f(m.get(x))}</span></li>)}
          </ol>
          <p className="meta">Lista ordenada não é ranking de desempenho: mostra apenas o valor do indicador escolhido.</p>
        </div>
      )}
    </article>
  );
}

function QuickFicha({ m, onOpen }: { m: Mun; onOpen: () => void }) {
  return (
    <aside style={{ marginTop: "1.25rem", borderTop: "1px solid #2f343a", paddingTop: "1rem" }} aria-live="polite">
      <h2 style={{ fontSize: "1.4rem" }}>{m.nome} ({m.uf})</h2>
      <dl className="kv" style={{ marginTop: "0.75rem" }}>
        <dt>População</dt><dd className="num">{fmt(m.populacao)}</dd>
        <dt>QL R2</dt><dd className="num">{m.sigilo_R2 === 0 ? fmt(m.ql_R2, 2) : "dado indisponível (sigilo)"}</dd>
        <dt>Participação R2</dt><dd className="num">{m.sigilo_R2 === 0 ? pct(m.part_R2, 2) : "—"}</dd>
        <dt>IDRC de estabelecimentos</dt><dd className="num">{pp(m.idrc_ul)} (criativos {pct(m.g_ul_criativo)}; total {pct(m.g_ul_total)})</dd>
        <dt>ICIC / IEFC</dt><dd className="num">{fmt(m.icic, 0)} / {pct(m.iefc, 2)}</dd>
      </dl>
      <button className="btn" style={{ marginTop: "0.9rem" }} onClick={onOpen}>Abrir ficha completa</button>
    </aside>
  );
}

function histOption(v: number[], f: (x: unknown) => string) {
  const s = [...v].sort((a, b) => a - b);
  if (!s.length) return {};
  const lo = s[Math.floor(s.length * 0.01)], hi = s[Math.floor(s.length * 0.99)];
  const k = 40, w = (hi - lo) / k || 1;
  const counts = Array(k).fill(0);
  s.forEach((x) => { if (x >= lo && x <= hi) counts[Math.min(k - 1, Math.floor((x - lo) / w))]++; });
  return {
    tooltip: { trigger: "axis" },
    xAxis: { type: "category", data: counts.map((_, i) => f(lo + i * w)), axisLabel: { interval: 7 } },
    yAxis: { type: "value", name: "municípios" },
    series: [{ type: "bar", data: counts, barCategoryGap: "8%", itemStyle: { color: "#6B91BF" } }],
  };
}
