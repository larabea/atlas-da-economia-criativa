"""Moran global: grade regular com padrão conhecido (sintético, isolado)."""
import geopandas as gpd
import pandas as pd
from shapely.geometry import box

from pipeline.spatial.moran import build_weights, lisa, moran_global


def grid(n=6):
    cells = [box(i, j, i + 1, j + 1) for j in range(n) for i in range(n)]
    return gpd.GeoDataFrame({"i": [k % n for k in range(n * n)], "j": [k // n for k in range(n * n)]}, geometry=cells)


def test_moran_positivo_em_gradiente():
    g = grid()
    y = pd.Series(g["i"].astype(float).values)
    w, ilhas = build_weights(g, "rook")
    r = moran_global(y, w, permutations=199)
    assert r["I"] > 0.5 and r["p_sim"] < 0.05 and ilhas == []


def test_moran_negativo_em_tabuleiro():
    g = grid()
    y = pd.Series(((g["i"] + g["j"]) % 2).astype(float).values)
    w, _ = build_weights(g, "rook")
    assert moran_global(y, w, permutations=199)["I"] < -0.9


def test_lisa_classifica_e_ajusta():
    g = grid()
    y = pd.Series(g["i"].astype(float).values)
    w, _ = build_weights(g, "queen")
    out = lisa(y, w, permutations=199)
    assert set(out.quadrante) <= {"Alto-Alto", "Baixo-Baixo", "Alto-Baixo", "Baixo-Alto", "Não significativo"}
    assert (out.p_ajustado >= out.p_sim - 1e-12).all()


def test_ilha_recebe_vizinho():
    g = grid(3)
    g = pd.concat([g, gpd.GeoDataFrame({"i": [9], "j": [9]}, geometry=[box(20, 20, 21, 21)])], ignore_index=True)
    g = gpd.GeoDataFrame(g, geometry="geometry")
    w, ilhas = build_weights(g, "queen")
    assert ilhas == [9] and w.cardinalities[9] >= 1
