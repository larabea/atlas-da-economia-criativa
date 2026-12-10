# Atlas da Economia Criativa Brasileira

**Inteligência Econômica, Territorial, Produtiva e Institucional**

Plataforma aberta de pesquisa aplicada sobre a localização, a especialização, o dinamismo e as condições institucionais e de financiamento da economia criativa no Brasil, com módulo dedicado ao estado do Rio de Janeiro. Todos os números exibidos vêm de registros públicos oficiais processados por um pipeline reprodutível. Quando um dado não existe para um recorte, a plataforma informa: *Dado indisponível para este recorte territorial ou período.*

**Acesse:** https://larabea.github.io/atlas-da-economia-criativa/

Autoria: **Lara Beatriz de Carvalho Silva**. Licença do código: MIT. Os dados seguem as condições de uso das fontes oficiais (ver `docs/sources/`).

![Visão geral da plataforma: mapa municipal do quociente locacional de estabelecimentos criativos](docs/img/visao-geral.png)

## O que a plataforma oferece

- **18 páginas**: visão geral, atlas territorial, estrutura produtiva, trabalho e talentos, criatividade na indústria, dinâmicas territoriais, economia criativa fluminense, governança e instituições, financiamento, inovação e internacionalização, consumo e circulação, dinamismo e resiliência, laboratório de pesquisa, indicadores do Atlas, central de relatórios, biblioteca de dados, metodologia e sobre o projeto. Além delas, há uma ficha para cada um dos 5.570 municípios.
- **Classificação COAOC v1.0**: 46 classes CNAE 2.0 e 275 ocupações CBO 2002, organizadas em três universos aninhados (núcleo; núcleo + criatividade aplicada; ecossistema ampliado) e em um modo de comparação com a literatura. Todos os códigos foram validados contra as listas oficiais do IBGE e do MTE.
- **Indicadores**: tradicionais (quociente locacional, shift-share, HHI, Gini, Theil, Moran/LISA, VCR) e propostos pelo Atlas, cada um com ficha metodológica completa em `config/indicators/registry.yaml`.
- **Medidas de estabelecimentos**: o IBGE oculta por sigilo o pessoal ocupado em parte das combinações município × atividade, mas nunca o número de estabelecimentos. Por isso o Atlas publica também QL, diversificação e dinamismo calculados sobre estabelecimentos, com cobertura de todos os municípios.
- **Hipóteses H1 a H10** com testes reproduzíveis. As que dependem de dados não integrados aparecem como bloqueadas, com o motivo.
- **Exportações e relatórios**: cada gráfico, tabela e mapa pode ser baixado em CSV, XLSX, JSON, PNG e SVG. Há relatórios personalizados, que o navegador imprime em PDF, e dois relatórios gerados pelo pipeline: o relatório técnico inaugural e o relatório de validação dos indicadores.

## Situação dos dados nesta versão

| Fonte | Situação | Período publicado |
|---|---|---|
| IBGE/CEMPRE (SIDRA 9528, 9509, 6450, 1685) | Integrada | 2006–2021 (série A) e 2022–2024 (série B), nunca encadeadas |
| IBGE/MUNIC 2021 (cultura) | Integrada | 2021 |
| Tesouro Nacional/SICONFI (DCA Anexo I-E) | Integrada | 2022–2024 |
| MinC/SALIC (API pública) | Integrada, cobertura parcial | coortes 2020–2023 |
| IBGE (população, PIB municipal, malhas) e BCB/SGS 433 (IPCA) | Integradas | ver `public/data/meta.json` |
| MTE/RAIS | Código pronto e testado; **aguardando execução local** | microdados distribuídos apenas por FTP, inacessível no ambiente em que esta versão foi construída |
| MTE/Novo CAGED | Listagem de arquivos e painel do IVOC implementados; **processamento pendente** | idem |
| Comex Stat, INPI, INEP, ANCINE, POF, PNAD | Não integradas | ver `KNOWN_LIMITATIONS.md` |

Detalhes em `IMPLEMENTATION_STATUS.md`, `DATA_VALIDATION_REPORT.md` e `KNOWN_LIMITATIONS.md`.

## Como executar no computador (Windows, PowerShell)

Pré-requisitos gratuitos: [Python 3.11 ou superior](https://www.python.org/downloads/), [Node.js 20 ou superior](https://nodejs.org/), [Git](https://git-scm.com/) e [VS Code](https://code.visualstudio.com/).

```powershell
# 1. Obter o código
#    Opção A: descompacte atlas-da-economia-criativa.zip e entre na pasta
cd atlas-da-economia-criativa
#    Opção B: clonar o repositório
#    git clone https://github.com/larabea/atlas-da-economia-criativa.git
#    cd atlas-da-economia-criativa

# 2. Abrir a plataforma com os dados já publicados (public/data)
npm ci
npm run dev
# abra o endereço exibido no terminal, em geral http://localhost:5173/atlas-da-economia-criativa/

# 3. (Opcional) Reproduzir o pipeline de dados a partir das fontes oficiais
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
python -m pipeline tudo        # coleta (várias horas: respeita pausas entre requisições)
python -m pipeline publicar    # recalcula os indicadores e publica public/data
python -m pipeline relatorios  # gera os PDFs em reports/ e public/reports/
pytest                         # testes estatísticos, unitários, de integração e de qualidade dos dados
```

Se o PowerShell bloquear a ativação do ambiente virtual, execute uma vez `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

Em Linux ou macOS, troque `py` por `python3` e a ativação por `source .venv/bin/activate`.

### Processar a RAIS localmente

```powershell
python -m pipeline rais --anos 2023   # baixa por FTP, agrega em blocos e descarta os microdados
python -m pipeline publicar           # publica Trident, ITCI e IICC na página Criatividade na indústria
```

Requisitos de disco, tempo estimado e verificação estão no `DEPLOYMENT_GUIDE.md`. Para o Novo CAGED, `python -m pipeline caged --inicio 202401` lista os arquivos da competência; a reconciliação das movimentações está descrita em `docs/sources/novo-caged.md`.

## Comandos de desenvolvimento

| Comando | Função |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | build de produção em `dist/` |
| `npm run lint` / `npm run typecheck` | ESLint e verificação de tipos do TypeScript |
| `npm test` | testes unitários da interface (Vitest) |
| `npm run test:e2e` | testes ponta a ponta (Playwright, 6 resoluções; exige `npx playwright install chromium` na primeira vez) |
| `pytest` | testes Python |

Resultados da última execução em `TEST_REPORT.md`.

## Publicação gratuita no GitHub Pages

1. Crie um repositório público chamado `atlas-da-economia-criativa` e envie o código para a branch `main`.
2. Em *Settings → Pages*, escolha *Source: GitHub Actions*.
3. O workflow `.github/workflows/deploy.yml` publica o site a cada envio para `main`, ajustando o caminho base ao nome do repositório.
4. Para que a atualização automática de dados abra *pull requests*, habilite em *Settings → Actions → General* as opções *Read and write permissions* e *Allow GitHub Actions to create and approve pull requests*.

Site publicado: https://larabea.github.io/atlas-da-economia-criativa/

Passo a passo completo em `DEPLOYMENT_GUIDE.md`.

## Estrutura do repositório

```
pipeline/        coleta (connectors, ingestion), transformação, indicadores, análise espacial, publicação e relatórios
config/          taxonomias COAOC, registro de indicadores e registro de fontes
src/             aplicação React + TypeScript (páginas, componentes, mapas, gráficos)
public/data/     dados agregados publicados (JSON) consumidos pela interface
public/maps/     malhas municipais e estaduais simplificadas (TopoJSON)
data/processed/  camada gold (Parquet)
data/metadata/   registro de coletas e manifesto com hashes SHA-256
docs/            metodologia, matriz de interlocução, revisão de literatura, fontes, arquitetura, dicionário de dados
research/        hipóteses
tests/           statistical, unit, integration, data-quality, e2e
reports/         relatório técnico inaugural e relatório de validação (PDF)
```

`data/raw` e `data/interim` não são versionados (cerca de 2,5 GB); o pipeline os reconstrói.

## Documentação

| Documento | Conteúdo |
|---|---|
| `IMPLEMENTATION_STATUS.md` | o que está concluído, pendente ou não implementado |
| `DATA_VALIDATION_REPORT.md` | verificações de consistência e cobertura dos dados |
| `INDICATOR_VALIDATION_REPORT.md` | robustez, sensibilidade e situação das hipóteses |
| `METHODOLOGICAL_PROVENANCE.md` | origem de cada método e decisões operacionais |
| `TEST_REPORT.md` | testes executados e resultados |
| `KNOWN_LIMITATIONS.md` | limitações de dados, método e interface |
| `DEPLOYMENT_GUIDE.md` | publicação, RAIS local e atualização dos dados |
| `docs/research-gap-matrix.md` | matriz de interlocução com os estudos de referência, com páginas |
| `docs/data-dictionary/` | dicionário dos dados publicados |

## Interlocução científica e independência

O Atlas dialoga com quatro estudos, usados como referências e interlocutores, não como fonte de dados nem como objeto de reprodução:

FIRJAN. **Mapeamento da Indústria Criativa no Brasil**. Rio de Janeiro: Firjan, 2025.

FIRJAN. **Mapa Rio Soft Power**. Rio de Janeiro: Firjan, 2025.

FIRJAN SENAI SESI. **Economia criativa**: conceitos, debates e perspectivas. Relatório Técnico do Grupo de Trabalho da Indústria Criativa. Rio de Janeiro: Firjan SENAI SESI, 2026.

RAMALHO, P. V. L.; FIGUEIREDO, J. L. de. Análise da distribuição espacial da economia criativa no Brasil. **Geosul**, Florianópolis, v. 41, n. 97, p. 31-56, 2026.

O Atlas é um projeto independente. Não foi financiado, encomendado, aprovado nem validado pela Firjan ou por qualquer outra instituição citada, e não usa marcas de terceiros. A COAOC é uma proposta do Atlas e não reproduz a classificação de nenhum desses estudos. As contribuições estão classificadas em consolidadas na literatura, adaptadas e propostas pelo Atlas em `docs/original-contributions.md`.

## Uso de inteligência artificial

O código, o pipeline e a documentação foram desenvolvidos com assistência de ferramentas de inteligência artificial (Claude, da Anthropic), sob direção da autora, que é responsável pelas decisões de pesquisa e pelo conteúdo publicado. Nenhum número da plataforma foi gerado por IA: todos são calculados pelo pipeline a partir das fontes oficiais, e cada etapa pode ser reproduzida e auditada. Os textos analíticos automáticos da interface vêm de regras determinísticas (`src/utils/insights.ts`), sem modelo de linguagem.

## Privacidade e segurança

A plataforma não tem login, não coleta dados de visitantes e publica apenas dados agregados. Nenhuma credencial é necessária. CPF, CNPJ e dados de proponentes não são armazenados. Detalhes em `SECURITY.md`.

## Como citar

Ver `CITATION.cff`. Formato ABNT:

SILVA, Lara Beatriz de Carvalho. **Atlas da Economia Criativa Brasileira**: inteligência econômica, territorial, produtiva e institucional. Versão 1.0.0. [*S. l.*]: [*s. n.*], 2026. Software e base de dados. Disponível em: https://larabea.github.io/atlas-da-economia-criativa/. Acesso em: 10 dez. 2026.

## Referências principais

ANSELIN, L. Local indicators of spatial association: LISA. **Geographical Analysis**, v. 27, n. 2, p. 93-115, 1995.

BENJAMINI, Y.; HOCHBERG, Y. Controlling the false discovery rate: a practical and powerful approach to multiple testing. **Journal of the Royal Statistical Society**: Series B, v. 57, n. 1, p. 289-300, 1995.

DUNN, E. S. A statistical and analytical technique for regional analysis. **Papers of the Regional Science Association**, v. 6, p. 97-112, 1960.

HIGGS, P.; CUNNINGHAM, S.; BAKHSHI, H. **Beyond the creative industries**: mapping the creative economy in the United Kingdom. London: NESTA, 2008.

ISARD, W. **Methods of regional analysis**: an introduction to regional science. Cambridge: MIT Press, 1960.

MARKUSEN, A. et al. Defining the creative economy: industry and occupational approaches. **Economic Development Quarterly**, v. 22, n. 1, p. 24-45, 2008.

MORAN, P. A. P. Notes on continuous stochastic phenomena. **Biometrika**, v. 37, p. 17-23, 1950.

OECD; EUROPEAN UNION; JOINT RESEARCH CENTRE. **Handbook on constructing composite indicators**: methodology and user guide. Paris: OECD Publishing, 2008.

Lista completa em `docs/references.bib`.

## Licença

Código sob licença MIT (`LICENSE`). Contribuições: ver `CONTRIBUTING.md`.
