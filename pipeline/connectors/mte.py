"""Conectores do Ministério do Trabalho e Emprego: CBO, RAIS e Novo CAGED.

RAIS e Novo CAGED são distribuídos exclusivamente por FTP
(ftp://ftp.mtps.gov.br/pdet/microdados/). Não há API REST oficial; este módulo
NÃO inventa uma. O download usa ftplib (biblioteca padrão), em modo passivo,
arquivo a arquivo, e a leitura é feita em streaming por blocos (chunks), sem
carregar a RAIS nacional na memória.

Os arquivos .7z são abertos com py7zr; nomes internos são validados contra
path traversal antes da extração.
"""
from __future__ import annotations

import ftplib
import logging
import os
from collections.abc import Iterator
from pathlib import Path

import pandas as pd
import py7zr

from ..config import BRONZE
from ..http import fetch, record, safe_relpath

log = logging.getLogger("atlas.mte")

CBO_BASE = "https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/cbo/servicos/downloads"
FTP_HOST = os.environ.get("ATLAS_MTE_FTP", "ftp.mtps.gov.br")
RAIS_DIR = "/pdet/microdados/RAIS"
CAGED_DIR = "/pdet/microdados/NOVO CAGED"

# Colunas de interesse da RAIS Vínculos (leiaute 2022+). Os nomes reais variam
# por ano; o mapeamento abaixo é validado contra o cabeçalho de cada arquivo.
RAIS_COLS = {
    "Município": "cod_mun6",
    "CNAE 2.0 Subclasse": "cnae_subclasse",
    "CBO Ocupação 2002": "cbo",
    "Vínculo Ativo 31/12": "ativo_3112",
    "Vl Remun Dezembro Nom": "remun_dez",
    "Vl Remun Média Nom": "remun_media",
    "Escolaridade após 2005": "escolaridade",
    "Sexo Trabalhador": "sexo",
    "Raça Cor": "raca_cor",
    "Faixa Etária": "faixa_etaria",
    "Qtd Hora Contr": "horas",
    "Tipo Vínculo": "tipo_vinculo",
    "Natureza Jurídica": "nat_juridica",
    "Tamanho Estabelecimento": "tamanho_estab",
}


def cbo_tabelas(refresh: bool = False) -> dict[str, pd.DataFrame]:
    out = {}
    for nome in ("ocupacao", "familia", "subgrupo", "subgrupo-principal", "grande-grupo", "sinonimo"):
        p = fetch("mte_cbo", f"{CBO_BASE}/cbo2002-{nome}.csv", f"cbo2002-{nome}.csv", refresh=refresh)
        df = pd.read_csv(p, sep=";", encoding="latin1", dtype=str)
        df.columns = [c.strip().upper() for c in df.columns]
        out[nome] = df
    return out


def _ftp() -> ftplib.FTP:
    f = ftplib.FTP(FTP_HOST, timeout=120)
    f.login()
    f.set_pasv(True)
    f.encoding = "latin-1"
    return f


def rais_listar(ano: int) -> list[str]:
    with _ftp() as f:
        f.cwd(f"{RAIS_DIR}/{ano}")
        return [n for n in f.nlst() if "VINC" in n.upper() and n.lower().endswith(".7z")]


def rais_baixar(ano: int, nome: str) -> Path:
    dest = BRONZE / "mte_rais" / str(ano) / safe_relpath(nome)
    if dest.exists():
        return dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(".part")
    with _ftp() as f, open(tmp, "wb") as fh:
        f.cwd(f"{RAIS_DIR}/{ano}")
        f.retrbinary(f"RETR {nome}", fh.write, blocksize=1 << 20)
    tmp.replace(dest)
    record("mte_rais", f"ftp://{FTP_HOST}{RAIS_DIR}/{ano}/{nome}", dest, dest.read_bytes()[:0],
           {"bytes_on_disk": dest.stat().st_size})
    return dest


def rais_ler_em_blocos(arquivo_7z: Path, chunksize: int = 500_000) -> Iterator[pd.DataFrame]:
    """Extrai o .txt do .7z para disco temporário seguro e o lê em blocos."""
    outdir = arquivo_7z.parent / (arquivo_7z.stem + "_x")
    outdir.mkdir(exist_ok=True)
    with py7zr.SevenZipFile(arquivo_7z, "r") as z:
        names = z.getnames()
        for n in names:
            safe_relpath(n)
        z.extractall(path=outdir)
    for txt in sorted(outdir.rglob("*.txt")) + sorted(outdir.rglob("*.TXT")):
        header = pd.read_csv(txt, sep=";", encoding="latin1", nrows=0).columns
        cols = [c for c in header if c in RAIS_COLS]
        faltando = set(RAIS_COLS) - set(cols)
        if faltando:
            log.warning("%s: colunas ausentes no leiaute: %s", txt.name, sorted(faltando))
        for chunk in pd.read_csv(txt, sep=";", encoding="latin1", usecols=cols, dtype=str,
                                 chunksize=chunksize, decimal=","):
            yield chunk.rename(columns=RAIS_COLS)


def caged_listar(competencia: str) -> list[str]:
    """competencia = 'AAAAMM'. Retorna arquivos MOV/FOR/EXC da competência."""
    ano = competencia[:4]
    with _ftp() as f:
        f.cwd(f"{CAGED_DIR}/{ano}/{competencia}")
        return f.nlst()
