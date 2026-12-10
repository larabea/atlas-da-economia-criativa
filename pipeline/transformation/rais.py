"""Agregação da RAIS Vínculos em streaming e operacionalização do Creative Trident.

Entrada: blocos (chunks) de vínculos já renomeados por connectors.mte.rais_ler_em_blocos.
Saída (Gold, por ano): agregados município × subclasse CNAE × CBO de vínculos ativos em 31/12,
mais remunerações para medianas por grupo. Nenhum microdado identificável é publicado.

Creative Trident (Higgs; Cunningham; Bakhshi, 2008):
  especializados = ocupação criativa em setor criativo
  integrados     = ocupação criativa em setor não criativo
  suporte        = ocupação não criativa em setor criativo
"""
from __future__ import annotations

from collections.abc import Iterable

import numpy as np
import pandas as pd

from ..config import CONFIG

CAMADAS = {"R1": {"1"}, "R2": {"1", "2"}, "R3": {"1", "2", "3"}}


def carregar_coaoc() -> tuple[pd.DataFrame, pd.DataFrame]:
    cn = pd.read_csv(CONFIG / "taxonomies" / "coaoc_cnae.csv", dtype=str)
    cb = pd.read_csv(CONFIG / "taxonomies" / "coaoc_cbo.csv", dtype=str)
    return cn, cb


def normalizar(chunk: pd.DataFrame) -> pd.DataFrame:
    c = chunk.copy()
    c["cnae_subclasse"] = c["cnae_subclasse"].str.replace(r"\D", "", regex=True).str.zfill(7)
    c["cbo"] = c["cbo"].str.replace(r"\D", "", regex=True).str.zfill(6)
    c["cod_mun6"] = c["cod_mun6"].str.replace(r"\D", "", regex=True).str[:6]
    c["ativo"] = c["ativo_3112"].astype(str).str.strip() == "1"
    for v in ("remun_dez", "remun_media"):
        if v in c:
            c[v] = pd.to_numeric(c[v].astype(str).str.replace(".", "", regex=False).str.replace(",", ".", regex=False), errors="coerce")
    return c


def agregar(chunks: Iterable[pd.DataFrame]) -> pd.DataFrame:
    """Soma vínculos ativos por município × subclasse × CBO, sem manter microdados em memória."""
    acc: list[pd.DataFrame] = []
    for ch in chunks:
        c = normalizar(ch)
        c = c[c.ativo]
        g = c.groupby(["cod_mun6", "cnae_subclasse", "cbo"], observed=True).agg(
            vinculos=("ativo", "size"), massa_dez=("remun_dez", "sum")).reset_index()
        acc.append(g)
        if len(acc) > 20:
            acc = [pd.concat(acc).groupby(["cod_mun6", "cnae_subclasse", "cbo"], as_index=False).sum()]
    if not acc:
        return pd.DataFrame(columns=["cod_mun6", "cnae_subclasse", "cbo", "vinculos", "massa_dez"])
    return pd.concat(acc).groupby(["cod_mun6", "cnae_subclasse", "cbo"], as_index=False).sum()


def trident(agg: pd.DataFrame, universo: str = "R2") -> pd.DataFrame:
    """Classifica vínculos nos três grupos do Trident e calcula ITCI por município."""
    cn, cb = carregar_coaoc()
    cams = CAMADAS[universo]
    set_cn = set(cn[cn.camada.isin(cams)].codigo_oficial)
    set_cb = set(cb[cb.camada.isin(cams)].codigo_oficial)
    a = agg.copy()
    a["setor_criativo"] = a.cnae_subclasse.isin(set_cn)
    a["ocup_criativa"] = a.cbo.isin(set_cb)
    a["industria"] = a.cnae_subclasse.str[:2].astype(int).between(10, 33)
    a["grupo"] = np.select(
        [a.setor_criativo & a.ocup_criativa, ~a.setor_criativo & a.ocup_criativa, a.setor_criativo & ~a.ocup_criativa],
        ["especializados", "integrados", "suporte"], default="fora")
    return a


def itci_municipal(tri: pd.DataFrame) -> pd.DataFrame:
    ind = tri[tri.industria]
    g = ind.groupby("cod_mun6").apply(lambda d: pd.Series({
        "vinculos_industria": d.vinculos.sum(),
        "criativos_industria": d.loc[d.ocup_criativa, "vinculos"].sum(),
        "criativos_industria_nao_criativa": d.loc[d.ocup_criativa & ~d.setor_criativo, "vinculos"].sum(),
    }), include_groups=False).reset_index()
    g["itci"] = 100 * g.criativos_industria / g.vinculos_industria.replace(0, np.nan)
    g["itci_nao_criativa"] = 100 * g.criativos_industria_nao_criativa / g.vinculos_industria.replace(0, np.nan)
    return g


def iicc_por_subclasse(tri: pd.DataFrame) -> pd.DataFrame:
    g = tri.groupby("cnae_subclasse").apply(lambda d: pd.Series({
        "vinculos": d.vinculos.sum(), "criativos": d.loc[d.ocup_criativa, "vinculos"].sum()}), include_groups=False).reset_index()
    g["iicc"] = 100 * g.criativos / g.vinculos.replace(0, np.nan)
    return g
