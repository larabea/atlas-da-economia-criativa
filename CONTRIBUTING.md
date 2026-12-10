# Como contribuir

Contribuições são bem-vindas: correções, novas fontes, revisão de códigos da COAOC, revisão das fichas de indicadores e testes.

## Regras do projeto

1. **Somente dados reais.** Nenhum número pode ser inventado, estimado sem método declarado ou simulado. Dados sintéticos só em testes isolados (`tests/`), nunca em `public/data`.
2. **Ausência não é zero.** Dado ausente permanece ausente e é exibido como "Dado indisponível para este recorte territorial ou período."
3. **Séries com quebra não se encadeiam.** CEMPRE até 2021 e desde 2022, RAIS antes e depois de 2022.
4. **Códigos oficiais.** Toda inclusão na COAOC deve existir na lista oficial do IBGE (CNAE 2.0) ou do MTE (CBO 2002); `scripts/build_taxonomy.py` valida isso.
5. **Atribuição.** Conceitos de terceiros são citados com página. Não copie textos, tabelas ou escalas de outros estudos.
6. **Sem dados pessoais.** Nada de CPF, CNPJ ou microdados identificáveis em arquivos versionados.

## Fluxo

```bash
git checkout -b minha-contribuicao
pip install -r requirements-dev.txt && npm ci
pytest && npm run lint && npm run typecheck && npm test
```

Abra um pull request descrevendo o que mudou, por quê e como foi verificado. Mudanças de método exigem atualização de `config/indicators/registry.yaml`, da documentação em `docs/methodology/` e do `CHANGELOG.md`.
