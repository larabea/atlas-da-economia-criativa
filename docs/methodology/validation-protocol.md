# Protocolo de validação dos indicadores

Executar cálculos corretamente não valida um indicador. Este protocolo separa as etapas e registra o estado de cada uma. Resultados quantitativos: `public/data/validacao.json` e `reports/indicator-validation.pdf`.

| Etapa | Procedimento | Estado v1.0 |
|---|---|---|
| Validação computacional | Exemplos matemáticos com resultado conhecido para cada fórmula (`tests/statistical/`) | Concluída: 33 testes estatísticos + 2 de pipeline |
| Validade de conteúdo | Componentes representam o conceito? Revisão por especialistas | **Pendente** — requer revisão externa (pares) |
| Validade de construto | Relações esperadas com outras medidas (H1–H10) | Parcial: H1, H2, H5, H6, H8, H10 testadas |
| Validade convergente | Correlações com medidas externas pertinentes (ICIC × IEFC; IDSC × QL) | Parcial: matriz de Spearman publicada |
| Validade discriminante | Dimensões distintas não medem o mesmo fenômeno (correlação < 0,7 entre indicadores de dimensões diferentes) | Parcial: matriz de Spearman publicada |
| Robustez | Limiares (IPEC: QL 1/1,25/1,5 × massa 20/50/100), classificações (ISMC), matrizes espaciais (Queen/Rook/KNN), variantes (ICIC-4/ICIC-6/conselho ativo) | Concluída para os indicadores publicados |
| Estabilidade | Mudança de posição entre anos e entre universos (Spearman de rankings de UF) | Parcial |
| Validação externa | Comparação com evidências independentes (ex.: Firjan 2025 para participações por UF) | **Pendente** — fontes usam vínculos RAIS, não pessoal ocupado CEMPRE |

Critérios de publicação: cobertura mínima declarada; ausência ≠ zero; composto apenas com todas as dimensões cobertas (IPDC não publicado).
