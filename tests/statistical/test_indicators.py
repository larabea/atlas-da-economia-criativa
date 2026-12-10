"""Validação computacional: exemplos matemáticos com resultados conhecidos (calculáveis à mão).

Dados sintéticos são usados APENAS aqui, isolados dos dados publicados.
"""
import math

import numpy as np
import pandas as pd
import pytest

from pipeline.indicators import core as I


def approx(a, b, tol=1e-9):
    return math.isclose(a, b, rel_tol=tol, abs_tol=tol)


# ---------------------------------------------------------------- QL
def test_ql_manual():
    # região: 20 criativos de 200; país: 1.000 de 50.000 → (0,10)/(0,02) = 5
    assert approx(I.location_quotient(20, 200, 1000, 50000), 5.0)


def test_ql_denominador_zero_retorna_nan():
    assert math.isnan(I.location_quotient(0, 0, 10, 100))


def test_ql_frame_soma_ponderada_igual_um():
    df = pd.DataFrame({"t": list("AABB"), "s": list("xyxy"), "v": [10, 30, 20, 40]})
    q = I.location_quotient_frame(df, "t", "s", "v")
    # Σ_i (E_is/E_s) · QL... propriedade: média ponderada por E_i/E de QL_is·(E_s/E) = E_s/E
    e = df.v.sum()
    for s in "xy":
        m = df.s == s
        lhs = ((df.groupby("t").v.transform("sum")[m] / e) * q[m]).sum()
        assert approx(lhs, 1.0)


# ---------------------------------------------------------------- Shift-share
def test_shift_share_identidade_contabil():
    r = I.shift_share(e0_is=100, e1_is=130, e0_s=1000, e1_s=1200, e0=10000, e1=11000)
    assert approx(r["nacional"], 10.0)        # 100 × 0,10
    assert approx(r["estrutural"], 10.0)      # 100 × (0,20 − 0,10)
    assert approx(r["diferencial"], 10.0)     # 100 × (0,30 − 0,20)
    assert approx(r["residuo_identidade"], 0.0)


# ---------------------------------------------------------------- Concentração e desigualdade
def test_hhi_monopolio_e_uniforme():
    assert approx(I.hhi([10]), 1.0)
    assert approx(I.hhi([1, 1, 1, 1]), 0.25)


def test_gini_igualdade_e_extremo():
    assert approx(I.gini([5, 5, 5, 5]), 0.0, 1e-12)
    # n=4, toda renda com 1 indivíduo: G = (n−1)/n = 0,75
    assert approx(I.gini([0, 0, 0, 10]), 0.75)


def test_gini_exemplo_classico():
    # x = 1,2,3,4 → G = 0,25 (fórmula discreta)
    assert approx(I.gini([1, 2, 3, 4]), 0.25)


def test_theil_igualdade_e_maximo():
    assert approx(I.theil_t([3, 3, 3]), 0.0, 1e-12)
    assert approx(I.theil_t([0, 0, 0, 9]), math.log(4))  # máximo = ln N


def test_lorenz_extremos():
    lz = I.lorenz([1, 1, 1, 1])
    assert approx(lz.acum.iloc[2], 0.5)


# ---------------------------------------------------------------- Deflacionamento
def test_deflate():
    idx = pd.Series({2022: 0.9, 2023: 1.0})
    r = I.deflate(pd.Series([90.0, 100.0]), pd.Series([2022, 2023]), idx)
    assert np.allclose(r.values, [100.0, 100.0])


# ---------------------------------------------------------------- IDRC
def test_idrc_positivo_com_queda_absoluta():
    # criativo cai 5%, total cai 10% → IDRC = +5 p.p. (positivo sem crescimento absoluto)
    r = I.idrc(100, 95, 1000, 900)
    assert approx(r["idrc"], 5.0)
    assert r["g_criativo_pct"] < 0


def test_idrc_base_zero():
    assert math.isnan(I.idrc(0, 10, 100, 110)["idrc"])


# ---------------------------------------------------------------- ITCI / IICC
def test_itci_iicc():
    assert approx(I.itci(28, 1000), 2.8)
    assert approx(I.iicc(5, 50), 10.0)
    assert math.isnan(I.iicc(5, 0))


# ---------------------------------------------------------------- IDSC
def test_idsc_uniforme_e_concentrado():
    assert approx(I.idsc([1, 1, 1, 1], k=4), 100.0)
    assert approx(I.idsc([10, 0, 0, 0], k=4), 0.0, 1e-12)
    # mesmo conjunto observado, K maior → diversificação menor (K fixo importa)
    assert I.idsc([1, 1], k=4) < I.idsc([1, 1], k=2)
    assert approx(I.idsc([1, 1], k=4), 50.0)


def test_idsc_rejeita_k_menor_que_observados():
    with pytest.raises(ValueError):
        I.idsc([1, 1, 1], k=2)


# ---------------------------------------------------------------- IPEC
def test_ipec():
    r = I.ipec([1.2, 0.8, 1.5, 1.1, np.nan], [60, 60, 40, 80, 70], ql_min=1.0, massa_min=50)
    # válidos = 4; especializados com massa: 1.2/60 e 1.1/80 → 2 → 50
    assert r["n_validos"] == 4 and approx(r["ipec"], 50.0)


def test_ipec_cobertura_insuficiente():
    assert math.isnan(I.ipec([1.5, np.nan], [100, 100], min_validos=3)["ipec"])


# ---------------------------------------------------------------- IRCC
def test_ircc_casos():
    assert approx(I.ircc(100, 80, 80), 0.0)
    assert approx(I.ircc(100, 80, 100), 100.0)
    assert approx(I.ircc(100, 80, 110), 150.0)   # sem truncamento
    assert approx(I.ircc(100, 80, 70), -50.0)
    assert math.isnan(I.ircc(80, 80, 90))         # exige E_pre > E_min


# ---------------------------------------------------------------- IVOC
def test_ivoc_painel():
    r = I.ivoc_painel([10, 20], [20, 10], [100, 90, 100])
    # médios: 95, 95 → desl: 20/95, 10/95 → média = 15/95
    assert approx(r["taxa_desligamento_media"], 100 * 15 / 95)
    assert approx(r["rotatividade_media"], 100 * 10 / 95)
    assert approx(r["freq_saldo_negativo"], 50.0)


# ---------------------------------------------------------------- ICIC
def test_icic_completo_e_ausente_nao_vira_zero():
    assert approx(I.icic({"orgao": 1, "conselho": 1, "fundo": 0, "plano": 0})["icic"], 50.0)
    r = I.icic({"orgao": 1, "conselho": None, "fundo": 1, "plano": 1})
    assert math.isnan(r["icic"]) and r["faltando"] == ["conselho"]
    assert approx(r["icic_parcial"], 100.0)


def test_icic_pesos():
    r = I.icic({"a": 1, "b": 0}, pesos={"a": 3, "b": 1})
    assert approx(r["icic"], 75.0)


# ---------------------------------------------------------------- IEFC / IACF / IREC
def test_iefc_iacf_irec():
    assert approx(I.iefc(2, 200), 1.0)
    assert approx(I.iacf(150, 100), 150.0)   # não truncado
    assert approx(I.irec(3000, 2000), 150.0)


# ---------------------------------------------------------------- IDFT
def test_idft_distancia_total():
    assert approx(I.idft({"a": 1, "b": 1}, {"a": 1, "b": 1})["idft"], 0.0)
    assert approx(I.idft({"a": 1}, {"b": 1})["idft"], 100.0)
    r = I.idft({"a": 0.6, "b": 0.4}, {"a": 0.4, "b": 0.6})
    assert approx(r["idft"], 20.0) and approx(r["D"]["b"], 20.0)


# ---------------------------------------------------------------- ICCT
def test_icct():
    r = I.icct([90, 10], [50, 50])
    assert approx(r["hhi_criativo"], 0.82) and approx(r["hhi_total"], 0.5)
    assert approx(r["icct"], 1.64)
    with pytest.raises(ValueError):
        I.icct([1, 2], [1, 2, 3])


# ---------------------------------------------------------------- ISMC
def test_ismc():
    r = I.ismc({"R1": 50, "R2": 80, "R3": 100})
    assert approx(r["ismc"], 50.0) and r["classificacao_min"] == "R1"
    assert math.isnan(I.ismc({"R1": 0, "R2": 0})["ismc"])
    with pytest.raises(ValueError):
        I.ismc({"a": -1, "b": 2})


# ---------------------------------------------------------------- IPDC
def test_ipdc_aritmetica_e_geometrica():
    d = pd.DataFrame({"a": [100, 50], "b": [0, 50]})
    a = I.composite(d, metodo="aritmetica")
    assert approx(a.iloc[0], 50.0) and approx(a.iloc[1], 50.0)
    g = I.composite(d, metodo="geometrica")
    assert g.iloc[0] < 1 and approx(g.iloc[1], 50.0)   # geométrica pune compensação


def test_ipdc_cobertura_minima():
    d = pd.DataFrame({"a": [10, np.nan], "b": [20, 30]})
    s = I.composite(d, min_dims=2)
    assert approx(s.iloc[0], 15.0) and math.isnan(s.iloc[1])


def test_normalizacao_limites_fixos():
    x = pd.Series([0, 50, 150])
    z = I.normalize_minmax(x, lo=0, hi=100)
    assert list(z) == [0, 50, 100]


def test_rca():
    assert approx(I.rca_balassa(20, 100, 50, 1000), 4.0)
