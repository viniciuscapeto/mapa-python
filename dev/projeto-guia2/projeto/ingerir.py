"""Ingestão: API da loja -> camada bronze em Parquet, uma pasta por dia de carga.

Incremental por marca d'água: guarda o último dia carregado e, na próxima execução,
busca só os dias seguintes. Idempotente: carregar o mesmo dia de novo substitui a pasta.

    python ingerir.py                        # da marca d'água até ontem (1ª vez: últimos 30 dias)
    python ingerir.py --desde 2026-11-01     # backfill a partir de uma data
    python ingerir.py --dia 2026-12-05       # recarrega um dia só
    python ingerir.py --url http://localhost:8000   # lê pela API HTTP (python api_loja.py)

O destino vem da variável BRONZE_URI: uma pasta local (padrão: dados/bronze)
ou um bucket S3 (s3://meu-bucket/bronze), com S3_ENDPOINT_URL para MinIO/RustFS.
"""
import argparse
import json
import logging
import os
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlparse

import pyarrow as pa
import pyarrow.fs as pafs
import pyarrow.parquet as pq

import api_loja

BASE = Path(__file__).parent
ENDPOINTS = ["clientes", "produtos", "pedidos"]
DIAS_PRIMEIRA_CARGA = 30
# Partição reservada para a carga inicial de clientes: o dia antes de a loja abrir,
# que nenhuma carga diária vai sobrescrever.
DIA_CARGA_INICIAL = api_loja.INICIO - timedelta(days=1)
POR_PAGINA = 200
log = logging.getLogger("ingestao")


# ---------- a fonte: a mesma interface para a biblioteca e para o HTTP ----------

class FonteLocal:
    """Chama a API simulada direto, sem rede (o padrão; é o que roda no CI e no Airflow)."""

    def __init__(self, agora=None):
        self.agora = agora

    def get(self, endpoint, params):
        return api_loja.consultar(endpoint, params, agora=self.agora)


class FonteHttp:
    """Chama a API por HTTP, com retries e espera crescente (backoff) em falhas temporárias."""

    def __init__(self, url):
        import requests
        from requests.adapters import HTTPAdapter
        from urllib3.util.retry import Retry

        self.url = url.rstrip("/")
        self.sessao = requests.Session()
        if urlparse(self.url).hostname in ("localhost", "127.0.0.1"):
            self.sessao.trust_env = False  # na rede da empresa, o proxy não deve interceptar o localhost
        retry = Retry(total=5, backoff_factor=0.5, status_forcelist=[429, 500, 502, 503, 504])
        self.sessao.mount("http://", HTTPAdapter(max_retries=retry))
        self.sessao.mount("https://", HTTPAdapter(max_retries=retry))

    def get(self, endpoint, params):
        r = self.sessao.get(f"{self.url}/{endpoint}", params=params, timeout=30)
        r.raise_for_status()
        return r.json()


def paginas(fonte, endpoint, params):
    """Percorre todas as páginas: pede a próxima até a API dizer que acabou."""
    pagina = 1
    while pagina:
        resp = fonte.get(endpoint, {**params, "pagina": pagina, "por_pagina": POR_PAGINA})
        yield resp["dados"]
        pagina = resp["proxima_pagina"]


def buscar_dia(fonte, endpoint, dia):
    """Registros de um dia: os alterados no dia (incremental) ou o catálogo inteiro (produtos)."""
    if endpoint == "produtos":
        params = {}
    else:
        ini = datetime(dia.year, dia.month, dia.day, tzinfo=timezone.utc)
        params = {"atualizado_desde": ini.isoformat(), "atualizado_ate": (ini + timedelta(days=1)).isoformat()}
    return [reg for pagina in paginas(fonte, endpoint, params) for reg in pagina]


# ---------- o destino: pasta local ou bucket S3, com a mesma interface (pyarrow.fs) ----------

def abrir_destino(uri):
    """Devolve (sistema de arquivos, caminho raiz) para uma pasta local ou um s3://bucket/prefixo."""
    if uri.startswith("s3://"):
        endpoint = urlparse(os.environ.get("S3_ENDPOINT_URL", ""))
        fs = pafs.S3FileSystem(
            endpoint_override=endpoint.netloc or None,
            scheme=endpoint.scheme or "https",
            region=os.environ.get("AWS_REGION", "us-east-1"),
        )  # usuário e senha vêm de AWS_ACCESS_KEY_ID e AWS_SECRET_ACCESS_KEY
        return fs, uri.removeprefix("s3://").rstrip("/")
    return pafs.LocalFileSystem(), Path(uri).resolve().as_posix()


def gravar_particao(fs, raiz, endpoint, dia, registros):
    """Grava os registros do dia em <raiz>/<endpoint>/data_carga=<dia>/, substituindo o que havia."""
    pasta = f"{raiz}/{endpoint}/data_carga={dia.isoformat()}"
    fs.delete_dir_contents(pasta, missing_dir_ok=True)  # idempotência: recarregar substitui
    if not registros:
        log.warning("%s %s: nenhum registro", endpoint, dia)
        return 0
    fs.create_dir(pasta)
    carregado = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    tabela = pa.Table.from_pylist([{**r, "_carregado_em": carregado} for r in registros])
    pq.write_table(tabela, f"{pasta}/parte-0000.parquet", filesystem=fs)
    return len(registros)


def carregar_dia(fonte, fs, raiz, dia):
    """Carrega os três endpoints de um dia. Devolve {endpoint: linhas}."""
    linhas = {}
    for endpoint in ENDPOINTS:
        linhas[endpoint] = gravar_particao(fs, raiz, endpoint, dia, buscar_dia(fonte, endpoint, dia))
        log.info("%s %s: %d linha(s)", endpoint, dia, linhas[endpoint])
    return linhas


def carga_inicial(fonte, fs, raiz, ate_dia):
    """Primeira execução: traz o cadastro inteiro de clientes até o começo da janela incremental.

    Sem isso, quem se cadastrou antes da primeira carga (e nunca mudou de dados) não chega
    à bronze, e os pedidos dessas pessoas ficam sem cliente. Pedidos não precisam disso:
    só interessam a partir da primeira carga (ou de um backfill).
    """
    ate = datetime(ate_dia.year, ate_dia.month, ate_dia.day, tzinfo=timezone.utc)
    regs = [reg for pagina in paginas(fonte, "clientes", {"atualizado_ate": ate.isoformat()}) for reg in pagina]
    n = gravar_particao(fs, raiz, "clientes", DIA_CARGA_INICIAL, regs)
    log.info("carga inicial: %d cliente(s) cadastrados antes de %s", n, ate_dia)
    return n


# ---------- a marca d'água: o último dia carregado, guardada junto com a bronze ----------

def ler_marca(fs, raiz):
    try:
        with fs.open_input_stream(f"{raiz}/_estado/marca_dagua.json") as f:
            return date.fromisoformat(json.loads(f.read())["ultimo_dia"])
    except FileNotFoundError:
        return None


def gravar_marca(fs, raiz, dia):
    fs.create_dir(f"{raiz}/_estado")
    with fs.open_output_stream(f"{raiz}/_estado/marca_dagua.json") as f:
        f.write(json.dumps({"ultimo_dia": dia.isoformat()}).encode())


def ingerir(ate=None, desde=None, fonte=None, destino=None):
    """Carrega os dias em [desde, ate). Sem `desde`, continua da marca d'água.

    `ate` é exclusivo: o padrão é hoje, ou seja, carrega até ontem (o último dia completo).
    """
    fonte = fonte or FonteLocal()
    fs, raiz = abrir_destino(destino or os.environ.get("BRONZE_URI", str(BASE / "dados" / "bronze")))
    ate = ate or datetime.now(timezone.utc).date()
    marca = ler_marca(fs, raiz)
    if desde is None:
        desde = marca + timedelta(days=1) if marca else ate - timedelta(days=DIAS_PRIMEIRA_CARGA)
    desde = max(desde, api_loja.INICIO)  # antes disso a loja não existia (e a partição da carga inicial fica intacta)
    if marca is None:
        carga_inicial(fonte, fs, raiz, desde)
    dias = [desde + timedelta(days=n) for n in range((ate - desde).days)]
    if not dias:
        log.info("nada a carregar: marca d'água em %s", marca)
    total = {e: 0 for e in ENDPOINTS}
    for dia in dias:
        for endpoint, n in carregar_dia(fonte, fs, raiz, dia).items():
            total[endpoint] += n
        if marca is None or dia > marca:  # a marca só avança, nunca volta
            marca = dia
            gravar_marca(fs, raiz, dia)
    log.info("ingestão ok: %d dia(s), %s; marca d'água em %s", len(dias), total, marca)
    return {"dias": len(dias), "linhas": total, "marca_dagua": marca.isoformat() if marca else None}


def main():
    ap = argparse.ArgumentParser(description="Ingestão da API da loja para a bronze")
    ap.add_argument("--desde", type=date.fromisoformat, help="primeiro dia (AAAA-MM-DD)")
    ap.add_argument("--ate", type=date.fromisoformat, help="dia final, exclusivo (padrão: hoje)")
    ap.add_argument("--dia", type=date.fromisoformat, help="carrega só este dia")
    ap.add_argument("--url", help="URL da API HTTP (padrão: chamar a biblioteca, sem rede)")
    args = ap.parse_args()
    (BASE / "logs").mkdir(exist_ok=True)
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s",
                        handlers=[logging.StreamHandler(), logging.FileHandler(BASE / "logs" / "ingestao.log", encoding="utf-8")])
    fonte = FonteHttp(args.url) if args.url else FonteLocal()
    if args.dia:
        ingerir(desde=args.dia, ate=args.dia + timedelta(days=1), fonte=fonte)
    else:
        ingerir(ate=args.ate, desde=args.desde, fonte=fonte)


if __name__ == "__main__":
    main()
