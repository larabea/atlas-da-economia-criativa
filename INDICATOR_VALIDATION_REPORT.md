# Relatório de validação dos indicadores

Protocolo em `docs/methodology/validation-protocol.md`. Versão em PDF gerada pelo pipeline: `reports/indicator-validation.pdf`. Os números abaixo vêm de `public/data/validacao.json`, `espacial.json`, `nacional.json` e `hipoteses.json` (execução de 2026-12-10).

## Situação por etapa

| Etapa | Situação |
|---|---|
| Validação computacional (fórmulas contra resultados conhecidos) | Realizada: 33 testes estatísticos aprovados |
| Robustez a limiares e a matrizes espaciais | Realizada |
| Sensibilidade classificatória (ISMC) | Realizada |
| Validade convergente e discriminante (correlações) | Realizada, exploratória |
| Validade de conteúdo (revisão por especialistas) | **Não realizada** |
| Validação externa (comparação com estudos independentes, sem reprodução) | **Não realizada** |

Sem as duas últimas etapas, nenhum indicador proposto pelo Atlas (categoria C) deve ser considerado cientificamente validado.

## Resultados

**IPEC (série 2022–2024), sensibilidade aos limiares.** Municípios com especialização em todos os anos válidos: 77 (QL ≥ 1, massa ≥ 20), 71 (QL ≥ 1, massa ≥ 50, padrão), 63 (QL ≥ 1, massa ≥ 100), e 32 no limiar mais exigente (QL ≥ 1,5, massa ≥ 100). A ordem se mantém e a contagem cai de forma monotônica: o indicador responde aos parâmetros como esperado, e o número absoluto depende deles.

**Moran global (log do QL de estabelecimentos R2, 2024, 5.570 municípios).** I = 0,240 (Queen), 0,239 (Rook) e 0,243 (KNN 6), pseudo p = 0,001 nas três matrizes. O resultado é estável entre matrizes. Na amostra de pessoal ocupado sem sigilo (758 municípios), o I não é significativo: essa amostra é esparsa e não sustenta inferência espacial.

**LISA (Queen, 9.999 permutações, FDR 5%).** 111 Alto-Alto, 56 Baixo-Baixo, 17 Alto-Baixo, 12 Baixo-Alto, 5.374 não significativos.

**ISMC.** A participação nacional do conjunto criativo varia de 0,74% (R1) a 2,71% (LIT) do pessoal ocupado em 2022; ISMC entre 72,9 e 73,6 de 2022 a 2024. As medidas de nível dependem fortemente da delimitação; as correlações de ranking entre universos para UFs ficam entre 0,84 e 0,995 (Spearman), ou seja, a ordenação é mais estável que o nível.

**ICIC, variantes.** Correlação de Spearman com a variante de 6 componentes: 0,929; com a variante "conselho ativo": 0,930.

**Validade convergente e discriminante (Spearman, 1.248 municípios com todas as medidas, inclusive captação SALIC).** ICIC × QL de estabelecimentos: 0,35; ICIC × IEFC: −0,04; IEFC × despesa cultural real per capita: 0,94. A amostra se restringe a municípios com projetos captados, o que a desloca para municípios maiores. A baixa correlação entre presença de instrumentos (ICIC) e esforço fiscal (IEFC) indica que medem dimensões distintas.

**Tipologia exploratória.** Silhuetas entre 0,21 e 0,24 para k de 3 a 6, com estabilidade (ARI) acima de 0,99. A estrutura de grupos é fraca; a tipologia serve para comparação entre pares, não como classificação.

## Hipóteses

| H | Situação | Resultado |
|---|---|---|
| H1 | testada | suportada: ICCT entre municípios de 4,95 a 5,06 (R2, 2022–2024) |
| H2 | testada | suportada: 20 municípios com menos de 100 mil habitantes com especialização persistente em 2017–2021 e 26 em 2022–2024 |
| H3 | não testada | bloqueada (RAIS) |
| H4 | exploratória | IRCC por UF publicado; teste formal pendente (estrutura setorial completa) |
| H5 | testada | inconclusiva: associação positiva com cobertura completa (estabelecimentos), nula na amostra sem sigilo |
| H6 | testada | suportada: HHI da captação entre UFs 1,13 vez o do emprego criativo |
| H7 | não testada | bloqueada (INEP, CAGED) |
| H8 | testada | suportada (ISMC) |
| H9 | não testada | bloqueada (RAIS, ANATEL) |
| H10 | testada | suportada: 1 de 166 municípios do decil superior do QL de estabelecimentos também está no decil superior de massa e de dinamismo |
