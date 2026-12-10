# COAOC v1.0 — Classificação Operacional de Atividades e Ocupações Criativas

Arquivos: `config/taxonomies/` (gerados por `scripts/build_taxonomy.py`, que valida cada código contra as listas oficiais baixadas — API CNAE do IBGE e CSVs da CBO do MTE — e falha se algum código não existir).

## Universos

| Universo | Composição | Critério | Classes CNAE | Ocupações CBO |
|---|---|---|---|---|
| R1 Núcleo criativo | camada 1 | Criação, produção simbólica, design, expressão cultural ou produção intelectual diretamente fundamentada | 22 | 148 |
| R2 Núcleo + criatividade aplicada | camadas 1–2 | Criatividade, design e conhecimento como componentes relevantes de processos produtivos | 32 | 189 |
| R3 Ecossistema ampliado | camadas 1–3 | Infraestrutura, distribuição, circulação, formação e suporte com justificativa verificável | 42 | 228 |
| LIT (comparação) | camadas 1–3 + códigos LIT | Correspondência com recortes da literatura (Firjan, 2025) | 46 | 275 |

Regras de inclusão/exclusão/sobreposição:

1. Cada código pertence a **uma** camada; universos são cumulativos (aninhamento garantido por construção).
2. Classes CNAE entram com todas as suas subclasses (lado RAIS); exceções seriam listadas explicitamente (nenhuma em v1.0).
3. Famílias CBO entram com todas as ocupações, exceto as listadas em `CBO_EXCLUDE` (ex.: 3171-15 programador de máquinas CNC).
4. Atividade tecnológica não é automaticamente criativa: software (62.01–62.03) em R2, certeza média; P&D (72.1, 72.2) apenas em LIT (Firjan, 2026, p. 48).
5. Classes heterogêneas recebem certeza "baixa" (ex.: 63.19-4 portais; 47.61-0 varejo de livros e papelaria).
6. Gastronomia: ocupações de chefia de cozinha/bar/confeitaria apenas em LIT, porque a CBO não distingue gastronomia de base simbólico-cultural (Firjan, 2026, p. 47).

## Grupos (domínios)

Inspirados nos domínios do UNESCO Framework for Cultural Statistics (2009): Patrimônio cultural e natural; Performance e celebração; Artes visuais e artesanato; Livros e imprensa; Audiovisual e mídias interativas; Design e serviços criativos; Educação cultural (transversal). K = 7 no IDSC.

**Pendência registrada:** correspondência formal com o Marco de Estatísticas Culturais 2025 da UNESCO (ecossistema cultural e criativo), que se baseia em versão mais recente da ISIC que a CNAE 2.0 vigente (Firjan, 2026, p. 46).

## Referência à Firjan

Quando a classificação de 13 segmentos é usada, o Atlas exibe: "Classificação de referência: Firjan (2025)". A tabela `firjan_reference.csv` é uma correspondência proposta pelo Atlas a partir das descrições publicadas (Firjan, 2025, p. 9, Figura 1). **Não reproduz** a lista oficial de códigos, que não consta dos documentos consultados.

## Nível de agregação por fonte

- CEMPRE: classe CNAE (5 dígitos). Subclasses não são publicadas.
- RAIS: subclasse CNAE (7 dígitos) e ocupação CBO (6 dígitos).

## Campos de cada código

Código oficial; descrição; sistema; versão; grupo; recorte; justificativa; critério de inclusão; critério de exclusão; referência; grau de certeza; observações; data de revisão.
