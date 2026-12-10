"""Coleta SALIC por coorte (ano do projeto). Uso: python -m pipeline.ingestion.salic_job 2019 2020 ..."""
import logging
import sys

from ..config import SILVER
from ..connectors.finance import salic_projetos

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")

if __name__ == "__main__":
    for ano in [int(a) for a in sys.argv[1:]] or [2023]:
        df = salic_projetos(ano_projeto=ano)
        df.to_parquet(SILVER / f"salic_projetos_{ano}.parquet", index=False)
        logging.info("SALIC %s: %d projetos", ano, len(df))
