# Hipóteses de pesquisa (pré-registradas na especificação; não ajustadas aos resultados)

Proposições teóricas abaixo; resultados empíricos em `public/data/hipoteses.json` (gerado pelo pipeline). Unidade de análise padrão: município (código IBGE).

| H | Proposição | Variável dependente | Explicativas | Controles | Fonte | Estratégia | Pressupostos | Critério de avaliação | Limitações |
|---|---|---|---|---|---|---|---|---|---|
| H1 | Atividades criativas são mais concentradas territorialmente que o emprego total | ICCT | — | Mesmo conjunto territorial | CEMPRE | Razão de HHIs por ano e universo | Somas comparáveis | ICCT > 1 em todos os anos/universos | Sigilo (limite inferior) |
| H2 | Municípios pequenos e médios podem ter especializações persistentes | IPEC | Porte | — | CEMPRE | Contagem de IPEC = 100 por porte | Anos válidos sem sigilo | Existência de casos < 100 mil hab. | Amostra sem sigilo |
| H3 | Intensidade criativa na indústria varia com a estrutura produtiva | ITCI/IICC | Composição industrial | Porte | RAIS | Regressão/painel | CBO como proxy | Coeficientes significativos | **Não testada (RAIS)** |
| H4 | Estruturas diversificadas têm recuperação distinta após retração | IRCC | IDSC | — | CEMPRE série A | Associação (UF, n = 27) | Evento 2020 | Correlação | Pequeno n; diversificação total requer RAIS |
| H5 | Instrumentos institucionais associam-se ao dinamismo/especialização criativa | Participação R2 | ICIC, IEFC | log pop., log PIB pc, EF de UF | MUNIC, SICONFI, CEMPRE | MQO, EP robustos HC1 | Corte transversal | p < 0,05 | Associação, não causalidade; seleção por sigilo |
| H6 | Financiamento é mais concentrado que o emprego criativo | HHI captação/HHI emprego | — | Mesmo conjunto (UFs) | SALIC, CEMPRE | Razão | UF do proponente | Razão > 1 | Proponente ≠ local de realização |
| H7 | Oferta educacional e demanda ocupacional divergem | IDFT | — | — | INEP, CAGED | Distância de distribuições | Harmonização | — | **Não testada** |
| H8 | Escolhas classificatórias alteram a mensuração | ISMC | Universo | — | CEMPRE | Amplitude entre universos | Universos admissíveis | ISMC > 20 | Não é IC |
| H9 | Infraestrutura digital e competências associam-se a segmentos intensivos em conhecimento | — | ANATEL, RAIS | — | — | — | — | — | **Não testada** |
| H10 | Especialização, massa e dinamismo não coincidem | Coincidência no decil superior | QL, massa, IDRC | — | CEMPRE | Spearman; interseção de decis | Municípios sem sigilo | Interseção < 50% do decil de QL | Janela curta |
