#!/usr/bin/env bash
# Roda o comando "airflow" do venv separado, já apontando para a pasta dags/ deste projeto.
#   bash .devcontainer/airflow.sh standalone                         sobe tudo (interface na porta 8080)
#   bash .devcontainer/airflow.sh dags test pipeline_loja $(date -u +%F)  roda o DAG uma vez (carrega ontem)
set -euo pipefail
PROJETO=$(cd "$(dirname "$0")/.." && pwd)
export PROJETO_LOJA="$PROJETO"
export AIRFLOW_HOME="$HOME/airflow"
export AIRFLOW__CORE__DAGS_FOLDER="$PROJETO/dags"
export AIRFLOW__CORE__LOAD_EXAMPLES=False
# para estudo: entra na interface sem login. Não use isso num servidor de verdade.
export AIRFLOW__CORE__SIMPLE_AUTH_MANAGER_ALL_ADMINS=True
exec "$HOME/airflow-venv/bin/airflow" "$@"
