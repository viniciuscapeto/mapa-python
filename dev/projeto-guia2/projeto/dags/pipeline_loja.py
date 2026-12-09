"""DAG do Airflow 3: todo dia às 06:00, carrega o dia que fechou e roda o dbt.

A pasta do projeto fica em /opt/projeto no compose oficial (volume ./:/opt/projeto).
No Codespaces, o .devcontainer/airflow.sh informa a pasta pela variável PROJETO_LOJA.
"""
import os
import sys
from datetime import datetime, timedelta

from airflow.providers.standard.operators.bash import BashOperator
from airflow.sdk import dag, task

PROJETO = os.environ.get("PROJETO_LOJA", "/opt/projeto")


@dag(
    schedule="0 6 * * *",
    start_date=datetime(2026, 12, 1),
    catchup=False,          # ligue (ou use airflow backfill) para carregar dias passados
    max_active_runs=1,      # a marca d'água é uma só: uma execução por vez
    default_args={"retries": 2, "retry_delay": timedelta(minutes=5)},
    tags=["loja", "projeto-guia-2"],
)
def pipeline_loja():

    @task
    def ingerir_dia(logical_date=None, dag_run=None):
        """Carrega o dia anterior ao disparo: às 06:00 do dia 3, carrega o dia 2, que já fechou.

        No Airflow 3, uma execução manual pode vir sem logical_date: aí vale o momento do disparo (run_after).
        """
        sys.path.insert(0, PROJETO)
        import ingerir

        momento = logical_date or dag_run.run_after
        dia = (momento - timedelta(days=1)).date()
        r = ingerir.ingerir(desde=dia, ate=dia + timedelta(days=1))
        if r["linhas"]["pedidos"] == 0:
            raise ValueError(f"nenhum pedido em {dia}: a fonte parou de mandar dados?")
        return r

    dbt_build = BashOperator(
        task_id="dbt_build",
        bash_command=f"cd {PROJETO}/transformar && dbt build --target \"$DBT_TARGET\"",
        env={"DBT_TARGET": os.environ.get("DBT_TARGET", "local")},
        append_env=True,  # mantém as outras variáveis do container (PATH, BRONZE_URI...)
    )

    ingerir_dia() >> dbt_build


pipeline_loja()
