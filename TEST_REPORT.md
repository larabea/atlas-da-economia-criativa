# Relatório de testes

Execução em 2026-12-10, no ambiente de construção (Linux, Python 3.13.18, Node.js 22.23.5). Somente testes efetivamente executados estão listados; o que não foi executado está indicado como tal.

## Resumo

| Conjunto | Comando | Resultado |
|---|---|---|
| Python: estatísticos, unitários, integração, qualidade dos dados | `pytest` | **52 aprovados**, 0 falhas |
| TypeScript | `npm run typecheck` | sem erros |
| ESLint | `npm run lint` | sem erros nem avisos |
| Unitários da interface (Vitest) | `npm test` | **13 aprovados**, 0 falhas |
| Build de produção (Vite) | `npm run build` | concluído |
| Ponta a ponta (Playwright, Chromium) | `npm run test:e2e` | **144 aprovados**, 0 falhas, em 6 resoluções |
| Lighthouse 12.8.2 | execução manual (ver abaixo) | resultados registrados abaixo |
| Workflows do GitHub Actions | — | **não executados** (o repositório ainda não existe no GitHub) |

## Python (52)

| Arquivo | Testes | O que cobre |
|---|---|---|
| `tests/statistical/test_indicators.py` | 29 | QL (manual, denominador zero, média ponderada igual a 1), shift-share (identidade), HHI, Gini, Lorenz, Theil, IDSC, VCR, IDRC (queda absoluta, base zero), ITCI/IICC, IPEC, IRCC, IVOC, ICIC (ausente ≠ 0, pesos), IEFC, IACF, IREC, IDFT, ICCT, ISMC, IPDC (agregações e cobertura mínima), normalização com limites fixos, deflação |
| `tests/statistical/test_spatial.py` | 4 | Moran com padrão conhecido, ilhas, LISA com FDR |
| `tests/unit/test_rais_pipeline.py` | 2 | 7z sintético → Trident e ITCI esperados; bloqueio de travessia de diretórios |
| `tests/integration/test_rais_publicacao.py` | 2 | publicação da RAIS com e sem resultados (dados sintéticos em diretório temporário) |
| `tests/data-quality/test_published_data.py` | 15 | JSON válido sem NaN, 5.570+ municípios e 27 UFs, universos aninhados, partes ≤ total, domínios dos indicadores, ausência ≠ zero, séries não misturadas, participação recalculada, identidade do shift-share, H1–H10 presentes, IPDC não publicado, ausência de CPF/CNPJ, metadados, registro completo, valores monetários |

Não há testes que acessem as fontes reais na suíte (o marcador `network` existe, sem testes associados); as coletas reais foram verificadas pelo próprio pipeline e estão em `DATA_VALIDATION_REPORT.md`.

## Vitest (13)

Proteção contra CSV injection, CSV com nota de fonte, formatação pt-BR e ausência explícita, mensagem padronizada de indisponibilidade, motor determinístico de análises, conversão de tabelas colunares, recusa de caminhos com travessia, sanitização das dicas do mapa.

## Playwright (144)

Resoluções: 1920×1080, 1440×900, 1366×768, 1280×800, 768×1024 e 390×844 (com toque e perfil móvel). Em cada uma:

- 19 rotas (todas as páginas e a ficha do município do Rio de Janeiro): título visível, sem estado de carregamento pendente, sem mensagem de erro, **sem erros de console ou de página** e **sem rolagem horizontal**;
- rota inexistente mostra a página 404;
- foco por teclado;
- filtros preservados na URL;
- link de salto leva o foco ao conteúdo sem trocar a rota;
- o mapa municipal desenha a malha (WebGL por SwiftShader).

Capturas de tela foram geradas para todas as páginas em todas as resoluções e inspecionadas visualmente; uma seleção está em `docs/img/capturas/`. Correções feitas a partir dessa inspeção: estouro horizontal em 390 px (cabeçalho das figuras e listas de definição), sobreposição de rótulos de eixo, legendas longas, rótulo do eixo do IDRC.

## Lighthouse 12.8.2 (Chromium 1255, build de produção servido localmente)

| Página | Perfil | Desempenho | Acessibilidade | Boas práticas | SEO | LCP | TBT |
|---|---|---|---|---|---|---|---|
| Visão geral | desktop | 89 | 100 | 100 | 100 | 1,6 s | 180 ms |
| Atlas territorial | desktop | 70 | 100 | 100 | 100 | 1,6 s | 610 ms |
| Economia criativa fluminense | desktop | 94 | 100 | 100 | 100 | 1,6 s | 10 ms |
| Metodologia | desktop | 96 | 100 | 100 | 100 | 1,4 s | 20 ms |
| Visão geral | móvel (simulação de rede lenta) | 43 | 100 | 100 | 100 | 8,5 s | 1.360 ms |

As notas de acessibilidade foram 92–95 na primeira medição; as falhas (atributos ARIA da busca e ordem de títulos) foram corrigidas e a medição repetida. O desempenho em perfil móvel é baixo por causa do painel municipal (cerca de 2 MB de JSON) e da biblioteca de mapas; está registrado em `KNOWN_LIMITATIONS.md`. As medições foram feitas em servidor local; no GitHub Pages os valores podem variar.

## Análise estática Python

`ruff check` aponta 10 avisos de estilo restantes (por exemplo, uso de `[0]` em vez de `next(...)`, `date.today()` sem fuso, chamadas `dict()`), sem erros. O aviso B023 (variável de laço em `lambda`) foi desativado em `gold.py` com justificativa: as funções são aplicadas imediatamente dentro do laço.
