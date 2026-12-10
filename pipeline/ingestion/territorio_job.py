"""Base territorial, malhas, população, PIB municipal, IPCA, CBO/CNAE e MUNIC (cultura).

Uso: python -m pipeline.ingestion.territorio_job
"""
from __future__ import annotations

import logging
import time

import numpy as np
import pandas as pd

from ..config import SILVER
from ..connectors import ibge
from ..connectors.finance import deflator_anual, ipca_mensal
from ..http import fetch

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
log = logging.getLogger("atlas.territorio")


def munic_cultura() -> pd.DataFrame:
    p = fetch("ibge_munic", "https://ftp.ibge.gov.br/Perfil_Municipios/2021/Base_de_Dados/Base_MUNIC_2021_20240425.xlsx",
              "2021/Base_MUNIC_2021_20240425.xlsx")
    c = pd.read_excel(p, sheet_name="Cultura", dtype=str)
    nr = {"Recusa", "Não informou"}

    def b(series, sim, nao):
        return series.map(lambda v: np.nan if v in nr or pd.isna(v) else (1.0 if v in sim else (0.0 if v in nao else np.nan)))

    out = pd.DataFrame({"cod_mun": c["CodMun"].astype(int)})
    out["orgao_gestor"] = c["Mcul01"].map(lambda v: np.nan if v in nr else (0.0 if v == "Não possui estrutura" else 1.0))
    out["secretaria_exclusiva"] = c["Mcul01"].map(lambda v: np.nan if v in nr else float(v == "Secretaria exclusiva"))
    out["plano"] = b(c["Mcul10"], {"Sim, por instrumento legal", "Sim, mas não é regulamentado por instrumento legal"},
                     {"Não", "Em elaboração"})
    out["conselho"] = b(c["Mcul19"], {"Sim"}, {"Não"})
    out["conselho_ativo"] = c.apply(lambda r: np.nan if r["Mcul19"] in nr or r["Mcul191c"] in nr
                                    else (1.0 if r["Mcul191c"] == "Ativo" else 0.0), axis=1)
    out["fundo"] = b(c["Mcul33"], {"Sim"}, {"Não"})
    out["lei_patrimonio"] = b(c["Mcul15"], {"Sim"}, {"Não"})
    out["conferencia_4anos"] = b(c["Mcul14"], {"Sim"}, {"Não"})
    out["ano_referencia"] = 2021
    return out


def main() -> None:
    mun = ibge.municipios()
    mun.to_parquet(SILVER / "municipios.parquet", index=False)
    log.info("municípios: %d", len(mun))
    time.sleep(ibge.PAUSE)
    ibge.malha_municipios_brasil(); time.sleep(ibge.PAUSE)
    ibge.malha_ufs_brasil(); time.sleep(ibge.PAUSE)

    # População: Censo 2022 (tabela 4709, var 93) e estimativas (tabela 6579, var 9324)
    frames = []
    c22 = ibge.sidra(4709, "n6/all", "93", "2022"); time.sleep(ibge.PAUSE)
    frames.append(pd.DataFrame({"cod_mun": c22["Município (Código)"].astype(int), "ano": 2022, "populacao": c22["valor"], "fonte": "Censo 2022"}))
    for ano in (2021, 2024, 2025):
        e = ibge.sidra(6579, "n6/all", "9324", str(ano)); time.sleep(ibge.PAUSE)
        if not e.empty:
            frames.append(pd.DataFrame({"cod_mun": e["Município (Código)"].astype(int), "ano": ano, "populacao": e["valor"], "fonte": "Estimativas IBGE"}))
    pop = pd.concat(frames, ignore_index=True)
    pop.to_parquet(SILVER / "populacao.parquet", index=False)
    log.info("população: %s", pop.groupby("ano").size().to_dict())

    # PIB municipal (tabela 5938; var 37 = PIB a preços correntes, mil R$)
    meta = ibge.agregado_metadados(5938); time.sleep(ibge.PAUSE)
    fim = int(meta["periodicidade"]["fim"])
    pib = ibge.sidra(5938, "n6/all", "37", f"{fim-2}-{fim}"); time.sleep(ibge.PAUSE)
    pib = pd.DataFrame({"cod_mun": pib["Município (Código)"].astype(int), "ano": pib["Ano (Código)"].astype(int),
                        "pib_mil": pib["valor"]})
    pib.to_parquet(SILVER / "pib_municipal.parquet", index=False)
    log.info("PIB municipal: anos %s", sorted(pib.ano.unique()))

    ipca = ipca_mensal()
    ipca.to_parquet(SILVER / "ipca_mensal.parquet", index=False)
    ultimo_ano_completo = int(ipca.data.dt.year[ipca.data.dt.month == 12].max())
    defl = deflator_anual(ipca, ultimo_ano_completo).rename("indice").reset_index().rename(columns={"data": "ano"})
    defl["ano_base"] = ultimo_ano_completo
    defl.to_parquet(SILVER / "deflator_ipca_anual.parquet", index=False)

    munic_cultura().to_parquet(SILVER / "munic2021_cultura.parquet", index=False)
    log.info("MUNIC cultura ok")


if __name__ == "__main__":
    main()
