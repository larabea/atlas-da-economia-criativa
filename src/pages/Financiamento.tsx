import { useData } from "../hooks/useData";
import { useMeta } from "../stores/panel";
import { Figure } from "../components/Figure";
import { Block } from "../components/common";
import { ErrorMsg, Loading, PageHead, Unavailable } from "../components/Provenance";
import { compact, fmt, pct } from "../utils/format";

export default function Financiamento() {
  const meta = useMeta();
  const f = useData<any>("data/financiamento.json");
  const hip = useData<any[]>("data/hipoteses.json");
  if (meta.error) return <ErrorMsg msg={meta.error} />;
  if (f.error) return <article><PageHead titulo="Financiamento" lede="Recursos públicos e incentivados para a cultura." /><Unavailable>{f.error}</Unavailable></article>;
  if (!meta.data || !f.data) return <Loading />;
  const F = f.data;
  const co = F.salic_coortes as any[];
  const sn = F.siconfi_nacional as any[];
  const ufs = (F.salic_uf as any[]);
  const ufAgg = Object.values(ufs.reduce((a: any, r: any) => { const k = r.uf_proponente ?? "sem UF"; a[k] = a[k] ?? { uf: k, aprovado: 0, captado: 0, projetos: 0 }; a[k].aprovado += r.aprovado ?? 0; a[k].captado += r.captado ?? 0; a[k].projetos += r.projetos; return a; }, {}))
    .map((r: any) => ({ ...r, iacf: r.aprovado ? (100 * r.captado) / r.aprovado : null })).sort((a: any, b: any) => b.captado - a.captado) as any[];
  const totCap = ufAgg.reduce((a, r) => a + r.captado, 0);
  const h6 = hip.data?.find((h) => h.id === "H6");
  const C = F.concentracao;

  return (
    <article>
      <PageHead titulo="Financiamento" lede="Lei Federal de Incentivo à Cultura (SALIC) e despesa municipal na função Cultura (SICONFI): volumes, aproveitamento da captação e concentração territorial." />
      <div className="ledger">
        <div><div className="v num">{pct(h6?.evidencia?.participacao_sp_rj_captacao * 100, 0)}</div><div className="l">da captação das coortes analisadas foi de proponentes de SP e RJ</div></div>
        <div><div className="v num">{pct(h6?.evidencia?.participacao_sp_rj_emprego * 100, 0)}</div><div className="l">do pessoal ocupado criativo (R2) está em SP e RJ</div></div>
        <div><div className="v num">{fmt(C.gini_captacao_municipios, 3)}</div><div className="l">Gini da captação entre municípios</div></div>
        <div><div className="v num">{pct(F.taxa_vinculo_municipal * 100, 1)}</div><div className="l">dos projetos vinculados a um código municipal do IBGE</div></div>
      </div>

      <Block titulo="Aproveitamento da captação por coorte" meta="IACF = 100 × captado / aprovado, para projetos com o mesmo ano de origem (PRONAC). Coortes recentes ainda estão em período de captação.">
        <Figure titulo="Valores aprovados e captados por coorte" unidade="R$ correntes" periodo={co.map((r) => r.ano_projeto).join(", ")} fonte="Ministério da Cultura, SALIC (API pública)"
          categoria="C" indicador="iacf" file="salic-coortes" data={co}
          nota="Captação não equivale a execução. Valores nominais da API; comparações entre coortes devem considerar inflação."
          option={{ tooltip: { trigger: "axis" }, legend: { top: 0 }, xAxis: { type: "category", data: co.map((r) => String(r.ano_projeto)) },
            yAxis: [{ type: "value", axisLabel: { formatter: (v: number) => compact(v) } }, { type: "value", name: "IACF (%)", splitLine: { show: false } }],
            series: [{ name: "Aprovado", type: "bar", data: co.map((r) => r.aprovado), color: "#3f6c95" }, { name: "Captado", type: "bar", data: co.map((r) => r.captado), color: "#79B7A3" },
              { name: "IACF", type: "line", yAxisIndex: 1, data: co.map((r) => r.iacf), color: "#D5B56D" }] }} />
      </Block>

      <Block titulo="Distribuição territorial da captação" meta="UF do proponente. Concentração comparada à do emprego criativo (H6).">
        <div className="grid">
          <div className="c7">
            <Figure titulo="Captação por UF do proponente" unidade="R$ correntes" periodo={co.map((r) => r.ano_projeto).join(", ")} fonte="MinC/SALIC" categoria="A" file="salic-uf" height={460}
              data={ufAgg} option={{ tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (v: any) => `R$ ${compact(v)}` }, grid: { left: 8, right: 50, top: 8, bottom: 8, containLabel: true },
                xAxis: { type: "value", axisLabel: { formatter: (v: number) => compact(v) } }, yAxis: { type: "category", inverse: true, data: ufAgg.map((r) => r.uf) },
                series: [{ type: "bar", data: ufAgg.map((r) => r.captado), itemStyle: { color: "#79B7A3" }, label: { show: true, position: "right", color: "#A8ADB4", formatter: (p: any) => pct((100 * p.value) / totCap, 1) } }] }} />
          </div>
          <div className="c5">
            {h6 && (
              <div className="prose">
                <h3>H6: concentração do financiamento</h3>
                <p>HHI da captação entre UFs: <b className="num">{fmt(h6.evidencia.hhi_captacao_salic_uf, 3)}</b>. HHI do pessoal ocupado criativo: <b className="num">{fmt(h6.evidencia.hhi_emprego_criativo_uf, 3)}</b>.
                  A captação é {fmt(h6.evidencia.razao, 2)} vezes mais concentrada que o emprego criativo nas mesmas {h6.evidencia.n_ufs} unidades.</p>
                <p className="meta">{h6.nota}</p>
              </div>
            )}
            <Figure titulo="Curvas de Lorenz entre municípios" unidade="proporção acumulada" periodo="coortes SALIC; SICONFI" fonte="MinC/SALIC; Tesouro/SICONFI" categoria="A" file="lorenz-financiamento" height={300}
              option={{ tooltip: { trigger: "axis" }, legend: { top: 0 }, xAxis: { type: "value", min: 0, max: 1 }, yAxis: { type: "value", min: 0, max: 1 },
                series: [{ name: "Igualdade", type: "line", showSymbol: false, data: [[0, 0], [1, 1]], color: "#5b6067", lineStyle: { type: "dashed" } },
                  { name: "Captação SALIC", type: "line", showSymbol: false, data: C.lorenz_salic, color: "#79B7A3" },
                  { name: "Despesa cultural municipal", type: "line", showSymbol: false, data: C.lorenz_siconfi, color: "#6B91BF" }] }} />
          </div>
        </div>
      </Block>

      <Block titulo="Despesa municipal em cultura" meta={`Soma das despesas liquidadas na função 13 declaradas ao SICONFI (DCA Anexo I-E); valores reais a preços de ${F.precos_base}.`}>
        <Figure titulo="Despesa cultural municipal agregada e esforço fiscal mediano" unidade="R$ (preços constantes); % mediano" periodo={sn.map((r) => r.ano).join(", ")}
          fonte="Tesouro Nacional/SICONFI; IPCA/BCB" categoria="C" indicador="iefc" file="siconfi-nacional" data={sn}
          nota="Número de entes declarantes varia por ano; comparar a mediana do IEFC é mais robusto que a soma."
          option={{ tooltip: { trigger: "axis" }, legend: { top: 0 }, xAxis: { type: "category", data: sn.map((r) => String(r.ano)) },
            yAxis: [{ type: "value", axisLabel: { formatter: (v: number) => compact(v) } }, { type: "value", name: "IEFC mediano (%)", splitLine: { show: false } }],
            series: [{ name: "Despesa cultural real", type: "bar", data: sn.map((r) => r.cultura_real), color: "#6B91BF" }, { name: "IEFC mediano", type: "line", yAxisIndex: 1, data: sn.map((r) => r.iefc_mediana), color: "#D5B56D" }] }} />
        <div className="tablewrap" style={{ marginTop: "1rem" }}><table className="data"><thead><tr><th>Ano</th><th className="r">Entes declarantes</th><th className="r">Despesa cultural (R$ correntes)</th><th className="r">Participação no total</th></tr></thead>
          <tbody>{sn.map((r) => <tr key={r.ano}><td>{r.ano}</td><td className="r num">{fmt(r.entes_declarantes)}</td><td className="r num">R$ {compact(r.cultura_liq)}</td><td className="r num">{pct((100 * r.cultura_liq) / r.total_liq, 2)}</td></tr>)}</tbody></table></div>
      </Block>

      <Block titulo="Segmentos culturais com maior captação">
        <div className="tablewrap"><table className="data"><thead><tr><th>Segmento (SALIC)</th><th className="r">Projetos</th><th className="r">Captado (R$ constantes)</th></tr></thead>
          <tbody>{(F.salic_segmentos as any[]).slice(0, 15).map((r) => <tr key={r.segmento}><td>{r.segmento}</td><td className="r num">{fmt(r.projetos)}</td><td className="r num">R$ {compact(r.captado_real)}</td></tr>)}</tbody></table></div>
        <p className="meta" style={{ marginTop: "0.5rem" }}>BNDES, ANCINE e Transferegov não foram integrados nesta versão; não se somam fontes com possível dupla contagem sem reconciliação.</p>
      </Block>
    </article>
  );
}
