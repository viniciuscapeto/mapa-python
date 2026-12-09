#!/usr/bin/env bash
# Instala os pacotes do projeto e um Airflow 3 num venv só dele (em ~/airflow-venv).
# O Codespaces roda este script sozinho ao criar o ambiente. O CI do curso também usa.
set -euo pipefail
cd "$(dirname "$0")/.."
AIRFLOW_VERSION=3.4.0
PY=$(python -c 'import sys; print("%d.%d" % sys.version_info[:2])')

python -m pip install -q -r requirements.txt

# O Airflow fixa versões de muitas bibliotecas (o arquivo de constraints).
# Num venv separado, ele não briga com o dbt. O DAG chama o dbt pelo PATH.
python -m venv "$HOME/airflow-venv"
"$HOME/airflow-venv/bin/pip" install -q "apache-airflow==$AIRFLOW_VERSION" pyarrow requests \
  --constraint "https://raw.githubusercontent.com/apache/airflow/constraints-$AIRFLOW_VERSION/constraints-$PY.txt"
bash .devcontainer/airflow.sh db migrate > /dev/null

echo
echo "Pronto. Para subir o Airflow:  bash .devcontainer/airflow.sh standalone"
echo "Depois abra a porta 8080 (aba PORTS do VS Code)."
