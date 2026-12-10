"""A publicação da RAIS usa apenas arquivos gerados pelo pipeline local. Dados sintéticos, isolados em diretório temporário."""
import json

import pandas as pd

from pipeline.publishing import export as E


def test_sem_rais_publica_indisponivel(tmp_path, monkeypatch):
    monkeypatch.setattr(E, "GOLD", tmp_path / "gold"); (tmp_path / "gold").mkdir()
    monkeypatch.setattr(E, "PUBLIC_DATA", tmp_path / "pub")
    out = E.rais_publicar()
    assert out["disponivel"] is False
    assert json.loads((tmp_path / "pub" / "rais.json").read_text())["disponivel"] is False


def test_com_rais_publica_trident_itci_iicc(tmp_path, monkeypatch):
    g = tmp_path / "gold"; g.mkdir()
    monkeypatch.setattr(E, "GOLD", g); monkeypatch.setattr(E, "PUBLIC_DATA", tmp_path / "pub")
    pd.DataFrame({"vinculos": [10.0, 5.0, 3.0, 100.0]}, index=pd.Index(["especializados", "integrados", "suporte", "fora"], name="grupo")).to_parquet(g / "rais_trident_2023.parquet")
    pd.DataFrame({"cod_mun6": ["330455"], "vinculos_industria": [200.0], "criativos_industria": [10.0], "criativos_industria_nao_criativa": [8.0],
                  "itci": [5.0], "itci_nao_criativa": [4.0]}).to_parquet(g / "rais_itci_2023.parquet")
    pd.DataFrame({"cnae_subclasse": ["1011201", "1012101", "5911199"], "vinculos": [50.0, 50.0, 10.0], "criativos": [1.0, 3.0, 9.0], "iicc": [2.0, 6.0, 90.0]}).to_parquet(g / "rais_iicc_2023.parquet")
    out = E.rais_publicar()
    assert out["disponivel"] and out["ano"] == 2023
    div = {d["divisao"]: d for d in out["iicc_divisao"]}
    assert abs(div["10"]["iicc"] - 4.0) < 1e-9 and abs(div["59"]["iicc"] - 90.0) < 1e-9
    assert {r["grupo"] for r in out["trident"]} == {"especializados", "integrados", "suporte", "fora"}
