"""Transformação: bronze -> prata (limpa) -> ouro (resumo por banco), com testes de qualidade.

Uso:  python transformar.py
"""
import logging
import sqlite3
import sys
from datetime import date, timedelta
from pathlib import Path

import numpy as np
import pandas as pd

BASE = Path(__file__).parent
DADOS = BASE / "dados"

(BASE / "logs").mkdir(exist_ok=True)
logging.basicConfig(filename=BASE / "logs" / "pipeline.log", level=logging.INFO, encoding="utf-8",
                    format="%(asctime)s %(levelname)-7s transformar %(message)s")


def limpar(bruto):
    """Bronze -> prata: tipos certos, nomes padronizados, sem inválidos e sem duplicatas."""
    df = bruto.copy()
    df["data"] = pd.to_datetime(df["data"].astype(str))
    df["banco"] = df["banco"].astype(str).str.strip().str.upper()
    df["gb"] = pd.to_numeric(df["gb"], errors="coerce")
    df = df[df["gb"].notna() & (df["gb"] >= 0)]
    df = df.drop_duplicates(["data", "banco"], keep="last")
    return df.sort_values(["banco", "data"]).reset_index(drop=True)[["data", "banco", "gb"]]


def resumo(prata, bancos, janela=14):
    """Prata -> ouro: tamanho atual, crescimento por dia, uso do limite e status de cada banco."""
    linhas = []
    for banco, g in prata.groupby("banco"):
        g = g.sort_values("data").tail(janela)
        atual = g["gb"].iloc[-1]
        dias = (g["data"].iloc[-1] - g["data"].iloc[0]).days
        cresc = (atual - g["gb"].iloc[0]) / dias if dias > 0 else 0.0
        linhas.append({"banco": banco, "ultima_data": g["data"].iloc[-1], "gb": atual,
                       "cresc_dia": round(cresc, 3)})
    r = pd.DataFrame(linhas).merge(bancos, on="banco", how="left")
    r["pct_uso"] = (100 * r["gb"] / r["limite_gb"]).round(1)
    livre = r["limite_gb"] - r["gb"]
    r["dias_ate_encher"] = np.where(r["cresc_dia"] > 0, np.maximum(np.floor(livre / r["cresc_dia"]), 0), np.nan)
    r["status"] = np.select(
        [r["pct_uso"] >= 90, (r["pct_uso"] >= 80) | (r["dias_ate_encher"] <= 30)],
        ["CRITICO", "ALERTA"], default="OK")
    return r.sort_values("pct_uso", ascending=False).reset_index(drop=True)


def checar(prata, hoje):
    """Testes de qualidade. Devolve (erros, avisos)."""
    erros, avisos = [], []
    if prata.empty:
        return ["prata vazia"], avisos
    if prata.duplicated(["data", "banco"]).any():
        erros.append("medições duplicadas (data, banco)")
    if prata["data"].max() < pd.Timestamp(hoje - timedelta(days=1)):
        erros.append(f"dados velhos: última data {prata['data'].max():%Y-%m-%d}")
    ultimo = prata[prata["data"] == prata["data"].max()]
    faltando = sorted(set(prata["banco"]) - set(ultimo["banco"]))
    if faltando:
        avisos.append(f"sem medição no último dia: {', '.join(faltando)}")
    return erros, avisos


def main():
    bruto = pd.read_parquet(DADOS / "bronze" / "medicoes")
    with sqlite3.connect(DADOS / "origem.db") as cn:
        bancos = pd.read_sql("SELECT banco, servidor, limite_gb FROM bancos", cn)

    prata = limpar(bruto)
    erros, avisos = checar(prata, date.today())
    for a in avisos:
        logging.warning("qualidade: %s", a)
    if erros:
        for e in erros:
            logging.error("qualidade: %s", e)
        print("FALHA na qualidade:", "; ".join(erros))
        sys.exit(1)
    logging.info("qualidade: ok (%d avisos)", len(avisos))

    ouro = resumo(prata, bancos)
    (DADOS / "prata").mkdir(parents=True, exist_ok=True)
    (DADOS / "ouro").mkdir(parents=True, exist_ok=True)
    prata.to_parquet(DADOS / "prata" / "medicoes.parquet", index=False)
    ouro.to_parquet(DADOS / "ouro" / "resumo.parquet", index=False)
    logging.info("prata: %d linhas | ouro: %d bancos", len(prata), len(ouro))
    print(f"prata: {len(prata)} linhas | ouro: {len(ouro)} bancos")
    print(ouro[["banco", "gb", "pct_uso", "cresc_dia", "dias_ate_encher", "status"]].to_string(index=False))


if __name__ == "__main__":
    main()
