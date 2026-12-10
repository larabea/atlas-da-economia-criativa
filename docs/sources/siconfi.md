# Tesouro Nacional — SICONFI (DCA, Anexo I-E)

- **Acesso:** `https://apidatalake.tesouro.gov.br/ords/siconfi/tt/dca` com `an_exercicio`, `no_anexo=DCA-Anexo I-E` e `id_ente`. Lista de entes: `/entes`. Conector: `pipeline/connectors/finance.py`; tarefa: `pipeline/ingestion/siconfi_job.py` (4 requisições paralelas).
- **Contas usadas:** "Despesas Exceto Intraorçamentárias" (total) e "13 - Cultura", nos estágios empenhado, liquidado e pago. O Atlas usa a despesa liquidada.
- **Regra de ausência:** município que entregou a DCA sem linha da função 13 tem despesa cultural declarada igual a zero; município que não entregou a DCA fica ausente.
- **Deflação:** IPCA anual (BCB/SGS 433), preços do último ano completo.
- **Limitação:** qualidade contábil heterogênea entre municípios; a função 13 não capta gastos culturais classificados em outras funções; recursos federais repassados (por exemplo, leis de emergência cultural) passam pela função e inflam anos específicos.
