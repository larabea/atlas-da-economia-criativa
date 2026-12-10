"""Gera produtos analíticos (Gold) e publica JSON/TopoJSON em public/ para o front-end estático.

Uso: python -m pipeline.publishing.export
Todas as afirmações quantitativas do site e dos relatórios derivam dos arquivos gerados aqui.
"""
from __future__ import annotations

import json
import logging
import math
from datetime import UTC, datetime

import geopandas as gpd
import numpy as np
import pandas as pd
import yaml
from scipy import stats

from ..config import BRONZE, CONFIG, GOLD, METHOD_VERSION, PUBLIC_DATA, PUBLIC_MAPS, SILVER
from ..http import consolidate_manifest
from ..indicators import core as I
from ..transformation import gold as G

log = logging.getLogger("atlas.export")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")


def _clean(o):
    if isinstance(o, float):
        return None if (math.isnan(o) or math.isinf(o)) else round(o, 6)
    if isinstance(o, (np.floating,)):
        return _clean(float(o))
    if isinstance(o, (np.integer,)):
        return int(o)
    if isinstance(o, (np.bool_,)):
        return bool(o)
    if isinstance(o, dict):
        return {str(k): _clean(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [_clean(v) for v in o]
    if isinstance(o, pd.Timestamp):
        return o.isoformat()
    return o


def write(name: str, obj) -> None:
    p = PUBLIC_DATA / name
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(_clean(obj), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    log.info("publicado %s (%.0f KB)", p.name, p.stat().st_size / 1024)


def table(df: pd.DataFrame, cols: list[str]) -> dict:
    d = df[cols].copy()
    return {"cols": cols, "rows": d.astype(object).where(d.notna(), None).values.tolist()}


# ----------------------------------------------------------------------------------------- mapas
def mapas(municipios: pd.DataFrame) -> None:
    import topojson as tp
    src = BRONZE / "ibge_malhas" / "municipios_BR_minima.geojson"
    g = gpd.read_file(src)
    g["cod_mun"] = g["codarea"].astype(int)
    g = g[["cod_mun", "geometry"]]
    t = tp.Topology(g, prequantize=1e5, toposimplify=0.002, topology=True)
    (PUBLIC_MAPS / "municipios.topo.json").write_text(t.to_json(), encoding="utf-8")
    u = gpd.read_file(BRONZE / "ibge_malhas" / "ufs_BR_minima.geojson")
    u["cod_uf"] = u["codarea"].astype(int)
    tu = tp.Topology(u[["cod_uf", "geometry"]], prequantize=1e5, toposimplify=0.01)
    (PUBLIC_MAPS / "ufs.topo.json").write_text(tu.to_json(), encoding="utf-8")
    log.info("mapas publicados")


# ----------------------------------------------------------------------------------------- main
def main() -> None:
    tx = G.taxonomia()
    municipios = pd.read_parquet(SILVER / "municipios.parquet")
    pop = pd.read_parquet(SILVER / "populacao.parquet")
    pib = pd.read_parquet(SILVER / "pib_municipal.parquet")
    defl = pd.read_parquet(SILVER / "deflator_ipca_anual.parquet")
    ano_base_precos = int(defl.ano_base.iloc[0])

    # ---------------- Brasil / UF
    nu = G.nacional_uf(tx)
    nacB = nu["B"]["agregado"]; nacA = nu["A"]["agregado"] if "A" in nu else pd.DataFrame()
    nac_all = pd.concat([nacA, nacB], ignore_index=True)
    nac_all.to_parquet(GOLD / "cempre_brasil_uf.parquet", index=False)
    ufs = municipios.drop_duplicates("cod_uf")[["cod_uf", "uf", "uf_nome", "regiao"]].sort_values("cod_uf")

    # ---------------- Municípios
    munB = G.adicionar_ql(G.cempre_municipal(tx, "B", [2022, 2023, 2024]), nacB)
    munA = G.adicionar_ql(G.cempre_municipal(tx, "A", [2017, 2018, 2019, 2020, 2021]), nacA) if not nacA.empty else pd.DataFrame()
    pd.concat([munA, munB]).to_parquet(GOLD / "cempre_municipal.parquet", index=False)
    anosB = sorted(munB.ano.unique()); ultimo = int(anosB[-1]); primeiro = int(anosB[0])
    anosA = sorted(munA.ano.unique()) if not munA.empty else []

    idrcB = G.idrc_municipal(munB, primeiro, ultimo, "R2").merge(G.idrc_ul_municipal(munB, primeiro, ultimo, "R2"), on="cod_mun", how="outer")
    ipecB = G.ipec_municipal(munB, anosB, "R2", min_validos=3)
    ipecA = G.ipec_municipal(munA, anosA, "R2", min_validos=4) if anosA else pd.DataFrame(columns=["cod_mun", "ipec"])
    gov = G.governanca(municipios)
    fin = G.financas_culturais(pop, defl)
    salic = G.salic_agregado(municipios, defl)

    # ---------------- painel municipal (último ano)
    last = munB[munB.ano == ultimo].copy()
    p24 = pop[pop.ano == pop.ano.max()][["cod_mun", "populacao"]]
    pib_last = pib[pib.ano == pib.ano.max()][["cod_mun", "pib_mil"]].rename(columns={"pib_mil": "pib_mil"})
    painel = municipios.merge(last, on="cod_mun", how="left").merge(p24, on="cod_mun", how="left").merge(pib_last, on="cod_mun", how="left")
    # PIB per capita: população do ano do PIB ou, na falta, do ano disponível mais próximo (empate: o anterior, que é o Censo 2022)
    ano_pib = int(pib.ano.max())
    anos_pop = sorted(pop.ano.unique())
    ano_pop_pib = min(anos_pop, key=lambda a: (abs(a - ano_pib), a))
    pop_pib = pop[pop.ano == ano_pop_pib][["cod_mun", "populacao"]].rename(columns={"populacao": "pop_pib"})
    painel = painel.merge(pop_pib, on="cod_mun", how="left")
    painel["pib_pc"] = painel.pib_mil * 1000 / painel.pop_pib
    painel = painel.merge(idrcB[["cod_mun", "idrc", "g_criativo", "g_total", "idrc_ul", "g_ul_criativo", "g_ul_total"]], on="cod_mun", how="left")
    painel = painel.merge(ipecB[["cod_mun", "ipec"]].rename(columns={"ipec": "ipec_B"}), on="cod_mun", how="left")
    if not ipecA.empty:
        painel = painel.merge(ipecA[["cod_mun", "ipec"]].rename(columns={"ipec": "ipec_A"}), on="cod_mun", how="left")
    else:
        painel["ipec_A"] = np.nan
    painel = painel.merge(gov, on="cod_mun", how="left")
    if not fin.empty:
        fy = int(fin[fin.declarou_dca].ano.max())
        fl = fin[fin.ano == fy][["cod_mun", "iefc", "cultura_liq", "cultura_real_pc", "declarou_dca"]]
        painel = painel.merge(fl, on="cod_mun", how="left")
    else:
        fy = None
        for c in ("iefc", "cultura_liq", "cultura_real_pc", "declarou_dca"):
            painel[c] = np.nan
    if salic:
        sm = salic["por_mun"].copy()
        painel = painel.merge(sm.rename(columns={"captado_real": "salic_captado_real", "aprovado_real": "salic_aprovado_real",
                                                 "projetos": "salic_projetos"}), on="cod_mun", how="left")
        painel["salic_captado_pc"] = painel.salic_captado_real / painel.populacao
    else:
        for c in ("salic_captado_real", "salic_aprovado_real", "salic_projetos", "salic_captado_pc"):
            painel[c] = np.nan
    painel["porte"] = pd.cut(painel.populacao, [0, 20000, 50000, 100000, 500000, 1e9],
                             labels=["até 20 mil", "20–50 mil", "50–100 mil", "100–500 mil", "500 mil ou mais"]).astype(str)

    # ---------------- espacial (Moran / LISA) sobre QL R2 sem sigilo
    from ..spatial.moran import build_weights, lisa, moran_global
    g = gpd.read_file(BRONZE / "ibge_malhas" / "municipios_BR_minima.geojson")
    g["cod_mun"] = g.codarea.astype(int)
    gg = g.merge(painel[["cod_mun", "ql_R2", "ql_ul_R2", "sigilo_R2", "iefc", "icic"]], on="cod_mun", how="inner")
    gg = gg.to_crs(5880)
    esp = {"variavel": "QL de unidades locais, núcleo + aplicada (R2)", "ano": ultimo, "matrizes": {}}
    sel = gg[gg.ql_ul_R2.notna()].reset_index(drop=True)
    sel["log_ql"] = np.log1p(sel.ql_ul_R2)
    for kind in ("queen", "rook", "knn"):
        w, ilhas = build_weights(sel, kind, k=6)
        r = moran_global(sel["log_ql"], w, permutations=999)
        r["ilhas_tratadas"] = len(ilhas)
        esp["matrizes"][kind] = r
    wq, _ = build_weights(sel, "queen")
    lz = lisa(sel["log_ql"], wq, permutations=9999)
    sel["lisa"] = lz["quadrante"].values
    esp["lisa_contagem"] = sel.lisa.value_counts().to_dict()
    esp["n_municipios"] = len(sel)
    esp["nota"] = ("Variável: log(1+QL) calculado sobre unidades locais (estabelecimentos), que o CEMPRE divulga sem sigilo para todos os municípios. "
                   "I global: 999 permutações. LISA: 9.999 permutações condicionais (pseudo p unilateral na direção observada) e correção FDR (Benjamini-Hochberg) a 5%.")
    # Robustez: QL de pessoal ocupado, apenas municípios sem células em sigilo (amostra reduzida e esparsa)
    rob = gg[gg.ql_R2.notna() & (gg.sigilo_R2 == 0)].reset_index(drop=True)
    wr, _ = build_weights(rob, "knn", k=6)
    esp["robustez_pessoal_ocupado"] = {**moran_global(np.log1p(rob.ql_R2), wr, permutations=999), "matriz": "knn (6)",
                                       "nota": "QL de pessoal ocupado; somente municípios sem sigilo no universo R2."}
    for kind in ("queen", "rook"):
        wv, _ = build_weights(gg[gg.iefc.notna()].reset_index(drop=True), kind)
        esp.setdefault("iefc", {})[kind] = moran_global(gg[gg.iefc.notna()].reset_index(drop=True)["iefc"], wv)
    painel = painel.merge(sel[["cod_mun", "lisa"]], on="cod_mun", how="left")
    painel.to_parquet(GOLD / "painel_municipal.parquet", index=False)

    # ---------------- concentração (ICCT) entre municípios e UFs
    icct = []
    for (serie, mun) in (("A", munA), ("B", munB)):
        if mun.empty:
            continue
        for ano, d in mun.groupby("ano"):
            for u in G.UNIVERSOS:
                ok = d[d.po_total.notna()]
                r = I.icct(ok[f"po_{u}"].fillna(0).values, ok.po_total.values)
                gc = I.gini(ok[f"po_{u}"].fillna(0).values); gt = I.gini(ok.po_total.values)
                icct.append({"serie": serie, "ano": int(ano), "universo": u, "escala": "municípios", **r,
                             "gini_criativo": gc, "gini_total": gt})
    for serie, ag in (("A", nacA), ("B", nacB)):
        if ag.empty:
            continue
        for ano, d in ag[ag.cod != 1].groupby("ano"):
            for u in G.UNIVERSOS:
                r = I.icct(d[f"po_{u}"].values, d.po_total.values)
                icct.append({"serie": serie, "ano": int(ano), "universo": u, "escala": "UF", **r,
                             "gini_criativo": I.gini(d[f"po_{u}"].values), "gini_total": I.gini(d.po_total.values)})
    icct = pd.DataFrame(icct)

    # Lorenz (último ano, municípios, R2 e total)
    lz_c = I.lorenz(last.po_R2.fillna(0)); lz_t = I.lorenz(last.po_total.dropna())
    def amostra_lorenz(df, n=101):
        idx = np.linspace(0, len(df) - 1, n).astype(int)
        return df.iloc[idx].values.tolist()

    # ---------------- shift-share UF
    cls_R2 = G.classes_do_universo(tx, "R2")
    ssB = G.shift_share_uf(nu["B"]["po_classes"], cls_R2, primeiro, ultimo)
    ssA = G.shift_share_uf(nu["A"]["po_classes"], cls_R2, 2017, 2021) if "A" in nu else pd.DataFrame()

    # ---------------- IRCC (choque de 2020, série A) — Brasil por grupo e UFs
    ircc = []
    if "A" in nu:
        pc = nu["A"]["po_classes"].set_index(["cod_territorio", "ano"])
        for terr in sorted({t for t, _ in pc.index}):
            for gname, cls in list(tx[tx.camada.isin({"1", "2", "3"})].groupby("grupo").cnae_classe) + [("Total R2", pd.Series(cls_R2))]:
                cls = list(cls)
                try:
                    e19 = pc.loc[(terr, 2019)].reindex(cls).sum(min_count=1)
                    e20 = pc.loc[(terr, 2020)].reindex(cls).sum(min_count=1)
                    e21 = pc.loc[(terr, 2021)].reindex(cls).sum(min_count=1)
                except KeyError:
                    continue
                ircc.append({"cod": int(terr), "grupo": gname, "e2019": e19, "e2020": e20, "e2021": e21,
                             "retracao": bool(e20 < e19) if not (pd.isna(e20) or pd.isna(e19)) else None,
                             "queda_pct": 100 * (e19 - e20) / e19 if (e19 and not pd.isna(e20)) else np.nan,
                             "ircc": I.ircc(e19, e20, e21) if (not pd.isna(e20) and e20 < e19 * (1 - IRCC_QUEDA_MIN)) else np.nan})
    ircc = pd.DataFrame(ircc)

    # ---------------- ISMC (sensibilidade classificatória)
    ismc = []
    for ano, d in nacB[nacB.cod == 1].groupby("ano"):
        r = I.ismc({u: float(d[f"part_{u}"].iloc[0]) for u in G.UNIVERSOS})
        ismc.append({"medida": "Participação no pessoal ocupado (Brasil)", "ano": int(ano), **r,
                     "valores": {u: float(d[f"part_{u}"].iloc[0]) for u in G.UNIVERSOS}})
    # mudança de posição territorial entre universos (UFs)
    ufl = nacB[(nacB.cod != 1) & (nacB.ano == ultimo)]
    rk = {u: ufl.set_index("cod")[f"ql_{u}"].rank(ascending=False) for u in G.UNIVERSOS}
    rho = {f"{a}x{b}": float(stats.spearmanr(rk[a], rk[b]).statistic) for a in G.UNIVERSOS for b in G.UNIVERSOS if a < b}
    desloc = {u: int((rk["R1"] - rk[u]).abs().max()) for u in G.UNIVERSOS}
    # municípios especializados por universo
    espec = {u: int(((last[f"ql_{u}"] >= 1) & (last[f"po_{u}"] >= G.MASSA_CRITICA)).sum()) for u in G.UNIVERSOS}
    ismc.append({"medida": "Municípios com QL ≥ 1 e massa crítica", "ano": ultimo, **I.ismc({u: float(v) for u, v in espec.items()}),
                 "valores": espec})

    # ---------------- Hipóteses
    hip = hipoteses(icct, painel, munB, ipecA, ipecB, ircc, nacA, salic, ultimo, ufs, ufl, rho, ismc, primeiro)

    # ---------------- Validação e sensibilidade
    val = validacao(munB, painel, ultimo)

    # ---------------- Publicação
    rais_info = rais_publicar()
    write("meta.json", {
        "gerado_em": datetime.now(UTC).isoformat(timespec="seconds"),
        "versao_metodologica": METHOD_VERSION,
        "cempre": {"serie_A": [int(min(anosA)), 2021] if anosA else None, "serie_B": [primeiro, ultimo],
                   "municipal_A": [int(a) for a in anosA], "municipal_B": [int(a) for a in anosB]},
        "siconfi_ano": fy, "munic_ano": 2021, "salic_coortes": sorted(int(a) for a in salic["por_coorte"].ano_projeto) if salic else [],
        "populacao_ano": int(pop.ano.max()), "pib_ano": int(pib.ano.max()), "pib_pc_populacao_ano": int(ano_pop_pib), "precos_base": ano_base_precos,
        "rais": {"status": "processada" if rais_info["disponivel"] else "aguardando execução local",
                 "motivo": "" if rais_info["disponivel"] else "Microdados distribuídos apenas por FTP; ver DEPLOYMENT_GUIDE.md"},
        "universos": G.UNIVERSO_NOME, "massa_critica": G.MASSA_CRITICA,
    })
    tx_out = tx.copy()
    write("taxonomia.json", {"classes": tx_out.to_dict(orient="records"),
                             "cbo": pd.read_csv(CONFIG / "taxonomies" / "coaoc_cbo.csv", dtype=str)[
                                 ["codigo_oficial", "descricao", "familia_titulo", "recorte", "camada", "grupo", "segmento_firjan_correspondente", "grau_certeza"]
                             ].to_dict(orient="records"),
                             "universos": G.UNIVERSO_NOME})
    br = nac_all[nac_all.cod == 1].sort_values("ano")
    bcols = ["ano", "serie", "po_total", "ul_total", "sal_total"] + [f"{m}_{u}" for u in G.UNIVERSOS for m in ("po", "part", "ul", "sal", "rem_rel")]
    bcols = [c for c in bcols if c in br.columns]
    classes_br = nu["B"]["po_classes"]
    classes_br = classes_br[(classes_br.cod_territorio == 1)].melt(id_vars=["cod_territorio", "ano"], var_name="cnae_classe", value_name="po")
    write("nacional.json", {
        "serie": table(br, bcols),
        "classes": table(classes_br[classes_br.cnae_classe != "TOTAL"], ["ano", "cnae_classe", "po"]),
        "classes_A": table(nu["A"]["po_classes"][nu["A"]["po_classes"].cod_territorio == 1].melt(id_vars=["cod_territorio", "ano"], var_name="cnae_classe", value_name="po").query("cnae_classe != 'TOTAL'"), ["ano", "cnae_classe", "po"]) if "A" in nu else None,
        "icct": icct.to_dict(orient="records"),
        "lorenz": {"criativo_R2": amostra_lorenz(lz_c), "total": amostra_lorenz(lz_t), "ano": ultimo},
        "ismc": ismc, "rank_spearman_ufs": rho, "deslocamento_max_posicao_uf": desloc,
        "ircc": ircc[ircc.cod == 1].to_dict(orient="records") if not ircc.empty else [],
    })
    ufout = nac_all[nac_all.cod != 1].merge(ufs, left_on="cod", right_on="cod_uf", how="left")
    ucols = ["cod", "uf", "uf_nome", "regiao", "ano", "serie", "po_total"] + [f"{m}_{u}" for u in G.UNIVERSOS for m in ("po", "part", "ql", "rem_rel", "sigilo")]
    ucols = [c for c in ucols if c in ufout.columns]
    write("uf.json", {"serie": table(ufout.sort_values(["cod", "ano"]), ucols),
                      "shift_share_B": ssB.merge(ufs, left_on="cod", right_on="cod_uf").to_dict(orient="records"),
                      "shift_share_A": ssA.merge(ufs, left_on="cod", right_on="cod_uf").to_dict(orient="records") if not ssA.empty else [],
                      "ircc": ircc[(ircc.cod != 1) & (ircc.grupo == "Total R2")].merge(ufs, left_on="cod", right_on="cod_uf").to_dict(orient="records") if not ircc.empty else [],
                      "classes_ultimo": table(nu["B"]["po_classes"].query("cod_territorio != 1 and ano == @ultimo").melt(id_vars=["cod_territorio", "ano"], var_name="cnae_classe", value_name="po").query("cnae_classe != 'TOTAL'"),
                                              ["cod_territorio", "cnae_classe", "po"])})
    pcols = ["cod_mun", "nome", "uf", "cod_uf", "regiao", "cod_rgi", "rgi", "cod_rgint", "rgint", "populacao", "porte", "pib_pc",
             "po_total", "ul_total"] + [f"{m}_{u}" for u in G.UNIVERSOS for m in ("po", "part", "ql", "sigilo", "ul", "ql_ul")] + [
             "idsc_R3", "idsc_ul_R3", "idrc", "g_criativo", "g_total", "idrc_ul", "g_ul_criativo", "g_ul_total", "ipec_B", "ipec_A", "icic", "icic_parcial", "icic_6", "icic_conselho_ativo",
             "orgao_gestor", "conselho", "conselho_ativo", "fundo", "plano", "secretaria_exclusiva", "lei_patrimonio",
             "iefc", "cultura_liq", "cultura_real_pc", "declarou_dca", "salic_captado_real", "salic_projetos", "salic_captado_pc", "lisa"]
    pcols = [c for c in pcols if c in painel.columns]
    write("municipios.json", {"ano": ultimo, **table(painel.sort_values("cod_mun"), pcols)})
    # séries e classes por UF (carregamento sob demanda)
    allmun = pd.concat([munA, munB], ignore_index=True)
    for cod_uf, dfu in municipios.groupby("cod_uf"):
        cods = set(dfu.cod_mun)
        ser = allmun[allmun.cod_mun.isin(cods)][["cod_mun", "ano", "serie", "po_total"] + [f"po_{u}" for u in G.UNIVERSOS] + [f"sigilo_{u}" for u in G.UNIVERSOS]]
        rawp = SILVER / f"cempre_B_mun_{ultimo}.parquet"
        raw = pd.read_parquet(rawp)
        raw = raw[(raw.variavel == "pessoal_ocupado") & (raw.cod_territorio.isin(cods)) & (raw.cnae_classe != "TOTAL")]
        raw = raw[(raw.valor.fillna(0) > 0) | (raw.flag == "X")]
        sic = fin[fin.cod_mun.isin(cods)][["cod_mun", "ano", "cultura_liq", "total_liq", "iefc", "cultura_real_pc", "declarou_dca"]] if not fin.empty else pd.DataFrame()
        write(f"uf/{int(cod_uf)}.json", {"series": table(ser.sort_values(["cod_mun", "ano"]), list(ser.columns)),
                                          "classes": table(raw.rename(columns={"cod_territorio": "cod_mun"}), ["cod_mun", "cnae_classe", "valor", "flag"]),
                                          "siconfi": table(sic, list(sic.columns)) if not sic.empty else None})
    if salic:
        s = salic
        uf_cap = s["por_uf"].groupby("uf_proponente").captado.sum()
        write("financiamento.json", {
            "salic_coortes": s["por_coorte"].to_dict(orient="records"),
            "salic_uf": s["por_uf"].to_dict(orient="records"),
            "salic_segmentos": s["por_segmento"].sort_values("captado_real", ascending=False).to_dict(orient="records"),
            "taxa_vinculo_municipal": s["taxa_vinculo_municipal"], "precos_base": ano_base_precos,
            "siconfi_nacional": fin.groupby("ano").agg(cultura_liq=("cultura_liq", "sum"), total_liq=("total_liq", "sum"),
                                                        cultura_real=("cultura_liq_real", "sum"), entes_declarantes=("declarou_dca", "sum"),
                                                        iefc_mediana=("iefc", "median")).reset_index().to_dict(orient="records") if not fin.empty else [],
            "siconfi_uf": fin.merge(municipios[["cod_mun", "uf"]], on="cod_mun").groupby(["ano", "uf"]).agg(
                cultura_liq=("cultura_liq", "sum"), total_liq=("total_liq", "sum"), entes=("declarou_dca", "sum")).reset_index().to_dict(orient="records") if not fin.empty else [],
            "concentracao": {
                "hhi_captacao_uf": I.hhi(uf_cap.values),
                "gini_captacao_municipios": I.gini(painel.salic_captado_real.fillna(0).values),
                "gini_cultura_municipal": I.gini(painel.cultura_liq.dropna().clip(lower=0).values),
                "lorenz_salic": amostra_lorenz(I.lorenz(painel.salic_captado_real.fillna(0))),
                "lorenz_siconfi": amostra_lorenz(I.lorenz(painel.cultura_liq.dropna().clip(lower=0))),
            },
        })
    write("governanca.json", {
        "ano": 2021,
        "componentes": {c: {"sim": int((gov[c] == 1).sum()), "nao": int((gov[c] == 0).sum()), "ausente": int(gov[c].isna().sum())}
                        for c in ["orgao_gestor", "conselho", "conselho_ativo", "fundo", "plano", "secretaria_exclusiva", "lei_patrimonio", "conferencia_4anos"]},
        "icic_distribuicao": gov.icic.value_counts(dropna=False).sort_index().rename_axis("valor").reset_index(name="n").to_dict(orient="records"),
        "icic_por_porte": painel.groupby("porte").agg(icic=("icic", "mean"), iefc=("iefc", "median"), n=("cod_mun", "count")).reset_index().to_dict(orient="records"),
        "icic_por_uf": painel.groupby("uf").agg(icic=("icic", "mean"), iefc=("iefc", "median")).reset_index().to_dict(orient="records"),
    })
    write("espacial.json", esp)
    write("hipoteses.json", hip)
    write("validacao.json", val)
    tipologia(painel)
    registry()
    consolidate_manifest()
    fontes()
    mapas(municipios)


IRCC_QUEDA_MIN = 0.01  # retração mínima de 1% para que a recuperação seja interpretável


def hipoteses(icct, painel, munB, ipecA, ipecB, ircc, nacA, salic, ultimo, ufs, ufl, rho, ismc, primeiro=None) -> list[dict]:
    import statsmodels.formula.api as smf
    H = []
    # H1
    d = icct[(icct.escala == "municípios") & (icct.serie == "B")]
    H.append({"id": "H1", "status": "testada", "resultado": "suportada" if (d.icct > 1).all() else "parcial",
              "evidencia": d[["ano", "universo", "icct", "hhi_criativo", "hhi_total", "gini_criativo", "gini_total"]].to_dict(orient="records"),
              "nota": "ICCT > 1 indica emprego criativo mais concentrado entre municípios do que o emprego total (mesmo conjunto territorial). Somas municipais são limites inferiores (sigilo)."})
    # H2
    small = painel.populacao < 100_000
    pa = painel.ipec_A == 100; pb = painel.ipec_B == 100
    H.append({"id": "H2", "status": "testada",
              "resultado": "suportada" if (small & pa).sum() > 0 else "não suportada",
              "evidencia": {"municipios_ipec100_A_ate100mil": int((small & pa).sum()), "municipios_ipec100_B_ate100mil": int((small & pb).sum()),
                            "municipios_ipec100_A_total": int(pa.sum()), "municipios_ipec100_B_total": int(pb.sum()),
                            "exemplos": painel[small & pa & pb].sort_values("ql_R2", ascending=False).head(15)[["cod_mun", "nome", "uf", "populacao", "ql_R2", "po_R2"]].to_dict(orient="records")},
              "nota": f"IPEC = 100: QL ≥ 1 e massa crítica ≥ {G.MASSA_CRITICA} em todos os anos válidos (série A: 2017–2021, mín. 4 anos; série B: 2022–{ultimo}, mín. 3 anos). Anos com sigilo contam como especializados apenas quando o limite inferior já atende aos limiares; caso contrário são indeterminados."})
    # H4 — recuperação × diversificação (UFs, choque 2020)
    if not ircc.empty and not nacA.empty:
        ir = ircc[(ircc.cod != 1) & (ircc.grupo == "Total R2")][["cod", "ircc"]]
        H.append({"id": "H4", "status": "testada (exploratória, n=27)", "resultado": "ver evidência",
                  "evidencia": {"ircc_ufs": ir.merge(ufs, left_on="cod", right_on="cod_uf")[["uf", "ircc"]].to_dict(orient="records"),
                                "n_com_retracao": int(ir.ircc.notna().sum())},
                  "nota": "IRCC calculado apenas quando houve retração de pelo menos 1% (pessoal ocupado criativo R2 em 2020 frente a 2019); com retrações pequenas o índice é instável. Associação com diversificação exige estrutura setorial completa (RAIS) — teste formal pendente."})
    # H5 — capacidades institucionais × especialização (associação, não causalidade)
    m = painel[(painel.sigilo_R2 == 0) & painel.icic.notna() & painel.part_R2.notna() & (painel.po_total > 0)].copy()
    m["log_pop"] = np.log(m.populacao); m["log_pib_pc"] = np.log(m.pib_pc)
    m = m.replace([np.inf, -np.inf], np.nan).dropna(subset=["log_pop", "log_pib_pc", "part_R2", "icic"])
    res5 = {}
    if len(m) > 100:
        f = smf.ols("part_R2 ~ icic + log_pop + log_pib_pc + C(uf)", data=m).fit(cov_type="HC1")
        f2 = smf.ols("part_R2 ~ icic + iefc + log_pop + log_pib_pc + C(uf)", data=m.dropna(subset=["iefc"])).fit(cov_type="HC1")
        def coefs(fit):
            ci = fit.conf_int()
            return [{"termo": k, "coef": fit.params[k], "ep": fit.bse[k], "p": fit.pvalues[k], "ic_inf": ci.loc[k, 0], "ic_sup": ci.loc[k, 1]}
                    for k in fit.params.index if not k.startswith("C(uf)")]
        res5 = {"modelo_1": {"especificacao": "part_R2 ~ ICIC + log(pop) + log(PIB pc) + EF de UF; EP robustos HC1", "n": int(f.nobs),
                             "r2": f.rsquared, "coeficientes": coefs(f)},
                "modelo_2": {"especificacao": "part_R2 ~ ICIC + IEFC + log(pop) + log(PIB pc) + EF de UF; EP robustos HC1", "n": int(f2.nobs),
                             "r2": f2.rsquared, "coeficientes": coefs(f2)}}
        mu = painel[painel.icic.notna() & (painel.ul_total > 0)].copy()
        mu["part_ul_R2"] = 100 * mu.ul_R2 / mu.ul_total
        mu["log_pop"] = np.log(mu.populacao); mu["log_pib_pc"] = np.log(mu.pib_pc)
        mu = mu.replace([np.inf, -np.inf], np.nan).dropna(subset=["log_pop", "log_pib_pc", "part_ul_R2", "icic"])
        f3 = smf.ols("part_ul_R2 ~ icic + log_pop + log_pib_pc + C(uf)", data=mu).fit(cov_type="HC1")
        res5["modelo_3_unidades_locais"] = {"especificacao": "participação de unidades locais R2 ~ ICIC + log(pop) + log(PIB pc) + EF de UF; EP robustos HC1 (todos os municípios, sem sigilo)",
                                            "n": int(f3.nobs), "r2": f3.rsquared, "coeficientes": coefs(f3)}
        b = next(c for c in res5["modelo_1"]["coeficientes"] if c["termo"] == "icic")
        def sinal(c):
            return "positiva" if c["p"] < 0.05 and c["coef"] > 0 else ("negativa" if c["p"] < 0.05 else "nula")
        b3 = next(c for c in res5["modelo_3_unidades_locais"]["coeficientes"] if c["termo"] == "icic")
        s1, s3 = sinal(b), sinal(b3)
        if s1 == s3:
            resultado = {"positiva": "associação positiva", "negativa": "associação negativa", "nula": "sem associação estatisticamente significativa"}[s1]
        else:
            resultado = f"inconclusiva: associação {s3} no modelo de cobertura completa (unidades locais) e {s1} na amostra sem sigilo (pessoal ocupado)"
    else:
        resultado = "amostra insuficiente"
    H.append({"id": "H5", "status": "testada (corte transversal)", "resultado": resultado, "evidencia": res5,
              "nota": "Modelos 1 e 2: amostra restrita a municípios sem sigilo no universo R2 (viés de seleção para municípios maiores). Modelo 3: participação em unidades locais, cobertura completa. O resultado resume o modelo 1; ver os três. Associação condicional; não identifica efeito causal. MUNIC 2021 × CEMPRE do último ano."})
    # H6 — concentração do financiamento × emprego criativo (UFs)
    if salic:
        cap = salic["por_uf"].groupby("uf_proponente").captado.sum()
        emp = ufl.merge(ufs, left_on="cod", right_on="cod_uf").set_index("uf")["po_R2"]
        idx = cap.index.intersection(emp.index)
        hc, he = I.hhi(cap.reindex(idx).values), I.hhi(emp.reindex(idx).values)
        H.append({"id": "H6", "status": "testada", "resultado": "suportada" if hc > he else "não suportada",
                  "evidencia": {"hhi_captacao_salic_uf": hc, "hhi_emprego_criativo_uf": he, "razao": hc / he, "n_ufs": len(idx),
                                "participacao_sp_rj_captacao": float(cap.reindex(["SP", "RJ"]).sum() / cap.sum()),
                                "participacao_sp_rj_emprego": float(emp.reindex(["SP", "RJ"]).sum() / emp.reindex(idx).sum())},
                  "nota": "Captação pela UF do proponente (não do local de realização). Coortes SALIC somadas."})
    # H8
    H.append({"id": "H8", "status": "testada", "resultado": "suportada" if ismc[0]["ismc"] > 20 else "fraca",
              "evidencia": {"ismc": ismc, "spearman_rank_ufs": rho}, "nota": "Amplitude entre universos admissíveis; não é intervalo de confiança."})
    # H10 — especialização, massa e dinamismo são dimensões distintas. Medidas de estabelecimentos (cobertura completa).
    d = painel[painel.ql_ul_R2.notna() & painel.idrc_ul.notna() & painel.ul_R2.notna()]
    if len(d) > 30:
        top = lambda s: s >= s.quantile(0.9)
        tq, tm, td = top(d.ql_ul_R2), top(d.ul_R2), top(d.idrc_ul)
        H.append({"id": "H10", "status": "testada", "resultado": "suportada" if (tq & tm & td).sum() < 0.5 * tq.sum() else "não suportada",
                  "evidencia": {"n": len(d), "spearman_ql_massa": float(stats.spearmanr(d.ql_ul_R2, d.ul_R2).statistic),
                                "spearman_ql_idrc": float(stats.spearmanr(d.ql_ul_R2, d.idrc_ul).statistic),
                                "spearman_massa_idrc": float(stats.spearmanr(d.ul_R2, d.idrc_ul).statistic),
                                "decil_superior_nas_tres": int((tq & tm & td).sum()), "decil_superior_ql": int(tq.sum())},
                  "nota": f"Unidades locais (estabelecimentos) do universo R2, {primeiro}–{ultimo}: QL, número de estabelecimentos (massa) e IDRC de estabelecimentos, "
                          f"municípios com pelo menos {G.UL_BASE_MIN} estabelecimentos criativos no ano inicial. Critério: menos da metade do decil superior do QL também está no decil superior das outras duas medidas. "
                          f"Com pessoal ocupado, o IDRC só é calculável em {int(painel.idrc.notna().sum())} municípios sem sigilo e com base positiva."})
    else:
        H.append({"id": "H10", "status": "não testada", "resultado": "amostra insuficiente", "evidencia": {"n": len(d)}, "nota": ""})
    for h, motivo in (("H3", "Requer cruzamento CNAE × CBO (RAIS) — aguardando execução local do pipeline RAIS."),
                      ("H7", "Requer INEP (concluintes) e Novo CAGED (admissões) harmonizados — CAGED aguardando execução local."),
                      ("H9", "Requer densidade de competências (RAIS/CBO) e infraestrutura digital (ANATEL) — não integrada nesta versão.")):
        H.append({"id": h, "status": "não testada", "resultado": "bloqueada por dados", "evidencia": {}, "nota": motivo})
    return sorted(H, key=lambda x: int(x["id"][1:]))


def validacao(munB, painel, ultimo) -> dict:
    out = {}
    # Sensibilidade do IPEC aos limiares
    sens = []
    for qmin in (1.0, 1.25, 1.5):
        for massa in (20, 50, 100):
            r = G.ipec_municipal(munB, sorted(munB.ano.unique()), "R2", qmin, massa, 3)
            sens.append({"ql_min": qmin, "massa": massa, "ipec100": int((r.ipec == 100).sum()), "validos": int(r.ipec.notna().sum())})
    out["ipec_sensibilidade"] = sens
    # Validade convergente: ICIC × IEFC; discriminante: ICIC × QL
    d = painel[["icic", "iefc", "ql_ul_R2", "idsc_ul_R3", "cultura_real_pc", "salic_captado_pc"]].dropna()
    out["correlacoes_spearman"] = {"n": len(d), "matriz": d.corr(method="spearman").round(4).to_dict()}
    # ICIC: variantes
    v = painel[["icic", "icic_6", "icic_conselho_ativo"]].dropna()
    out["icic_variantes_spearman"] = v.corr(method="spearman").round(4).to_dict()
    # Cobertura e sigilo
    out["cobertura"] = {"municipios": len(painel), "com_po_total": int(painel.po_total.notna().sum()),
                        "sem_sigilo_R2": int((painel.sigilo_R2 == 0).sum()), "com_icic": int(painel.icic.notna().sum()),
                        "com_iefc": int(painel.iefc.notna().sum()), "com_idrc": int(painel.idrc.notna().sum()),
                        "com_idrc_ul": int(painel.idrc_ul.notna().sum()), "com_ql_ul": int(painel.ql_ul_R2.notna().sum())}
    out["ipdc"] = {"publicado": False,
                   "motivo": "Cobertura insuficiente: dimensões Inovação e transversalidade e Ativos territoriais sem dados integrados; Trabalho e talentos sem RAIS. Publicado apenas o painel multidimensional (seção 13.15 da especificação)."}
    return out


def tipologia(painel: pd.DataFrame) -> None:
    from sklearn.cluster import KMeans
    from sklearn.metrics import adjusted_rand_score, silhouette_score
    from sklearn.preprocessing import StandardScaler
    cols = ["ql_ul_R2", "idsc_ul_R3", "icic", "iefc"]
    d = painel.dropna(subset=cols + ["populacao"]).copy()
    d["log_pop"] = np.log(d.populacao)
    X = StandardScaler().fit_transform(np.c_[np.log1p(d[cols[0]]), d[cols[1:]].values, d.log_pop])
    res = []
    for k in range(3, 7):
        labs = [KMeans(k, n_init=20, random_state=s).fit_predict(X) for s in range(5)]
        ari = np.mean([adjusted_rand_score(labs[0], l) for l in labs[1:]])
        res.append({"k": k, "silhueta": float(silhouette_score(X, labs[0])), "estabilidade_ari": float(ari)})
    best = max(res, key=lambda r: r["silhueta"] if r["estabilidade_ari"] > 0.8 else -1)
    km = KMeans(best["k"], n_init=20, random_state=0).fit(X)
    d["tipo"] = km.labels_
    perfil = d.groupby("tipo").agg(n=("cod_mun", "count"), ql_ul_R2=("ql_ul_R2", "median"), idsc_ul_R3=("idsc_ul_R3", "median"),
                                   icic=("icic", "mean"), iefc=("iefc", "median"), pop_mediana=("populacao", "median")).reset_index()
    write("tipologia.json", {"avaliacao": res, "k_escolhido": best["k"], "perfil": perfil.to_dict(orient="records"),
                             "membros": d[["cod_mun", "tipo"]].values.tolist(),
                             "nota": "Tipologia exploratória (k-means sobre log(1+QL de unidades locais R2), IDSC de unidades locais, ICIC, IEFC e log da população, padronizados). Não é ranking."})


def rais_publicar() -> dict:
    """Publica resultados da RAIS se o pipeline local (`python -m pipeline rais`) tiver sido executado."""
    anos = sorted(int(f.stem.split("_")[-1]) for f in GOLD.glob("rais_trident_*.parquet"))
    if not anos:
        out = {"disponivel": False, "motivo": "Microdados da RAIS distribuídos apenas por FTP; executar `python -m pipeline rais --anos 2023` localmente (DEPLOYMENT_GUIDE.md)."}
        write("rais.json", out)
        return out
    trident = []
    for a in anos:
        t = pd.read_parquet(GOLD / f"rais_trident_{a}.parquet").reset_index()
        trident += [{"ano": a, "grupo": r.grupo, "vinculos": float(r.vinculos)} for r in t.itertuples()]
    a = anos[-1]
    itci = pd.read_parquet(GOLD / f"rais_itci_{a}.parquet")
    itci["cod_mun6"] = itci.cod_mun6.astype(int)
    iicc = pd.read_parquet(GOLD / f"rais_iicc_{a}.parquet")
    iicc["divisao"] = iicc.cnae_subclasse.str[:2]
    div = iicc.groupby("divisao")[["vinculos", "criativos"]].sum().reset_index()
    div["iicc"] = 100 * div.criativos / div.vinculos.replace(0, np.nan)
    out = {"disponivel": True, "anos": anos, "ano": a, "trident": trident,
           "itci": table(itci, ["cod_mun6", "vinculos_industria", "criativos_industria", "itci", "itci_nao_criativa"]),
           "iicc_divisao": div.to_dict(orient="records"),
           "nota": "RAIS (vínculos em 31/12), universo R2 da COAOC. Município com 6 dígitos (código RAIS)."}
    write("rais.json", out)
    return out


def registry() -> None:
    reg = yaml.safe_load((CONFIG / "indicators" / "registry.yaml").read_text(encoding="utf-8"))
    write("indicadores.json", reg)


def fontes() -> None:
    reg = yaml.safe_load((CONFIG / "sources" / "registry.yaml").read_text(encoding="utf-8"))
    man = json.loads((BRONZE.parent / "metadata" / "source_manifest.json").read_text(encoding="utf-8"))
    for s in reg["fontes"]:
        for sid in s.get("source_ids", []):
            m = man["sources"].get(sid)
            if m:
                s.setdefault("coletas", {})[sid] = {k: m[k] for k in ("n_files", "bytes", "last_collected", "set_sha256")}
    write("fontes.json", reg)


if __name__ == "__main__":
    main()
