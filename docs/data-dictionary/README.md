# Dicionário de dados publicados (`public/data`)

Convenções: códigos IBGE de 7 dígitos para municípios e 2 para UFs; `null` significa dado indisponível (nunca zero); valores monetários reais estão a preços do ano indicado em `meta.json` (`precos_base`), deflacionados pelo IPCA; tabelas grandes usam o formato colunar `{"cols": [...], "rows": [[...]]}`.

Universos COAOC: `R1` núcleo criativo; `R2` núcleo + criatividade aplicada; `R3` ecossistema ampliado; `LIT` referência ampliada para comparação com a literatura.

## `municipios.json` (painel municipal, último ano da série B do CEMPRE)

| Campo | Descrição | Fonte |
|---|---|---|
| `cod_mun`, `nome`, `uf`, `cod_uf`, `regiao` | identificação | IBGE Localidades |
| `cod_rgi`, `rgi`, `cod_rgint`, `rgint` | regiões geográficas imediata e intermediária | IBGE Localidades |
| `populacao`, `porte` | população do ano mais recente disponível e classe de tamanho | IBGE (estimativas e Censo 2022) |
| `pib_pc` | PIB per capita: PIB (R$ correntes, ano `meta.pib_ano`) dividido pela população do mesmo ano ou do ano disponível mais próximo (`meta.pib_pc_populacao_ano`) | IBGE, tabelas 5938 e de população |
| `po_total`, `ul_total` | pessoal ocupado e unidades locais totais | CEMPRE (9509) |
| `po_{U}` | pessoal ocupado no universo U; soma das classes divulgadas (limite inferior se `sigilo_{U}` > 0) | CEMPRE (9528) |
| `part_{U}`, `ql_{U}` | participação (%) e quociente locacional de pessoal ocupado (limite inferior com sigilo) | cálculo do Atlas |
| `sigilo_{U}` | número de classes do universo com valor desidentificado (`X`) | CEMPRE |
| `ul_{U}`, `ql_ul_{U}` | unidades locais e QL de estabelecimentos (sem sigilo, cobertura completa) | CEMPRE, cálculo do Atlas |
| `idsc_R3` | diversificação setorial criativa, pessoal ocupado, K = 7 grupos; `null` se houver sigilo em R3 | cálculo do Atlas |
| `idsc_ul_R3` | IDSC sobre unidades locais | cálculo do Atlas |
| `idrc`, `g_criativo`, `g_total` | IDRC de pessoal ocupado (p.p.) e taxas (%); só sem sigilo nos dois anos e base positiva | cálculo do Atlas |
| `idrc_ul`, `g_ul_criativo`, `g_ul_total` | IDRC de estabelecimentos; exige 10 ou mais estabelecimentos criativos no ano inicial | cálculo do Atlas |
| `ipec_A`, `ipec_B` | persistência da especialização (%) nas séries A (2017–2021) e B (2022–último) | cálculo do Atlas |
| `icic`, `icic_parcial` | capacidades institucionais (0–100) com 4 instrumentos; indicador de cálculo com componentes ausentes | MUNIC 2021 |
| `icic_6`, `icic_conselho_ativo` | variantes de sensibilidade | MUNIC 2021 |
| `orgao_gestor`, `conselho`, `conselho_ativo`, `fundo`, `plano`, `secretaria_exclusiva`, `lei_patrimonio` | 1 = possui; 0 = não possui; `null` = recusa ou não informado | MUNIC 2021 |
| `iefc` | esforço fiscal cultural: despesa liquidada na função 13 / despesa total liquidada (%) | SICONFI DCA I-E |
| `cultura_liq`, `cultura_real_pc`, `declarou_dca` | despesa cultural liquidada (R$ correntes), real por habitante, e se o município entregou a DCA | SICONFI |
| `salic_captado_real`, `salic_projetos`, `salic_captado_pc` | captação real, número de projetos e captação real por habitante, por município do proponente (coortes em `meta.salic_coortes`) | SALIC |
| `lisa` | classe LISA do log(1+QL de estabelecimentos R2), vizinhança Queen, FDR 5% | cálculo do Atlas |

## Demais arquivos

| Arquivo | Conteúdo |
|---|---|
| `meta.json` | data de geração, versão metodológica, anos de cada fonte, situação da RAIS, massa crítica |
| `nacional.json` | série Brasil por universo (`serie`), pessoal ocupado por classe (B e A), ICCT e Gini por ano/universo/escala, curvas de Lorenz, ISMC, correlação de ranking entre universos, IRCC por domínio |
| `uf.json` | séries por UF, shift-share (B e A) com resíduo da identidade, IRCC por UF, classes do último ano |
| `uf/{cod}.json` | séries municipais, classes CNAE com indicador de sigilo, SICONFI por município da UF |
| `financiamento.json` | coortes SALIC (IACF), captação por UF e segmento, taxa de vínculo municipal, SICONFI nacional e por UF, medidas de concentração |
| `governanca.json` | contagens de instrumentos, distribuição do ICIC, ICIC por porte e UF |
| `espacial.json` | Moran global (Queen, Rook, KNN), contagens LISA, robustez com pessoal ocupado, Moran do IEFC |
| `hipoteses.json` | H1–H10: situação, resultado, evidência numérica e nota |
| `validacao.json` | sensibilidade do IPEC, correlações de Spearman, variantes do ICIC, cobertura, motivo de não publicação do IPDC |
| `tipologia.json` | avaliação do k-means (silhueta, estabilidade), perfis e membros |
| `taxonomia.json` | COAOC: classes CNAE e ocupações CBO com camada, grupo, certeza e justificativa |
| `indicadores.json` | registro de indicadores (cópia de `config/indicators/registry.yaml`) |
| `fontes.json` | catálogo de fontes com situação testada e resumo das coletas (arquivos, bytes, data, hash) |
| `rais.json` | resultados da RAIS quando processada localmente; caso contrário, `disponivel: false` e o motivo |
