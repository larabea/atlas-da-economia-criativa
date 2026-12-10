import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { useData } from "../hooks/useData";
import { rows } from "../services/data";
import { useMeta, useMunicipios, type Mun } from "../stores/panel";
import { Figure } from "../components/Figure";
import { Block, CLASSIF, FONTE_CEMPRE } from "../components/common";
import { Blocked, ErrorMsg, Loading, Unavailable } from "../components/Provenance";
import { brl, fmt, isNum, pct, pp, UNIVERSOS, UNIV_COLOR } from "../utils/format";

const SIM = (v: number | null) => (v === 1 ? "Sim" : v === 0 ? "Não" : "Não informado");

export default function Municipio() {
  const { cod } = useParams();
  const c = Number(cod);
  const meta = useMeta();
  const mun = useMunicipios();
  const m = mun.byCod.get(c);
  const ufd = useData<any>(m ? `data/uf/${m.cod_uf}.json` : null);
  const tx = useData<any>("data/taxonomia.json");
  const tip = useData<any>("data/tipologia.json");

  const series = useMemo(() => rows<any>(ufd.data?.series).filter((r) => r.cod_mun === c), [ufd.data, c]);
  const classes = useMemo(() => rows<any>(ufd.data?.classes).filter((r) => r.cod_mun === c), [ufd.data, c]);
  const sic = useMemo(() => rows<any>(ufd.data?.siconfi).filter((r) => r.cod_mun === c).sort((a, b) => a.ano - b.ano), [ufd.data, c]);
  const txmap = useMemo(() => new Map<string, any>((tx.data?.classes ?? []).map((x: any) => [x.cnae_classe, x])), [tx.data]);
  const tipo = useMemo(() => new Map<number, number>((tip.data?.membros ?? []).map((x: number[]) => [x[0], x[1]])), [tip.data]);

  if (mun.error) return <ErrorMsg msg={mun.error} />;
  if (!mun.data || !meta.data) return <Loading />;
  if (!m) return <Unavailable>Código de município não encontrado: {cod}. <Link to="/territorial">Voltar ao Atlas territorial</Link>.</Unavailable>;
  const M = meta.data;
  const ano = M.cempre.serie_B[1];

  const similares = mun.list.filter((x) => x.cod_mun !== c && x.porte === m.porte && x.regiao === m.regiao && x.sigilo_R2 === 0)
    .sort((a, b) => Math.abs(Math.log((a.populacao ?? 1) / (m.populacao ?? 1))) - Math.abs(Math.log((b.populacao ?? 1) / (m.populacao ?? 1)))).slice(0, 8);
  const mesmoTipo = tipo.has(c) ? mun.list.filter((x) => x.cod_mun !== c && tipo.get(x.cod_mun) === tipo.get(c) && x.cod_uf === m.cod_uf).slice(0, 10) : [];
  const anos = [...new Set(series.map((r) => r.ano))].sort();
  const cl = classes.map((r) => ({ ...r, desc: txmap.get(r.cnae_classe)?.descricao ?? r.cnae_classe, camada: txmap.get(r.cnae_classe)?.camada }))
    .sort((a, b) => (b.valor ?? -1) - (a.valor ?? -1));

  return (
    <article>
      <header className="phead">
        <p className="dateline">{m.regiao} / {m.uf} / Região imediata de {m.rgi} / Região intermediária de {m.rgint}</p>
        <h1>{m.nome}</h1>
        <p className="lede">Perfil econômico-criativo, estrutura produtiva, governança e financiamento. Código IBGE {m.cod_mun}.</p>
      </header>

      <div className="ledger">
        <div><div className="v num">{fmt(m.populacao)}</div><div className="l">habitantes ({M.populacao_ano})</div></div>
        <div><div className="v num">{brl(m.pib_pc)}</div><div className="l">PIB per capita, preços correntes ({M.pib_ano}; população de {M.pib_pc_populacao_ano ?? M.pib_ano})</div></div>
        <div><div className="v num">{fmt(m.po_total)}</div><div className="l">pessoas ocupadas em unidades locais ({ano})</div></div>
        <div><div className="v num">{fmt(m.po_R2)}</div><div className="l">no núcleo + criatividade aplicada{m.sigilo_R2 ? ` (limite inferior: ${m.sigilo_R2} classes em sigilo)` : ""}</div></div>
      </div>

      <Block titulo="Indicadores">
        <div className="tablewrap"><table className="data">
          <thead><tr><th>Indicador</th><th className="r">Valor</th><th>Período</th><th>Leitura</th></tr></thead>
          <tbody>
            {(["R1", "R2", "R3"] as const).map((u) => (
              <tr key={u}><td>QL {u} ({UNIVERSOS[u]})</td><td className="r num">{m[`sigilo_${u}`] === 0 ? fmt(m[`ql_${u}`], 2) : "indisponível (sigilo)"}</td><td>{ano}</td>
                <td>{m[`sigilo_${u}`] === 0 && isNum(m[`ql_${u}`]) ? (m[`ql_${u}`] >= 1 ? "Especialização relativa acima da média nacional" : "Abaixo da média nacional") : "—"}</td></tr>
            ))}
            <tr><td>IDRC de pessoal ocupado (R2)</td><td className="r num">{m.idrc === null ? "indisponível" : pp(m.idrc)}</td><td>{M.cempre.serie_B[0]}–{ano}</td><td>Exige ausência de sigilo e base positiva nos dois anos</td></tr>
            <tr><td>IDRC de estabelecimentos (R2)</td><td className="r num">{pp(m.idrc_ul)}</td><td>{M.cempre.serie_B[0]}–{ano}</td><td>Estabelecimentos criativos {pct(m.g_ul_criativo)}; total {pct(m.g_ul_total)}</td></tr>
            <tr><td>QL de estabelecimentos (R2)</td><td className="r num">{fmt(m.ql_ul_R2, 2)}</td><td>{ano}</td><td>Unidades locais; sem sigilo</td></tr>
            <tr><td>IDSC de pessoal ocupado (R3)</td><td className="r num">{m.idsc_R3 === null ? "indisponível (sigilo)" : fmt(m.idsc_R3, 1)}</td><td>{ano}</td><td>0 = um só grupo; 100 = distribuição uniforme entre 7 grupos</td></tr>
            <tr><td>IDSC de estabelecimentos (R3)</td><td className="r num">{fmt(m.idsc_ul_R3, 1)}</td><td>{ano}</td><td>Mesma medida sobre unidades locais</td></tr>
            <tr><td>IPEC 2022–{ano} / 2017–2021</td><td className="r num">{pct(m.ipec_B, 0)} / {pct(m.ipec_A, 0)}</td><td>janelas separadas</td><td>Anos especializados com massa crítica ≥ {M.massa_critica}</td></tr>
            <tr><td>ICIC</td><td className="r num">{fmt(m.icic, 0)}</td><td>2021</td><td>Órgão {SIM(m.orgao_gestor)}; conselho {SIM(m.conselho)} (ativo: {SIM(m.conselho_ativo)}); fundo {SIM(m.fundo)}; plano {SIM(m.plano)}</td></tr>
            <tr><td>IEFC</td><td className="r num">{pct(m.iefc, 2)}</td><td>{M.siconfi_ano}</td><td>{m.declarou_dca === false || m.declarou_dca === null ? "DCA não localizada no SICONFI" : `Despesa cultural liquidada: ${brl(m.cultura_liq)}`}</td></tr>
            <tr><td>Captação Lei de Incentivo</td><td className="r num">{brl(m.salic_captado_real)}</td><td>coortes {M.salic_coortes?.join(", ")}</td><td>{fmt(m.salic_projetos)} projetos com proponente no município (preços de {M.precos_base})</td></tr>
            <tr><td>Agrupamento espacial (LISA)</td><td className="r">{m.lisa ?? "fora da amostra"}</td><td>{ano}</td><td>Estabelecimentos R2; vizinhança Queen; FDR 5%</td></tr>
          </tbody>
        </table></div>
      </Block>

      <div className="grid" style={{ marginTop: "2rem" }}>
        <div className="c6">
          {series.length ? (
            <Figure titulo="Evolução do pessoal ocupado criativo" unidade="pessoas ocupadas" periodo={`${anos[0]}–${anos[anos.length - 1]}`} fonte={FONTE_CEMPRE}
              universo="R1, R2, R3" classificacao={CLASSIF} file={`serie-${c}`} categoria="A" nota="Séries A (até 2021) e B (desde 2022) não comparáveis. Anos com sigilo têm somas parciais."
              data={series} option={{
                tooltip: { trigger: "axis" }, legend: { top: 0 }, xAxis: { type: "category", data: anos.map(String) }, yAxis: { type: "value" },
                series: (["R1", "R2", "R3"] as const).flatMap((u) => ["A", "B"].map((s) => ({
                  name: UNIVERSOS[u], type: "line", color: UNIV_COLOR[u], connectNulls: false,
                  data: anos.map((a) => { const r = series.find((x) => x.ano === a && x.serie === s); return r ? r[`po_${u}`] : null; }),
                }))),
              }} />
          ) : ufd.loading ? <Loading /> : <Unavailable />}
        </div>
        <div className="c6">
          {cl.length ? (
            <Figure titulo={`Composição por atividade, ${ano}`} unidade="pessoas ocupadas" periodo={String(ano)} fonte={FONTE_CEMPRE} classificacao={CLASSIF}
              file={`classes-${c}`} categoria="A" nota="Classes em sigilo aparecem com valor zero no gráfico e marcadas como 'sigilo' na tabela de dados; não significam ausência de atividade."
              data={cl.map((r) => ({ classe: r.cnae_classe, descricao: r.desc, camada: r.camada, pessoal_ocupado: r.valor, situacao: r.flag === "X" ? "sigilo" : "divulgado" }))}
              height={Math.max(240, cl.length * 22)} option={{
                tooltip: { trigger: "axis", axisPointer: { type: "shadow" } }, grid: { left: 8, right: 30, top: 8, bottom: 8, containLabel: true },
                xAxis: { type: "value" }, yAxis: { type: "category", inverse: true, data: cl.map((r) => (r.desc.length > 42 ? r.desc.slice(0, 40) + "…" : r.desc)) },
                series: [{ type: "bar", data: cl.map((r) => ({ value: r.valor ?? 0, itemStyle: { color: r.flag === "X" ? "#3a3f45" : { "1": "#79B7A3", "2": "#6B91BF", "3": "#D5B56D" }[r.camada as string] ?? "#A8ADB4" } })) }],
              }} />
          ) : ufd.loading ? <Loading /> : <Unavailable>Nenhuma atividade criativa divulgada no município em {ano}.</Unavailable>}
        </div>
      </div>

      <Block titulo="Governança e financiamento público">
        {sic.length ? (
          <div className="tablewrap"><table className="data"><thead><tr><th>Ano</th><th className="r">Despesa cultural liquidada</th><th className="r">Despesa total liquidada</th><th className="r">IEFC</th><th className="r">R$ reais por habitante</th></tr></thead>
            <tbody>{sic.map((r) => <tr key={r.ano}><td>{r.ano}</td><td className="r num">{r.declarou_dca ? brl(r.cultura_liq) : "não declarado"}</td><td className="r num">{brl(r.total_liq)}</td><td className="r num">{pct(r.iefc, 2)}</td><td className="r num">{brl(r.cultura_real_pc, 2)}</td></tr>)}</tbody></table></div>
        ) : <Unavailable>DCA do município não localizada no SICONFI para os anos coletados.</Unavailable>}
        <p className="meta" style={{ marginTop: "0.6rem" }}>Fonte: Tesouro Nacional/SICONFI, DCA Anexo I-E; deflator IPCA/BCB (preços de {M.precos_base}); população IBGE. Despesa cultural não equivale a financiamento da economia criativa.</p>
      </Block>

      <Block titulo="Trabalho, ocupações e transversalidade">
        <Blocked titulo="Aguardando processamento da RAIS">
          Escolaridade, remuneração mediana (IREC), sexo, raça/cor, rotatividade (IVOC) e ocupações criativas na indústria (ITCI) dependem dos microdados da RAIS,
          distribuídos apenas por FTP. Execute <code>python -m pipeline rais --anos 2023 2024</code> localmente e regenere os dados.
        </Blocked>
      </Block>

      <Block titulo="Comparações">
        <div className="grid">
          <div className="c6">
            <h3>Municípios de porte semelhante ({m.porte}, {m.regiao})</h3>
            <ul>{similares.map((x) => <li key={x.cod_mun}><Link to={`/municipio/${x.cod_mun}`}>{x.nome} ({x.uf})</Link> <span className="meta num">QL R2 {fmt(x.ql_R2, 2)}; ICIC {fmt(x.icic, 0)}</span></li>)}</ul>
          </div>
          <div className="c6">
            <h3>Estrutura comparável (mesmo tipo da tipologia exploratória, mesma UF)</h3>
            {mesmoTipo.length ? <ul>{mesmoTipo.map((x) => <li key={x.cod_mun}><Link to={`/municipio/${x.cod_mun}`}>{x.nome}</Link></li>)}</ul>
              : <p className="meta">Município fora da amostra da tipologia (MUNIC ou SICONFI sem dado).</p>}
          </div>
        </div>
      </Block>

      <Block titulo="Limitações desta ficha">
        <ul className="prose" style={{ maxWidth: "75ch" }}>
          <li>CEMPRE mede pessoal ocupado em unidades locais formais (inclui sócios); não cobre trabalho informal nem MEI sem empregados.</li>
          <li>Classes CNAE com poucas empresas são desidentificadas pelo IBGE; somas com sigilo são limites inferiores e o QL não é publicado nesses casos.</li>
          <li>Indicadores de governança refletem instrumentos formais declarados à MUNIC 2021, não sua efetividade.</li>
          <li>Captação SALIC é atribuída ao município do proponente, que pode diferir do local de realização.</li>
        </ul>
      </Block>
    </article>
  );
}

export type { Mun };
