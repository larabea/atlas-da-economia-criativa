# Situação da implementação

Versão 1.0.0, 2026-12-10. Legenda: **Concluído** (implementado, executado com dados reais e testado); **Implementado, aguardando dados** (código e testes prontos; a fonte não pôde ser acessada neste ambiente); **Não implementado**.

## Dados e pipeline

| Item | Situação | Observação |
|---|---|---|
| Arquitetura bronze/silver/gold, cache, log JSONL, manifesto com SHA-256 | Concluído | `data/metadata/` |
| CEMPRE municipal por classe (2017–2021; 2022–2024) e nacional/UF (2006–2024) | Concluído | 415 arquivos SIDRA |
| MUNIC 2021, cultura | Concluído | |
| SICONFI DCA I-E, 5.570 municípios, 2022–2024 | Concluído | |
| SALIC, coortes 2020–2023 | Concluído, cobertura parcial | ver `docs/sources/salic.md` |
| População, PIB municipal, malhas, IPCA, CBO, CNAE | Concluído | |
| RAIS (vínculos): conector FTP, leitura em blocos, Trident, ITCI, IICC, publicação | Implementado, aguardando dados | FTP inacessível; testes com dados sintéticos isolados |
| Novo CAGED: listagem FTP e painel do IVOC | Implementado parcialmente, aguardando dados | reconciliação MOV/FOR/EXC documentada, não codificada |
| Comex Stat, INPI, INEP, ANCINE, POF, PNAD | Não implementado | `docs/sources/nao-integradas.md` |

## Ciência e método

| Item | Situação |
|---|---|
| Matriz de interlocução com os 4 estudos (25 linhas, páginas conferidas) | Concluído |
| Revisão de literatura, referências (`references.bib`) | Concluído |
| MDCT (7 dimensões) | Concluído como modelo conceitual; 3 dimensões sem dados integrados |
| COAOC v1.0: 46 classes CNAE, 275 ocupações CBO, validadas contra listas oficiais | Concluído |
| Registro de indicadores (22 fichas) | Concluído |
| Indicadores calculados com dados reais: QL, shift-share, HHI, Gini, Lorenz, Moran/LISA, ICCT, IDSC, IDRC, IPEC, IRCC, ICIC, IEFC, IACF, ISMC | Concluído |
| Theil-T, VCR | Implementados e testados; sem aplicação publicada (VCR depende do Comex) |
| ITCI, IICC, IREC, IVOC, IDFT | Implementados e testados; aguardando RAIS/CAGED/INEP |
| IPDC (composto) | Não publicado por decisão metodológica: cobertura insuficiente |
| Hipóteses: H1, H2, H4, H5, H6, H8, H10 testadas; H3, H7, H9 bloqueadas | Concluído |
| Tipologia exploratória (k-means com silhueta e estabilidade) | Concluído |
| Previsões (ETS, SARIMA) | Não produzidas: séries insuficientes (declarado na página Resiliência) |

## Interface

| Item | Situação |
|---|---|
| 18 páginas + ficha municipal + relatório imprimível + 404 | Concluído |
| Mapas MapLibre com malha IBGE local (sem tiles externos) | Concluído |
| Exportações CSV, XLSX, JSON, PNG, SVG por figura | Concluído |
| Central de relatórios: relatórios personalizados (PDF via impressão do navegador) e PDFs pré-gerados | Concluído |
| Português e inglês (interface); conteúdo analítico em português | Parcial: textos longos das páginas não foram traduzidos |
| Estado de filtros na URL, busca de municípios e indicadores, navegação por teclado | Concluído |

## Engenharia

| Item | Situação |
|---|---|
| Testes Python (52), Vitest (13), Playwright (144 em 6 resoluções) | Concluído; ver `TEST_REPORT.md` |
| ESLint e TypeScript sem erros | Concluído |
| Workflows: validação, publicação no Pages, atualização mensal/anual/manual | Escritos; **não executados no GitHub** (o repositório ainda não foi criado) |
| Publicação no GitHub Pages | Pendente: depende da autora criar o repositório |
