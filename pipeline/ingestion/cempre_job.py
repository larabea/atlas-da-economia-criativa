"""Coleta do Cadastro Central de Empresas (CEMPRE/IBGE) para as classes da COAOC.

Séries (o IBGE separa as séries; o Atlas NÃO as encadeia):
- Série A (2006–2021): tabelas 6450 (por classe CNAE) e 1685 (totais municipais)
- Série B (2022–2024): tabelas 9528 (por classe CNAE) e 9509 (totais municipais)

Variáveis: 706 unidades locais; 707 pessoal ocupado total; 708 pessoal ocupado
assalariado; 662 salários e outras remunerações (mil R$).

Atenção conceitual: "pessoal ocupado" do CEMPRE inclui assalariados, sócios e
proprietários em unidades locais formalmente constituídas; não é igual ao
número de vínculos da RAIS. Valores desidentificados ('X') ficam ausentes,
nunca zero.

Uso: python -m pipeline.ingestion.cempre_job [--municipal-anos 2022 2023 2024] [--hist-anos 2017 ...]
"""
from __future__ import annotations

import argparse
import logging
import re
import time

import pandas as pd

from ..config import CONFIG, SILVER
from ..connectors import ibge

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
log = logging.getLogger("atlas.cempre")

UFS = [11, 12, 13, 14, 15, 16, 17, 21, 22, 23, 24, 25, 26, 27, 28, 29, 31, 32, 33, 35, 41, 42, 43, 50, 51, 52, 53]
VARS = {"706": "unidades_locais", "707": "pessoal_ocupado", "708": "pessoal_assalariado", "662": "salarios_mil"}


def mapa_categorias(tabela: int) -> dict[str, int]:
    """Mapeia código de classe CNAE (5 dígitos) -> id da categoria SIDRA (classificação 12762)."""
    m = ibge.agregado_metadados(tabela)
    out = {}
    for c in m["classificacoes"][0]["categorias"]:
        mm = re.match(r"^(\d{2})\.(\d{2})-(\d)\s", c["nome"])
        if mm:
            out[mm.group(1) + mm.group(2) + mm.group(3)] = c["id"]
        elif c["nome"] == "Total":
            out["TOTAL"] = c["id"]
    return out


def _norm(df: pd.DataFrame, tabela: int, id2cnae: dict[int, str]) -> pd.DataFrame:
    if df.empty:
        return df
    terr_cod = [c for c in df.columns if c.endswith("(Código)") and ("Município" in c or "Unidade da Federação" in c or "Brasil" in c or "Grande Região" in c)][0]
    cat_cod = [c for c in df.columns if "Classificação Nacional de Atividades" in c and c.endswith("(Código)")]
    var_cod = [c for c in df.columns if c.startswith("Variável (Código)")][0]
    ano = [c for c in df.columns if c.startswith("Ano (Código)")][0]
    out = pd.DataFrame({
        "cod_territorio": df[terr_cod].astype(int),
        "ano": df[ano].astype(int),
        "variavel": df[var_cod].map(VARS),
        "valor": df["valor"],
        "flag": df["flag"],
        "tabela": tabela,
    })
    if cat_cod:
        out["cnae_classe"] = df[cat_cod[0]].astype(int).map(id2cnae)
    return out


def coletar_uf_brasil(tabela: int, periodo: str, classes: list[str], cmap: dict[str, int]) -> pd.DataFrame:
    id2cnae = {v: k for k, v in cmap.items()}
    cats = ",".join(str(cmap[c]) for c in classes)
    frames = []
    for v in VARS:
        for nivel in ("n1/all", "n3/all"):
            df = ibge.sidra(tabela, nivel, v, periodo, f"c12762/{cats}")
            frames.append(_norm(df, tabela, id2cnae))
            time.sleep(ibge.PAUSE)
    return pd.concat(frames, ignore_index=True)


def coletar_municipal(tabela: int, ano: int, classes: list[str], cmap: dict[str, int], variaveis=("707", "706", "662")) -> pd.DataFrame:
    id2cnae = {v: k for k, v in cmap.items()}
    cats = ",".join(str(cmap[c]) for c in classes)
    frames = []
    for uf in UFS:
        for v in variaveis:
            df = ibge.sidra(tabela, f"n6/in n3 {uf}", v, str(ano), f"c12762/{cats}",
                            rel=f"t{tabela}_mun_uf{uf}_v{v}_{ano}.json")
            frames.append(_norm(df, tabela, id2cnae))
            time.sleep(ibge.PAUSE)
        log.info("CEMPRE %s %s UF %s ok", tabela, ano, uf)
    return pd.concat(frames, ignore_index=True)


def coletar_totais_municipais(tabela: int, ano: int) -> pd.DataFrame:
    frames = []
    for v in ("707", "706"):
        df = ibge.sidra(tabela, "n6/all", v, str(ano), rel=f"t{tabela}_mun_total_v{v}_{ano}.json")
        frames.append(_norm(df, tabela, {}))
        time.sleep(ibge.PAUSE)
    out = pd.concat(frames, ignore_index=True)
    out["cnae_classe"] = "TOTAL"
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--municipal-anos", nargs="*", type=int, default=[2022, 2023, 2024])
    ap.add_argument("--hist-anos", nargs="*", type=int, default=[2017, 2018, 2019, 2020, 2021])
    ap.add_argument("--sem-uf", action="store_true")
    a = ap.parse_args()
    classes = pd.read_csv(CONFIG / "taxonomies" / "coaoc_cnae_classes.csv", dtype=str)["cnae_classe"].tolist()

    for tab, periodo, tab_tot, anos_mun in ((9528, "2022-2024", 9509, a.municipal_anos),
                                            (6450, "2006-2021", 1685, a.hist_anos)):
        cmap = mapa_categorias(tab)
        faltam = [c for c in classes if c not in cmap]
        if faltam:
            raise SystemExit(f"Classes sem categoria na tabela {tab}: {faltam}")
        serie = "B" if tab == 9528 else "A"
        if not a.sem_uf:
            ufbr = coletar_uf_brasil(tab, periodo, classes + ["TOTAL"], cmap)
            ufbr.to_parquet(SILVER / f"cempre_{serie}_uf_brasil_classes.parquet", index=False)
            log.info("série %s: Brasil/UF salvo (%d linhas)", serie, len(ufbr))
        for ano in anos_mun:
            if serie == "B" and ano < 2022 or serie == "A" and ano > 2021:
                continue
            mun = coletar_municipal(tab, ano, classes, cmap, variaveis=("707", "706", "662") if serie == "B" else ("707",))
            tot = coletar_totais_municipais(tab_tot, ano)
            pd.concat([mun, tot], ignore_index=True).to_parquet(SILVER / f"cempre_{serie}_mun_{ano}.parquet", index=False)
            log.info("série %s: municipal %s salvo", serie, ano)


if __name__ == "__main__":
    main()
