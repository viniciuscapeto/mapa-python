"""Roda o pipeline inteiro, na ordem, e para no primeiro erro.  Uso: python pipeline.py"""
import subprocess
import sys
from pathlib import Path

BASE = Path(__file__).parent
PASSOS = [
    ["gerar_dados.py"],        # no mundo real, este passo não existe: a origem é o sistema
    ["extrair.py"],
    ["transformar.py"],
]

for passo in PASSOS:
    print(f"==> {' '.join(passo)}")
    r = subprocess.run([sys.executable, *passo], cwd=BASE)
    if r.returncode != 0:
        print(f"Pipeline parou em {passo[0]} (código {r.returncode}). Veja logs/pipeline.log")
        sys.exit(r.returncode)
print("Pipeline concluído.")
