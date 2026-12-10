"""Cliente HTTP controlado: retentativas, cache em disco, hash e manifesto.

Cada download é registrado em data/metadata/source_manifest.json com URL,
data de coleta, tamanho e SHA-256, permitindo auditoria e idempotência.
"""
from __future__ import annotations

import hashlib
import json
import logging
import threading
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import httpx
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential

from .config import BRONZE, HTTP_TIMEOUT, MAX_DOWNLOAD_BYTES, METADATA, USER_AGENT

log = logging.getLogger("atlas.http")

_client: httpx.Client | None = None
_manifest_lock = threading.Lock()


def client() -> httpx.Client:
    global _client
    if _client is None:
        _client = httpx.Client(
            headers={"User-Agent": USER_AGENT, "Accept": "*/*"},
            timeout=HTTP_TIMEOUT,
            follow_redirects=True,
        )
    return _client


class TransientHTTPError(Exception):
    pass


@retry(
    retry=retry_if_exception_type((httpx.TransportError, TransientHTTPError)),
    wait=wait_exponential(multiplier=2, min=2, max=60),
    stop=stop_after_attempt(6),
    reraise=True,
)
def _get(url: str, params: dict | None = None) -> httpx.Response:
    r = client().get(url, params=params)
    if r.status_code in (429, 500, 502, 503, 504):
        raise TransientHTTPError(f"{r.status_code} em {url}")
    if r.status_code == 200 and b"Attention Required! | Cloudflare" in r.content[:2000]:
        # proteção anti-robô do IBGE: aguardar e tentar de novo
        time.sleep(15)
        raise TransientHTTPError(f"Cloudflare challenge em {url}")
    r.raise_for_status()
    if len(r.content) > MAX_DOWNLOAD_BYTES:
        raise ValueError(f"Resposta excede limite de tamanho: {url}")
    return r


def sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def safe_relpath(name: str) -> Path:
    """Impede path traversal em nomes derivados de URLs ou arquivos compactados."""
    p = Path(name)
    if p.is_absolute() or ".." in p.parts:
        raise ValueError(f"Caminho inseguro: {name}")
    return p


DOWNLOAD_LOG = METADATA / "downloads.jsonl"


def record(source_id: str, url: str, path: Path, content: bytes, extra: dict | None = None) -> None:
    """Registra o download em log JSONL (append, seguro entre threads)."""
    entry = {
        "file": str(path.relative_to(BRONZE.parent.parent)),
        "source_id": source_id,
        "url": url,
        "collected_at": datetime.now(UTC).isoformat(timespec="seconds"),
        "bytes": len(content) if content else (extra or {}).get("bytes_on_disk"),
        "sha256": sha256_bytes(content) if content else None,
        **(extra or {}),
    }
    line = json.dumps(entry, ensure_ascii=False) + "\n"
    with _manifest_lock, open(DOWNLOAD_LOG, "a", encoding="utf-8") as fh:
        fh.write(line)


def consolidate_manifest() -> dict[str, Any]:
    """Gera data/metadata/source_manifest.json agregado por fonte.

    Para fontes com milhares de respostas (p.ex. SICONFI), registra contagem,
    bytes e um hash de conjunto (SHA-256 da lista ordenada de hashes).
    """
    entries: dict[str, dict] = {}
    if DOWNLOAD_LOG.exists():
        for ln in DOWNLOAD_LOG.read_text(encoding="utf-8").splitlines():
            if ln.strip():
                e = json.loads(ln)
                entries[e["file"]] = e  # última coleta prevalece
    by_src: dict[str, list] = {}
    for e in entries.values():
        by_src.setdefault(e["source_id"], []).append(e)
    out: dict[str, Any] = {"generated_at": datetime.now(UTC).isoformat(timespec="seconds"), "sources": {}}
    for src, es in sorted(by_src.items()):
        es.sort(key=lambda x: x["file"])
        hashes = "".join(x.get("sha256") or "" for x in es)
        rec = {
            "n_files": len(es),
            "bytes": int(sum(x.get("bytes") or 0 for x in es)),
            "first_collected": min(x["collected_at"] for x in es),
            "last_collected": max(x["collected_at"] for x in es),
            "set_sha256": hashlib.sha256(hashes.encode()).hexdigest(),
        }
        if len(es) <= 40:
            rec["files"] = [{k: x.get(k) for k in ("file", "url", "collected_at", "bytes", "sha256")} for x in es]
        else:
            rec["example_url"] = es[0]["url"]
        out["sources"][src] = rec
    (METADATA / "source_manifest.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    return out


def fetch(source_id: str, url: str, rel: str, params: dict | None = None, refresh: bool = False) -> Path:
    """Baixa `url` para data/raw/<source_id>/<rel>, com cache idempotente."""
    dest = BRONZE / source_id / safe_relpath(rel)
    if dest.exists() and not refresh:
        return dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    r = _get(url, params)
    tmp = dest.with_suffix(dest.suffix + ".part")
    tmp.write_bytes(r.content)
    tmp.replace(dest)
    record(source_id, str(r.url), dest, r.content)
    log.info("baixado %s (%d bytes)", dest, len(r.content))
    return dest


def fetch_json(source_id: str, url: str, rel: str, params: dict | None = None, refresh: bool = False) -> Any:
    p = fetch(source_id, url, rel, params=params, refresh=refresh)
    return json.loads(p.read_text(encoding="utf-8"))
