{
const R=String.raw;
const DB=R`import sqlite3 as _sq
_c = _sq.connect("monitor.db")
_c.executescript("""
CREATE TABLE bancos(banco TEXT PRIMARY KEY, servidor TEXT, sgbd TEXT, gb REAL);
INSERT INTO bancos VALUES
 ('ERP_PROD','SRVSQL01','SQL Server',412.7), ('DW','SRVSQL02','SQL Server',198.3),
 ('RH','SRVSQL01','SQL Server',45.0), ('FIN','SRVORA01','Oracle',91.5),
 ('MES','SRVORA01','Oracle',250.0), ('LAB','SRVORA02','Oracle',0.5),
 ('msdb','SRVSQL01','SQL Server',1.2);
CREATE TABLE backups(id INTEGER PRIMARY KEY AUTOINCREMENT, banco TEXT, data TEXT, tipo TEXT, gb REAL, ok INTEGER);
INSERT INTO backups(banco, data, tipo, gb, ok) VALUES
 ('ERP_PROD','2026-12-01','FULL',410.2,1), ('ERP_PROD','2026-12-02','FULL',412.0,1),
 ('DW','2026-12-01','FULL',197.9,1), ('DW','2026-12-02','FULL',NULL,0),
 ('FIN','2026-12-02','FULL',91.0,1), ('MES','2026-12-01','FULL',248.7,1),
 ('MES','2026-12-02','DIFF',12.4,1), ('RH','2026-11-28','FULL',44.8,1);
""")
_c.commit()
_c.close()
`;
const A=window.AULAS=window.AULAS||[];
A.push({
id:"bd",t:"Python conversando com o banco",c:"var(--blue)",fase:"Roteiro · semana 2",prep:DB,
aulas:[

{id:"bd-1",t:"Conectar e consultar: o padrão DBAPI",min:25,st:["pyodbc","oracledb"],
body:R`
Todo driver de banco em Python segue o mesmo contrato, a **DBAPI (PEP 249)**. Aprendeu um, aprendeu todos:

- ‹connect(...)› abre a conexão;
- ‹cn.cursor()› cria o cursor, quem executa e traz as linhas;
- ‹cur.execute(sql)› roda o comando;
- ‹fetchone()›, ‹fetchmany(n)›, ‹fetchall()› buscam as linhas (cada linha é uma tupla);
- ‹cn.commit()› / ‹cn.rollback()› fecham a transação;
- ‹cn.close()› encerra.

Na sua máquina, só muda a linha do ‹connect›:

~~~pyx
import pyodbc        # SQL Server, com o login do Windows (igual ao SSMS)
cn = pyodbc.connect("DRIVER={ODBC Driver 18 for SQL Server};"
                    "SERVER=SRVSQL01;DATABASE=master;Trusted_Connection=yes;"
                    "TrustServerCertificate=yes")   # o Driver 18 exige criptografia; sem certificado válido no servidor, use isto

import oracledb      # Oracle, modo thin: não precisa do Oracle Client
cn = oracledb.connect(user="leitura", password=senha, dsn="srvora01:1521/orcl")
~~~

Esses drivers precisam de rede até o servidor, então não rodam no navegador. Nas aulas usamos o ‹sqlite3›, que já vem com o Python e guarda o banco num arquivo. **A API é a mesma**: o código abaixo funciona igual com pyodbc ou oracledb trocando só o connect. O arquivo ‹monitor.db› já tem as tabelas ‹bancos› e ‹backups›.

~~~py
import sqlite3

cn = sqlite3.connect("monitor.db")
cur = cn.cursor()
cur.execute("SELECT banco, servidor, gb FROM bancos ORDER BY gb DESC")

print(cur.fetchone())                          # uma linha (tupla)
print(cur.fetchmany(2))                        # as próximas duas
print([c[0] for c in cur.description])         # nome das colunas
cn.close()
~~~

## Percorrer o resultado

O cursor é iterável: dá para usar direto no for, sem carregar tudo na memória.

~~~py
import sqlite3

cn = sqlite3.connect("monitor.db")
for banco, servidor, gb in cn.execute("SELECT banco, servidor, gb FROM bancos WHERE gb > 100"):
    print(f"{servidor:<10} {banco:<10} {gb:>8.1f} GB")
cn.close()
~~~

‹cn.execute(...)› é um atalho do sqlite3 e do pyodbc que cria o cursor por você. No oracledb, use sempre ‹cn.cursor()›.

## Fechar sempre: with

~~~py
import sqlite3
from contextlib import closing

with closing(sqlite3.connect("monitor.db")) as cn:
    total = cn.execute("SELECT COUNT(*), SUM(gb) FROM bancos").fetchone()
    print(total)
# aqui a conexão já está fechada, mesmo se tivesse dado erro
~~~

> Senha não vai no código. Leia de variável de ambiente (‹os.environ["ORA_SENHA"]›) ou de um arquivo ‹.env› fora do Git (biblioteca ‹python-dotenv›). Com SQL Server, prefira o ‹Trusted_Connection=yes›.
`,
ex:{mode:"py",
enun:R`
Escreva a função ‹tamanho_por_servidor(cn)›: recebe uma conexão aberta e devolve uma **lista de tuplas** ‹(servidor, total_gb)›, do maior total para o menor. Faça a soma e a ordenação **no SQL**, com GROUP BY e ORDER BY.
`,
start:R`import sqlite3

def tamanho_por_servidor(cn):
    pass

cn = sqlite3.connect("monitor.db")
print(tamanho_por_servidor(cn))
cn.close()
`,
check:R`import sqlite3
cn2 = sqlite3.connect("monitor.db")
r = tamanho_por_servidor(cn2)
assert r is not None, "A função precisa devolver o resultado (return ...fetchall())."
r = [tuple(x) for x in r]
esp = [("SRVSQL01", 458.9), ("SRVORA01", 341.5), ("SRVSQL02", 198.3), ("SRVORA02", 0.5)]
assert len(r) == 4, f"Deveriam vir 4 servidores, vieram {len(r)}."
assert [x[0] for x in r] == [e[0] for e in esp], f"Ordem esperada: {[e[0] for e in esp]} (veio {[x[0] for x in r]})."
assert all(abs(a[1] - b[1]) < 0.01 for a, b in zip(r, esp)), f"Os totais não batem: {r}"
`,
sol:R`import sqlite3

def tamanho_por_servidor(cn):
    cur = cn.cursor()
    cur.execute("""
        SELECT servidor, SUM(gb) AS total_gb
        FROM bancos
        GROUP BY servidor
        ORDER BY total_gb DESC
    """)
    return cur.fetchall()

cn = sqlite3.connect("monitor.db")
print(tamanho_por_servidor(cn))
cn.close()
`,
dica:R`Dentro da função: ‹cur = cn.cursor()›, ‹cur.execute("SELECT servidor, SUM(gb) ... GROUP BY servidor ORDER BY 2 DESC")› e ‹return cur.fetchall()›. Use aspas triplas para SQL de várias linhas.`},
q:[
["O que é a DBAPI (PEP 249)?",["Um driver único que conecta em qualquer banco","Uma camada do SQLAlchemy que traduz o SQL","Um padrão SQL que todo banco precisa aceitar","O contrato de métodos que cada driver segue"],3,"Não é driver nem tradutor de SQL: cada banco tem o seu driver, mas todos seguem o mesmo contrato (connect, cursor, execute, fetch). O SQL continua sendo o dialeto de cada banco."],
["Cada linha devolvida pelo ‹fetchall()› é:",["Uma tupla, na ordem do SELECT","Um dicionário com o nome das colunas","Uma lista com os valores já em texto","Um objeto Row do pandas"],0,"Por padrão vem tupla; nome de coluna só com ‹cursor.description› ou configurando row factory. E os tipos vêm convertidos (número, data), não texto."],
["Onde guardar a senha do banco?",["Em variável de ambiente ou .env fora do Git","Num arquivo config.py versionado no Git","No código, mas num repositório privado","Codificada em base64 dentro do script"],0,"Repositório privado também vaza (clone, fork, histórico) e base64 não é criptografia, qualquer um decodifica. A senha fica fora do que vai para o Git."]
]},

{id:"bd-2",t:"Parâmetros (bind) e transações",min:25,st:["pyodbc","oracledb"],
body:R`
## Nunca monte SQL com f-string

Veja o que acontece quando o valor vem de fora (um arquivo, uma tela, um e-mail):

~~~py
import sqlite3
cn = sqlite3.connect("monitor.db")

banco = "x' OR '1'='1"                     # alguém digitou isso
sql = f"SELECT banco, gb FROM bancos WHERE banco = '{banco}'"
print(sql)
print(cn.execute(sql).fetchall())          # trouxe TUDO: SQL injection
~~~

Com **parâmetros**, o valor viaja separado do comando. Ele nunca vira código, aspas não quebram nada e o banco reaproveita o plano de execução:

~~~py
import sqlite3
cn = sqlite3.connect("monitor.db")

banco = "x' OR '1'='1"
print(cn.execute("SELECT banco, gb FROM bancos WHERE banco = ?", (banco,)).fetchall())

print(cn.execute("SELECT banco, gb FROM bancos WHERE sgbd = ? AND gb > ?", ("Oracle", 50)).fetchall())
print(cn.execute("SELECT banco FROM bancos WHERE servidor = :srv", {"srv": "SRVSQL01"}).fetchall())
~~~

Repare na vírgula em ‹(banco,)›: é uma tupla de um item só. Sem a vírgula, são só parênteses.

| Driver | Marcador |
| pyodbc (SQL Server) | ‹?› |
| oracledb | ‹:nome› ou ‹:1› |
| sqlite3 | ‹?› ou ‹:nome› |
| psycopg (PostgreSQL) | ‹%s› ou ‹%(nome)s› |

## Inserir muitas linhas: executemany

~~~py
import sqlite3
cn = sqlite3.connect("monitor.db")

novos = [("LAB", "2026-12-03", "FULL", 0.5, 1), ("RH", "2026-12-03", "FULL", 45.1, 1)]
cn.executemany("INSERT INTO backups(banco, data, tipo, gb, ok) VALUES (?, ?, ?, ?, ?)", novos)
cn.commit()
print(cn.execute("SELECT COUNT(*) FROM backups").fetchone())
~~~

No pyodbc, ligue ‹cur.fast_executemany = True› antes: insere milhares de linhas muito mais rápido.

## Transação: commit e rollback

Os drivers abrem a transação sozinhos no primeiro comando que altera dados. Nada fica gravado até o ‹commit()›. Se der erro no meio, ‹rollback()› desfaz tudo:

~~~py
import sqlite3
cn = sqlite3.connect("monitor.db")

try:
    cn.execute("UPDATE bancos SET gb = gb + 1 WHERE banco = 'DW'")
    cn.execute("UPDATE bancos SET coluna_que_nao_existe = 1")
    cn.commit()
except sqlite3.Error as e:
    cn.rollback()
    print("desfeito:", e)

print(cn.execute("SELECT gb FROM bancos WHERE banco = 'DW'").fetchone())   # continua 198.3
~~~

> Com ‹with cn:› o sqlite3 faz commit no fim do bloco ou rollback se houver erro (e não fecha a conexão). O pyodbc faz o mesmo. **O oracledb é diferente**: o ‹with› fecha a conexão, e o que não teve ‹cn.commit()› é desfeito. No Oracle, chame ‹cn.commit()› explicitamente.
`,
ex:{mode:"py",
enun:R`
Escreva duas funções, **sempre com parâmetros** (nada de f-string no SQL):

- ‹registrar_backups(cn, linhas)›: recebe uma lista de tuplas ‹(banco, data, tipo, gb, ok)›, insere tudo na tabela ‹backups› com ‹executemany›, faz o commit e devolve **quantas linhas** foram inseridas;
- ‹backups_do_banco(cn, banco)›: devolve uma lista de tuplas ‹(data, tipo, ok)› do banco informado, em ordem de data.
`,
start:R`import sqlite3

def registrar_backups(cn, linhas):
    pass

def backups_do_banco(cn, banco):
    pass

cn = sqlite3.connect("monitor.db")
print(registrar_backups(cn, [("FIN", "2026-12-03", "FULL", 91.2, 1)]))
print(backups_do_banco(cn, "FIN"))
`,
check:R`import sqlite3
c = sqlite3.connect("monitor.db")
antes = c.execute("SELECT COUNT(*) FROM backups").fetchone()[0]
n = registrar_backups(c, [("LAB", "2026-12-04", "FULL", 0.6, 1), ("LAB", "2026-12-05", "FULL", 0.6, 0)])
assert n == 2, f"registrar_backups deveria devolver 2 (linhas inseridas), devolveu {n}."
c2 = sqlite3.connect("monitor.db")
depois = c2.execute("SELECT COUNT(*) FROM backups").fetchone()[0]
assert depois == antes + 2, "As linhas não ficaram gravadas para outra conexão: faltou o commit()?"
r = [tuple(x) for x in backups_do_banco(c2, "LAB")]
assert r[-2:] == [("2026-12-04", "FULL", 1), ("2026-12-05", "FULL", 0)], f"backups_do_banco('LAB') deveria terminar com os dois backups novos, em ordem de data. Veio {r}."
assert backups_do_banco(c2, "x' OR '1'='1") == [], "Com o texto malicioso a função trouxe linhas: use parâmetro (?) em vez de montar o SQL."
r = [tuple(x) for x in backups_do_banco(c2, "MES")]
assert r == [("2026-12-01", "FULL", 1), ("2026-12-02", "DIFF", 1)], f"backups_do_banco('MES') deveria trazer 2 linhas (data, tipo, ok). Veio {r}."
`,
sol:R`import sqlite3

def registrar_backups(cn, linhas):
    cur = cn.cursor()
    cur.executemany(
        "INSERT INTO backups(banco, data, tipo, gb, ok) VALUES (?, ?, ?, ?, ?)", linhas)
    cn.commit()
    return len(linhas)

def backups_do_banco(cn, banco):
    cur = cn.execute(
        "SELECT data, tipo, ok FROM backups WHERE banco = ? ORDER BY data", (banco,))
    return cur.fetchall()

cn = sqlite3.connect("monitor.db")
print(registrar_backups(cn, [("FIN", "2026-12-03", "FULL", 91.2, 1)]))
print(backups_do_banco(cn, "FIN"))
`,
dica:R`‹cn.executemany("INSERT INTO backups(banco, data, tipo, gb, ok) VALUES (?, ?, ?, ?, ?)", linhas)›, depois ‹cn.commit()› e ‹return len(linhas)›. Na consulta, ‹WHERE banco = ?› com ‹(banco,)›.`},
q:[
["Por que usar ‹?› em vez de f-string no SQL?",["A f-string não aceita aspas dentro do SQL","Com ‹?› o Python valida o tipo antes de enviar","Evita SQL injection e reaproveita o plano","Basta tratar as aspas com ‹replace› que dá no mesmo"],2,"Escapar aspas na mão sempre deixa brecha; com parâmetro o valor viaja separado do comando, nunca vira código, e o banco reaproveita o plano."],
["Qual o marcador de parâmetro do oracledb?",["‹?›","‹:nome›","‹%s›","‹@nome›"],1,"O Oracle usa bind com dois-pontos: ‹:nome› ou ‹:1›."],
["Sem ‹commit()›, o que acontece com um INSERT?",["Grava, porque o driver faz autocommit","Grava quando o ‹cursor.close()› é chamado","Fica só na transação e é desfeito ao fechar","Grava, mas só a sua sessão enxerga para sempre"],2,"Os drivers DBAPI abrem transação e não fazem autocommit por padrão; fechar o cursor não confirma nada. Sem commit, tudo é desfeito quando a conexão fecha."]
]},

{id:"bd-3",t:"pandas + banco: read_sql e to_sql",min:25,st:["SQLAlchemy","pandas"],
body:R`
O caminho mais curto entre o banco e a análise: uma consulta vira um DataFrame numa linha.

~~~py
import sqlite3
import pandas as pd

cn = sqlite3.connect("monitor.db")
df = pd.read_sql("SELECT * FROM backups WHERE data >= ?", cn, params=("2026-12-01",))
print(df)
print(df.dtypes)
~~~

## Na sua máquina: engine do SQLAlchemy

O pandas aceita conexão do sqlite3 direto. Para os outros bancos, ele espera um **engine** do SQLAlchemy, que também cuida do pool de conexões:

~~~pyx
from sqlalchemy import create_engine, text
import pandas as pd

sqlserver = create_engine("mssql+pyodbc://SRVSQL01/master"
                          "?driver=ODBC+Driver+17+for+SQL+Server&trusted_connection=yes")
oracle = create_engine("oracle+oracledb://leitura:senha@srvora01:1521/?service_name=orcl")

df = pd.read_sql(text("SELECT name FROM sys.databases WHERE state_desc = :st"),
                 sqlserver, params={"st": "ONLINE"})
~~~

## Gravar: to_sql

‹to_sql› cria a tabela (se não existir) e insere as linhas do DataFrame:

~~~py
import sqlite3
import pandas as pd

cn = sqlite3.connect("monitor.db")
df = pd.read_sql("SELECT banco, gb FROM bancos", cn)
df["tb"] = df["gb"] / 1024

df.to_sql("bancos_tb", cn, if_exists="replace", index=False)
print(pd.read_sql("SELECT * FROM bancos_tb ORDER BY tb DESC LIMIT 3", cn))
~~~

| ‹if_exists=› | O que faz |
| ‹"fail"› (padrão) | dá erro se a tabela existe |
| ‹"replace"› | apaga e recria a tabela |
| ‹"append"› | insere no fim da tabela existente |

> Para tabelas grandes: ‹pd.read_sql(sql, eng, chunksize=50_000)› devolve pedaços em vez de tudo de uma vez, e ‹to_sql(..., chunksize=10_000, method="multi")› grava em lotes. O ‹replace› recria a tabela com os tipos que o pandas escolher, sem índices nem chaves: em produção, crie a tabela no banco e use ‹append›.
`,
ex:{mode:"py",
enun:R`
Monte um resumo de backups e grave no banco:

- leia com ‹pd.read_sql› os backups com ‹data >= '2026-12-01'›, **passando a data como parâmetro**;
- crie ‹resumo›: um DataFrame com as colunas ‹banco›, ‹qtd› (quantos backups) e ‹falhas› (quantos com ‹ok == 0›), uma linha por banco;
- grave ‹resumo› na tabela ‹resumo_backups› (substituindo se já existir, sem a coluna de índice).
`,
start:R`import sqlite3
import pandas as pd

cn = sqlite3.connect("monitor.db")

df = None
resumo = None

print(resumo)
`,
check:R`import sqlite3
import pandas as pd
assert isinstance(resumo, pd.DataFrame), "resumo deve ser um DataFrame."
assert list(resumo.columns) == ["banco", "qtd", "falhas"], f"As colunas devem ser banco, qtd, falhas (vieram {list(resumo.columns)})."
c = sqlite3.connect("monitor.db")
t = c.execute("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'resumo_backups'").fetchone()
assert t, "A tabela resumo_backups não foi criada: use resumo.to_sql(...)."
cols = [r[1] for r in c.execute("PRAGMA table_info(resumo_backups)")]
assert "index" not in cols, "A tabela ficou com a coluna index: passe index=False no to_sql."
g = {r[0]: (r[1], r[2]) for r in c.execute("SELECT banco, qtd, falhas FROM resumo_backups")}
esp = {"ERP_PROD": (2, 0), "DW": (2, 1), "FIN": (1, 0), "MES": (2, 0)}
assert g == esp, f"O conteúdo de resumo_backups deveria ser {esp}, mas é {g}. Filtrou data >= 2026-12-01?"
`,
sol:R`import sqlite3
import pandas as pd

cn = sqlite3.connect("monitor.db")

df = pd.read_sql("SELECT * FROM backups WHERE data >= ?", cn, params=("2026-12-01",))
df["falha"] = (df["ok"] == 0).astype(int)
resumo = (df.groupby("banco")
            .agg(qtd=("id", "count"), falhas=("falha", "sum"))
            .reset_index())
resumo.to_sql("resumo_backups", cn, if_exists="replace", index=False)

print(resumo)
`,
dica:R`‹pd.read_sql("SELECT * FROM backups WHERE data >= ?", cn, params=("2026-12-01",))›. Para contar falhas, crie antes uma coluna ‹df["falha"] = (df["ok"] == 0).astype(int)› e some no agg. No fim, ‹resumo.to_sql("resumo_backups", cn, if_exists="replace", index=False)›.`,
porque:R`Também daria para fazer o resumo inteiro em SQL (COUNT e SUM(CASE WHEN ok = 0 THEN 1 ELSE 0 END)). Regra prática: o que o banco faz bem (filtrar, agrupar volumes grandes) fica no SQL; o pandas entra para o que é chato em SQL.`},
q:[
["O que ‹pd.read_sql› devolve?",["Uma lista de tuplas","Um DataFrame","Um cursor","Um arquivo CSV"],1,"A consulta já vira DataFrame, com nome das colunas."],
["Qual ‹if_exists› acrescenta linhas sem apagar a tabela?",["fail","replace","insert","append"],3,"‹append› insere no fim; ‹replace› apaga e recria."],
["Para SQL Server e Oracle, o pandas espera receber:",["Um cursor já aberto do driver","Um engine do SQLAlchemy","A string ODBC direto no ‹read_sql›","Uma conexão pyodbc, sem aviso nenhum"],1,"O pandas só suporta oficialmente engine SQLAlchemy (ou conexão sqlite3); cursor não serve, e conexão pyodbc crua funciona com UserWarning. O engine fala o dialeto e mantém o pool."]
]},

{id:"bd-4",t:"Volumes grandes: lotes com fetchmany e chunksize",min:25,st:["oracledb","pandas"],
prep:R`import sqlite3 as _sq
_c = _sq.connect("sensores.db")
_c.execute("CREATE TABLE medicoes(id INTEGER PRIMARY KEY, sensor TEXT, valor REAL)")
_c.executemany("INSERT INTO medicoes(sensor, valor) VALUES (?, ?)",
               [(f"S{i % 7}", (i % 97) * 0.5) for i in range(10_000)])
_c.commit()
_c.close()
`,
body:R`
‹fetchall()› numa tabela de 80 milhões de linhas tenta colocar tudo na memória ao mesmo tempo, e o script morre (ou o servidor sofre). A saída é processar em **lotes**: buscar um pedaço, tratar, gravar, buscar o próximo. A memória usada fica do tamanho do lote, não da tabela.

Nesta aula, o arquivo ‹sensores.db› tem a tabela ‹medicoes› com 10 mil linhas.

## fetchmany em laço

~~~py
import sqlite3
cn = sqlite3.connect("sensores.db")
cur = cn.cursor()
cur.execute("SELECT id, sensor, valor FROM medicoes")

lote_n = 0
while True:
    lote = cur.fetchmany(3000)
    if not lote:              # lista vazia: acabou
        break
    lote_n += 1
    print(f"lote {lote_n}: {len(lote)} linhas, de id {lote[0][0]} a {lote[-1][0]}")
~~~

No **oracledb**, o tamanho da viagem até o banco é o ‹cur.arraysize› (padrão 100). Para extrações grandes, aumentar para 5 000 ou 10 000 reduz muito as idas e voltas pela rede, e muitas vezes é a diferença entre 40 minutos e 4:

~~~pyx
cur = cn.cursor()
cur.arraysize = 10_000
cur.prefetchrows = 10_001
cur.execute("SELECT * FROM producao WHERE data >= :d", d=inicio)
while (lote := cur.fetchmany()):
    grava_parquet(lote)
~~~

## pandas: chunksize

Com ‹chunksize›, o ‹read_sql› devolve um **iterador** de DataFrames em vez de um só:

~~~py
import sqlite3
import pandas as pd
cn = sqlite3.connect("sensores.db")

parciais = []
for pedaco in pd.read_sql("SELECT sensor, valor FROM medicoes", cn, chunksize=4000):
    parciais.append(pedaco.groupby("sensor")["valor"].agg(["sum", "count"]))

total = pd.concat(parciais).groupby(level=0).sum()     # junta os parciais
total["media"] = (total["sum"] / total["count"]).round(2)
print(total)
~~~

Repare no detalhe: a **média** não pode ser a média das médias dos pedaços (os pedaços têm tamanhos diferentes). Guarde soma e contagem, e divida no fim. É a mesma lógica das medidas não aditivas da modelagem.

## Paginar por chave, não por OFFSET

Quando precisar dividir a extração em várias consultas (para retomar de onde parou, por exemplo), use a chave: ‹WHERE id > :ultimo ORDER BY id FETCH FIRST 50000 ROWS ONLY›. O ‹OFFSET 4000000› obriga o banco a ler e descartar 4 milhões de linhas a cada página.

> Antes de trazer para o Python, pergunte se o banco não faz o trabalho: um ‹GROUP BY› no servidor devolve 7 linhas em vez de 10 milhões.
`,
ex:{mode:"py",
enun:R`
Escreva ‹somar_em_lotes(cn, tamanho)›: execute ‹SELECT valor FROM medicoes›, percorra o resultado com ‹fetchmany(tamanho)› e devolva uma tupla ‹(linhas, soma, lotes)›:

- ‹linhas›: quantas linhas foram lidas;
- ‹soma›: a soma de ‹valor›, arredondada a 2 casas;
- ‹lotes›: quantos lotes **não vazios** foram buscados.
`,
start:R`import sqlite3

def somar_em_lotes(cn, tamanho):
    pass

cn = sqlite3.connect("sensores.db")
print(somar_em_lotes(cn, 3000))
`,
check:R`import sqlite3, math
c = sqlite3.connect("sensores.db")
n, s = c.execute("SELECT COUNT(*), ROUND(SUM(valor), 2) FROM medicoes").fetchone()
r = somar_em_lotes(c, 3000)
assert isinstance(r, tuple) and len(r) == 3, f"Devolva uma tupla (linhas, soma, lotes); veio {r!r}."
assert r[0] == n, f"Deveriam ser {n} linhas lidas, vieram {r[0]}."
assert abs(r[1] - s) < 0.01, f"A soma deveria ser {s}, veio {r[1]}."
assert r[2] == math.ceil(n / 3000), f"Com lotes de 3000, deveriam ser {math.ceil(n / 3000)} lotes (o último incompleto conta, o vazio não). Vieram {r[2]}."
r2 = somar_em_lotes(c, 2500)
assert r2[2] == 4 and r2[0] == n, f"Com lotes de 2500, deveriam ser 4 lotes; vieram {r2[2]}. O lote vazio do fim não conta."
`,
sol:R`import sqlite3

def somar_em_lotes(cn, tamanho):
    cur = cn.cursor()
    cur.execute("SELECT valor FROM medicoes")
    linhas, soma, lotes = 0, 0.0, 0
    while True:
        lote = cur.fetchmany(tamanho)
        if not lote:
            break
        lotes += 1
        linhas += len(lote)
        soma += sum(v for (v,) in lote)
    return linhas, round(soma, 2), lotes

cn = sqlite3.connect("sensores.db")
print(somar_em_lotes(cn, 3000))
`,
dica:R`Um ‹while True:› com ‹lote = cur.fetchmany(tamanho)›; ‹if not lote: break›. Cada linha é uma tupla de um item: ‹sum(linha[0] for linha in lote)›.`},
q:[
["Qual o problema do ‹fetchall()› em tabela enorme?",["É lento para começar","Coloca todas as linhas na memória de uma vez","Não funciona no Oracle","Trava o banco"],1,"Com lotes, a memória fica do tamanho do lote."],
["No oracledb, o que acelera uma extração grande?",["Diminuir o arraysize","Aumentar o arraysize","Usar OFFSET","Usar fetchone"],1,"Menos viagens de ida e volta pela rede."],
["Como calcular a média total a partir de pedaços?",["Tirar a média das médias de cada pedaço","Somar as médias e dividir pelo total de linhas","Usar a média do último pedaço, que já acumula","Somar somas e contagens e dividir no fim"],3,"Média das médias só acerta se todos os pedaços tiverem o mesmo tamanho (o último quase nunca tem). Guarde soma e contagem de cada pedaço e divida uma vez no fim."]
]}
]});

A.push({
id:"au",t:"Automação: scripts que rodam sozinhos",c:"var(--amber)",fase:"Roteiro · semana 3",
aulas:[

{id:"au-1",t:"logging: o diário do script",min:20,st:["logging"],tr:["c03"],
body:R`
Script que roda às 3h da manhã não tem ninguém olhando a tela. O ‹print› some; o **logging** grava num arquivo com data, hora e nível, e é o primeiro lugar onde você olha quando algo dá errado.

~~~py
import logging
from pathlib import Path

logging.basicConfig(
    filename="coleta.log",
    level=logging.INFO,
    format="%(asctime)s %(levelname)-8s %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
    encoding="utf-8",
)

logging.debug("não aparece: está abaixo do nível INFO")
logging.info("Coleta iniciada")
logging.warning("BANCO3 sem dump hoje")
logging.error("Falha ao conectar em SRVORA02")

print(Path("coleta.log").read_text())
~~~

## Os níveis

| Nível | Quando usar |
| ‹DEBUG› | detalhes para investigar (desligado no dia a dia) |
| ‹INFO› | o script fez o que devia: começou, leu 120 linhas, terminou |
| ‹WARNING› | algo estranho, mas o script seguiu |
| ‹ERROR› | uma parte falhou |
| ‹CRITICAL› | o script não consegue continuar |

O ‹level› do basicConfig é o mínimo gravado: com ‹INFO›, o ‹DEBUG› é ignorado.

## Registrar o erro completo

Dentro de um ‹except›, use ‹logging.exception(...)›: grava a mensagem **e o traceback inteiro**, no nível ERROR.

~~~py
import logging
from pathlib import Path
logging.basicConfig(filename="coleta.log", level=logging.INFO, format="%(levelname)s %(message)s")

for banco, gb in [("ERP", "412.7"), ("DW", "n/d")]:
    try:
        logging.info("%s: %.1f GB", banco, float(gb))
    except ValueError:
        logging.exception("Tamanho inválido em %s", banco)

print(Path("coleta.log").read_text())
~~~

Repare no ‹logging.info("%s: %.1f GB", banco, gb)›: os valores vão separados da mensagem, e o texto só é montado se o nível estiver ligado.

## Um logger por script

Em projetos maiores, cada arquivo cria o seu logger, e o nome dele aparece no log:

~~~pyx
log = logging.getLogger(__name__)
log.info("Coleta iniciada")
~~~

> ‹basicConfig› só tem efeito na **primeira** chamada do programa. Se nada for gravado, confira se alguma biblioteca já configurou o logging antes; ‹force=True› reconfigura.
`,
ex:{mode:"py",
enun:R`
Configure o logging para gravar em ‹coleta.log›, nível ‹INFO› e formato ‹"%(levelname)s %(message)s"›. Depois, registre:

1. ‹INFO› com a mensagem ‹Coleta iniciada›;
2. para cada banco de ‹tamanhos› com valor ‹None›, um ‹WARNING› com ‹Sem tamanho: NOME› (ex.: ‹Sem tamanho: DW›), na ordem do dicionário;
3. ‹INFO› com ‹Coleta finalizada›.
`,
start:R`import logging

tamanhos = {"ERP_PROD": 412.7, "DW": None, "FIN": 91.5, "LAB": None}

# configure o logging e registre as mensagens
`,
check:R`from pathlib import Path
assert Path("coleta.log").exists(), "O arquivo coleta.log não foi criado: confira o filename do basicConfig."
linhas = Path("coleta.log").read_text(encoding="utf-8").strip().splitlines()
esp = ["INFO Coleta iniciada", "WARNING Sem tamanho: DW", "WARNING Sem tamanho: LAB", "INFO Coleta finalizada"]
assert linhas == esp, "O log deveria ter exatamente estas linhas:\n" + "\n".join(esp) + "\n\nTem:\n" + "\n".join(linhas)
`,
sol:R`import logging

tamanhos = {"ERP_PROD": 412.7, "DW": None, "FIN": 91.5, "LAB": None}

logging.basicConfig(filename="coleta.log", level=logging.INFO,
                    format="%(levelname)s %(message)s", encoding="utf-8")

logging.info("Coleta iniciada")
for banco, gb in tamanhos.items():
    if gb is None:
        logging.warning("Sem tamanho: %s", banco)
logging.info("Coleta finalizada")
`,
dica:R`‹logging.basicConfig(filename="coleta.log", level=logging.INFO, format="%(levelname)s %(message)s")›. No laço: ‹if gb is None: logging.warning("Sem tamanho: %s", banco)›.`},
q:[
["Por que logging em vez de print num script agendado?",["Grava em arquivo com data, hora e nível","O Agendador grava o print num log sozinho","print some quando o script dá erro","logging trata as exceções sozinho"],0,"O Agendador não guarda a saída da tela, e logging não captura exceção sozinho: você ainda precisa do try/except. O ganho é o arquivo com data, hora e nível."],
["Com ‹level=logging.INFO›, o que NÃO é gravado?",["warning","debug","error","info"],1,"Só entra o que for do nível INFO para cima."],
["Qual chamada grava o traceback completo dentro de um except?",["‹logging.error()›","‹logging.trace()›","‹print(e)›","‹logging.exception()›"],3,"‹exception› grava a mensagem e o traceback, no nível ERROR."]
]},

{id:"au-2",t:"Datas e horas com datetime",min:20,st:["python"],
body:R`
Para o pandas, datas em colunas inteiras (aula de nulos e datas). Para um valor só, como "há quantas horas foi o último backup?", use o módulo ‹datetime›.

~~~py
from datetime import datetime, date, timedelta

agora = datetime(2026, 12, 2, 9, 30)          # na vida real: datetime.now()
ultimo = datetime(2026, 12, 1, 3, 15)

dif = agora - ultimo                           # timedelta
print(dif, "|", dif.days, "dia(s)")
print(round(dif.total_seconds() / 3600, 1), "horas")
print(agora + timedelta(days=7))               # DATEADD(day, 7, ...)
print(date(2026, 12, 2).weekday())             # 0 = segunda ... 6 = domingo
~~~

## Texto para data e data para texto

- ‹strptime› (**p** de parse): texto → data. Você informa o formato.
- ‹strftime› (**f** de format): data → texto.

~~~py
from datetime import datetime

d = datetime.strptime("02/12/2026 03:15", "%d/%m/%Y %H:%M")
print(d)
print(d.strftime("%Y-%m-%d"), "|", d.strftime("%d/%m %Hh%M"))

iso = datetime.fromisoformat("2026-12-02 03:15:00")     # formato ISO não precisa de máscara
print(iso.date(), iso.time(), iso.year, iso.month)
~~~

| Código | Significa | Exemplo |
| ‹%Y› | ano com 4 dígitos | 2026 |
| ‹%m› / ‹%d› | mês / dia com 2 dígitos | 12 / 02 |
| ‹%H› / ‹%M› / ‹%S› | hora (24h) / minuto / segundo | 03 / 15 / 00 |
| ‹%a› / ‹%A› | dia da semana curto / longo | Wed / Wednesday |

## Nome de arquivo com data

Padrão de quem gera um arquivo por dia: ano-mês-dia ordena certo no Explorer.

~~~py
from datetime import date, timedelta

hoje = date(2026, 12, 2)
print(f"coleta_{hoje:%Y-%m-%d}.csv")
ontem = hoje - timedelta(days=1)
print(f"exp_full_orcl_{ontem:%Y-%m-%d}.log")
~~~

> ‹datetime.now()› devolve a hora local, sem fuso. Para guardar no lake ou comparar servidores em lugares diferentes, use UTC: ‹datetime.now(timezone.utc)›.
`,
ex:{mode:"py",
enun:R`
‹ultimos› tem o horário do último backup de cada banco, como texto no formato ‹dd/mm/aaaa HH:MM›. Considerando ‹agora›:

- crie ‹horas›: dicionário banco → horas desde o último backup, arredondado a 1 casa;
- crie ‹atrasados›: lista (ordem alfabética) dos bancos com **mais de 24 horas**.
`,
start:R`from datetime import datetime

agora = datetime(2026, 12, 2, 9, 0)
ultimos = {
    "ERP_PROD": "02/12/2026 03:00",
    "DW": "01/12/2026 02:30",
    "FIN": "01/12/2026 10:00",
    "RH": "28/11/2026 23:45",
}

horas = {}
atrasados = []

print(horas, atrasados)
`,
check:R`esp = {"ERP_PROD": 6.0, "DW": 30.5, "FIN": 23.0, "RH": 81.2}
assert isinstance(horas, dict) and set(horas) == set(esp), f"horas deve ter as chaves {sorted(esp)}."
for k, v in esp.items():
    assert abs(horas[k] - v) < 0.051, f"{k} deveria ter {v} h, ficou {horas[k]}. Use strptime com '%d/%m/%Y %H:%M' e total_seconds() / 3600."
assert atrasados == ["DW", "RH"], f"atrasados deveria ser ['DW', 'RH'], veio {atrasados}."
`,
sol:R`from datetime import datetime

agora = datetime(2026, 12, 2, 9, 0)
ultimos = {
    "ERP_PROD": "02/12/2026 03:00",
    "DW": "01/12/2026 02:30",
    "FIN": "01/12/2026 10:00",
    "RH": "28/11/2026 23:45",
}

horas = {}
for banco, txt in ultimos.items():
    quando = datetime.strptime(txt, "%d/%m/%Y %H:%M")
    horas[banco] = round((agora - quando).total_seconds() / 3600, 1)

atrasados = sorted(b for b, h in horas.items() if h > 24)
print(horas, atrasados)
`,
dica:R`‹datetime.strptime(txt, "%d/%m/%Y %H:%M")› converte. ‹(agora - quando).total_seconds() / 3600› dá as horas.`},
q:[
["Qual função transforma texto em data?",["strptime","strftime","todate","parse_date"],0,"strptime = parse. strftime = format."],
["‹(b - a)› entre dois datetime devolve:",["Um timedelta","Um número de dias","Um texto","Um datetime"],0,"Um timedelta, com ‹.days› e ‹.total_seconds()›."],
["Por que usar ‹%Y-%m-%d› em nome de arquivo?",["‹%d-%m-%Y› ordena igual, é só costume","Para o Python conseguir ler a data depois","Ordenar por nome já dá a ordem cronológica","Porque a barra de ‹%d/%m/%Y› é o único problema"],2,"‹%d-%m-%Y› ordena pelo dia (01-02 antes de 15-01). Qualquer formato é lido com strptime, e trocar a barra resolve só o caractere inválido, não a ordem."]
]},

{id:"au-3",t:"JSON e APIs com requests",min:20,st:["requests"],
body:R`
Quase todo sistema moderno conversa por **API REST**: você chama uma URL e recebe **JSON**. Em Python, a biblioteca é a ‹requests›:

~~~pyx
import requests

r = requests.get("https://api.exemplo.com/jobs", params={"status": "falha"},
                 headers={"Authorization": f"Bearer {token}"}, timeout=10)
r.raise_for_status()        # erro se o status for 4xx ou 5xx
dados = r.json()            # o JSON já vira dict / list
~~~

- **sempre** passe ‹timeout›: sem ele, uma API parada trava o script para sempre;
- ‹r.status_code›: 200 é ok, 401/403 é permissão, 404 não achou, 500 é erro do outro lado;
- na rede da empresa, o proxy vem das variáveis ‹HTTPS_PROXY›/‹HTTP_PROXY›.

O navegador não deixa estes exemplos chamarem APIs de outros sites, mas a parte que dá trabalho é a mesma: **navegar no JSON**. Ele vira dicionários e listas do Python:

~~~py
import json

resposta = """
{"servidor": "airflow-prd", "total": 3,
 "jobs": [
   {"nome": "carga_erp", "status": "ok",    "duracao_s": 312},
   {"nome": "carga_mes", "status": "falha", "duracao_s": 45, "erro": {"codigo": "ORA-01017"}},
   {"nome": "dump_rh",   "status": "ok",    "duracao_s": 98}
 ]}
"""
dados = json.loads(resposta)

print(dados["total"], len(dados["jobs"]))
print(dados["jobs"][1]["erro"]["codigo"])           # descer nível por nível
for j in dados["jobs"]:
    print(j["nome"], j["status"], j.get("erro", {}).get("codigo", "-"))
~~~

## JSON para DataFrame

Lista de objetos vira tabela direto. Para objetos dentro de objetos, use ‹pd.json_normalize›, que achata os níveis com ponto no nome:

~~~py
import json
import pandas as pd

jobs = json.loads('[{"nome": "carga_erp", "status": "ok", "info": {"linhas": 1200}}, {"nome": "carga_mes", "status": "falha", "info": {"linhas": 0}}]')
print(pd.json_normalize(jobs))
~~~

## Enviar dados (POST)

~~~pyx
r = requests.post("https://api.exemplo.com/alertas",
                  json={"banco": "DW", "nivel": "ALERTA"}, timeout=10)
print(r.status_code, r.json())
~~~

> Com o ‹json=› o requests já converte o dicionário e põe o cabeçalho certo. Para muitas chamadas seguidas, ‹requests.Session()› reaproveita a conexão e é bem mais rápido.
`,
ex:{mode:"py",
enun:R`
A string ‹resposta› imita o retorno da API de um orquestrador. Converta com ‹json.loads› e crie:

- ‹falhas›: lista de tuplas ‹(nome, codigo_do_erro)› dos jobs com status ‹"falha"›, na ordem em que aparecem;
- ‹tempo_total›: soma de ‹duracao_s› de **todos** os jobs.
`,
start:R`import json

resposta = """
{"jobs": [
  {"nome": "carga_erp", "status": "ok",    "duracao_s": 312},
  {"nome": "carga_mes", "status": "falha", "duracao_s": 45, "erro": {"codigo": "ORA-01017"}},
  {"nome": "dump_rh",   "status": "ok",    "duracao_s": 98},
  {"nome": "carga_fin", "status": "falha", "duracao_s": 12, "erro": {"codigo": "ORA-12541"}}
]}
"""

falhas = []
tempo_total = 0

print(falhas, tempo_total)
`,
check:R`assert [tuple(f) for f in falhas] == [("carga_mes", "ORA-01017"), ("carga_fin", "ORA-12541")], f"falhas deveria ser [('carga_mes', 'ORA-01017'), ('carga_fin', 'ORA-12541')], veio {falhas}."
assert tempo_total == 467, f"tempo_total deveria ser 467, ficou {tempo_total}."
`,
sol:R`import json

resposta = """
{"jobs": [
  {"nome": "carga_erp", "status": "ok",    "duracao_s": 312},
  {"nome": "carga_mes", "status": "falha", "duracao_s": 45, "erro": {"codigo": "ORA-01017"}},
  {"nome": "dump_rh",   "status": "ok",    "duracao_s": 98},
  {"nome": "carga_fin", "status": "falha", "duracao_s": 12, "erro": {"codigo": "ORA-12541"}}
]}
"""

dados = json.loads(resposta)
falhas = [(j["nome"], j["erro"]["codigo"]) for j in dados["jobs"] if j["status"] == "falha"]
tempo_total = sum(j["duracao_s"] for j in dados["jobs"])
print(falhas, tempo_total)
`,
dica:R`‹dados = json.loads(resposta)› e percorra ‹dados["jobs"]›. O código do erro está em ‹j["erro"]["codigo"]›.`},
q:[
["O que acontece num ‹requests.get› sem ‹timeout› se a API não responde?",["Dá erro em 30 s","Espera para sempre","Tenta de novo sozinho","Devolve None"],1,"O requests não tem timeout padrão."],
["‹r.json()› devolve:",["Texto","Um DataFrame","Dicionários e listas do Python","Bytes"],2,"O JSON vira dict e list."],
["Status 401 ou 403 indica:",["Erro no servidor da API, tente de novo","Parâmetro inválido na requisição","Limite de requisições estourado","Problema de autenticação ou permissão"],3,"Erro do servidor é 5xx, parâmetro inválido costuma ser 400/422 e limite estourado é 429. 401/403: confira o token ou a permissão; repetir não resolve."]
]},

{id:"au-4",t:"Agendar: o script que roda sozinho",min:15,st:["APScheduler"],
body:R`
Um script só vira automação quando roda sem você. Três jeitos, do mais simples ao mais robusto:

## 1. Agendador de Tarefas do Windows

Crie a tarefa apontando para o **Python do venv** (assim as bibliotecas certas são usadas) e para o script, com "Iniciar em" na pasta do projeto:

~~~sh
schtasks /Create /TN "Coleta bancos" /SC DAILY /ST 07:00 ^
  /TR "C:\projetos\coleta\.venv\Scripts\python.exe C:\projetos\coleta\coleta.py"
~~~

No Linux, o equivalente é o **cron**: ‹0 7 * * * /opt/coleta/.venv/bin/python /opt/coleta/coleta.py›.

## 2. APScheduler: o agendamento dentro do Python

Útil quando o próprio programa fica rodando (um serviço) e dispara tarefas:

~~~pyx
from apscheduler.schedulers.blocking import BlockingScheduler

sched = BlockingScheduler()

@sched.scheduled_job("cron", hour=7, minute=0)
def coleta():
    ...

sched.start()
~~~

## 3. Orquestrador (Airflow, Dagster, Prefect)

Quando são muitas tarefas que dependem umas das outras, com retry, histórico e alerta. É assunto da fase 3 da trilha, na aula de orquestração.

## O checklist do script agendado

- caminhos absolutos ou relativos à pasta do script (‹Path(__file__).parent›), nunca à pasta "atual";
- logging em arquivo (aula de logging);
- código de saída: ‹sys.exit(1)› quando falhar, para o agendador saber;
- idempotente: rodar duas vezes no mesmo dia não pode duplicar dados (aula de idempotência);
- senha fora do código.

~~~pyx
import sys, logging
from pathlib import Path

PASTA = Path(__file__).parent
logging.basicConfig(filename=PASTA / "coleta.log", level=logging.INFO)

def main():
    ...

if __name__ == "__main__":
    try:
        main()
    except Exception:
        logging.exception("Coleta falhou")
        sys.exit(1)
~~~

> O ‹if __name__ == "__main__":› faz o ‹main()› rodar só quando o arquivo é executado direto, não quando é importado por outro script.
`,
ex:{mode:"py",
enun:R`
O agendador precisa saber **quando** é a próxima execução. Escreva ‹proxima_execucao(agora, hora, minuto, dias_uteis=False)›, que devolve o próximo ‹datetime› em que a tarefa roda:

- a tarefa roda todo dia às ‹hora:minuto›;
- se hoje esse horário ainda não chegou, é hoje; se já passou (ou é **exatamente agora**), é amanhã;
- com ‹dias_uteis=True›, pule sábado e domingo (‹data.weekday()›: segunda é 0, sábado 5, domingo 6).

Depois, ‹proximas(agora, hora, minuto, n, dias_uteis=False)›: a lista das próximas ‹n› execuções (use a função anterior em sequência).
`,
start:R`from datetime import datetime, timedelta

def proxima_execucao(agora, hora, minuto, dias_uteis=False):
    # TODO
    return agora

def proximas(agora, hora, minuto, n, dias_uteis=False):
    # TODO
    return []

agora = datetime(2026, 12, 11, 8, 30)   # sexta-feira, 8h30
print(proxima_execucao(agora, 7, 0))
print(proximas(agora, 7, 0, 3, dias_uteis=True))
`,
check:R`from datetime import datetime
sexta = datetime(2026, 12, 11, 8, 30)
assert proxima_execucao(sexta, 9, 0) == datetime(2026, 12, 11, 9, 0), "Às 8h30, uma tarefa das 9h roda hoje mesmo."
assert proxima_execucao(sexta, 7, 0) == datetime(2026, 12, 12, 7, 0), "Às 8h30, a tarefa das 7h já passou: a próxima é amanhã às 7h."
assert proxima_execucao(datetime(2026, 12, 11, 7, 0), 7, 0) == datetime(2026, 12, 12, 7, 0), "Exatamente às 7h00, a execução das 7h já está acontecendo: a próxima é amanhã."
assert proxima_execucao(sexta, 7, 0, dias_uteis=True) == datetime(2026, 12, 14, 7, 0), "Em dias úteis, depois da sexta às 8h30 a próxima das 7h é segunda (dia 14)."
p = proximas(sexta, 7, 0, 3, dias_uteis=True)
assert p == [datetime(2026, 12, 14, 7, 0), datetime(2026, 12, 15, 7, 0), datetime(2026, 12, 16, 7, 0)], f"As 3 próximas em dias úteis: segunda, terça e quarta às 7h. Veio {p}."
assert proximas(sexta, 23, 59, 2) == [datetime(2026, 12, 11, 23, 59), datetime(2026, 12, 12, 23, 59)], "Sem dias_uteis, sábado também conta."
`,
sol:R`from datetime import datetime, timedelta

def proxima_execucao(agora, hora, minuto, dias_uteis=False):
    alvo = agora.replace(hour=hora, minute=minuto, second=0, microsecond=0)
    if alvo <= agora:
        alvo += timedelta(days=1)
    while dias_uteis and alvo.weekday() >= 5:
        alvo += timedelta(days=1)
    return alvo

def proximas(agora, hora, minuto, n, dias_uteis=False):
    lista = []
    for _ in range(n):
        agora = proxima_execucao(agora, hora, minuto, dias_uteis)
        lista.append(agora)
    return lista

agora = datetime(2026, 12, 11, 8, 30)   # sexta-feira, 8h30
print(proxima_execucao(agora, 7, 0))
print(proximas(agora, 7, 0, 3, dias_uteis=True))
`,
dica:R`Monte o horário de hoje com ‹agora.replace(hour=hora, minute=minuto, second=0, microsecond=0)›. Se ele for ‹<= agora›, some ‹timedelta(days=1)›. Para dias úteis: ‹while alvo.weekday() >= 5: alvo += timedelta(days=1)›. Em ‹proximas›, cada execução vira o novo ‹agora› da seguinte.`},
faca:[
"Criar uma pasta de projeto com ‹python -m venv .venv› e um script ‹coleta.py› que grava uma linha no ‹coleta.log›",
"Rodar o script pelo caminho completo do Python do venv, de outra pasta, e conferir que o log foi para a pasta do script",
"Criar a tarefa no Agendador de Tarefas (ou com ‹schtasks›) para daqui a 5 minutos e conferir o log depois",
"Forçar um erro no script e ver o ‹logging.exception› e o resultado da última execução no Agendador"
],
q:[
["No Agendador de Tarefas, qual Python usar?",["O ‹python› do PATH, já que o venv estava ativo","O ‹python.exe› de dentro do ‹.venv› do projeto","O ‹activate.bat› do venv como programa","O Python global, com as libs via ‹pip install›"],1,"O Agendador não herda o venv ativado no seu terminal, e activate.bat sozinho não roda o script. Apontar direto para o python.exe do venv garante as bibliotecas do projeto."],
["Para que serve ‹sys.exit(1)› num script agendado?",["Avisar ao agendador que a execução falhou","Fazer o Agendador repetir a tarefa na hora","Encerrar sem gravar o que ficou no log","Desfazer a transação aberta no banco"],0,"Saída diferente de zero só sinaliza falha (aparece no Último Resultado); repetir depende de configuração, o log já gravado fica, e rollback é com você."],
["O que é ‹Path(__file__).parent›?",["A pasta atual do terminal","A pasta do Python","A pasta onde está o script","A pasta do usuário"],2,"Garante caminhos certos, de onde quer que o script seja chamado."]
]},

{id:"au-5",t:"E-mails do Outlook e expressões regulares",min:30,st:["pywin32"],
body:R`
Muita rotina de DBA ainda chega por e-mail: "Dump do ORCL concluído", "Job falhou". Ler esses e-mails com Python transforma a caixa de entrada em dados.

## Ler o Outlook com pywin32

O ‹pywin32› controla o **Outlook clássico** instalado no Windows (o Outlook novo não tem essa automação):

~~~pyx
import win32com.client

ol = win32com.client.Dispatch("Outlook.Application")
caixa = ol.GetNamespace("MAPI").GetDefaultFolder(6)        # 6 = Caixa de Entrada
pasta = caixa.Folders["Dumps"]                              # uma subpasta

itens = pasta.Items
itens.Sort("[ReceivedTime]", True)                          # mais novos primeiro
for m in list(itens)[:50]:
    print(m.ReceivedTime, m.SenderEmailAddress, m.Subject)
    corpo = m.Body
    for anexo in m.Attachments:
        anexo.SaveAsFile(rf"C:\dumps\anexos\{anexo.FileName}")
~~~

Dicas: use uma regra do Outlook para jogar esses e-mails numa pasta própria; filtre por data com ‹itens.Restrict("[ReceivedTime] >= '12/01/2026 00:00'")›; e, se o servidor for Exchange/Microsoft 365, a alternativa sem Outlook aberto é a Graph API.

## Expressões regulares: achar padrões no texto

O corpo do e-mail é texto livre. Para tirar dele o banco, o status e o tamanho, use **regex** (módulo ‹re›): uma mini-linguagem para descrever padrões.

| Padrão | Casa com |
| ‹\d› | um dígito |
| ‹\d+› | um ou mais dígitos |
| ‹\w+› | letras, dígitos ou ‹_› (uma "palavra") |
| ‹\s› | espaço, tab ou quebra de linha |
| ‹.› / ‹.*› | qualquer caractere / qualquer coisa |
| ‹[,.]› | uma vírgula ou um ponto |
| ‹(...)› | **captura** esse pedaço |
| ‹?› | o anterior é opcional |

~~~py
import re

corpo = "Export do banco ORCL_PRD finalizado com sucesso. Tamanho: 3,14 GB. Duração 00:41:10"

m = re.search(r"banco (\w+)", corpo)
print(m.group(1))

m = re.search(r"Tamanho: (\d+[,.]?\d*) GB", corpo)
print(float(m.group(1).replace(",", ".")))

print(re.findall(r"\d{2}:\d{2}:\d{2}", corpo))        # todas as ocorrências
print("sucesso" in corpo.lower())                       # às vezes não precisa de regex
~~~

O ‹r› antes das aspas (texto "cru") evita que o Python interprete as barras do padrão. ‹re.search› acha a primeira ocorrência (ou ‹None›); ‹re.findall› devolve todas; ‹re.IGNORECASE› ignora maiúsculas.

> Teste o padrão com vários e-mails reais antes de confiar nele: o texto muda quando alguém atualiza o script que manda o e-mail. E trate o ‹None›: e-mail fora do padrão não pode derrubar a coleta inteira.
`,
ex:{mode:"py",
enun:R`
A lista ‹emails› imita a caixa de dumps. Escreva ‹ler_dump(assunto, corpo)› que devolve um dicionário ‹{"banco", "ok", "gb"}›:

- ‹banco›: a palavra que vem depois de ‹"banco "› no corpo;
- ‹ok›: ‹True› se o assunto ou o corpo tiver "sucesso" (sem diferenciar maiúsculas), senão ‹False›;
- ‹gb›: o número antes de ‹GB› (aceite vírgula ou ponto) como float, ou ‹None› se não houver.

Se o corpo não tiver ‹"banco "›, devolva ‹None›. Depois monte ‹resultado› aplicando a função a todos os e-mails, **descartando os None**.
`,
start:R`import re

emails = [
    ("Dump ORCL_PRD - SUCESSO", "Export do banco ORCL_PRD finalizado com sucesso. Tamanho: 3,14 GB."),
    ("Dump RH - FALHA", "Export do banco RH abortado: ORA-39002 operação inválida."),
    ("Dump MES", "Export do banco MES finalizado com Sucesso. Tamanho: 12.5 GB."),
    ("Reunião de alinhamento", "Pauta em anexo."),
]

def ler_dump(assunto, corpo):
    pass

resultado = []
print(resultado)
`,
check:R`r = ler_dump("Dump X - SUCESSO", "Export do banco ORCL_PRD finalizado com sucesso. Tamanho: 3,14 GB.")
assert isinstance(r, dict), "ler_dump deve devolver um dicionário."
assert r == {"banco": "ORCL_PRD", "ok": True, "gb": 3.14}, f"Esperado {{'banco': 'ORCL_PRD', 'ok': True, 'gb': 3.14}}, veio {r}."
r = ler_dump("Dump RH - FALHA", "Export do banco RH abortado: ORA-39002.")
assert r == {"banco": "RH", "ok": False, "gb": None}, f"Sem 'sucesso' e sem tamanho: {{'banco': 'RH', 'ok': False, 'gb': None}}; veio {r}."
assert ler_dump("Dump MES", "Export do banco MES finalizado com Sucesso. Tamanho: 12.5 GB.")["ok"] is True, "'Sucesso' com S maiúsculo também conta (ignore maiúsculas)."
assert ler_dump("Oi", "Pauta em anexo.") is None, "E-mail sem 'banco ' no corpo deve devolver None."
assert [x["banco"] for x in resultado] == ["ORCL_PRD", "RH", "MES"], f"resultado deveria ter ORCL_PRD, RH e MES (sem a reunião); veio {resultado}."
`,
sol:R`import re

emails = [
    ("Dump ORCL_PRD - SUCESSO", "Export do banco ORCL_PRD finalizado com sucesso. Tamanho: 3,14 GB."),
    ("Dump RH - FALHA", "Export do banco RH abortado: ORA-39002 operação inválida."),
    ("Dump MES", "Export do banco MES finalizado com Sucesso. Tamanho: 12.5 GB."),
    ("Reunião de alinhamento", "Pauta em anexo."),
]

def ler_dump(assunto, corpo):
    m = re.search(r"banco (\w+)", corpo)
    if not m:
        return None
    t = re.search(r"(\d+[,.]?\d*)\s*GB", corpo)
    return {
        "banco": m.group(1),
        "ok": "sucesso" in (assunto + " " + corpo).lower(),
        "gb": float(t.group(1).replace(",", ".")) if t else None,
    }

resultado = [r for r in (ler_dump(a, c) for a, c in emails) if r is not None]
print(resultado)
`,
dica:R`‹re.search(r"banco (\w+)", corpo)› acha o banco (e devolve ‹None› se não houver). Para o tamanho, ‹r"(\d+[,.]?\d*)\s*GB"›. Para o ok, junte assunto e corpo e use ‹.lower()›.`},
q:[
["O que ‹\\d+› casa?",["Um ou mais dígitos","Uma letra","Qualquer coisa","Um espaço"],0,"‹\\d› é dígito; ‹+› é um ou mais."],
["O que ‹re.search› devolve quando não acha?",["None","Erro","Lista vazia","Texto vazio"],0,"Sempre teste antes de usar ‹.group()›."],
["O pywin32 funciona com qual Outlook?",["O novo Outlook para Windows","Qualquer um logado na mesma conta","O da web, se o navegador estiver aberto","O clássico, instalado no Windows"],3,"A automação COM só existe no Outlook clássico; o novo Outlook e o da web não expõem COM, mesmo com a mesma conta."]
]}
]});
}
