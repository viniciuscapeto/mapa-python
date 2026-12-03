"""Simula o sistema de origem: um banco SQLite com o tamanho diário de cada banco de dados.

Rodar de novo não duplica nada e só acrescenta os dias que faltam (até hoje).
"""
import argparse
import random
import sqlite3
from datetime import date, timedelta
from pathlib import Path

PASTA = Path(__file__).parent / "dados"
INICIO_SERIE = date(2026, 1, 1)

# banco, servidor, tamanho em 01/01/2026 (GB), crescimento por dia (GB), limite (GB)
BANCOS = [
    ("ERP_PROD", "SRVSQL01", 200.0, 0.60, 600),
    ("DW",       "SRVSQL02", 120.0, 0.35, 280),
    ("RH",       "SRVSQL01",  40.0, 0.05, 100),
    ("FIN",      "SRVORA01",  70.0, 0.12, 150),
    ("MES",      "SRVORA01", 150.0, 0.45, 320),
    ("LAB",      "SRVORA02",   0.5, 0.00,  10),
]


def tamanho(banco, inicial, cresc, dia):
    rnd = random.Random(f"{banco}-{dia}")          # mesmo banco e dia: sempre o mesmo valor
    n = (dia - INICIO_SERIE).days
    return round(inicial + cresc * n + rnd.uniform(-0.3, 0.3), 2)


def main():
    p = argparse.ArgumentParser(description="Gera o banco de origem simulado.")
    p.add_argument("--dias", type=int, default=60, help="quantos dias de histórico (padrão 60)")
    args = p.parse_args()

    PASTA.mkdir(exist_ok=True)
    cn = sqlite3.connect(PASTA / "origem.db")
    cn.execute("CREATE TABLE IF NOT EXISTS bancos(banco TEXT PRIMARY KEY, servidor TEXT, limite_gb REAL)")
    cn.execute("CREATE TABLE IF NOT EXISTS medicoes(data TEXT, banco TEXT, gb REAL, PRIMARY KEY (data, banco))")
    cn.executemany("INSERT OR REPLACE INTO bancos VALUES (?, ?, ?)",
                   [(b, s, lim) for b, s, _, _, lim in BANCOS])

    hoje = date.today()
    linhas = []
    for i in range(args.dias):
        dia = hoje - timedelta(days=args.dias - 1 - i)
        for banco, _, inicial, cresc, _ in BANCOS:
            if banco == "LAB" and dia.toordinal() % 9 == 0:
                continue                             # um banco que às vezes não reporta
            linhas.append((dia.isoformat(), banco, tamanho(banco, inicial, cresc, dia)))
    cn.executemany("INSERT OR IGNORE INTO medicoes VALUES (?, ?, ?)", linhas)
    cn.commit()

    n, ini, fim = cn.execute("SELECT COUNT(*), MIN(data), MAX(data) FROM medicoes").fetchone()
    print(f"origem.db: {n} medições, de {ini} a {fim}")
    cn.close()


if __name__ == "__main__":
    main()
