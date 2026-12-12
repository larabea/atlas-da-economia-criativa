<div align="center">

# Atlas da Economia Criativa Brasileira

**Inteligência econômica, territorial, produtiva e institucional sobre a economia criativa nos 5.570 municípios do Brasil**

[![Site](https://img.shields.io/badge/site-larabea.github.io-79B7A3?style=flat-square)](https://larabea.github.io/atlas-da-economia-criativa/)
[![Publicação](https://github.com/larabea/atlas-da-economia-criativa/actions/workflows/deploy.yml/badge.svg)](https://github.com/larabea/atlas-da-economia-criativa/actions/workflows/deploy.yml)
[![Validação](https://github.com/larabea/atlas-da-economia-criativa/actions/workflows/ci.yml/badge.svg)](https://github.com/larabea/atlas-da-economia-criativa/actions/workflows/ci.yml)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-6B91BF?style=flat-square)](LICENSE)

### [Acessar a plataforma →](https://larabea.github.io/atlas-da-economia-criativa/)

![Página inicial do Atlas: mapa municipal do quociente locacional de estabelecimentos criativos](docs/img/visao-geral.png)

</div>

## Sobre

O Atlas é uma plataforma aberta de pesquisa que responde a uma pergunta: **onde a economia criativa se concentra no Brasil, e em que condições ela se desenvolve?**

Ele cruza registros públicos oficiais do IBGE, do Tesouro Nacional e do Ministério da Cultura para mostrar, em cada município, quanto há de atividade criativa, se ela está crescendo, se há instituições de cultura e quanto dinheiro público chega ao setor. Há um módulo dedicado ao estado do Rio de Janeiro.

**Todos os números vêm de dados reais**, processados por um pipeline aberto e reprodutível. Nada é estimado sem método declarado, e nenhum dado ausente vira zero: quando falta informação, a plataforma diz *"Dado indisponível para este recorte territorial ou período."*

Autoria: **Lara Beatriz de Carvalho Silva**.

## Destaques dos dados

Resultados calculados pela plataforma (CEMPRE/IBGE, núcleo criativo + criatividade aplicada):

| | |
|---|---|
| **1,44 milhão** de pessoas ocupadas em atividades criativas em 2024 | **2,1%** do pessoal ocupado em empresas formais do país |
| **+12,6%** de crescimento entre 2022 e 2024 | contra +8,4% do total de ocupados |
| **102 municípios** especializados com massa crítica | **46** deles com menos de 100 mil habitantes |
| **111 aglomerações** de alta especialização (clusters Alto-Alto) | autocorrelação espacial significativa em todo o território |
| **59%** da captação da Lei de Incentivo vai para SP e RJ | que concentram 50% do emprego criativo |
| **R$ 15,3 bilhões** em despesa municipal com cultura em 2024 | 5.551 prefeituras declarantes (SICONFI) |

A metodologia de cada número está no site, em *Metodologia* e *Indicadores do Atlas*.

## O que você encontra na plataforma

| Área | Páginas |
|---|---|
| **Panorama** | Visão geral · Atlas territorial com mapa dos 5.570 municípios · Ficha de cada município |
| **Análises** | Estrutura produtiva · Trabalho e talentos · Criatividade na indústria · Dinâmicas territoriais · Economia criativa fluminense · Governança e instituições · Financiamento · Inovação e internacionalização · Consumo e circulação · Dinamismo e resiliência |
| **Pesquisa e método** | Laboratório de pesquisa (hipóteses H1–H10 e tipologia de municípios) · Indicadores do Atlas · Central de relatórios · Biblioteca de dados · Metodologia |
| **Projeto** | Sobre o projeto |

**Recursos em todas as páginas**

- **Mapas interativos** dos municípios, com busca, filtros e destaque por estado.
- **Proveniência em cada gráfico:** fonte, período, unidade, universo e selo indicando se o indicador é consolidado na literatura, adaptado ou proposto pelo Atlas.
- **Download de cada gráfico, tabela e mapa** em CSV, XLSX, JSON, PNG ou SVG.
- **Links compartilháveis:** os filtros escolhidos ficam no endereço da página.
- **Relatórios personalizados** (panorama nacional, estado, município, Rio de Janeiro e temas), prontos para imprimir em PDF, além do relatório técnico inaugural e do relatório de validação.
- **Português e inglês** na interface; funciona no computador, no tablet e no celular.

## Como o Atlas mede a economia criativa

**Classificação própria, a COAOC v1.0.** São 46 atividades econômicas (CNAE 2.0) e 275 ocupações (CBO 2002), organizadas em três universos que cabem um dentro do outro:

| Universo | Conteúdo |
|---|---|
| **R1 · Núcleo criativo** | atividades em que a criação é o produto: artes cênicas e criação artística, museus e bibliotecas, cinema, música, rádio e TV, edição de livros, jornais e revistas, design, fotografia, arquitetura e agências de publicidade (22 atividades) |
| **R2 · Núcleo + criatividade aplicada** | soma desenvolvimento de software, portais e conteúdo digital, demais serviços de publicidade, joalheria e bijuteria e outras edições (32 atividades) |
| **R3 · Ecossistema ampliado** | soma distribuição e exibição de cinema, impressão e reprodução, instrumentos musicais, comércio de livros e discos, ensino de arte e cultura e associações culturais (42 atividades) |
| **LIT · Comparação com a literatura** | delimitação ampliada, usada só para comparar com outros estudos |

Todos os códigos foram conferidos com as listas oficiais do IBGE e do Ministério do Trabalho.

**Indicadores**

- **Consolidados na literatura:** quociente locacional, shift-share, HHI, Gini, Theil, I de Moran e LISA, vantagem comparativa revelada.
- **Adaptados:** diversificação setorial criativa (IDSC), concentração territorial (ICCT), distância de forma territorial (IDFT).
- **Propostos pelo Atlas:** dinamismo relativo (IDRC), persistência da especialização (IPEC), recuperação após choque (IRCC), capacidades institucionais (ICIC), esforço fiscal cultural (IEFC), captação de financiamento (IACF), sensibilidade à delimitação (ISMC), além de ITCI, IICC, IREC e IVOC, que aguardam a RAIS.

Cada indicador tem ficha completa (fórmula, fonte, limitações, referências) em `config/indicators/registry.yaml`.

**Sigilo estatístico tratado com transparência.** O IBGE oculta o número de pessoas ocupadas quando há poucas empresas em uma atividade, o que afeta cerca de 13% das combinações município × atividade. O número de estabelecimentos nunca é ocultado. Por isso o Atlas publica também medidas calculadas sobre estabelecimentos, que cobrem todos os municípios, e indica nos gráficos quando um valor é limite inferior.

## Dados

| Fonte | O que traz | Período |
|---|---|---|
| IBGE · CEMPRE | pessoal ocupado, estabelecimentos e salários por atividade e município | 2006–2021 e 2022–2024 (séries nunca emendadas) |
| IBGE · MUNIC | órgão gestor, conselho, fundo e plano municipal de cultura | 2021 |
| Tesouro Nacional · SICONFI | despesa municipal na função Cultura | 2022–2024 |
| Ministério da Cultura · SALIC | projetos da Lei de Incentivo, valores aprovados e captados | coortes 2020–2023 |
| IBGE · População, PIB e malhas | denominadores e mapas | anos mais recentes disponíveis |
| Banco Central · IPCA | correção dos valores para preços de 2025 | série mensal |

**Próximas integrações:** RAIS e Novo CAGED (ocupações criativas, criativos na indústria, remuneração e rotatividade). O código já está pronto e testado; os microdados são distribuídos por FTP e devem ser processados localmente (`DEPLOYMENT_GUIDE.md`). Comex Stat, INPI, INEP e ANCINE estão no planejamento. Detalhes em `IMPLEMENTATION_STATUS.md` e `KNOWN_LIMITATIONS.md`.

## Qualidade e reprodutibilidade

- **Pipeline aberto** em Python, em camadas (bruto → intermediário → final), com registro de cada arquivo baixado e hash SHA-256 (`data/metadata/`).
- **Testes automatizados:** 52 testes em Python (fórmulas estatísticas, integração e qualidade dos dados publicados), 13 testes da interface e 144 testes ponta a ponta em 6 tamanhos de tela. Resultados em `TEST_REPORT.md`.
- **Validação dos dados e dos indicadores:** somas municipais conferidas com os totais nacionais, robustez a limiares e a matrizes espaciais, sensibilidade à classificação. Ver `DATA_VALIDATION_REPORT.md` e `INDICATOR_VALIDATION_REPORT.md`.
- **Acessibilidade:** nota 100 no Lighthouse nas páginas medidas; navegação completa por teclado.
- **Atualização automática:** GitHub Actions valida o código a cada envio, publica o site e propõe atualizações mensais e anuais dos dados.

## Executar no seu computador

Pré-requisitos gratuitos: [Python 3.11+](https://www.python.org/downloads/), [Node.js 20+](https://nodejs.org/), [Git](https://git-scm.com/) e, de preferência, [VS Code](https://code.visualstudio.com/).

**Só a plataforma** (com os dados já publicados):

```powershell
git clone https://github.com/larabea/atlas-da-economia-criativa.git
cd atlas-da-economia-criativa
npm ci
npm run dev
```

Abra o endereço exibido no terminal (em geral `http://localhost:5173/atlas-da-economia-criativa/`).

**Reproduzir os dados a partir das fontes oficiais:**

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
python -m pipeline tudo         # coleta; leva algumas horas porque respeita pausas entre requisições
python -m pipeline publicar     # recalcula os indicadores e atualiza public/data
python -m pipeline relatorios   # gera os PDFs dos relatórios
pytest                          # roda os testes
```

**Processar a RAIS** (exige rede que permita FTP):

```powershell
python -m pipeline rais --anos 2023
python -m pipeline publicar
```

No Linux ou macOS, use `python3` no lugar de `py` e `source .venv/bin/activate` para ativar o ambiente. Se o PowerShell bloquear a ativação, rode uma vez `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

<details>
<summary>Comandos de desenvolvimento</summary>

| Comando | Função |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | build de produção em `dist/` |
| `npm run lint` · `npm run typecheck` | ESLint e TypeScript |
| `npm test` | testes da interface (Vitest) |
| `npm run test:e2e` | testes ponta a ponta (Playwright; na primeira vez, `npx playwright install chromium`) |
| `pytest` | testes Python |

</details>

<details>
<summary>Estrutura do repositório</summary>

```
pipeline/        coleta, transformação, indicadores, análise espacial, publicação e relatórios
config/          classificação COAOC, registro de indicadores e de fontes
src/             aplicação React + TypeScript (páginas, mapas, gráficos)
public/data/     dados publicados consumidos pela plataforma
public/maps/     malhas municipais e estaduais
data/processed/  tabelas finais (Parquet)
data/metadata/   registro de coletas com hashes
docs/            metodologia, literatura, fontes, arquitetura, dicionário de dados
research/        hipóteses de pesquisa
tests/           testes estatísticos, unitários, de integração, de dados e ponta a ponta
reports/         relatórios em PDF
```

Os dados brutos (`data/raw`, `data/interim`, cerca de 2,5 GB) não ficam no repositório; o pipeline os reconstrói.

</details>

<details>
<summary>Documentação completa</summary>

| Documento | Conteúdo |
|---|---|
| `IMPLEMENTATION_STATUS.md` | o que está pronto e o que está pendente |
| `DATA_VALIDATION_REPORT.md` | consistência e cobertura dos dados |
| `INDICATOR_VALIDATION_REPORT.md` | validação dos indicadores e resultado das hipóteses |
| `METHODOLOGICAL_PROVENANCE.md` | origem de cada método e decisões tomadas |
| `KNOWN_LIMITATIONS.md` | limitações conhecidas |
| `TEST_REPORT.md` | testes executados |
| `DEPLOYMENT_GUIDE.md` | publicação, RAIS local e atualização dos dados |
| `docs/research-gap-matrix.md` | diálogo com os estudos de referência, com páginas |
| `docs/data-dictionary/` | dicionário dos dados publicados |

</details>

## Diálogo científico e independência

O Atlas dialoga com quatro estudos, tratados como referências e interlocutores, e não como fonte de dados nem objeto de reprodução:

FIRJAN. **Mapeamento da Indústria Criativa no Brasil**. Rio de Janeiro: Firjan, 2025.

FIRJAN. **Mapa Rio Soft Power**. Rio de Janeiro: Firjan, 2025.

FIRJAN SENAI SESI. **Economia criativa**: conceitos, debates e perspectivas. Relatório Técnico do Grupo de Trabalho da Indústria Criativa. Rio de Janeiro: Firjan SENAI SESI, 2026.

RAMALHO, P. V. L.; FIGUEIREDO, J. L. de. Análise da distribuição espacial da economia criativa no Brasil. **Geosul**, Florianópolis, v. 41, n. 97, p. 31-56, 2026.

O Atlas é um projeto independente: não foi financiado, encomendado, aprovado nem validado pela Firjan ou por qualquer outra instituição citada, e não usa marcas de terceiros. A COAOC e os indicadores propostos são do Atlas; o que vem de outros autores está citado com página em `METHODOLOGICAL_PROVENANCE.md` e `docs/original-contributions.md`.

## Uso de inteligência artificial

O código, o pipeline e a documentação foram desenvolvidos com assistência de inteligência artificial (Claude, da Anthropic), sob direção da autora, que é responsável pelas decisões de pesquisa e pelo conteúdo publicado. **Nenhum número foi gerado por IA:** todos são calculados pelo pipeline a partir das fontes oficiais. Os textos analíticos automáticos da plataforma seguem regras fixas (`src/utils/insights.ts`), sem modelo de linguagem.

## Privacidade

Sem login, sem coleta de dados de visitantes, sem credenciais. A plataforma publica apenas dados agregados; CPF, CNPJ e dados de proponentes não são armazenados. Ver `SECURITY.md`.

## Como citar

SILVA, Lara Beatriz de Carvalho. **Atlas da Economia Criativa Brasileira**: inteligência econômica, territorial, produtiva e institucional. Versão 1.0.0. [*S. l.*]: [*s. n.*], 2026. Software e base de dados. Disponível em: https://larabea.github.io/atlas-da-economia-criativa/. Acesso em: 12 dez. 2026.

Metadados de citação em `CITATION.cff`.
## Licença

Código sob licença [MIT](LICENSE). Os dados seguem as condições de uso das fontes oficiais (`docs/sources/`). Contribuições são bem-vindas: veja `CONTRIBUTING.md`.
