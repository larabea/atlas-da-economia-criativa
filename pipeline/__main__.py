"""CLI do pipeline do Atlas.

Exemplos:
  python -m pipeline tudo                       # coleta incremental + gold + publicação
  python -m pipeline territorio                 # localidades, malhas, população, PIB, IPCA, MUNIC
  python -m pipeline cempre --municipal-anos 2022 2023 2024
  python -m pipeline siconfi --anos 2023 2024
  python -m pipeline salic --anos 2022 2023
  python -m pipeline rais --anos 2023 2024 [--uf RJ]   # requer acesso FTP (execução local)
  python -m pipeline caged --inicio 202001             # requer acesso FTP (execução local)
  python -m pipeline taxonomia                  # regenera COAOC e valida códigos
  python -m pipeline publicar                   # gold + JSON/TopoJSON em public/
  python -m pipeline relatorios                 # PDFs técnicos (ReportLab)
  python -m pipeline validar                    # testes de qualidade de dados
"""
from __future__ import annotations

import argparse
import logging
import subprocess
import sys

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
log = logging.getLogger("atlas")


def _run(mod: str, *args: str) -> None:
    cmd = [sys.executable, "-m", mod, *args]
    log.info("executando: %s", " ".join(cmd))
    subprocess.run(cmd, check=True)


def cmd_rais(anos: list[int], uf: str | None) -> None:
    import pandas as pd

    from .config import GOLD
    from .connectors import mte
    from .transformation import rais

    for ano in anos:
        arquivos = mte.rais_listar(ano)
        if uf:
            arquivos = [a for a in arquivos if uf.upper() in a.upper()]
        frames = []
        for nome in arquivos:
            p = mte.rais_baixar(ano, nome)
            frames.append(rais.agregar(mte.rais_ler_em_blocos(p)))
        agg = pd.concat(frames).groupby(["cod_mun6", "cnae_subclasse", "cbo"], as_index=False).sum()
        agg.to_parquet(GOLD / f"rais_agregado_{ano}.parquet", index=False)
        tri = rais.trident(agg)
        rais.itci_municipal(tri).to_parquet(GOLD / f"rais_itci_{ano}.parquet", index=False)
        rais.iicc_por_subclasse(tri).to_parquet(GOLD / f"rais_iicc_{ano}.parquet", index=False)
        tri.groupby("grupo").vinculos.sum().to_frame().to_parquet(GOLD / f"rais_trident_{ano}.parquet")
        log.info("RAIS %s processada: %d combinações", ano, len(agg))


def main() -> None:
    ap = argparse.ArgumentParser(prog="python -m pipeline", description="Pipeline do Atlas da Economia Criativa Brasileira")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("tudo"); sub.add_parser("territorio"); sub.add_parser("taxonomia"); sub.add_parser("publicar")
    sub.add_parser("relatorios"); sub.add_parser("validar")
    c = sub.add_parser("cempre"); c.add_argument("--municipal-anos", nargs="*", type=int); c.add_argument("--hist-anos", nargs="*", type=int)
    s = sub.add_parser("siconfi"); s.add_argument("--anos", nargs="+", type=int, required=True)
    sa = sub.add_parser("salic"); sa.add_argument("--anos", nargs="+", type=int, required=True)
    r = sub.add_parser("rais"); r.add_argument("--anos", nargs="+", type=int, required=True); r.add_argument("--uf")
    cg = sub.add_parser("caged"); cg.add_argument("--inicio", required=True)
    a = ap.parse_args()

    if a.cmd == "territorio":
        _run("pipeline.ingestion.territorio_job")
    elif a.cmd == "taxonomia":
        subprocess.run([sys.executable, "scripts/build_taxonomy.py"], check=True)
    elif a.cmd == "cempre":
        extra = []
        if a.municipal_anos:
            extra += ["--municipal-anos", *map(str, a.municipal_anos)]
        if a.hist_anos:
            extra += ["--hist-anos", *map(str, a.hist_anos)]
        _run("pipeline.ingestion.cempre_job", *extra)
    elif a.cmd == "siconfi":
        _run("pipeline.ingestion.siconfi_job", *map(str, a.anos))
    elif a.cmd == "salic":
        _run("pipeline.ingestion.salic_job", *map(str, a.anos))
    elif a.cmd == "rais":
        cmd_rais(a.anos, a.uf)
    elif a.cmd == "caged":
        from .connectors import mte
        log.info("Arquivos da competência %s: %s", a.inicio, mte.caged_listar(a.inicio))
        log.info("Processamento do Novo CAGED: ver docs/sources/novo-caged.md (reconciliação MOV/FOR/EXC).")
    elif a.cmd == "publicar":
        _run("pipeline.publishing.export")
    elif a.cmd == "relatorios":
        _run("pipeline.reporting.technical_report")
    elif a.cmd == "validar":
        subprocess.run([sys.executable, "-m", "pytest", "tests/data-quality", "-q"], check=True)
    elif a.cmd == "tudo":
        _run("pipeline.ingestion.territorio_job")
        _run("pipeline.ingestion.cempre_job")
        _run("pipeline.ingestion.siconfi_job", "2022", "2023", "2024")
        _run("pipeline.ingestion.salic_job", "2020", "2021", "2022", "2023")
        _run("pipeline.publishing.export")
        _run("pipeline.reporting.technical_report")


if __name__ == "__main__":
    main()
