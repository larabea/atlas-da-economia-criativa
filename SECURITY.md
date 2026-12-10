# Segurança e proteção de dados

## Escopo

O Atlas é um site estático (GitHub Pages) que lê arquivos JSON agregados. Não há login, backend, banco de dados nem coleta de dados de visitantes.

## Medidas adotadas

- Nenhuma credencial, token ou senha é necessária ou armazenada; todas as fontes são públicas (`.env.example` não contém segredos).
- Dados publicados são agregados por município, UF ou país. O conector do SALIC descarta CPF/CNPJ e dados de proponentes na coleta; os testes de qualidade verificam a ausência de padrões de CPF e CNPJ em `public/data`.
- Microdados da RAIS são lidos em blocos e descartados após a agregação; não são versionados.
- Exportações CSV neutralizam conteúdos que iniciam fórmulas (proteção contra CSV injection).
- O carregamento de dados valida caminhos (sem travessia de diretórios); a extração de arquivos 7z bloqueia caminhos fora do destino.
- Sem uso de `dangerouslySetInnerHTML` com dados externos; mapas sem tiles de terceiros.

## Como relatar uma vulnerabilidade

Abra uma *issue* com o rótulo "segurança" sem incluir detalhes exploráveis e solicite contato privado, ou use o recurso *Private vulnerability reporting* do GitHub, se habilitado no repositório.
