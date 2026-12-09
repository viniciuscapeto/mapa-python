/* Mapa do Python: dados do mapa de metrô (linhas, estações e o conteúdo de cada uma).
   Carregado antes de js/app.js, que usa LINES e INFO. */
const LINES=[
 {k:"red",n:1,name:"Dados",st:[["pandas",8,6,"n"],["numpy",6,6,"s"],["polars",4,4,"n"],["openpyxl",2.6,4,"n"],["matplotlib",1.2,4,"s"]]},
 {k:"blue",n:2,name:"Bancos",st:[["pyodbc",12,6,"n"],["oracledb",14,6,"s"],["SQLAlchemy",16,4,"n"],["trino",17.5,4,"s"],["pyiceberg",18.8,4,"n"]]},
 {k:"amber",n:3,name:"Automação",st:[["pathlib",10,4.5,"e"],["logging",10,3,"e"],["requests",8.5,1.5,"n"],["pywin32",6.5,1.5,"n"],["APScheduler",4.5,1.5,"n"]]},
 {k:"green",n:4,name:"Telas e APIs",st:[["Streamlit",10,7.5,"e"],["FastAPI",10,9,"e"],["Flask",11.5,10.5,"s"],["Django",13.5,10.5,"s"],["Jinja2",15.5,10.5,"s"]]},
 {k:"grey",n:5,name:"ML e IA",future:1,st:[["scikit-learn",8.5,7.5,"w"],["statsmodels",7,9,"w"],["PyTorch",5.5,10.5,"s"],["anthropic",3.5,10.5,"s"],["LangChain",1.5,10.5,"s"]]}
];
const INFO={
 python:{d:"A estação central. Antes de pegar qualquer linha, crie um ambiente isolado por projeto: assim cada projeto tem as suas bibliotecas e versões.",pip:"python -m venv .venv",cmd:"python -m venv .venv && .venv\\Scripts\\activate",code:`# no terminal, dentro da pasta do projeto
python -m venv .venv
.venv\\Scripts\\activate

pip install pandas sqlalchemy pyodbc oracledb
pip freeze > requirements.txt`,out:`(.venv) Successfully installed pandas-2.3.1 sqlalchemy-2.0.41
       pyodbc-5.2.0 oracledb-3.2.0 numpy-2.3.1
(.venv) requirements.txt criado`},
 pandas:{d:"Tabelas em memória (DataFrame). Lê CSV, Excel e SQL; filtra, agrupa, junta e exporta. É o Excel com SQL do Python, e a primeira estação que você deve visitar.",pip:"pandas",code:`import pandas as pd

df = pd.read_csv("bancos.csv")

# SELECT servidor, SUM(tamanho_gb) ... GROUP BY servidor
resumo = df.groupby("servidor")["tamanho_gb"].sum()
print(resumo.sort_values(ascending=False))`,out:`servidor
SRVSQL01    412.7
SRVSQL02    198.3
SRVORA01     91.5
Name: tamanho_gb, dtype: float64`},
 numpy:{d:"Vetores e matrizes com contas muito rápidas. O pandas usa o numpy por baixo, então você vai esbarrar nele sem perceber.",pip:"numpy",code:`import numpy as np

# tamanho de um dump nas últimas 4 semanas (GB)
dump = np.array([3.10, 3.12, 3.13, 3.14])

print("cresce por semana:", np.diff(dump).mean().round(3), "GB")`,out:`cresce por semana: 0.013 GB`},
 polars:{d:"Alternativa ao pandas escrita em Rust: muito mais rápida com arquivos grandes. Vale conhecer depois que o pandas estiver confortável.",pip:"polars",code:`import polars as pl

df = pl.read_csv("dumps_2026.csv")
top = df.group_by("banco").agg(pl.col("gb").max())
print(top.sort("gb", descending=True).head(3))`,out:`shape: (3, 2)
┌───────────┬──────┐
│ banco     ┆ gb   │
╞═══════════╪══════╡
│ ProcomRHF ┆ 3.14 │
│ ProcomLF  ┆ 2.48 │
│ ProcomEAF ┆ 1.65 │
└───────────┴──────┘`},
 openpyxl:{d:"Lê e escreve arquivos .xlsx com formatação, cores, fórmulas e várias abas. Ótimo para o relatório que alguém ainda quer em Excel.",pip:"openpyxl",code:`from openpyxl import Workbook

wb = Workbook()
ws = wb.active
ws.append(["Banco", "GB", "Status"])
ws.append(["ProcomRHF", 3.14, "OK"])
wb.save("relatorio.xlsx")
print("relatorio.xlsx salvo")`,out:`relatorio.xlsx salvo`},
 matplotlib:{d:"A base dos gráficos em Python: barras, linhas, dispersão. Para gráficos interativos no navegador, olhe o plotly.",pip:"matplotlib",code:`import matplotlib.pyplot as plt

bancos = ["EAF", "LAB", "LF", "RHF", "RM"]
gb = [1.65, 0.51, 2.48, 3.14, 1.22]

plt.bar(bancos, gb)
plt.title("Tamanho dos dumps (GB)")
plt.savefig("dumps.png")`,out:`[gráfico salvo em dumps.png]`},
 pyodbc:{d:"Conecta no SQL Server pelo ODBC Driver 17 ou 18, com login do Windows (o mesmo do SSMS) ou usuário SQL.",pip:"pyodbc",code:`import pyodbc

cn = pyodbc.connect(
    "DRIVER={ODBC Driver 17 for SQL Server};"
    "SERVER=SRVSQL01;Trusted_Connection=yes")

for r in cn.execute("SELECT name, recovery_model_desc FROM sys.databases"):
    print(r.name, r.recovery_model_desc)`,out:`master SIMPLE
model FULL
msdb SIMPLE
ERP_PROD FULL`},
 oracledb:{d:"Driver oficial do Oracle, sucessor do cx_Oracle. No modo padrão (thin) nem precisa do Oracle Client instalado.",pip:"oracledb",code:`import oracledb

cn = oracledb.connect(user="leitura", password=senha,
                      dsn="srvora01/orcl")
cur = cn.cursor()
cur.execute("""SELECT tablespace_name, ROUND(used_percent)
               FROM dba_tablespace_usage_metrics""")
print(cur.fetchmany(3))`,out:`[('SYSTEM', 71), ('USERS', 43), ('APP_DATA', 88)]`},
 SQLAlchemy:{d:"Uma forma única de conectar em qualquer banco. É o que o pandas usa por baixo em read_sql e to_sql.",pip:"sqlalchemy",code:`from sqlalchemy import create_engine
import pandas as pd

eng = create_engine(
    "mssql+pyodbc://SRVSQL01/master"
    "?driver=ODBC+Driver+17+for+SQL+Server&trusted_connection=yes")

print(pd.read_sql("SELECT TOP 3 name, create_date FROM sys.databases", eng))`,out:`     name         create_date
0  master 2003-04-08 09:13:36
1  tempdb 2026-11-28 06:02:11
2   model 2003-04-08 09:13:36`},
 trino:{d:"Cliente do Trino, o motor SQL que consulta o datalake. Você escreve SQL normal e recebe as linhas no Python.",pip:"trino",code:`import trino

cn = trino.dbapi.connect(host="localhost", port=8080,
                         user="analista", catalog="iceberg")
cur = cn.cursor()
cur.execute("SELECT count(*) FROM bruto.producao")
print(cur.fetchone())`,out:`[1284533]`},
 pyiceberg:{d:"Lê e escreve tabelas Apache Iceberg direto do Python, sem passar pelo Trino. Bom para cargas e leituras rápidas.",pip:"pyiceberg",code:`from pyiceberg.catalog import load_catalog

cat = load_catalog("lake")
t = cat.load_table("gold.producao")
print(t.scan(limit=3).to_pandas())`,out:`   data        linha   toneladas
0  2026-12-01  LF1     812.4
1  2026-12-01  LF2     790.1
2  2026-12-01  RHF     655.0`},
 pathlib:{d:"Andar por pastas, achar, copiar e mover arquivos sem sofrimento com barras e caminhos. Já vem com o Python.",pip:"(já vem com o Python)",code:`from pathlib import Path

pasta = Path(r"E:\\oracle\\backup")
logs = sorted(pasta.rglob("*.log"))

for f in logs[-3:]:
    print(f.name, f.stat().st_size // 1024, "KB")`,out:`exp_full_orcl_2026-11-30.log 66 KB
exp_full_orcl_2026-12-01.log 66 KB
exp_full_orcl_2026-12-02.log 66 KB`},
 logging:{d:"Registra o que o script fez, com data, hora e nível, num arquivo. Indispensável em qualquer coisa que roda sozinha de madrugada.",pip:"(já vem com o Python)",code:`import logging

logging.basicConfig(
    filename="coleta.log", level=logging.INFO,
    format="%(asctime)s %(levelname)s %(message)s")

logging.info("Coleta iniciada")
logging.warning("BANCO3 sem dump hoje")`,cmd:"python exemplo.py && type coleta.log",out:`2026-12-02 07:00:01 INFO Coleta iniciada
2026-12-02 07:00:04 WARNING BANCO3 sem dump hoje`},
 requests:{d:"Chama APIs e baixa páginas em uma linha. Na rede da empresa, lembre de configurar o proxy.",pip:"requests",code:`import requests

r = requests.get(
    "https://api.github.com/repos/pandas-dev/pandas",
    timeout=10)

print(r.status_code, r.json()["full_name"])`,out:`200 pandas-dev/pandas`},
 pywin32:{d:"Controla programas do Windows: Outlook, Excel, Word. Dá para ler e-mails, salvar anexos e gerar planilhas automaticamente.",pip:"pywin32",code:`import win32com.client

ol = win32com.client.Dispatch("Outlook.Application")
caixa = ol.GetNamespace("MAPI").Folders.Item(1)
pasta = caixa.Folders["Logs"]

for m in list(pasta.Items)[:3]:
    print(m.ReceivedTime, m.Subject)`,out:`2026-12-02 01:31:06 Datapump BANCO1
2026-12-02 01:26:34 Datapump BANCO2
2026-12-02 01:15:19 Datapump BANCO3`},
 APScheduler:{d:"Agenda tarefas dentro do próprio script: todo dia, a cada hora, ou com expressão cron. Alternativa ao Agendador de Tarefas.",pip:"apscheduler",code:`from apscheduler.schedulers.blocking import BlockingScheduler

s = BlockingScheduler()

@s.scheduled_job("cron", hour=7)
def coleta():
    print("coletando tamanhos dos bancos...")

s.start()`,out:`[07:00:00] coletando tamanhos dos bancos...
[07:00:00 do dia seguinte] coletando tamanhos dos bancos...`},
 Streamlit:{d:"Painel interativo só com Python: tabela, filtro e gráfico em poucas linhas, sem saber HTML. A forma mais rápida de mostrar dados para alguém.",pip:"streamlit",cmd:"streamlit run painel.py",fname:"painel.py",code:`import streamlit as st
import pandas as pd

st.title("Tamanho dos bancos")
df = pd.read_csv("bancos.csv")

srv = st.selectbox("Servidor", df.servidor.unique())
st.bar_chart(df[df.servidor == srv], x="banco", y="tamanho_gb")`,out:`  You can now view your Streamlit app in your browser.

  Local URL: http://localhost:8501`},
 FastAPI:{d:"Cria APIs rápidas, com validação e documentação automática em /docs. Ideal para expor dados para outros sistemas.",pip:"fastapi uvicorn",cmd:"uvicorn api:app",fname:"api.py",code:`from fastapi import FastAPI

app = FastAPI()

@app.get("/bancos/{nome}")
def banco(nome: str):
    return {"banco": nome, "backup": "ok"}`,out:`INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     GET /bancos/ERP_PROD  200 OK
          {"banco":"ERP_PROD","backup":"ok"}`},
 Flask:{d:"Framework web pequeno e simples de começar. Bom para sites internos e protótipos.",pip:"flask",fname:"app.py",cmd:"python app.py",code:`from flask import Flask

app = Flask(__name__)

@app.route("/")
def home():
    return "Backups em dia"

app.run()`,out:` * Running on http://127.0.0.1:5000
 * GET / 200`},
 Django:{d:"Sistema completo com login, banco, telas e painel de administração prontos. Mais pesado, para projetos grandes.",pip:"django",fname:"terminal",cmd:"django-admin startproject portal",code:`# no terminal
django-admin startproject portal
cd portal
python manage.py startapp backups
python manage.py migrate
python manage.py runserver`,out:`Operations to perform: Apply all migrations
  Applying auth.0001_initial... OK
Starting development server at http://127.0.0.1:8000/`},
 Jinja2:{d:"Modelos de texto e HTML com variáveis, laços e condições. Ótimo para gerar relatórios e e-mails automáticos.",pip:"jinja2",code:`from jinja2 import Template

t = Template("{{ banco }}: {{ gb }} GB {% if ok %}OK{% else %}ERRO{% endif %}")

print(t.render(banco="BANCO1", gb=2.48, ok=True))`,out:`BANCO1: 2.48 GB OK`},
 "scikit-learn":{d:"Machine learning clássico: previsão, classificação e agrupamento. Ex.: prever quanto um banco vai crescer.",pip:"scikit-learn",code:`from sklearn.linear_model import LinearRegression
import numpy as np

semanas = np.arange(8).reshape(-1, 1)
gb = [3.10, 3.11, 3.12, 3.12, 3.13, 3.13, 3.14, 3.14]

m = LinearRegression().fit(semanas, gb)
print(m.predict([[52]]))  # daqui a ~1 ano`,out:`[3.39511905]`},
 statsmodels:{d:"Estatística e séries temporais, com resumos no estilo dos softwares estatísticos.",pip:"statsmodels",code:`import statsmodels.api as sm

gb = [3.10, 3.11, 3.12, 3.12, 3.13, 3.13, 3.14, 3.14]
X = sm.add_constant(list(range(8)))

m = sm.OLS(gb, X).fit()
print("R²:", round(m.rsquared, 3))`,out:`R²: 0.948`},
 PyTorch:{d:"Redes neurais e deep learning. Fica para quando as outras linhas estiverem rodando.",pip:"torch",code:`import torch

x = torch.tensor([[1., 2.], [3., 4.]])
print(x @ x.T)`,out:`tensor([[ 5., 11.],
        [11., 25.]])`},
 anthropic:{d:"SDK para chamar o Claude pelo código: resumir logs, classificar textos, responder perguntas sobre dados.",pip:"anthropic",code:`import anthropic

c = anthropic.Anthropic()
r = c.messages.create(
    model="claude-sonnet-5-5", max_tokens=200,
    messages=[{"role": "user",
               "content": "Explique ORA-19502 em uma linha"}])
print(r.content[0].text)`,out:`Erro de escrita no arquivo de destino: disco cheio ou falha de I/O.`},
 LangChain:{d:"Monta fluxos e agentes com modelos de linguagem: ferramentas, memória e várias etapas encadeadas.",pip:"langchain-anthropic",code:`from langchain_anthropic import ChatAnthropic

llm = ChatAnthropic(model="claude-sonnet-5-5")
r = llm.invoke("Resuma este log de expdp em uma frase: ...")
print(r.content)`,out:`O export terminou com 1 erro esperado (ORA-39139) e gerou 2 arquivos .dmp.`}
};

/* Camada de profundidade: nível, quando usar/evitar, funções essenciais, armadilhas, relações e documentação */
const DEEP={
 python:{lv:1,tags:"ambiente venv pip instalar requirements começar",doc:"https://docs.python.org/pt-br/3/tutorial/venv.html",rel:["pandas","pathlib","logging"],
  u:"Sempre. Todo projeto começa com um ambiente isolado e uma lista de dependências.",
  e:"Nunca instale tudo no Python global: cedo ou tarde uma biblioteca quebra a outra.",
  fn:[[`python -m venv .venv`,"cria o ambiente isolado na pasta .venv"],[`.venv\\Scripts\\activate`,"ativa no Windows (o prompt ganha (.venv) na frente)"],[`pip install -r requirements.txt`,"instala exatamente as versões do projeto"],[`pip list --outdated`,"mostra o que tem versão nova"],[`py -0`,"lista as versões de Python instaladas no Windows"],[`python -m pip install --upgrade pip`,"atualiza o próprio pip"]],
  tr:[`Na rede da empresa o pip pode precisar de proxy: pip install --proxy http://proxy:porta pacote (ou configure uma vez no pip.ini).`,`No VS Code, escolha o interpretador da .venv (Ctrl+Shift+P → Python: Select Interpreter); senão ele roda com o Python global.`,`Não versione a pasta .venv no git: versione só o requirements.txt.`]},
 pandas:{lv:1,tags:"tabela dataframe excel csv sql groupby join filtro planilha dados limpar cruzar",doc:"https://pandas.pydata.org/docs/user_guide/index.html",rel:["numpy","SQLAlchemy","openpyxl","polars"],
  u:"Dados que cabem na memória (até alguns milhões de linhas): limpar, cruzar, agrupar e exportar.",
  e:"Arquivos de vários GB: prefira polars ou faça o banco agregar antes (GROUP BY no SQL).",
  fn:[[`pd.read_sql(sql, engine, params={"x": 1})`,"roda a consulta e devolve um DataFrame"],[`pd.read_excel("a.xlsx", sheet_name="Aba")`,"lê uma aba do Excel (usa o openpyxl por baixo)"],[`df.loc[df.gb > 1, ["banco", "gb"]]`,"filtra linhas e escolhe colunas (WHERE + SELECT)"],[`df.groupby("servidor").agg(total=("gb", "sum"))`,"GROUP BY dando nome à coluna agregada"],[`a.merge(b, on="banco", how="left")`,"JOIN entre dois DataFrames"],[`df.pivot_table(index="banco", columns="mes", values="gb")`,"tabela dinâmica, como no Excel"],[`pd.to_datetime(df.data, dayfirst=True)`,"converte texto em data no formato brasileiro"],[`df.to_excel("saida.xlsx", index=False)`,"exporta sem a coluna de índice"]],
  tr:[`Alterar um pedaço filtrado gera SettingWithCopyWarning: use df.loc[filtro, "col"] = valor, nunca df[filtro]["col"] = valor.`,`Fuja do laço com iterrows: operar na coluna inteira (df.gb * 1024) é centenas de vezes mais rápido.`,`Datas de CSV chegam como texto: use parse_dates ou pd.to_datetime antes de comparar ou ordenar.`,`NaN não é igual a nada, nem a ele mesmo: use df.col.isna() no lugar de == None.`]},
 numpy:{lv:2,tags:"vetor matriz array conta estatistica percentil media",doc:"https://numpy.org/doc/stable/user/absolute_beginners.html",rel:["pandas","scikit-learn","matplotlib"],
  u:"Contas numéricas em lote, estatística simples e quando outra biblioteca pede um array.",
  e:"Dados com colunas de tipos diferentes e com nome: aí é pandas.",
  fn:[[`np.array([1, 2, 3])`,"cria um vetor"],[`a.mean(), a.std(), a.max()`,"estatísticas básicas"],[`np.where(a > 2, "alto", "ok")`,"um CASE WHEN aplicado no vetor inteiro"],[`np.percentile(a, 95)`,"percentil 95 (ótimo para tempo de resposta)"],[`np.diff(a)`,"diferença entre vizinhos (crescimento)"],[`a.reshape(-1, 1)`,"vira uma coluna (o formato que o scikit-learn pede)"]],
  tr:[`np.nan == np.nan é False: use np.isnan(x).`,`Fatiar um array (a[2:5]) devolve uma visão: alterar a fatia altera o original. Use .copy() quando precisar.`,`Inteiros têm tamanho fixo (int32/int64) e podem estourar sem aviso em contas muito grandes.`]},
 polars:{lv:2,tags:"arquivo grande rapido csv parquet gb memoria lazy",doc:"https://docs.pola.rs/user-guide/",rel:["pandas","pyiceberg","trino"],
  u:"CSV ou Parquet grandes, transformações pesadas, quando o pandas fica lento ou sem memória.",
  e:"Quando a biblioteca seguinte espera pandas (muitas esperam); .to_pandas() converte.",
  fn:[[`pl.scan_csv("grande.csv")`,"leitura preguiçosa: só lê o necessário"],[`.filter(pl.col("gb") > 1)`,"WHERE"],[`.with_columns((pl.col("gb") * 1024).alias("mb"))`,"cria ou altera colunas"],[`.group_by("banco").agg(pl.col("gb").sum())`,"GROUP BY"],[`.collect()`,"executa o plano preguiçoso"],[`df.write_parquet("saida.parquet")`,"salva em Parquet, bem menor que CSV"]],
  tr:[`Não existe índice como no pandas: tudo é por coluna.`,`Os nomes mudam: group_by (não groupby), with_columns (não assign).`,`Com scan_* nada roda até o .collect().`]},
 openpyxl:{lv:1,tags:"excel xlsx planilha relatorio formatacao aba",doc:"https://openpyxl.readthedocs.io/en/stable/tutorial.html",rel:["pandas","Jinja2"],
  u:"Relatório Excel com formatação, várias abas, larguras e cores, ou preencher uma planilha modelo.",
  e:"Só ler ou gravar dados: pd.read_excel e df.to_excel resolvem em uma linha.",
  fn:[[`load_workbook("modelo.xlsx")`,"abre uma planilha existente"],[`ws = wb["Resumo"]`,"pega a aba pelo nome"],[`ws["B2"] = 3.14`,"escreve numa célula"],[`ws.cell(row=2, column=3).value`,"lê por número de linha e coluna"],[`ws["A1"].font = Font(bold=True)`,"negrito (from openpyxl.styles import Font)"],[`ws.column_dimensions["A"].width = 30`,"largura da coluna"]],
  tr:[`Não abre .xls antigo, só .xlsx.`,`Fórmulas voltam como texto ("=SUM(A1:A3)"); com data_only=True vem o último valor calculado, mas só se o arquivo foi salvo pelo Excel.`,`Arquivo aberto no Excel bloqueia o save: PermissionError.`,`Planilhas grandes: read_only=True para ler e write_only=True para escrever.`]},
 matplotlib:{lv:1,tags:"grafico barras linha png imagem plot",doc:"https://matplotlib.org/stable/users/explain/quick_start.html",rel:["pandas","Streamlit","numpy"],
  u:"Gráfico estático em PNG para relatório, e-mail ou apresentação.",
  e:"Gráfico interativo no navegador: plotly ou os gráficos do Streamlit.",
  fn:[[`fig, ax = plt.subplots(figsize=(8, 4))`,"cria a figura (a forma recomendada)"],[`ax.plot(x, y, marker="o")`,"linha"],[`ax.bar(nomes, valores)`,"barras"],[`ax.set_title("Crescimento"); ax.set_ylabel("GB")`,"títulos"],[`fig.savefig("g.png", dpi=150, bbox_inches="tight")`,"salva sem cortar os rótulos"],[`df.plot(x="data", y="gb")`,"atalho do pandas (usa matplotlib por baixo)"]],
  tr:[`Gerando muitos gráficos num laço, chame plt.close(fig) ou a memória só cresce.`,`Em script agendado (sem tela) use savefig, não plt.show().`,`Rótulos longos no eixo X: ax.tick_params(axis="x", rotation=45).`]},
 pyodbc:{lv:1,tags:"sql server conectar consulta odbc msdb ssms",doc:"https://github.com/mkleehammer/pyodbc/wiki",rel:["SQLAlchemy","pandas","oracledb"],
  u:"Falar direto com o SQL Server: consultas, comandos e cargas com fast_executemany.",
  e:"Para usar com pandas (read_sql/to_sql), crie um engine SQLAlchemy, que usa o pyodbc por baixo.",
  fn:[[`cur.execute("SELECT ... WHERE id = ?", 10)`,"parâmetros com ?, nunca f-string"],[`cur.fetchall() / cur.fetchone()`,"busca as linhas"],[`cur.fast_executemany = True`,"acelera muito as cargas"],[`cur.executemany(sql, lista_de_tuplas)`,"insere várias linhas"],[`cn.commit()`,"confirma (o autocommit vem desligado)"],[`pyodbc.drivers()`,"lista os drivers ODBC instalados"]],
  tr:[`O nome do driver tem que bater com o instalado: confira com pyodbc.drivers().`,`O ODBC Driver 18 criptografa por padrão; em servidor com certificado próprio, acrescente TrustServerCertificate=yes.`,`Esqueceu o commit? O INSERT some quando a conexão fecha.`,`SQL montado com f-string abre porta para SQL injection e quebra com aspas no texto.`]},
 oracledb:{lv:1,tags:"oracle conectar consulta plsql dump expdp tablespace",doc:"https://python-oracledb.readthedocs.io/en/latest/user_guide/introduction.html",rel:["SQLAlchemy","pandas","pyodbc"],
  u:"Qualquer acesso a Oracle: consultas, PL/SQL, cargas.",
  e:"Código antigo com cx_Oracle: migre, o oracledb é o sucessor com a mesma interface.",
  fn:[[`oracledb.connect(user=u, password=s, dsn="host:1521/servico")`,"conexão no modo thin (sem Oracle Client)"],[`oracledb.init_oracle_client()`,"liga o modo thick (usa o Instant Client)"],[`cur.execute("... WHERE id = :id", id=10)`,"bind variables com :nome"],[`cur.callproc("pkg.proc", [arg])`,"chama uma procedure"],[`cur.arraysize = 5000`,"traz mais linhas por ida ao banco"],[`oracledb.create_pool(user=u, password=s, dsn=d, min=1, max=4)`,"pool de conexões para APIs"]],
  tr:[`O modo thin só conecta em Oracle 12.1 ou mais novo; em 10g/11g dá DPY-3010. Use o modo thick com um Instant Client compatível com a versão do banco.`,`Use bind variables: além de seguro, o Oracle reaproveita o plano de execução.`,`Não deixe senha no código: use variável de ambiente ou wallet.`]},
 SQLAlchemy:{lv:2,tags:"engine conexao orm pandas read_sql to_sql gravar pool",doc:"https://docs.sqlalchemy.org/en/20/tutorial/",rel:["pyodbc","oracledb","pandas","FastAPI"],
  u:"Usar pandas com banco (read_sql/to_sql), trocar de banco sem reescrever, pool de conexões em APIs.",
  e:"Script curto e pontual: o driver direto (pyodbc/oracledb) é mais simples.",
  fn:[[`create_engine("mssql+pyodbc://SRV/banco?driver=...")`,"cria o engine (uma vez por programa)"],[`create_engine("oracle+oracledb://u:s@host:1521/?service_name=orcl")`,"engine para Oracle"],[`with engine.connect() as cn:`,"abre e fecha a conexão sozinho"],[`cn.execute(text("SELECT ... WHERE id = :id"), {"id": 1})`,"SQL em texto com parâmetro"],[`with engine.begin() as cn:`,"transação: commit no fim, rollback se der erro"],[`df.to_sql("tabela", engine, if_exists="append", index=False)`,"grava um DataFrame"]],
  tr:[`Senha com @ ou # quebra a URL: monte com URL.create(...).`,`if_exists="replace" apaga a tabela e recria sem índices nem chaves.`,`No SQL Server, create_engine(..., fast_executemany=True) deixa o to_sql dezenas de vezes mais rápido.`,`Na versão 2.0, SQL em texto precisa de text("...").`]},
 trino:{lv:2,tags:"datalake lake iceberg sql consulta",doc:"https://github.com/trinodb/trino-python-client",rel:["pyiceberg","pandas","SQLAlchemy"],
  u:"Consultar o datalake (Iceberg) com SQL e trazer o resultado para o Python.",
  e:"Cargas grandes de escrita: pyiceberg, ou o próprio Trino com INSERT ... SELECT.",
  fn:[[`trino.dbapi.connect(host=h, port=8080, user=u, catalog="iceberg", schema="gold")`,"conexão DBAPI"],[`cur.execute(sql); cur.fetchall()`,"consulta"],[`create_engine("trino://user@host:8080/iceberg")`,"dialeto SQLAlchemy (para o pandas)"],[`http_scheme="https", auth=BasicAuthentication(u, s)`,"conexão com senha"],[`[c[0] for c in cur.description]`,"nomes das colunas do resultado"]],
  tr:[`Sem LIMIT, um SELECT * no lake pode trazer milhões de linhas para a memória.`,`Catálogo e schema fazem parte do nome: iceberg.bruto.producao.`,`Autenticação por senha exige HTTPS.`]},
 pyiceberg:{lv:3,tags:"iceberg lake tabela parquet carga",doc:"https://py.iceberg.apache.org/",rel:["trino","polars","pandas"],
  u:"Ler e gravar tabelas Iceberg direto do Python, sem subir um motor SQL.",
  e:"Consultas com JOIN e agregações pesadas: deixe com o Trino.",
  fn:[[`load_catalog("lake")`,"abre o catálogo (configurado no .pyiceberg.yaml)"],[`cat.list_namespaces()`,"lista os schemas"],[`t = cat.load_table("gold.producao")`,"abre a tabela"],[`t.scan(row_filter="linha = 'LF1'", selected_fields=("data", "toneladas"))`,"lê só o que precisa"],[`.to_pandas() / .to_arrow()`,"converte o resultado"],[`t.append(tabela_arrow)`,"grava linhas novas"]],
  tr:[`O append exige um pyarrow.Table com o mesmo schema da tabela (nomes e tipos).`,`Cada append cria um snapshot; muitos appends pequenos geram arquivos pequenos demais. Agrupe as cargas.`,`Um scan sem filtro lê a tabela inteira.`]},
 pathlib:{lv:1,tags:"arquivo pasta caminho log procurar mover copiar",doc:"https://docs.python.org/pt-br/3/library/pathlib.html",rel:["logging","pywin32","Jinja2"],
  u:"Qualquer coisa com arquivos e pastas: achar logs, montar caminhos, criar pastas.",
  e:"Copiar e mover entre discos: use shutil.copy2 e shutil.move.",
  fn:[[`Path("C:/dados") / "logs" / "a.txt"`,"monta caminhos com /"],[`p.glob("*.log") / p.rglob("*.log")`,"procura arquivos (rglob entra nas subpastas)"],[`p.mkdir(parents=True, exist_ok=True)`,"cria a pasta sem erro se já existir"],[`p.read_text(encoding="utf-8")`,"lê o arquivo inteiro"],[`p.stem, p.suffix, p.parent`,"nome sem extensão, extensão, pasta"],[`p.stat().st_mtime`,"data de modificação"]],
  tr:[`No Windows use r"C:\\pasta" ou barras normais: numa string comum, "\\t" vira um TAB.`,`rename falha se o destino estiver em outro disco; use shutil.move.`,`Informe o encoding ao ler texto: arquivos do Windows costumam vir em cp1252, não em utf-8.`]},
 logging:{lv:1,tags:"log registro erro madrugada agendado monitorar",doc:"https://docs.python.org/pt-br/3/howto/logging.html",rel:["pathlib","APScheduler"],
  u:"Todo script que roda sem ninguém olhando.",
  e:"Script de 5 linhas que você roda na mão: print resolve.",
  fn:[[`logging.basicConfig(filename="app.log", level=logging.INFO, encoding="utf-8")`,"configuração rápida"],[`log = logging.getLogger(__name__)`,"um logger por módulo"],[`log.info(...) / log.warning(...) / log.error(...)`,"níveis de gravidade"],[`log.exception("coleta falhou")`,"dentro do except: grava o traceback completo"],[`TimedRotatingFileHandler("app.log", when="midnight", backupCount=30)`,"um arquivo por dia, guarda 30 (logging.handlers)"],[`format="%(asctime)s %(levelname)s %(message)s"`,"formato de cada linha"]],
  tr:[`basicConfig só vale na primeira chamada; se uma biblioteca configurou antes, a sua é ignorada. Use force=True.`,`Prefira log.info("%s bancos", n) a f-string: a formatação só acontece se a linha for gravada.`,`Sem rotação o arquivo de log cresce para sempre.`]},
 requests:{lv:1,tags:"api http web baixar json rest proxy",doc:"https://requests.readthedocs.io/en/latest/user/quickstart/",rel:["FastAPI","anthropic"],
  u:"Chamar APIs REST, baixar arquivos, integrar com sistemas web.",
  e:"Centenas de chamadas em paralelo: httpx com async.",
  fn:[[`requests.get(url, params={"q": "x"}, timeout=10)`,"GET com query string"],[`requests.post(url, json=dados, timeout=10)`,"POST enviando JSON"],[`r.raise_for_status()`,"gera erro se a resposta for 4xx/5xx"],[`r.json()`,"converte a resposta em dict/list"],[`s = requests.Session()`,"reaproveita conexão, cookies e cabeçalhos"],[`proxies={"https": "http://proxy:8080"}`,"proxy da empresa"]],
  tr:[`Sem timeout, uma API que não responde trava o script para sempre.`,`Erro de certificado na rede corporativa: aponte verify= para o certificado da empresa em vez de usar verify=False.`,`Não deixe token no código: leia de variável de ambiente.`]},
 pywin32:{lv:2,tags:"outlook email e-mail anexo excel word windows com",doc:"https://github.com/mhammond/pywin32",rel:["pathlib","Jinja2","logging"],
  u:"Automatizar Outlook, Excel e Word que já estão instalados no Windows.",
  e:"Outlook novo (sem COM) ou servidor sem Office: Microsoft Graph ou exchangelib.",
  fn:[[`ol = win32com.client.Dispatch("Outlook.Application")`,"abre o Outlook (escondido, se estiver fechado)"],[`ol.GetNamespace("MAPI").GetDefaultFolder(6)`,"a Caixa de Entrada (6 = inbox)"],[`itens.Sort("[ReceivedTime]", True)`,"mais recentes primeiro"],[`m.Attachments.Item(1).SaveAsFile(caminho)`,"salva o anexo (índices começam em 1)"],[`mail = ol.CreateItem(0)`,"novo e-mail: .To, .Subject, .HTMLBody, .Send()"],[`Dispatch("Excel.Application")`,"controla o Excel (macro, atualizar dados)"]],
  tr:[`Só funciona com o Outlook clássico: o Outlook novo não tem automação COM.`,`Coleções do Office começam no índice 1, não 0.`,`Percorrer milhares de itens é lento: ordene e pare cedo, ou filtre com Restrict.`,`Feche o Excel aberto por COM (wb.Close(); xl.Quit()) ou ele fica preso no Gerenciador de Tarefas.`]},
 APScheduler:{lv:2,tags:"agendar cron horario todo dia tarefa",doc:"https://apscheduler.readthedocs.io/en/3.x/",rel:["logging","FastAPI"],
  u:"Agendar tarefas dentro de um programa que já fica rodando (uma API, um serviço).",
  e:"Script diário simples: o Agendador de Tarefas do Windows é mais robusto e não depende de um processo aberto.",
  fn:[[`BlockingScheduler()`,"o script só fica agendando"],[`BackgroundScheduler()`,"agenda em paralelo ao seu programa"],[`s.add_job(f, "interval", minutes=15)`,"a cada 15 minutos"],[`s.add_job(f, "cron", day_of_week="mon-fri", hour=7)`,"dias úteis às 7h"],[`max_instances=1, coalesce=True`,"não empilha execuções atrasadas"],[`misfire_grace_time=300`,"tolera até 5 min de atraso"]],
  tr:[`Se o processo fechar, o agendamento morre junto.`,`Os exemplos são da versão 3.x; a 4.x mudou a API.`,`Erro dentro do job não derruba o agendador, mas some se você não registrar com logging.`]},
 Streamlit:{lv:1,tags:"painel dashboard tela gestor grafico filtro web",doc:"https://docs.streamlit.io/get-started",rel:["pandas","matplotlib","SQLAlchemy"],
  u:"Painel interno rápido para mostrar dados e filtros a outras pessoas.",
  e:"Sistema com muitas telas, login e regras: FastAPI com um front, ou Django.",
  fn:[[`st.dataframe(df)`,"tabela com ordenação e busca"],[`st.metric("Bancos", 42, delta=3)`,"número em destaque"],[`st.selectbox / st.date_input / st.slider`,"filtros"],[`c1, c2 = st.columns(2)`,"elementos lado a lado"],[`@st.cache_data(ttl=600)`,"guarda o resultado da consulta por 10 min"],[`@st.cache_resource`,"guarda a conexão/engine"]],
  tr:[`A cada clique o script roda de novo do início: sem cache, a consulta ao banco roda a cada interação.`,`Para outras pessoas acessarem: streamlit run painel.py --server.address 0.0.0.0 e libere a porta.`,`Não foi feito para muitos usuários simultâneos.`]},
 FastAPI:{lv:2,tags:"api rest json endpoint sistema integrar",doc:"https://fastapi.tiangolo.com/pt/tutorial/",rel:["SQLAlchemy","requests","Streamlit"],
  u:"Expor dados ou ações como API para outros sistemas consumirem.",
  e:"Tela para pessoas: Streamlit ou um front.",
  fn:[[`@app.get("/bancos/{nome}")`,"rota com parâmetro no caminho"],[`def listar(limite: int = 10):`,"parâmetro de query com tipo validado"],[`class Banco(BaseModel): nome: str; gb: float`,"modelo pydantic do corpo ou da resposta"],[`raise HTTPException(404, "banco não encontrado")`,"erro HTTP"],[`cn = Depends(get_conexao)`,"injeta dependências (conexão, usuário)"],[`uvicorn api:app --reload`,"roda e reinicia ao salvar"]],
  tr:[`Driver síncrono (pyodbc, oracledb padrão) dentro de async def trava o servidor: use def normal.`,`A documentação em /docs é gerada sozinha; teste as rotas por lá.`,`Front em outra porta precisa do CORSMiddleware.`]},
 Flask:{lv:1,tags:"site web pagina webhook simples",doc:"https://flask.palletsprojects.com/en/stable/quickstart/",rel:["Jinja2","FastAPI","Django"],
  u:"Site interno pequeno ou webhook simples.",
  e:"API com validação e documentação: o FastAPI faz mais com menos código.",
  fn:[[`@app.route("/", methods=["GET", "POST"])`,"rota"],[`request.args.get("q")`,"parâmetro da URL"],[`jsonify(dados)`,"responde JSON"],[`render_template("pagina.html", x=1)`,"HTML com Jinja2"],[`flask --app app run --debug`,"servidor de desenvolvimento"]],
  tr:[`app.run() é servidor de desenvolvimento; em produção no Windows use o waitress.`,`Nunca deixe o debug ligado em produção: ele permite executar código pelo navegador.`]},
 Django:{lv:3,tags:"sistema completo login admin cadastro orm",doc:"https://docs.djangoproject.com/pt-br/stable/intro/tutorial01/",rel:["Flask","Jinja2","SQLAlchemy"],
  u:"Sistema completo com login, permissões, cadastros e tela de administração.",
  e:"Painel ou API pequenos: é peso demais.",
  fn:[[`python manage.py inspectdb > models.py`,"gera os models a partir de tabelas que já existem"],[`python manage.py makemigrations; python manage.py migrate`,"versiona as mudanças de tabela"],[`Banco.objects.filter(gb__gt=1)`,"consulta pelo ORM"],[`admin.site.register(Banco)`,"tela de cadastro pronta"],[`python manage.py createsuperuser`,"usuário do admin"]],
  tr:[`Em banco legado, deixe managed = False nos models do inspectdb para o Django não alterar as tabelas.`,`A curva de aprendizado é maior: comece pelo tutorial oficial.`]},
 Jinja2:{lv:1,tags:"modelo template email html relatorio texto",doc:"https://jinja.palletsprojects.com/en/stable/templates/",rel:["pywin32","Flask","pandas"],
  u:"Gerar e-mails HTML, relatórios, scripts ou arquivos de configuração a partir de dados.",
  e:"Uma frase simples: f-string basta.",
  fn:[[`Template("Olá {{ nome }}").render(nome="Ana")`,"modelo direto no código"],[`Environment(loader=FileSystemLoader("modelos"))`,"modelos em arquivos"],[`{% for r in linhas %} ... {% endfor %}`,"laço"],[`{% if r.ok %} ... {% else %} ... {% endif %}`,"condição"],[`{{ gb|round(2) }}`,"filtro"],[`autoescape=select_autoescape()`,"escapa o HTML dos valores"]],
  tr:[`O Environment não escapa HTML por padrão: ligue o autoescape ao gerar HTML.`,`Gerar SQL com Jinja não substitui parâmetros: valores de usuário continuam indo como bind.`]},
 "scikit-learn":{lv:3,tags:"machine learning previsao prever classificar modelo",doc:"https://scikit-learn.org/stable/getting_started.html",rel:["numpy","pandas","statsmodels"],
  u:"Previsão (regressão), classificação e agrupamento com dados de tabela.",
  e:"Só uma tendência linear simples: numpy.polyfit ou statsmodels já resolvem.",
  fn:[[`train_test_split(X, y, test_size=0.2)`,"separa treino e teste"],[`LinearRegression().fit(X, y)`,"treina"],[`modelo.predict(X_novo)`,"prevê"],[`RandomForestRegressor()`,"modelo mais robusto para relações não lineares"],[`mean_absolute_error(y, y_prev)`,"erro médio"],[`KMeans(n_clusters=3)`,"agrupa itens parecidos"]],
  tr:[`X tem que ser 2D (tabela), mesmo com uma coluna: use reshape(-1, 1) ou df[["col"]].`,`Avalie sempre em dados que o modelo não viu no treino.`,`Extrapolar muito além dos dados (prever 5 anos com 8 semanas) é chute.`]},
 statsmodels:{lv:3,tags:"estatistica serie temporal previsao tendencia sazonal",doc:"https://www.statsmodels.org/stable/user-guide.html",rel:["scikit-learn","pandas","matplotlib"],
  u:"Entender relações com estatística (p-valor, intervalo de confiança) e séries temporais.",
  e:"Só quer prever, sem interpretar: scikit-learn.",
  fn:[[`sm.OLS(y, sm.add_constant(X)).fit()`,"regressão linear"],[`modelo.summary()`,"tabela completa de resultados"],[`seasonal_decompose(serie, period=7)`,"tendência + sazonalidade semanal"],[`ExponentialSmoothing(serie, trend="add").fit()`,"previsão de série temporal"],[`modelo.forecast(30)`,"os próximos 30 períodos"]],
  tr:[`Sem add_constant a regressão é forçada a passar pela origem.`,`Séries temporais precisam de índice de datas com frequência definida.`]},
 PyTorch:{lv:3,tags:"deep learning rede neural gpu ia",doc:"https://pytorch.org/tutorials/beginner/basics/intro.html",rel:["numpy","scikit-learn"],
  u:"Deep learning: imagens, texto, modelos próprios.",
  e:"Dados de tabela comuns: o scikit-learn resolve melhor e mais rápido.",
  fn:[[`torch.tensor(dados)`,"cria um tensor"],[`x.to("cuda")`,"manda para a GPU"],[`class Rede(nn.Module): ...`,"define a rede"],[`loss.backward(); opt.step()`,"um passo de treino"],[`torch.save(modelo.state_dict(), "m.pt")`,"salva os pesos"]],
  tr:[`A instalação com GPU depende da versão do CUDA: use o comando gerado em pytorch.org.`,`É pesado (vários GB): instale só quando for usar.`]},
 anthropic:{lv:2,tags:"ia claude llm resumir classificar texto log",doc:"https://github.com/anthropics/anthropic-sdk-python",rel:["requests","LangChain","pathlib"],
  u:"Usar o Claude dentro de scripts: resumir, classificar, extrair dados de texto.",
  e:"Regra exata e simples (regex, if): não precisa de IA.",
  fn:[[`client = anthropic.Anthropic()`,"lê a chave de ANTHROPIC_API_KEY"],[`client.messages.create(model=m, max_tokens=500, messages=[...])`,"uma chamada"],[`system="Você é um DBA experiente."`,"instrução de comportamento"],[`with client.messages.stream(...) as s:`,"resposta chegando em tempo real"],[`r.usage.input_tokens`,"quanto foi consumido"]],
  tr:[`Não envie dados sensíveis sem aprovação da empresa.`,`Na rede corporativa o SDK respeita a variável HTTPS_PROXY.`,`Peça a saída em JSON e valide: o modelo pode errar.`]},
 LangChain:{lv:3,tags:"agente ia llm rag fluxo ferramentas",doc:"https://python.langchain.com/docs/introduction/",rel:["anthropic"],
  u:"Fluxos com várias etapas, ferramentas e busca em documentos (RAG).",
  e:"Uma chamada só: use o SDK direto, é mais simples de entender e depurar.",
  fn:[[`ChatAnthropic(model=m)`,"o modelo"],[`ChatPromptTemplate.from_messages([...])`,"modelo de prompt"],[`chain = prompt | llm`,"encadeia etapas"],[`llm.bind_tools([...])`,"dá ferramentas ao modelo"],[`chain.invoke({...}) / chain.stream({...})`,"executa"]],
  tr:[`A API muda rápido entre versões: fixe a versão no requirements.`,`Abstração demais esconde o que foi enviado ao modelo; ligue o modo debug ao depurar.`]}
};
for(const k in DEEP)Object.assign(INFO[k],DEEP[k]);
