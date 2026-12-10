# Proveniência metodológica

Atlas da Economia Criativa Brasileira, versão metodológica 1.0.0.

Distinção obrigatória entre fonte dos dados, referência metodológica e autoria da análise. "Elaboração do Atlas" refere-se apenas ao processamento e à análise, nunca à origem de fórmulas, classificações ou métodos.

## Categoria A — consolidados na literatura

| Indicador | Origem | Uso no Atlas |
|---|---|---|
| Quociente locacional | Isard (1960); usado no tema por Ramalho e Figueiredo (2026, p. 38) | Especialização relativa municipal/UF, sobre pessoal ocupado e, para cobertura completa, sobre unidades locais (estabelecimentos) |
| Shift-share | Dunn (1960) | Decomposição por UF, classe a classe |
| HHI | Hirschman (1964) | Concentração; base do ICCT |
| Gini, curva de Lorenz | Gini (1912) | Concentração territorial (não desigualdade individual) |
| Theil-T | Theil (1967) | Implementado e testado |
| I de Moran, LISA | Moran (1950); Anselin (1995) | Autocorrelação espacial do QL de estabelecimentos; LISA com 9.999 permutações e FDR (Benjamini; Hochberg, 1995) |
| VCR | Balassa (1965) | Implementado; aplicação a bens criativos pendente |

## Categoria B — adaptados

| Indicador | Fórmula original | Fórmula adaptada | Justificativa | Consequências e limitações |
|---|---|---|---|---|
| IDSC | H = −Σ p ln p (Shannon, 1948) | −100 Σ p ln p / ln K, K fixo = 7 grupos | Comparabilidade entre territórios | Depende do agrupamento; versão de pessoal ocupado não é calculada com sigilo; versão de estabelecimentos tem cobertura completa |
| ICCT | HHI = Σ s² (Hirschman, 1964) | HHI_C / HHI_T no mesmo conjunto territorial | Normalizar pela concentração geral | Não é desigualdade individual; sensível ao número de territórios |
| IDFT | Distância de variação total ½ Σ|p − q| | 50 Σ|f − d| (0–100) | Escala intuitiva | Não é déficit absoluto; depende da harmonização formação × ocupação |

## Categoria C — propostos pelo Atlas (versão 1.0, sujeitos a validação)

IDRC, ITCI, IICC, IPEC, IRCC, IVOC (painel), ICIC, IEFC, IACF, IREC, ISMC, IPDC (não publicado). Para cada um, `config/indicators/registry.yaml` registra fundamentação, problema, definição operacional, fórmula, variáveis, fontes, interpretação, limitações, testes e versão; a revisão de medidas semelhantes está na coluna "referencia". As siglas são identificadores operacionais e **não** reivindicam ineditismo: várias fórmulas são razões simples (participações percentuais) cuja contribuição está na operacionalização e na articulação, não na matemática.

## Classificações

- COAOC v1.0: proposta do Atlas. Insumos conceituais: DCMS (1998; 2016), UNESCO (2009; 2025), UNCTAD (2008), Throsby (2008), Firjan (2025; 2026).
- Classificação de referência Firjan (2025): 4 áreas e 13 segmentos (p. 9). A correspondência código a código em `config/taxonomies/firjan_reference.csv` é **proposta pelo Atlas**; a lista oficial de códigos da Firjan não consta dos documentos consultados.
- Creative Trident: Higgs, Cunningham e Bakhshi (2008). Não atribuído ao Atlas.

## Procedimentos derivados dos estudos da Firjan

| Procedimento | Documento e página |
|---|---|
| Separação das séries antes e depois da quebra da RAIS em 2022 | Firjan (2025, p. 10, 67, 72) |
| Tratamento da gastronomia como caso fronteiriço | Firjan (2026, p. 47) |
| Exclusão de P&D da delimitação principal | Firjan (2026, p. 48) |
| Leitura de trabalhadores especializados/integrados/suporte | Firjan (2025, p. 55–56), a partir de Cunningham e Potts (2015) |

## Notas automáticas usadas pelo front-end e pelos relatórios

- "Fonte: [instituição/base]. Elaboração do Atlas da Economia Criativa Brasileira."
- "Metodologia: Quociente Locacional, conforme literatura de economia regional (Isard, 1960)."
- "Classificação de referência: Firjan (2025)." (somente no modo de comparação com a literatura)
- "Indicador operacional proposto pelo Atlas da Economia Criativa Brasileira, versão 1.0, sujeito a validação."
- "Indicador adaptado de metodologia de entropia de Shannon."

## Decisões operacionais desta versão

| Decisão | Motivo | Onde |
|---|---|---|
| Medidas de estabelecimentos (QL, IDSC, IDRC) ao lado das de pessoal ocupado | O CEMPRE desidentifica pessoal ocupado em 12,6% a 13,2% das células município × classe (2022–2024), mas nunca unidades locais | `pipeline/transformation/gold.py` |
| Especialização com sigilo contada só quando o limite inferior já atende aos limiares | Soma de classes divulgadas é limite inferior; o total municipal é divulgado | `ipec_municipal`; páginas e relatórios |
| IDRC de estabelecimentos exige 10 ou mais estabelecimentos no ano inicial | Taxas sobre bases muito pequenas são instáveis | `idrc_ul_municipal` |
| IRCC só com retração de pelo menos 1% | Com quedas menores o denominador se aproxima de zero | `export.py` |
| LISA com 9.999 permutações | Com 5.570 testes, a correção FDR exige p mínimos menores que os possíveis com 999 permutações | `spatial/moran.py` |
| PIB per capita com população do ano mais próximo do PIB | Não há população oficial para todos os anos | `export.py`, `meta.pib_pc_populacao_ano` |
