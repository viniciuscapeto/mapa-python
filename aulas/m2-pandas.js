{
const R=String.raw;
(window.AULAS=window.AULAS||[]).push({
id:"pd",t:"pandas: o SQL do Python",c:"var(--red)",fase:"Roteiro · semana 1",
prep:R`from pathlib import Path
Path("bancos.csv").write_text("""banco,servidor,sgbd,gb,criado
ERP_PROD,SRVSQL01,SQL Server,412.7,2019-03-10
DW,SRVSQL02,SQL Server,198.3,2021-07-01
RH,SRVSQL01,SQL Server,45.0,2018-01-15
FIN,SRVORA01,Oracle,91.5,2017-05-20
MES,SRVORA01,Oracle,250.0,2022-09-12
LAB,SRVORA02,Oracle,0.5,2024-02-01
msdb,SRVSQL01,SQL Server,1.2,2018-01-15
""", encoding="utf-8")
Path("backups.csv").write_text("""banco,data,tipo,gb,ok
ERP_PROD,2026-12-01,FULL,410.2,1
ERP_PROD,2026-12-02,FULL,412.0,1
DW,2026-12-01,FULL,197.9,1
DW,2026-12-02,FULL,,0
FIN,2026-12-02,FULL,91.0,1
MES,2026-12-01,FULL,248.7,1
MES,2026-12-02,DIFF,12.4,1
RH,2026-11-28,FULL,44.8,1
""", encoding="utf-8")
`,
aulas:[

{id:"pd-1",t:"DataFrame: ler e olhar os dados",min:25,st:["pandas"],
body:R`
O **DataFrame** é uma tabela em memória: linhas, colunas com nome e um tipo por coluna. Quase todo trabalho com dados em Python passa por ele. Por convenção, o pandas é importado como ‹pd›.

Nesta aula e nas próximas, dois arquivos de exemplo já existem no disco virtual: ‹bancos.csv› (um inventário de bancos) e ‹backups.csv› (o histórico de backups).

~~~py
import pandas as pd

df = pd.read_csv("bancos.csv")
print(df)
~~~

## Primeira olhada, sempre

~~~py
import pandas as pd
df = pd.read_csv("bancos.csv")

print(df.head(3))      # as 3 primeiras linhas (TOP 3)
print(df.shape)        # (linhas, colunas)
print(df.dtypes)       # o tipo de cada coluna
print(df.columns.tolist())
~~~

Tipos que você vai ver: ‹int64›, ‹float64›, ‹str› (texto), ‹datetime64› (data) e ‹bool›.

> As aulas rodam o **pandas 3** no navegador, a mesma versão que o ‹pip install pandas› instala hoje. Em código e tutoriais mais antigos (pandas 2), você vai ver duas diferenças: texto aparecia com o tipo ‹object› em vez de ‹str›, e o *Copy-on-Write* era opcional. No pandas 3 ele fica sempre ligado: um filtro nunca altera o DataFrame original, então o aviso ‹SettingWithCopyWarning› deixou de existir. Se você abrir este site direto do arquivo no seu PC (endereço ‹file://›), o navegador usa o pandas 2.2, e você vai ver ‹object›.

## Colunas: Series e seleção

Uma coluna sozinha é uma **Series**. Com duas chaves (lista de nomes) você seleciona várias colunas e recebe outro DataFrame.

~~~py
import pandas as pd
df = pd.read_csv("bancos.csv")

print(df["gb"].sum(), df["gb"].mean().round(1), df["gb"].max())
print(df["sgbd"].value_counts())              # contagem por valor
print(df[["banco", "gb"]].sort_values("gb", ascending=False).head(3))
~~~

A última linha é um ‹SELECT TOP 3 banco, gb FROM bancos ORDER BY gb DESC›.

## Criar colunas

Uma conta numa coluna é aplicada a todas as linhas de uma vez, sem laço:

~~~py
import pandas as pd
df = pd.read_csv("bancos.csv")

df["tb"] = (df["gb"] / 1024).round(3)
df["grande"] = df["gb"] > 100
df["nome"] = df["servidor"] + "/" + df["banco"]
print(df[["nome", "gb", "tb", "grande"]])
~~~

## Montar um DataFrame do zero

~~~py
import pandas as pd

df = pd.DataFrame({
    "banco": ["ERP", "DW"],
    "gb":    [412.7, 198.3],
})
print(df)
~~~

> No seu PC, para planilha use ‹pd.read_excel("arquivo.xlsx", sheet_name="Aba")›. Para CSV brasileiro: ‹pd.read_csv("x.csv", sep=";", decimal=",", encoding="latin-1")›.
`,
ex:{mode:"py",
enun:R`
Leia ‹bancos.csv› na variável ‹df› e:

- crie a coluna ‹tb› com o tamanho em TB (‹gb / 1024›), arredondado a 3 casas;
- crie ‹top2›: um DataFrame só com as colunas ‹banco› e ‹gb› dos **2 maiores** bancos, do maior para o menor.
`,
start:R`import pandas as pd

df = pd.read_csv("bancos.csv")

# crie df["tb"] e top2
top2 = None

print(top2)
`,
check:R`import pandas as pd
assert "tb" in df.columns, "Crie a coluna tb em df."
v = df.loc[df["banco"] == "ERP_PROD", "tb"].iloc[0]
assert abs(v - round(412.7 / 1024, 3)) < 1e-9, f"tb do ERP_PROD deveria ser {round(412.7/1024, 3)}, ficou {v}. Use .round(3)."
assert isinstance(top2, pd.DataFrame), "top2 deve ser um DataFrame."
assert list(top2.columns) == ["banco", "gb"], f"top2 deve ter só as colunas banco e gb, nessa ordem (tem {list(top2.columns)})."
assert len(top2) == 2, f"top2 deve ter 2 linhas (tem {len(top2)})."
assert top2["banco"].tolist() == ["ERP_PROD", "MES"], f"Os 2 maiores são ERP_PROD e MES, nessa ordem (veio {top2['banco'].tolist()})."
`,
sol:R`import pandas as pd

df = pd.read_csv("bancos.csv")

df["tb"] = (df["gb"] / 1024).round(3)
top2 = df[["banco", "gb"]].sort_values("gb", ascending=False).head(2)

print(top2)
`,
dica:R`‹df["tb"] = (df["gb"] / 1024).round(3)›. Para o top2: selecione as colunas com ‹df[["banco", "gb"]]›, ordene com ‹.sort_values("gb", ascending=False)› e corte com ‹.head(2)›.`},
q:[
["O que ‹df.shape› devolve?",["O tipo de cada coluna","(linhas, colunas)","As 5 primeiras linhas","O nome das colunas"],1,"Uma tupla com a quantidade de linhas e de colunas."],
["‹df[\"gb\"]› (uma chave só) devolve:",["Um DataFrame","Uma lista","Um número","Uma Series"],3,"Uma coluna é uma Series. ‹df[[\"gb\"]]› (lista) devolveria um DataFrame."],
["No pandas 3, qual tipo aparece numa coluna de texto?",["object","str","text","varchar"],1,"‹str›. Até o pandas 2, texto aparecia como ‹object›: é o que você vai ver em código e tutoriais mais antigos."]
]},

{id:"pd-2",t:"Filtrar: o WHERE do pandas",min:25,st:["pandas"],
body:R`
Filtrar no pandas é passar, entre colchetes, uma condição que vale para cada linha. A condição gera uma coluna de True/False (a **máscara**) e só as linhas True ficam.

~~~py
import pandas as pd
df = pd.read_csv("bancos.csv")

mascara = df["gb"] > 100
print(mascara.tolist())
print(df[mascara])          # SELECT * FROM bancos WHERE gb > 100
~~~

## Várias condições

Use ‹&› (and), ‹|› (or) e ‹~› (not), e coloque **cada condição entre parênteses**. As palavras ‹and› e ‹or› não funcionam aqui.

~~~py
import pandas as pd
df = pd.read_csv("bancos.csv")

print(df[(df["sgbd"] == "Oracle") & (df["gb"] > 50)])
print(df[(df["servidor"] == "SRVSQL02") | (df["gb"] < 1)])
~~~

## Os atalhos que mais valem a pena

| SQL | pandas |
| ‹WHERE sgbd IN ('Oracle')› | ‹df[df["sgbd"].isin(["Oracle"])]› |
| ‹WHERE banco NOT IN (...)› | ‹df[~df["banco"].isin([...])]› |
| ‹WHERE gb BETWEEN 1 AND 100› | ‹df[df["gb"].between(1, 100)]› |
| ‹WHERE banco LIKE '%PROD%'› | ‹df[df["banco"].str.contains("PROD")]› |
| ‹WHERE banco LIKE 'ERP%'› | ‹df[df["banco"].str.startswith("ERP")]› |
| ‹WHERE gb IS NULL› | ‹df[df["gb"].isna()]› |
| ‹SELECT banco, gb ... WHERE ...› | ‹df.loc[condição, ["banco", "gb"]]› |

~~~py
import pandas as pd
df = pd.read_csv("bancos.csv")

sistema = ["master", "model", "msdb", "tempdb"]
usuario = df[~df["banco"].isin(sistema)]
print(usuario.loc[usuario["gb"].between(1, 300), ["banco", "gb"]])

print(df[df["criado"] < "2019-01-01"])   # texto no formato AAAA-MM-DD compara certo
~~~

## query: o filtro escrito como texto

Para quem gosta de ler como SQL, existe o ‹query›. Variáveis do Python entram com ‹@›:

~~~py
import pandas as pd
df = pd.read_csv("bancos.csv")

limite = 100
print(df.query("sgbd == 'SQL Server' and gb > @limite"))
~~~

> Filtrar devolve um pedaço do DataFrame. Se for alterar esse pedaço depois, use ‹.copy()› (‹grandes = df[df["gb"] > 100].copy()›). No pandas 3 a alteração já não afeta o original, mas o ‹.copy()› deixa a intenção clara e evita o aviso ‹SettingWithCopyWarning› em quem ainda usa o pandas 2.
`,
ex:{mode:"py",
enun:R`
Com ‹bancos.csv› carregado em ‹df›, crie:

- ‹oracle_grandes›: só as colunas ‹banco› e ‹gb› dos bancos **Oracle** com **gb >= 50**;
- ‹antigos_fora›: as linhas (todas as colunas) dos bancos que **não** estão no servidor ‹SRVSQL01› **e** foram criados **antes de 2022-01-01**.
`,
start:R`import pandas as pd

df = pd.read_csv("bancos.csv")

oracle_grandes = None
antigos_fora = None

print(oracle_grandes)
print(antigos_fora)
`,
check:R`import pandas as pd
assert isinstance(oracle_grandes, pd.DataFrame), "oracle_grandes deve ser um DataFrame."
assert list(oracle_grandes.columns) == ["banco", "gb"], f"oracle_grandes deve ter só banco e gb (tem {list(oracle_grandes.columns)})."
assert sorted(oracle_grandes["banco"]) == ["FIN", "MES"], f"oracle_grandes deveria ter FIN e MES (tem {sorted(oracle_grandes['banco'])})."
assert isinstance(antigos_fora, pd.DataFrame), "antigos_fora deve ser um DataFrame."
assert sorted(antigos_fora["banco"]) == ["DW", "FIN"], f"antigos_fora deveria ter DW e FIN (tem {sorted(antigos_fora['banco'])})."
assert len(antigos_fora.columns) == len(df.columns), "antigos_fora deve manter todas as colunas."
`,
sol:R`import pandas as pd

df = pd.read_csv("bancos.csv")

oracle_grandes = df.loc[(df["sgbd"] == "Oracle") & (df["gb"] >= 50), ["banco", "gb"]]
antigos_fora = df[(df["servidor"] != "SRVSQL01") & (df["criado"] < "2022-01-01")]

print(oracle_grandes)
print(antigos_fora)
`,
dica:R`Duas condições com ‹&›, cada uma entre parênteses. Para escolher as colunas junto com o filtro: ‹df.loc[condição, ["banco", "gb"]]›.`},
q:[
["Como escrever ‹gb > 10 AND sgbd = 'Oracle'› no pandas?",["‹df[df.gb > 10 and df.sgbd == \"Oracle\"]›","‹df.where(gb > 10, sgbd = \"Oracle\")›","‹df[(df[\"gb\"] > 10) & (df[\"sgbd\"] == \"Oracle\")]›","‹df[df[\"gb\"] > 10, \"Oracle\"]›"],2,"No pandas é ‹&› com parênteses em cada condição."],
["O equivalente de ‹NOT IN› é:",["‹df[not df[c].isin(l)]›","‹df[df[c].notin(l)]›","‹df[~df[c].isin(l)]›","‹df[df[c] != l]›"],2,"O ‹~› inverte a máscara."],
["Qual o equivalente de ‹LIKE '%PROD%'›?",["‹.like(\"PROD\")›","‹.isin(\"PROD\")›","‹== \"%PROD%\"›","‹.str.contains(\"PROD\")›"],3,"Os métodos de texto ficam em ‹.str›."]
]},

{id:"pd-3",t:"groupby: o GROUP BY",min:25,st:["pandas"],
body:R`
O ‹groupby› separa as linhas em grupos e o ‹agg› calcula um resumo por grupo. A forma com nomes (‹nova_coluna=("coluna", "função")›) é a mais legível, porque lembra o ‹AS› do SQL.

~~~py
import pandas as pd
df = pd.read_csv("bancos.csv")

resumo = (df.groupby("servidor")
            .agg(qtd=("banco", "count"),
                 total_gb=("gb", "sum"),
                 maior_gb=("gb", "max"))
            .reset_index()
            .sort_values("total_gb", ascending=False))
print(resumo)
~~~

É exatamente este SQL:

~~~sqlx
SELECT servidor, COUNT(banco) AS qtd, SUM(gb) AS total_gb, MAX(gb) AS maior_gb
FROM bancos
GROUP BY servidor
ORDER BY total_gb DESC
~~~

## Por que o reset_index()?

Depois do groupby, a coluna agrupada vira o **índice** (o rótulo das linhas) e some da lista de colunas. O ‹reset_index()› devolve ela como coluna normal. Na dúvida, use sempre.

## HAVING: filtre depois de agrupar

~~~py
import pandas as pd
df = pd.read_csv("bancos.csv")

r = df.groupby("servidor").agg(qtd=("banco", "count"), total=("gb", "sum")).reset_index()
print(r[r["qtd"] > 1])          # HAVING COUNT(*) > 1
~~~

## Agrupar por mais de uma coluna e funções úteis

Funções: ‹sum›, ‹mean›, ‹min›, ‹max›, ‹count› (ignora nulos), ‹size› (conta linhas), ‹nunique› (COUNT DISTINCT), ‹first›, ‹last›.

~~~py
import pandas as pd
df = pd.read_csv("bancos.csv")

print(df.groupby(["sgbd", "servidor"]).agg(qtd=("banco", "size"), gb=("gb", "sum")).reset_index())
print(df.groupby("sgbd")["servidor"].nunique())    # COUNT(DISTINCT servidor)
~~~

> Para totais em colunas, como uma tabela dinâmica do Excel, existe ‹pd.pivot_table(df, index="servidor", columns="sgbd", values="gb", aggfunc="sum", fill_value=0)›.
`,
ex:{mode:"py",
enun:R`
Monte ‹por_sgbd›: um DataFrame com uma linha por ‹sgbd› e as colunas, **nesta ordem**: ‹sgbd›, ‹qtd› (quantidade de bancos), ‹total_gb› (soma) e ‹maior_gb› (máximo). Ordene por ‹total_gb› do maior para o menor.
`,
start:R`import pandas as pd

df = pd.read_csv("bancos.csv")

por_sgbd = None

print(por_sgbd)
`,
check:R`import pandas as pd
assert isinstance(por_sgbd, pd.DataFrame), "por_sgbd deve ser um DataFrame."
assert list(por_sgbd.columns) == ["sgbd", "qtd", "total_gb", "maior_gb"], f"As colunas devem ser sgbd, qtd, total_gb, maior_gb (vieram {list(por_sgbd.columns)}). Faltou o reset_index()?"
assert por_sgbd["sgbd"].tolist() == ["SQL Server", "Oracle"], "Ordene por total_gb, do maior para o menor."
r = por_sgbd.set_index("sgbd")
assert r.loc["SQL Server", "qtd"] == 4 and r.loc["Oracle", "qtd"] == 3, "qtd deveria ser 4 (SQL Server) e 3 (Oracle)."
assert abs(r.loc["SQL Server", "total_gb"] - 657.2) < 0.01 and abs(r.loc["Oracle", "total_gb"] - 342.0) < 0.01, "total_gb deveria ser 657.2 e 342.0."
assert r.loc["SQL Server", "maior_gb"] == 412.7 and r.loc["Oracle", "maior_gb"] == 250.0, "maior_gb deveria ser 412.7 e 250.0."
`,
sol:R`import pandas as pd

df = pd.read_csv("bancos.csv")

por_sgbd = (df.groupby("sgbd")
              .agg(qtd=("banco", "count"), total_gb=("gb", "sum"), maior_gb=("gb", "max"))
              .reset_index()
              .sort_values("total_gb", ascending=False))

print(por_sgbd)
`,
dica:R`‹df.groupby("sgbd").agg(qtd=("banco", "count"), total_gb=("gb", "sum"), maior_gb=("gb", "max"))›, depois ‹.reset_index()› e ‹.sort_values("total_gb", ascending=False)›.`},
q:[
["Depois de um groupby, a coluna agrupada vira:",["Uma coluna comum","Uma lista","O índice","Ela some de vez"],2,"Vira o índice. ‹reset_index()› devolve como coluna."],
["Qual função equivale a ‹COUNT(DISTINCT x)›?",["count","size","unique_count","nunique"],3,"‹nunique› conta valores distintos."],
["Como fazer um HAVING no pandas?",["Parâmetro ‹having=› no groupby","Usar ‹query› antes do groupby","Passar a condição dentro do ‹agg›","Filtrar o resultado depois do agg"],3,"Agrupe, depois filtre o DataFrame resultante. Filtrar antes do groupby é o WHERE, não o HAVING."]
]},

{id:"pd-4",t:"merge e concat: JOIN e UNION",min:25,st:["pandas"],
body:R`
## merge = JOIN

~~~py
import pandas as pd
bancos = pd.read_csv("bancos.csv")
backups = pd.read_csv("backups.csv")

j = backups.merge(bancos[["banco", "servidor"]], on="banco", how="inner")
print(j[["banco", "servidor", "data", "tipo", "gb"]])
~~~

| SQL | pandas |
| ‹INNER JOIN ... ON a.banco = b.banco› | ‹a.merge(b, on="banco")› |
| ‹LEFT JOIN› | ‹a.merge(b, on="banco", how="left")› |
| ‹FULL OUTER JOIN› | ‹how="outer"› |
| colunas com nomes diferentes | ‹left_on="id_banco", right_on="id"› |
| ‹UNION ALL› | ‹pd.concat([a, b])› |
| ‹UNION› | ‹pd.concat([a, b]).drop_duplicates()› |

Quando as duas tabelas têm colunas com o mesmo nome (como ‹gb› aqui), o pandas acrescenta ‹_x› e ‹_y›. Escolha nomes melhores com ‹suffixes=("_banco", "_backup")›.

## O anti-join: quem não tem par

Clássico de DBA: quais bancos **não** tiveram backup? No SQL seria ‹LEFT JOIN ... WHERE b.banco IS NULL›. No pandas, o ‹indicator=True› cria a coluna ‹_merge› dizendo de onde veio cada linha:

~~~py
import pandas as pd
bancos = pd.read_csv("bancos.csv")
backups = pd.read_csv("backups.csv")

m = bancos.merge(backups[["banco"]].drop_duplicates(), on="banco", how="left", indicator=True)
print(m[["banco", "_merge"]])
print(m.loc[m["_merge"] == "left_only", "banco"].tolist())
~~~

> Antes de um merge, confira se a chave da direita é única (‹backups["banco"].is_unique›). Se não for, cada linha da esquerda se multiplica, igualzinho a um JOIN em chave duplicada no SQL.

## concat = UNION ALL

~~~py
import pandas as pd
jan = pd.DataFrame({"banco": ["ERP", "DW"], "gb": [400, 190]})
fev = pd.DataFrame({"banco": ["ERP", "DW"], "gb": [405, 195]})

hist = pd.concat([jan.assign(mes="jan"), fev.assign(mes="fev")], ignore_index=True)
print(hist)
~~~

O ‹assign› cria uma coluna nova e devolve o DataFrame, bom para marcar a origem antes de juntar.
`,
ex:{mode:"py",
enun:R`
Quais bancos ficaram **sem backup com sucesso** no dia ‹2026-12-02›? Usando ‹bancos.csv› e ‹backups.csv›:

- considere só backups com ‹data == "2026-12-02"› e ‹ok == 1›;
- crie ‹sem_backup_hoje›: a **lista** com o nome dos bancos do inventário que não aparecem nesses backups, em ordem alfabética (‹sorted›).
`,
start:R`import pandas as pd

bancos = pd.read_csv("bancos.csv")
backups = pd.read_csv("backups.csv")

sem_backup_hoje = []

print(sem_backup_hoje)
`,
check:R`assert isinstance(sem_backup_hoje, list), "sem_backup_hoje deve ser uma lista (use .tolist() ou list(...))."
esp = ["DW", "LAB", "RH", "msdb"]
assert sorted(sem_backup_hoje) == esp, f"Deveriam ser {esp}, mas veio {sorted(sem_backup_hoje)}. Lembre: o backup do DW em 02/12 falhou (ok = 0)."
assert sem_backup_hoje == esp, "Os bancos estão certos; falta a ordem (sorted)."
`,
sol:R`import pandas as pd

bancos = pd.read_csv("bancos.csv")
backups = pd.read_csv("backups.csv")

hoje = backups[(backups["data"] == "2026-12-02") & (backups["ok"] == 1)][["banco"]].drop_duplicates()
m = bancos.merge(hoje, on="banco", how="left", indicator=True)
sem_backup_hoje = sorted(m.loc[m["_merge"] == "left_only", "banco"].tolist())

print(sem_backup_hoje)
`,
dica:R`Filtre os backups do dia com sucesso, faça ‹bancos.merge(filtrados[["banco"]], on="banco", how="left", indicator=True)› e pegue as linhas com ‹_merge == "left_only"›. Também dá com ‹~bancos["banco"].isin(...)›.`,
porque:R`Outra solução de uma linha: ‹sorted(bancos.loc[~bancos["banco"].isin(hoje["banco"]), "banco"])›. O merge com indicator vale mais quando você precisa das colunas das duas tabelas.`},
q:[
["O ‹LEFT JOIN› no pandas é:",["‹a.join_left(b)›","‹a.merge(b, how=\"left\")›","‹pd.left(a, b)›","‹a.concat(b)›"],1,"‹merge› com ‹how=\"left\"›."],
["O que ‹indicator=True› acrescenta?",["Um aviso quando há chaves duplicadas","Uma coluna booleana: True se achou par","A coluna _merge com a origem de cada linha","Um índice novo numerando as linhas"],2,"Diz se a linha veio de ‹both›, ‹left_only› ou ‹right_only›: são três valores, não só True/False."],
["‹pd.concat([a, b])› equivale a:",["JOIN","UNION ALL","INTERSECT","GROUP BY"],1,"Empilha as linhas. Para UNION, acrescente ‹.drop_duplicates()›."]
]},

{id:"pd-5",t:"Nulos, datas e exportar",min:25,st:["pandas","openpyxl"],
body:R`
## Nulos: NaN é o NULL do pandas

~~~py
import pandas as pd
bk = pd.read_csv("backups.csv")

print(bk[bk["gb"].isna()])              # WHERE gb IS NULL
print(bk["gb"].isna().sum(), "nulo(s)")
print(bk["gb"].fillna(0).sum())         # ISNULL(gb, 0)
print(len(bk.dropna(subset=["gb"])))    # tira as linhas com gb nulo
~~~

Como no SQL, ‹sum› e ‹mean› ignoram os nulos; ‹count› conta só os preenchidos.

## Datas

Ao ler um CSV, data vem como texto. Converta com ‹pd.to_datetime› (ou já na leitura com ‹parse_dates=["data"]›) para poder fazer conta:

~~~py
import pandas as pd
bk = pd.read_csv("backups.csv", parse_dates=["data"])

hoje = pd.Timestamp("2026-12-02")
bk["idade_dias"] = (hoje - bk["data"]).dt.days
bk["dia_semana"] = bk["data"].dt.day_name()
print(bk[["banco", "data", "idade_dias", "dia_semana"]])

ultimo = bk[bk["ok"] == 1].groupby("banco")["data"].max()   # MAX(data) por banco
print(ultimo)
~~~

| SQL | pandas |
| ‹DATEDIFF(day, a, b)› | ‹(b - a).dt.days› |
| ‹YEAR(d)›, ‹MONTH(d)› | ‹d.dt.year›, ‹d.dt.month› |
| ‹DATEADD(day, 7, d)› | ‹d + pd.Timedelta(days=7)› |
| ‹CAST(d AS DATE)› | ‹d.dt.normalize()› ou ‹d.dt.date› |
| ‹FORMAT(d, 'dd/MM/yyyy')› | ‹d.dt.strftime("%d/%m/%Y")› |

## Exportar

~~~pyx
df.to_csv("saida.csv", index=False, sep=";", decimal=",", encoding="utf-8-sig")  # abre certo no Excel
df.to_excel("relatorio.xlsx", index=False, sheet_name="Bancos")                  # precisa do openpyxl
df.to_parquet("bancos.parquet")                                                   # precisa do pyarrow
~~~

O ‹index=False› evita gravar a coluna de índice (0, 1, 2…) que ninguém pediu. O ‹utf-8-sig› faz o Excel reconhecer os acentos.

> Para várias abas no mesmo Excel: ‹with pd.ExcelWriter("rel.xlsx") as w:› e, dentro, ‹df1.to_excel(w, sheet_name="Resumo")› e ‹df2.to_excel(w, sheet_name="Detalhe")›.
`,
ex:{mode:"py",
enun:R`
Com ‹backups.csv›:

- ‹falhas›: quantas linhas têm ‹gb› nulo **ou** ‹ok == 0› (um número inteiro);
- ‹dias_sem_backup›: um **dicionário** banco → quantos dias se passaram entre o último backup com sucesso (‹ok == 1›) e ‹2026-12-02›, para cada banco que aparece no arquivo.

Dica de formato: ‹{"DW": 1, ...}›, com valores inteiros.
`,
start:R`import pandas as pd

bk = pd.read_csv("backups.csv", parse_dates=["data"])
hoje = pd.Timestamp("2026-12-02")

falhas = 0
dias_sem_backup = {}

print(falhas, dias_sem_backup)
`,
check:R`assert int(falhas) == 1, f"falhas deveria ser 1 (a linha do DW em 02/12), mas ficou {falhas}."
esp = {"ERP_PROD": 0, "DW": 1, "FIN": 0, "MES": 0, "RH": 4}
assert isinstance(dias_sem_backup, dict), "dias_sem_backup deve ser um dicionário (use .to_dict())."
assert set(dias_sem_backup) == set(esp), f"As chaves deveriam ser {sorted(esp)}, vieram {sorted(dias_sem_backup)}."
for k, v in esp.items():
    assert int(dias_sem_backup[k]) == v, f"{k} deveria ter {v} dia(s) sem backup, ficou {dias_sem_backup[k]}. Use só os backups com ok == 1."
`,
sol:R`import pandas as pd

bk = pd.read_csv("backups.csv", parse_dates=["data"])
hoje = pd.Timestamp("2026-12-02")

falhas = int((bk["gb"].isna() | (bk["ok"] == 0)).sum())
ultimo = bk[bk["ok"] == 1].groupby("banco")["data"].max()
dias_sem_backup = (hoje - ultimo).dt.days.to_dict()

print(falhas, dias_sem_backup)
`,
dica:R`Para falhas: ‹(bk["gb"].isna() | (bk["ok"] == 0)).sum()›. Para os dias: ‹bk[bk["ok"] == 1].groupby("banco")["data"].max()› dá a última data; ‹(hoje - ultimo).dt.days.to_dict()› faz o resto.`},
q:[
["Qual o equivalente de ‹ISNULL(gb, 0)›?",["‹gb.isna(0)›","‹gb.dropna()›","‹gb.fillna(0)›","‹gb.null(0)›"],2,"‹fillna› preenche os nulos com o valor dado."],
["Por que passar ‹index=False› no ‹to_csv›?",["Para não gravar o cabeçalho","Para não gravar a coluna de índice","Para gravar sem reordenar as linhas","Para não gravar os nulos"],1,"Sem isso, aparece uma primeira coluna com 0, 1, 2… O cabeçalho é controlado por ‹header=›."],
["Como ter a diferença em dias entre duas colunas de data?",["‹(b - a).days›","‹(b - a).dt.days›","‹datediff(a, b)›","‹b.days - a.days›"],1,"Na Series, os atributos de data ficam em ‹.dt›."]
]},

{id:"pd-6",t:"CASE WHEN no pandas: where, select, map e str",min:25,st:["pandas","numpy"],
body:R`
Criar coluna a partir de regra é metade do trabalho de transformação. No SQL é o ‹CASE WHEN›; no pandas há uma ferramenta para cada tamanho de regra. A regra de ouro: **evite laços e ‹apply› quando houver uma operação de coluna inteira** (vetorizada). Ela é dezenas de vezes mais rápida.

## Duas opções: np.where

~~~py
import numpy as np
import pandas as pd
df = pd.read_csv("bancos.csv")

df["tipo"] = np.where(df["banco"].isin(["master", "model", "msdb", "tempdb"]), "sistema", "usuario")
print(df[["banco", "tipo"]])
~~~

‹np.where(condição, se_verdadeiro, se_falso)› é o ‹CASE WHEN cond THEN a ELSE b END›.

## Várias faixas: np.select

~~~py
import numpy as np
import pandas as pd
df = pd.read_csv("bancos.csv")

condicoes = [df["gb"] >= 200, df["gb"] >= 50]
valores   = ["grande", "medio"]
df["porte"] = np.select(condicoes, valores, default="pequeno")
print(df[["banco", "gb", "porte"]])
~~~

Como no CASE, vale a **primeira** condição verdadeira, na ordem da lista. Para faixas numéricas também existe o ‹pd.cut(df["gb"], bins=[0, 50, 200, float("inf")], labels=["pequeno", "medio", "grande"])›.

## De-para: map

~~~py
import pandas as pd
df = pd.read_csv("bancos.csv")

depara = {"SQL Server": "MSSQL", "Oracle": "ORA"}
df["sgbd_curto"] = df["sgbd"].map(depara)        # o que não estiver no dict vira NaN
print(df[["banco", "sgbd", "sgbd_curto"]])
~~~

É um JOIN com uma tabela de de-para pequena. Para manter o valor original quando não houver par: ‹.map(depara).fillna(df["sgbd"])›.

## Texto: os métodos de .str

| SQL | pandas |
| ‹UPPER(x)›, ‹LOWER(x)› | ‹s.str.upper()›, ‹s.str.lower()› |
| ‹LTRIM(RTRIM(x))› | ‹s.str.strip()› |
| ‹REPLACE(x, 'a', 'b')› | ‹s.str.replace("a", "b")› |
| ‹SUBSTRING(x, 1, 3)› | ‹s.str[:3]› |
| ‹RIGHT(x, 2)› | ‹s.str[-2:]› |
| ‹LEN(x)› | ‹s.str.len()› |
| separar por um caractere | ‹s.str.split("_", expand=True)› |
| expressão regular | ‹s.str.extract(r"(\d+)")› |

~~~py
import pandas as pd
df = pd.read_csv("bancos.csv")

df["prefixo"] = df["banco"].str.split("_").str[0]
df["num_srv"] = df["servidor"].str.extract(r"(\d+)$", expand=False).astype(int)
print(df[["banco", "prefixo", "servidor", "num_srv"]])
~~~

## E o apply?

‹df.apply(funcao, axis=1)› roda uma função Python **linha por linha**. Funciona para qualquer regra, mas é lento (é um laço disfarçado). Use quando a regra for complicada demais para as opções acima, ou o volume for pequeno.

~~~py
import pandas as pd
df = pd.read_csv("bancos.csv")

def rotulo(linha):
    return f"{linha['servidor']}/{linha['banco']} ({linha['gb']:.0f} GB)"

print(df.apply(rotulo, axis=1).head(3))
~~~
`,
ex:{mode:"py",
enun:R`
Em ‹df› (lido de ‹bancos.csv›), crie as colunas, **sem laço**:

- ‹porte›: ‹"grande"› se gb >= 200, ‹"medio"› se gb >= 50, senão ‹"pequeno"›;
- ‹sgbd_curto›: ‹"MSSQL"› para SQL Server e ‹"ORA"› para Oracle;
- ‹num_srv›: o número no fim do nome do servidor, como inteiro (‹SRVSQL01› → ‹1›).
`,
start:R`import numpy as np
import pandas as pd

df = pd.read_csv("bancos.csv")

# crie porte, sgbd_curto e num_srv

print(df)
`,
check:R`esp_porte = {"ERP_PROD": "grande", "DW": "medio", "RH": "pequeno", "FIN": "medio", "MES": "grande", "LAB": "pequeno", "msdb": "pequeno"}
for c in ["porte", "sgbd_curto", "num_srv"]:
    assert c in df.columns, f"Falta a coluna {c}."
p = dict(zip(df["banco"], df["porte"]))
for k, v in esp_porte.items():
    assert p[k] == v, f"{k} deveria ser {v!r} (porte), ficou {p[k]!r}. Lembre: 250 é grande (>= 200) e 50 já é medio."
assert dict(zip(df["banco"], df["sgbd_curto"])) == {b: ("ORA" if s == "Oracle" else "MSSQL") for b, s in zip(df["banco"], df["sgbd"])}, "sgbd_curto deve ser MSSQL ou ORA."
assert list(df["num_srv"]) == [1, 2, 1, 1, 1, 2, 1], f"num_srv deveria ser [1, 2, 1, 1, 1, 2, 1], veio {list(df['num_srv'])}."
assert str(df["num_srv"].dtype).startswith("int"), "num_srv deve ser inteiro: use .astype(int)."
`,
sol:R`import numpy as np
import pandas as pd

df = pd.read_csv("bancos.csv")

df["porte"] = np.select([df["gb"] >= 200, df["gb"] >= 50], ["grande", "medio"], default="pequeno")
df["sgbd_curto"] = df["sgbd"].map({"SQL Server": "MSSQL", "Oracle": "ORA"})
df["num_srv"] = df["servidor"].str[-2:].astype(int)

print(df)
`,
dica:R`‹np.select([cond1, cond2], ["grande", "medio"], default="pequeno")›. Para o de-para, ‹.map({...})›. Para o número, ‹df["servidor"].str[-2:].astype(int)›.`},
q:[
["Qual o equivalente de ‹CASE WHEN c THEN a ELSE b END›?",["‹np.where(c, a, b)›","‹df.case(c, a, b)›","‹c ? a : b›","‹df.if(c)›"],0,"Para várias faixas, ‹np.select›."],
["No ‹map› com dicionário, o que acontece com um valor sem par?",["Fica igual","Dá erro","Vira vazio","Vira NaN"],3,"Complete com ‹.fillna(coluna_original)› se quiser manter."],
["Por que evitar ‹apply(axis=1)› em tabelas grandes?",["É um laço Python linha a linha, muito mais lento","Altera o DataFrame original sem avisar","Descarta as linhas que têm NaN","Processa colunas, não linhas"],0,"Prefira operações de coluna inteira. O apply não altera o original nem descarta NaN, e ‹axis=1› é justamente linha a linha."]
]},

{id:"pd-7",t:"Janelas no pandas: shift, cumsum, rolling e rank",min:30,st:["pandas"],
body:R`
As window functions do SQL (‹LAG›, acumulado, média móvel, ‹RANK›) têm todas um equivalente no pandas. O truque é sempre o mesmo: **ordenar**, **agrupar** pela partição e aplicar a função **mantendo as linhas** (sem colapsar como no ‹agg›).

~~~py
import pandas as pd

d = pd.DataFrame({
    "linha": ["LF1"] * 4 + ["RHF"] * 4,
    "data":  pd.to_datetime(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"] * 2),
    "total": [812.5, 813.9, 793.5, 832.2, 655.2, 658.8, 210.5, 665.2],
}).sort_values(["linha", "data"])

g = d.groupby("linha")["total"]
d["anterior"]  = g.shift(1)                     # LAG(total) OVER (PARTITION BY linha ORDER BY data)
d["variacao"]  = g.diff()                       # total - anterior
d["acumulado"] = g.cumsum()                     # SUM(...) OVER (... ROWS UNBOUNDED PRECEDING)
d["media_3"]   = g.transform(lambda s: s.rolling(3, min_periods=1).mean()).round(1)
print(d)
~~~

| SQL | pandas |
| ‹LAG(x)› / ‹LEAD(x)› | ‹g.shift(1)› / ‹g.shift(-1)› |
| ‹x - LAG(x)› | ‹g.diff()› |
| acumulado | ‹g.cumsum()›, ‹g.cummax()› |
| média móvel de 3 | ‹g.transform(lambda s: s.rolling(3, min_periods=1).mean())› |
| ‹SUM(x) OVER (PARTITION BY p)› | ‹g.transform("sum")› |
| ‹ROW_NUMBER()› | ‹g.cumcount() + 1› |
| ‹RANK()› / ‹DENSE_RANK()› | ‹g.rank(method="min")› / ‹g.rank(method="dense")› |

O ‹shift› e o ‹cumsum› dependem da **ordem das linhas**: o ‹sort_values› antes é o ‹ORDER BY› de dentro do ‹OVER›. Esquecer de ordenar é o erro número um.

## transform: o total do grupo em cada linha

‹transform› devolve uma Series do **mesmo tamanho** do DataFrame, alinhada pelas linhas. É o que permite calcular a participação de cada linha no grupo:

~~~py
import pandas as pd
d = pd.DataFrame({"data": ["01", "01", "01", "02", "02"], "linha": ["LF1", "LF2", "RHF", "LF1", "LF2"],
                  "total": [812.5, 775.2, 655.2, 813.9, 779.1]})

d["total_dia"] = d.groupby("data")["total"].transform("sum")
d["pct_dia"] = (100 * d["total"] / d["total_dia"]).round(1)
d["posicao"] = d.groupby("data")["total"].rank(ascending=False, method="min").astype(int)
print(d)
~~~

## Top N por grupo

O padrão "ROW_NUMBER = 1" vira ordenar e pegar a primeira linha de cada grupo:

~~~py
import pandas as pd
d = pd.DataFrame({"linha": ["LF1", "LF1", "RHF", "RHF"], "turno": ["A", "B", "A", "B"], "t": [410.5, 415.7, 0.0, 340.1]})
print(d.sort_values("t", ascending=False).groupby("linha").head(1))   # maior de cada linha
print(d.loc[d.groupby("linha")["t"].idxmax()])                        # o mesmo, por índice
~~~
`,
ex:{mode:"py",
enun:R`
‹d› tem o total diário de produção por linha. Ordene por ‹linha› e ‹data› e crie, **por linha**:

- ‹anterior›: o total do dia anterior (nulo no primeiro dia);
- ‹acumulado›: a soma acumulada até o dia;
- ‹posicao›: a posição da linha **dentro de cada dia** (1 = maior total do dia), como inteiro.
`,
start:R`import pandas as pd

d = pd.DataFrame({
    "linha": ["LF1"] * 4 + ["LF2"] * 4 + ["RHF"] * 4,
    "data":  ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"] * 3,
    "total": [812.5, 813.9, 793.5, 832.2, 775.2, 779.1, 790.5, 757.4, 655.2, 658.8, 210.5, 665.2],
}).sample(frac=1, random_state=7)     # embaralhado de propósito

# ordene e crie anterior, acumulado e posicao

print(d)
`,
check:R`import pandas as pd
for c in ["anterior", "acumulado", "posicao"]:
    assert c in d.columns, f"Falta a coluna {c}."
x = d.set_index(["linha", "data"])
assert pd.isna(x.loc[("LF1", "2026-12-01"), "anterior"]), "No primeiro dia de cada linha, anterior deve ser nulo."
assert x.loc[("LF1", "2026-12-02"), "anterior"] == 812.5, "anterior da LF1 em 02/12 deveria ser 812.5. Ordenou por linha e data antes do shift?"
assert x.loc[("RHF", "2026-12-04"), "anterior"] == 210.5, "anterior da RHF em 04/12 deveria ser 210.5."
assert abs(x.loc[("LF1", "2026-12-04"), "acumulado"] - 3252.1) < 0.01, "acumulado da LF1 em 04/12 deveria ser 3252.1."
assert abs(x.loc[("RHF", "2026-12-04"), "acumulado"] - 2189.7) < 0.01, "acumulado da RHF em 04/12 deveria ser 2189.7."
assert abs(x.loc[("LF2", "2026-12-01"), "acumulado"] - 775.2) < 0.01, "O acumulado recomeça em cada linha (groupby)."
assert str(d["posicao"].dtype).startswith("int"), "posicao deve ser inteiro (.astype(int))."
assert all(x.xs("LF1", level="linha")["posicao"] == 1) and all(x.xs("RHF", level="linha")["posicao"] == 3), "Em todos os dias a LF1 é a 1ª e a RHF a 3ª: rank por data, do maior para o menor."
`,
sol:R`import pandas as pd

d = pd.DataFrame({
    "linha": ["LF1"] * 4 + ["LF2"] * 4 + ["RHF"] * 4,
    "data":  ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"] * 3,
    "total": [812.5, 813.9, 793.5, 832.2, 775.2, 779.1, 790.5, 757.4, 655.2, 658.8, 210.5, 665.2],
}).sample(frac=1, random_state=7)

d = d.sort_values(["linha", "data"])
g = d.groupby("linha")["total"]
d["anterior"] = g.shift(1)
d["acumulado"] = g.cumsum()
d["posicao"] = d.groupby("data")["total"].rank(ascending=False, method="min").astype(int)

print(d)
`,
dica:R`Primeiro ‹d = d.sort_values(["linha", "data"])›. Depois ‹d.groupby("linha")["total"].shift(1)› e ‹.cumsum()›. A posição agrupa por **data**: ‹d.groupby("data")["total"].rank(ascending=False, method="min").astype(int)›.`},
q:[
["Qual o equivalente de ‹LAG(x)› por grupo?",["‹g.shift(1)›","‹g.lag()›","‹g.diff()›","‹g.prev()›"],0,"‹shift(-1)› seria o LEAD."],
["O que ‹transform(\"sum\")› devolve?",["O total do grupo repetido em cada linha","Uma linha por grupo","Um número","Um dicionário"],0,"Mesmo tamanho do DataFrame: ótimo para participação percentual."],
["Por que ordenar antes do ‹shift› e do ‹cumsum›?",["Não precisa: o groupby já ordena as linhas","Não precisa: eles ordenam pelo índice sozinhos","Para o shift não gerar NaN na primeira linha","Eles seguem a ordem atual das linhas, como o ORDER BY do OVER"],3,"Sem ordenar, o 'anterior' é a linha de cima, seja qual for. O groupby ordena as chaves dos grupos, não as linhas dentro deles."]
]},

{id:"pd-8",t:"pivot e melt: virar a tabela",min:20,st:["pandas"],
body:R`
Os mesmos dados podem estar em formato **longo** (uma linha por observação: data, linha, toneladas) ou **largo** (uma coluna por linha de produção). Banco e ferramentas de BI preferem o longo; gente e planilha preferem o largo. Saber ir e voltar resolve muita dor.

## Longo → largo: pivot_table

~~~py
import pandas as pd

longo = pd.DataFrame({
    "data":  ["01/12", "01/12", "01/12", "02/12", "02/12"],
    "linha": ["LF1", "LF2", "RHF", "LF1", "RHF"],
    "toneladas": [812.5, 775.2, 655.2, 813.9, 658.8],
})
largo = longo.pivot_table(index="data", columns="linha", values="toneladas",
                          aggfunc="sum", fill_value=0)
print(largo)
print(largo.reset_index())
~~~

É o ‹PIVOT› do SQL Server, sem precisar listar as colunas à mão. Com ‹margins=True› aparece o total geral em linha e coluna, como na tabela dinâmica do Excel.

## Largo → longo: melt

A planilha que alguém mantém à mão costuma vir larga, com um mês por coluna. Para carregar no banco, derreta:

~~~py
import pandas as pd

planilha = pd.DataFrame({"banco": ["ERP", "DW"], "jan": [400, 190], "fev": [405, 195], "mar": [411, 197]})
longo = planilha.melt(id_vars="banco", var_name="mes", value_name="gb")
print(longo)
~~~

É o ‹UNPIVOT›. ‹id_vars› são as colunas que ficam; as outras viram pares ‹(nome_da_coluna, valor)›.

## crosstab: contagem cruzada

~~~py
import pandas as pd
bk = pd.read_csv("backups.csv")
print(pd.crosstab(bk["banco"], bk["tipo"]))
~~~

> Ao gravar no lake ou no banco, prefira o formato longo: acrescentar uma linha de produção nova não muda o schema da tabela.
`,
ex:{mode:"py",
enun:R`
A partir de ‹longo›:

- crie ‹largo›: uma linha por ‹data›, uma coluna por ‹linha› de produção com a **soma** das toneladas, 0 onde não houver produção, e ‹data› como **coluna** (não índice). As colunas devem ficar ‹data›, ‹LF1›, ‹LF2›, ‹RHF›;
- crie ‹de_volta›: ‹largo› derretido de novo para o formato longo, com as colunas ‹data›, ‹linha›, ‹toneladas›.
`,
start:R`import pandas as pd

longo = pd.DataFrame({
    "data":  ["01/12", "01/12", "01/12", "01/12", "02/12", "02/12", "03/12", "03/12", "03/12"],
    "linha": ["LF1", "LF1", "LF2", "RHF", "LF1", "RHF", "LF1", "LF2", "RHF"],
    "toneladas": [410.5, 402.0, 775.2, 655.2, 813.9, 658.8, 793.5, 790.5, 210.5],
})

largo = None
de_volta = None

print(largo)
print(de_volta)
`,
check:R`import pandas as pd
assert isinstance(largo, pd.DataFrame), "largo deve ser um DataFrame."
assert list(largo.columns) == ["data", "LF1", "LF2", "RHF"], f"As colunas de largo devem ser data, LF1, LF2, RHF (vieram {list(largo.columns)}). Faltou o reset_index()?"
l = largo.set_index("data")
assert l.loc["01/12", "LF1"] == 812.5, "LF1 em 01/12 deveria somar 812.5 (dois turnos): use aggfunc='sum'."
assert l.loc["02/12", "LF2"] == 0, "Sem produção da LF2 em 02/12: deveria ser 0 (fill_value=0)."
assert isinstance(de_volta, pd.DataFrame), "de_volta deve ser um DataFrame."
assert sorted(de_volta.columns) == ["data", "linha", "toneladas"], f"de_volta deve ter data, linha, toneladas (tem {list(de_volta.columns)})."
assert len(de_volta) == 9, f"de_volta deveria ter 9 linhas (3 datas x 3 linhas), tem {len(de_volta)}."
assert abs(de_volta["toneladas"].sum() - longo["toneladas"].sum()) < 0.01, "O total de toneladas mudou na ida e volta."
`,
sol:R`import pandas as pd

longo = pd.DataFrame({
    "data":  ["01/12", "01/12", "01/12", "01/12", "02/12", "02/12", "03/12", "03/12", "03/12"],
    "linha": ["LF1", "LF1", "LF2", "RHF", "LF1", "RHF", "LF1", "LF2", "RHF"],
    "toneladas": [410.5, 402.0, 775.2, 655.2, 813.9, 658.8, 793.5, 790.5, 210.5],
})

largo = longo.pivot_table(index="data", columns="linha", values="toneladas",
                          aggfunc="sum", fill_value=0).reset_index()
largo.columns.name = None
de_volta = largo.melt(id_vars="data", var_name="linha", value_name="toneladas")

print(largo)
print(de_volta)
`,
dica:R`‹longo.pivot_table(index="data", columns="linha", values="toneladas", aggfunc="sum", fill_value=0).reset_index()›. Para voltar: ‹largo.melt(id_vars="data", var_name="linha", value_name="toneladas")›.`},
q:[
["Qual função transforma linhas em colunas (PIVOT)?",["melt","concat","merge","pivot_table"],3,"‹melt› faz o caminho contrário (UNPIVOT)."],
["Qual formato é melhor para gravar no banco ou no lake?",["Largo: uma coluna por categoria","Largo, porque ocupa menos linhas","Longo: uma linha por categoria","Tanto faz: o Parquet comprime os dois"],2,"Uma categoria nova vira linha nova, sem mudar o schema. No largo, cada categoria nova exige um ALTER TABLE."],
["Em ‹melt(id_vars=\"banco\")›, o que acontece com as outras colunas?",["Viram índice, como no groupby","São descartadas e fica só banco","Viram pares nome/valor em linhas","Viram uma coluna por valor distinto"],2,"Cada coluna vira uma linha com o nome e o valor. Uma coluna por valor é o pivot, o caminho inverso."]
]}
]});
}
