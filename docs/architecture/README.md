# Arquitetura

## Visão geral

```
Fontes oficiais (HTTPS/FTP)                 Pipeline Python                              Site estático
──────────────────────────                  ───────────────                              ─────────────
IBGE SIDRA / Localidades / Malhas ─┐
IBGE MUNIC (xlsx)                  │   connectors/  ──►  data/raw (bronze, cache + log JSONL)
Tesouro SICONFI (API)              ├─► ingestion/   ──►  data/interim (silver, Parquet por fonte/ano)
MinC SALIC (API)                   │   transformation/gold.py ──► data/processed (gold, Parquet)
BCB SGS / MTE CBO                  │   indicators/core.py, spatial/moran.py
MTE RAIS / CAGED (FTP, local)     ─┘   publishing/export.py ──► public/data/*.json, public/maps/*.topo.json
                                       reporting/technical_report.py ──► reports/*.pdf
                                                                                        React + Vite (HashRouter)
                                                                                        ECharts (SVG), MapLibre (sem tiles)
                                                                                        GitHub Pages
```

## Princípios

- **Reprodutibilidade:** cada arquivo baixado é registrado em `data/metadata/downloads.jsonl` (URL, parâmetros, data, tamanho, SHA-256). `data/metadata/source_manifest.json` consolida por fonte com um hash do conjunto.
- **Cache idempotente:** o conector não baixa novamente um arquivo já presente, salvo `refresh=True`. Caminhos são validados (`safe_relpath`).
- **Cortesia com servidores públicos:** pausas configuráveis (`ATLAS_IBGE_PAUSE`), identificação honesta no User-Agent, novas tentativas com espera exponencial apenas para erros transitórios (429/5xx). Proteções anti-robô não são contornadas.
- **Ausência explícita:** células `X` (sigilo) viram ausentes; `-` vira zero, conforme convenção do IBGE. A interface exibe ausência como texto, nunca como zero.
- **Sem backend:** a interface consome JSON estático. Tabelas grandes usam formato colunar (`{cols, rows}`), e dados por UF são carregados sob demanda (`public/data/uf/{cod}.json`).

## Módulos Python

| Módulo | Responsabilidade |
|---|---|
| `pipeline/config.py` | caminhos das camadas, User-Agent, versão metodológica |
| `pipeline/http.py` | cliente HTTP com novas tentativas, cache, log e manifesto |
| `pipeline/connectors/ibge.py` | localidades, malhas, SIDRA, metadados de agregados, CNAE |
| `pipeline/connectors/mte.py` | CBO, RAIS e Novo CAGED (FTP), leitura em blocos de arquivos 7z |
| `pipeline/connectors/finance.py` | IPCA/deflator, SICONFI DCA I-E, SALIC |
| `pipeline/ingestion/*_job.py` | tarefas de coleta por fonte e ano |
| `pipeline/transformation/gold.py` | agregação por universo COAOC, QL, IDSC, IDRC, IPEC, governança, finanças |
| `pipeline/transformation/rais.py` | agregação da RAIS, Creative Trident, ITCI, IICC |
| `pipeline/indicators/core.py` | fórmulas puras e testadas |
| `pipeline/spatial/moran.py` | matrizes de vizinhança, Moran global, LISA com FDR |
| `pipeline/publishing/export.py` | painel municipal, hipóteses, validação, tipologia, JSON e TopoJSON |
| `pipeline/reporting/technical_report.py` | PDFs do relatório inaugural e de validação |

## Interface

| Pasta | Conteúdo |
|---|---|
| `src/layouts/Shell.tsx` | navegação lateral, busca de municípios e indicadores, idioma, migalhas |
| `src/pages/` | 18 páginas analíticas, ficha municipal, relatório imprimível e 404 |
| `src/components/Figure.tsx` | moldura de figura com fonte, período, unidade, universo, classificação, proveniência e exportações |
| `src/maps/ChoroplethMap.tsx` | mapa coroplético MapLibre com malha IBGE local |
| `src/charts/EChart.tsx` | tema visual e exportação PNG/SVG |
| `src/utils/` | formatação pt-BR, exportações seguras, motor determinístico de análises, métricas |

Estado de filtros fica na URL (`useParam`), o que torna toda visualização compartilhável.
