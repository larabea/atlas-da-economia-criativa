# Registro de alterações

Formato: [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Versionamento semântico.

## [1.0.0] — 2026-12-10

### Adicionado
- Pipeline reprodutível (bronze/silver/gold) para CEMPRE, MUNIC 2021, SICONFI, SALIC, população, PIB, malhas e IPCA, com manifesto de coletas e hashes.
- Classificação COAOC v1.0 (46 classes CNAE, 275 ocupações CBO), validada contra as listas oficiais.
- Registro de indicadores com fichas completas; cálculo de QL, shift-share, HHI, Gini, Theil, Moran/LISA, ICCT, IDSC, IDRC, IPEC, IRCC, ICIC, IEFC, IACF e ISMC.
- Medidas de estabelecimentos (unidades locais, sem sigilo) para cobertura municipal completa em QL, IDSC, IDRC, análise espacial e tipologia.
- Testes das hipóteses H1, H2, H4, H5, H6, H8 e H10; H3, H7 e H9 declaradas bloqueadas por dados.
- Aplicação React com 18 páginas, mapas MapLibre sem tiles externos, exportações e relatórios personalizados.
- Conectores e transformação da RAIS (Creative Trident, ITCI, IICC) testados com dados sintéticos isolados, e publicação automática quando a RAIS é processada localmente.
- Relatório técnico inaugural e relatório de validação (PDF).
- Workflows de validação, publicação no GitHub Pages e atualização de dados.
