"""Coleta incremental da despesa municipal em Cultura (SICONFI DCA Anexo I-E).

Uso:  python -m pipeline.ingestion.siconfi_job 2022 2023 2024
Idempotente: respostas já baixadas ficam em data/raw/siconfi e não são refeitas.
Saída: data/interim/siconfi_cultura_<ano>.parquet
"""
from __future__ import annotations

import logging
import sys

import pandas as pd

from ..config import SILVER
from ..connectors.finance import siconfi_cultura_lote
from ..http import fetch_json

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")


def entes_municipais() -> pd.DataFrame:
    data = fetch_json("siconfi", "https://apidatalake.tesouro.gov.br/ords/siconfi/tt/entes", "entes.json")
    df = pd.DataFrame(data["items"])
    return df[df["esfera"] == "M"][["cod_ibge", "ente", "uf", "populacao"]]


def main(anos: list[int]) -> None:
    entes = entes_municipais()
    codigos = sorted(entes["cod_ibge"].astype(int).tolist())
    for ano in anos:
        df = siconfi_cultura_lote(codigos, ano)
        out = SILVER / f"siconfi_cultura_{ano}.parquet"
        df.to_parquet(out, index=False)
        logging.info("SICONFI %s salvo: %d entes, %d com dados", ano, len(df), int(df.get("n_itens", pd.Series()).fillna(0).gt(0).sum()))


if __name__ == "__main__":
    main([int(a) for a in sys.argv[1:]] or [2023])
