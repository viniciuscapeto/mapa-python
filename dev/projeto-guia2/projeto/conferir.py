"""Confere o andamento do projeto-guia 2 (pipeline da loja). Rode a qualquer momento:  python conferir.py

Ele para no primeiro passo que ainda não está pronto e diz o que falta.
"""
import importlib.util
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

BASE = Path(__file__).parent
DADOS = BASE / "dados"
DBT = BASE / "transformar"


def ler(p):
    try:
        return p.read_text(encoding="utf-8")
    except FileNotFoundError:
        return ""


def ambiente():
    # no Codespaces (ou num devcontainer) o próprio container isola os pacotes: lá não precisa de venv
    no_container = os.environ.get("CODESPACES") == "true" or os.environ.get("DEVCONTAINER") == "true"
    if sys.prefix == sys.base_prefix and not no_container:
        return "o venv não está ativo: rode .venv\\Scripts\\activate (Linux/Mac: source .venv/bin/activate)"
    def instalado(modulo):
        try:
            return importlib.util.find_spec(modulo) is not None
        except ModuleNotFoundError:  # o pacote pai não existe (ex.: dbt.adapters sem o dbt)
            return False
    pacotes = {"pyarrow": "pyarrow", "duckdb": "duckdb", "dbt-duckdb": "dbt.adapters.duckdb", "requests": "requests", "pytest": "pytest"}
    faltam = [nome for nome, modulo in pacotes.items() if not instalado(modulo)]
    if faltam:
        return "faltam pacotes: python -m pip install -r requirements.txt  (" + ", ".join(faltam) + ")"
    if not (BASE / ".git").exists():
        return "a pasta ainda não é um repositório: git init"
    gi = ler(BASE / ".gitignore")
    for item in (".venv", "dados", "transformar/target"):
        if item not in gi:
            return f"o .gitignore precisa ter {item}/"


def fonte():
    if not (BASE / "api_loja.py").exists():
        return "copie o api_loja.py (a API simulada da loja) para a pasta do projeto"
    sys.path.insert(0, str(BASE))
    import api_loja
    r = api_loja.consultar("pedidos", {"atualizado_desde": "2026-06-01T00:00:00Z", "atualizado_ate": "2026-06-02T00:00:00Z"})
    if not r["dados"]:
        return "a API simulada não devolveu pedidos: confira o api_loja.py"


def ingestao():
    if not (BASE / "ingerir.py").exists():
        return "crie o ingerir.py"
    bronze = DADOS / "bronze"
    marca = bronze / "_estado" / "marca_dagua.json"
    if not marca.exists():
        return "ainda não há marca d'água: rode python ingerir.py"
    for ep in ("clientes", "produtos", "pedidos"):
        if not list((bronze / ep).glob("data_carga=*/*.parquet")):
            return f"a bronze não tem {ep}: rode python ingerir.py"
    if not list((bronze / "clientes").glob("data_carga=2024-12-31/*.parquet")):
        return "falta a carga inicial de clientes (data_carga=2024-12-31): confira a função carga_inicial no ingerir.py"
    dias = len(list((bronze / "pedidos").glob("data_carga=*")))
    if dias < 7:
        return f"a bronze tem só {dias} dia(s) de pedidos; carregue pelo menos uma semana (python ingerir.py --desde <data>)"


def testes():
    if not list((BASE / "tests").glob("test_*.py")):
        return "crie os testes em tests/ (test_api_loja.py e test_ingerir.py)"
    r = subprocess.run([sys.executable, "-m", "pytest", "-q"], cwd=BASE, capture_output=True, text=True)
    if r.returncode != 0:
        return "o pytest tem testes falhando: rode python -m pytest e leia o erro"


def dbt():
    for f in ("dbt_project.yml", "profiles.yml", "models/sources.yml"):
        if not (DBT / f).exists():
            return f"falta transformar/{f}"
    rr = DBT / "target" / "run_results.json"
    if not rr.exists():
        return "rode o dbt: cd transformar e dbt build"
    res = json.loads(rr.read_text(encoding="utf-8"))
    if res.get("args", {}).get("which") != "build":
        return "o último comando do dbt não foi o build: rode dbt build (ele roda modelos, testes e snapshot)"
    ruins = [r["unique_id"].split(".")[-1] for r in res["results"] if r["status"] in ("error", "fail", "skipped")]
    if ruins:
        return "o último dbt build teve falhas: " + ", ".join(ruins[:5]) + " (rode dbt build e leia o erro)"
    tipos = {r["unique_id"].split(".")[0] for r in res["results"]}
    for t in ("model", "test", "snapshot"):
        if t not in tipos:
            return f"o dbt build não rodou nenhum {t}: confira as pastas models/, tests/ e snapshots/"
    import duckdb
    banco = DADOS / "loja.duckdb"
    if not banco.exists():
        return "não achei dados/loja.duckdb: confira o path no profiles.yml"
    with duckdb.connect(str(banco), read_only=True) as cn:
        try:
            n = cn.execute("select count(*) from ouro.vendas_diarias").fetchone()[0]
        except duckdb.Error:
            return "não achei a tabela ouro.vendas_diarias: confira o modelo e o schema ouro no dbt_project.yml"
    if n == 0:
        return "ouro.vendas_diarias está vazia: a bronze tem pedidos?"


def orquestracao():
    if not (BASE / "pipeline.py").exists():
        return "crie o pipeline.py (ingestão + dbt build, na ordem)"
    dag = ler(BASE / "dags" / "pipeline_loja.py")
    if not dag:
        return "crie dags/pipeline_loja.py (o DAG do Airflow)"
    if "airflow.sdk" not in dag:
        return "o DAG deve usar o Airflow 3: from airflow.sdk import dag, task"
    if "logical_date" not in dag:
        return "o DAG deve calcular o dia a partir do logical_date (o dia anterior ao disparo)"
    if "dbt build" not in dag:
        return "o DAG precisa de uma tarefa que rode o dbt build depois da ingestão"


def ci_e_github():
    ci = ler(BASE / ".github" / "workflows" / "ci.yml")
    if not ci:
        return "crie .github/workflows/ci.yml"
    for trecho in ("pytest", "dbt build"):
        if trecho not in ci:
            return f"o ci.yml precisa rodar {trecho}"
    if not (BASE / "README.md").exists():
        return "escreva o README.md (problema, arquitetura, como rodar, decisões)"
    if not shutil.which("git"):
        return "o git não foi encontrado no PATH"
    r = subprocess.run(["git", "rev-list", "--count", "HEAD"], cwd=BASE, capture_output=True, text=True)
    n = int(r.stdout.strip() or 0) if r.returncode == 0 else 0
    if n < 4:
        return f"o repositório tem {n} commit(s); faça um commit a cada passo concluído"
    r = subprocess.run(["git", "remote"], cwd=BASE, capture_output=True, text=True)
    if not r.stdout.strip():
        return "ainda não está no GitHub: crie o repositório, git remote add origin e git push (e veja o CI rodar na aba Actions)"


PASSOS = [
    (1, "ambiente (venv, pacotes, git)", ambiente),
    (2, "a fonte: API da loja", fonte),
    (3, "ingestão para a bronze", ingestao),
    (4, "testes da ingestão", testes),
    (5, "dbt: prata, ouro, testes e snapshot", dbt),
    (6, "orquestração (pipeline.py e DAG do Airflow)", orquestracao),
    (7, "CI, README e GitHub", ci_e_github),
]

if __name__ == "__main__":
    for n, nome, f in PASSOS:
        problema = f()
        if problema:
            print(f"[ ] passo {n}: {nome}\n    falta: {problema}")
            sys.exit(1)
        print(f"[ok] passo {n}: {nome}")
    print("\nProjeto completo! Agora é com você: veja os desafios do último passo.")
