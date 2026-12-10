import { useData } from "../hooks/useData";
import { dataUrl } from "../services/data";
import { ErrorMsg, Loading, PageHead } from "../components/Provenance";
import { Block } from "../components/common";
import { fmt } from "../utils/format";

const STATUS_COLOR: Record<string, string> = { Operacional: "#79B7A3", "Cobertura parcial": "#D5B56D", "Aguardando configuração": "#CB846B", Indisponível: "#CB846B" };
const ARQ = ["meta.json", "municipios.json", "nacional.json", "uf.json", "governanca.json", "financiamento.json", "espacial.json", "hipoteses.json", "validacao.json", "tipologia.json", "taxonomia.json", "indicadores.json", "fontes.json", "rais.json"];

export default function Dados() {
  const f = useData<any>("data/fontes.json");
  if (f.error) return <ErrorMsg msg={f.error} />;
  if (!f.data) return <Loading />;
  return (
    <article>
      <PageHead titulo="Biblioteca de dados" lede="Catálogo das fontes com o status verificado por teste real, período, cobertura, licença, limitações e hashes das coletas. Os arquivos publicados podem ser baixados diretamente." />
      <p className="meta">Status testado em {f.data.data_teste}. Uma fonte só é marcada como operacional após requisição real, inspeção da resposta e validação do esquema.</p>
      {(f.data.fontes as any[]).map((s) => (
        <section key={s.id} style={{ borderTop: "1px solid #2f343a", padding: "1.25rem 0" }}>
          <div style={{ display: "flex", gap: "1rem", alignItems: "baseline", flexWrap: "wrap" }}>
            <h2 style={{ fontSize: "1.3rem" }}>{s.base}</h2>
            <span className="prov" style={{ borderColor: STATUS_COLOR[s.status] ?? "#5b6067", color: STATUS_COLOR[s.status] ?? "#cfcdc6" }}>{s.status}</span>
          </div>
          <dl className="kv" style={{ marginTop: "0.75rem" }}>
            <dt>Instituição</dt><dd>{s.instituicao}</dd>
            <dt>Endereço</dt><dd style={{ wordBreak: "break-all" }}>{s.url}</dd>
            <dt>Acesso</dt><dd>{s.acesso}</dd>
            <dt>Frequência / período</dt><dd>{s.frequencia}; {s.periodo}</dd>
            <dt>Cobertura</dt><dd>{s.cobertura}</dd>
            {s.variaveis?.length > 0 && <><dt>Variáveis</dt><dd>{s.variaveis.join(", ")}</dd></>}
            <dt>Licença</dt><dd>{s.licenca}</dd>
            <dt>Limitações</dt><dd>{s.limitacoes}</dd>
            {s.coletas && Object.entries(s.coletas).map(([k, c]: any) => (
              <div key={k} style={{ display: "contents" }}><dt>Coleta ({k})</dt><dd className="num">{fmt(c.n_files)} arquivos; {fmt(c.bytes / 1e6, 1)} MB; última em {c.last_collected}; hash do conjunto <code style={{ wordBreak: "break-all" }}>{c.set_sha256.slice(0, 16)}…</code></dd></div>
            ))}
          </dl>
        </section>
      ))}
      <Block titulo="Arquivos publicados (agregados)" meta="Microdados e respostas brutas não são publicados; os agregados abaixo reproduzem todas as visualizações do Atlas.">
        <ul>{ARQ.map((a) => <li key={a}><a href={dataUrl(`data/${a}`)} download>{a}</a></li>)}</ul>
        <p className="meta">Dados por UF (séries municipais e classes): <code>data/uf/&lt;código da UF&gt;.json</code>. Malhas: <code>maps/municipios.topo.json</code>, <code>maps/ufs.topo.json</code> (IBGE).</p>
      </Block>
    </article>
  );
}
