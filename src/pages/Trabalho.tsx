import { useMemo } from "react";
import { useData } from "../hooks/useData";
import { rows } from "../services/data";
import { useMeta } from "../stores/panel";
import { Figure } from "../components/Figure";
import { Block, CLASSIF, FONTE_CEMPRE } from "../components/common";
import { Blocked, ErrorMsg, Loading, PageHead } from "../components/Provenance";
import { fmt, UNIVERSOS } from "../utils/format";

export default function Trabalho() {
  const meta = useMeta();
  const uf = useData<any>("data/uf.json");
  const nac = useData<any>("data/nacional.json");
  const tx = useData<any>("data/taxonomia.json");
  const ufs = useMemo(() => rows<any>(uf.data?.serie), [uf.data]);
  const br = useMemo(() => rows<any>(nac.data?.serie), [nac.data]);
  if (meta.error || uf.error) return <ErrorMsg msg={meta.error ?? uf.error ?? ""} />;
  if (!meta.data || !uf.data || !nac.data || !tx.data) return <Loading />;
  const ano = meta.data.cempre.serie_B[1];
  const l = ufs.filter((r) => r.ano === ano && r.serie === "B").sort((a, b) => b.rem_rel_R2 - a.rem_rel_R2);
  const cbo = tx.data.cbo as any[];
  const porRec = ["R1_nucleo", "R2_aplicada", "R3_ecossistema", "LIT_comparacao"].map((r) => ({ recorte: r, ocupacoes: cbo.filter((c) => c.recorte === r).length }));
  const anos = br.map((r) => String(r.ano));

  return (
    <article>
      <PageHead titulo="Trabalho e talentos" lede="Ocupações, remuneração, escolaridade e desigualdades no trabalho criativo formal. Nesta versão, a dimensão ocupacional aguarda a RAIS; publicamos o que o CEMPRE permite medir com o devido rótulo." />

      <Blocked titulo="Módulos que dependem da RAIS e do Novo CAGED">
        <ul style={{ margin: "0.3rem 0 0", paddingLeft: "1.1rem" }}>
          <li>IICC (intensidade de competências criativas por atividade) e matriz CNAE × CBO.</li>
          <li>IREC (remuneração mediana criativa relativa) por escolaridade, sexo e raça/cor.</li>
          <li>IVOC (painel de vulnerabilidade: desligamentos, rotatividade, saldo, remuneração real).</li>
          <li>IDFT (descompasso formação × trabalho), que requer também o Censo da Educação Superior (INEP).</li>
        </ul>
        <p style={{ marginTop: "0.6rem", marginBottom: 0 }}>Os microdados são distribuídos pelo MTE apenas via FTP, inacessível no ambiente de construção desta versão. O conector, os leiautes e os testes estão prontos:
          execute <code>python -m pipeline rais --anos 2023 2024</code> e <code>python -m pipeline caged --inicio 202001</code> localmente e republique.</p>
      </Blocked>

      <Block titulo="Remuneração relativa média nas atividades criativas" meta="Proxy do CEMPRE: salários e outras remunerações anuais por pessoa ocupada nas classes criativas, relativos ao total da UF (100 = igual). Não é o IREC, que usa medianas de vínculos.">
        <div className="grid">
          <div className="c7">
            <Figure titulo="Remuneração média relativa por UF" unidade="índice (total da UF = 100)" periodo={String(ano)} fonte={FONTE_CEMPRE} universo={UNIVERSOS.R2}
              classificacao={CLASSIF} categoria="A" file="rem-rel-uf" height={420}
              nota="Médias são sensíveis a valores extremos; pessoal ocupado inclui sócios sem salário, o que reduz a média em atividades com muitos proprietários."
              data={l} dataCols={["uf", "rem_rel_R1", "rem_rel_R2", "rem_rel_R3"]}
              option={{ tooltip: { trigger: "axis", valueFormatter: (v: any) => fmt(v, 0) }, xAxis: { type: "category", data: l.map((r) => r.uf) }, yAxis: { type: "value" },
                series: [{ type: "bar", data: l.map((r) => ({ value: r.rem_rel_R2, itemStyle: { color: r.rem_rel_R2 >= 100 ? "#79B7A3" : "#CB846B" } })),
                  markLine: { silent: true, symbol: "none", data: [{ yAxis: 100 }], lineStyle: { color: "#D5B56D", type: "dashed" }, label: { formatter: "100" } } }] }} />
          </div>
          <div className="c5">
            <Figure titulo="Brasil: remuneração média relativa por universo" unidade="índice (total = 100)" periodo={`${anos[0]}–${anos[anos.length - 1]}`} fonte={FONTE_CEMPRE}
              classificacao={CLASSIF} categoria="A" file="rem-rel-br" height={420} nota="Séries A e B separadas." data={br} dataCols={["ano", "serie", "rem_rel_R1", "rem_rel_R2", "rem_rel_R3"]}
              option={{ tooltip: { trigger: "axis", valueFormatter: (v: any) => fmt(v, 0) }, legend: { top: 0 }, xAxis: { type: "category", data: anos }, yAxis: { type: "value", min: 50 },
                series: (["R1", "R2", "R3"] as const).flatMap((u, i) => ["A", "B"].map((s) => ({ name: u, type: "line", color: ["#79B7A3", "#6B91BF", "#D5B56D"][i], data: br.map((r) => (r.serie === s ? r[`rem_rel_${u}`] : null)) }))) }} />
          </div>
        </div>
      </Block>

      <Block titulo="Classificação ocupacional pronta para a RAIS" meta="COAOC v1.0, lado ocupacional: códigos CBO 2002 validados contra a lista oficial do MTE.">
        <div className="tablewrap"><table className="data"><thead><tr><th>Recorte</th><th className="r">Ocupações (CBO, 6 dígitos)</th></tr></thead>
          <tbody>{porRec.map((r) => <tr key={r.recorte}><td>{r.recorte}</td><td className="r num">{r.ocupacoes}</td></tr>)}</tbody></table></div>
        <p className="meta" style={{ marginTop: "0.5rem" }}>A lista completa, com justificativas e graus de certeza, está em <code>config/taxonomies/coaoc_cbo.csv</code> e no Laboratório.</p>
      </Block>
    </article>
  );
}
