from datetime import date, datetime, timezone

import pyarrow.parquet as pq

import ingerir

FONTE = ingerir.FonteLocal(agora=datetime(2026, 6, 10, 12, 0, tzinfo=timezone.utc))


def linhas(pasta):
    return sum(pq.read_metadata(f).num_rows for f in pasta.rglob("*.parquet"))


def test_carga_cria_uma_pasta_por_dia_e_avanca_a_marca(tmp_path):
    r = ingerir.ingerir(desde=date(2026, 6, 1), ate=date(2026, 6, 4), fonte=FONTE, destino=str(tmp_path))
    assert r["dias"] == 3
    assert r["marca_dagua"] == "2026-06-03"
    pastas = sorted(p.name for p in (tmp_path / "pedidos").iterdir())
    assert pastas == ["data_carga=2026-06-01", "data_carga=2026-06-02", "data_carga=2026-06-03"]


def test_incremental_continua_da_marca(tmp_path):
    ingerir.ingerir(desde=date(2026, 6, 1), ate=date(2026, 6, 3), fonte=FONTE, destino=str(tmp_path))
    r = ingerir.ingerir(ate=date(2026, 6, 5), fonte=FONTE, destino=str(tmp_path))
    assert r["dias"] == 3  # 3, 4 e 5 de junho... não: ate é exclusivo, então 2, 3 e 4
    assert r["marca_dagua"] == "2026-06-04"
    r = ingerir.ingerir(ate=date(2026, 6, 5), fonte=FONTE, destino=str(tmp_path))
    assert r["dias"] == 0, "rodar de novo sem dia novo não deve carregar nada"


def test_recarregar_o_dia_nao_duplica(tmp_path):
    fs, raiz = ingerir.abrir_destino(str(tmp_path))
    dia = date(2026, 6, 2)
    ingerir.carregar_dia(FONTE, fs, raiz, dia)
    antes = linhas(tmp_path)
    ingerir.carregar_dia(FONTE, fs, raiz, dia)
    assert linhas(tmp_path) == antes
    assert len(list((tmp_path / "pedidos" / "data_carga=2026-06-02").glob("*.parquet"))) == 1


def test_marca_nunca_volta(tmp_path):
    ingerir.ingerir(desde=date(2026, 6, 1), ate=date(2026, 6, 5), fonte=FONTE, destino=str(tmp_path))
    ingerir.ingerir(desde=date(2026, 6, 2), ate=date(2026, 6, 3), fonte=FONTE, destino=str(tmp_path))
    fs, raiz = ingerir.abrir_destino(str(tmp_path))
    assert ingerir.ler_marca(fs, raiz) == date(2026, 6, 4)
