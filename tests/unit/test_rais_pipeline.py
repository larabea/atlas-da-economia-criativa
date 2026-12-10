"""Testes do processamento RAIS com microdados SINTÉTICOS (nunca publicados) — leiaute 2022+."""
import io

import py7zr

from pipeline.connectors import mte
from pipeline.transformation import rais

HEADER = ";".join(mte.RAIS_COLS.keys())


def linha(mun, cnae, cbo, ativo="1", rem="1000,00"):
    vals = {k: "" for k in mte.RAIS_COLS}
    vals.update({"Município": mun, "CNAE 2.0 Subclasse": cnae, "CBO Ocupação 2002": cbo, "Vínculo Ativo 31/12": ativo,
                 "Vl Remun Dezembro Nom": rem, "Vl Remun Média Nom": rem})
    return ";".join(vals[k] for k in mte.RAIS_COLS)


def test_streaming_7z_e_trident(tmp_path):
    rows = [
        linha("330455", "5911101", "262405"),   # ocupação criativa em setor criativo → especializado
        linha("330455", "2511000", "262420"),   # designer de produto na indústria (setor não criativo) → integrado
        linha("330455", "5911101", "411005"),   # auxiliar de escritório em setor criativo → suporte
        linha("330455", "2511000", "411005"),   # fora
        linha("330455", "2511000", "262420", ativo="0"),  # inativo em 31/12: ignorado
    ]
    txt = (HEADER + "\n" + "\n".join(rows) + "\n").encode("latin1")
    arq = tmp_path / "RAIS_VINC_PUB_TESTE.7z"
    with py7zr.SevenZipFile(arq, "w") as z:
        z.writef(io.BytesIO(txt), "RAIS_VINC_PUB_TESTE.txt")
    agg = rais.agregar(mte.rais_ler_em_blocos(arq, chunksize=2))
    assert agg.vinculos.sum() == 4
    tri = rais.trident(agg)
    g = tri.groupby("grupo").vinculos.sum().to_dict()
    assert g == {"especializados": 1, "integrados": 1, "suporte": 1, "fora": 1}
    it = rais.itci_municipal(tri)
    # indústria (CNAE 25): 2 vínculos ativos, 1 criativo → ITCI = 50
    assert float(it.itci.iloc[0]) == 50.0


def test_path_traversal_bloqueado(tmp_path):
    import pytest

    from pipeline.http import safe_relpath
    with pytest.raises(ValueError):
        safe_relpath("../../etc/passwd")
    with pytest.raises(ValueError):
        safe_relpath("/abs/path")
