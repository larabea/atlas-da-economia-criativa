# Atlas da Economia Criativa Brasileira

**Inteligência Econômica, Territorial, Produtiva e Institucional**

Plataforma aberta de pesquisa aplicada sobre a localização, a especialização, o dinamismo e as condições institucionais e de financiamento da economia criativa no Brasil, com módulo dedicado ao estado do Rio de Janeiro. Todos os números exibidos vêm de registros públicos oficiais processados por um pipeline reprodutível. Quando um dado não existe para um recorte, a plataforma informa: *Dado indisponível para este recorte territorial ou período.*

Autoria: **Lara Beatriz de Carvalho Silva**. Licença do código: MIT. Os dados seguem as licenças das fontes (ver `docs/sources/`).

![Visão geral da plataforma: mapa municipal do quociente locacional de estabelecimentos criativos](docs/img/visao-geral.png)

## O que a plataforma oferece

- 18 páginas e uma ficha para cada município: visão geral, atlas territorial com 5.570 municípios, estrutura produtiva, trabalho, criatividade na indústria, dinâmicas territoriais, módulo fluminense, governança, financiamento, inovação, consumo, resiliência, laboratório de pesquisa, indicadores, central de relatórios, biblioteca de dados, metodologia e sobre.
- Classificação COAOC v1.0: 46 classes CNAE 2.0 e 275 ocupações CBO 2002 em três universos aninhados (núcleo, núcleo + criatividade aplicada, ecossistema) e um modo de comparação com a literatura. Todos os códigos foram validados contra as listas oficiais.
- Indicadores tradicionais (quociente locacional, shift-share, HHI, Gini, Theil, Moran/LISA, VCR) e indicadores propostos pelo Atlas, com ficha metodológica completa em `config/indicators/registry.yaml`.
- Hipóteses H1 a H10 com testes reproduzíveis; as que dependem de dados não integrados aparecem como bloqueadas, com o motivo.
- Exportação de cada gráfico, tabela e mapa em CSV, XLSX, JSON, PNG e SVG; relatórios personalizados imprimíveis em PDF pelo navegador; relatório técnico inaugural e relatório de validação gerados pelo pipeline.

## Situação dos dados nesta versão

| Fonte | Situação | Período publicado |
|---|---|---|
| IBGE/CEMPRE (SIDRA 9528, 9509, 6450, 1685) | Integrada | 2006–2021 (série A) e 2022–2024 (série B), nunca encadeadas |
| IBGE/MUNIC 2021 (cultura) | Integrada | 2021 |
| Tesouro Nacional/SICONFI (DCA Anexo I-E) | Integrada | 2022–2024 |
| MinC/SALIC (API pública) | Integrada, cobertura parcial | coortes 2020–2023 |
| IBGE (população, PIB municipal, malhas), BCB/SGS 433 (IPCA) | Integradas | ver `public/data/meta.json` |
| MTE/RAIS e Novo CAGED | Código pronto e testado; **aguardando execução local** | os microdados são distribuídos apenas por FTP, inacessível no ambiente onde esta versão foi construída |
| Comex Stat, INPI, INEP, ANCINE, POF, PNAD | Não integradas | ver `KNOWN_LIMITATIONS.md` |

Detalhes: `IMPLEMENTATION_STATUS.md`, `DATA_VALIDATION_REPORT.md` e `KNOWN_LIMITATIONS.md`.

## Como executar no computador (Windows, PowerShell)

Pré-requisitos gratuitos: [Python 3.11 ou superior](https://www.python.org/downloads/), [Node.js 20 ou superior](https://nodejs.org/), [Git](https://git-scm.com/) e o [VS Code](https://code.visualstudio.com/).

```powershell
# 1. Obter o código
git clone https://github.com/<seu-usuario>/atlas-da-economia-criativa.git
cd atlas-da-economia-criativa

# 2. Abrir a plataforma com os dados já publicados (public/data)
npm ci
npm run dev
# abra o endereço exibido, por exemplo http://localhost:5173/atlas-da-economia-criativa/

# 3. (Opcional) Reproduzir o pipeline de dados a partir das fontes oficiais
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
python -m pipeline tudo        # coleta (várias horas: respeita pausas entre requisições)
python -m pipeline publicar    # recalcula indicadores e publica public/data
python -m pipeline relatorios  # gera os PDFs em reports/ e public/reports/
pytest                         # testes estatísticos, unitários e de qualidade dos dados
```

Se o PowerShell bloquear a ativação do ambiente virtual, execute uma vez `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

Em Linux ou macOS, troque `py` por `python3` e a ativação por `source .venv/bin/activate`.

### Processar a RAIS e o Novo CAGED localmente

```powershell
python -m pipeline rais --anos 2023          # baixa por FTP, agrega em blocos e descarta microdados
python -m pipeline publicar                   # publica Trident, ITCI e IICC na página Criatividade na indústria
```

Passo a passo, requisitos de disco e verificação em `DEPLOYMENT_GUIDE.md`.

## Comandos de desenvolvimento

| Comando | Função |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | build de produção em `dist/` |
| `npm run lint` / `npm run typecheck` | ESLint e TypeScript |
| `npm test` | testes unitários (Vitest) |
| `npm run test:e2e` | testes ponta a ponta (Playwright, 6 resoluções) |
| `pytest` | testes Python |

## Publicação gratuita no GitHub Pages

1. Crie um repositório público chamado `atlas-da-economia-criativa` e envie o código.
2. Em *Settings → Pages*, escolha *Source: GitHub Actions*.
3. O workflow `.github/workflows/deploy.yml` publica a cada envio para `main`, ajustando o caminho base ao nome do repositório.

Nenhum endereço de publicação é informado aqui porque o site ainda não foi publicado pela autora.

## Estrutura do repositório

```
pipeline/        coleta (connectors, ingestion), transformação, indicadores, análise espacial, publicação e relatórios
config/          taxonomias COAOC, registro de indicadores e de fontes
src/             aplicação React + TypeScript (páginas, componentes, mapas, gráficos)
public/data/     dados agregados publicados (JSON) consumidos pela interface
public/maps/     malhas municipais e estaduais simplificadas (TopoJSON)
data/processed/  camada gold (Parquet); data/metadata: manifesto de coletas com hashes
docs/            metodologia, matriz de lacunas, revisão de literatura, fontes, arquitetura, dicionário de dados
research/        hipóteses
tests/           statistical, unit, integration, data-quality, e2e
reports/         relatório técnico inaugural e relatório de validação (PDF)
```

`data/raw` e `data/interim` não são versionados (cerca de 2,5 GB); o pipeline os reconstrói.

## Interlocução científica e independência

O Atlas dialoga com quatro estudos, usados como referências e interlocutores, não como fonte de dados nem como objeto de reprodução:

- FIRJAN. *Mapeamento da Indústria Criativa no Brasil*. Rio de Janeiro: Firjan, 2025.
- FIRJAN. *Mapa Rio Soft Power*. Rio de Janeiro: Firjan, 2025.
- FIRJAN SENAI SESI. *Economia criativa: conceitos, debates e perspectivas*. Relatório Técnico do Grupo de Trabalho da Indústria Criativa. Rio de Janeiro, 2026.
- RAMALHO, P. V. L.; FIGUEIREDO, J. L. de. Análise da distribuição espacial da economia criativa no Brasil. *Geosul*, Florianópolis, v. 41, n. 97, p. 31-56, 2026.

O Atlas é um projeto independente. Não foi financiado, encomendado, aprovado nem validado pela Firjan ou por qualquer instituição citada. Não usa marcas de terceiros. A COAOC é uma proposta do Atlas e não reproduz a classificação de nenhum desses estudos. A matriz de interlocução, com páginas, está em `docs/research-gap-matrix.md`; as contribuições são classificadas em consolidadas, adaptadas e propostas em `docs/original-contributions.md`.

## Uso de inteligência artificial

O código, o pipeline e a documentação foram desenvolvidos com assistência de ferramentas de inteligência artificial (Claude, da Anthropic), sob direção da autora, que é responsável pelas decisões de pesquisa e pelo conteúdo publicado. Nenhum número da plataforma foi gerado por IA: todos são calculados pelo pipeline a partir das fontes oficiais, e cada etapa pode ser reproduzida e auditada. Os textos analíticos automáticos da interface vêm de regras determinísticas (`src/utils/insights.ts`), sem modelo de linguagem.

## Como citar

Ver `CITATION.cff`. Formato ABNT:

SILVA, Lara Beatriz de Carvalho. **Atlas da Economia Criativa Brasileira**: inteligência econômica, territorial, produtiva e institucional. Versão 1.0.0. 2026. Software e base de dados.

## Referências principais

ANSELIN, L. Local indicators of spatial association: LISA. **Geographical Analysis**, v. 27, n. 2, p. 93-115, 1995.

DUNN, E. S. A statistical and analytical technique for regional analysis. **Papers of the Regional Science Association**, v. 6, p. 97-112, 1960.

HIGGS, P.; CUNNINGHAM, S.; BAKHSHI, H. **Beyond the creative industries**: mapping the creative economy in the United Kingdom. London: NESTA, 2008.

ISARD, W. **Methods of regional analysis**: an introduction to regional science. Cambridge: MIT Press, 1960.

MARKUSEN, A. et al. Defining the creative economy: industry and occupational approaches. **Economic Development Quarterly**, v. 22, n. 1, p. 24-45, 2008.

OECD; EUROPEAN UNION; JOINT RESEARCH CENTRE. **Handbook on constructing composite indicators**: methodology and user guide. Paris: OECD Publishing, 2008.

Lista completa em `docs/references.bib`.
