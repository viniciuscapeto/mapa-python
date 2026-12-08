"""A fonte do projeto: a API de uma loja online, simulada.

Gera dados realistas e determinísticos (o mesmo pedido tem sempre os mesmos dados),
e o status dos pedidos muda com o tempo: pago -> enviado -> entregue, ou cancelado.
Funciona de dois jeitos:

    import api_loja; api_loja.consultar("pedidos", {...})   # como biblioteca
    python api_loja.py                                       # como servidor HTTP de verdade

Endpoints (todos paginados com ?pagina=1&por_pagina=100):
    /clientes  e  /pedidos   ?atualizado_desde=...&atualizado_ate=...   (incrementais)
    /produtos                                                           (catálogo completo)
"""
import argparse
import json
import random
import unicodedata
from datetime import date, datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

INICIO = date(2025, 1, 1)  # primeiro dia de vendas da loja
POR_PAGINA_MAX = 500

UFS = ["SP"] * 30 + ["RJ"] * 14 + ["MG"] * 12 + ["PR"] * 7 + ["RS"] * 7 + ["BA"] * 6 + ["SC"] * 5 + \
      ["PE"] * 4 + ["GO"] * 4 + ["CE"] * 4 + ["DF"] * 3 + ["ES"] * 2 + ["PA"] * 2 + ["AM"]
NOMES = ["Ana", "Bruno", "Carla", "Davi", "Eva", "Felipe", "Gabriela", "Hugo", "Isabela", "João",
         "Larissa", "Marcos", "Natália", "Otávio", "Paula", "Rafael", "Sofia", "Tiago", "Vitória", "Yuri"]
SOBRENOMES = ["Silva", "Souza", "Oliveira", "Lima", "Pereira", "Costa", "Rodrigues", "Almeida",
              "Nascimento", "Carvalho", "Gomes", "Martins", "Rocha", "Ribeiro", "Dias", "Reis"]
# id, nome, categoria, preço em jan/2025
PRODUTOS = [
    (1, "Notebook 14 polegadas", "Informática", 3899.0), (2, "Mouse sem fio", "Informática", 89.9),
    (3, "Teclado mecânico", "Informática", 349.0), (4, "Monitor 27 polegadas", "Informática", 1499.0),
    (5, "Headset", "Informática", 259.0), (6, "Smartphone 128 GB", "Celulares", 1999.0),
    (7, "Capa de celular", "Celulares", 49.9), (8, "Carregador rápido", "Celulares", 119.0),
    (9, "Fone bluetooth", "Celulares", 199.0), (10, "Smart TV 50 polegadas", "TV e vídeo", 2799.0),
    (11, "Soundbar", "TV e vídeo", 899.0), (12, "Air fryer", "Casa", 449.0),
    (13, "Cafeteira", "Casa", 299.0), (14, "Liquidificador", "Casa", 189.0),
    (15, "Aspirador robô", "Casa", 1299.0), (16, "Panela de pressão", "Casa", 159.0),
    (17, "Livro de SQL", "Livros", 89.0), (18, "Livro de Python", "Livros", 99.0),
    (19, "Kindle", "Livros", 549.0), (20, "Tênis de corrida", "Esporte", 399.0),
    (21, "Bicicleta aro 29", "Esporte", 1899.0), (22, "Garrafa térmica", "Esporte", 79.9),
    (23, "Cadeira de escritório", "Móveis", 899.0), (24, "Mesa de escritório", "Móveis", 749.0),
]


def _rng(*partes):
    """Gerador aleatório com semente fixa: as mesmas partes dão sempre os mesmos números."""
    return random.Random("-".join(str(p) for p in partes))


def _iso(momento):
    return momento.strftime("%Y-%m-%dT%H:%M:%SZ")


def _ler_iso(texto):
    return datetime.fromisoformat(texto.replace("Z", "+00:00")).astimezone(timezone.utc)


def _meia_noite(dia):
    return datetime(dia.year, dia.month, dia.day, tzinfo=timezone.utc)


def _dias(de, ate):
    """Dias de `de` até `ate` (inclusive), sem passar do início da loja."""
    d = max(de, INICIO)
    while d <= ate:
        yield d
        d += timedelta(days=1)


def preco(produto_id, dia):
    """Preço de tabela no dia: sobe 0,8% ao mês desde jan/2025."""
    base = PRODUTOS[produto_id - 1][3]
    meses = (dia.year - INICIO.year) * 12 + dia.month - INICIO.month
    return round(base * 1.008 ** meses, 2)


# ---------- clientes ----------

def _n_clientes(dia):
    return _rng("ncli", dia).randint(4, 9)


def _cliente(dia, k, agora):
    r = _rng("cli", dia, k)
    nome = f"{r.choice(NOMES)} {r.choice(SOBRENOMES)}"
    usuario = unicodedata.normalize("NFKD", nome.lower()).encode("ascii", "ignore").decode().replace(" ", ".")
    email = f"{usuario}{r.randint(1, 999)}@exemplo.com"
    if r.random() < 0.08:  # sujeira de propósito: e-mail em maiúsculas e com espaço
        email = f" {email.upper()} "
    uf = r.choice(UFS)
    if r.random() < 0.05:  # sujeira de propósito: UF em minúsculas
        uf = uf.lower()
    criado = _meia_noite(dia) + timedelta(seconds=r.randint(0, 86399))
    atualizado = criado
    if r.random() < 0.10:  # 10% dos clientes trocam de e-mail em até 60 dias
        troca = criado + timedelta(days=r.randint(1, 60), seconds=r.randint(0, 86399))
        if troca <= agora:
            email, atualizado = f"{usuario}.novo@exemplo.com", troca
    if criado > agora:
        return None
    return {"id": (dia - INICIO).days * 10 + k + 1, "nome": nome, "email": email, "uf": uf,
            "criado_em": _iso(criado), "atualizado_em": _iso(atualizado)}


# ---------- pedidos ----------

def _n_pedidos(dia):
    r = _rng("nped", dia)
    semana = [1.1, 1.0, 1.0, 1.0, 1.05, 0.8, 0.7][dia.weekday()]
    crescimento = 1 + (dia - INICIO).days / 1000
    return max(5, int(50 * semana * crescimento * r.uniform(0.85, 1.15)))


def _pedido(dia, j, agora):
    r = _rng("ped", dia, j)
    criado = _meia_noite(dia) + timedelta(seconds=int(r.triangular(0, 86399, 70000)))
    if criado > agora:
        return None
    i = (dia - INICIO).days
    dia_cli = INICIO + timedelta(days=r.randint(0, max(i - 1, 0)))
    cliente_id = (dia_cli - INICIO).days * 10 + r.randrange(_n_clientes(dia_cli)) + 1
    itens = []
    for produto_id in sorted(r.sample(range(1, len(PRODUTOS) + 1), r.choice([1, 1, 1, 2, 2, 3, 4]))):
        desconto = r.choice([0, 0, 0, 0.05, 0.10])
        itens.append({"produto_id": produto_id, "quantidade": r.choice([1, 1, 1, 1, 2, 3]),
                      "preco_unitario": round(preco(produto_id, dia) * (1 - desconto), 2)})
    eventos = [("pago", criado)]
    if r.random() < 0.08:
        eventos.append(("cancelado", criado + timedelta(hours=r.randint(1, 48))))
    else:
        enviado = criado + timedelta(days=r.randint(1, 3), seconds=r.randint(0, 3600))
        eventos.append(("enviado", enviado))
        eventos.append(("entregue", enviado + timedelta(days=r.randint(1, 6), seconds=r.randint(0, 3600))))
    status, atualizado = [e for e in eventos if e[1] <= agora][-1]
    return {"id": int(dia.strftime("%Y%m%d")) * 1000 + j, "cliente_id": cliente_id, "status": status,
            "criado_em": _iso(criado), "atualizado_em": _iso(atualizado), "itens": itens}


# ---------- a API ----------

def _registros(endpoint, desde, ate, agora):
    if endpoint == "produtos":
        hoje = agora.date()
        mes = _iso(_meia_noite(hoje.replace(day=1)))
        return [{"id": p[0], "nome": p[1], "categoria": p[2], "preco": preco(p[0], hoje), "atualizado_em": mes}
                for p in PRODUTOS]
    # um registro muda depois de criado: olhamos para trás o bastante para achar as mudanças
    folga, gerar, quantos = {"clientes": (61, _cliente, _n_clientes), "pedidos": (12, _pedido, _n_pedidos)}[endpoint]
    saida = []
    for dia in _dias(desde.date() - timedelta(days=folga), min(ate, agora).date()):
        for k in range(quantos(dia)):
            reg = gerar(dia, k, agora)
            if reg and desde <= _ler_iso(reg["atualizado_em"]) < ate:
                saida.append(reg)
    return saida


def consultar(endpoint, params=None, agora=None):
    """Responde como a API responderia: uma página de registros, ordenados por atualizado_em e id."""
    params = params or {}
    agora = agora or datetime.now(timezone.utc)
    if endpoint not in ("clientes", "pedidos", "produtos"):
        raise LookupError(f"endpoint desconhecido: {endpoint}")
    pagina, por_pagina = int(params.get("pagina", 1)), int(params.get("por_pagina", 100))
    if pagina < 1 or not 1 <= por_pagina <= POR_PAGINA_MAX:
        raise ValueError(f"pagina >= 1 e por_pagina entre 1 e {POR_PAGINA_MAX}")
    desde = _ler_iso(params["atualizado_desde"]) if params.get("atualizado_desde") else _meia_noite(INICIO)
    ate = _ler_iso(params["atualizado_ate"]) if params.get("atualizado_ate") else agora
    regs = sorted(_registros(endpoint, desde, ate, agora), key=lambda x: (x["atualizado_em"], x["id"]))
    ini = (pagina - 1) * por_pagina
    return {"dados": regs[ini:ini + por_pagina], "pagina": pagina, "por_pagina": por_pagina,
            "total": len(regs), "proxima_pagina": pagina + 1 if ini + por_pagina < len(regs) else None}


class _Handler(BaseHTTPRequestHandler):
    falhas = 0.0

    def do_GET(self):
        url = urlparse(self.path)
        params = {k: v[0] for k, v in parse_qs(url.query).items()}
        if random.random() < self.falhas:  # instabilidade de propósito, para testar os retries
            return self._responder(503, {"erro": "servico indisponivel, tente de novo"})
        try:
            self._responder(200, consultar(url.path.strip("/"), params))
        except LookupError as e:
            self._responder(404, {"erro": str(e)})
        except (ValueError, KeyError) as e:
            self._responder(400, {"erro": str(e)})

    def _responder(self, codigo, corpo):
        dados = json.dumps(corpo, ensure_ascii=False).encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(dados)))
        self.end_headers()
        self.wfile.write(dados)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Servidor HTTP da API simulada da loja")
    ap.add_argument("--porta", type=int, default=8000)
    ap.add_argument("--falhas", type=float, default=0.0, help="fração de respostas 503 (ex.: 0.2)")
    args = ap.parse_args()
    _Handler.falhas = args.falhas
    print(f"API da loja em http://localhost:{args.porta}/pedidos  (Ctrl+C para parar)")
    ThreadingHTTPServer(("127.0.0.1", args.porta), _Handler).serve_forever()
