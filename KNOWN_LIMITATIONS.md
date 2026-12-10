# Limitações conhecidas

## Dados

1. **RAIS e Novo CAGED não processados.** Os microdados são distribuídos apenas por FTP. O ambiente de construção desta versão só permitia saída HTTPS, e o FTP não pôde ser acessado. Ficam sem resultados: ocupações criativas, Creative Trident, ITCI, IICC, IREC (remuneração mediana por escolaridade, sexo e raça/cor), IVOC e as hipóteses H3, H7 e H9. O código está pronto e testado; ver `DEPLOYMENT_GUIDE.md` para executar localmente.
2. **Emprego formal apenas.** O CEMPRE cobre unidades locais com CNPJ. Informais, autônomos sem CNPJ e parte dos microempreendedores ficam fora.
3. **Sigilo estatístico.** De 12,6% a 13,2% das células município × classe de pessoal ocupado são desidentificadas (2022–2024). Somas municipais são limites inferiores, e apenas 758 municípios não têm sigilo no universo R2. Por isso o Atlas publica variantes de estabelecimentos (unidades locais, sem sigilo), que medem presença de unidades e não emprego.
4. **Quebra de série em 2022.** As séries do CEMPRE até 2021 e desde 2022 não são comparáveis. A série atual tem três anos, insuficiente para tendências robustas e para previsões, que não foram produzidas.
5. **SALIC.** A API pública é um serviço legado. As contagens por coorte (4.683 em 2020; 2.645 em 2021; 2.681 em 2022; 10.722 em 2023) não foram conciliadas com os painéis oficiais do MinC. A captação é atribuída ao município do proponente, não ao local de execução. Coortes recentes ainda estão em captação.
6. **SICONFI.** A função 13 (Cultura) depende da classificação contábil de cada município; repasses federais extraordinários ao setor inflam a despesa de anos específicos.
7. **MUNIC 2021.** Autodeclaração; mede existência formal de instrumentos, não funcionamento nem qualidade. É de 2021, enquanto o CEMPRE é de 2024.
8. **PIB per capita.** Para 2023, a população usada é a do Censo 2022 (ano mais próximo com dado oficial; empate resolvido pelo ano anterior).
9. **Fontes não integradas:** Comex Stat, INPI, INEP, ANCINE, POF e PNAD (`docs/sources/nao-integradas.md`). As páginas Inovação e Consumo documentam o que falta; a dimensão Ativos territoriais do MDCT não tem dados.

## Método

10. **Indicadores propostos não validados.** IDRC, IPEC, IRCC, ICIC, IEFC, IACF, ISMC e os demais da categoria C passaram por validação computacional e de robustez, mas não por revisão de especialistas nem validação externa.
11. **IPDC não publicado.** O índice composto exige cobertura das sete dimensões do MDCT; com três dimensões sem dados, publicá-lo seria enganoso.
12. **Associação não é causalidade.** Os modelos da H5 são cortes transversais com efeitos fixos de UF; não identificam efeito dos instrumentos institucionais. O resultado muda com a amostra (inconclusivo).
13. **IRCC instável com quedas pequenas.** Calculado só com retração de pelo menos 1%; ainda assim, valores muito altos aparecem onde a queda foi pequena e a recuperação grande.
14. **Tipologia fraca.** Silhuetas de 0,21 a 0,24; os grupos servem para comparação entre pares, não como classificação.
15. **COAOC.** As escolhas de fronteira (software, P&D, gastronomia, comércio de bens culturais) são discutíveis; o ISMC mostra que o nível das medidas depende delas. A correspondência com a classificação da Firjan é proposta do Atlas, e a correspondência com o marco UNESCO 2025 não foi feita.

## Interface

16. **Tradução parcial.** A interface tem português e inglês, mas os textos analíticos longos estão só em português.
17. **Desempenho em celulares.** O painel municipal (cerca de 2 MB de JSON) e a biblioteca de mapas pesam em redes lentas: o Lighthouse em perfil móvel simulado deu 43 de desempenho na página inicial (ver `TEST_REPORT.md`).
18. **Relatórios personalizados em PDF** são gerados pela impressão do navegador; o resultado varia um pouco entre navegadores.
