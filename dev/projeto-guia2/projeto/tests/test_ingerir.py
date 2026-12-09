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
    assert r["dias"] == 2  # a 1ª carga foi [1, 3): continua no dia 3 e para antes do 5 -> dias 3 e 4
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


def test_primeira_carga_traz_os_clientes_antigos(tmp_path):
    """Todo pedido carregado tem o seu cliente na bronze, mesmo quem se cadastrou antes da primeira carga.

    Carrega até o "agora" da fonte (10/06): um cliente que mudou depois da janela carregada só
    chega no dia da mudança, e nesse meio-tempo o pedido fica sem cliente (por isso o teste
    de relacionamento no dbt é só um aviso).
    """
    ingerir.ingerir(desde=date(2026, 6, 1), ate=date(2026, 6, 11), fonte=FONTE, destino=str(tmp_path))
    clientes = {i for f in (tmp_path / "clientes").rglob("*.parquet") for i in pq.read_table(f, columns=["id"])["id"].to_pylist()}
    pedidos = [i for f in (tmp_path / "pedidos").rglob("*.parquet") for i in pq.read_table(f, columns=["cliente_id"])["cliente_id"].to_pylist()]
    assert pedidos and all(c in clientes for c in pedidos)
    assert (tmp_path / "clientes" / f"data_carga={ingerir.DIA_CARGA_INICIAL}").is_dir()


def test_backfill_nao_apaga_a_carga_inicial(tmp_path):
    ingerir.ingerir(desde=date(2026, 6, 1), ate=date(2026, 6, 2), fonte=FONTE, destino=str(tmp_path))
    ingerir.ingerir(desde=date(2020, 1, 1), ate=date(2025, 1, 3), fonte=FONTE, destino=str(tmp_path))
    assert list((tmp_path / "clientes" / f"data_carga={ingerir.DIA_CARGA_INICIAL}").glob("*.parquet"))
