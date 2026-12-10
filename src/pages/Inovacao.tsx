import { Blocked, PageHead } from "../components/Provenance";
import { Block } from "../components/common";

export default function Inovacao() {
  return (
    <article>
      <PageHead titulo="Inovação e internacionalização" lede="Propriedade intelectual e comércio exterior de bens criativos. Nesta versão nenhuma das duas bases foi integrada; a página documenta o que falta e por quê." />
      <Blocked titulo="Comex Stat: aguardando correspondência verificada de bens criativos">
        A API do Comex Stat respondeu no teste de conectividade. A integração foi adiada porque exige uma correspondência NCM/SH ↔ bens criativos verificada contra a
        classificação da UNCTAD; o Atlas não usa listas de códigos não verificadas. A Vantagem Comparativa Revelada (Balassa, 1965) já está implementada e testada na biblioteca de indicadores.
      </Blocked>
      <Blocked titulo="INPI: não integrado">
        Marcas, patentes, desenhos industriais, programas de computador e indicações geográficas exigem distinguir pedidos, concessões e registros e vincular titulares a municípios.
        Registros de propriedade intelectual não serão tratados como medida de toda a inovação.
      </Blocked>
      <Block titulo="Limitação estrutural">
        <p className="prose">Serviços criativos (publicidade, software, audiovisual sob demanda) não aparecem nas estatísticas de comércio de mercadorias. Qualquer leitura de internacionalização baseada no Comex Stat cobrirá apenas bens.</p>
      </Block>
    </article>
  );
}
