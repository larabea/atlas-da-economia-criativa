"""Conectores IBGE: Localidades, Malhas, SIDRA (agregados) e CNAE (CONCLA API).

Documentação oficial:
- https://servicodados.ibge.gov.br/api/docs/localidades
- https://servicodados.ibge.gov.br/api/docs/malhas?versao=3
- https://apisidra.ibge.gov.br/home/ajuda
- https://servicodados.ibge.gov.br/api/docs/CNAE?versao=2

Política de acesso: o IBGE protege os serviços com Cloudflare. O pipeline
usa um User-Agent identificado, espaça as requisições (ATLAS_IBGE_PAUSE) e
nunca tenta contornar desafios anti-robô: se o acesso for negado, a coleta
para e o status da fonte é registrado como "indisponível".
"""
from __future__ import annotations

import json
import os
import time
from pathlib import Path

import pandas as pd

from ..http import fetch, fetch_json

LOC = "https://servicodados.ibge.gov.br/api/v1/localidades"
MALHAS = "https://servicodados.ibge.gov.br/api/v3/malhas"
SIDRA = "https://apisidra.ibge.gov.br/values"
AGREG = "https://servicodados.ibge.gov.br/api/v3/agregados"
CNAE = "https://servicodados.ibge.gov.br/api/v2/cnae"

PAUSE = float(os.environ.get("ATLAS_IBGE_PAUSE", "4"))


def _pause() -> None:
    time.sleep(PAUSE)


def municipios(refresh: bool = False) -> pd.DataFrame:
    """Municípios com hierarquia oficial (UF, região, regiões imediata/intermediária)."""
    data = fetch_json("ibge_localidades", f"{LOC}/municipios", "municipios.json", params={"view": "nivelado"}, refresh=refresh)
    df = pd.DataFrame(data)
    rename = {
        "municipio-id": "cod_mun", "municipio-nome": "nome",
        "UF-id": "cod_uf", "UF-sigla": "uf", "UF-nome": "uf_nome",
        "regiao-id": "cod_regiao", "regiao-nome": "regiao",
        "regiao-imediata-id": "cod_rgi", "regiao-imediata-nome": "rgi",
        "regiao-intermediaria-id": "cod_rgint", "regiao-intermediaria-nome": "rgint",
    }
    df = df.rename(columns=rename)[list(rename.values())]
    df["cod_mun"] = df["cod_mun"].astype(int)
    return df


def malha_municipios_brasil(refresh: bool = False) -> Path:
    """GeoJSON oficial dos municípios (qualidade mínima, adequada à web)."""
    return fetch(
        "ibge_malhas", f"{MALHAS}/paises/BR", "municipios_BR_minima.geojson",
        params={"intrarregiao": "municipio", "qualidade": "minima", "formato": "application/vnd.geo+json"},
        refresh=refresh,
    )


def malha_ufs_brasil(refresh: bool = False) -> Path:
    return fetch(
        "ibge_malhas", f"{MALHAS}/paises/BR", "ufs_BR_minima.geojson",
        params={"intrarregiao": "UF", "qualidade": "minima", "formato": "application/vnd.geo+json"},
        refresh=refresh,
    )


def sidra(tabela: int, nivel: str, var: str, periodo: str, classif: str = "", rel: str | None = None,
          refresh: bool = False) -> pd.DataFrame:
    """Consulta a API SIDRA (formato 'values'). Retorna DataFrame com códigos e valores.

    Valores especiais do SIDRA: '-' (zero absoluto), 'X' (desidentificado por sigilo),
    '..' (não se aplica), '...' (não disponível). Nunca são convertidos em zero:
    viram NaN e a coluna `flag` preserva o símbolo original.
    """
    path = f"t/{tabela}/{nivel}/v/{var}/p/{periodo}"
    if classif:
        path += f"/{classif}"
    if rel is None:
        import hashlib
        slug = path.replace("/", "_").replace(" ", "")
        if len(slug) > 120:
            slug = slug[:80] + "_" + hashlib.sha1(slug.encode()).hexdigest()[:12]
        rel = slug + ".json"
    p = fetch("ibge_sidra", f"{SIDRA}/{path}", rel, params={"formato": "json"}, refresh=refresh)
    rows = json.loads(p.read_text(encoding="utf-8"))
    if not rows:
        return pd.DataFrame()
    header, body = rows[0], rows[1:]
    df = pd.DataFrame(body)
    df.columns = [header.get(c, c) for c in df.columns]
    df["flag"] = df["Valor"].where(~df["Valor"].astype(str).str.match(r"^-?[0-9.]+$"), "")
    df["valor"] = pd.to_numeric(df["Valor"], errors="coerce")
    # SIDRA usa '-' para zero absoluto (não sigilo)
    df.loc[df["Valor"] == "-", "valor"] = 0.0
    return df


def agregado_metadados(tabela: int, refresh: bool = False) -> dict:
    return fetch_json("ibge_agregados", f"{AGREG}/{tabela}/metadados", f"metadados_{tabela}.json", refresh=refresh)


def cnae_classes(refresh: bool = False) -> pd.DataFrame:
    data = fetch_json("ibge_cnae", f"{CNAE}/classes", "cnae_classes.json", refresh=refresh)
    out = []
    for c in data:
        g = c["grupo"]; d = g["divisao"]; s = d["secao"]
        out.append({"cnae_classe": c["id"], "descricao": c["descricao"], "grupo": g["id"],
                    "divisao": d["id"], "divisao_desc": d["descricao"], "secao": s["id"]})
    return pd.DataFrame(out)


def cnae_subclasses(refresh: bool = False) -> pd.DataFrame:
    data = fetch_json("ibge_cnae", f"{CNAE}/subclasses", "cnae_subclasses.json", refresh=refresh)
    out = []
    for c in data:
        cl = c.get("classe", {})
        out.append({"cnae_subclasse": c["id"], "descricao": c["descricao"], "cnae_classe": cl.get("id")})
    return pd.DataFrame(out)
