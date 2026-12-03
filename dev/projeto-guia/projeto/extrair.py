"""Extração: copia as medições da origem para a camada bronze, uma pasta por dia.

Idempotente: extrair o mesmo dia de novo substitui a pasta daquele dia.
Uso:  python extrair.py                      (hoje)
      python extrair.py --dia 2026-12-02
      python extrair.py --desde 2026-10-01     (backfill até hoje)
"""
import argparse
import logging
import shutil
import sqlite3
from datetime import date, timedelta
from pathlib import Path

import pandas as pd

BASE = Path(__file__).parent
ORIGEM = BASE / "dados" / "origem.db"
BRONZE = BASE / "dados" / "bronze" / "medicoes"

(BASE / "logs").mkdir(exist_ok=True)
logging.basicConfig(filename=BASE / "logs" / "pipeline.log", level=logging.INFO, encoding="utf-8",
                    format="%(asctime)s %(levelname)-7s extrair     %(message)s")


def extrair_dia(cn, dia):
    """Grava em bronze/medicoes/data=DIA/ as medições do dia. Devolve quantas linhas."""
    df = pd.read_sql("SELECT banco, gb FROM medicoes WHERE data = ?", cn, params=(dia,))
    destino = BRONZE / f"data={dia}"
    if destino.exists():
        shutil.rmtree(destino)                       # reprocessar substitui o dia inteiro
    if df.empty:
        logging.warning("%s: nenhuma medição na origem", dia)
        return 0
    destino.mkdir(parents=True)
    df.to_parquet(destino / "parte-0.parquet", index=False)
    logging.info("%s: %d linhas", dia, len(df))
    return len(df)


def main():
    p = argparse.ArgumentParser(description="Extrai da origem para a bronze.")
    p.add_argument("--dia", default=date.today().isoformat(), help="último dia (AAAA-MM-DD), padrão hoje")
    p.add_argument("--desde", help="primeiro dia, para extrair um período (backfill)")
    a = p.parse_args()

    fim = date.fromisoformat(a.dia)
    dia = date.fromisoformat(a.desde) if a.desde else fim
    total = 0
    cn = sqlite3.connect(ORIGEM)
    try:
        while dia <= fim:
            total += extrair_dia(cn, dia.isoformat())
            dia += timedelta(days=1)
    finally:
        cn.close()
    print(f"bronze: {total} linhas extraídas")


if __name__ == "__main__":
    main()
