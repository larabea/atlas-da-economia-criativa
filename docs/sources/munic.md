# IBGE — Pesquisa de Informações Básicas Municipais (MUNIC 2021)

- **Acesso:** planilha da base de dados em `https://ftp.ibge.gov.br/Perfil_Municipios/2021/Base_de_Dados/` (servida por HTTPS). Tarefa: `pipeline/ingestion/territorio_job.py`.
- **Aba usada:** Cultura. Variáveis: Mcul01 (caracterização do órgão gestor; dela derivam `orgao_gestor` e `secretaria_exclusiva`), Mcul10 (plano municipal de cultura, com ou sem instrumento legal), Mcul19 (conselho), Mcul191c (situação do conselho: ativo), Mcul33 (fundo), Mcul15 (legislação de proteção ao patrimônio) e Mcul14 (conferência de cultura nos últimos quatro anos).
- **Tratamento:** respostas afirmativas → 1; negativas (inclusive "Não possui estrutura") → 0; "Recusa" e "Não informou" → ausente.
- **Limitação:** autodeclaração das prefeituras; mede presença formal, não funcionamento efetivo; edição de 2021 (a mais recente com bloco de cultura disponível no momento da coleta).
