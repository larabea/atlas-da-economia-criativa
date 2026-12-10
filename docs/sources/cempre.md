# IBGE — Cadastro Central de Empresas (CEMPRE)

- **Acesso:** API SIDRA (`https://apisidra.ibge.gov.br/values/...`), sem autenticação. Conector: `pipeline/connectors/ibge.py::sidra`; tarefa: `pipeline/ingestion/cempre_job.py`.
- **Tabelas:** 9528 (unidades locais, pessoal ocupado, assalariados e salários por classe CNAE 2.0, municípios, 2022–2024); 9509 (totais municipais); 6450 e 1685 (equivalentes da série encerrada, 2006–2021).
- **Variáveis:** 706 unidades locais; 707 pessoal ocupado total; 708 pessoal assalariado; 662 salários e outras remunerações (mil R$).
- **Classificação:** c12762 (CNAE 2.0, classes). O Atlas consulta apenas as 46 classes da COAOC.
- **Convenções:** `X` = valor desidentificado (sigilo) → ausente; `-` = zero absoluto → 0; `..`/`...` = não se aplica/indisponível → ausente.
- **Quebra de série:** o IBGE publica 2022 em diante em tabelas novas, com mudanças de fontes (eSocial). O Atlas nunca encadeia as séries A (até 2021) e B (desde 2022).
- **Limitações:** cobre unidades locais formais (CNPJ); pessoal ocupado inclui sócios e proprietários; o sigilo afeta classes com poucas empresas em municípios pequenos. Unidades locais não são desidentificadas, o que permite medidas de estabelecimentos com cobertura completa.
- **Licença:** dados públicos do IBGE, uso livre com citação da fonte.
