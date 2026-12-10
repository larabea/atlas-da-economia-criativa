# Ministério da Cultura — SALIC (API pública)

- **Acesso:** `https://api.salic.cultura.gov.br/api/v1/projetos`, paginação por `offset` (100 por página), filtro `ano_projeto` (dois dígitos). Tarefa: `pipeline/ingestion/salic_job.py`.
- **Campos mantidos:** PRONAC, nome, área, segmento, UF e município do proponente, datas, situação, mecanismo, enquadramento, valores (solicitado, aprovado, captado, projeto, outras fontes, proposta) e códigos IBGE dos locais de realização. **Não** são mantidos CPF/CNPJ nem nome do proponente.
- **Uso:** coortes por ano do projeto; IACF = 100 × captado / aprovado; concentração por UF e município do proponente.
- **Limitações:** a API é um serviço legado e o número de projetos por coorte varia de forma que não foi conciliada com os painéis oficiais (por exemplo, 2.681 projetos com ano 2022 e 10.722 com ano 2023 na coleta de 2026-12-10). Captação é atribuída ao município do proponente, não ao local de execução. Coortes recentes ainda estão em captação.
