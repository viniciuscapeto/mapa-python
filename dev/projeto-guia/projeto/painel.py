"""Painel do monitor de bancos.  Uso: streamlit run painel.py"""
from pathlib import Path

import pandas as pd
import streamlit as st

DADOS = Path(__file__).parent / "dados"

st.set_page_config(page_title="Monitor de bancos", layout="wide")
st.title("Monitor de bancos")


@st.cache_data(ttl=300)
def carregar():
    ouro = pd.read_parquet(DADOS / "ouro" / "resumo.parquet")
    prata = pd.read_parquet(DADOS / "prata" / "medicoes.parquet")
    return ouro, prata


ouro, prata = carregar()

servidores = st.sidebar.multiselect("Servidor", sorted(ouro["servidor"].dropna().unique()))
if servidores:
    ouro = ouro[ouro["servidor"].isin(servidores)]
    prata = prata[prata["banco"].isin(ouro["banco"])]

c1, c2, c3, c4 = st.columns(4)
c1.metric("Bancos", len(ouro))
c2.metric("Total (GB)", f"{ouro['gb'].sum():,.1f}")
c3.metric("Em alerta", int((ouro["status"] == "ALERTA").sum()))
c4.metric("Críticos", int((ouro["status"] == "CRITICO").sum()))

st.subheader("Situação de cada banco")
st.dataframe(
    ouro[["banco", "servidor", "gb", "limite_gb", "pct_uso", "cresc_dia", "dias_ate_encher", "status"]],
    hide_index=True, width="stretch",
)

st.subheader("Crescimento")
escolhidos = st.multiselect("Bancos", sorted(prata["banco"].unique()), default=list(ouro["banco"].head(3)))
if escolhidos:
    serie = prata[prata["banco"].isin(escolhidos)].pivot_table(index="data", columns="banco", values="gb")
    st.line_chart(serie)

st.caption(f"Última atualização dos dados: {ouro['ultima_data'].max():%d/%m/%Y}")
