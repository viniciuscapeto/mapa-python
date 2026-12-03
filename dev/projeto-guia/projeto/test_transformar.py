import pandas as pd

from transformar import checar, limpar, resumo


def test_limpar_padroniza_e_remove_invalidos():
    bruto = pd.DataFrame({
        "data": ["2026-12-01", "2026-12-01", "2026-12-01", "2026-12-02"],
        "banco": [" erp ", "ERP", "DW", "DW"],
        "gb": [10.0, 11.0, "n/d", -5],
    })
    df = limpar(bruto)
    assert df["banco"].tolist() == ["ERP"]           # DW: 'n/d' e negativo saem
    assert df["gb"].tolist() == [11.0]               # duplicata: fica a última


def test_resumo_status_e_previsao():
    prata = pd.DataFrame({
        "data": pd.to_datetime(["2026-12-01", "2026-12-11"] * 2),
        "banco": ["A", "A", "B", "B"],
        "gb": [80.0, 90.0, 10.0, 10.0],
    })
    bancos = pd.DataFrame({"banco": ["A", "B"], "servidor": ["S1", "S2"], "limite_gb": [100, 100]})
    r = resumo(prata, bancos).set_index("banco")
    assert r.loc["A", "cresc_dia"] == 1.0
    assert r.loc["A", "dias_ate_encher"] == 10
    assert r.loc["A", "status"] == "CRITICO"         # 90% do limite
    assert r.loc["B", "status"] == "OK"
    assert pd.isna(r.loc["B", "dias_ate_encher"])     # não cresce: não enche


def test_checar_dados_velhos():
    prata = pd.DataFrame({"data": pd.to_datetime(["2026-11-01"]), "banco": ["A"], "gb": [1.0]})
    erros, _ = checar(prata, pd.Timestamp("2026-12-01").date())
    assert erros and "velhos" in erros[0]
