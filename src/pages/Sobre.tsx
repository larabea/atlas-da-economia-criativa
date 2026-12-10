import { PageHead } from "../components/Provenance";
import { Block } from "../components/common";

export default function Sobre() {
  return (
    <article>
      <PageHead titulo="Sobre o projeto" lede="O Atlas da Economia Criativa Brasileira (Brazilian Creative Economy Atlas) é uma plataforma independente de pesquisa aplicada." />
      <div className="prose">
        <h2>Autoria</h2>
        <p>Lara Beatriz de Carvalho Silva. O desenvolvimento do código, do pipeline e da documentação contou com assistência de ferramentas computacionais de inteligência artificial (Claude, Anthropic), declarada aqui conforme a política de integridade do projeto; as decisões de pesquisa e a responsabilidade pelo conteúdo são da autora.</p>
        <h2>Independência institucional</h2>
        <p>O Atlas não foi financiado, desenvolvido, encomendado, aprovado nem validado pela Firjan, pela Casa Firjan ou por qualquer outra instituição citada. Os estudos da Firjan (2025, 2026) e de Ramalho e Figueiredo (2026) são referências bibliográficas e interlocutores científicos; nenhum logotipo, identidade visual ou sistema de pontuação desses estudos é utilizado.</p>
        <h2>Objetivo</h2>
        <p>Investigar as condições econômicas, produtivas, territoriais e institucionais associadas à capacidade dos territórios brasileiros de desenvolver, diversificar e sustentar atividades intensivas em criatividade, conhecimento e inovação.</p>
        <h2>Contribuição científica</h2>
        <p>A originalidade pretendida está na articulação das dimensões do MDCT, nas perguntas formuladas, nas medidas operacionais propostas (identificadas como tal) e na integração reprodutível de registros públicos. Os indicadores consolidados são atribuídos às suas origens; os adaptados documentam a fórmula original e a adaptação.</p>
      </div>
      <Block titulo="Licenças">
        <ul className="prose">
          <li>Código: MIT.</li>
          <li>Textos e documentação do Atlas: CC BY 4.0.</li>
          <li>Dados de terceiros: seguem as licenças das fontes (IBGE, Tesouro Nacional, Ministério da Cultura, Banco Central, MTE), todas públicas; citar a fonte original.</li>
        </ul>
      </Block>
      <Block titulo="Como citar">
        <p className="prose">SILVA, Lara Beatriz de Carvalho. Atlas da Economia Criativa Brasileira: inteligência econômica, territorial, produtiva e institucional. Versão 1.0.0. 2026. Software e base de dados. Disponível no repositório público do projeto (ver CITATION.cff).</p>
      </Block>
    </article>
  );
}
