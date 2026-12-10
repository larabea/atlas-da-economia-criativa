"""Qualidade dos dados publicados em public/data (executa após `python -m pipeline publicar`)."""
import json
import math
import re
from pathlib import Path

import pandas as pd
import pytest

ROOT = Path(__file__).resolve().parents[2]
PUB = ROOT / "public" / "data"
pytestmark = pytest.mark.skipif(not (PUB / "meta.json").exists(), reason="dados ainda não publicados")


def J(name):
    return json.loads((PUB / name).read_text(encoding="utf-8"))


def table(t):
    return pd.DataFrame(t["rows"], columns=t["cols"])


@pytest.fixture(scope="module")
def mun():
    return table(J("municipios.json"))


def test_json_valido_e_sem_nan_literal():
    for p in PUB.rglob("*.json"):
        txt = p.read_text(encoding="utf-8")
        assert not re.search(r"[:\[,]\s*-?(NaN|Infinity)\b", txt), p.name
        json.loads(txt)


def test_cobertura_territorial(mun):
    assert mun.cod_mun.is_unique
    assert mun.cod_mun.astype(str).str.fullmatch(r"\d{7}").all()
    assert len(mun) >= 5570
    assert set(mun.uf.dropna()) == {"AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR",
                                    "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"}


def test_universos_aninhados(mun):
    d = mun.dropna(subset=["po_R1", "po_R2", "po_R3"])
    assert (d.po_R1 <= d.po_R2 + 1e-9).all() and (d.po_R2 <= d.po_R3 + 1e-9).all()
    d = mun.dropna(subset=["ul_R1", "ul_R2", "ul_R3"])
    assert (d.ul_R1 <= d.ul_R2).all() and (d.ul_R2 <= d.ul_R3).all()


def test_partes_nao_excedem_total(mun):
    d = mun.dropna(subset=["po_R3", "po_total"])
    assert (d.po_R3 <= d.po_total + 1e-9).all()
    d = mun.dropna(subset=["ul_R3", "ul_total"])
    assert (d.ul_R3 <= d.ul_total).all()


def test_dominios_dos_indicadores(mun):
    for c in ("icic", "icic_6", "icic_conselho_ativo", "idsc_R3", "idsc_ul_R3", "ipec_A", "ipec_B"):
        v = mun[c].dropna()
        assert ((v >= -1e-9) & (v <= 100 + 1e-9)).all(), c
    for c in ("ql_R1", "ql_R2", "ql_R3", "ql_ul_R2"):
        assert (mun[c].dropna() >= 0).all(), c
    v = mun.iefc.dropna()
    assert ((v >= 0) & (v <= 100)).all()


def test_ausencia_nao_vira_zero(mun):
    # QL de pessoal ocupado não é publicado onde há sigilo? O painel guarda o limite inferior; a interface só o exibe sem sigilo.
    # O que não pode ocorrer: município sem dado de MUNIC com ICIC = 0.
    assert mun.icic.isna().sum() > 0
    sem = mun[mun.orgao_gestor.isna() & mun.conselho.isna() & mun.fundo.isna() & mun.plano.isna()]
    assert sem.icic.isna().all()


def test_series_nao_misturadas():
    s = table(J("nacional.json")["serie"])
    assert set(s.serie) <= {"A", "B"}
    assert s[s.serie == "A"].ano.max() <= 2021 and s[s.serie == "B"].ano.min() >= 2022


def test_participacao_nacional_coerente():
    s = table(J("nacional.json")["serie"])
    for u in ("R1", "R2", "R3"):
        calc = 100 * s[f"po_{u}"] / s.po_total
        assert (calc - s[f"part_{u}"]).abs().max() < 1e-6


def test_identidade_shift_share():
    u = J("uf.json")
    for k in ("shift_share_B", "shift_share_A"):
        for r in u[k]:
            # componentes publicados com 6 casas decimais: tolerância de arredondamento
            assert abs(r["variacao"] - (r["nacional"] + r["estrutural"] + r["diferencial"])) < 1e-4


def test_hipoteses_completas_e_bloqueios_declarados():
    h = J("hipoteses.json")
    assert [x["id"] for x in h] == [f"H{i}" for i in range(1, 11)]
    for x in h:
        if x["status"] == "não testada":
            assert x["nota"], x["id"]


def test_ipdc_nao_publicado_sem_cobertura():
    v = J("validacao.json")
    assert v["ipdc"]["publicado"] is False


def test_sem_dados_pessoais():
    padrao_cpf = re.compile(r"\b\d{3}\.\d{3}\.\d{3}-\d{2}\b")
    padrao_cnpj = re.compile(r"\b\d{2}\.\d{3}\.\d{3}/\d{4}-\d{2}\b")
    for p in PUB.rglob("*.json"):
        txt = p.read_text(encoding="utf-8")
        assert not padrao_cpf.search(txt) and not padrao_cnpj.search(txt), p.name
        assert '"cpf' not in txt.lower() and '"cnpj' not in txt.lower(), p.name


def test_metadados_de_proveniencia():
    m = J("meta.json")
    for k in ("gerado_em", "versao_metodologica", "cempre", "massa_critica"):
        assert k in m
    f = J("fontes.json")
    assert any("coletas" in s for s in f["fontes"])


def test_registro_de_indicadores_completo():
    reg = J("indicadores.json")
    nomes = {i["sigla"] for i in reg["indicadores"]}
    for s in ("IDRC", "ITCI", "IICC", "IDSC", "IPEC", "IRCC", "IVOC", "ICIC", "IEFC", "IACF", "IDFT", "IREC", "ICCT", "ISMC", "IPDC"):
        assert s in nomes, s
    for i in reg["indicadores"]:
        assert i.get("categoria") in {"A", "B", "C"}, i["sigla"]


def test_valores_monetarios_finitos():
    fin = J("financiamento.json")
    for r in fin.get("salic_coortes", []):
        for k in ("aprovado", "captado"):
            assert r[k] is None or (math.isfinite(r[k]) and r[k] >= 0)
