import { Link } from "react-router-dom";
import { useData } from "../hooks/useData";
import { DataTable } from "../components/DataTable";
import { ErrorMsg, Loading, PageHead } from "../components/Provenance";
import { Block } from "../components/common";
import { Figure } from "../components/Figure";

const DIM = [
  ["Estrutura produtiva", "Vínculos/pessoal ocupado, estabelecimentos, especialização (QL), diversificação (IDSC), concentração (ICCT)", "Parcial: CEMPRE"],
  ["Trabalho e talentos", "Ocupações, remuneração, escolaridade, desigualdades, rotatividade", "Aguardando RAIS/CAGED"],
  ["Inovação e transversalidade industrial", "Ocupações criativas na indústria (ITCI, IICC), propriedade intelectual", "Aguardando RAIS/INPI"],
  ["Governança e capacidades institucionais", "Órgão gestor, conselho, fundo, plano (ICIC); esforço fiscal (IEFC)", "Integrada: MUNIC, SICONFI"],
  ["Financiamento e circulação", "Incentivo fiscal (IACF), despesa pública, distribuição", "Parcial: SALIC, SICONFI, CEMPRE"],
  ["Ativos territoriais", "Patrimônio, equipamentos, formação, conectividade, indicações geográficas", "Parcial: legislação de patrimônio (MUNIC)"],
  ["Dinamismo e resiliência", "Crescimento relativo (IDRC), persistência (IPEC), recuperação (IRCC)", "Integrada: CEMPRE"],
];

export default function Metodologia() {
  const tx = useData<any>("data/taxonomia.json");
  if (tx.error) return <ErrorMsg msg={tx.error} />;
  if (!tx.data) return <Loading />;
  const nodes = [{ name: "Condições institucionais" }, { name: "Financiamento" }, { name: "Ativos territoriais" }, { name: "Trabalho e talentos" },
    { name: "Estrutura produtiva" }, { name: "Inovação e transversalidade" }, { name: "Dinamismo e resiliência" }];
  return (
    <article>
      <PageHead titulo="Metodologia" lede="O Modelo Multidimensional de Dinâmicas Criativas Territoriais (MDCT), a Classificação Operacional de Atividades e Ocupações Criativas (COAOC), as fórmulas e seus limites inferenciais." />
      <div className="prose">
        <p>O MDCT é uma proposta de estrutura analítica operacional do Atlas, sujeita a revisão bibliográfica, validação empírica e aperfeiçoamento. Suas sete dimensões são analíticas e não se confundem com segmentos econômicos.</p>
      </div>
      <Block titulo="Modelo MDCT: relações esperadas">
        <Figure titulo="Diagrama conceitual do MDCT" unidade="não se aplica" periodo="não se aplica" fonte="Proposta do Atlas (docs/methodology/mdct.md)" file="mdct" height={340}
          nota="Setas representam relações esperadas a investigar, não relações causais estabelecidas. Larguras iguais por construção."
          option={{ series: [{ type: "sankey", left: 8, right: 170, nodeGap: 14, data: nodes, label: { color: "#cfcdc6" }, lineStyle: { color: "source", opacity: 0.3 }, itemStyle: { color: "#6B91BF" },
            links: [["Condições institucionais", "Estrutura produtiva"], ["Financiamento", "Estrutura produtiva"], ["Ativos territoriais", "Estrutura produtiva"], ["Trabalho e talentos", "Estrutura produtiva"],
              ["Trabalho e talentos", "Inovação e transversalidade"], ["Estrutura produtiva", "Dinamismo e resiliência"], ["Inovação e transversalidade", "Dinamismo e resiliência"]].map(([s, t]) => ({ source: s, target: t, value: 1 })) }] }} />
        <div className="tablewrap" style={{ marginTop: "1rem" }}><table className="data"><thead><tr><th>Dimensão</th><th>Componentes</th><th>Situação dos dados</th></tr></thead>
          <tbody>{DIM.map((d) => <tr key={d[0]}><td>{d[0]}</td><td style={{ whiteSpace: "normal" }}>{d[1]}</td><td>{d[2]}</td></tr>)}</tbody></table></div>
      </Block>

      <Block titulo="COAOC v1.0: classificação de atividades" meta="Três universos aninhados: R1 (núcleo) ⊂ R2 (núcleo + criatividade aplicada) ⊂ R3 (ecossistema ampliado). LIT reúne códigos usados apenas na comparação com a literatura.">
        <DataTable caption="Classes CNAE 2.0 (validadas na API CNAE do IBGE). Subclasses e ocupações CBO: config/taxonomies." pageSize={50} data={tx.data.classes}
          cols={[{ key: "cnae_classe", label: "Classe" }, { key: "descricao", label: "Descrição" }, { key: "recorte", label: "Recorte" }, { key: "grupo", label: "Domínio" },
            { key: "segmento_firjan_correspondente", label: "Segmento de referência" }, { key: "grau_certeza", label: "Certeza" }]} />
        <p className="meta" style={{ marginTop: "0.5rem" }}>Quando a coluna 'Segmento de referência' é usada, vale: Classificação de referência: Firjan (2025). A correspondência é proposta pelo Atlas e não reproduz a lista de códigos da Firjan, que não consta dos documentos consultados.</p>
      </Block>

      <Block titulo="Decisões transversais">
        <ul className="prose">
          <li>Ausência nunca é zero: sigilo, recusa e não informação ficam explícitos.</li>
          <li>Séries com quebra metodológica (RAIS/CEMPRE 2021→2022) não são encadeadas.</li>
          <li>Indicadores compostos só são publicados com cobertura, coerência e robustez suficientes (o IPDC não é publicado nesta versão).</li>
          <li>Testes estatísticos por permutação usam semente fixa; resultados são reproduzíveis.</li>
          <li>Códigos territoriais oficiais do IBGE são a chave primária; nomes nunca são usados como chave (exceto no vínculo SALIC, que publica a taxa de vínculo).</li>
        </ul>
        <p>Fichas completas em <Link to="/indicadores">Indicadores do Atlas</Link>. Documentação detalhada: <code>docs/methodology/</code>, <code>METHODOLOGICAL_PROVENANCE.md</code>, <code>docs/research-gap-matrix.md</code>.</p>
      </Block>
    </article>
  );
}
