{
const R=String.raw;
(window.AULAS=window.AULAS||[]).push({
id:"tl",t:"Telas e APIs: mostrar os dados",c:"#18c26e",fase:"Roteiro · semana 4",
prep:R`from pathlib import Path
Path("coleta.csv").write_text("""data,servidor,banco,gb
2026-12-01,SRVSQL01,ERP_PROD,410.2
2026-12-01,SRVSQL02,DW,197.9
2026-12-01,SRVORA01,MES,248.7
2026-12-02,SRVSQL01,ERP_PROD,412.7
2026-12-02,SRVSQL02,DW,198.3
2026-12-02,SRVORA01,MES,250.0
2026-12-02,SRVORA01,FIN,91.5
""", encoding="utf-8")
`,
aulas:[

{id:"tl-1",t:"Streamlit: um painel em uma tarde",min:30,st:["Streamlit","matplotlib"],
body:R`
O gestor quer ver o tamanho dos bancos, com filtro por servidor e um gráfico. Sem saber HTML, você resolve com o **Streamlit**: cada linha de Python vira um pedaço da tela, de cima para baixo.

~~~pyx
# painel.py
import pandas as pd
import streamlit as st

st.set_page_config(page_title="Bancos", layout="wide")
st.title("Tamanho dos bancos")

@st.cache_data(ttl=600)                  # lê de novo no máximo a cada 10 min
def carregar():
    return pd.read_csv("coleta.csv", parse_dates=["data"])

df = carregar()
servidores = st.sidebar.multiselect("Servidor", sorted(df["servidor"].unique()))
if servidores:
    df = df[df["servidor"].isin(servidores)]

hoje = df[df["data"] == df["data"].max()]
c1, c2, c3 = st.columns(3)
c1.metric("Bancos", len(hoje))
c2.metric("Total (GB)", f"{hoje['gb'].sum():,.1f}")
c3.metric("Maior", hoje.loc[hoje["gb"].idxmax(), "banco"])

st.line_chart(df.pivot_table(index="data", columns="banco", values="gb"))
st.dataframe(hoje.sort_values("gb", ascending=False), width="stretch")
~~~

Para rodar: ‹python -m pip install streamlit› e ‹streamlit run painel.py›. O navegador abre em ‹http://localhost:8501›. Salvou o arquivo, a tela atualiza.

## Como o Streamlit pensa

A cada clique num filtro, **o script inteiro roda de novo**, de cima para baixo. Por isso:

- leitura de banco ou de arquivo vai numa função com ‹@st.cache_data›, senão cada clique refaz a consulta;
- valores que precisam sobreviver entre cliques vão em ‹st.session_state›;
- os componentes principais: ‹st.metric›, ‹st.dataframe›, ‹st.line_chart› / ‹st.bar_chart›, ‹st.selectbox›, ‹st.multiselect›, ‹st.date_input›, ‹st.columns›, ‹st.tabs›, ‹st.sidebar›.

## Separe a lógica da tela

O segredo para um painel que não vira bagunça: as **contas** ficam em funções normais de pandas, que você testa sem tela nenhuma; o arquivo do Streamlit só **chama** e **mostra**. É exatamente o que o exercício pede.

~~~py
import pandas as pd

df = pd.read_csv("coleta.csv", parse_dates=["data"])
ultimo = df[df["data"] == df["data"].max()]
print(ultimo)
print("crescimento por banco:")
print(df.pivot_table(index="banco", columns="data", values="gb").diff(axis=1).iloc[:, -1].dropna())
~~~

> Para colocar no ar na empresa: rodar num servidor com ‹streamlit run painel.py --server.port 8501› (como serviço do Windows ou num container Docker) e pedir à TI um nome de DNS. Para dados internos, nunca no Streamlit Community Cloud, que é público.
`,
ex:{mode:"py",
enun:R`
Escreva ‹resumo_painel(df, servidores=None)›, a função que o painel chamaria. Ela recebe o DataFrame de ‹coleta.csv› (com ‹data› já como datetime) e uma lista opcional de servidores para filtrar, e devolve um **dicionário** com:

- ‹"bancos"›: quantos bancos há na **data mais recente** (após o filtro);
- ‹"total_gb"›: soma do gb nessa data, arredondada a 1 casa;
- ‹"maior"›: nome do maior banco nessa data;
- ‹"crescimento_gb"›: total da data mais recente menos o total da data anterior, arredondado a 1 casa (0.0 se só houver uma data).
`,
start:R`import pandas as pd

def resumo_painel(df, servidores=None):
    pass

df = pd.read_csv("coleta.csv", parse_dates=["data"])
print(resumo_painel(df))
print(resumo_painel(df, ["SRVSQL02"]))
`,
check:R`import pandas as pd
df0 = pd.read_csv("coleta.csv", parse_dates=["data"])
r = resumo_painel(df0.copy())
assert isinstance(r, dict), "A função deve devolver um dicionário."
for k in ["bancos", "total_gb", "maior", "crescimento_gb"]:
    assert k in r, f"Falta a chave {k!r} no dicionário."
assert r["bancos"] == 4, f"Na data mais recente há 4 bancos; veio {r['bancos']}."
assert r["total_gb"] == 952.5, f"total_gb deveria ser 952.5, veio {r['total_gb']}."
assert r["maior"] == "ERP_PROD", f"O maior banco é ERP_PROD, veio {r['maior']}."
assert r["crescimento_gb"] == 95.7, f"crescimento_gb deveria ser 95.7 (952.5 - 856.8), veio {r['crescimento_gb']}."
r = resumo_painel(df0.copy(), ["SRVORA01"])
assert r["bancos"] == 2 and r["total_gb"] == 341.5 and r["maior"] == "MES", f"Filtrando SRVORA01: 2 bancos, 341.5 GB, maior MES. Veio {r}."
assert r["crescimento_gb"] == 92.8, f"Filtrando SRVORA01, crescimento deveria ser 92.8, veio {r['crescimento_gb']}."
uma = df0[df0["data"] == df0["data"].max()]
assert resumo_painel(uma.copy())["crescimento_gb"] == 0.0, "Com uma data só, crescimento_gb deve ser 0.0."
`,
sol:R`import pandas as pd

def resumo_painel(df, servidores=None):
    if servidores:
        df = df[df["servidor"].isin(servidores)]
    totais = df.groupby("data")["gb"].sum().sort_index()
    ultimo = df[df["data"] == df["data"].max()]
    cresc = totais.iloc[-1] - totais.iloc[-2] if len(totais) > 1 else 0.0
    return {
        "bancos": len(ultimo),
        "total_gb": round(ultimo["gb"].sum(), 1),
        "maior": ultimo.loc[ultimo["gb"].idxmax(), "banco"],
        "crescimento_gb": round(cresc, 1),
    }

df = pd.read_csv("coleta.csv", parse_dates=["data"])
print(resumo_painel(df))
print(resumo_painel(df, ["SRVSQL02"]))
`,
dica:R`Filtre com ‹isin› se ‹servidores› vier preenchido. ‹totais = df.groupby("data")["gb"].sum().sort_index()› dá o total por data: o crescimento é ‹totais.iloc[-1] - totais.iloc[-2]›. O maior: ‹ultimo.loc[ultimo["gb"].idxmax(), "banco"]›.`,
porque:R`Repare que o FIN só aparece no dia 02: parte do "crescimento" é um banco novo no inventário, não dado novo. Num painel de verdade vale mostrar as duas coisas separadas.`},
faca:[
"Instalar o Streamlit no venv e rodar o ‹painel.py› da aula com um CSV seu",
"Ligar o painel no CSV diário da coleta (semana 2 do Roteiro) e acrescentar um filtro de data com ‹st.date_input›",
"Mostrar os alertas da semana 3 numa aba própria (‹st.tabs›), destacando os bancos sem backup"
],
q:[
["O que acontece no Streamlit a cada clique num filtro?",["Só os componentes ligados ao filtro rodam","O script inteiro roda de novo, de cima a baixo","Só a função do filtro é chamada de novo","O navegador filtra os dados já carregados"],1,"Não há callback isolado nem filtro no navegador: o script todo roda de novo. Por isso a leitura de dados vai em ‹@st.cache_data›."],
["Para que serve ‹@st.cache_data›?",["Manter a conexão com o banco aberta e compartilhada","Guardar o resultado entre interações, por argumento","Guardar o filtro que cada usuário escolheu","Atualizar os dados sozinho quando o banco muda"],1,"Conexão é recurso, vai em ‹@st.cache_resource›; escolha do usuário fica em ‹st.session_state›. E o cache não percebe mudança no banco: use ‹ttl› para expirar."],
["Onde publicar um painel com dados internos da empresa?",["Streamlit Community Cloud, num app privado","Num servidor interno da empresa","No GitHub Pages, num repositório privado","Na nuvem pública, com senha no próprio app"],1,"Dado interno não deve sair da rede sem aval da segurança; e o GitHub Pages só serve arquivos estáticos, não roda Python."]
]},

{id:"tl-2",t:"FastAPI: seus dados como API",min:25,st:["FastAPI"],
body:R`
Outro sistema quer consultar o status dos backups automaticamente, sem abrir painel nenhum. Você publica uma **API**: endereços que devolvem JSON. Com o **FastAPI**, cada função Python vira uma rota:

~~~pyx
# api.py
from fastapi import FastAPI, HTTPException
import pandas as pd

app = FastAPI(title="Monitor de bancos")

def carregar():
    return pd.read_csv("coleta.csv", parse_dates=["data"])

@app.get("/bancos")
def listar(servidor: str | None = None):
    df = carregar()
    if servidor:
        df = df[df["servidor"] == servidor]
    ultimo = df[df["data"] == df["data"].max()]
    return ultimo[["banco", "servidor", "gb"]].to_dict(orient="records")

@app.get("/bancos/{nome}")
def detalhe(nome: str):
    df = carregar()
    linhas = df[df["banco"] == nome]
    if linhas.empty:
        raise HTTPException(status_code=404, detail=f"banco {nome} não encontrado")
    return {"banco": nome, "historico": linhas[["data", "gb"]].astype(str).to_dict(orient="records")}
~~~

Para rodar: ‹python -m pip install "fastapi[standard]"› e ‹fastapi dev api.py›. Abra ‹http://127.0.0.1:8000/docs›: o FastAPI gera sozinho uma página onde dá para testar cada rota.

## O que o FastAPI faz por você

- **parâmetros pelos tipos**: ‹servidor: str | None = None› vira ‹?servidor=SRVSQL01› opcional; ‹nome: str› na rota vira parte do endereço;
- **validação**: se a rota espera ‹dias: int› e chega ‹?dias=abc›, ele devolve erro 422 explicando, sem você escrever nada;
- **JSON automático**: devolveu dict ou lista, sai JSON;
- **documentação** em ‹/docs›, que já serve de manual para quem vai consumir.

## Códigos de status

| Código | Quando |
| 200 | ok |
| 201 | criou algo (POST) |
| 400 / 422 | pedido inválido |
| 401 / 403 | sem autenticação / sem permissão |
| 404 | não encontrado |
| 500 | erro do seu lado |

## Mesma regra do painel: lógica separada

A função da rota deveria só receber, chamar a lógica e devolver. A lógica é uma função comum, testável sem servidor. É ela que o exercício pede.

~~~py
import pandas as pd
df = pd.read_csv("coleta.csv", parse_dates=["data"])
print(df[df["data"] == df["data"].max()][["banco", "servidor", "gb"]].to_dict(orient="records"))
~~~

> Em produção: rode com ‹uvicorn api:app --host 0.0.0.0 --port 8000 --workers 2› atrás de um proxy da empresa, com autenticação (token ou login corporativo). API aberta na rede é dado aberto na rede.
`,
ex:{mode:"py",
enun:R`
Escreva ‹status_banco(df, nome, limite_gb=400)›, a lógica da rota ‹/bancos/{nome}/status›:

- se o banco não existir em ‹df›, levante ‹KeyError› (a rota transformaria em 404);
- senão, devolva um dicionário com ‹"banco"›, ‹"gb"› (o valor da data mais recente **daquele banco**), ‹"crescimento_gb"› (último menos o anterior, arredondado a 1 casa; ‹None› se só houver uma medição) e ‹"alerta"› (‹True› se ‹gb› for maior ou igual a ‹limite_gb›).
`,
start:R`import pandas as pd

def status_banco(df, nome, limite_gb=400):
    pass

df = pd.read_csv("coleta.csv", parse_dates=["data"])
print(status_banco(df, "ERP_PROD"))
`,
check:R`import pandas as pd
df0 = pd.read_csv("coleta.csv", parse_dates=["data"])
r = status_banco(df0, "ERP_PROD")
assert isinstance(r, dict), "Devolva um dicionário."
assert r.get("banco") == "ERP_PROD" and r.get("gb") == 412.7, f"ERP_PROD: gb deveria ser 412.7 (a data mais recente). Veio {r}."
assert r.get("crescimento_gb") == 2.5, f"crescimento_gb do ERP_PROD deveria ser 2.5, veio {r.get('crescimento_gb')}."
assert r.get("alerta") is True or r.get("alerta") == True, "412.7 >= 400: alerta deveria ser True."
r = status_banco(df0, "DW")
assert r["alerta"] == False and r["crescimento_gb"] == 0.4, f"DW: alerta False e crescimento 0.4. Veio {r}."
r = status_banco(df0, "FIN")
assert r["crescimento_gb"] is None, "FIN só tem uma medição: crescimento_gb deve ser None."
assert status_banco(df0, "MES", limite_gb=250)["alerta"] == True, "Com limite_gb=250, MES (250.0) deve estar em alerta (>=)."
try:
    status_banco(df0, "NAO_EXISTE")
    assert False, "Para banco inexistente, a função deveria levantar KeyError."
except KeyError:
    pass
`,
sol:R`import pandas as pd

def status_banco(df, nome, limite_gb=400):
    h = df[df["banco"] == nome].sort_values("data")
    if h.empty:
        raise KeyError(nome)
    gb = float(h["gb"].iloc[-1])
    cresc = round(gb - h["gb"].iloc[-2], 1) if len(h) > 1 else None
    return {"banco": nome, "gb": gb, "crescimento_gb": cresc, "alerta": gb >= limite_gb}

df = pd.read_csv("coleta.csv", parse_dates=["data"])
print(status_banco(df, "ERP_PROD"))
`,
dica:R`Filtre o banco e ordene por data: ‹h = df[df["banco"] == nome].sort_values("data")›. Se ‹h.empty›, ‹raise KeyError(nome)›. O último valor é ‹h["gb"].iloc[-1]› e o anterior, ‹h["gb"].iloc[-2]›.`},
faca:[
"Instalar ‹fastapi[standard]›, rodar o ‹api.py› da aula e testar as rotas em ‹/docs›",
"Chamar a sua API pelo Python com ‹requests.get(..., timeout=10)› (aula de requests) e ler o JSON",
"Acrescentar a rota ‹/bancos/{nome}/status› usando a função do exercício e devolvendo 404 com ‹HTTPException›"
],
q:[
["Onde o FastAPI gera a documentação interativa?",["/help","/docs","/api","/swagger.json apenas"],1,"Dá para testar cada rota pelo navegador."],
["Uma rota espera ‹dias: int› e recebe ‹abc›. O que acontece?",["A função roda e ‹dias› chega como texto","Dá erro 500 dentro da função","O FastAPI devolve 422 explicando o erro","O valor vira None e a função decide"],2,"Ao contrário de um script comum, a dica de tipo aqui é validada: o FastAPI barra antes de chamar a função e responde 422 com o campo e o motivo."],
["Qual código devolver quando o banco pedido não existe?",["200","500","404","201"],2,"Não encontrado."]
]}
]});
}
