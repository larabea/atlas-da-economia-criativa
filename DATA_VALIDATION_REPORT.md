# Relatório de validação dos dados

Coleta e processamento em 2026-12-10. Todas as verificações abaixo foram executadas sobre os dados reais coletados; as automatizadas estão em `tests/data-quality/test_published_data.py`.

## 1. Coletas

| Fonte (id no manifesto) | Arquivos | Volume | Janela da coleta (UTC) |
|---|---|---|---|
| ibge_sidra | 415 | 991,5 MB | 2026-12-10 11:07–11:42 |
| siconfi | 16.711 | 1.021,5 MB | 11:01–11:58 |
| salic | 209 | 531,2 MB | 11:11–12:05 |
| ibge_munic | 1 | 18,8 MB | 11:02 |
| ibge_cnae | 2 | 4,4 MB | 11:05 |
| ibge_malhas | 2 | 3,7 MB | 11:11–11:12 |
| ibge_localidades | 1 | 2,4 MB | 11:11 |
| ibge_agregados | 5 | 0,2 MB | 11:03–11:12 |
| mte_cbo | 6 | 0,5 MB | 11:02 |
| bcb_sgs | 1 | < 0,1 MB | 11:12 |

Cada arquivo tem URL, parâmetros, data e SHA-256 em `data/metadata/downloads.jsonl`. Parte dos registros anteriores à reorganização do log foi reconstruída a partir dos arquivos em disco (campo `url` nulo e nota "reconstruído do disco"); os hashes são dos arquivos efetivamente usados.

## 2. Consistência interna do CEMPRE

| Verificação | Resultado |
|---|---|
| Soma municipal de unidades locais do universo R2 = valor nacional | Igual em 2022 (383.056) e 2024 (485.141) |
| Soma municipal do pessoal ocupado total = valor nacional | Igual em 2022 (62.746.860) e 2024 (68.039.600) |
| Soma municipal **divulgada** do pessoal ocupado R2 / valor nacional | 90,7% em 2022; 91,4% em 2024 (diferença = células em sigilo) |
| Células município × classe em sigilo (pessoal ocupado) | 9,0% (2017), 9,5% (2021), 12,6% (2022), 12,9% (2023), 13,2% (2024) |
| Unidades locais em sigilo | Nenhuma célula |
| Universos aninhados (R1 ≤ R2 ≤ R3) e partes ≤ total, por município | Verificado (teste automatizado) |
| Participação nacional recalculada = publicada | Diferença máxima < 10⁻⁶ |
| Identidade do shift-share (variação = nacional + estrutural + diferencial) | Fecha em todas as UFs, nas duas séries (resíduo só de arredondamento) |
| Séries A e B sem mistura | Verificado (teste automatizado) |

## 3. Cobertura do painel municipal (último ano)

| Medida | Municípios |
|---|---|
| Total no cadastro do IBGE | 5.571 (inclui Boa Esperança do Norte, MT, município recente sem dados no CEMPRE 2024) |
| Com pessoal ocupado total | 5.570 |
| Sem nenhuma classe em sigilo no universo R2 | 758 |
| Com QL de estabelecimentos | 5.570 |
| Com IDRC de pessoal ocupado (sem sigilo nos dois anos e base positiva) | 16 |
| Com IDRC de estabelecimentos (10 ou mais estabelecimentos criativos em 2022) | 1.659 |
| Com ICIC completo (MUNIC 2021) | 5.563 |
| Com IEFC (SICONFI 2024) | 5.550 |

A baixa cobertura das medidas de pessoal ocupado motivou as variantes de estabelecimentos (ver `METHODOLOGICAL_PROVENANCE.md`).

## 4. Outras fontes

| Verificação | Resultado |
|---|---|
| SICONFI: entes municipais com DCA I-E entregue | 5.559 (2022), 5.559 (2023), 5.551 (2024) de 5.570 |
| SICONFI: despesa liquidada na função Cultura, soma dos municípios | R$ 7,83 bi (2022), R$ 11,43 bi (2023), R$ 15,32 bi (2024), valores correntes |
| MUNIC 2021: respostas ausentes (recusa ou não informado) por variável | 4 a 7 municípios |
| SALIC: projetos por coorte | 4.683 (2020), 2.645 (2021), 2.681 (2022), 10.722 (2023) |
| SALIC: projetos com município do proponente vinculado a código IBGE | 98,8% |
| Dados pessoais (CPF/CNPJ) em `public/data` | Nenhum padrão encontrado (teste automatizado) |
| Valores `NaN`/`Infinity` em JSON | Nenhum (teste automatizado) |

## 5. Pontos de atenção

- A variação do número de projetos do SALIC entre coortes não foi conciliada com os painéis oficiais do MinC; conclusões sobre tendência do financiamento não devem ser tiradas dessas contagens.
- O crescimento da despesa cultural municipal entre 2022 e 2024 é compatível com repasses federais extraordinários ao setor, que transitam pela função 13; o IEFC desses anos não mede só esforço próprio.
- O pessoal ocupado do CEMPRE inclui sócios e proprietários e não é comparável a vínculos da RAIS. Exemplo: os 1.278.623 ocupados em R2 em 2022 não devem ser comparados diretamente aos totais de emprego formal dos estudos baseados na RAIS.
