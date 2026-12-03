"""Confere o andamento do projeto-guia. Rode a qualquer momento:  python conferir.py

Ele para no primeiro passo que ainda não está pronto e diz o que falta.
"""
import importlib.util
import shutil
import sqlite3
import subprocess
import sys
from pathlib import Path

BASE = Path(__file__).parent
DADOS = BASE / "dados"


def ambiente():
    if sys.prefix == sys.base_prefix:
        return "o venv não está ativo: rode .venv\\Scripts\\activate (Linux/Mac: source .venv/bin/activate)"
    faltam = [p for p in ("pandas", "pyarrow", "streamlit", "pytest") if importlib.util.find_spec(p) is None]
    if faltam:
        return "faltam pacotes: python -m pip install -r requirements.txt  (" + ", ".join(faltam) + ")"
    if not (BASE / "requirements.txt").exists():
        return "crie o requirements.txt"
    if not (BASE / ".git").exists():
        return "a pasta ainda não é um repositório: git init"
    gi = BASE / ".gitignore"
    if not gi.exists() or ".venv" not in gi.read_text(encoding="utf-8") or "dados" not in gi.read_text(encoding="utf-8"):
        return "crie o .gitignore com .venv/, dados/ e logs/"


def origem():
    db = DADOS / "origem.db"
    if not db.exists():
        return "rode: python gerar_dados.py"
    with sqlite3.connect(db) as cn:
        n = cn.execute("SELECT COUNT(*) FROM medicoes").fetchone()[0]
    if n < 300:
        return f"origem.db tem só {n} medições; rode python gerar_dados.py"


def bronze():
    pastas = list((DADOS / "bronze" / "medicoes").glob("data=*"))
    if len(pastas) < 30:
        return f"a bronze tem {len(pastas)} dias; rode o backfill: python extrair.py --desde <data de 60 dias atrás>"


def prata_ouro():
    for f in ("prata/medicoes.parquet", "ouro/resumo.parquet"):
        if not (DADOS / f).exists():
            return f"falta dados/{f}: rode python transformar.py"
    import pandas as pd
    ouro = pd.read_parquet(DADOS / "ouro" / "resumo.parquet")
    faltam = {"banco", "gb", "pct_uso", "dias_ate_encher", "status"} - set(ouro.columns)
    if faltam:
        return "o resumo do ouro não tem as colunas " + ", ".join(sorted(faltam))
    log = BASE / "logs" / "pipeline.log"
    if not log.exists() or "qualidade" not in log.read_text(encoding="utf-8"):
        return "o log não registra os testes de qualidade: confira o checar() no transformar.py"


def testes():
    if not list(BASE.glob("test_*.py")):
        return "crie o test_transformar.py"
    r = subprocess.run([sys.executable, "-m", "pytest", "-q"], cwd=BASE, capture_output=True, text=True)
    if r.returncode != 0:
        return "o pytest tem testes falhando: rode python -m pytest e leia o erro"


def painel():
    p = BASE / "painel.py"
    if not p.exists() or "st." not in p.read_text(encoding="utf-8"):
        return "crie o painel.py e rode: streamlit run painel.py"


def git_e_readme():
    if not (BASE / "README.md").exists():
        return "escreva o README.md"
    if not shutil.which("git"):
        return "o git não foi encontrado no PATH"
    r = subprocess.run(["git", "rev-list", "--count", "HEAD"], cwd=BASE, capture_output=True, text=True)
    n = int(r.stdout.strip() or 0) if r.returncode == 0 else 0
    if n < 3:
        return f"o repositório tem {n} commit(s); faça um commit a cada passo concluído"
    r = subprocess.run(["git", "remote"], cwd=BASE, capture_output=True, text=True)
    if not r.stdout.strip():
        return "ainda não está no GitHub: crie o repositório e faça git remote add origin + git push"


PASSOS = [
    (1, "ambiente (venv, pacotes, git)", ambiente),
    (2, "dados de origem", origem),
    (3, "extração para a bronze", bronze),
    (4, "prata, ouro e qualidade", prata_ouro),
    (5, "testes automatizados", testes),
    (6, "painel", painel),
    (7, "README, commits e GitHub", git_e_readme),
]

for n, nome, f in PASSOS:
    problema = f()
    if problema:
        print(f"[ ] passo {n}: {nome}\n    falta: {problema}")
        sys.exit(1)
    print(f"[ok] passo {n}: {nome}")
print("\nProjeto completo! Agora é com você: veja os desafios do último passo.")
