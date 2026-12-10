"""Conectores de finanças públicas e financiamento cultural.

- SICONFI (Tesouro Nacional): API de dados abertos, DCA Anexo I-E (despesa por função).
  https://apidatalake.tesouro.gov.br/docs/siconfi/
- SALIC (Ministério da Cultura): API pública de projetos da Lei Federal de Incentivo à Cultura.
  https://api.salic.cultura.gov.br/doc/
- BCB SGS: séries temporais (IPCA nº 433).
  https://dadosabertos.bcb.gov.br/
"""
from __future__ import annotations

import logging
import os
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

import pandas as pd

from ..http import fetch_json

log = logging.getLogger("atlas.finance")

SICONFI = "https://apidatalake.tesouro.gov.br/ords/siconfi/tt"
SALIC = "https://api.salic.cultura.gov.br/api/v1"
SGS = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.{codigo}/dados"


def ipca_mensal(refresh: bool = False) -> pd.DataFrame:
    """IPCA, variação % mensal (SGS 433)."""
    data = fetch_json("bcb_sgs", SGS.format(codigo=433), "sgs_433_ipca.json",
                      params={"formato": "json", "dataInicial": "01/01/2000"}, refresh=refresh)
    df = pd.DataFrame(data)
    df["data"] = pd.to_datetime(df["data"], format="%d/%m/%Y")
    df["valor"] = pd.to_numeric(df["valor"])
    return df


def deflator_anual(ipca: pd.DataFrame, ano_base: int) -> pd.Series:
    """Índice de preços médio anual (base = ano_base = 1). Usado para valores reais."""
    idx = (1 + ipca.set_index("data")["valor"] / 100).cumprod()
    anual = idx.groupby(idx.index.year).mean()
    return anual / anual.loc[ano_base]


def siconfi_dca_ie(cod_ibge: int, ano: int, refresh: bool = False) -> list[dict]:
    """Despesa por função (DCA Anexo I-E) de um ente. Retorna itens crus."""
    rel = f"dca_ie/{ano}/{cod_ibge}.json"
    data = fetch_json("siconfi", f"{SICONFI}/dca", rel,
                      params={"an_exercicio": ano, "no_anexo": "DCA-Anexo I-E", "id_ente": cod_ibge},
                      refresh=refresh)
    return data.get("items", [])


def siconfi_cultura(cod_ibge: int, ano: int) -> dict:
    """Extrai, para um ente, despesa total e na função 13 (Cultura) — liquidada e empenhada.

    Universo contábil: "Despesas Exceto Intraorçamentárias" (rótulo do DCA),
    para evitar dupla contagem de transações entre órgãos do mesmo ente.
    """
    items = siconfi_dca_ie(cod_ibge, ano)
    out = {"cod_mun": cod_ibge, "ano": ano, "n_itens": len(items)}
    for it in items:
        col = it.get("coluna", "")
        key = {"Despesas Empenhadas": "emp", "Despesas Liquidadas": "liq", "Despesas Pagas": "pag"}.get(col)
        if not key:
            continue
        conta = (it.get("conta") or "").strip()
        if conta == "Despesas Exceto Intraorçamentárias":
            out[f"total_{key}"] = it["valor"]
        elif conta == "Despesas Intraorçamentárias":
            out[f"intra_{key}"] = it["valor"]
        elif conta.startswith("13 - Cultura"):
            out[f"cultura_{key}"] = it["valor"]
    if items:
        out["populacao_siconfi"] = items[0].get("populacao")
    return out


def siconfi_cultura_lote(codigos: list[int], ano: int, workers: int | None = None) -> pd.DataFrame:
    workers = workers or int(os.environ.get("ATLAS_SICONFI_WORKERS", "4"))
    rows = []
    with ThreadPoolExecutor(max_workers=workers) as ex:
        futs = {ex.submit(siconfi_cultura, c, ano): c for c in codigos}
        for i, f in enumerate(as_completed(futs)):
            try:
                rows.append(f.result())
            except Exception as e:  # registra falha sem inventar valor
                rows.append({"cod_mun": futs[f], "ano": ano, "erro": str(e)[:200]})
            if i % 250 == 0:
                log.info("SICONFI %s: %d/%d", ano, i, len(codigos))
    return pd.DataFrame(rows)


def salic_projetos(ano_projeto: int | None = None, pagina_tamanho: int = 100, max_paginas: int | None = None,
                   refresh: bool = False, pausa: float = 0.5) -> pd.DataFrame:
    """Lista projetos do SALIC (paginação por offset). `ano_projeto` filtra a coorte (2 dígitos na API).

    Mantém apenas campos analíticos; textos longos (objetivos, sinopse etc.) não são retidos na camada silver.
    """
    rows, offset, pag = [], 0, 0
    params_base = {"limit": pagina_tamanho, "format": "json"}
    if ano_projeto is not None:
        params_base["ano_projeto"] = f"{ano_projeto % 100:02d}"
    tag = f"ano{ano_projeto}" if ano_projeto else "todos"
    while True:
        data = fetch_json("salic", f"{SALIC}/projetos", f"projetos/{tag}/offset_{offset:07d}.json",
                          params={**params_base, "offset": offset}, refresh=refresh)
        lote = data.get("_embedded", {}).get("projetos", [])
        if not lote:
            break
        for p in lote:
            locais = p.get("local_realizacao") or []
            rows.append({
                "pronac": p.get("PRONAC"), "nome": p.get("nome"), "segmento": p.get("segmento"),
                "area": p.get("area"), "uf_proponente": p.get("UF"), "municipio_proponente": p.get("municipio"),
                "ano_projeto": ano_projeto, "data_inicio": p.get("data_inicio"), "data_termino": p.get("data_termino"),
                "situacao": p.get("situacao"), "mecanismo": p.get("mecanisnmo") or p.get("mecanismo"),
                "enquadramento": p.get("enquadradmento") or p.get("enquadramento"),
                "valor_solicitado": p.get("valor_solicitado"), "valor_aprovado": p.get("valor_aprovado"),
                "valor_captado": p.get("valor_captado"), "valor_projeto": p.get("valor_projeto"),
                "outras_fontes": p.get("outras_fontes"), "valor_proposta": p.get("valor_proposta"),
                "locais_ibge6": ";".join(str(l.get("municipio_ibge")) for l in locais if l.get("municipio_ibge")),
                "n_locais": len(locais),
            })
        offset += pagina_tamanho
        pag += 1
        total = data.get("total")
        if (isinstance(total, int) and offset >= total) or len(lote) < pagina_tamanho:
            break
        if max_paginas and pag >= max_paginas:
            break
        time.sleep(pausa)
    return pd.DataFrame(rows)
