from datetime import datetime, timezone

import pytest

import api_loja

AGORA = datetime(2026, 6, 10, 12, 0, tzinfo=timezone.utc)
JANELA = {"atualizado_desde": "2026-06-01T00:00:00Z", "atualizado_ate": "2026-06-02T00:00:00Z"}


def todas_as_paginas(endpoint, params, por_pagina):
    regs, pagina = [], 1
    while pagina:
        resp = api_loja.consultar(endpoint, {**params, "pagina": pagina, "por_pagina": por_pagina}, agora=AGORA)
        regs += resp["dados"]
        pagina = resp["proxima_pagina"]
    return regs


def test_paginacao_traz_tudo_sem_repetir():
    regs = todas_as_paginas("pedidos", JANELA, por_pagina=7)
    ids = [r["id"] for r in regs]
    assert len(ids) == len(set(ids)), "um pedido apareceu em duas páginas"
    assert len(regs) == api_loja.consultar("pedidos", JANELA, agora=AGORA)["total"]


def test_resposta_e_deterministica():
    a = api_loja.consultar("pedidos", JANELA, agora=AGORA)
    b = api_loja.consultar("pedidos", JANELA, agora=AGORA)
    assert a == b


def test_janela_respeita_atualizado_em():
    for r in todas_as_paginas("pedidos", JANELA, por_pagina=100):
        assert "2026-06-01" <= r["atualizado_em"] < "2026-06-02"


def test_produtos_e_o_catalogo_inteiro():
    resp = api_loja.consultar("produtos", {"por_pagina": 500}, agora=AGORA)
    assert resp["total"] == len(api_loja.PRODUTOS)


def test_parametros_invalidos():
    with pytest.raises(ValueError):
        api_loja.consultar("pedidos", {"por_pagina": 10_000}, agora=AGORA)
    with pytest.raises(LookupError):
        api_loja.consultar("vendas", {}, agora=AGORA)
