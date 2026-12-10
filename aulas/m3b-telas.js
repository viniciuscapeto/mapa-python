{
const R=String.raw;
/* o CSV da coleta: escrito pelo prep (Python) e entregue ao painel do Streamlit no navegador (stlite) */
const COLETA=`data,servidor,banco,gb
2026-12-01,SRVSQL01,ERP_PROD,410.2
2026-12-01,SRVSQL02,DW,197.9
2026-12-01,SRVORA01,MES,248.7
2026-12-02,SRVSQL01,ERP_PROD,412.7
2026-12-02,SRVSQL02,DW,198.3
2026-12-02,SRVORA01,MES,250.0
2026-12-02,SRVORA01,FIN,91.5
`;
(window.AULAS=window.AULAS||[]).push({
id:"tl",t:"Telas e APIs: mostrar os dados",c:"#18c26e",fase:"Roteiro · semana 4",
prep:R`from pathlib import Path
Path("coleta.csv").write_text("""${COLETA}""", encoding="utf-8")
`,
aulas:[

{id:"tl-1",t:"Streamlit: um painel em uma tarde",min:30,st:["Streamlit","matplotlib"],
stl:{arquivos:{"coleta.csv":COLETA}},
body:R`
O gestor quer ver o tamanho dos bancos, com filtro por servidor e um gráfico. Sem saber HTML, você resolve com o **Streamlit**: cada linha de Python vira um pedaço da tela, de cima para baixo.

~~~stl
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

Clique em **▶ Abrir o painel**: ele abre numa aba nova, rodando aqui no navegador com o **stlite** (o Streamlit sobre o mesmo Python do site). Mexa no filtro de servidor e veja o script rodar de novo. A primeira abertura baixa o Streamlit e leva uns 10 a 30 segundos.

No seu PC, o mesmo arquivo roda com ‹python -m pip install streamlit› e ‹streamlit run painel.py›. O navegador abre em ‹http://localhost:8501›. Salvou o arquivo, a tela atualiza.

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

~~~py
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

# chamar a API sem servidor (explicado logo abaixo)
import httpx
async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://api") as cliente:
    r = await cliente.get("/bancos", params={"servidor": "SRVORA01"})
    print(r.status_code, r.json())
    r = await cliente.get("/bancos/XYZ")
    print(r.status_code, r.json())
~~~

Esse é um FastAPI de verdade, rodando aqui no navegador. As rotas são as mesmas que você escreveria no PC.

No seu PC, para subir como servidor: ‹python -m pip install "fastapi[standard]"› e ‹fastapi dev api.py›. Abra ‹http://127.0.0.1:8000/docs›: o FastAPI gera sozinho uma página onde dá para testar cada rota.

## Testar a API sem subir servidor

O ‹httpx.AsyncClient› com ‹ASGITransport(app=app)› entrega o pedido direto ao ‹app›, sem rede e sem porta aberta. É o jeito que a documentação do FastAPI ensina para testes, e o mesmo que o ✓ Verificar usa. Como o cliente é assíncrono, as chamadas levam ‹await›, e o bloco abre com ‹async with›.

No PC, num arquivo de teste do pytest, o mais comum é a versão síncrona: ‹from fastapi.testclient import TestClient› e ‹cliente = TestClient(app)›, com ‹cliente.get(...)› sem ‹await›. Ela precisa de threads, que o Python do navegador não tem, por isso aqui usamos a assíncrona.

## O que o FastAPI faz por você

- **parâmetros pelos tipos**: ‹servidor: str | None = None› vira ‹?servidor=SRVSQL01› opcional; ‹nome: str› na rota vira parte do endereço;
- **validação**: se a rota espera ‹dias: int› e chega ‹?dias=abc›, ele devolve erro 422 explicando, sem você escrever nada;

~~~py
from fastapi import FastAPI
import httpx

app = FastAPI()

@app.get("/crescimento")
def crescimento(dias: int = 7):
    return {"dias": dias}

async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://api") as cliente:
    print((await cliente.get("/crescimento", params={"dias": 30})).json())
    r = await cliente.get("/crescimento", params={"dias": "abc"})
    print(r.status_code, r.json()["detail"][0]["msg"])
~~~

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

A função da rota deveria só receber, chamar a lógica e devolver. A lógica é uma função comum, testável sem servidor. No exercício, ela já vem pronta, e você liga a função a uma rota.

~~~py
import pandas as pd
df = pd.read_csv("coleta.csv", parse_dates=["data"])
print(df[df["data"] == df["data"].max()][["banco", "servidor", "gb"]].to_dict(orient="records"))
~~~

> Em produção: rode com ‹uvicorn api:app --host 0.0.0.0 --port 8000 --workers 2› atrás de um proxy da empresa, com autenticação (token ou login corporativo). API aberta na rede é dado aberto na rede.
`,
ex:{mode:"py",
enun:R`
A lógica ‹status_banco› já está pronta (ela devolve o último tamanho, o crescimento e o alerta de um banco, ou levanta ‹KeyError›). Falta a **API**. No ‹app›, crie a rota ‹GET /bancos/{nome}/status›:

- recebe ‹limite_gb› pela query string (‹?limite_gb=250›), um número com padrão ‹400›;
- devolve o dicionário de ‹status_banco› (status 200);
- se o banco não existir, responde **404** com ‹detail› igual a ‹"banco NOME não encontrado"› (troque NOME pelo nome pedido).

Depois, no bloco ‹async with›, guarde em ‹r_erp› a resposta de ‹/bancos/ERP_PROD/status› e em ‹r_xyz› a de ‹/bancos/XYZ/status›.
`,
start:R`from fastapi import FastAPI, HTTPException
import httpx
import pandas as pd

def status_banco(df, nome, limite_gb=400):
    h = df[df["banco"] == nome].sort_values("data")
    if h.empty:
        raise KeyError(nome)
    gb = float(h["gb"].iloc[-1])
    cresc = round(gb - h["gb"].iloc[-2], 1) if len(h) > 1 else None
    return {"banco": nome, "gb": gb, "crescimento_gb": cresc, "alerta": gb >= limite_gb}

df = pd.read_csv("coleta.csv", parse_dates=["data"])
app = FastAPI(title="Monitor de bancos")

# TODO: a rota GET /bancos/{nome}/status

async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://api") as cliente:
    r_erp = None   # TODO
    r_xyz = None   # TODO
print(r_erp, r_xyz)
`,
check:R`import httpx
assert r_erp is not None and r_xyz is not None, "Guarde as duas respostas em r_erp e r_xyz (com await cliente.get(...))."
assert r_erp.status_code == 200, f"/bancos/ERP_PROD/status deveria dar 200; deu {r_erp.status_code}. A rota existe? O caminho é /bancos/{{nome}}/status."
assert r_erp.json() == {"banco": "ERP_PROD", "gb": 412.7, "crescimento_gb": 2.5, "alerta": True}, f"A resposta deveria ser o dicionário de status_banco; veio {r_erp.json()}."
assert r_xyz.status_code == 404, f"Banco inexistente deveria dar 404; deu {r_xyz.status_code}. Troque o KeyError por HTTPException(status_code=404, ...)."
assert r_xyz.json() == {"detail": "banco XYZ não encontrado"}, f"O detail do 404 deveria ser 'banco XYZ não encontrado'; veio {r_xyz.json()}."
async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://api") as c:
    r = await c.get("/bancos/MES/status", params={"limite_gb": 250})
    assert r.status_code == 200 and r.json()["alerta"] is True, "Com ?limite_gb=250, o MES (250.0) deveria estar em alerta. A rota recebe limite_gb e passa para status_banco?"
    r = await c.get("/bancos/DW/status")
    assert r.json()["alerta"] is False, "Sem limite_gb na URL, o padrão é 400: o DW (198.3) não está em alerta."
    r = await c.get("/bancos/DW/status", params={"limite_gb": "muito"})
    assert r.status_code == 422, f"limite_gb='muito' deveria dar 422 (o FastAPI valida pelo tipo); deu {r.status_code}. Declare limite_gb: float = 400."
`,
sol:R`from fastapi import FastAPI, HTTPException
import httpx
import pandas as pd

def status_banco(df, nome, limite_gb=400):
    h = df[df["banco"] == nome].sort_values("data")
    if h.empty:
        raise KeyError(nome)
    gb = float(h["gb"].iloc[-1])
    cresc = round(gb - h["gb"].iloc[-2], 1) if len(h) > 1 else None
    return {"banco": nome, "gb": gb, "crescimento_gb": cresc, "alerta": gb >= limite_gb}

df = pd.read_csv("coleta.csv", parse_dates=["data"])
app = FastAPI(title="Monitor de bancos")

@app.get("/bancos/{nome}/status")
def status(nome: str, limite_gb: float = 400):
    try:
        return status_banco(df, nome, limite_gb)
    except KeyError:
        raise HTTPException(status_code=404, detail=f"banco {nome} não encontrado")

async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://api") as cliente:
    r_erp = await cliente.get("/bancos/ERP_PROD/status")
    r_xyz = await cliente.get("/bancos/XYZ/status")
print(r_erp, r_xyz)
`,
dica:R`A rota: ‹@app.get("/bancos/{nome}/status")› sobre ‹def status(nome: str, limite_gb: float = 400):›. Dentro, ‹try: return status_banco(df, nome, limite_gb)› e ‹except KeyError: raise HTTPException(status_code=404, detail=f"banco {nome} não encontrado")›. As chamadas: ‹r_erp = await cliente.get("/bancos/ERP_PROD/status")›.`},
faca:[
"Instalar ‹fastapi[standard]›, rodar o ‹api.py› da aula e testar as rotas em ‹/docs›",
"Chamar a sua API pelo Python com ‹requests.get(..., timeout=10)› (aula de requests) e ler o JSON",
"Levar a rota do exercício para o ‹api.py› do PC e escrever um teste com ‹TestClient› no pytest"
],
q:[
["Onde o FastAPI gera a documentação interativa?",["/help","/docs","/api","/swagger.json apenas"],1,"Dá para testar cada rota pelo navegador."],
["Uma rota espera ‹dias: int› e recebe ‹abc›. O que acontece?",["A função roda e ‹dias› chega como texto","Dá erro 500 dentro da função","O FastAPI devolve 422 explicando o erro","O valor vira None e a função decide"],2,"Ao contrário de um script comum, a dica de tipo aqui é validada: o FastAPI barra antes de chamar a função e responde 422 com o campo e o motivo."],
["Qual código devolver quando o banco pedido não existe?",["200","500","404","201"],2,"Não encontrado."]
]}
,
{id:"tl-3",t:"Pydantic: validar o que entra na API",min:30,st:["FastAPI"],
body:R`
Na aula do FastAPI, uma rota que espera ‹dias: int› recusa ‹abc› com erro 422 sem você escrever nada. Quem faz isso por baixo é o **pydantic**: você descreve o formato do dado com tipos, e ele **converte** o que dá para converter e **recusa** o resto, dizendo o campo e o motivo.

Para engenharia de dados, isso vale em qualquer fronteira: o JSON de uma API, o corpo de um POST, uma linha de CSV que chega de outro time. É o **contrato** do dado, escrito em Python.

## Um modelo

~~~py
from datetime import date
from pydantic import BaseModel

class Medicao(BaseModel):
    servidor: str
    banco: str
    gb: float
    data: date

m = Medicao(servidor="SRVSQL01", banco="ERP_PROD", gb="410.2", data="2026-12-01")
print(m)
print(type(m.gb), type(m.data))
print(m.model_dump())
~~~

Repare: ‹gb› chegou como texto e virou ‹float›; ‹data› chegou como ‹"2026-12-01"› e virou ‹date›. O pydantic converte quando a conversão é segura.

## Quando o dado não serve

~~~py
from datetime import date
from pydantic import BaseModel, ValidationError

class Medicao(BaseModel):
    servidor: str
    banco: str
    gb: float
    data: date

try:
    Medicao(servidor="SRVSQL01", banco="ERP_PROD", gb="muito", data="01/12/2026")
except ValidationError as e:
    print(e.error_count(), "erros")
    for erro in e.errors():
        print(erro["loc"], "->", erro["msg"])
~~~

Cada erro traz o **campo** (‹loc›) e a **mensagem**. Uma API devolveria isso no 422; um pipeline gravaria numa tabela de **quarentena**, com o registro original, para alguém olhar.

## Regras além do tipo

‹Field› acrescenta limites, e ‹field_validator› roda uma função sua:

~~~py
from datetime import date
from pydantic import BaseModel, Field, ValidationError, field_validator

class Medicao(BaseModel):
    servidor: str
    banco: str = Field(min_length=1)
    gb: float = Field(ge=0)          # ge: maior ou igual
    data: date

    @field_validator("servidor")
    @classmethod
    def padroniza(cls, v: str) -> str:
        return v.strip().upper()

print(Medicao(servidor=" srvsql01 ", banco="DW", gb=197.9, data="2026-12-01").servidor)
try:
    Medicao(servidor="x", banco="", gb=-1, data="2026-12-01")
except ValidationError as e:
    print([erro["loc"][0] for erro in e.errors()])
~~~

| Recurso | Para quê |
| ‹Field(ge=0, le=100)› | limites numéricos |
| ‹Field(min_length=1, max_length=50)› | tamanho de texto (e de listas) |
| ‹Field(pattern=r"^[A-Z]{3}$")› | formato com expressão regular |
| ‹@field_validator("campo")› | regra sua: padronizar, conferir, recusar com ‹raise ValueError(...)› |
| ‹model_dump()› / ‹model_dump_json()› | de volta para dict / JSON |

Campo opcional se escreve como no Python comum: ‹apelido: str | None = None›.

## No FastAPI

O mesmo modelo vira o corpo de um POST, e a validação sai de graça:

~~~pyx
@app.post("/medicoes", status_code=201)
def registrar(m: Medicao):
    salvar(m.model_dump())
    return {"ok": True}
~~~

Um agente que mandar ‹gb: -1› recebe 422 com ‹loc: ["body", "gb"]›, e a sua função nem é chamada.

> ‹@dataclass› (aula de classes) só declara os campos; **não valida** nada. Use dataclass para organizar o seu código, e pydantic na fronteira, onde o dado vem de fora.
`,
ex:{mode:"py",
enun:R`
Os agentes de coleta mandam medições em JSON, e nem todas vêm certas. Complete o modelo ‹Medicao›:

- ‹servidor›: texto, gravado **sem espaços nas pontas e em maiúsculas** (‹" srvsql01 "› vira ‹"SRVSQL01"›);
- ‹banco›: texto com pelo menos 1 caractere;
- ‹gb›: número maior ou igual a 0;
- ‹data›: uma data (‹date›).

Depois escreva ‹validar_lote(registros)›, que devolve uma tupla ‹(validos, quarentena)›: ‹validos› é a lista de ‹Medicao› criadas; ‹quarentena› é a lista de tuplas ‹(posicao, campo)›, com a posição do registro na lista (começando em 0) e o **campo do primeiro erro** (‹e.errors()[0]["loc"][0]›). Guarde o resultado para ‹LOTE› em ‹validos› e ‹quarentena›.
`,
start:R`from datetime import date
from pydantic import BaseModel, Field, ValidationError, field_validator

class Medicao(BaseModel):
    servidor: str
    banco: str
    gb: float
    data: str   # TODO: tipos, limites e o validador do servidor

def validar_lote(registros):
    validos, quarentena = [], []
    # TODO: tente criar cada Medicao; se der ValidationError, vá para a quarentena
    return validos, quarentena

LOTE = [
    {"servidor": " srvsql01 ", "banco": "ERP_PROD", "gb": "412.7", "data": "2026-12-02"},
    {"servidor": "SRVSQL02", "banco": "DW", "gb": -3, "data": "2026-12-02"},
    {"servidor": "srvora01", "banco": "MES", "gb": 250.0, "data": "2026-12-02"},
    {"servidor": "SRVORA01", "banco": "", "gb": 91.5, "data": "2026-12-02"},
    {"servidor": "SRVSQL01", "banco": "RH", "gb": 45.1, "data": "02/12/2026"},
]
validos, quarentena = validar_lote(LOTE)
print(len(validos), "válidos; quarentena:", quarentena)
`,
check:R`from datetime import date
m = Medicao(servidor=" srvsql01 ", banco="ERP", gb="410.5", data="2026-12-01")
assert m.servidor == "SRVSQL01", f"servidor deveria virar 'SRVSQL01' (strip + upper); veio {m.servidor!r}."
assert m.data == date(2026, 12, 1), f"data deveria virar date(2026, 12, 1); veio {m.data!r}. Use o tipo date."
assert isinstance(m.gb, float) and m.gb == 410.5, "gb deveria virar o float 410.5."
for ruim, campo in [({"gb": -1}, "gb"), ({"banco": ""}, "banco"), ({"data": "ontem"}, "data")]:
    dados = {"servidor": "A", "banco": "B", "gb": 1, "data": "2026-12-01", **ruim}
    try:
        Medicao(**dados)
        assert False, f"Medicao com {ruim} deveria ser recusada (ValidationError)."
    except ValidationError:
        pass
assert [v.banco for v in validos] == ["ERP_PROD", "MES"], f"Os válidos do LOTE são ERP_PROD e MES; veio {[getattr(v, 'banco', v) for v in validos]}."
assert all(isinstance(v, Medicao) for v in validos), "validos deve ter objetos Medicao."
assert quarentena == [(1, "gb"), (3, "banco"), (4, "data")], f"quarentena deveria ser [(1, 'gb'), (3, 'banco'), (4, 'data')]; veio {quarentena}."
`,
sol:R`from datetime import date
from pydantic import BaseModel, Field, ValidationError, field_validator

class Medicao(BaseModel):
    servidor: str
    banco: str = Field(min_length=1)
    gb: float = Field(ge=0)
    data: date

    @field_validator("servidor")
    @classmethod
    def padroniza(cls, v: str) -> str:
        return v.strip().upper()

def validar_lote(registros):
    validos, quarentena = [], []
    for i, r in enumerate(registros):
        try:
            validos.append(Medicao(**r))
        except ValidationError as e:
            quarentena.append((i, e.errors()[0]["loc"][0]))
    return validos, quarentena

LOTE = [
    {"servidor": " srvsql01 ", "banco": "ERP_PROD", "gb": "412.7", "data": "2026-12-02"},
    {"servidor": "SRVSQL02", "banco": "DW", "gb": -3, "data": "2026-12-02"},
    {"servidor": "srvora01", "banco": "MES", "gb": 250.0, "data": "2026-12-02"},
    {"servidor": "SRVORA01", "banco": "", "gb": 91.5, "data": "2026-12-02"},
    {"servidor": "SRVSQL01", "banco": "RH", "gb": 45.1, "data": "02/12/2026"},
]
validos, quarentena = validar_lote(LOTE)
print(len(validos), "válidos; quarentena:", quarentena)
`,
dica:R`No modelo: ‹banco: str = Field(min_length=1)›, ‹gb: float = Field(ge=0)› e ‹data: date›. O validador: ‹@field_validator("servidor")›, ‹@classmethod› e ‹return v.strip().upper()›. No lote: ‹for i, r in enumerate(registros)› com ‹try: Medicao(**r)› e ‹except ValidationError as e›.`},
faca:[
"Instalar o pydantic no seu PC (‹python -m pip install pydantic›) e rodar os exemplos da aula",
"Pôr o modelo ‹Medicao› como corpo de um POST no ‹api.py› da aula do FastAPI e mandar um ‹gb› negativo pelo ‹/docs›",
"Gravar a quarentena do exercício num CSV, com o registro original e o motivo"
],
q:[
["‹gb: float› recebe o texto ‹\"410.2\"›. O que o pydantic faz?",["Recusa: texto não é float","Converte para 410.2, porque a conversão é segura","Guarda o texto e avisa no log","Converte para 410"],1,"Ele converte o que dá para converter com segurança; ‹\"muito\"› seria recusado."],
["Qual a diferença entre ‹@dataclass› e um modelo pydantic?",["Nenhuma: os dois validam tipos","A dataclass valida, o pydantic só organiza","A dataclass só declara os campos; o pydantic valida e converte","O pydantic só funciona dentro do FastAPI"],2,"Por isso o pydantic fica na fronteira, onde o dado vem de fora."],
["Num pipeline, o que fazer com o registro que falhou na validação?",["Apagar e seguir","Parar o pipeline inteiro sempre","Gravar na quarentena, com o motivo, e seguir com os válidos","Corrigir o valor para 0 e gravar"],2,"Quem cuida da origem olha a quarentena; o resto do lote não espera."]
]},

{id:"tl-4",t:"Consumir uma API paginada: do JSON à tabela validada",min:30,st:["requests"],
prep:R`import json as _json

class _Resposta:
    def __init__(self, status_code, corpo=None, headers=None):
        self.status_code, self._corpo, self.headers = status_code, corpo, headers or {}
    def json(self):
        return _json.loads(_json.dumps(self._corpo))
    def raise_for_status(self):
        if self.status_code >= 400:
            raise RuntimeError(f"HTTP {self.status_code}")

_PAGINAS = {
    None: {"dados": [
        {"id": 1, "servidor": "srvsql01", "banco": "ERP_PROD", "gb": "412.7", "data": "2026-12-02"},
        {"id": 2, "servidor": "SRVSQL02", "banco": "DW", "gb": 198.3, "data": "2026-12-02"}], "proximo": "c2"},
    "c2": {"dados": [
        {"id": 3, "servidor": "SRVORA01", "banco": "MES", "gb": 250.0, "data": "2026-12-02"},
        {"id": 4, "servidor": "SRVORA01", "banco": "FIN", "gb": -91.5, "data": "2026-12-02"}], "proximo": "c3"},
    "c3": {"dados": [
        {"id": 5, "servidor": "srvsql01", "banco": "RH", "gb": 45.1, "data": "2026-12-02"},
        {"id": 6, "servidor": "SRVSQL02", "banco": "BI", "gb": 12.0, "data": "ontem"}], "proximo": None},
}

def nova_api():
    """Uma API de medições, paginada por cursor. Devolve (get, chamadas).
    get(cursor) imita requests.get(URL, params={"cursor": cursor}).
    Na 1ª vez que pedem a página "c2", ela responde 429 (limite de requisições) com Retry-After: 2."""
    chamadas = []
    def get(cursor=None):
        chamadas.append(cursor)
        if len(chamadas) > 20:
            raise RuntimeError("Mais de 20 chamadas à API: o laço não termina? Pare quando proximo for None.")
        if cursor == "c2" and chamadas.count("c2") == 1:
            return _Resposta(429, {"erro": "muitas requisições"}, {"Retry-After": "2"})
        if cursor not in _PAGINAS:
            return _Resposta(404, {"erro": "cursor inválido"})
        return _Resposta(200, _PAGINAS[cursor])
    return get, chamadas
`,
body:R`
Na aula de requests (au-3), a API devolvia tudo de uma vez. APIs de verdade não fazem isso: devolvem **uma página** por vez e dizem como pedir a próxima. E, se você pedir rápido demais, respondem **429 Too Many Requests**. Uma ingestão de API bem feita junta três coisas: **paginar**, **respeitar o limite** e **validar** cada registro.

## Paginação

Os dois formatos mais comuns:

| Tipo | Como pede a próxima | Cuidado |
| por número | ‹?page=2&per_page=100› | se entrar registro novo no meio, um item pode pular de página |
| por cursor | ‹?cursor=c2› (a resposta traz o próximo cursor) | o mais seguro: continue até o cursor vir vazio |

Nesta aula, a API simulada já está carregada: ‹get, chamadas = nova_api()› cria uma, e ‹get(cursor)› faz o papel de ‹requests.get(URL, params={"cursor": cursor}, timeout=10)›. Rode e veja a primeira página:

~~~py
get, chamadas = nova_api()
r = get(None)
print(r.status_code)
print(r.json())
~~~

## O laço

~~~py
get, chamadas = nova_api()
cursor, total = None, 0
while True:
    r = get(cursor)
    print("cursor", cursor, "->", r.status_code)
    if r.status_code != 200:
        break                      # ainda não tratamos o 429: veja abaixo
    corpo = r.json()
    total += len(corpo["dados"])
    cursor = corpo["proximo"]
    if cursor is None:
        break
print(total, "registros; chamadas:", chamadas)
~~~

O laço parou no 429 e perdeu metade dos dados. Em produção, isso é um pipeline "verde" com dados faltando: o pior tipo de erro.

## Respeitar o limite (429 e Retry-After)

Quando a API responde 429, ela costuma dizer **quanto esperar** no cabeçalho ‹Retry-After› (em segundos). O certo é esperar esse tempo e **pedir a mesma página de novo**. É o primo do retry com backoff da aula pl-6, só que o tempo vem do servidor.

~~~pyx
if r.status_code == 429:
    time.sleep(int(r.headers.get("Retry-After", "1")))
    continue                     # mesma página, mesmo cursor
r.raise_for_status()             # 4xx/5xx que não sabemos tratar: falha alto
~~~

> Receba a função de esperar como parâmetro (‹dormir=time.sleep›), como na aula pl-6. Assim, o teste passa uma função que só anota o tempo, e não espera de verdade.

## Validar e separar

Cada registro passa pelo modelo pydantic da aula tl-3. Os válidos viram a tabela; os inválidos vão para a quarentena com o ‹id› e o motivo, e o pipeline segue.

> Em produção, some a isso: ‹timeout› em toda chamada, um ‹User-Agent› que identifique o seu sistema, o cursor salvo como **marca d'água** (para retomar de onde parou) e a gravação em Parquet na bronze. O projeto-guia 2 (p2) faz exatamente isso.
`,
ex:{mode:"py",
enun:R`
Escreva ‹baixar_tudo(get, dormir=time.sleep)›: percorre todas as páginas a partir do cursor ‹None› e devolve a lista com **todos os registros**, na ordem. Regras:

- resposta **429**: chame ‹dormir(segundos)› com o valor do cabeçalho ‹Retry-After› (convertido para ‹int›) e peça **a mesma página** de novo;
- outra resposta que não seja 200: ‹r.raise_for_status()›;
- pare quando ‹proximo› vier ‹None›.

Depois, com o modelo ‹Medicao› já escrito, separe os registros: ‹tabela› é um ‹DataFrame› com os válidos (‹m.model_dump()› de cada um, mais a coluna ‹id›) e ‹quarentena› é a lista de tuplas ‹(id, campo do primeiro erro)›.
`,
start:R`import time
import pandas as pd
from datetime import date
from pydantic import BaseModel, Field, ValidationError, field_validator

class Medicao(BaseModel):
    servidor: str
    banco: str = Field(min_length=1)
    gb: float = Field(ge=0)
    data: date

    @field_validator("servidor")
    @classmethod
    def padroniza(cls, v: str) -> str:
        return v.strip().upper()

def baixar_tudo(get, dormir=time.sleep):
    registros = []
    # TODO: laço com o cursor; trate o 429 com Retry-After
    return registros

esperas = []
get, chamadas = nova_api()
registros = baixar_tudo(get, dormir=esperas.append)

linhas, quarentena = [], []
# TODO: valide cada registro com Medicao (o "id" não faz parte do modelo)
tabela = pd.DataFrame(linhas)
print(tabela)
print("quarentena:", quarentena, "| esperas:", esperas, "| chamadas:", chamadas)
`,
check:R`assert esperas == [2], f"No 429 da página c2, espere o Retry-After (2 s) uma vez: dormir(2). Esperas registradas: {esperas}."
assert chamadas == [None, "c2", "c2", "c3"], f"As chamadas deveriam ser [None, 'c2', 'c2', 'c3'] (a c2 de novo depois do 429); foram {chamadas}."
assert [r["id"] for r in registros] == [1, 2, 3, 4, 5, 6], f"baixar_tudo deveria trazer os 6 registros, na ordem; veio ids {[r.get('id') for r in registros]}."
assert quarentena == [(4, "gb"), (6, "data")], f"quarentena deveria ser [(4, 'gb'), (6, 'data')]; veio {quarentena}."
assert len(tabela) == 4 and list(tabela["id"]) == [1, 2, 3, 5], f"tabela deveria ter os ids 1, 2, 3 e 5; veio {list(tabela['id']) if 'id' in tabela else list(tabela.columns)}."
assert list(tabela["servidor"]) == ["SRVSQL01", "SRVSQL02", "SRVORA01", "SRVSQL01"], "Use m.model_dump(): os servidores saem padronizados pelo modelo."
g2, ch2 = nova_api()
def so_404(cursor=None):
    return _Resposta(404, {"erro": "x"})
try:
    baixar_tudo(so_404, dormir=lambda s: None)
    assert False, "Uma resposta 404 deveria levantar erro (r.raise_for_status())."
except RuntimeError:
    pass
`,
sol:R`import time
import pandas as pd
from datetime import date
from pydantic import BaseModel, Field, ValidationError, field_validator

class Medicao(BaseModel):
    servidor: str
    banco: str = Field(min_length=1)
    gb: float = Field(ge=0)
    data: date

    @field_validator("servidor")
    @classmethod
    def padroniza(cls, v: str) -> str:
        return v.strip().upper()

def baixar_tudo(get, dormir=time.sleep):
    registros, cursor = [], None
    while True:
        r = get(cursor)
        if r.status_code == 429:
            dormir(int(r.headers.get("Retry-After", "1")))
            continue
        if r.status_code != 200:
            r.raise_for_status()
        corpo = r.json()
        registros.extend(corpo["dados"])
        cursor = corpo["proximo"]
        if cursor is None:
            return registros

esperas = []
get, chamadas = nova_api()
registros = baixar_tudo(get, dormir=esperas.append)

linhas, quarentena = [], []
for r in registros:
    dados = {k: v for k, v in r.items() if k != "id"}
    try:
        linhas.append({"id": r["id"], **Medicao(**dados).model_dump()})
    except ValidationError as e:
        quarentena.append((r["id"], e.errors()[0]["loc"][0]))
tabela = pd.DataFrame(linhas)
print(tabela)
print("quarentena:", quarentena, "| esperas:", esperas, "| chamadas:", chamadas)
`,
dica:R`O laço: ‹r = get(cursor)›; ‹if r.status_code == 429: dormir(int(r.headers["Retry-After"])); continue›; depois ‹corpo = r.json()›, ‹registros.extend(corpo["dados"])› e ‹cursor = corpo["proximo"]›. Na validação, tire o ‹id› antes (‹{k: v for k, v in r.items() if k != "id"}›) e junte de volta: ‹{"id": r["id"], **Medicao(**dados).model_dump()}›.`},
faca:[
"Escolher uma API pública paginada (por exemplo, a do GitHub: ‹/repos/DONO/REPO/issues?per_page=100›) e baixar todas as páginas com ‹requests›, seguindo o cabeçalho ‹Link›",
"Salvar o último cursor num arquivo e fazer o script retomar dali (a marca d'água)",
"Gravar a tabela em Parquet e a quarentena em CSV, com a data da carga no nome"
],
q:[
["A API respondeu 429 com ‹Retry-After: 30›. O que fazer?",["Pular para a próxima página","Esperar 30 segundos e pedir a mesma página","Tentar de novo imediatamente, várias vezes","Parar o pipeline e avisar que a API caiu"],1,"429 é ‹espere›, não ‹erro›; pular a página perde dados."],
["Por que paginação por cursor é mais segura que por número de página?",["Porque é mais rápida","Porque registros novos no meio não fazem itens pularem ou repetirem","Porque não precisa de autenticação","Porque devolve páginas maiores"],1,"Com ‹page=2›, um registro inserido no começo empurra tudo uma posição."],
["O laço da ingestão terminou num 500 e ninguém percebeu. Qual o erro de projeto?",["Não ter usado cursor","Não ter chamado ‹raise_for_status()› (ou tratado o código) para falhar alto","Não ter validado com pydantic","Ter usado ‹while True›"],1,"Pipeline que engole erro fica ‹verde› com dados faltando."]
]},

{id:"tl-5",t:"Testar o painel: o AppTest do Streamlit",min:30,st:["Streamlit"],
stl:{arquivos:{"coleta.csv":COLETA}},
body:R`
Na aula tl-1 você separou as contas da tela e testou as contas. Falta testar a **tela**: o filtro está na barra lateral? A métrica muda quando alguém escolhe um servidor? O aviso aparece quando um banco passa do limite? Abrir o navegador e clicar a cada mudança não escala. O Streamlit traz o **AppTest** (‹streamlit.testing.v1›), que roda o ‹painel.py› **sem servidor e sem navegador**, deixa você ler o que apareceu na tela e simular cliques.

~~~pyx
# test_painel.py (na mesma pasta do painel.py e do coleta.csv)
from streamlit.testing.v1 import AppTest

def test_painel_abre_sem_erro():
    at = AppTest.from_file("painel.py").run()
    assert not at.exception                      # o script rodou até o fim
    assert at.title[0].value == "Tamanho dos bancos"

def test_filtro_de_servidor_muda_as_metricas():
    at = AppTest.from_file("painel.py").run()
    at.multiselect[0].select("SRVORA01").run()   # "clica" no filtro e roda o script de novo
    assert at.metric[0].value == "2"
~~~

No seu PC: ‹python -m pytest›. É o mesmo pytest da aula pp-3: o AppTest só entrega a tela já montada para você conferir.

## O que dá para ler

| Na tela | No AppTest | O que vem |
|---|---|---|
| ‹st.title›, ‹st.header› | ‹at.title[0].value› | o texto |
| ‹st.metric› | ‹at.metric[0].label› e ‹.value› | o valor **como texto** (‹"4"›, ‹"952.5"›) |
| ‹st.warning›, ‹st.success›, ‹st.error› | ‹at.warning[0].value› | a mensagem |
| ‹st.dataframe› | ‹at.dataframe[0].value› | o próprio DataFrame |
| erro no script | ‹at.exception› | a lista de erros (vazia se rodou bem) |
| a barra lateral | ‹at.sidebar.multiselect› | só os widgets da lateral |

## O que dá para clicar

Cada widget tem um jeito de mudar o valor, e o ‹.run()› no fim roda o script de novo, como o Streamlit faz a cada clique:

- ‹at.multiselect[0].select("SRVORA01").run()› e ‹.unselect(...)›;
- ‹at.number_input[0].set_value(200).run()›, ‹.increment()›;
- ‹at.selectbox[0].select("DW").run()›, ‹at.checkbox[0].check().run()›, ‹at.button[0].click().run()›.

> Procure o widget pelo **rótulo** e não pela posição quando o painel tiver vários do mesmo tipo: um filtro novo no topo empurra o ‹[0]› e quebra o teste sem o painel estar errado. Melhor ainda: dê uma ‹key› ao widget (‹st.number_input("Limite", key="limite")›) e use ‹at.number_input(key="limite")›.

## Aqui no site

O exercício abaixo é diferente dos outros: o que você escreve **é o painel.py inteiro**, igual ao do seu PC. **▶ Rodar** passa o painel pelo AppTest e mostra o que apareceu na tela, em texto. **▶ Abrir o painel** abre a tela de verdade numa aba nova. **✓ Verificar** é um teste com AppTest: ele lê as métricas, escolhe um servidor no filtro, muda o limite e confere se a tela respondeu. A primeira vez baixa o Streamlit (uns 15 MB) e leva uns 20 segundos.
`,
ex:{mode:"stl",
enun:R`
Complete o ‹painel.py›. Com o ‹coleta.csv› da aula, ele precisa mostrar:

1. o título **Tamanho dos bancos** (já está lá);
2. na **barra lateral**: o filtro ‹st.sidebar.multiselect("Servidor", ...)› com os servidores em ordem alfabética (vazio = todos) e ‹st.sidebar.number_input("Alerta acima de (GB)", value=400.0)›;
3. para a **data mais recente**, depois do filtro, três métricas: ‹"Bancos"› (quantos), ‹"Total (GB)"› (soma com 1 casa, como ‹f"{total:.1f}"›) e ‹"Maior"› (o nome do maior banco);
4. se algum banco dessa data passar do limite: ‹st.warning("Acima do limite: ERP_PROD, MES")›, com os nomes do maior para o menor, separados por vírgula e espaço; se nenhum passar: ‹st.success("Nenhum banco acima do limite.")›;
5. a tabela (‹st.dataframe›) com os bancos dessa data, do maior para o menor.
`,
start:R`import pandas as pd
import streamlit as st

st.title("Tamanho dos bancos")

@st.cache_data
def carregar():
    return pd.read_csv("coleta.csv", parse_dates=["data"])

df = carregar()

# TODO 1: na barra lateral, o filtro "Servidor" e o "Alerta acima de (GB)"
# TODO 2: os bancos da data mais recente (depois do filtro), do maior para o menor
# TODO 3: as métricas "Bancos", "Total (GB)" e "Maior"
# TODO 4: o st.warning com os bancos acima do limite, ou o st.success
# TODO 5: a tabela
`,
check:R`assert not at.exception, f"O painel deu erro ao rodar ({at.exception[0].proto.type}: {at.exception[0].message}). Clique em ▶ Rodar para ver a linha."
assert at.title and at.title[0].value == "Tamanho dos bancos", "O título deve ser «Tamanho dos bancos»."
srv = _widget(at.sidebar, "multiselect", "Servidor")
assert srv is not None, "Falta o filtro «Servidor» na barra lateral: st.sidebar.multiselect(\"Servidor\", ...)."
assert list(srv.options) == ["SRVORA01", "SRVSQL01", "SRVSQL02"], f"As opções do filtro devem ser os servidores em ordem alfabética; vieram {list(srv.options)}."
lim = _widget(at.sidebar, "number_input", "Alerta acima de (GB)")
assert lim is not None, "Falta o «Alerta acima de (GB)» na barra lateral: st.sidebar.number_input(...)."
assert lim.value == 400, f"O limite deve começar em 400; começou em {lim.value}."
for rot, esp in [("Bancos", "4"), ("Total (GB)", "952.5"), ("Maior", "ERP_PROD")]:
    v = _metrica(at, rot)
    assert v is not None, f"Falta a métrica «{rot}» (st.metric(\"{rot}\", ...))."
    assert v == esp, f"Sem filtro, a métrica «{rot}» deveria mostrar {esp}; mostrou {v}. Use só a data mais recente."
avisos = [w.value for w in at.warning]
assert avisos == ["Acima do limite: ERP_PROD"], f"Com o limite em 400, o aviso deveria ser «Acima do limite: ERP_PROD»; veio {avisos or 'nenhum st.warning'}."
assert not at.success, "Com um banco acima do limite, não mostre o st.success."
assert len(at.dataframe) == 1, f"O painel deve ter uma tabela (st.dataframe); tem {len(at.dataframe)}."
tab = at.dataframe[0].value
assert len(tab) == 4, f"A tabela deve ter os 4 bancos da data mais recente; tem {len(tab)} linha(s)."
assert list(tab["banco"]) == ["ERP_PROD", "MES", "DW", "FIN"], f"A tabela deve ir do maior para o menor; veio {list(tab['banco'])}."
_widget(at, "multiselect", "Servidor").select("SRVORA01").run()
assert not at.exception, f"Depois de escolher SRVORA01 no filtro, o painel deu erro: {at.exception[0].message}."
obtido = [_metrica(at, r) for r in ["Bancos", "Total (GB)", "Maior"]]
assert obtido == ["2", "341.5", "MES"], f"Escolhendo SRVORA01 no filtro, as métricas deveriam ser 2, 341.5 e MES; vieram {obtido}. O filtro está sendo aplicado antes das contas?"
assert [w.value for w in at.success] == ["Nenhum banco acima do limite."] and not at.warning, "Só SRVORA01 com limite 400: nenhum banco passa, então o painel mostra só o st.success(\"Nenhum banco acima do limite.\")."
_widget(at, "number_input", "Alerta acima de (GB)").set_value(200).run()
assert [w.value for w in at.warning] == ["Acima do limite: MES"], f"SRVORA01 com limite 200: o aviso deveria ser «Acima do limite: MES»; veio {[w.value for w in at.warning]}. O limite do number_input está sendo usado?"
at2 = _painel().run()
_widget(at2, "number_input", "Alerta acima de (GB)").set_value(100).run()
assert [w.value for w in at2.warning] == ["Acima do limite: ERP_PROD, MES, DW"], f"Sem filtro e limite 100, o aviso deveria ser «Acima do limite: ERP_PROD, MES, DW» (do maior para o menor); veio {[w.value for w in at2.warning]}."
`,
sol:R`import pandas as pd
import streamlit as st

st.title("Tamanho dos bancos")

@st.cache_data
def carregar():
    return pd.read_csv("coleta.csv", parse_dates=["data"])

df = carregar()

servidores = st.sidebar.multiselect("Servidor", sorted(df["servidor"].unique()))
limite = st.sidebar.number_input("Alerta acima de (GB)", value=400.0, step=10.0)
if servidores:
    df = df[df["servidor"].isin(servidores)]

hoje = df[df["data"] == df["data"].max()].sort_values("gb", ascending=False)

c1, c2, c3 = st.columns(3)
c1.metric("Bancos", len(hoje))
c2.metric("Total (GB)", f"{hoje['gb'].sum():.1f}")
c3.metric("Maior", hoje["banco"].iloc[0])

acima = hoje[hoje["gb"] > limite]
if len(acima):
    st.warning("Acima do limite: " + ", ".join(acima["banco"]))
else:
    st.success("Nenhum banco acima do limite.")

st.dataframe(hoje, hide_index=True)
`,
dica:R`Os filtros: ‹servidores = st.sidebar.multiselect("Servidor", sorted(df["servidor"].unique()))› e ‹limite = st.sidebar.number_input("Alerta acima de (GB)", value=400.0)›. Filtre **antes** de achar a data mais recente: ‹hoje = df[df["data"] == df["data"].max()].sort_values("gb", ascending=False)›. Com ‹hoje› já ordenado, o maior é ‹hoje["banco"].iloc[0]› e os acima do limite saem na ordem certa: ‹", ".join(hoje[hoje["gb"] > limite]["banco"])›.`,
porque:R`Repare no que o teste pegaria se você mudasse o painel depois: trocar o rótulo de um filtro, calcular o total antes de filtrar ou esquecer a ordenação. Cada um desses erros passa despercebido num clique rápido no navegador, e o AppTest pega todos em menos de um segundo, a cada commit.`},
faca:[
"Instalar o Streamlit e o pytest no venv e salvar o ‹painel.py› do exercício e o ‹coleta.csv›",
"Escrever o ‹test_painel.py› com três testes (abre sem erro, o filtro muda as métricas, o limite muda o aviso) e rodar ‹python -m pytest›",
"Quebrar o painel de propósito (trocar o rótulo do filtro) e ver o teste falhar; depois trocar ‹[0]› por ‹key=› nos widgets"
],
q:[
["O que o ‹AppTest.from_file(\"painel.py\").run()› faz?",["Sobe o servidor do Streamlit e abre o navegador escondido","Roda o script sem servidor e guarda o que ele pôs na tela","Confere só a sintaxe do arquivo, sem rodar","Tira um print da tela para comparar com uma imagem"],1,"Não há servidor nem navegador: o script roda e os elementos ficam em ‹at›, prontos para ler e clicar. Por isso ele é rápido e cabe no pytest e no CI."],
["Depois de ‹at.multiselect[0].select(\"SRVORA01\")›, as métricas não mudaram. O que faltou?",["Chamar ‹.run()›, que roda o script de novo","Chamar ‹at.refresh()›","Esperar alguns segundos com ‹time.sleep›","Criar um AppTest novo"],0,"No Streamlit, o clique roda o script de novo. No AppTest é igual: mudar o widget só marca o valor, e o ‹.run()› executa."],
["‹at.metric[0].value› devolveu ‹\"952.5\"›. Por que comparar com texto, e não com o número 952.5?",["Porque o AppTest converte tudo para texto por segurança","Porque a métrica guarda o que aparece na tela, já formatado","Porque o pandas devolve strings","É um erro: deveria vir float"],1,"A métrica é o que o usuário lê: ‹f\"{x:.1f}\"› já virou texto. O teste confere exatamente o que aparece."],
["O teste usa ‹at.number_input[0]› e quebrou quando alguém pôs um filtro de data no topo do painel. Como evitar?",["Usar ‹[-1]› em vez de ‹[0]›","Procurar pelo rótulo ou por uma ‹key› própria do widget","Não testar os widgets, só as métricas","Rodar os testes numa ordem fixa"],1,"A posição muda com qualquer widget novo. Rótulo ou ‹key› identificam o widget pelo que ele é."]
]}
]});
}
