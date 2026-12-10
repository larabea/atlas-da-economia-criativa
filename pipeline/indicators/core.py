"""Biblioteca única de indicadores do Atlas (fonte de verdade das fórmulas).

As definições metodológicas (texto, referências, limitações) ficam em
config/indicators/registry.yaml; aqui ficam apenas as implementações.
Nenhuma função substitui ausência por zero: denominadores nulos ou dados
ausentes retornam NaN, e quem chama decide como exibir ("dado indisponível").
"""
from __future__ import annotations

import math
from collections.abc import Iterable, Mapping, Sequence

import numpy as np
import pandas as pd

NaN = float("nan")


def _f(x) -> float:
    try:
        v = float(x)
    except (TypeError, ValueError):
        return NaN
    return v


def safe_div(a, b) -> float:
    a, b = _f(a), _f(b)
    if math.isnan(a) or math.isnan(b) or b == 0:
        return NaN
    return a / b


# ----------------------------------------------------------------------------- Consolidados (Categoria A)

def location_quotient(e_is, e_i, e_s, e) -> float:
    """QL = (E_is / E_i) / (E_s / E). Isard (1960)."""
    return safe_div(safe_div(e_is, e_i), safe_div(e_s, e))


def location_quotient_frame(df: pd.DataFrame, terr: str, setor: str, valor: str,
                            total_terr: pd.Series | None = None, total_setor: pd.Series | None = None,
                            total_geral: float | None = None) -> pd.Series:
    """QL vetorizado. Se totais externos não forem dados, usa as somas do próprio quadro."""
    e_i = total_terr if total_terr is not None else df.groupby(terr)[valor].transform("sum")
    e_s = total_setor if total_setor is not None else df.groupby(setor)[valor].transform("sum")
    e = total_geral if total_geral is not None else df[valor].sum()
    with np.errstate(divide="ignore", invalid="ignore"):
        q = (df[valor] / e_i) / (e_s / e)
    return q.replace([np.inf, -np.inf], np.nan)


def shift_share(e0_is: float, e1_is: float, e0_s: float, e1_s: float, e0: float, e1: float) -> dict:
    """Decomposição clássica (Dunn, 1960) da variação do emprego do setor s na região i.

    Δ = CN + CE + CD, em que
      CN (crescimento nacional) = e0_is * g
      CE (estrutural/proporcional) = e0_is * (g_s - g)
      CD (diferencial/regional) = e0_is * (g_is - g_s)
    com g = e1/e0 - 1 (referência total), g_s = e1_s/e0_s - 1, g_is = e1_is/e0_is - 1.
    """
    g = safe_div(e1, e0) - 1
    g_s = safe_div(e1_s, e0_s) - 1
    g_is = safe_div(e1_is, e0_is) - 1
    cn = e0_is * g
    ce = e0_is * (g_s - g)
    cd = e0_is * (g_is - g_s)
    delta = e1_is - e0_is
    return {"variacao": delta, "nacional": cn, "estrutural": ce, "diferencial": cd,
            "residuo_identidade": delta - (cn + ce + cd)}


def hhi(shares: Iterable[float]) -> float:
    """Herfindahl-Hirschman: soma dos quadrados das participações (0–1)."""
    s = np.asarray([x for x in shares if not pd.isna(x)], dtype=float)
    if s.size == 0:
        return NaN
    tot = s.sum()
    if tot <= 0:
        return NaN
    p = s / tot
    return float(np.sum(p ** 2))


def gini(values: Iterable[float], weights: Iterable[float] | None = None) -> float:
    """Coeficiente de Gini (fórmula de área sob a curva de Lorenz, com pesos opcionais)."""
    x = np.asarray(list(values), dtype=float)
    w = np.ones_like(x) if weights is None else np.asarray(list(weights), dtype=float)
    m = ~(np.isnan(x) | np.isnan(w))
    x, w = x[m], w[m]
    if x.size == 0 or np.sum(x * w) <= 0:
        return NaN
    if np.any(x < 0):
        raise ValueError("Gini requer valores não negativos")
    o = np.argsort(x)
    x, w = x[o], w[o]
    cw = np.cumsum(w) / w.sum()
    cx = np.cumsum(x * w) / np.sum(x * w)
    cw = np.insert(cw, 0, 0.0)
    cx = np.insert(cx, 0, 0.0)
    area = np.trapezoid(cx, cw)
    return float(1 - 2 * area)


def lorenz(values: Iterable[float]) -> pd.DataFrame:
    x = np.sort(np.asarray([v for v in values if not pd.isna(v)], dtype=float))
    if x.size == 0 or x.sum() <= 0:
        return pd.DataFrame({"pop": [0.0, 1.0], "acum": [0.0, NaN]})
    cx = np.insert(np.cumsum(x) / x.sum(), 0, 0)
    cp = np.linspace(0, 1, x.size + 1)
    return pd.DataFrame({"pop": cp, "acum": cx})


def theil_t(values: Iterable[float]) -> float:
    """Índice T de Theil: (1/N) Σ (x/μ) ln(x/μ), com 0·ln0 = 0."""
    x = np.asarray([v for v in values if not pd.isna(v)], dtype=float)
    if x.size == 0:
        return NaN
    mu = x.mean()
    if mu <= 0:
        return NaN
    r = x / mu
    with np.errstate(divide="ignore", invalid="ignore"):
        t = np.where(r > 0, r * np.log(r), 0.0)
    return float(t.mean())


def shannon_entropy(shares: Iterable[float]) -> float:
    p = np.asarray([s for s in shares if not pd.isna(s)], dtype=float)
    if p.size == 0 or p.sum() <= 0:
        return NaN
    p = p / p.sum()
    with np.errstate(divide="ignore", invalid="ignore"):
        return float(-np.sum(np.where(p > 0, p * np.log(p), 0.0)))


def rca_balassa(x_ij, x_i, x_wj, x_w) -> float:
    """Vantagem Comparativa Revelada (Balassa, 1965)."""
    return safe_div(safe_div(x_ij, x_i), safe_div(x_wj, x_w))


# ----------------------------------------------------------------------------- Propostos/adaptados

def growth(e0, e1) -> float:
    return safe_div(e1, e0) - 1 if not math.isnan(safe_div(e1, e0)) else NaN


def idrc(ec0, ec1, et0, et1) -> dict:
    """IDRC = 100 × (gEC − gET), taxas em forma decimal. Unidade: p.p."""
    g_ec, g_et = growth(ec0, ec1), growth(et0, et1)
    v = 100 * (g_ec - g_et) if not (math.isnan(g_ec) or math.isnan(g_et)) else NaN
    return {"idrc": v, "g_criativo_pct": 100 * g_ec if not math.isnan(g_ec) else NaN,
            "g_total_pct": 100 * g_et if not math.isnan(g_et) else NaN}


def share_pct(num, den) -> float:
    """ITCI e IICC: 100 × OC / ET."""
    v = safe_div(num, den)
    return 100 * v if not math.isnan(v) else NaN


itci = share_pct
iicc = share_pct


def idsc(counts: Mapping[str, float] | Sequence[float], k: int) -> float:
    """IDSC = −100 × Σ p_s ln p_s / ln K, com K FIXO do universo classificatório (adaptação de Shannon)."""
    if k < 2:
        raise ValueError("K deve ser ≥ 2")
    vals = list(counts.values()) if isinstance(counts, Mapping) else list(counts)
    if len(vals) > k:
        raise ValueError("Número de segmentos observados excede K")
    h = shannon_entropy(vals)
    return NaN if math.isnan(h) else 100 * h / math.log(k)


def ipec(ql: Sequence[float], massa: Sequence[float], ql_min: float = 1.0, massa_min: float = 50,
         min_validos: int = 3) -> dict:
    """IPEC = 100 × N_esp / N_valid. Ano válido: QL e massa observados (não ausentes)."""
    ql, massa = list(ql), list(massa)
    validos = [(q, m) for q, m in zip(ql, massa) if not (pd.isna(q) or pd.isna(m))]
    n_valid = len(validos)
    if n_valid < min_validos:
        return {"ipec": NaN, "n_validos": n_valid, "n_esp": NaN}
    n_esp = sum(1 for q, m in validos if q >= ql_min and m >= massa_min)
    return {"ipec": 100 * n_esp / n_valid, "n_validos": n_valid, "n_esp": n_esp}


def ircc(e_pre, e_min, e_t) -> float:
    """IRCC = 100 × (E_t − E_min)/(E_pre − E_min); exige E_pre > E_min. Sem truncamento."""
    e_pre, e_min, e_t = _f(e_pre), _f(e_min), _f(e_t)
    if any(math.isnan(v) for v in (e_pre, e_min, e_t)) or e_pre <= e_min:
        return NaN
    return 100 * (e_t - e_min) / (e_pre - e_min)


def ivoc_painel(admissoes: Sequence[float], desligamentos: Sequence[float], estoques: Sequence[float],
                remun_real: Sequence[float] | None = None) -> dict:
    """Painel do IVOC (componentes; o composto só após avaliação de redundância).

    estoques: série de estoques no início e fim de cada período (len = n+1).
    """
    a, d, s = (np.asarray(x, dtype=float) for x in (admissoes, desligamentos, estoques))
    if s.size != a.size + 1:
        raise ValueError("estoques deve ter um elemento a mais que admissões")
    medio = (s[:-1] + s[1:]) / 2
    with np.errstate(divide="ignore", invalid="ignore"):
        taxa_desl = np.where(medio > 0, d / medio, np.nan)
        rot = np.where(medio > 0, np.minimum(a, d) / medio, np.nan)
    saldo = a - d
    out = {
        "taxa_desligamento_media": float(np.nanmean(taxa_desl)) * 100,
        "rotatividade_media": float(np.nanmean(rot)) * 100,
        "freq_saldo_negativo": float(np.mean(saldo < 0)) * 100,
        "instabilidade_cv": float(np.nanstd(s) / np.nanmean(s)) * 100 if np.nanmean(s) > 0 else NaN,
    }
    if remun_real is not None and len(remun_real) >= 2:
        r = np.asarray(remun_real, dtype=float)
        out["var_remun_real_pct"] = float((r[-1] / r[0] - 1) * 100) if r[0] > 0 else NaN
    return out


def icic(componentes: Mapping[str, float | None], pesos: Mapping[str, float] | None = None,
         obrigatorios: Sequence[str] | None = None) -> dict:
    """ICIC = 100 × Σ w_j x_ij / Σ w_j, x ∈ {0,1}. Ausente ≠ 0.

    Se algum componente obrigatório estiver ausente, retorna NaN e marca 'parcial'.
    """
    pesos = pesos or {k: 1.0 for k in componentes}
    obrig = list(obrigatorios or componentes.keys())
    faltando = [k for k in obrig if componentes.get(k) is None or pd.isna(componentes.get(k))]
    obs = {k: v for k, v in componentes.items() if v is not None and not pd.isna(v)}
    for v in obs.values():
        if v not in (0, 1):
            raise ValueError("Componentes do ICIC devem ser 0 ou 1")
    if faltando:
        sw = sum(pesos[k] for k in obs)
        parcial = 100 * sum(pesos[k] * obs[k] for k in obs) / sw if sw else NaN
        return {"icic": NaN, "icic_parcial": parcial, "faltando": faltando}
    sw = sum(pesos[k] for k in obrig)
    return {"icic": 100 * sum(pesos[k] * obs[k] for k in obrig) / sw, "icic_parcial": NaN, "faltando": []}


def iefc(despesa_cultura, despesa_total) -> float:
    return share_pct(despesa_cultura, despesa_total)


def iacf(captado, aprovado) -> float:
    """IACF = 100 × VC/VA (sem limitar a 100)."""
    return share_pct(captado, aprovado)


def idft(formacao: Mapping[str, float], demanda: Mapping[str, float]) -> dict:
    """IDFT = 50 × Σ|f_s − d_s| (distância de variação total entre distribuições, 0–100)."""
    keys = sorted(set(formacao) | set(demanda))
    f = np.array([formacao.get(k, 0.0) for k in keys], dtype=float)
    d = np.array([demanda.get(k, 0.0) for k in keys], dtype=float)
    if f.sum() <= 0 or d.sum() <= 0:
        return {"idft": NaN, "D": {}}
    f, d = f / f.sum(), d / d.sum()
    return {"idft": float(50 * np.abs(f - d).sum()), "D": {k: float(100 * (d[i] - f[i])) for i, k in enumerate(keys)}}


def irec(mediana_criativa, mediana_referencia) -> float:
    return share_pct(mediana_criativa, mediana_referencia)


def icct(emp_criativo: Sequence[float], emp_total: Sequence[float]) -> dict:
    """ICCT = HHI_C / HHI_T sobre o MESMO conjunto territorial."""
    c = np.asarray(emp_criativo, dtype=float)
    t = np.asarray(emp_total, dtype=float)
    if c.shape != t.shape:
        raise ValueError("Conjuntos territoriais diferentes")
    m = ~(np.isnan(c) | np.isnan(t))
    hc, ht = hhi(c[m]), hhi(t[m])
    return {"icct": safe_div(hc, ht), "hhi_criativo": hc, "hhi_total": ht, "n_territorios": int(m.sum())}


def ismc(valores: Mapping[str, float]) -> dict:
    """ISMC = 100 × (M_max − M_min)/M_max entre classificações admissíveis (M ≥ 0, M_max > 0)."""
    v = {k: _f(x) for k, x in valores.items() if not pd.isna(x)}
    if not v:
        return {"ismc": NaN}
    if any(x < 0 for x in v.values()):
        raise ValueError("ISMC exige indicador não negativo")
    mx, mn = max(v.values()), min(v.values())
    if mx <= 0:
        return {"ismc": NaN}
    return {"ismc": 100 * (mx - mn) / mx, "max": mx, "min": mn,
            "classificacao_max": max(v, key=v.get), "classificacao_min": min(v, key=v.get)}


# ----------------------------------------------------------------------------- Normalização e composto (IPDC)

def normalize_minmax(x: pd.Series, lo: float | None = None, hi: float | None = None, invert: bool = False) -> pd.Series:
    """Min-max 0–100 com limites FIXOS opcionais (período de referência). Valores fora são truncados."""
    lo = x.min() if lo is None else lo
    hi = x.max() if hi is None else hi
    if hi == lo:
        return pd.Series(np.nan, index=x.index)
    z = (x.clip(lo, hi) - lo) / (hi - lo) * 100
    return 100 - z if invert else z


def normalize_rank(x: pd.Series, invert: bool = False) -> pd.Series:
    r = x.rank(pct=True) * 100
    return 100 - r if invert else r


def composite(dims: pd.DataFrame, pesos: Mapping[str, float] | None = None, metodo: str = "aritmetica",
              min_dims: int | None = None) -> pd.Series:
    """IPDC = Σ w_d S_d (Σw = 1). Geométrica: Π S_d^w_d (exige S_d > 0)."""
    cols = list(dims.columns)
    w = pd.Series(pesos if pesos else {c: 1 / len(cols) for c in cols}, dtype=float)
    w = w / w.sum()
    min_dims = min_dims or len(cols)
    ok = dims.notna().sum(axis=1) >= min_dims
    if metodo == "aritmetica":
        ww = dims.notna().mul(w, axis=1)
        s = (dims.fillna(0) * w).sum(axis=1) / ww.sum(axis=1)
    elif metodo == "geometrica":
        d = dims.clip(lower=1e-6)
        s = np.exp((np.log(d).fillna(0) * w).sum(axis=1) / dims.notna().mul(w, axis=1).sum(axis=1))
    else:
        raise ValueError(metodo)
    return s.where(ok)


def deflate(nominal: pd.Series, anos: pd.Series, indice_anual: pd.Series) -> pd.Series:
    """Converte valores nominais para preços do ano-base do índice (índice anual = 1 no ano-base)."""
    return nominal / anos.map(indice_anual)
