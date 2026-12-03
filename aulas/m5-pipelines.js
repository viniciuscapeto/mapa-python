{
const R=String.raw;
const A=window.AULAS=window.AULAS||[];

A.push({
id:"pl",t:"Pipelines e orquestração",c:"var(--green)",fase:"Trilha · fase 3",
aulas:[

{id:"pl-1",t:"ETL x ELT e idempotência",min:25,tr:["c20"],
prep:R`import sqlite3 as _sq
_c = _sq.connect("dw.db")
_c.executescript("""
CREATE TABLE producao_dia(data TEXT, linha TEXT, toneladas REAL);
INSERT INTO producao_dia VALUES ('2026-12-01','LF1',812.5),('2026-12-01','LF2',775.2);
""")
_c.commit()
_c.close()
`,
body:R`
## ETL ou ELT?

- **ETL** (extract, transform, load): transforma **antes** de gravar no destino, num servidor de integração (SSIS, Informatica, um script Python).
- **ELT**: carrega o dado **bruto** primeiro e transforma **dentro** do destino, com SQL (o lake com Trino ou Spark, ou um warehouse, com dbt).

O ELT virou o padrão porque armazenamento ficou barato e os motores de consulta ficaram fortes: guardar o bruto (bronze) permite refazer as transformações quando a regra mudar.

## Carga full ou incremental?

- **full**: apaga e recarrega tudo. Simples e sempre correto, mas caro em tabela grande.
- **incremental**: traz só o que é novo ou mudou. Barato, mas precisa saber "o que mudou" (próxima aula).

## Idempotência: a propriedade que mais importa

Uma carga é **idempotente** quando rodar uma vez ou dez vezes dá o **mesmo resultado**. Na vida real a carga **vai** rodar duas vezes: o agendador refez, alguém clicou de novo, você reprocessou um dia com erro. Se ela só faz INSERT, duplica:

~~~py
import sqlite3
cn = sqlite3.connect("dw.db")
linhas = [("2026-12-02", "LF1", 813.9), ("2026-12-02", "LF2", 779.1)]

for tentativa in range(2):            # a carga rodou duas vezes
    cn.executemany("INSERT INTO producao_dia VALUES (?, ?, ?)", linhas)
    cn.commit()

print(cn.execute("SELECT data, linha, toneladas FROM producao_dia ORDER BY data, linha").fetchall())
~~~

As técnicas para ser idempotente:

| Técnica | Como | Quando |
| sobrescrever a partição | DELETE do dia + INSERT do dia, na mesma transação | cargas por data (o mais comum) |
| MERGE / upsert | atualiza se a chave existe, insere se não | tabelas com chave (cadastros) |
| tabela nova + troca | grava em ‹tabela_nova› e renomeia | carga full |

> Nada de usar "agora" dentro da carga (‹datetime.now()›, ‹GETDATE()›) para decidir o que carregar. A data a processar deve ser um **parâmetro**: assim reprocessar o dia 15 dá exatamente o mesmo resultado de quando ele rodou no dia 15. É assim que o Airflow trabalha (‹data_interval_start›).
`,
ex:{mode:"py",
enun:R`
Escreva ‹carregar_dia(cn, data, linhas)› idempotente para a tabela ‹producao_dia(data, linha, toneladas)›:

- ‹linhas› é uma lista de tuplas ‹(linha, toneladas)› do dia ‹data›;
- apague o que existir desse dia e insira as linhas novas, **na mesma transação**;
- devolva quantas linhas o dia tem depois da carga.

Rodar duas vezes com os mesmos dados não pode duplicar nada, e os outros dias não podem ser afetados.
`,
start:R`import sqlite3

def carregar_dia(cn, data, linhas):
    pass

cn = sqlite3.connect("dw.db")
print(carregar_dia(cn, "2026-12-02", [("LF1", 813.9), ("LF2", 779.1)]))
print(carregar_dia(cn, "2026-12-02", [("LF1", 813.9), ("LF2", 779.1)]))
print(cn.execute("SELECT * FROM producao_dia ORDER BY data, linha").fetchall())
`,
check:R`import sqlite3
c = sqlite3.connect("dw.db")
c.execute("DELETE FROM producao_dia WHERE data = '2026-12-03'"); c.commit()
n1 = carregar_dia(c, "2026-12-03", [("LF1", 805.0), ("LF2", 790.5)])
n2 = carregar_dia(c, "2026-12-03", [("LF1", 805.0), ("LF2", 790.5)])
assert n1 == 2 and n2 == 2, f"Depois de cada carga o dia deveria ter 2 linhas (devolveu {n1} e {n2})."
c2 = sqlite3.connect("dw.db")
dia = c2.execute("SELECT linha, toneladas FROM producao_dia WHERE data = '2026-12-03' ORDER BY linha").fetchall()
assert dia == [("LF1", 805.0), ("LF2", 790.5)], f"O dia 03 deveria ter LF1 805.0 e LF2 790.5 (sem duplicar), tem {dia}. Faltou o DELETE ou o commit?"
carregar_dia(c, "2026-12-03", [("LF1", 806.2)])
dia = c2.execute("SELECT linha, toneladas FROM producao_dia WHERE data = '2026-12-03'").fetchall()
assert dia == [("LF1", 806.2)], f"Reprocessar o dia deve substituir tudo o que havia nele; ficou {dia}."
outros = c2.execute("SELECT COUNT(*) FROM producao_dia WHERE data = '2026-12-01'").fetchone()[0]
assert outros == 2, "O dia 01 foi afetado: o DELETE precisa filtrar pela data recebida (WHERE data = ?)."
`,
sol:R`import sqlite3

def carregar_dia(cn, data, linhas):
    with cn:   # uma transação: commit no fim, rollback se der erro
        cn.execute("DELETE FROM producao_dia WHERE data = ?", (data,))
        cn.executemany("INSERT INTO producao_dia(data, linha, toneladas) VALUES (?, ?, ?)",
                       [(data, l, t) for l, t in linhas])
    return cn.execute("SELECT COUNT(*) FROM producao_dia WHERE data = ?", (data,)).fetchone()[0]

cn = sqlite3.connect("dw.db")
print(carregar_dia(cn, "2026-12-02", [("LF1", 813.9), ("LF2", 779.1)]))
print(carregar_dia(cn, "2026-12-02", [("LF1", 813.9), ("LF2", 779.1)]))
print(cn.execute("SELECT * FROM producao_dia ORDER BY data, linha").fetchall())
`,
dica:R`‹cn.execute("DELETE FROM producao_dia WHERE data = ?", (data,))›, depois ‹executemany› do INSERT com ‹[(data, l, t) for l, t in linhas]›, e ‹cn.commit()› uma vez no fim (ou use ‹with cn:›).`,
porque:R`Se o DELETE e o INSERT ficassem em transações separadas, uma falha entre os dois deixaria o dia vazio. Na mesma transação, ou tudo acontece, ou nada.`},
q:[
["O que é uma carga idempotente?",["Uma carga rápida","Rodar várias vezes dá o mesmo resultado que rodar uma","Uma carga sem erro","Uma carga full"],1,"É o que permite reprocessar sem medo."],
["No ELT, onde acontece a transformação?",["Antes de carregar","Dentro do destino, depois de carregar","Na origem","No relatório"],1,"Carrega o bruto e transforma com o motor do destino."],
["Por que a data processada deve ser parâmetro e não ‹now()›?",["Por estilo","Para reprocessar um dia antigo e obter o mesmo resultado","Porque now() é lento","Não faz diferença"],1,"A carga fica determinística."]
]},

{id:"pl-2",t:"Carga incremental com marca d'água",min:30,st:["SQLAlchemy"],tr:["c21"],
prep:R`import sqlite3 as _sq
_o = _sq.connect("origem.db")
_o.executescript("""
CREATE TABLE pedidos(id INTEGER PRIMARY KEY, status TEXT, valor REAL, alterado_em TEXT);
INSERT INTO pedidos VALUES
 (1,'pago',100.0,'2026-12-02 09:15'), (2,'pago',250.0,'2026-12-01 09:00'),
 (3,'aberto',80.0,'2026-12-02 10:00'), (4,'cancelado',0.0,'2026-12-02 11:30'),
 (5,'aberto',42.5,'2026-12-02 12:00');
""")
_o.commit(); _o.close()
_d = _sq.connect("dw.db")
_d.executescript("""
CREATE TABLE pedidos(id INTEGER PRIMARY KEY, status TEXT, valor REAL, alterado_em TEXT);
INSERT INTO pedidos VALUES (1,'aberto',100.0,'2026-12-01 08:00'), (2,'pago',250.0,'2026-12-01 09:00');
""")
_d.commit(); _d.close()
`,
body:R`
Tabela de 500 milhões de linhas não dá para copiar inteira toda noite. A carga **incremental** traz só o que mudou desde a última vez. A forma mais comum usa uma **marca d'água** (watermark): uma coluna que sempre aumenta quando a linha muda, como ‹alterado_em› ou um id sequencial.

O ciclo:

1. ler no destino a maior marca já carregada: ‹SELECT MAX(alterado_em) FROM destino›;
2. na origem, buscar só o que é maior: ‹WHERE alterado_em > :marca›;
3. gravar no destino com **upsert** (atualiza se o id existe, insere se não);
4. a nova marca passa a ser o maior ‹alterado_em› que veio.

~~~py
import sqlite3
o = sqlite3.connect("origem.db")
d = sqlite3.connect("dw.db")

marca = d.execute("SELECT MAX(alterado_em) FROM pedidos").fetchone()[0]
print("marca atual no destino:", marca)
novos = o.execute("SELECT id, status, valor, alterado_em FROM pedidos WHERE alterado_em > ? ORDER BY alterado_em", (marca,)).fetchall()
for r in novos:
    print(r)
~~~

O pedido 1 já existe no destino, mas mudou de ‹aberto› para ‹pago›: não pode virar uma segunda linha.

## Upsert

Cada banco tem o seu jeito; a ideia é a mesma:

~~~sqlx
-- SQL Server / Oracle / Trino com Iceberg
MERGE INTO dw.pedidos AS d
USING stg_pedidos AS s ON d.id = s.id
WHEN MATCHED THEN UPDATE SET status = s.status, valor = s.valor, alterado_em = s.alterado_em
WHEN NOT MATCHED THEN INSERT (id, status, valor, alterado_em) VALUES (s.id, s.status, s.valor, s.alterado_em);

-- PostgreSQL / SQLite
INSERT INTO pedidos(id, status, valor, alterado_em) VALUES (?, ?, ?, ?)
ON CONFLICT(id) DO UPDATE SET status = excluded.status, valor = excluded.valor,
                              alterado_em = excluded.alterado_em;
~~~

## Os cuidados que a entrevista vai perguntar

- **‹>› ou ‹>=›?** Com ‹>›, linhas gravadas no mesmo instante da marca, mas depois da última leitura, se perdem. Com ‹>=› e upsert (idempotente), você relê algumas linhas e não perde nada. Outra saída é voltar uma margem: ‹marca - 5 minutos›.
- **DELETE na origem** não aparece na marca d'água: a linha simplesmente some. Soluções: exclusão lógica (coluna ‹excluido›), comparar chaves periodicamente ou **CDC**.
- **A coluna é confiável?** Se alguém faz UPDATE direto no banco sem atualizar ‹alterado_em›, a mudança nunca chega. Pergunte ao time do sistema.

## CDC (Change Data Capture)

Em vez de perguntar à tabela o que mudou, lê o **log de transações** do banco (o redo do Oracle, o log do SQL Server). Pega INSERT, UPDATE **e DELETE**, sem carga na tabela. Ferramentas: Debezium (open source, publica no Kafka), Oracle GoldenGate, o CDC nativo do SQL Server, AWS DMS. Você, como DBA, já conhece a parte difícil: o log.
`,
ex:{mode:"py",
enun:R`
Escreva ‹sincronizar(origem, destino)›: recebe duas conexões e faz a carga incremental da tabela ‹pedidos› (‹id›, ‹status›, ‹valor›, ‹alterado_em›).

- marca = maior ‹alterado_em› do destino (se a tabela estiver vazia, use ‹"1900-01-01"›);
- leia da origem as linhas com ‹alterado_em > marca›, **com parâmetro**;
- faça upsert no destino (‹INSERT ... ON CONFLICT(id) DO UPDATE ...›), com commit;
- devolva quantas linhas foram processadas.
`,
start:R`import sqlite3

def sincronizar(origem, destino):
    pass

o = sqlite3.connect("origem.db")
d = sqlite3.connect("dw.db")
print(sincronizar(o, d))
print(d.execute("SELECT * FROM pedidos ORDER BY id").fetchall())
`,
check:R`import sqlite3
o = sqlite3.connect("origem.db"); d = sqlite3.connect("dw.db")
d.execute("DELETE FROM pedidos"); d.executemany("INSERT INTO pedidos VALUES (?, ?, ?, ?)", [(1, "aberto", 100.0, "2026-12-01 08:00"), (2, "pago", 250.0, "2026-12-01 09:00")]); d.commit()
n = sincronizar(o, d)
assert n == 4, f"A primeira sincronização deveria processar 4 linhas (ids 1, 3, 4 e 5), processou {n}."
d2 = sqlite3.connect("dw.db")
assert d2.execute("SELECT * FROM pedidos ORDER BY id").fetchall() == o.execute("SELECT * FROM pedidos ORDER BY id").fetchall(), "Depois da carga, o destino deveria ficar igual à origem. O pedido 1 foi atualizado (e não duplicado)?"
n = sincronizar(o, d)
assert n == 0, f"Sem mudanças na origem, a segunda execução deveria processar 0 linhas, processou {n}."
o.execute("UPDATE pedidos SET status = 'pago', alterado_em = '2026-12-03 08:00' WHERE id = 3"); o.commit()
n = sincronizar(o, d)
assert n == 1 and d2.execute("SELECT status FROM pedidos WHERE id = 3").fetchone()[0] == "pago", "Uma mudança nova na origem (id 3 pago) deveria chegar ao destino na próxima execução."
d.execute("DELETE FROM pedidos"); d.commit()
assert sincronizar(o, d) == 5, "Com o destino vazio, deveria carregar as 5 linhas: use '1900-01-01' quando MAX() devolver None."
`,
sol:R`import sqlite3

def sincronizar(origem, destino):
    marca = destino.execute("SELECT MAX(alterado_em) FROM pedidos").fetchone()[0] or "1900-01-01"
    novos = origem.execute(
        "SELECT id, status, valor, alterado_em FROM pedidos WHERE alterado_em > ?", (marca,)
    ).fetchall()
    with destino:
        destino.executemany("""
            INSERT INTO pedidos(id, status, valor, alterado_em) VALUES (?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET status = excluded.status, valor = excluded.valor,
                                          alterado_em = excluded.alterado_em
        """, novos)
    return len(novos)

o = sqlite3.connect("origem.db")
d = sqlite3.connect("dw.db")
print(sincronizar(o, d))
print(d.execute("SELECT * FROM pedidos ORDER BY id").fetchall())
`,
dica:R`‹marca = destino.execute("SELECT MAX(alterado_em) FROM pedidos").fetchone()[0] or "1900-01-01"›. O upsert do SQLite é ‹INSERT ... ON CONFLICT(id) DO UPDATE SET status = excluded.status, ...›, e ‹excluded› é a linha que tentou entrar.`},
q:[
["O que a carga por marca d'água não enxerga?",["UPDATEs","INSERTs","DELETEs na origem","Linhas novas"],2,"A linha apagada some sem deixar marca. Use exclusão lógica, comparação de chaves ou CDC."],
["Por que usar upsert em vez de INSERT na carga incremental?",["É mais rápido","Linhas alteradas já existem no destino e não podem duplicar","INSERT não funciona","Por estilo"],1,"Atualiza se existe, insere se não."],
["De onde o CDC lê as mudanças?",["Da coluna alterado_em","Do log de transações do banco","De triggers sempre","Do backup"],1,"Por isso captura também os DELETEs, sem pesar na tabela."]
]},

{id:"pl-3",t:"Qualidade de dados: testes que impedem desastre",min:25,tr:["c24"],
body:R`
Pipeline sem teste é pipeline que entrega dado errado em silêncio, e quem descobre é a diretoria, no relatório. Os testes básicos cobrem quase tudo:

| Teste | Pergunta | Exemplo |
| **não nulo** | a chave veio preenchida? | ‹id› nulo |
| **único** | a chave se repete? | pedido duplicado |
| **valores aceitos** | o domínio está certo? | ‹status› fora da lista, tonelada negativa |
| **integridade** | existe na dimensão? | fato com linha inexistente |
| **volume** | chegou a quantidade esperada? | 12 linhas onde sempre chegam 50 mil |
| **frescor** | o dado é de hoje? | a origem parou de atualizar há 3 dias |

Os dois últimos pegam o problema mais comum de todos: a carga "deu certo", mas a origem mandou pouco ou nada.

~~~py
import pandas as pd

df = pd.DataFrame({"id": [1, 2, 2, None], "status": ["pago", "aberto", "aberto", "xyz"],
                   "valor": [100.0, -5.0, 80.0, 10.0]})

print("ids nulos:", df["id"].isna().sum())
print("ids duplicados:", df["id"].dropna().duplicated().sum())
print("status inválidos:", (~df["status"].isin(["aberto", "pago", "cancelado"])).sum())
print("valores negativos:", (df["valor"] < 0).sum())
~~~

## Onde testar e o que fazer quando falha

- **na entrada** (bronze → prata): barra o lixo antes de espalhar;
- **na saída** (ouro): garante o que o consumidor vai ver;
- falha **grave** (chave nula, volume zerado) → para o pipeline e alerta;
- falha **leve** (alguns valores fora) → separa em quarentena, segue e avisa.

Ferramentas: os testes do **dbt** (‹unique›, ‹not_null›, ‹accepted_values›, ‹relationships›), **Great Expectations**, **Soda**, ou funções Python como a do exercício. A ferramenta importa menos que o hábito.

> Volume: compare com a média dos últimos dias, não com um número fixo. "Menos de 50% da média dos últimos 7 dias" se adapta sozinho ao crescimento.
`,
ex:{mode:"py",
enun:R`
Escreva ‹checar(df, hoje)›, que devolve uma **lista** com os códigos dos testes que falharam, na ordem abaixo (lista vazia se tudo passou):

- ‹"nulo"›: alguma linha com ‹id› nulo;
- ‹"duplicado"›: algum ‹id› (não nulo) repetido;
- ‹"negativo"›: alguma ‹toneladas› menor que zero;
- ‹"volume"›: menos de 3 linhas;
- ‹"frescor"›: a maior ‹data› é anterior a ‹hoje› menos 1 dia (dados de ontem ainda valem).

‹df› tem as colunas ‹id›, ‹data› (datetime) e ‹toneladas›; ‹hoje› é um ‹pd.Timestamp›.
`,
start:R`import pandas as pd

def checar(df, hoje):
    falhas = []
    return falhas

ok = pd.DataFrame({"id": [1, 2, 3], "data": pd.to_datetime(["2026-12-01", "2026-12-02", "2026-12-02"]),
                   "toneladas": [812.5, 775.2, 813.9]})
print(checar(ok, pd.Timestamp("2026-12-02")))
`,
check:R`import pandas as pd
h = pd.Timestamp("2026-12-02")
ok = pd.DataFrame({"id": [1, 2, 3], "data": pd.to_datetime(["2026-12-01", "2026-12-02", "2026-12-02"]), "toneladas": [812.5, 775.2, 813.9]})
assert checar(ok, h) == [], f"Um DataFrame correto deveria devolver [], devolveu {checar(ok, h)}."
ontem = ok.assign(data=pd.to_datetime(["2026-11-30", "2026-12-01", "2026-12-01"]))
assert checar(ontem, h) == [], "Dados com a maior data de ontem (2026-12-01) ainda valem: frescor não deveria falhar."
velho = ok.assign(data=pd.to_datetime(["2026-11-28", "2026-11-29", "2026-11-30"]))
assert checar(velho, h) == ["frescor"], f"Maior data 2026-11-30 com hoje 2026-12-02 deveria falhar só frescor; veio {checar(velho, h)}."
ruim = pd.DataFrame({"id": [1, 1, None], "data": pd.to_datetime(["2026-12-02"] * 3), "toneladas": [10.0, -1.0, 5.0]})
assert checar(ruim, h) == ["nulo", "duplicado", "negativo"], f"Esperado ['nulo', 'duplicado', 'negativo'] (nessa ordem), veio {checar(ruim, h)}."
pouco = ok.head(2)
assert checar(pouco, h) == ["volume"], f"Com 2 linhas deveria falhar só volume; veio {checar(pouco, h)}."
nulos_sem_dup = pd.DataFrame({"id": [1, None, None], "data": pd.to_datetime(["2026-12-02"] * 3), "toneladas": [1.0, 2.0, 3.0]})
assert checar(nulos_sem_dup, h) == ["nulo"], "Dois ids nulos não contam como duplicados: confira a duplicidade só entre os ids preenchidos (dropna)."
`,
sol:R`import pandas as pd

def checar(df, hoje):
    falhas = []
    if df["id"].isna().any():
        falhas.append("nulo")
    if df["id"].dropna().duplicated().any():
        falhas.append("duplicado")
    if (df["toneladas"] < 0).any():
        falhas.append("negativo")
    if len(df) < 3:
        falhas.append("volume")
    if df["data"].max() < hoje - pd.Timedelta(days=1):
        falhas.append("frescor")
    return falhas

ok = pd.DataFrame({"id": [1, 2, 3], "data": pd.to_datetime(["2026-12-01", "2026-12-02", "2026-12-02"]),
                   "toneladas": [812.5, 775.2, 813.9]})
print(checar(ok, pd.Timestamp("2026-12-02")))
`,
dica:R`Cada teste é um ‹if› com ‹.any()›: ‹df["id"].isna().any()›, ‹df["id"].dropna().duplicated().any()›, ‹(df["toneladas"] < 0).any()›. Frescor: ‹df["data"].max() < hoje - pd.Timedelta(days=1)›.`},
q:[
["Qual teste pega a origem que parou de mandar dados?",["Não nulo","Único","Frescor","Valores aceitos"],2,"A carga roda sem erro, mas a maior data fica parada."],
["Uma chave nula na entrada da prata deveria:",["Ser ignorada","Parar o pipeline e alertar","Virar zero","Ir para o relatório"],1,"Erro grave: melhor parar do que espalhar dado errado."],
["Como definir o volume mínimo esperado?",["Número fixo para sempre","Comparar com a média dos últimos dias","Não testar volume","Contar as colunas"],1,"Se adapta ao crescimento natural dos dados."]
]},

{id:"pl-4",t:"Orquestração: como o Airflow pensa",min:30,st:["APScheduler"],tr:["c22"],
body:R`
Um agendador dispara scripts em horários. Um **orquestrador** sabe que "a carga do ERP precisa terminar antes da transformação, que precisa terminar antes do painel", tenta de novo quando falha, guarda o histórico de cada execução e permite reprocessar um período. O mais usado é o **Apache Airflow**.

## Os conceitos

- **DAG** (grafo acíclico dirigido): o pipeline inteiro, com tarefas e dependências, sem ciclos.
- **Task**: uma etapa (rodar uma query, um script, um dbt).
- **Operator**: o tipo da tarefa (‹PythonOperator›, ‹BashOperator›, ‹SQLExecuteQueryOperator›…).
- **schedule**: quando roda (‹"@daily"›, ou cron como ‹"0 6 * * *"›).
- **data_interval**: o período de dados que aquela execução processa. Este é o pulo do gato: a execução das 06:00 do dia 3 processa o **dia 2**.
- **retries**: quantas vezes tentar de novo antes de marcar falha.
- **backfill / catchup**: rodar as execuções de datas passadas, por exemplo para carregar o histórico.

~~~pyx
from datetime import datetime, timedelta
from airflow.decorators import dag, task

@dag(schedule="0 6 * * *", start_date=datetime(2026, 12, 1), catchup=False,
     default_args={"retries": 2, "retry_delay": timedelta(minutes=10)})
def carga_producao():

    @task
    def extrair(data_interval_start=None):
        dia = data_interval_start.strftime("%Y-%m-%d")
        ...  # lê do Oracle o dia e grava em Parquet na bronze
        return dia

    @task
    def transformar(dia):
        ...  # bronze -> prata (idempotente: sobrescreve o dia)

    @task
    def testar(dia):
        ...  # testes de qualidade; levanta erro se falhar

    @task
    def publicar(dia):
        ...  # prata -> ouro

    d = extrair()
    t = transformar(d)
    testar(d) >> publicar(d)
    t >> publicar(d)

carga_producao()
~~~

## Ordem de execução

O orquestrador olha as dependências e roda cada tarefa quando todas as anteriores terminaram, em paralelo quando possível. Esse algoritmo se chama **ordenação topológica**, e é o exercício desta aula.

~~~py
dag = {
    "extrair_erp": [],
    "extrair_mes": [],
    "prata": ["extrair_erp", "extrair_mes"],   # depende das duas extrações
    "ouro": ["prata"],
}
for tarefa, deps in dag.items():
    print(f"{tarefa:<12} espera por: {', '.join(deps) or '(nada)'}")
~~~

> Alternativas modernas ao Airflow: **Dagster** (pensa em "ativos de dados" em vez de tarefas) e **Prefect**. Os conceitos (DAG, retries, backfill, idempotência) são os mesmos.
`,
ex:{mode:"py",
enun:R`
Implemente ‹ordem_execucao(dag)›. ‹dag› é um dicionário tarefa → lista das tarefas das quais ela depende. Devolva uma lista com todas as tarefas numa ordem em que cada uma venha **depois** das suas dependências.

Para a resposta ser única: a cada passo, entre as tarefas prontas (todas as dependências já na lista), escolha a de **menor nome em ordem alfabética**. Se houver um ciclo (nenhuma tarefa pronta e ainda faltam tarefas), levante ‹ValueError›.
`,
start:R`def ordem_execucao(dag):
    feitas = []
    # enquanto faltar tarefa:
    #   prontas = tarefas não feitas cujas dependências estão todas em feitas
    #   se não houver prontas -> ciclo
    #   pegue a menor (min) e coloque em feitas
    return feitas


dag = {
    "ouro": ["prata"],
    "prata": ["extrair_erp", "extrair_mes"],
    "extrair_mes": [],
    "extrair_erp": [],
    "testes": ["prata"],
}
print(ordem_execucao(dag))
`,
check:R`d1 = {"ouro": ["prata"], "prata": ["extrair_erp", "extrair_mes"], "extrair_mes": [], "extrair_erp": [], "testes": ["prata"]}
r = ordem_execucao(d1)
assert r == ["extrair_erp", "extrair_mes", "prata", "ouro", "testes"], f"Esperado ['extrair_erp', 'extrair_mes', 'prata', 'ouro', 'testes'], veio {r}."
d2 = {"c": [], "b": ["c"], "a": ["b"]}
assert ordem_execucao(d2) == ["c", "b", "a"], f"Para a <- b <- c, a ordem é ['c', 'b', 'a'], veio {ordem_execucao(d2)}."
assert ordem_execucao({}) == [], "Um DAG vazio devolve lista vazia."
try:
    ordem_execucao({"a": ["b"], "b": ["a"]})
    assert False, "Com ciclo (a depende de b e b de a), a função deveria levantar ValueError."
except ValueError:
    pass
`,
sol:R`def ordem_execucao(dag):
    feitas = []
    while len(feitas) < len(dag):
        prontas = [t for t, deps in dag.items()
                   if t not in feitas and all(d in feitas for d in deps)]
        if not prontas:
            raise ValueError("o DAG tem um ciclo")
        feitas.append(min(prontas))
    return feitas


dag = {
    "ouro": ["prata"],
    "prata": ["extrair_erp", "extrair_mes"],
    "extrair_mes": [],
    "extrair_erp": [],
    "testes": ["prata"],
}
print(ordem_execucao(dag))
`,
dica:R`Um ‹while len(feitas) < len(dag):›. Dentro: ‹prontas = [t for t, deps in dag.items() if t not in feitas and all(d in feitas for d in deps)]›. Sem prontas, ‹raise ValueError(...)›; com prontas, ‹feitas.append(min(prontas))›.`},
q:[
["O que significa o A de DAG?",["Automático","Acíclico: sem ciclos","Assíncrono","Ativo"],1,"Uma tarefa não pode, direta ou indiretamente, depender de si mesma."],
["A execução diária das 06:00 do dia 3, com schedule diário, processa:",["O dia 3","O dia 2 (o intervalo que acabou)","A semana","Tudo"],1,"Cada execução processa o data_interval que terminou."],
["O que é backfill?",["Apagar dados","Rodar execuções de datas passadas","Aumentar a memória","Um tipo de operador"],1,"Por isso as tarefas precisam ser idempotentes e parametrizadas pela data."]
]},

{id:"pl-5",t:"dbt: transformação como código",min:25,st:["Jinja2"],tr:["c23"],
prep:R`import sqlite3 as _sq
_db = _sq.connect(":memory:")
_db.executescript("""
CREATE TABLE raw_producao(dt TEXT, ln TEXT, trn TEXT, ton TEXT);
INSERT INTO raw_producao VALUES
 ('2026-12-03','lf1','A','405.1'),('2026-12-03','lf1','B','388.4'),('2026-12-03','lf2','A','390.6'),
 ('2026-12-03','lf2','B','399.9'),('2026-12-03','rhf','A','0'),('2026-12-03','rhf','B','210.5'),
 ('2026-12-04','lf1','A','420.3'),('2026-12-04','lf1','B','411.9'),('2026-12-04','rhf','A','335.8'),('2026-12-04','rhf','B','329.4');
CREATE VIEW stg_producao AS
 SELECT dt AS data, UPPER(ln) AS linha, trn AS turno, CAST(ton AS REAL) AS toneladas FROM raw_producao;
""")
`,
body:R`
O **dbt** (data build tool) é o jeito moderno de fazer a parte T do ELT. A ideia é simples e poderosa: **cada tabela é um arquivo ‹.sql› com um SELECT**. O dbt cuida do CREATE, da ordem de execução, dos testes e da documentação. Você escreve só o SELECT, com Git, revisão de código e testes, como software.

## Um projeto dbt

~~~txt
models/
  staging/
    _sources.yml           <- de onde vêm os dados brutos
    stg_producao.sql       <- limpa e renomeia (1 para 1 com a origem)
  marts/
    fct_producao_diaria.sql
    schema.yml             <- testes e documentação
~~~

~~~sqlx
-- models/staging/stg_producao.sql
select
    dt                    as data,
    upper(ln)             as linha,
    trn                   as turno,
    cast(ton as decimal)  as toneladas
from {{ source('mes', 'raw_producao') }}
~~~

~~~sqlx
-- models/marts/fct_producao_diaria.sql
{{ config(materialized='table') }}

select data, linha, sum(toneladas) as toneladas
from {{ ref('stg_producao') }}
group by data, linha
~~~

O ‹{{ ref('stg_producao') }}› é Jinja: no lugar, o dbt escreve o nome real da tabela **e** registra a dependência. Com os refs, ele monta o DAG sozinho e roda tudo na ordem certa.

## Materializações

| ‹materialized=› | Vira |
| ‹view› (padrão) | uma view |
| ‹table› | uma tabela recriada a cada execução |
| ‹incremental› | uma tabela em que só entram as linhas novas (MERGE) |
| ‹ephemeral› | uma CTE embutida em quem a usa |

## Testes em YAML

~~~yml
# models/marts/schema.yml
models:
  - name: fct_producao_diaria
    description: Produção total por linha e dia.
    columns:
      - name: linha
        tests:
          - not_null
          - accepted_values:
              values: ['LF1', 'LF2', 'RHF']
~~~

Os comandos do dia a dia: ‹dbt run› (constrói os modelos), ‹dbt test› (roda os testes), ‹dbt build› (os dois, na ordem do DAG) e ‹dbt docs generate› (site com a documentação e o grafo de linhagem).

## Teste aqui: o staging já existe

Nesta aula, a view ‹stg_producao› já foi criada a partir de ‹raw_producao›, como o dbt faria:

~~~sql
SELECT * FROM stg_producao
~~~
`,
ex:{mode:"sql",
enun:R`
Escreva o SELECT do modelo ‹fct_producao_diaria› usando ‹stg_producao› (no dbt seria ‹{{ ref('stg_producao') }}›; aqui, use o nome direto). Uma linha por ‹data› e ‹linha›, com as colunas:

- ‹data›, ‹linha›;
- ‹toneladas›: soma do dia;
- ‹turnos_parados›: quantos turnos tiveram ‹toneladas = 0›.
`,
start:R`select
    data,
    linha,
    ...
from stg_producao
`,
sol:R`select
    data,
    linha,
    sum(toneladas) as toneladas,
    sum(case when toneladas = 0 then 1 else 0 end) as turnos_parados
from stg_producao
group by data, linha
`,
dica:R`‹sum(case when toneladas = 0 then 1 else 0 end) as turnos_parados› e ‹group by data, linha›.`},
q:[
["Em dbt, o que é um modelo?",["Uma tabela criada à mão","Um arquivo .sql com um SELECT","Um diagrama","Um teste"],1,"O dbt transforma o SELECT em view ou tabela."],
["Para que serve o ‹ref()›?",["Comentário","Referenciar outro modelo e registrar a dependência","Criar índice","Chamar Python"],1,"Com os refs, o dbt monta o DAG de execução."],
["Qual comando roda modelos e testes na ordem do DAG?",["dbt run","dbt test","dbt build","dbt docs"],2,"‹build› constrói e testa cada modelo antes de seguir para os dependentes."]
]}
]});

A.push({
id:"lk",t:"Big data e lakehouse",c:"#7ee0c3",fase:"Trilha · fase 4",
aulas:[

{id:"lk-1",t:"Parquet e particionamento",min:25,st:["polars","pyiceberg"],tr:["c04","c30"],
body:R`
## Por coluna, não por linha

CSV e tabelas OLTP guardam **linha por linha**. O **Parquet** guarda **coluna por coluna**. Para a consulta analítica típica (poucas colunas, muitas linhas), isso muda tudo:

- ‹SELECT SUM(toneladas)› lê só a coluna ‹toneladas›, não o arquivo inteiro;
- valores parecidos ficam juntos e **comprimem** muito (5 a 10 vezes menor que o CSV);
- cada bloco guarda **min e max** de cada coluna: o leitor pula blocos que não podem ter o que você filtrou (predicate pushdown);
- os **tipos** vêm junto: data é data, número é número. Acabou o ‹sep=";"› e o ‹decimal=","›.

~~~pyx
import pandas as pd
df = pd.read_csv("producao.csv")
df.to_parquet("producao.parquet")                          # precisa do pyarrow
pd.read_parquet("producao.parquet", columns=["linha", "toneladas"])

import polars as pl
pl.scan_parquet("producao/*.parquet").filter(pl.col("linha") == "LF1").collect()
~~~

## Particionamento

Em vez de um arquivo gigante, separe em **pastas por uma coluna** de filtro frequente, quase sempre a data. É o padrão "hive":

~~~txt
producao/
  ano=2026/mes=11/dia=30/parte-0001.parquet
  ano=2026/mes=12/dia=01/parte-0001.parquet
  ano=2026/mes=12/dia=02/parte-0001.parquet
~~~

A consulta ‹WHERE data = '2026-12-02'› abre **uma** pasta e ignora as outras (partition pruning). Reprocessar um dia vira apagar e regravar uma pasta: idempotência de graça.

~~~pyx
df.to_parquet("producao/", partition_cols=["ano", "mes", "dia"])
~~~

## Os dois erros clássicos

- **partição demais**: particionar por ‹id_cliente› ou por hora em tabela pequena gera milhares de arquivos minúsculos. O problema dos **arquivos pequenos** deixa tudo lento (abrir arquivo custa caro). Mire em arquivos de 100 MB a 1 GB.
- **partição na coluna errada**: se ninguém filtra por ela, não ajuda em nada.

~~~py
particoes = ["ano=2026/mes=11/dia=30", "ano=2026/mes=12/dia=01", "ano=2026/mes=12/dia=02"]
filtro = "ano=2026/mes=12"
print([p for p in particoes if p.startswith(filtro)])    # o que o motor realmente abre
~~~
`,
ex:{mode:"py",
enun:R`
Escreva duas funções do particionamento por data:

- ‹caminho_particao(tabela, data)›: recebe o nome da tabela e uma data em texto ‹"AAAA-MM-DD"› e devolve o caminho ‹"tabela/ano=AAAA/mes=MM/dia=DD"› (mês e dia com 2 dígitos);
- ‹podar(particoes, inicio, fim)›: recebe uma lista de caminhos nesse formato e devolve só os que estão entre ‹inicio› e ‹fim› (inclusive), na mesma ordem.
`,
start:R`def caminho_particao(tabela, data):
    pass

def podar(particoes, inicio, fim):
    pass

print(caminho_particao("producao", "2026-12-02"))
`,
check:R`assert caminho_particao("producao", "2026-12-02") == "producao/ano=2026/mes=12/dia=02", f"Veio {caminho_particao('producao', '2026-12-02')!r}."
assert caminho_particao("bk", "2027-01-05") == "bk/ano=2027/mes=01/dia=05", "Mês e dia precisam de 2 dígitos (01, 05)."
ps = [caminho_particao("p", d) for d in ["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-10"]]
r = podar(ps, "2026-11-30", "2026-12-02")
assert r == ["p/ano=2026/mes=11/dia=30", "p/ano=2026/mes=12/dia=01", "p/ano=2026/mes=12/dia=02"], f"podar deveria devolver as partições de 30/11 a 02/12, veio {r}."
assert podar(ps, "2027-01-01", "2027-01-31") == [], "Sem partições no intervalo, devolva lista vazia."
`,
sol:R`def caminho_particao(tabela, data):
    ano, mes, dia = data.split("-")
    return f"{tabela}/ano={ano}/mes={mes}/dia={dia}"

def data_da_particao(caminho):
    partes = dict(p.split("=") for p in caminho.split("/") if "=" in p)
    return f"{partes['ano']}-{partes['mes']}-{partes['dia']}"

def podar(particoes, inicio, fim):
    return [p for p in particoes if inicio <= data_da_particao(p) <= fim]

print(caminho_particao("producao", "2026-12-02"))
`,
dica:R`‹ano, mes, dia = data.split("-")›. Para podar, reconstrua a data de cada caminho (pegue os pedaços com ‹=›) e compare como texto: ‹inicio <= d <= fim› funciona porque o formato é AAAA-MM-DD.`},
q:[
["Por que o Parquet é mais rápido para análise?",["É texto","Guarda por coluna, comprime e tem estatísticas por bloco","Não tem tipos","Usa índice B-tree"],1,"Lê só as colunas e os blocos necessários."],
["O que é partition pruning?",["Apagar partições antigas","Ler só as pastas que podem ter os dados do filtro","Comprimir arquivos","Juntar arquivos"],1,"O filtro na coluna de partição elimina pastas inteiras."],
["Qual o risco de particionar demais?",["Nenhum","Muitos arquivos pequenos, o que deixa as leituras lentas","Perder dados","Ficar sem compressão"],1,"Abrir arquivo é caro; mire em arquivos grandes."]
]},

{id:"lk-2",t:"Iceberg: tabela de verdade sobre arquivos",min:25,st:["pyiceberg","trino"],tr:["c31"],
body:R`
Uma pasta de Parquet não é uma tabela: dois processos gravando ao mesmo tempo se atropelam, um leitor pode ver metade de uma carga, e mudar uma coluna exige regravar tudo. Os **table formats** (Apache **Iceberg**, Delta Lake, Hudi) resolvem isso com uma camada de **metadados** por cima dos arquivos.

## Como funciona

Cada gravação cria um **snapshot**: uma foto que lista exatamente quais arquivos fazem parte da tabela naquele momento. O ponteiro do catálogo troca de snapshot de forma atômica. Daí saem os superpoderes:

- **transações ACID**: o leitor vê o snapshot antigo inteiro ou o novo inteiro, nunca metade;
- **time travel**: consultar a tabela como ela estava ontem;
- **rollback**: voltar para um snapshot anterior depois de uma carga ruim;
- **evolução de schema**: adicionar, renomear ou remover coluna sem regravar os dados;
- **particionamento oculto**: você particiona por ‹day(data)› e quem consulta filtra pela própria ‹data›, sem saber das pastas;
- **MERGE, UPDATE e DELETE** em arquivos imutáveis (com arquivos de delete, que depois são compactados).

## No Trino

~~~sqlx
-- criar, com partição oculta por dia
CREATE TABLE iceberg.prata.producao (
    data date, linha varchar, turno varchar, toneladas double
) WITH (partitioning = ARRAY['day(data)']);

-- os snapshots da tabela
SELECT snapshot_id, committed_at, operation
FROM iceberg.prata."producao$snapshots" ORDER BY committed_at;

-- time travel
SELECT SUM(toneladas) FROM iceberg.prata.producao
FOR TIMESTAMP AS OF TIMESTAMP '2026-12-01 23:00:00 America/Sao_Paulo';

-- voltar no tempo depois de uma carga errada
CALL iceberg.system.rollback_to_snapshot('prata', 'producao', 8954597067493422955);

-- manutenção: juntar arquivos pequenos e limpar snapshots velhos
ALTER TABLE iceberg.prata.producao EXECUTE optimize;
ALTER TABLE iceberg.prata.producao EXECUTE expire_snapshots(retention_threshold => '7d');
~~~

## No Python, sem passar pelo Trino

~~~pyx
from pyiceberg.catalog import load_catalog

cat = load_catalog("lake")
t = cat.load_table("prata.producao")
print(t.schema())
print([s.snapshot_id for s in t.snapshots()])
df = t.scan(row_filter="linha = 'LF1'", selected_fields=("data", "toneladas")).to_pandas()
~~~

> Snapshots antigos guardam arquivos antigos: sem o ‹expire_snapshots› periódico, o armazenamento só cresce. É a "rotina de DBA" do lakehouse, e você já sabe pensar nisso.
`,
faca:[
"No seu mini-datalake, listar os snapshots de uma tabela com ‹SELECT * FROM \"tabela$snapshots\"›",
"Fazer uma consulta com ‹FOR TIMESTAMP AS OF› numa data anterior à última carga e comparar a contagem com a atual",
"Adicionar uma coluna com ‹ALTER TABLE ... ADD COLUMN› e conferir que os dados antigos continuam legíveis (com a coluna nula)",
"Rodar ‹EXECUTE optimize› numa tabela com muitos arquivos e comparar ‹SELECT COUNT(*) FROM \"tabela$files\"› antes e depois"
],
q:[
["O que é um snapshot no Iceberg?",["Um backup completo","A lista exata de arquivos que formam a tabela num momento","Uma view","Um índice"],1,"Cada gravação cria um; o catálogo aponta para o atual."],
["Como o Iceberg garante que um leitor não veja metade de uma carga?",["Bloqueando a tabela","Trocando o snapshot atual de forma atômica","Copiando a tabela","Não garante"],1,"Leitores veem o snapshot antigo inteiro até o novo ser publicado."],
["Por que rodar ‹expire_snapshots›?",["Para apagar a tabela","Para liberar os arquivos que só snapshots antigos usam","Para criar partições","Para acelerar o INSERT"],1,"Sem isso, o armazenamento cresce para sempre."]
]},

{id:"lk-3",t:"Spark: processamento distribuído",min:30,tr:["c32"],
body:R`
Quando o dado não cabe numa máquina (ou cabe, mas levaria horas), o **Apache Spark** divide o trabalho entre vários computadores. Você escreve com DataFrames (o PySpark) ou SQL, e ele distribui.

## Arquitetura em 30 segundos

- **driver**: o seu programa; monta o plano e coordena;
- **executors**: os processos que fazem o trabalho, em várias máquinas;
- **partições**: o DataFrame é cortado em pedaços; cada pedaço é processado por um núcleo de um executor.

## Preguiçoso: transformações x ações

Como no polars ‹scan›, o Spark não executa nada até você pedir um resultado. Ele vai anotando as **transformações** num plano e, na **ação**, otimiza o plano inteiro e roda.

| Transformações (preguiçosas) | Ações (disparam a execução) |
| ‹select›, ‹filter›/‹where›, ‹withColumn› | ‹show()›, ‹count()›, ‹collect()› |
| ‹groupBy().agg()›, ‹join›, ‹orderBy› | ‹write...save()›, ‹toPandas()› |

~~~pyx
from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.appName("producao").getOrCreate()

df = spark.read.parquet("s3://lake/prata/producao/")          # nada lido ainda
resumo = (df.where(F.col("data") >= "2026-12-01")
            .groupBy("linha")
            .agg(F.sum("toneladas").alias("total")))           # ainda nada
resumo.show()                                                   # agora roda

resumo.write.mode("overwrite").parquet("s3://lake/ouro/producao_linha/")
~~~

## Shuffle: o que deixa o Spark lento

‹filter› e ‹withColumn› rodam em cada partição, sem conversa entre máquinas (**narrow**). Já ‹groupBy›, ‹join› e ‹orderBy› precisam **reembaralhar** os dados pela rede, para juntar as linhas da mesma chave na mesma máquina: é o **shuffle** (**wide**). Otimizar Spark é, quase sempre, reduzir shuffle:

- filtre e selecione colunas **antes** do join;
- tabela pequena com tabela grande: **broadcast join** (‹F.broadcast(dim)›) manda a pequena inteira para cada máquina e evita o shuffle da grande;
- cuidado com **chave desbalanceada** (skew): uma chave com 90% das linhas deixa um executor sozinho trabalhando.

~~~pyx
fato.join(F.broadcast(dim_linha), "sk_linha")      # dimensão pequena vai para todos
df.explain()                                        # mostra o plano (procure Exchange = shuffle)
~~~

## Quando NÃO usar Spark

Até algumas dezenas de GB, **polars** ou **DuckDB** numa máquina só costumam ser mais rápidos e muito mais simples. Spark vale quando o volume ou a infraestrutura (Databricks, EMR, Glue) pedem.

> Para praticar sem instalar nada: Google Colab com ‹!pip install pyspark›. O curso da DSA tem os notebooks; troque o ‹findspark› pelo pip.
`,
faca:[
"Abrir um notebook no Google Colab e rodar ‹!pip install pyspark› e ‹SparkSession.builder.getOrCreate()›",
"Ler um CSV ou Parquet de exemplo, fazer um ‹groupBy().agg()› e ver o resultado com ‹show()›",
"Rodar ‹explain()› num join e achar o ‹Exchange› (shuffle) no plano; repetir com ‹F.broadcast()› e comparar",
"Refazer no PySpark uma consulta do laboratório SQL → DataFrame do mapa"
],
q:[
["Qual destas é uma ação no Spark?",["filter","withColumn","count","groupBy"],2,"Ações disparam a execução; as outras só montam o plano."],
["O que é shuffle?",["Ordenar colunas","Redistribuir dados entre máquinas pela rede, por chave","Comprimir arquivos","Um tipo de join"],1,"É a operação mais cara: groupBy, join e orderBy causam shuffle."],
["Quando usar broadcast join?",["Duas tabelas enormes","Uma tabela pequena com uma grande","Nunca","Só com CSV"],1,"A pequena vai inteira para cada executor e a grande não precisa ser reembaralhada."]
]},

{id:"lk-4",t:"Motores SQL de lake e streaming",min:20,st:["trino"],tr:["c33","c34"],
body:R`
## Motores SQL sobre o lake

O lake separa **armazenamento** (arquivos no S3, ADLS ou MinIO/RustFS) de **processamento** (o motor que lê). Os principais motores:

| Motor | Onde | Modelo de custo |
| **Trino** (ex-Presto) | você instala (ou Starburst) | as máquinas que você mantém ligadas |
| **Amazon Athena** | AWS, é Trino gerenciado | por TB lido em cada consulta |
| **Spark SQL** | Databricks, EMR, Glue | por cluster/tempo |
| **BigQuery**, **Snowflake** | nuvem | por dado lido ou por tempo de warehouse |
| **DuckDB** | na sua máquina | grátis; ótimo até centenas de GB |

No modelo "por dado lido", **tudo da aula de Parquet vira dinheiro**: ‹SELECT *› numa tabela de 2 TB custa caro; selecionar 3 colunas e filtrar pela partição custa centavos. O Trino ainda consulta várias fontes na mesma query (Iceberg, Oracle, SQL Server, PostgreSQL), o que ajuda muito na transição.

~~~sqlx
-- um JOIN entre o lake e o Oracle de produção, numa consulta só
SELECT p.linha, SUM(p.toneladas) AS t, MAX(o.descricao) AS descricao
FROM iceberg.ouro.producao p
JOIN oracle.mes.linhas o ON o.codigo = p.linha
WHERE p.data >= DATE '2026-12-01'
GROUP BY p.linha;
~~~

## Streaming: dados que não param

Até aqui, tudo foi **lote**: roda de hora em hora ou de noite. **Streaming** processa cada evento assim que ele acontece (sensores, cliques, pagamentos). O componente central é o **Apache Kafka**: um log distribuído onde produtores escrevem eventos e consumidores leem, cada um no seu ritmo.

- **tópico**: uma fila nomeada de eventos (‹sensores.temperatura›);
- **partição**: o tópico é dividido para escalar; a ordem só é garantida dentro de uma partição;
- **offset**: a posição de leitura de cada consumidor; dá para reler do começo;
- **grupo de consumidores**: divide as partições entre várias instâncias.

## Garantias de entrega

| Garantia | Pode perder? | Pode duplicar? |
| at-most-once | sim | não |
| at-least-once (a mais comum) | não | sim |
| exactly-once | não | não (custa mais) |

Com at-least-once, o consumidor precisa ser **idempotente** (upsert por chave do evento). Viu como tudo volta para a mesma ideia?

> Antes de propor streaming, pergunte: "alguém age em menos de 1 minuto com esse dado?". Se a resposta for não, lote a cada 15 minutos resolve, com uma fração da complexidade.
`,
faca:[
"No Trino do seu lake, rodar ‹EXPLAIN ANALYZE› numa consulta com e sem filtro de partição e comparar os dados lidos",
"Instalar o DuckDB (‹pip install duckdb›) e consultar um arquivo Parquet direto: ‹duckdb.sql(\"SELECT ... FROM 'arquivo.parquet'\")›",
"Subir um Kafka com docker compose (imagem oficial, modo KRaft), criar um tópico e produzir/consumir mensagens pelo terminal"
],
q:[
["No Athena, o que mais reduz o custo de uma consulta?",["Usar ORDER BY","Selecionar só as colunas necessárias e filtrar pela partição","Usar SELECT *","Rodar de madrugada"],1,"O custo é pelo volume lido."],
["No Kafka, a ordem dos eventos é garantida:",["No tópico inteiro","Dentro de cada partição","Nunca","Só com um consumidor"],1,"Eventos da mesma chave vão para a mesma partição e mantêm a ordem."],
["Com entrega at-least-once, o consumidor deve ser:",["Rápido","Idempotente","Síncrono","Único"],1,"Mensagens podem chegar repetidas; o efeito tem de ser o mesmo."]
]}
]});
}
