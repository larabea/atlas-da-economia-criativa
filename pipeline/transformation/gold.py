"""Camada Gold: agregações, indicadores e produtos analíticos a partir da camada Silver.

Regras transversais
- Séries CEMPRE A (2006–2021) e B (2022–2024) nunca são encadeadas.
- Células desidentificadas ('X') são ausentes. Somas municipais de classes
  divulgadas são LIMITES INFERIORES; a cobertura (nº de células em sigilo)
  acompanha cada valor.
- Universos COAOC aninhados: R1 ⊂ R2 ⊂ R3 ⊂ LIT (LIT = R3 + códigos usados
  apenas na comparação com a literatura).
"""
from __future__ import annotations

import logging

import numpy as np
import pandas as pd

from ..config import CONFIG, SILVER
from ..indicators import core as I

log = logging.getLogger("atlas.gold")

UNIVERSOS = {"R1": {"1"}, "R2": {"1", "2"}, "R3": {"1", "2", "3"}, "LIT": {"1", "2", "3", "LIT"}}
UNIVERSO_NOME = {
    "R1": "Núcleo criativo", "R2": "Núcleo + criatividade aplicada",
    "R3": "Ecossistema ampliado", "LIT": "Referência ampliada (comparação com a literatura)",
}
MASSA_CRITICA = 50  # pessoal ocupado mínimo (parâmetro operacional, testado em sensibilidade)


def taxonomia() -> pd.DataFrame:
    return pd.read_csv(CONFIG / "taxonomies" / "coaoc_cnae_classes.csv", dtype=str)


def classes_do_universo(tx: pd.DataFrame, u: str) -> list[str]:
    return tx[tx.camada.isin(UNIVERSOS[u])].cnae_classe.tolist()


# --------------------------------------------------------------------------- CEMPRE: Brasil/UF
def cempre_uf(serie: str) -> pd.DataFrame:
    p = SILVER / f"cempre_{serie}_uf_brasil_classes.parquet"
    df = pd.read_parquet(p)
    return df


def nacional_uf(tx: pd.DataFrame) -> dict:
    out = {}
    for serie in ("A", "B"):
        p = SILVER / f"cempre_{serie}_uf_brasil_classes.parquet"
        if not p.exists():
            continue
        df = pd.read_parquet(p)
        po = df[df.variavel == "pessoal_ocupado"].pivot_table(index=["cod_territorio", "ano"], columns="cnae_classe",
                                                              values="valor", aggfunc="first")
        sal = df[df.variavel == "salarios_mil"].pivot_table(index=["cod_territorio", "ano"], columns="cnae_classe",
                                                            values="valor", aggfunc="first")
        ul = df[df.variavel == "unidades_locais"].pivot_table(index=["cod_territorio", "ano"], columns="cnae_classe",
                                                              values="valor", aggfunc="first")
        rows = []
        for (terr, ano), r in po.iterrows():
            base = {"cod": int(terr), "ano": int(ano), "serie": serie, "po_total": r.get("TOTAL"),
                    "ul_total": ul.loc[(terr, ano)].get("TOTAL") if (terr, ano) in ul.index else np.nan,
                    "sal_total": sal.loc[(terr, ano)].get("TOTAL") if (terr, ano) in sal.index else np.nan}
            for u in UNIVERSOS:
                cls = classes_do_universo(tx, u)
                vals = r.reindex(cls)
                base[f"po_{u}"] = float(vals.sum(min_count=1))
                base[f"sigilo_{u}"] = int(vals.isna().sum())
                if (terr, ano) in ul.index:
                    base[f"ul_{u}"] = float(ul.loc[(terr, ano)].reindex(cls).sum(min_count=1))
                if (terr, ano) in sal.index:
                    base[f"sal_{u}"] = float(sal.loc[(terr, ano)].reindex(cls).sum(min_count=1))
            rows.append(base)
        agg = pd.DataFrame(rows)
        # Participação, QL (referência Brasil), salário médio mensal aproximado (salários anuais / 13 / PO assalariado não disponível → usamos PO)
        br = agg[agg.cod == 1].set_index("ano")
        for u in UNIVERSOS:
            agg[f"part_{u}"] = 100 * agg[f"po_{u}"] / agg["po_total"]
            agg[f"ql_{u}"] = agg.apply(lambda x: I.location_quotient(x[f"po_{u}"], x["po_total"],
                                                                      br.loc[x["ano"], f"po_{u}"], br.loc[x["ano"], "po_total"]), axis=1)
            if f"sal_{u}" in agg:
                # salário anual por pessoa ocupada (mil R$) — razão criativo/total (proxy de remuneração relativa, NÃO é o IREC)
                agg[f"rem_rel_{u}"] = 100 * (agg[f"sal_{u}"] / agg[f"po_{u}"]) / (agg["sal_total"] / agg["po_total"])
        out[serie] = {"agregado": agg, "po_classes": po.reset_index()}
    return out


def shift_share_uf(po_classes: pd.DataFrame, classes: list[str], ano0: int, ano1: int) -> pd.DataFrame:
    """Shift-share do emprego criativo por UF, somando componentes classe a classe (referência: Brasil)."""
    d = po_classes.set_index(["cod_territorio", "ano"])
    br0, br1 = d.loc[(1, ano0)], d.loc[(1, ano1)]
    rows = []
    for uf in sorted({t for t, _ in d.index if t != 1}):
        if (uf, ano0) not in d.index or (uf, ano1) not in d.index:
            continue
        r0, r1 = d.loc[(uf, ano0)], d.loc[(uf, ano1)]
        acc = {"variacao": 0.0, "nacional": 0.0, "estrutural": 0.0, "diferencial": 0.0, "residuo_identidade": 0.0}
        n_ok = 0
        for c in classes:
            vals = [r0.get(c), r1.get(c), br0.get(c), br1.get(c)]
            if any(pd.isna(v) for v in vals) or vals[0] == 0 or vals[2] == 0:
                continue
            s = I.shift_share(r0[c], r1[c], br0[c], br1[c], br0["TOTAL"], br1["TOTAL"])
            for k in acc:
                acc[k] += s[k]
            n_ok += 1
        rows.append({"cod": int(uf), "ano0": ano0, "ano1": ano1, "classes_usadas": n_ok, **acc})
    return pd.DataFrame(rows)


# --------------------------------------------------------------------------- CEMPRE: municípios
def cempre_municipal(tx: pd.DataFrame, serie: str, anos: list[int]) -> pd.DataFrame:
    frames = []
    for ano in anos:
        p = SILVER / f"cempre_{serie}_mun_{ano}.parquet"
        if not p.exists():
            continue
        df = pd.read_parquet(p)
        po = df[df.variavel == "pessoal_ocupado"]
        tot = po[po.cnae_classe == "TOTAL"].set_index("cod_territorio")["valor"]
        cl = po[po.cnae_classe != "TOTAL"]
        wide = cl.pivot_table(index="cod_territorio", columns="cnae_classe", values="valor", aggfunc="first")
        flags = cl.pivot_table(index="cod_territorio", columns="cnae_classe", values="flag", aggfunc="first")
        res = pd.DataFrame(index=tot.index)
        res["ano"] = ano
        res["po_total"] = tot
        for u in UNIVERSOS:
            cls = [c for c in classes_do_universo(tx, u) if c in wide.columns]
            res[f"po_{u}"] = wide[cls].sum(axis=1, min_count=0).reindex(res.index)
            res[f"sigilo_{u}"] = (flags[cls] == "X").sum(axis=1).reindex(res.index).fillna(0).astype(int)
        # IDSC por grupo (K fixo = nº de grupos do universo R3)
        grupos = tx[tx.camada.isin(UNIVERSOS["R3"])].set_index("cnae_classe")["grupo"]
        k = grupos.nunique()
        gsum = wide[[c for c in grupos.index if c in wide.columns]].T.groupby(grupos).sum(min_count=1).T
        res["idsc_R3"] = gsum.apply(lambda r: I.idsc(r.dropna().tolist(), k) if r.sum(skipna=True) > 0 else np.nan, axis=1).reindex(res.index)
        # pessoal ocupado com células em sigilo daria uma diversificação enviesada: não calcular
        res.loc[res["sigilo_R3"] > 0, "idsc_R3"] = np.nan
        res["idsc_K"] = k
        if "unidades_locais" in set(df.variavel):
            # Unidades locais não sofrem desidentificação no CEMPRE: cobertura municipal completa
            ul = df[(df.variavel == "unidades_locais")]
            ult = ul[ul.cnae_classe == "TOTAL"].set_index("cod_territorio")["valor"]
            ulc = ul[ul.cnae_classe != "TOTAL"].pivot_table(index="cod_territorio", columns="cnae_classe", values="valor", aggfunc="first")
            res["ul_total"] = ult
            for u in UNIVERSOS:
                res[f"ul_{u}"] = ulc[[c for c in classes_do_universo(tx, u) if c in ulc.columns]].sum(axis=1, min_count=0).reindex(res.index)
            gul = ulc[[c for c in grupos.index if c in ulc.columns]].T.groupby(grupos).sum(min_count=1).T
            res["idsc_ul_R3"] = gul.apply(lambda r: I.idsc(r.fillna(0).tolist(), k) if r.sum(skipna=True) > 0 else np.nan, axis=1).reindex(res.index)
        res["serie"] = serie
        frames.append(res.reset_index().rename(columns={"cod_territorio": "cod_mun"}))
    if not frames:
        return pd.DataFrame()
    out = pd.concat(frames, ignore_index=True)
    return out


def adicionar_ql(mun: pd.DataFrame, nac: pd.DataFrame) -> pd.DataFrame:
    br = nac[nac.cod == 1].set_index("ano")
    for u in UNIVERSOS:
        share_br = (br[f"po_{u}"] / br["po_total"])
        mun[f"part_{u}"] = 100 * mun[f"po_{u}"] / mun["po_total"]
        mun[f"ql_{u}"] = (mun[f"po_{u}"] / mun["po_total"]) / mun["ano"].map(share_br)
        mun.loc[mun["po_total"].fillna(0) <= 0, f"ql_{u}"] = np.nan
        if f"ul_{u}" in mun.columns and f"ul_{u}" in br.columns:
            share_ul = br[f"ul_{u}"] / br["ul_total"]
            mun[f"ql_ul_{u}"] = (mun[f"ul_{u}"] / mun["ul_total"]) / mun["ano"].map(share_ul)
            mun.loc[mun["ul_total"].fillna(0) <= 0, f"ql_ul_{u}"] = np.nan
    return mun


def idrc_municipal(mun: pd.DataFrame, a0: int, a1: int, u: str = "R2") -> pd.DataFrame:
    x0 = mun[mun.ano == a0].set_index("cod_mun")
    x1 = mun[mun.ano == a1].set_index("cod_mun")
    idx = x0.index.intersection(x1.index)
    rows = []
    for c in idx:
        # comparabilidade: mesmo número de células em sigilo nos dois anos
        comparavel = x0.at[c, f"sigilo_{u}"] == 0 and x1.at[c, f"sigilo_{u}"] == 0
        r = I.idrc(x0.at[c, f"po_{u}"], x1.at[c, f"po_{u}"], x0.at[c, "po_total"], x1.at[c, "po_total"])
        rows.append({"cod_mun": c, "idrc": r["idrc"] if comparavel else np.nan,
                     "g_criativo": r["g_criativo_pct"] if comparavel else np.nan,
                     "g_total": r["g_total_pct"], "comparavel_sigilo": bool(comparavel)})
    return pd.DataFrame(rows)


UL_BASE_MIN = 10  # base mínima de estabelecimentos criativos no ano inicial para taxa de crescimento interpretável


def idrc_ul_municipal(mun: pd.DataFrame, a0: int, a1: int, u: str = "R2", base_min: int = UL_BASE_MIN) -> pd.DataFrame:
    """IDRC sobre unidades locais (sem sigilo no CEMPRE). Exige base inicial >= base_min estabelecimentos."""
    x0 = mun[mun.ano == a0].set_index("cod_mun")
    x1 = mun[mun.ano == a1].set_index("cod_mun")
    rows = []
    for c in x0.index.intersection(x1.index):
        b0 = x0.at[c, f"ul_{u}"]
        r = I.idrc(b0, x1.at[c, f"ul_{u}"], x0.at[c, "ul_total"], x1.at[c, "ul_total"])
        okb = not pd.isna(b0) and b0 >= base_min
        rows.append({"cod_mun": c, "idrc_ul": r["idrc"] if okb else np.nan,
                     "g_ul_criativo": r["g_criativo_pct"] if okb else np.nan, "g_ul_total": r["g_total_pct"]})
    return pd.DataFrame(rows)


def ipec_municipal(mun: pd.DataFrame, anos: list[int], u: str = "R2", ql_min=1.0, massa=MASSA_CRITICA,
                   min_validos: int = 3) -> pd.DataFrame:
    sub = mun[mun.ano.isin(anos)].copy()
    # Com sigilo, po_{u} e ql_{u} são limites inferiores (o total municipal é divulgado). Se o limite inferior já
    # atende aos dois limiares, a especialização é certa; caso contrário, o ano é indeterminado (ausente, nunca zero).
    certo = (sub[f"ql_{u}"] >= ql_min) & (sub[f"po_{u}"] >= massa)
    sub.loc[(sub[f"sigilo_{u}"] > 0) & ~certo, f"ql_{u}"] = np.nan
    rows = []
    for c, g in sub.groupby("cod_mun"):
        g = g.sort_values("ano")
        r = I.ipec(g[f"ql_{u}"].tolist(), g[f"po_{u}"].tolist(), ql_min, massa, min_validos)
        rows.append({"cod_mun": c, **r})
    return pd.DataFrame(rows)


# --------------------------------------------------------------------------- Governança e finanças
def governanca(municipios: pd.DataFrame) -> pd.DataFrame:
    m = pd.read_parquet(SILVER / "munic2021_cultura.parquet")
    comps = ["orgao_gestor", "conselho", "fundo", "plano"]
    res = []
    for _, r in m.iterrows():
        a = I.icic({k: r[k] for k in comps})
        b = I.icic({k: r[k] for k in comps + ["lei_patrimonio", "conferencia_4anos"]})
        c = I.icic({"orgao_gestor": r["orgao_gestor"], "conselho": r["conselho_ativo"], "fundo": r["fundo"], "plano": r["plano"]})
        res.append({"cod_mun": int(r["cod_mun"]), "icic": a["icic"], "icic_parcial": a["icic_parcial"],
                    "icic_6": b["icic"], "icic_conselho_ativo": c["icic"],
                    **{k: r[k] for k in comps + ["conselho_ativo", "secretaria_exclusiva", "lei_patrimonio", "conferencia_4anos"]}})
    return pd.DataFrame(res)


def financas_culturais(pop: pd.DataFrame, defl: pd.DataFrame) -> pd.DataFrame:
    frames = []
    for p in sorted(SILVER.glob("siconfi_cultura_*.parquet")):
        frames.append(pd.read_parquet(p))
    if not frames:
        return pd.DataFrame()
    s = pd.concat(frames, ignore_index=True)
    s["iefc"] = [I.iefc(a, b) for a, b in zip(s.get("cultura_liq"), s.get("total_liq"))]
    s.loc[s.get("total_liq").isna(), "iefc"] = np.nan
    # Municípios que declararam DCA mas sem função 13: despesa cultural = 0 é informação declarada (não ausência)
    s["declarou_dca"] = s["n_itens"].fillna(0) > 0
    s.loc[s.declarou_dca & s.cultura_liq.isna(), "cultura_liq"] = 0.0
    s.loc[s.declarou_dca & s.iefc.isna() & s.total_liq.notna(), "iefc"] = 0.0
    ix = defl.set_index("ano")["indice"]
    s["cultura_liq_real"] = s["cultura_liq"] / s["ano"].map(ix)
    popy = pop.copy()
    # população de referência: ano igual ou mais próximo disponível
    pmap = popy.pivot_table(index="cod_mun", columns="ano", values="populacao", aggfunc="first")
    anos_pop = np.array(sorted(pmap.columns))
    def pp(c, a):
        if c not in pmap.index:
            return np.nan
        best = anos_pop[np.abs(anos_pop - a).argmin()]
        return pmap.at[c, best]
    s["pop_ref"] = [pp(c, a) for c, a in zip(s.cod_mun, s.ano)]
    s["cultura_real_pc"] = s["cultura_liq_real"] / s["pop_ref"]
    return s


def salic_agregado(municipios: pd.DataFrame, defl: pd.DataFrame) -> dict:
    frames = [pd.read_parquet(p) for p in sorted(SILVER.glob("salic_projetos_*.parquet"))]
    if not frames:
        return {}
    s = pd.concat(frames, ignore_index=True)
    for c in ("valor_aprovado", "valor_captado", "valor_solicitado"):
        s[c] = pd.to_numeric(s[c], errors="coerce")
    ix = defl.set_index("ano")["indice"]
    s["aprovado_real"] = s["valor_aprovado"] / s["ano_projeto"].map(ix)
    s["captado_real"] = s["valor_captado"] / s["ano_projeto"].map(ix)
    # Vinculação territorial: município do proponente por nome normalizado dentro da UF
    import unicodedata
    def norm(t):
        t = unicodedata.normalize("NFKD", str(t)).encode("ascii", "ignore").decode().upper().strip()
        return " ".join(t.replace("-", " ").replace("'", " ").split())
    m = municipios.copy()
    m["k"] = m.uf + "|" + m.nome.map(norm)
    s["k"] = s.uf_proponente.fillna("") + "|" + s.municipio_proponente.fillna("").map(norm)
    s = s.merge(m[["k", "cod_mun"]], on="k", how="left")
    vinculo = float(s.cod_mun.notna().mean())
    por_coorte = s.groupby("ano_projeto").agg(projetos=("pronac", "count"),
                                              aprovado=("valor_aprovado", "sum"), captado=("valor_captado", "sum"),
                                              com_aprovacao=("valor_aprovado", lambda v: int((v > 0).sum())),
                                              com_captacao=("valor_captado", lambda v: int((v > 0).sum()))).reset_index()
    por_coorte["iacf"] = 100 * por_coorte.captado / por_coorte.aprovado
    por_uf = s.groupby(["ano_projeto", "uf_proponente"]).agg(aprovado=("valor_aprovado", "sum"), captado=("valor_captado", "sum"),
                                                             projetos=("pronac", "count")).reset_index()
    por_uf["iacf"] = 100 * por_uf.captado / por_uf.aprovado.replace(0, np.nan)
    por_mun = s[s.cod_mun.notna()].groupby(["cod_mun"]).agg(aprovado_real=("aprovado_real", "sum"),
                                                            captado_real=("captado_real", "sum"),
                                                            projetos=("pronac", "count")).reset_index()
    por_mun["cod_mun"] = por_mun.cod_mun.astype(int)
    por_seg = s.groupby(["segmento"]).agg(captado_real=("captado_real", "sum"), projetos=("pronac", "count")).reset_index()
    return {"projetos": s, "por_coorte": por_coorte, "por_uf": por_uf, "por_mun": por_mun, "por_segmento": por_seg,
            "taxa_vinculo_municipal": vinculo}
