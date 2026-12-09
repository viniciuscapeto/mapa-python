"""Roda o pipeline inteiro no seu PC, sem Airflow: ingestão (API -> bronze) e dbt (prata e ouro).

    python pipeline.py                  # incremental: da marca d'água até ontem
    python pipeline.py --desde 2026-11-01

É o mesmo que o DAG do Airflow faz (dags/pipeline_loja.py), na mesma ordem. Sai com código 1
se alguma etapa falhar, para o agendador (ou o CI) perceber.
"""
import argparse
import contextlib
import logging
import sys
from datetime import date
from pathlib import Path

from dbt.cli.main import dbtRunner

import ingerir

BASE = Path(__file__).parent
log = logging.getLogger("pipeline")


def rodar_dbt(*args):
    """Chama o dbt pelo Python: o mesmo que rodar 'dbt build' dentro da pasta transformar.

    Roda de dentro da pasta porque os caminhos do profiles.yml (../dados/...) são relativos a ela.
    """
    with contextlib.chdir(BASE / "transformar"):
        r = dbtRunner().invoke(list(args))
    if not r.success:
        raise RuntimeError(f"dbt {' '.join(args)} falhou")


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--desde", type=date.fromisoformat, help="backfill a partir deste dia (AAAA-MM-DD)")
    args = ap.parse_args()
    (BASE / "logs").mkdir(exist_ok=True)
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s",
                        handlers=[logging.StreamHandler(), logging.FileHandler(BASE / "logs" / "pipeline.log", encoding="utf-8")])
    try:
        r = ingerir.ingerir(desde=args.desde)
        log.info("ingestão: %s", r)
        rodar_dbt("build")
    except Exception:
        log.exception("pipeline falhou")
        sys.exit(1)
    log.info("pipeline ok")


if __name__ == "__main__":
    main()
