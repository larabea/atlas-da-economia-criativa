# MTE — Novo CAGED

- **Acesso:** FTP do PDET (`ftp.mtps.gov.br/pdet/microdados/NOVO CAGED/{ano}/{aaaamm}/`), arquivos `CAGEDMOV`, `CAGEDFOR` (declarações fora do prazo) e `CAGEDEXC` (exclusões). Listagem: `python -m pipeline caged --inicio 202401`.
- **Reconciliação recomendada:** para cada competência, somar movimentações de `MOV` e `FOR` atribuídas à competência e subtrair as de `EXC`, conforme a nota técnica do MTE; usar a variável de competência da movimentação, não a da declaração.
- **Uso previsto:** IVOC (rotatividade, desligamentos, saldo) e séries mensais para resiliência. Não implementado nesta versão por depender do FTP; o painel do IVOC está implementado e testado em `pipeline/indicators/core.py::ivoc_painel`.
- **Limitação:** o Novo CAGED (desde 2020) não é comparável ao CAGED antigo.
