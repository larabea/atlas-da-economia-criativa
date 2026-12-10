"""Estatística espacial: Moran global, LISA, matrizes Queen/Rook/KNN.

Referências: Moran (1950); Anselin (1995). Implementação via PySAL (libpysal + esda).
Municípios sem vizinhos (ilhas) recebem vizinhança KNN(k=1) na matriz contígua,
e isso é registrado nos metadados.
"""
from __future__ import annotations

import warnings

import geopandas as gpd
import numpy as np
import pandas as pd
from esda.moran import Moran, Moran_Local
from libpysal import weights


def build_weights(gdf: gpd.GeoDataFrame, kind: str = "queen", k: int = 5):
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        if kind == "queen":
            w = weights.Queen.from_dataframe(gdf, use_index=True)
        elif kind == "rook":
            w = weights.Rook.from_dataframe(gdf, use_index=True)
        elif kind == "knn":
            pts = gdf.copy()
            pts["geometry"] = gdf.representative_point()
            w = weights.KNN.from_dataframe(pts, k=k, use_index=True)
        else:
            raise ValueError(kind)
    islands = list(w.islands)
    if islands and kind in ("queen", "rook"):
        pts = gdf.copy()
        pts["geometry"] = gdf.representative_point()
        knn1 = weights.KNN.from_dataframe(pts, k=1, use_index=True)
        w = weights.w_union(w, knn1)
    w.transform = "r"
    return w, islands


def moran_global(y: pd.Series, w, permutations: int = 999, seed: int = 20251210) -> dict:
    np.random.seed(seed)
    m = Moran(y.values, w, permutations=permutations)
    return {"I": float(m.I), "EI": float(m.EI), "z_sim": float(m.z_sim), "p_sim": float(m.p_sim),
            "permutacoes": permutations, "n": len(y)}


def lisa(y: pd.Series, w, permutations: int = 9999, alpha: float = 0.05, seed: int = 20251210,
         fdr: bool = True) -> pd.DataFrame:
    """LISA com classificação HH/LL/HL/LH. Correção de múltiplos testes por FDR (Benjamini-Hochberg).

    Pseudo p-valor por permutação condicional, unilateral na direção observada (convenção do GeoDa/esda).
    Com milhares de municípios, a correção FDR exige muitas permutações: o mínimo p atingível é 1/(perm+1).
    """
    np.random.seed(seed)
    ml = Moran_Local(y.values, w, permutations=permutations, seed=seed, alternative="directed")
    p = ml.p_sim
    if fdr:
        n = len(p)
        order = np.argsort(p)
        ranked = p[order] * n / (np.arange(n) + 1)
        q = np.minimum.accumulate(ranked[::-1])[::-1]
        p_adj = np.empty(n)
        p_adj[order] = np.minimum(q, 1)
    else:
        p_adj = p
    quad = {1: "Alto-Alto", 2: "Baixo-Alto", 3: "Baixo-Baixo", 4: "Alto-Baixo"}
    cls = [quad[q] if pa < alpha else "Não significativo" for q, pa in zip(ml.q, p_adj)]
    return pd.DataFrame({"Ii": ml.Is, "p_sim": p, "p_ajustado": p_adj, "quadrante": cls}, index=y.index)
