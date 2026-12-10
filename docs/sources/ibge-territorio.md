# IBGE — Localidades, malhas, população e PIB

- **Localidades:** `servicodados.ibge.gov.br/api/v1/localidades/municipios?view=nivelado` (municípios, UFs, regiões, regiões geográficas imediatas e intermediárias).
- **Malhas:** API de malhas v3, resolução mínima, GeoJSON; convertidas para TopoJSON simplificado em `public/maps/`.
- **População:** SIDRA 6579 (estimativas) e 4709 (Censo 2022). Anos usados: os publicados no momento da coleta (ver `meta.json`).
- **PIB municipal:** SIDRA 5938, R$ correntes.
- **Limitação:** estimativas populacionais de anos intercensitários são revistas pelo IBGE; o PIB municipal é publicado com cerca de dois anos de defasagem.
