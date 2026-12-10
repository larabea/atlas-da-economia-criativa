"""Configuração central do pipeline do Atlas da Economia Criativa Brasileira.

Todos os caminhos são relativos à raiz do repositório para garantir
reprodutibilidade em Windows, macOS e Linux.
"""
from __future__ import annotations

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
BRONZE = DATA / "raw"          # arquivos originais, preservados como baixados
SILVER = DATA / "interim"      # dados padronizados e validados
GOLD = DATA / "processed"      # agregados, indicadores e produtos analíticos
METADATA = DATA / "metadata"
CONFIG = ROOT / "config"
PUBLIC_DATA = ROOT / "public" / "data"
PUBLIC_MAPS = ROOT / "public" / "maps"
PUBLIC_REPORTS = ROOT / "public" / "reports"
REPORTS = ROOT / "reports"

USER_AGENT = os.environ.get(
    "ATLAS_USER_AGENT",
    "AtlasEconomiaCriativa/1.0 (academic research; open-source pipeline)",
)
HTTP_TIMEOUT = float(os.environ.get("ATLAS_HTTP_TIMEOUT", "120"))
MAX_DOWNLOAD_BYTES = int(os.environ.get("ATLAS_MAX_DOWNLOAD_BYTES", str(4 * 1024**3)))

# Versão metodológica corrente (COAOC + registro de indicadores)
METHOD_VERSION = "1.0.0"

for p in (BRONZE, SILVER, GOLD, METADATA, PUBLIC_DATA, PUBLIC_MAPS, PUBLIC_REPORTS, REPORTS):
    p.mkdir(parents=True, exist_ok=True)
