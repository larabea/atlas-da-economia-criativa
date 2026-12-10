# MTE — Relação Anual de Informações Sociais (RAIS), vínculos

- **Acesso:** FTP público do PDET (`ftp.mtps.gov.br/pdet/microdados/RAIS/{ano}/`), arquivos 7z por região/UF. Conector: `pipeline/connectors/mte.py`.
- **Situação:** o ambiente em que esta versão foi construída só permite saída HTTPS; o FTP não pôde ser acessado. Nenhum dado da RAIS foi publicado. O processamento é feito localmente pela usuária (ver `DEPLOYMENT_GUIDE.md`).
- **Processamento:** leitura em blocos (`rais_ler_em_blocos`), extração segura do 7z, agregação por município × subclasse CNAE × CBO (`pipeline/transformation/rais.py::agregar`) e descarte dos microdados. Resultados: Creative Trident, ITCI e IICC, publicados em `public/data/rais.json`.
- **Quebra:** a partir de 2022, a migração de empregadores para o eSocial altera a cobertura; séries antes e depois de 2022 não são comparadas diretamente.
- **Privacidade:** o arquivo de vínculos não contém nome nem CPF; ainda assim, nenhum microdado é versionado.
