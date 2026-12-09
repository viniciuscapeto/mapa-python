{
const R=String.raw;
const A=window.AULAS=window.AULAS||[];
/* arquivos Parquet de verdade no disco virtual: producao.parquet e lake/producao/data=AAAA-MM-DD/ */
const PQ=R`import pyarrow as _pa, pyarrow.parquet as _pq
_ton = [410.5, 402.0, 398.2, 415.7, 405.1, 388.4, 420.3, 411.9,
        380.0, 395.2, 401.3, 377.8, 390.6, 399.9, 372.4, 385.0,
        330.2, 325.0, 318.7, 340.1, 0.0, 210.5, 335.8, 329.4]
_linhas = [l for l in ("LF1", "LF2", "RHF") for _ in range(8)]
_datas = [f"2026-12-0{d}" for _ in range(3) for d in (1, 1, 2, 2, 3, 3, 4, 4)]
_turnos = ["A", "B"] * 12
_tab = _pa.table({"data": _datas, "linha": _linhas, "turno": _turnos, "toneladas": _ton})
_pq.write_table(_tab, "producao.parquet")
_pq.write_to_dataset(_tab, "lake/producao", partition_cols=["data"])
`;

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
["O que é uma carga idempotente?",["Uma carga que só traz as linhas novas","Uma carga que nunca falha","Rodar várias vezes dá o mesmo resultado que rodar uma","Uma carga que roda numa única transação"],2,"É o que permite reprocessar sem medo. Incremental e transacional ajudam, mas não garantem isso sozinhas."],
["No ELT, onde acontece a transformação?",["Num servidor de ETL, antes de carregar","Na origem, numa view","Na ferramenta de BI","Dentro do destino, depois de carregar"],3,"Carrega o bruto e transforma com o motor do destino (warehouse ou lakehouse)."],
["Por que a data processada deve ser parâmetro e não ‹now()›?",["Porque ‹now()› devolve a hora em UTC","Porque ‹now()› muda durante a execução","Para a carga rodar mais rápido","Para reprocessar um dia antigo e obter o mesmo resultado"],3,"A carga fica determinística: a mesma data de entrada gera sempre a mesma saída."]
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
["O que a carga por marca d'água não enxerga?",["UPDATEs","DELETEs na origem","INSERTs","Linhas novas"],1,"A linha apagada some sem deixar marca. Use exclusão lógica, comparação de chaves ou CDC."],
["Por que usar upsert em vez de INSERT na carga incremental?",["Porque linhas alteradas já existem no destino e não podem duplicar","Porque o upsert é mais rápido que o INSERT","Porque o INSERT não respeita a marca d'água","Porque o upsert também captura os DELETEs"],0,"Atualiza se existe, insere se não. DELETEs continuam invisíveis para a marca d'água."],
["De onde o CDC lê as mudanças?",["Do log de transações do banco","Da coluna ‹alterado_em›","De triggers que gravam numa tabela de auditoria","De uma comparação diária entre origem e destino"],0,"Por isso captura também os DELETEs, sem pesar na tabela. Triggers são uma alternativa antiga e mais pesada."]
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
["Uma chave nula na entrada da prata deveria:",["Ser descartada em silêncio","Ganhar uma chave gerada na hora","Parar o pipeline e alertar","Seguir e ser corrigida no ouro"],2,"Erro grave: melhor parar do que espalhar dado errado. Descartar em silêncio esconde o problema."],
["Como definir o volume mínimo esperado?",["Comparar com a média dos últimos dias","Um número fixo, combinado com a área de negócio","Exigir pelo menos uma linha","Usar o volume do mesmo dia do ano passado"],0,"Se adapta ao crescimento natural dos dados. Número fixo envelhece e 'pelo menos uma linha' deixa passar quase tudo."]
]},

{id:"pl-4",t:"Orquestração: como o Airflow pensa",min:30,st:["APScheduler"],tr:["c22"],
body:R`
Um agendador dispara scripts em horários. Um **orquestrador** sabe que "a carga do ERP precisa terminar antes da transformação, que precisa terminar antes do painel", tenta de novo quando falha, guarda o histórico de cada execução e permite reprocessar um período. O mais usado é o **Apache Airflow**.

## Os conceitos

- **DAG** (grafo acíclico dirigido): o pipeline inteiro, com tarefas e dependências, sem ciclos.
- **Task**: uma etapa (rodar uma query, um script, um dbt).
- **Operator**: o tipo da tarefa (‹PythonOperator›, ‹BashOperator›, ‹SQLExecuteQueryOperator›…).
- **schedule**: quando roda (‹"@daily"›, ou cron como ‹"0 6 * * *"›).
- **logical_date**: a data "de referência" de cada execução. Este é o pulo do gato: a carga diária das 06:00 do dia 3 deve processar o **dia 2**, que já fechou. No Airflow 3 (o atual), uma execução agendada por cron tem ‹logical_date› igual ao próprio horário do disparo, então o "dia anterior" é calculado de forma explícita, como no exemplo abaixo. (No Airflow 2 isso vinha embutido no ‹data_interval_start›; você ainda vai ver esse estilo em código antigo.)
- **retries**: quantas vezes tentar de novo antes de marcar falha.
- **backfill / catchup**: rodar as execuções de datas passadas, por exemplo para carregar o histórico.

~~~pyx
from datetime import datetime, timedelta
from airflow.sdk import dag, task      # Airflow 3 (no 2 era airflow.decorators)

@dag(schedule="0 6 * * *", start_date=datetime(2026, 12, 1), catchup=False,
     default_args={"retries": 2, "retry_delay": timedelta(minutes=10)})
def carga_producao():

    @task
    def extrair(logical_date=None):
        dia = (logical_date - timedelta(days=1)).strftime("%Y-%m-%d")   # o dia que fechou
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
    ok = testar(d)
    p = publicar(d)
    t >> ok >> p        # só testa depois de transformar, e só publica se os testes passarem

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
["O que significa o A de DAG?",["Acíclico: sem ciclos","Assíncrono: as tarefas rodam em paralelo","Automático: roda sem intervenção","Agendado: tem horário fixo"],0,"Uma tarefa não pode, direta ou indiretamente, depender de si mesma."],
["Uma carga diária que roda às 06:00 do dia 3 deve processar:",["O dia 3, que ainda está acontecendo","As últimas 24 horas, das 06:00 do dia 2 às 06:00 do dia 3","O dia 2, que já fechou","O dia 2 e o dia 3 até agora"],2,"O dia corrente ainda está incompleto; a carga processa o período que terminou. No Airflow 3 você calcula esse dia a partir do logical_date."],
["O que é backfill?",["Reexecutar só as tarefas que falharam hoje","Preencher valores nulos com o anterior","Carregar a tabela inteira de novo, de uma vez","Rodar execuções de datas passadas"],3,"Por isso as tarefas precisam ser idempotentes e parametrizadas pela data."]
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
        data_tests:          # nas versões antigas do dbt era "tests:"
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
["Em dbt, o que é um modelo?",["Uma tabela criada à mão no warehouse","Um arquivo .sql com um SELECT","Um arquivo .yml que descreve uma tabela","Uma macro Jinja reutilizável"],1,"O dbt transforma o SELECT em view ou tabela. O .yml descreve e testa; macros são funções."],
["Para que serve o ‹ref()›?",["Referenciar outro modelo e registrar a dependência","Apontar para uma tabela da origem","Reaproveitar um trecho de SQL","Fixar o schema onde o modelo é criado"],0,"Com os refs, o dbt monta o DAG de execução. Tabela de origem é ‹source()›."],
["Qual comando roda modelos e testes na ordem do DAG?",["dbt run","dbt build","dbt test","dbt compile"],1,"‹build› constrói e testa cada modelo antes de seguir para os dependentes."]
]},

{id:"pl-6",t:"Retries e backoff: falhar bem",min:25,st:["requests","APScheduler"],tr:["c22"],
body:R`
Em produção, falhas **passageiras** são rotina: o banco reiniciou, a rede piscou, a API devolveu 503 por um minuto. Um pipeline maduro distingue dois tipos de erro:

| Tipo | Exemplos | O que fazer |
| **transitório** | timeout, conexão recusada, 429/503, deadlock | tentar de novo, esperando um pouco |
| **permanente** | senha errada, tabela não existe, dado inválido, bug | falhar na hora e avisar: tentar de novo só atrasa |

## Backoff exponencial

Tentar de novo **imediatamente** costuma dar o mesmo erro e ainda piora a situação (centenas de clientes martelando um serviço que está voltando). O padrão é esperar cada vez mais: 1 s, 2 s, 4 s, 8 s… e, de preferência, com um pouco de aleatoriedade (**jitter**) para os clientes não voltarem todos juntos.

~~~py
import random

base, fator = 1.0, 2.0
for tentativa in range(5):
    espera = base * fator ** tentativa
    com_jitter = random.uniform(0, espera)       # "full jitter"
    print(f"tentativa {tentativa + 1}: espera até {espera:.0f} s (sorteado: {com_jitter:.1f} s)")
~~~

## Um retry na mão

~~~py
import time

class Transitorio(Exception):
    pass

chamadas = {"n": 0}
def coletar():
    chamadas["n"] += 1
    if chamadas["n"] < 3:
        raise Transitorio(f"timeout na tentativa {chamadas['n']}")
    return "dados ok"

for tentativa in range(1, 5):
    try:
        print(coletar())
        break
    except Transitorio as e:
        print("falhou:", e, "| tentando de novo")
        time.sleep(0.1 * 2 ** tentativa)      # curto só para o exemplo
~~~

Na vida real, use uma biblioteca: o **tenacity** (‹@retry(stop=stop_after_attempt(5), wait=wait_exponential(max=60), retry=retry_if_exception_type(TimeoutError))›), ou os ‹retries› e ‹retry_exponential_backoff=True› das tasks do Airflow.

## Retry só é seguro se a tarefa for idempotente

Se a carga falhou **depois** de gravar metade, tentar de novo duplica, a não ser que ela seja idempotente (aula de idempotência). Retry e idempotência andam juntos, sempre.

> Depois da última tentativa, **deixe o erro subir**. Engolir a exceção ("tentei 3 vezes, deixa pra lá") faz o pipeline aparecer verde com dado faltando.
`,
ex:{mode:"py",
enun:R`
Escreva ‹com_retry(func, tentativas=3, espera=1.0, fator=2.0, erros=(ConnectionError, TimeoutError), dormir=time.sleep)›:

- chama ‹func()› e devolve o resultado se der certo;
- se ‹func› levantar um erro **da lista** ‹erros›, chama ‹dormir(segundos)› e tenta de novo; a espera da 1ª nova tentativa é ‹espera›, depois multiplica por ‹fator› (1, 2, 4…);
- se acabar as tentativas, **relança** o último erro (sem dormir depois da última);
- qualquer outro erro sobe **na hora**, sem tentar de novo.

O parâmetro ‹dormir› existe para o teste não esperar de verdade.
`,
start:R`import time

def com_retry(func, tentativas=3, espera=1.0, fator=2.0,
              erros=(ConnectionError, TimeoutError), dormir=time.sleep):
    pass


# teste rápido: falha 2 vezes e depois funciona
estado = {"n": 0}
def instavel():
    estado["n"] += 1
    if estado["n"] < 3:
        raise ConnectionError("banco fora")
    return "ok"

esperas = []
print(com_retry(instavel, dormir=esperas.append), esperas)
`,
check:R`def fabrica(falhas, erro=ConnectionError):
    st = {"n": 0}
    def f():
        st["n"] += 1
        if st["n"] <= falhas:
            raise erro("falha")
        return "ok"
    return f, st
f, st = fabrica(2); dorm = []
assert com_retry(f, dormir=dorm.append) == "ok", "Depois de 2 falhas, a 3ª tentativa deveria devolver 'ok'."
assert dorm == [1.0, 2.0], f"As esperas deveriam ser [1.0, 2.0]; foram {dorm}."
f, st = fabrica(0); dorm = []
assert com_retry(f, dormir=dorm.append) == "ok" and dorm == [], "Sem falha, não deve dormir."
f, st = fabrica(5); dorm = []
try:
    com_retry(f, tentativas=3, dormir=dorm.append)
    assert False, "Com 3 tentativas falhando, o erro deveria ser relançado."
except ConnectionError:
    pass
assert st["n"] == 3, f"Deveria tentar exatamente 3 vezes; tentou {st['n']}."
assert dorm == [1.0, 2.0], f"Não durma depois da última tentativa: esperado [1.0, 2.0], foi {dorm}."
f, st = fabrica(5, ValueError); dorm = []
try:
    com_retry(f, dormir=dorm.append)
    assert False, "ValueError não está na lista de erros: deveria subir na hora."
except ValueError:
    pass
assert st["n"] == 1 and dorm == [], "Erro permanente (fora da lista) não pode ser tentado de novo."
f, st = fabrica(3, TimeoutError); dorm = []
assert com_retry(f, tentativas=4, espera=0.5, fator=3, dormir=dorm.append) == "ok" and dorm == [0.5, 1.5, 4.5], f"Com espera=0.5 e fator=3, as esperas seriam [0.5, 1.5, 4.5]; foram {dorm}."
`,
sol:R`import time

def com_retry(func, tentativas=3, espera=1.0, fator=2.0,
              erros=(ConnectionError, TimeoutError), dormir=time.sleep):
    for i in range(tentativas):
        try:
            return func()
        except erros:
            if i == tentativas - 1:
                raise                       # acabaram as tentativas
            dormir(espera * fator ** i)


estado = {"n": 0}
def instavel():
    estado["n"] += 1
    if estado["n"] < 3:
        raise ConnectionError("banco fora")
    return "ok"

esperas = []
print(com_retry(instavel, dormir=esperas.append), esperas)
`,
dica:R`‹for i in range(tentativas):› com ‹try: return func()› e ‹except erros:›. Dentro do except: se ‹i == tentativas - 1›, ‹raise›; senão, ‹dormir(espera * fator ** i)›. Erros fora da tupla nem entram no except.`},
q:[
["Qual destes erros vale tentar de novo?",["Senha inválida","Tabela não existe","Divisão por zero","Timeout de conexão"],3,"Erros transitórios passam sozinhos; os permanentes, não."],
["Para que serve o jitter?",["Aumentar o tempo de espera a cada tentativa","Limitar o número de tentativas","Cancelar a tentativa se demorar demais","Evitar que todos os clientes tentem de novo no mesmo instante"],3,"Espalha as novas tentativas no tempo. Aumentar a espera é o backoff exponencial."],
["O que fazer depois da última tentativa falhar?",["Registrar no log e seguir com o resto do pipeline","Gravar o lote vazio para não travar o painel","Deixar o erro subir para o orquestrador marcar falha","Tentar de novo com espera maior até dar certo"],2,"Pipeline verde com dado faltando é pior que vermelho."]
]},

{id:"pl-7",t:"Observabilidade: o pipeline que avisa antes",min:25,tr:["c24"],
body:R`
"Rodou sem erro" não é o mesmo que "deu certo". O job pode terminar verde trazendo 12 linhas em vez de 50 mil, ou levar 3 horas em vez de 20 minutos. **Observabilidade de dados** é registrar números de cada execução e comparar com o normal, para o alerta chegar **antes** de alguém reclamar do relatório.

## O que registrar em toda execução

| Métrica | Pergunta que responde |
| início, fim, **duração** | está ficando lento? |
| **linhas** lidas e gravadas | chegou o volume normal? |
| maior data / maior ‹alterado_em› | o dado está fresco? |
| resultado dos testes de qualidade | o dado está certo? |
| status e mensagem de erro | o que falhou? |

Guarde numa tabela ‹execucoes(pipeline, inicio, fim, linhas, status, ...)›: é o seu ‹msdb.dbo.backupset› dos pipelines.

## Comparar com o normal, não com número fixo

Um limite fixo ("menos de 1000 linhas é erro") envelhece mal. Compare com a **mediana** das últimas execuções: ela não é distorcida por um dia atípico, como a média seria.

~~~py
from statistics import median, mean

linhas = [50120, 49870, 51200, 50500, 2000, 50900, 49700]   # um dia ruim no meio
print("média  :", round(mean(linhas)))
print("mediana:", median(linhas))
hoje = 18000
print(f"hoje = {hoje / median(linhas):.0%} do normal")
~~~

## Os sinais que mais pegam problema

- **volume** abaixo de uma fração da mediana (ou zero);
- **duração** muito acima da mediana (bloqueio, plano de execução ruim, volume dobrado);
- **frescor**: a última data não andou;
- **taxa de falha** de testes subindo.

## Alerta que funciona

- vai para onde as pessoas olham (Teams, e-mail do time), com **o que** falhou, **quanto** e um link;
- tem dono: cada pipeline com um responsável;
- é raro: alerta que dispara todo dia é ignorado no terceiro. Ajuste os limites até só tocar quando importa.

> Ferramentas: Airflow (callbacks ‹on_failure_callback› e SLAs), Grafana sobre a tabela de execuções, e os testes do dbt com ‹store_failures›. Como DBA, você já conhece o padrão: é o mesmo de monitorar jobs do Agent e crescimento de base.
`,
ex:{mode:"py",
enun:R`
Escreva ‹alertas(historico, ultimas=7)›. ‹historico› é uma lista de dicionários ‹{"dia", "linhas", "duracao_s"}› em ordem cronológica; o **último** item é a execução de hoje. Compare hoje com a **mediana** das ‹ultimas› execuções anteriores (ou de todas as anteriores, se houver menos) e devolva uma lista com, nesta ordem:

- ‹"sem dados"› se hoje ‹linhas == 0›; senão ‹"volume baixo"› se ‹linhas› for menor que 50% da mediana;
- ‹"lento"› se ‹duracao_s› for maior que 2 vezes a mediana das durações.

Sem execuções anteriores, devolva ‹[]›.
`,
start:R`from statistics import median

def alertas(historico, ultimas=7):
    pass

h = [{"dia": f"12-{d:02d}", "linhas": 50000 + d * 100, "duracao_s": 600 + d * 5} for d in range(1, 10)]
h.append({"dia": "12-10", "linhas": 21000, "duracao_s": 1500})
print(alertas(h))
`,
check:R`base = [{"dia": f"12-{d:02d}", "linhas": 50000 + d * 100, "duracao_s": 600 + d * 5} for d in range(1, 10)]
def com(hoje):
    return base + [hoje]
assert alertas(com({"dia": "x", "linhas": 50500, "duracao_s": 640})) == [], "Um dia normal não deve gerar alerta."
assert alertas(com({"dia": "x", "linhas": 21000, "duracao_s": 1500})) == ["volume baixo", "lento"], f"21000 linhas (< 50% de ~50600) e 1500 s (> 2 x ~630) deveriam dar ['volume baixo', 'lento']; veio {alertas(com({'dia': 'x', 'linhas': 21000, 'duracao_s': 1500}))}."
assert alertas(com({"dia": "x", "linhas": 0, "duracao_s": 30})) == ["sem dados"], "Com 0 linhas, o alerta é só 'sem dados' (não 'volume baixo')."
assert alertas([{"dia": "1", "linhas": 10, "duracao_s": 5}]) == [], "Sem execuções anteriores, devolva []."
h = [{"dia": str(i), "linhas": 1000 if i < 5 else 100, "duracao_s": 10} for i in range(12)] + [{"dia": "hoje", "linhas": 90, "duracao_s": 10}]
assert alertas(h, ultimas=7) == [], "Use só as últimas 7 execuções anteriores: o volume normal recente é 100, então 90 não é volume baixo."
`,
sol:R`from statistics import median

def alertas(historico, ultimas=7):
    if len(historico) < 2:
        return []
    hoje = historico[-1]
    antes = historico[:-1][-ultimas:]
    med_linhas = median(h["linhas"] for h in antes)
    med_dur = median(h["duracao_s"] for h in antes)
    saida = []
    if hoje["linhas"] == 0:
        saida.append("sem dados")
    elif hoje["linhas"] < 0.5 * med_linhas:
        saida.append("volume baixo")
    if hoje["duracao_s"] > 2 * med_dur:
        saida.append("lento")
    return saida

h = [{"dia": f"12-{d:02d}", "linhas": 50000 + d * 100, "duracao_s": 600 + d * 5} for d in range(1, 10)]
h.append({"dia": "12-10", "linhas": 21000, "duracao_s": 1500})
print(alertas(h))
`,
dica:R`‹hoje = historico[-1]› e ‹antes = historico[:-1][-ultimas:]›. Calcule ‹median(h["linhas"] for h in antes)› e o mesmo para a duração. Use ‹if / elif› para "sem dados" e "volume baixo", e um ‹if› separado para "lento".`},
q:[
["Por que comparar com a mediana e não com a média?",["A mediana é mais fácil de calcular em SQL","Um dia atípico distorce a média, mas pouco a mediana","A média ignora os fins de semana","A mediana acompanha melhor o crescimento"],1,"A mediana é robusta a outliers."],
["O job terminou sem erro, mas trouxe 1% do volume normal. O pipeline deu certo?",["Não: é um problema de dados que precisa de alerta","Sim: o status técnico é o que importa","Sim, se o próximo dia vier normal","Só dá para saber olhando o log"],0,"Status técnico não garante o dado."],
["O que torna um alerta útil?",["Ser raro, ter dono e dizer o que e quanto","Disparar a cada execução, para mostrar que está vivo","Ir para o canal do time inteiro","Ter vários níveis de severidade"],0,"Alerta frequente vira ruído e é ignorado."]
]},

{id:"pl-8",t:"dbt a fundo: incremental e snapshots",min:25,st:["Jinja2"],tr:["c23"],
prep:R`import sqlite3 as _sq
_db = _sq.connect(":memory:")
_db.executescript("""
CREATE TABLE fct_pedidos(id INTEGER PRIMARY KEY, status TEXT, valor REAL, atualizado_em TEXT);
INSERT INTO fct_pedidos VALUES (1,'aberto',100.0,'2026-12-01 08:00'),(2,'pago',250.0,'2026-12-01 09:00'),(3,'aberto',80.0,'2026-12-01 18:30');
CREATE TABLE stg_pedidos(id INTEGER, status TEXT, valor REAL, atualizado_em TEXT);
INSERT INTO stg_pedidos VALUES
 (1,'aberto',100.0,'2026-12-01 08:00'),(2,'pago',250.0,'2026-12-01 09:00'),(3,'aberto',80.0,'2026-12-01 18:30'),
 (1,'pago',100.0,'2026-12-02 07:10'),(4,'aberto',42.5,'2026-12-02 08:00'),(3,'cancelado',0.0,'2026-12-02 09:45');
""")
`,
body:R`
Na aula de dbt, os modelos eram ‹table›: recriados do zero a cada execução. Com tabelas grandes isso fica caro. As duas ferramentas que resolvem são o **modelo incremental** e o **snapshot**.

## Modelo incremental

Na primeira execução, o dbt cria a tabela com o SELECT inteiro. Nas próximas, roda o SELECT **só com as linhas novas** e faz MERGE (ou INSERT) no que já existe. O filtro de "linhas novas" é você quem escreve, dentro de ‹is_incremental()›:

~~~sqlx
-- models/marts/fct_pedidos.sql
{{ config(materialized='incremental', unique_key='id',
          incremental_strategy='merge') }}

select id, status, valor, atualizado_em
from {{ ref('stg_pedidos') }}

{% if is_incremental() %}
  -- {{ this }} é a própria tabela já existente
  where atualizado_em > (select max(atualizado_em) from {{ this }})
{% endif %}
~~~

É a marca d'água da fase 3, escrita uma vez e reaproveitada. O ‹unique_key› faz o dbt atualizar a linha existente em vez de duplicar.

- ‹dbt run --full-refresh› recria do zero (quando a lógica do modelo mudou);
- estratégias: ‹merge› (padrão na maioria), ‹delete+insert›, ‹append› (só eventos que nunca mudam), ‹insert_overwrite› (troca partições inteiras, ótimo em lake);
- cuidado com dados atrasados: com ‹>› estrito, uma linha que chega com horário antigo nunca entra. É comum usar uma margem: ‹> max(atualizado_em) - interval '3 hours'›, já que o merge é idempotente.

## Snapshot: SCD tipo 2 pronto

Lembra do algoritmo da aula de SCD2? O dbt faz sozinho:

~~~sqlx
-- snapshots/clientes_snapshot.sql
{% snapshot clientes_snapshot %}
{{ config(target_schema='snapshots', unique_key='id',
          strategy='timestamp', updated_at='atualizado_em') }}
select * from {{ source('erp', 'clientes') }}
{% endsnapshot %}
~~~

Cada ‹dbt snapshot› compara com a versão atual e, se mudou, fecha a linha antiga e abre a nova, com as colunas ‹dbt_valid_from› e ‹dbt_valid_to›. Rode com frequência: mudança que acontece e desfaz entre dois snapshots não é capturada.

## Teste aqui

Nesta aula, ‹fct_pedidos› já existe (foi carregada até 01/12) e ‹stg_pedidos› tem o histórico com as mudanças de 02/12:

~~~sql
SELECT * FROM stg_pedidos ORDER BY atualizado_em
~~~
`,
ex:{mode:"sql",
enun:R`
Escreva o SELECT que o modelo incremental rodaria nesta execução: as linhas de ‹stg_pedidos› com ‹atualizado_em› **maior** que o maior ‹atualizado_em› que já está em ‹fct_pedidos› (que faz o papel do ‹{{ this }}›). Colunas: ‹id›, ‹status›, ‹valor›, ‹atualizado_em›.
`,
start:R`select id, status, valor, atualizado_em
from stg_pedidos
-- {% if is_incremental() %}
--   where ...
-- {% endif %}
`,
sol:R`select id, status, valor, atualizado_em
from stg_pedidos
where atualizado_em > (select max(atualizado_em) from fct_pedidos)
`,
dica:R`‹where atualizado_em > (select max(atualizado_em) from fct_pedidos)›.`,
porque:R`Vêm 3 linhas: o pagamento do pedido 1, o pedido novo 4 e o cancelamento do 3. Com unique_key='id', o dbt atualiza 1 e 3 e insere o 4.`},
q:[
["O que ‹is_incremental()› indica?",["Que o modelo foi configurado como incremental, sempre","Que há linhas novas na origem","Que o modelo é uma view","Que a tabela já existe e esta execução é incremental"],3,"Na primeira execução (ou no full-refresh), o filtro não entra, mesmo com ‹materialized='incremental'›."],
["Para que serve o ‹unique_key›?",["Criar uma chave primária no warehouse","Garantir que o teste ‹unique› passe","Escolher a coluna de partição","Atualizar a linha existente em vez de duplicar"],3,"Com ele, a estratégia merge faz upsert pela chave. Sem ele, o incremental só acrescenta."],
["O que o ‹dbt snapshot› implementa?",["SCD tipo 1","Cópia de segurança da tabela","SCD tipo 2","Time travel do warehouse"],2,"Fecha a versão antiga e abre a nova, com datas de validade."]
]},

{id:"pl-9",t:"Contratos de dados e evolução de schema",min:25,tr:["c24"],
body:R`
O time do sistema renomeou uma coluna, mudou ‹valor› de número para texto, ou acrescentou uma coluna nova. Sem aviso. O pipeline quebra às 3h da manhã, ou pior: **não quebra** e grava lixo. Um **contrato de dados** é o acordo explícito sobre o que a origem entrega: colunas, tipos, chaves, regras e frequência. E a checagem automática dele na entrada.

## O que muda, e o que fazer

| Mudança na origem | Risco | Reação típica |
| coluna **nova** | baixo | aviso; incorporar quando fizer sentido |
| coluna **removida** ou renomeada | alto: quebra ou vira nulo | **parar** e falar com o dono |
| **tipo** mudou (número → texto) | alto: conta errada | **parar** |
| chave duplicada, nulos onde não pode | alto | parar ou quarentena |

## Como cada camada lida com schema

- **bronze**: aceita o que vier (até colunas novas), para não perder dado; guarde também o schema recebido;
- **prata**: aplica o contrato; só passa o que está conforme;
- tabelas **Iceberg** permitem evolução segura: ‹ALTER TABLE ... ADD COLUMN› não regrava dados, e renomear coluna não quebra os arquivos antigos (as colunas têm id interno, não só nome).

~~~py
import pandas as pd
from pandas.api.types import is_float_dtype, is_integer_dtype, is_string_dtype

def tipo_logico(serie):
    """Traduz o dtype do pandas para um tipo do contrato. Dá o mesmo resultado no pandas 2 e no 3."""
    if is_integer_dtype(serie):
        return "inteiro"
    if is_float_dtype(serie):
        return "decimal"
    if is_string_dtype(serie):
        return "texto"
    return str(serie.dtype)

contrato = {"id": "inteiro", "status": "texto", "valor": "decimal"}
chegou = pd.DataFrame({"id": [1, 2], "status": ["pago", "aberto"], "valor": ["100,0", "80"], "canal": ["web", "loja"]})

print(chegou.dtypes.astype(str).to_dict())
for col, tipo in contrato.items():
    if col not in chegou.columns:
        print("FALTANDO:", col)
    elif tipo_logico(chegou[col]) != tipo:
        print(f"TIPO: {col} esperado {tipo}, veio {tipo_logico(chegou[col])}")
print("novas:", [c for c in chegou.columns if c not in contrato])
~~~

Por que **tipos lógicos** (‹inteiro›, ‹decimal›, ‹texto›) e não o nome do dtype? Porque o nome muda com a versão e com o motor: no pandas 2, texto aparece como ‹object›; no pandas 3, como ‹str›; no Arrow, ‹large_string›. Se o contrato dissesse ‹"object"›, atualizar o pandas quebraria o pipeline sem a origem ter mudado nada. As funções de ‹pandas.api.types› respondem à pergunta que interessa ("é texto?") em qualquer versão.

## Contrato como código

O contrato fica num arquivo versionado (YAML ou JSON) junto do pipeline, revisado em pull request quando muda. No dbt existe ‹contract: {enforced: true}›, que faz o modelo falhar se o SELECT não bater com as colunas e tipos declarados. Outras ferramentas: pydantic, pandera, Great Expectations.

> O contrato também é conversa: combine com o time da origem que mudanças de schema sejam avisadas antes. Como DBA, você é a pessoa que conhece os dois lados.
`,
ex:{mode:"py",
enun:R`
Escreva ‹checar_contrato(df, contrato)›. ‹contrato› é um dicionário coluna → tipo lógico esperado (‹"inteiro"›, ‹"decimal"› ou ‹"texto"›). Use a função ‹tipo_logico›, que já está no código, para saber o tipo de cada coluna. Devolva um dicionário ‹{"erros": [...], "avisos": [...]}›:

- para cada coluna do contrato, **na ordem do contrato**: se faltar no ‹df›, erro ‹"faltando: COL"›; se o tipo for diferente, erro ‹"tipo: COL (esperado X, veio Y)"›;
- para cada coluna do ‹df› que não está no contrato, **na ordem do df**: aviso ‹"nova: COL"›.
`,
start:R`import pandas as pd
from pandas.api.types import is_float_dtype, is_integer_dtype, is_string_dtype

def tipo_logico(serie):
    """Traduz o dtype do pandas para um tipo do contrato. Dá o mesmo resultado no pandas 2 e no 3."""
    if is_integer_dtype(serie):
        return "inteiro"
    if is_float_dtype(serie):
        return "decimal"
    if is_string_dtype(serie):
        return "texto"
    return str(serie.dtype)


def checar_contrato(df, contrato):
    pass

contrato = {"id": "inteiro", "status": "texto", "valor": "decimal", "alterado_em": "texto"}
df = pd.DataFrame({"id": [1, 2], "status": ["pago", "aberto"], "valor": ["100,0", "80"], "canal": ["web", "loja"]})
print(checar_contrato(df, contrato))
`,
check:R`import pandas as pd
c = {"id": "inteiro", "status": "texto", "valor": "decimal", "alterado_em": "texto"}
ok = pd.DataFrame({"id": [1], "status": ["pago"], "valor": [1.5], "alterado_em": ["2026-12-02"]})
r = checar_contrato(ok, c)
assert r == {"erros": [], "avisos": []}, f"Um DataFrame conforme deveria dar erros e avisos vazios; veio {r}."
ruim = pd.DataFrame({"id": [1], "status": ["pago"], "valor": ["100,0"], "canal": ["web"], "loja": [3]})
r = checar_contrato(ruim, c)
assert r["erros"] == ["tipo: valor (esperado decimal, veio texto)", "faltando: alterado_em"], f"Erros esperados (na ordem do contrato): ['tipo: valor (esperado decimal, veio texto)', 'faltando: alterado_em']. Veio {r['erros']}."
assert r["avisos"] == ["nova: canal", "nova: loja"], f"Avisos esperados: ['nova: canal', 'nova: loja']. Veio {r['avisos']}."
`,
sol:R`import pandas as pd
from pandas.api.types import is_float_dtype, is_integer_dtype, is_string_dtype

def tipo_logico(serie):
    """Traduz o dtype do pandas para um tipo do contrato. Dá o mesmo resultado no pandas 2 e no 3."""
    if is_integer_dtype(serie):
        return "inteiro"
    if is_float_dtype(serie):
        return "decimal"
    if is_string_dtype(serie):
        return "texto"
    return str(serie.dtype)


def checar_contrato(df, contrato):
    erros, avisos = [], []
    for col, tipo in contrato.items():
        if col not in df.columns:
            erros.append(f"faltando: {col}")
        elif tipo_logico(df[col]) != tipo:
            erros.append(f"tipo: {col} (esperado {tipo}, veio {tipo_logico(df[col])})")
    for col in df.columns:
        if col not in contrato:
            avisos.append(f"nova: {col}")
    return {"erros": erros, "avisos": avisos}

contrato = {"id": "inteiro", "status": "texto", "valor": "decimal", "alterado_em": "texto"}
df = pd.DataFrame({"id": [1, 2], "status": ["pago", "aberto"], "valor": ["100,0", "80"], "canal": ["web", "loja"]})
print(checar_contrato(df, contrato))
`,
dica:R`Percorra ‹contrato.items()›: ‹if col not in df.columns› → faltando; ‹elif tipo_logico(df[col]) != tipo› → tipo. Depois percorra ‹df.columns› procurando o que não está no contrato.`},
q:[
["Uma coluna nova apareceu na origem. Reação típica?",["Aviso; a bronze guarda e a prata incorpora quando fizer sentido","Parar o pipeline até alguém aprovar","Incluir na prata automaticamente","Descartar na bronze"],0,"Coluna nova raramente quebra; removida ou com tipo trocado, sim."],
["O tipo de ‹valor› mudou de número para texto. O que fazer na prata?",["Parar e avisar o dono da origem","Converter com ‹try_cast› e seguir","Gravar como texto e ajustar o ouro","Descartar as linhas que não converterem"],0,"É uma mudança de contrato: decisão de quem conhece o dado. Converter em silêncio vira nulo ou dado errado."],
["Por que renomear coluna no Iceberg não quebra os arquivos antigos?",["Ele regrava os arquivos antigos no rename","Os arquivos antigos guardam um alias","As colunas têm id interno, não só nome","O catálogo traduz o nome na leitura, por tabela de apelidos"],2,"O nome é só um rótulo sobre o id."]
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
["Por que o Parquet é mais rápido para análise?",["Guarda por coluna, comprime e tem estatísticas por bloco","Porque é texto compacto","Porque tem índice B-tree, como o banco","Porque fica todo na memória"],0,"Lê só as colunas e os blocos necessários."],
["O que é partition pruning?",["Apagar partições antigas","Juntar partições pequenas","Ler só as pastas que podem ter os dados do filtro","Dividir os dados em mais partições"],2,"O filtro na coluna de partição elimina pastas inteiras."],
["Qual o risco de particionar demais?",["Perder a ordem das linhas","Duplicar os dados entre partições","Muitos arquivos pequenos, o que deixa as leituras lentas","Os filtros deixarem de funcionar"],2,"Abrir arquivo é caro; mire em arquivos de centenas de MB."]
]},

{id:"lk-5",t:"Parquet na prática: gravar, particionar e ler",min:30,st:["pandas","pyiceberg"],tr:["c04","c30"],prep:PQ,
body:R`
Agora com arquivos de verdade. O Python do navegador tem o **pyarrow**, a biblioteca que o pandas usa para Parquet. Repare no ‹import pyarrow› nos exemplos: ele avisa que o pacote é necessário (na sua máquina, ‹python -m pip install pyarrow›).

## Gravar e ler

~~~py
import pandas as pd
import pyarrow  # motor do Parquet
from pathlib import Path

df = pd.DataFrame({
    "data": pd.to_datetime(["2026-12-01", "2026-12-01", "2026-12-02"]),
    "linha": ["LF1", "LF2", "LF1"],
    "toneladas": [812.5, 775.2, 813.9],
})
df.to_parquet("teste.parquet", index=False)
df.to_csv("teste.csv", index=False)

volta = pd.read_parquet("teste.parquet")
print(volta.dtypes)                       # a data voltou como data, sem parse_dates
print(Path("teste.parquet").stat().st_size, "bytes em Parquet")
~~~

O tipo das colunas viaja dentro do arquivo. Em tabela pequena o Parquet até fica maior que o CSV (tem cabeçalho e estatísticas); em milhões de linhas, fica muitas vezes menor.

## Ler só o que precisa

~~~py
import pandas as pd
import pyarrow

so_duas = pd.read_parquet("producao.parquet", columns=["linha", "toneladas"])
print(so_duas.head(3))

lf1 = pd.read_parquet("producao.parquet", filters=[("linha", "==", "LF1"), ("toneladas", ">", 400)])
print(lf1)
~~~

‹columns› lê só essas colunas do disco; ‹filters› é aplicado na leitura, usando as estatísticas de cada bloco para pular o que não serve.

## Por dentro do arquivo

Um Parquet é dividido em **row groups** (blocos de linhas), e cada coluna de cada bloco guarda o mínimo e o máximo. É isso que permite pular blocos:

~~~py
import pyarrow.parquet as pq

f = pq.ParquetFile("producao.parquet")
print(f.schema_arrow)
print("row groups:", f.metadata.num_row_groups, "| linhas:", f.metadata.num_rows)
col = f.metadata.row_group(0).column(3)
print(col.path_in_schema, "min =", col.statistics.min, "max =", col.statistics.max, "|", col.compression)
~~~

## Particionado: uma pasta por valor

~~~py
import pandas as pd
import pyarrow
from pathlib import Path

df = pd.read_parquet("producao.parquet")
df.to_parquet("lake2/producao", partition_cols=["data"], index=False)

for p in sorted(Path("lake2/producao").rglob("*.parquet")):
    print(p)

recente = pd.read_parquet("lake2/producao", filters=[("data", "==", "2026-12-04")])
print(len(recente), "linhas lidas de uma pasta só")
~~~

A coluna de partição **sai** dos arquivos e vira o nome da pasta. Ao ler a pasta inteira, o pandas a reconstrói (como categoria).

> Reprocessar um dia de forma idempotente vira: apagar a pasta ‹data=2026-12-04› e gravar de novo. Em Iceberg, o equivalente é o ‹INSERT OVERWRITE› da partição ou um ‹DELETE› + ‹INSERT› na mesma transação.
`,
ex:{mode:"py",
enun:R`
Com o DataFrame ‹d› do código inicial:

1. grave ‹d› na pasta ‹lake/vendas› **particionado por** ‹data›, sem índice;
2. leia de volta **só** as partições com ‹data >= "2026-12-03"› usando ‹filters›, na variável ‹recentes›;
3. calcule ‹total_recente›: a soma de ‹toneladas› de ‹recentes›.
`,
start:R`import pandas as pd
import pyarrow

d = pd.read_parquet("producao.parquet")

# 1) grave particionado em lake/vendas

recentes = None
total_recente = 0

print(recentes)
print(total_recente)
`,
check:R`from pathlib import Path
import pandas as pd
pastas = sorted(p.name for p in Path("lake/vendas").glob("data=*"))
assert pastas == ["data=2026-12-01", "data=2026-12-02", "data=2026-12-03", "data=2026-12-04"], f"Esperava 4 pastas data=... em lake/vendas, achei {pastas}. Use partition_cols=['data']."
assert isinstance(recentes, pd.DataFrame), "recentes deve ser um DataFrame."
assert len(recentes) == 12, f"recentes deveria ter 12 linhas (2 dias x 3 linhas x 2 turnos), tem {len(recentes)}."
assert sorted(set(recentes["data"].astype(str))) == ["2026-12-03", "2026-12-04"], "recentes deveria ter só 03/12 e 04/12: use filters=[('data', '>=', '2026-12-03')]."
assert abs(total_recente - 4049.3) < 0.01, f"total_recente deveria ser 4049.3, ficou {total_recente}."
`,
sol:R`import pandas as pd
import pyarrow

d = pd.read_parquet("producao.parquet")

d.to_parquet("lake/vendas", partition_cols=["data"], index=False)
recentes = pd.read_parquet("lake/vendas", filters=[("data", ">=", "2026-12-03")])
total_recente = recentes["toneladas"].sum()

print(recentes)
print(total_recente)
`,
dica:R`‹d.to_parquet("lake/vendas", partition_cols=["data"], index=False)›. Para ler: ‹pd.read_parquet("lake/vendas", filters=[("data", ">=", "2026-12-03")])›.`},
q:[
["O que acontece com a coluna de partição dentro dos arquivos?",["Fica duplicada: no arquivo e na pasta","Vira o nome do arquivo","Sai do arquivo e vira o nome da pasta","Vai para um arquivo de metadados à parte"],2,"Ao ler a pasta, ela é reconstruída a partir do caminho."],
["O que são row groups?",["As pastas das partições","Blocos de linhas, cada um com estatísticas por coluna","As colunas guardadas juntas","Arquivos de índice ao lado do Parquet"],1,"As estatísticas min/max permitem pular blocos inteiros."],
["Qual parâmetro do ‹read_parquet› lê só algumas colunas?",["filters","usecols","select","columns"],3,"‹filters› é para linhas; ‹columns› para colunas. ‹usecols› é do ‹read_csv›."]
]},

{id:"lk-6",t:"polars: DataFrame rápido e preguiçoso",min:30,st:["polars"],tr:["c04"],prep:PQ,
body:R`
O **polars** é um DataFrame escrito em Rust, que usa todos os núcleos da máquina e tem um modo **preguiçoso** (lazy) igual ao do Spark: você descreve a consulta inteira e ele otimiza antes de executar. Em arquivos de alguns GB, costuma ser muitas vezes mais rápido que o pandas e usar bem menos memória.

## Expressões: o jeito polars de pensar

Em vez de ‹df["col"]›, você escreve **expressões** com ‹pl.col(...)›, que descrevem o cálculo.

> Na versão do polars que roda no navegador, os leitores de arquivo não funcionam. Por isso, nos exemplos, o pyarrow lê o Parquet e entrega ao polars com ‹pl.from_arrow(pq.read_table(...))›. Na sua máquina, use direto ‹pl.read_parquet(...)› e ‹pl.scan_parquet(...)›.

~~~py
import polars as pl
import pyarrow.parquet as pq

df = pl.from_arrow(pq.read_table("producao.parquet"))     # no seu PC: pl.read_parquet("producao.parquet")
print(df.head(3))

r = (df.filter(pl.col("toneladas") > 0)
       .with_columns((pl.col("toneladas") / 1000).alias("mil_t"))
       .group_by("linha")
       .agg(pl.col("toneladas").sum().alias("total"),
            pl.len().alias("turnos"))
       .sort("total", descending=True))
print(r)
~~~

| pandas | polars |
| ‹df[df["x"] > 0]› | ‹df.filter(pl.col("x") > 0)› |
| ‹df["y"] = df["x"] * 2› | ‹df.with_columns((pl.col("x") * 2).alias("y"))› |
| ‹df[["a", "b"]]› | ‹df.select("a", "b")› |
| ‹groupby().agg(t=("x", "sum"))› | ‹group_by().agg(pl.col("x").sum().alias("t"))› |
| ‹np.where(c, a, b)› | ‹pl.when(c).then(a).otherwise(b)› |
| ‹g.shift(1)› por grupo | ‹pl.col("x").shift(1).over("grupo")› |

Sem índice, sem ‹reset_index›, sem ‹SettingWithCopyWarning›.

## Lazy: scan em vez de read

Troque ‹read_parquet› por ‹scan_parquet›: nada é lido até o ‹.collect()›.

~~~pyx
plano = (pl.scan_parquet("lake/producao/**/*.parquet")
           .filter(pl.col("linha") == "RHF")
           .select("data", "toneladas"))
print(plano.explain())    # mostra o filtro e as colunas empurrados para a leitura
df = plano.collect()
~~~

Aqui no navegador, o mesmo modo lazy funciona a partir de um DataFrame com ‹.lazy()›. O ‹explain()› mostra o plano otimizado:

~~~py
import polars as pl
import pyarrow.parquet as pq

plano = (pl.from_arrow(pq.read_table("producao.parquet")).lazy()
           .filter(pl.col("linha") == "RHF")
           .select("data", "toneladas")
           .group_by("data").agg(pl.col("toneladas").sum())
           .sort("data"))
print(plano.explain())
print(plano.collect())
~~~

Com ‹scan_parquet›, o plano mostra o filtro e a seleção de colunas **empurrados para a leitura** (projection e predicate pushdown): só a coluna e as linhas necessárias saem do disco. É o mesmo otimizador que o Spark tem, numa máquina só.

## Janela com over

~~~py
import polars as pl
import pyarrow.parquet as pq

df = pl.from_arrow(pq.read_table("producao.parquet"))
print(df.with_columns(
    pl.col("toneladas").sum().over("linha").alias("total_linha"),
    pl.col("toneladas").rank(descending=True).over("data").alias("posicao_no_dia"),
).head(6))
~~~

> Arquivo maior que a memória? ‹scan_parquet(...).collect(engine="streaming")› processa em pedaços. E para mandar ao pandas quando precisar: ‹df.to_pandas()›.
`,
ex:{mode:"py",
enun:R`
Partindo de ‹pl.from_arrow(pq.read_table("producao.parquet")).lazy()› (no seu PC seria ‹pl.scan_parquet›), monte ‹resultado›, um **DataFrame polars** (não esqueça do ‹collect›) com uma linha por ‹linha› e as colunas:

- ‹linha›;
- ‹total›: soma de toneladas, **ignorando os turnos parados** (toneladas = 0);
- ‹turnos›: quantos turnos produziram;
- ‹melhor_turno›: o maior valor de toneladas.

Ordene por ‹linha›.
`,
start:R`import polars as pl
import pyarrow.parquet as pq

lf = pl.from_arrow(pq.read_table("producao.parquet")).lazy()

resultado = None

print(resultado)
`,
check:R`import polars as pl
assert isinstance(resultado, pl.DataFrame), f"resultado deve ser um DataFrame polars (faltou o .collect()?); veio {type(resultado).__name__}."
assert resultado.columns == ["linha", "total", "turnos", "melhor_turno"], f"Colunas esperadas: linha, total, turnos, melhor_turno. Vieram {resultado.columns}."
r = {x["linha"]: x for x in resultado.to_dicts()}
assert resultado["linha"].to_list() == ["LF1", "LF2", "RHF"], "Ordene por linha."
assert r["RHF"]["turnos"] == 7, f"A RHF teve 7 turnos produzindo (um parado); veio {r['RHF']['turnos']}. Filtrou toneladas > 0?"
assert r["LF1"]["turnos"] == 8, "A LF1 produziu nos 8 turnos."
assert abs(r["LF1"]["total"] - 3252.1) < 0.01 and abs(r["RHF"]["total"] - 2189.7) < 0.01, f"Totais esperados: LF1 3252.1, RHF 2189.7. Vieram {r['LF1']['total']} e {r['RHF']['total']}."
assert r["LF2"]["melhor_turno"] == 401.3, f"O melhor turno da LF2 foi 401.3; veio {r['LF2']['melhor_turno']}."
`,
sol:R`import polars as pl
import pyarrow.parquet as pq

lf = pl.from_arrow(pq.read_table("producao.parquet")).lazy()

resultado = (lf
               .filter(pl.col("toneladas") > 0)
               .group_by("linha")
               .agg(pl.col("toneladas").sum().alias("total"),
                    pl.len().alias("turnos"),
                    pl.col("toneladas").max().alias("melhor_turno"))
               .sort("linha")
               .collect())

print(resultado)
`,
dica:R`‹lf.filter(pl.col("toneladas") > 0).group_by("linha").agg(...)›, com ‹pl.col("toneladas").sum().alias("total")›, ‹pl.len().alias("turnos")› e ‹.max()›. Termine com ‹.sort("linha").collect()›.`},
q:[
["O que ‹scan_parquet› faz de diferente de ‹read_parquet›?",["Não lê nada até o collect, e otimiza o plano","Lê o arquivo em paralelo, mas na hora","Lê só as estatísticas e nunca os dados","Lê em pedaços e devolve um iterador"],0,"É o modo lazy, como no Spark: filtros e colunas descem até a leitura."],
["Como criar uma coluna nova no polars?",["‹df.with_columns(expr.alias(\"y\"))›","‹df[\"y\"] = ...›","‹df.assign(y=...)›","‹df.insert(\"y\", ...)›"],0,"DataFrames polars não são alterados no lugar. ‹assign› e ‹df[\"y\"] =› são do pandas."],
["O equivalente de ‹OVER (PARTITION BY linha)› no polars é:",["‹.over(\"linha\")›","‹.partition(\"linha\")›","‹.window(\"linha\")›","‹.groupby(\"linha\")›"],0,"A expressão é calculada por grupo e devolvida em todas as linhas."]
]},

{id:"lk-7",t:"DuckDB: SQL direto nos arquivos",min:25,st:["trino","polars"],tr:["c33"],prep:PQ,
body:R`
E se desse para rodar SQL direto num Parquet, sem subir banco nenhum? O **DuckDB** é um banco analítico que roda **dentro do seu processo Python** (como o SQLite, mas colunar e paralelo). Ele lê Parquet, CSV e JSON como se fossem tabelas, e até DataFrames do pandas e do polars.

~~~py
import duckdb

print(duckdb.sql("""
    SELECT linha, ROUND(SUM(toneladas), 1) AS total, COUNT(*) AS turnos
    FROM 'producao.parquet'
    GROUP BY linha
    ORDER BY total DESC
"""))
~~~

## Uma pasta particionada vira uma tabela

‹read_parquet› aceita curinga (‹*›) e entende as pastas ‹chave=valor›:

~~~py
import duckdb

print(duckdb.sql("""
    SELECT data, COUNT(*) AS linhas, ROUND(SUM(toneladas), 1) AS total
    FROM read_parquet('lake/producao/*/*.parquet', hive_partitioning = true)
    WHERE data >= '2026-12-03'          -- só abre as pastas desses dias
    GROUP BY data ORDER BY data
"""))
~~~

## SQL em cima de DataFrames

Um DataFrame do pandas que está numa variável pode ser usado pelo nome no SQL. E o resultado volta como DataFrame:

~~~py
import duckdb
import pandas as pd

metas = pd.DataFrame({"linha": ["LF1", "LF2", "RHF"], "meta_dia": [800, 780, 650]})
r = duckdb.sql("""
    WITH dia AS (
        SELECT data, linha, SUM(toneladas) AS total
        FROM 'producao.parquet' GROUP BY data, linha
    )
    SELECT d.data, d.linha, d.total, m.meta_dia,
           d.total >= m.meta_dia AS bateu
    FROM dia d JOIN metas m USING (linha)
    ORDER BY d.data, d.linha
""").df()
print(r)
~~~

## Gravar

~~~py
import duckdb
duckdb.sql("""
    COPY (SELECT * FROM 'producao.parquet' WHERE linha = 'RHF')
    TO 'rhf.parquet' (FORMAT parquet)
""")
print(duckdb.sql("SELECT COUNT(*) FROM 'rhf.parquet'"))
~~~

## Onde ele entra no seu trabalho

- explorar um arquivo grande do lake no seu PC, sem pedir cluster;
- transformação de pipelines pequenos e médios (dbt tem adaptador para DuckDB);
- testes: rodar o SQL do pipeline contra Parquets de exemplo, no CI.

> O SQL do DuckDB é bem parecido com o do Trino e do PostgreSQL. ‹QUALIFY›, ‹GROUP BY ALL› e ‹SELECT * EXCLUDE (coluna)› são atalhos que ele tem e que valem conhecer.
`,
ex:{mode:"py",
enun:R`
Com o DuckDB, consulte a pasta particionada ‹lake/producao› (use ‹read_parquet('lake/producao/*/*.parquet', hive_partitioning = true)›) e monte ‹resultado›: uma **lista de tuplas** ‹(linha, total)› com a produção de cada linha **a partir de 2026-12-03**, total arredondado a 1 casa, ordenada por ‹linha›.

Dica de formato: ‹duckdb.sql(...).fetchall()› já devolve lista de tuplas.
`,
start:R`import duckdb

resultado = []

print(resultado)
`,
check:R`assert isinstance(resultado, list) and resultado, "resultado deve ser uma lista de tuplas (use .fetchall())."
r = [tuple(x) for x in resultado]
assert [x[0] for x in r] == ["LF1", "LF2", "RHF"], f"Esperava LF1, LF2, RHF em ordem; veio {[x[0] for x in r]}."
esp = {"LF1": 1625.7, "LF2": 1547.9, "RHF": 875.7}
for l, t in r:
    assert abs(t - esp[l]) < 0.01, f"{l} deveria somar {esp[l]} a partir de 03/12; veio {t}. Filtrou data >= '2026-12-03'?"
`,
sol:R`import duckdb

resultado = duckdb.sql("""
    SELECT linha, ROUND(SUM(toneladas), 1) AS total
    FROM read_parquet('lake/producao/*/*.parquet', hive_partitioning = true)
    WHERE data >= '2026-12-03'
    GROUP BY linha
    ORDER BY linha
""").fetchall()

print(resultado)
`,
dica:R`‹SELECT linha, ROUND(SUM(toneladas), 1) FROM read_parquet(..., hive_partitioning = true) WHERE data >= '2026-12-03' GROUP BY linha ORDER BY linha›, e ‹.fetchall()› no fim.`},
q:[
["Onde o DuckDB roda?",["Dentro do próprio processo Python","Num servidor que sobe junto com o Python","Num container Docker","Na nuvem, com cache local"],0,"Como o SQLite: sem instalar nem subir serviço."],
["Como o DuckDB lê uma pasta particionada ‹data=...›?",["Só arquivo por arquivo, num laço","‹read_parquet('pasta/*/*.parquet', hive_partitioning = true)›","‹read_csv('pasta')› descobre o formato sozinho","Precisa de um catálogo (Hive ou Glue)"],1,"A coluna da pasta vira coluna da tabela e o filtro poda as pastas."],
["Para que o DuckDB é uma boa escolha?",["Análise e pipelines de até centenas de GB numa máquina","Banco transacional de um ERP","Vários usuários gravando ao mesmo tempo","Fila de eventos em tempo real"],0,"É analítico e embutido; não é OLTP nem substitui o Kafka."]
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
ALTER TABLE iceberg.prata.producao EXECUTE rollback_to_snapshot(8954597067493422955);
-- versões antigas do Trino: CALL iceberg.system.rollback_to_snapshot('prata', 'producao', 8954597067493422955);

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

## Um Iceberg de brinquedo

Por baixo, não há mágica: os arquivos de dados nunca mudam, e cada snapshot é só uma **lista de arquivos**. Rode e repare que o snapshot 2 continua lendo exatamente o que lia antes da carga ruim:

~~~py
arquivos = {                                   # os Parquet: imutáveis
    "f1.parquet": [("LF1", 812.5), ("LF2", 775.2)],
    "f2.parquet": [("LF1", 813.9)],
    "f3.parquet": [("LF1", -999.0)],           # carga com erro
}
snapshots = [
    {"id": 1, "arquivos": ["f1.parquet"]},
    {"id": 2, "arquivos": ["f1.parquet", "f2.parquet"]},
    {"id": 3, "arquivos": ["f1.parquet", "f2.parquet", "f3.parquet"]},
]
atual = 3                                      # o ponteiro do catálogo

def ler(snap_id):
    snap = next(s for s in snapshots if s["id"] == snap_id)
    return [linha for f in snap["arquivos"] for linha in arquivos[f]]

print("atual:      ", sum(t for _, t in ler(atual)))
print("time travel:", sum(t for _, t in ler(2)))
atual = 2                                      # rollback = mover o ponteiro, sem copiar nada
print("depois do rollback:", sum(t for _, t in ler(atual)))
~~~
`,
ex:{mode:"py",
enun:R`
Construa as quatro operações de um Iceberg de brinquedo. A tabela é um dicionário ‹{"snapshots": [...], "atual": id ou None}›; cada snapshot é ‹{"id": n, "pai": id ou None, "arquivos": [nomes]}›. ‹arquivos› (o "disco") é um dicionário ‹nome → lista de linhas›.

- ‹commit(tabela, adicionar=(), remover=())›: cria um snapshot novo com os arquivos do atual **sem** os removidos e **com** os adicionados (nessa ordem), ‹id› = maior id já usado + 1 (o primeiro é 1), ‹pai› = o atual; move ‹"atual"› para ele e devolve o id. **Não altere** a lista dos snapshots antigos;
- ‹ler(tabela, arquivos, snapshot_id=None)›: as linhas de todos os arquivos do snapshot pedido (do atual, se ‹None›), na ordem da lista;
- ‹rollback(tabela, snapshot_id)›: só move o ponteiro; se o id não existir, ‹raise ValueError›;
- ‹expirar(tabela, manter)›: mantém os ‹manter› snapshots de **maior id** (e sempre o atual), tira os outros da lista e devolve a lista **ordenada** dos arquivos que nenhum snapshot restante usa (os que podem ser apagados do disco).
`,
start:R`def commit(tabela, adicionar=(), remover=()):
    pass

def ler(tabela, arquivos, snapshot_id=None):
    pass

def rollback(tabela, snapshot_id):
    pass

def expirar(tabela, manter):
    pass


arquivos = {"f1": [("LF1", 800.0)], "f2": [("LF2", 700.0)], "f3": [("LF1", -999.0)]}
t = {"snapshots": [], "atual": None}
commit(t, ["f1"])
commit(t, ["f2"])
commit(t, ["f3"])
print(t)
print(ler(t, arquivos), ler(t, arquivos, 2))
`,
check:R`arqs = {"f1": [("LF1", 800.0)], "f2": [("LF2", 700.0)], "f3": [("LF1", -999.0)],
        "f4": [("LF1", 800.0), ("LF2", 700.0)]}
t = {"snapshots": [], "atual": None}
s1 = commit(t, ["f1"])
assert s1 == 1, f"O primeiro commit deve devolver o id 1; devolveu {s1!r}."
assert t["atual"] == 1, "Depois do commit, t['atual'] deve apontar para o snapshot novo."
s2 = commit(t, ["f2"])
s3 = commit(t, ["f3"])
assert (s2, s3) == (2, 3), f"Os ids devem crescer de 1 em 1; vieram {s2!r} e {s3!r}."
snap = {s["id"]: s for s in t["snapshots"]}
assert snap[1]["arquivos"] == ["f1"], f"O snapshot 1 deve continuar com ['f1'], mas virou {snap[1]['arquivos']}. Cada commit precisa de uma lista NOVA (copie com list(...)), sem mexer nas antigas."
assert snap[3]["arquivos"] == ["f1", "f2", "f3"] and snap[3]["pai"] == 2, "O snapshot 3 deve ter ['f1', 'f2', 'f3'] e pai 2."
r = ler(t, arqs)
assert r == [("LF1", 800.0), ("LF2", 700.0), ("LF1", -999.0)], f"ler(t, arquivos) deveria trazer as 3 linhas do snapshot atual; veio {r!r}."
assert ler(t, arqs, 2) == [("LF1", 800.0), ("LF2", 700.0)], "Time travel: ler(t, arquivos, 2) deve trazer só o que existia no snapshot 2."
rollback(t, 2)
assert t["atual"] == 2 and len(t["snapshots"]) == 3, "rollback só move o ponteiro: atual = 2 e nenhum snapshot apagado."
assert ler(t, arqs) == [("LF1", 800.0), ("LF2", 700.0)], "Depois do rollback, a leitura padrão deve ser a do snapshot 2."
try:
    rollback(t, 99)
    raise AssertionError("rollback para um snapshot que não existe deve dar ValueError.")
except ValueError:
    pass
assert t["atual"] == 2, "Um rollback inválido não pode mexer no ponteiro."
s4 = commit(t, ["f4"], ["f1", "f2"])
snap = {s["id"]: s for s in t["snapshots"]}
assert s4 == 4, f"Depois do rollback, o próximo id continua sendo maior id + 1 = 4; veio {s4!r}."
assert snap[4]["arquivos"] == ["f4"] and snap[4]["pai"] == 2, f"Compactação: o snapshot 4 deve ter só ['f4'] e pai 2 (o atual na hora); veio {snap[4]}."
assert ler(t, arqs) == [("LF1", 800.0), ("LF2", 700.0)], "Depois da compactação, os dados lidos são os mesmos, agora de um arquivo só."
lixo = expirar(t, 2)
assert [s["id"] for s in t["snapshots"]] == [3, 4], f"expirar(t, 2) deve manter os snapshots 3 e 4; ficaram {[s['id'] for s in t['snapshots']]}."
assert lixo == [], f"O snapshot 3 ainda usa f1, f2 e f3: nada pode ser apagado do disco ainda; veio {lixo!r}."
lixo = expirar(t, 1)
assert [s["id"] for s in t["snapshots"]] == [4], "expirar(t, 1) deve manter só o snapshot 4."
assert lixo == ["f1", "f2", "f3"], f"Agora f1, f2 e f3 não são usados por ninguém e podem sair do disco; veio {lixo!r}."
t2 = {"snapshots": [], "atual": None}
for f in ("f1", "f2", "f3"):
    commit(t2, [f])
rollback(t2, 1)
expirar(t2, 1)
assert [s["id"] for s in t2["snapshots"]] == [1, 3], "expirar nunca remove o snapshot atual, mesmo que ele seja antigo (aqui, 1 depois de um rollback)."
`,
sol:R`def commit(tabela, adicionar=(), remover=()):
    base = []
    for s in tabela["snapshots"]:
        if s["id"] == tabela["atual"]:
            base = s["arquivos"]
    novos = [f for f in base if f not in remover] + list(adicionar)
    novo_id = max((s["id"] for s in tabela["snapshots"]), default=0) + 1
    tabela["snapshots"].append({"id": novo_id, "pai": tabela["atual"], "arquivos": novos})
    tabela["atual"] = novo_id                  # a troca atômica do ponteiro
    return novo_id

def ler(tabela, arquivos, snapshot_id=None):
    alvo = tabela["atual"] if snapshot_id is None else snapshot_id
    snap = next(s for s in tabela["snapshots"] if s["id"] == alvo)
    return [linha for f in snap["arquivos"] for linha in arquivos[f]]

def rollback(tabela, snapshot_id):
    if not any(s["id"] == snapshot_id for s in tabela["snapshots"]):
        raise ValueError(f"snapshot {snapshot_id} não existe")
    tabela["atual"] = snapshot_id

def expirar(tabela, manter):
    ids = sorted((s["id"] for s in tabela["snapshots"]), reverse=True)[:manter]
    fica = [s for s in tabela["snapshots"] if s["id"] in ids or s["id"] == tabela["atual"]]
    sai = [s for s in tabela["snapshots"] if s not in fica]
    usados = {f for s in fica for f in s["arquivos"]}
    tabela["snapshots"] = fica
    return sorted({f for s in sai for f in s["arquivos"]} - usados)


arquivos = {"f1": [("LF1", 800.0)], "f2": [("LF2", 700.0)], "f3": [("LF1", -999.0)]}
t = {"snapshots": [], "atual": None}
commit(t, ["f1"])
commit(t, ["f2"])
commit(t, ["f3"])
print(t)
print(ler(t, arquivos), ler(t, arquivos, 2))
`,
dica:R`No ‹commit›, ache o snapshot atual (ou use ‹[]› se não houver), monte a lista nova com uma list comprehension (assim ela é outra lista) e calcule o id com ‹max(..., default=0) + 1›. No ‹expirar›, separe os que ficam dos que saem e faça a diferença de conjuntos: arquivos dos que saem menos arquivos dos que ficam.`,
porque:R`É exatamente o que o Iceberg faz com os manifests: gravar é acrescentar uma lista nova e trocar um ponteiro; apagar arquivo só é seguro quando nenhum snapshot restante o referencia.`},
faca:[
"Num lake com Iceberg (o seu ou um de teste no Docker), listar os snapshots de uma tabela com ‹SELECT * FROM \"tabela$snapshots\"›",
"Fazer uma consulta com ‹FOR TIMESTAMP AS OF› numa data anterior à última carga e comparar a contagem com a atual",
"Adicionar uma coluna com ‹ALTER TABLE ... ADD COLUMN› e conferir que os dados antigos continuam legíveis (com a coluna nula)",
"Rodar ‹EXECUTE optimize› numa tabela com muitos arquivos e comparar ‹SELECT COUNT(*) FROM \"tabela$files\"› antes e depois"
],
q:[
["O que é um snapshot no Iceberg?",["Uma cópia completa dos dados","A lista exata de arquivos que formam a tabela num momento","Um log de cada linha alterada","Uma view materializada"],1,"Cada gravação cria um; o catálogo aponta para o atual."],
["Como o Iceberg garante que um leitor não veja metade de uma carga?",["Bloqueando a tabela durante a gravação","Gravando tudo num arquivo só","Trocando o snapshot atual de forma atômica","Fazendo o leitor esperar a carga terminar"],2,"Leitores veem o snapshot antigo inteiro até o novo ser publicado, sem trava."],
["Por que rodar ‹expire_snapshots›?",["Para liberar os arquivos que só snapshots antigos usam","Para compactar arquivos pequenos","Para desfazer as últimas cargas","Para reescrever as partições"],0,"Sem isso, o armazenamento cresce para sempre. Compactar é ‹rewrite_data_files›."]
]},

{id:"lk-8",t:"MERGE no lakehouse: upsert, deletes e compactação",min:30,st:["trino","pyiceberg"],tr:["c31"],
body:R`
A carga incremental (fase 3) chega ao lake como um **lote de mudanças**: linhas novas, alteradas e apagadas na origem. Aplicar esse lote numa tabela Iceberg é um ‹MERGE›, e entender como ele funciona por dentro evita os problemas mais comuns de lakehouse em produção.

## O MERGE com exclusão

O lote costuma vir com uma coluna de operação (‹op›: I, U ou D), como sai de um CDC:

~~~sqlx
MERGE INTO iceberg.prata.pedidos AS t
USING iceberg.bronze.pedidos_lote AS s
  ON t.id = s.id
WHEN MATCHED AND s.op = 'D' THEN DELETE
WHEN MATCHED THEN UPDATE SET status = s.status, valor = s.valor, alterado_em = s.alterado_em
WHEN NOT MATCHED AND s.op <> 'D' THEN
  INSERT (id, status, valor, alterado_em) VALUES (s.id, s.status, s.valor, s.alterado_em);
~~~

Dois cuidados antes do MERGE:

- **deduplique o lote**: se o mesmo ‹id› vier duas vezes, o MERGE falha ("multiple source rows matched") ou aplica a errada. Fique com a versão mais recente (‹ROW_NUMBER() = 1›, aula de deduplicação);
- **delete que chega antes do insert** (o registro foi criado e apagado entre duas cargas): o ‹AND s.op <> 'D'› no NOT MATCHED evita inserir um fantasma.

## Arquivos imutáveis: como um UPDATE funciona?

Parquet não se edita. O Iceberg tem duas estratégias:

| Estratégia | Na gravação | Na leitura | Bom para |
| **copy-on-write** | regrava os arquivos afetados inteiros | rápida, nada a combinar | poucas mudanças, muita leitura |
| **merge-on-read** | grava só **arquivos de delete** (quais linhas saíram) + as linhas novas | precisa combinar dados e deletes | mudanças frequentes (CDC) |

No merge-on-read, cada MERGE acrescenta arquivos de delete. Depois de semanas de cargas, uma consulta simples precisa combinar milhares deles e fica lenta, e alguns motores até falham ao ler. A solução é a **manutenção periódica**:

~~~sqlx
-- reescreve os dados aplicando os deletes e junta arquivos pequenos
ALTER TABLE iceberg.prata.pedidos EXECUTE optimize;
-- (Spark) reescrever só os arquivos de delete de posição
CALL lake.system.rewrite_position_delete_files('prata.pedidos');
-- e depois liberar o que os snapshots antigos seguravam
ALTER TABLE iceberg.prata.pedidos EXECUTE expire_snapshots(retention_threshold => '7d');
ALTER TABLE iceberg.prata.pedidos EXECUTE remove_orphan_files(retention_threshold => '7d');
~~~

> Na prática: agende a compactação como uma tarefa da própria DAG (depois da carga, uma vez por dia ou por semana). É o "rebuild de índice" do lakehouse.

## O que o optimize faz com os arquivos pequenos

Cada carga de hora em hora deixa arquivos pequenos. A compactação junta os menores que um limite em grupos perto do **tamanho-alvo** e reescreve cada grupo como um arquivo só. Os arquivos grandes ficam onde estão:

~~~py
import random

random.seed(7)
arquivos_mb = [round(random.uniform(1, 40), 1) for _ in range(60)] + [512.0, 480.0]
alvo, pequeno = 256, 100                      # tamanho-alvo e o que conta como pequeno

grupos, atual = [], []
for mb in sorted(m for m in arquivos_mb if m < pequeno):
    if sum(atual) + mb > alvo:
        grupos.append(atual)
        atual = []
    atual.append(mb)
if atual:
    grupos.append(atual)

grandes = [m for m in arquivos_mb if m >= pequeno]
depois = [round(sum(g), 1) for g in grupos] + grandes
print(f"antes:  {len(arquivos_mb)} arquivos, {sum(arquivos_mb):.0f} MB")
print(f"depois: {len(depois)} arquivos, {sum(depois):.0f} MB  -> {sorted(depois)}")
print("cada consulta passa a abrir", len(arquivos_mb) - len(depois), "arquivos a menos")
~~~

Mesmo volume, muito menos arquivos para abrir. Os arquivos antigos só saem do disco depois do ‹expire_snapshots›, porque os snapshots anteriores ainda apontam para eles.

## A lógica do MERGE, em pandas

O exercício implementa exatamente a semântica acima, para você enxergar cada caso:
`,
ex:{mode:"py",
enun:R`
Escreva ‹aplicar_merge(alvo, lote)› que devolve a tabela ‹alvo› atualizada (um novo DataFrame, ordenado por ‹id›, com as colunas ‹id›, ‹status›, ‹valor›, ‹alterado_em› e índice de 0 a n-1).

- ‹lote› tem as mesmas colunas mais ‹op› (‹"I"›, ‹"U"› ou ‹"D"›) e pode ter **o mesmo id mais de uma vez**: use só a linha de maior ‹alterado_em› de cada id;
- ‹D›: remove o id do alvo (se não existir, ignora);
- ‹I› ou ‹U›: se o id existe, substitui a linha; se não existe, insere.
`,
start:R`import pandas as pd

def aplicar_merge(alvo, lote):
    pass

alvo = pd.DataFrame({"id": [1, 2, 3], "status": ["aberto", "pago", "aberto"],
                     "valor": [100.0, 250.0, 80.0],
                     "alterado_em": ["2026-12-01 08:00", "2026-12-01 09:00", "2026-12-01 10:00"]})
lote = pd.DataFrame({"id": [1, 3, 4, 1, 5, 5],
                     "status": ["pago", "aberto", "aberto", "cancelado", "aberto", "aberto"],
                     "valor": [100.0, 80.0, 42.5, 100.0, 10.0, 10.0],
                     "alterado_em": ["2026-12-02 09:00", "2026-12-02 10:00", "2026-12-02 11:00",
                                     "2026-12-02 12:00", "2026-12-02 13:00", "2026-12-02 14:00"],
                     "op": ["U", "D", "I", "U", "I", "D"]})
print(aplicar_merge(alvo, lote))
`,
check:R`import pandas as pd
a = pd.DataFrame({"id": [1, 2, 3], "status": ["aberto", "pago", "aberto"], "valor": [100.0, 250.0, 80.0],
                  "alterado_em": ["2026-12-01 08:00", "2026-12-01 09:00", "2026-12-01 10:00"]})
l = pd.DataFrame({"id": [1, 3, 4, 1, 5, 5], "status": ["pago", "aberto", "aberto", "cancelado", "aberto", "aberto"],
                  "valor": [100.0, 80.0, 42.5, 100.0, 10.0, 10.0],
                  "alterado_em": ["2026-12-02 09:00", "2026-12-02 10:00", "2026-12-02 11:00", "2026-12-02 12:00", "2026-12-02 13:00", "2026-12-02 14:00"],
                  "op": ["U", "D", "I", "U", "I", "D"]})
a0 = a.copy()
r = aplicar_merge(a, l)
assert isinstance(r, pd.DataFrame), "Devolva um DataFrame."
assert list(r.columns) == ["id", "status", "valor", "alterado_em"], f"Colunas esperadas: id, status, valor, alterado_em (sem op). Vieram {list(r.columns)}."
assert r["id"].tolist() == [1, 2, 4], f"Depois do merge devem ficar os ids [1, 2, 4] (3 apagado; 5 criado e apagado no mesmo lote). Ficaram {r['id'].tolist()}."
assert r.loc[r["id"] == 1, "status"].iloc[0] == "cancelado", "O id 1 veio duas vezes no lote: vale a versão mais recente (cancelado)."
assert r.loc[r["id"] == 4, "valor"].iloc[0] == 42.5, "O id 4 é novo e deve ser inserido."
assert list(r.index) == list(range(len(r))), "O índice deve ir de 0 a n-1 (reset_index(drop=True))."
assert a.equals(a0), "Não altere o DataFrame alvo recebido: monte um novo."
r2 = aplicar_merge(r, l)
assert r2["id"].tolist() == [1, 2, 4] and r2.loc[r2["id"] == 1, "status"].iloc[0] == "cancelado", "Aplicar o mesmo lote de novo deve dar o mesmo resultado (idempotente)."
`,
sol:R`import pandas as pd

def aplicar_merge(alvo, lote):
    ult = (lote.sort_values("alterado_em")
               .drop_duplicates("id", keep="last"))           # versão mais recente de cada id
    resto = alvo[~alvo["id"].isin(ult["id"])]                # tira do alvo tudo o que o lote mexe
    novos = ult[ult["op"] != "D"].drop(columns="op")         # insere/atualiza o que não é delete
    return (pd.concat([resto, novos])
              .sort_values("id")
              .reset_index(drop=True))

alvo = pd.DataFrame({"id": [1, 2, 3], "status": ["aberto", "pago", "aberto"],
                     "valor": [100.0, 250.0, 80.0],
                     "alterado_em": ["2026-12-01 08:00", "2026-12-01 09:00", "2026-12-01 10:00"]})
lote = pd.DataFrame({"id": [1, 3, 4, 1, 5, 5],
                     "status": ["pago", "aberto", "aberto", "cancelado", "aberto", "aberto"],
                     "valor": [100.0, 80.0, 42.5, 100.0, 10.0, 10.0],
                     "alterado_em": ["2026-12-02 09:00", "2026-12-02 10:00", "2026-12-02 11:00",
                                     "2026-12-02 12:00", "2026-12-02 13:00", "2026-12-02 14:00"],
                     "op": ["U", "D", "I", "U", "I", "D"]})
print(aplicar_merge(alvo, lote))
`,
dica:R`Três passos: 1) ‹lote.sort_values("alterado_em").drop_duplicates("id", keep="last")›; 2) tire do alvo todos os ids que aparecem no lote (‹~alvo["id"].isin(...)›); 3) junte de volta (‹pd.concat›) as linhas do lote que não são ‹D›, sem a coluna ‹op›.`,
porque:R`"Tira tudo o que o lote mexe e põe de volta o que não é delete" é exatamente a lógica do copy-on-write: regravar o pedaço afetado.`},
q:[
["Por que deduplicar o lote antes do MERGE?",["Com id repetido, o MERGE falha ou aplica a versão errada","Para o MERGE gravar menos arquivos","Porque o MERGE só aceita lotes ordenados","Para manter o histórico das versões"],0,"Fique com a versão mais recente de cada chave."],
["No merge-on-read, o que um UPDATE grava?",["Arquivos de delete mais as linhas novas","Regrava os arquivos afetados inteiros","Só um log da alteração, aplicado na compactação","Uma partição nova com a tabela atualizada"],0,"A leitura combina os dados com os deletes. Regravar o arquivo inteiro é o copy-on-write."],
["O que resolve o acúmulo de arquivos de delete e arquivos pequenos?",["Compactação periódica (optimize / rewrite)","Expirar os snapshots antigos","Mudar para copy-on-write e esperar","Particionar por mais colunas"],0,"É a manutenção de rotina do lakehouse; expirar snapshots só apaga o que já não é usado."]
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

> Para praticar sem instalar nada: Google Colab com ‹!pip install pyspark›. Se pegar notebooks antigos que usam ‹findspark›, troque pelo pip.

## O Spark por dentro, em Python puro

O PySpark não roda no navegador, mas as ideias rodam. Primeiro, a **preguiça**: transformações só anotam; a ação executa, e o otimizador pode reordenar o plano. Aqui ele empurra para antes do cálculo caro o filtro que **não usa** a coluna calculada (é o predicate pushdown):

~~~py
class DataFrame:
    def __init__(self, linhas, plano=()):
        self.linhas, self.plano = linhas, list(plano)
    def filter(self, coluna, valor):                 # transformação: só anota
        return DataFrame(self.linhas, self.plano + [("filter", coluna, valor)])
    def with_column(self, nome, f):                  # transformação: só anota
        return DataFrame(self.linhas, self.plano + [("calc", nome, f)])
    def count(self):                                 # AÇÃO: agora roda
        calculadas = {p[1] for p in self.plano if p[0] == "calc"}
        cedo = [p for p in self.plano if p[0] == "filter" and p[1] not in calculadas]
        plano = cedo + [p for p in self.plano if p not in cedo]          # "otimizador"
        print("plano executado:", [f"{p[0]}({p[1]})" for p in plano])
        dados, calculos = self.linhas, 0
        for tipo, coluna, x in plano:
            if tipo == "filter":
                dados = [d for d in dados if d[coluna] == x]
            else:
                calculos += len(dados)
                dados = [{**d, coluna: x(d)} for d in dados]
        print("cálculos caros feitos:", calculos)
        return len(dados)

df = DataFrame([{"id": i, "linha": ["LF1", "LF2", "RHF", "LF3"][i % 4]} for i in range(1_000)])
r = (df.with_column("custo", lambda d: d["id"] ** 2)      # caro, escrito primeiro
       .filter("linha", "RHF"))
print("nada rodou ainda; o plano tem", len(r.plano), "passos")
print("count =", r.count())
~~~

Sem o otimizador, seriam 1000 cálculos caros; com o filtro empurrado, 250. Um filtro sobre ‹custo›, por outro lado, teria de ficar depois do cálculo.

Agora o **shuffle** e o **skew**. Um ‹groupBy› manda cada linha para a partição ‹hash(chave) % n›; se uma chave domina, uma partição fica com quase tudo. O **salting** acrescenta um sufixo aleatório à chave quente, espalha a carga e depois soma de novo:

~~~py
import random, zlib
from collections import Counter

random.seed(1)
eventos = ["LF1"] * 9000 + ["LF2"] * 500 + ["RHF"] * 500       # LF1 é a chave quente
n = 4
part = lambda chave: zlib.crc32(chave.encode()) % n

print("sem salting:", sorted(Counter(part(k) for k in eventos).values(), reverse=True))

salgadas = [f"{k}#{random.randrange(8)}" if k == "LF1" else k for k in eventos]
print("com salting:", sorted(Counter(part(k) for k in salgadas).values(), reverse=True))

parcial = Counter(salgadas)                                    # 1ª agregação, na chave salgada
final = Counter()
for k, v in parcial.items():
    final[k.split("#")[0]] += v                                # 2ª agregação, tira o sal
print(dict(final))
~~~

E por que o **broadcast** ganha quando uma das tabelas é pequena: a conta do que trafega pela rede.

~~~py
fato_gb, dim_gb, executores = 500, 0.05, 50

shuffle = fato_gb + dim_gb                  # as duas tabelas reembaralhadas pela chave
broadcast = dim_gb * executores             # só a pequena, copiada para cada executor
print(f"shuffle join:   {shuffle:8.1f} GB pela rede")
print(f"broadcast join: {broadcast:8.1f} GB pela rede")

dim_grande = 40
print(f"com dimensão de {dim_grande} GB, o broadcast mandaria {dim_grande * executores} GB: aí o shuffle volta a ganhar")
~~~
`,
ex:{mode:"py",
enun:R`
Faça à mão o que um ‹groupBy("linha").agg(sum("toneladas"))› faz num cluster. A função ‹particao(chave, n)› já está pronta (usa ‹crc32›, que dá o mesmo número em qualquer máquina; o ‹hash()› do Python muda a cada execução e não serve).

- ‹mapear(registros)›: recebe textos ‹"data;linha;toneladas"› e devolve a lista de pares ‹(linha, toneladas)› com toneladas como ‹float›, **descartando** as linhas com toneladas ‹0›;
- ‹embaralhar(pares, n)›: o shuffle. Devolve uma lista com ‹n› listas; cada par vai para a lista ‹particao(chave, n)›, mantendo a ordem de chegada;
- ‹reduzir(particoes)›: soma as toneladas por chave **dentro de cada partição** e junta tudo num dicionário ‹chave → total› (arredonde a 1 casa);
- ‹desbalanceamento(particoes)›: tamanho da maior partição dividido pela média dos tamanhos, arredondado a 2 casas (1.0 = perfeito; acima de 2 é skew).
`,
start:R`import zlib

def particao(chave, n):
    return zlib.crc32(chave.encode()) % n

def mapear(registros):
    pass

def embaralhar(pares, n):
    pass

def reduzir(particoes):
    pass

def desbalanceamento(particoes):
    pass


registros = ["2026-12-01;LF1;812.5", "2026-12-01;LF2;775.2", "2026-12-01;RHF;0",
             "2026-12-02;LF1;813.9", "2026-12-02;RHF;640.0", "2026-12-02;LF2;780.1"]
pares = mapear(registros)
parts = embaralhar(pares, 2)
print(parts)
print(reduzir(parts), desbalanceamento(parts))
`,
check:R`regs = ["2026-12-01;LF1;812.5", "2026-12-01;LF2;775.2", "2026-12-01;RHF;0",
        "2026-12-02;LF1;813.9", "2026-12-02;RHF;640.0", "2026-12-02;LF2;780.1", "2026-12-03;LF1;800"]
p = mapear(regs)
assert isinstance(p, list), "mapear deve devolver uma lista de pares."
assert p == [("LF1", 812.5), ("LF2", 775.2), ("LF1", 813.9), ("RHF", 640.0), ("LF2", 780.1), ("LF1", 800.0)], f"mapear deveria devolver os pares (linha, float) sem a linha com 0 toneladas; veio {p!r}."
for n in (1, 2, 3, 4):
    ps = embaralhar(p, n)
    assert isinstance(ps, list) and len(ps) == n, f"embaralhar(pares, {n}) deve devolver {n} listas (inclusive as vazias); veio {ps!r}."
    for i, lista in enumerate(ps):
        for k, _ in lista:
            assert particao(k, n) == i, f"Com n={n}, o par de {k} deveria estar na partição {particao(k, n)}, mas está na {i}. Use particao(chave, n) como índice."
    assert sum(len(x) for x in ps) == len(p), "Nenhum par pode sumir nem duplicar no shuffle."
    assert reduzir(ps) == {"LF1": 2426.4, "LF2": 1555.3, "RHF": 640.0}, f"reduzir deveria dar LF1 2426.4, LF2 1555.3, RHF 640.0 (n={n}); veio {reduzir(ps)!r}."
ps3 = embaralhar(p, 3)
assert [x for x in ps3[particao("LF1", 3)] if x[0] == "LF1"] == [("LF1", 812.5), ("LF1", 813.9), ("LF1", 800.0)], "Dentro da partição, mantenha a ordem de chegada dos pares."
assert desbalanceamento([[1, 2], [3, 4]]) == 1.0, "Duas partições do mesmo tamanho: desbalanceamento 1.0."
assert desbalanceamento([[1] * 9, [], [1]]) == 2.7, f"Partições de 9, 0 e 1 itens: maior 9 / média 3.33 = 2.7; veio {desbalanceamento([[1] * 9, [], [1]])!r}."
quente = [("LF1", 1.0)] * 90 + [("LF2", 1.0)] * 5 + [("RHF", 1.0)] * 5
assert desbalanceamento(embaralhar(quente, 4)) > 2, "Com uma chave tendo 90% das linhas, o desbalanceamento deve passar de 2 (skew)."
`,
sol:R`import zlib

def particao(chave, n):
    return zlib.crc32(chave.encode()) % n

def mapear(registros):
    pares = []
    for r in registros:
        _data, linha, ton = r.split(";")
        if float(ton) != 0:
            pares.append((linha, float(ton)))
    return pares

def embaralhar(pares, n):
    particoes = [[] for _ in range(n)]
    for chave, valor in pares:
        particoes[particao(chave, n)].append((chave, valor))
    return particoes

def reduzir(particoes):
    total = {}
    for lista in particoes:                      # cada executor cuida da sua partição
        parcial = {}
        for chave, valor in lista:
            parcial[chave] = parcial.get(chave, 0) + valor
        total.update(parcial)                    # a chave só existe numa partição
    return {k: round(v, 1) for k, v in total.items()}

def desbalanceamento(particoes):
    tamanhos = [len(x) for x in particoes]
    return round(max(tamanhos) / (sum(tamanhos) / len(tamanhos)), 2)


registros = ["2026-12-01;LF1;812.5", "2026-12-01;LF2;775.2", "2026-12-01;RHF;0",
             "2026-12-02;LF1;813.9", "2026-12-02;RHF;640.0", "2026-12-02;LF2;780.1"]
pares = mapear(registros)
parts = embaralhar(pares, 2)
print(parts)
print(reduzir(parts), desbalanceamento(parts))
`,
dica:R`‹particoes = [[] for _ in range(n)]› (não use ‹[[]] * n›: seriam n nomes para a mesma lista!). Depois, ‹particoes[particao(chave, n)].append(par)›. No ‹reduzir›, um dicionário com ‹.get(chave, 0) + valor›.`,
porque:R`Repare que o ‹reduzir› nunca precisa juntar a mesma chave vinda de partições diferentes: o shuffle garantiu que cada chave mora numa partição só. É por isso que o groupBy precisa do shuffle, e por isso uma chave quente sobrecarrega um executor.`},
faca:[
"Abrir um notebook no Google Colab e rodar ‹!pip install pyspark› e ‹SparkSession.builder.getOrCreate()›",
"Ler um CSV ou Parquet de exemplo, fazer um ‹groupBy().agg()› e ver o resultado com ‹show()›",
"Rodar ‹explain()› num join e achar o ‹Exchange› (shuffle) no plano; repetir com ‹F.broadcast()› e comparar",
"Refazer no PySpark uma consulta do laboratório SQL → DataFrame do mapa"
],
q:[
["Qual destas é uma ação no Spark?",["filter","count","withColumn","groupBy"],1,"Ações disparam a execução; as outras só montam o plano."],
["O que é shuffle?",["Trocar a ordem das colunas no plano","Dividir um arquivo grande em partições","Redistribuir dados entre máquinas pela rede, por chave","Embaralhar as linhas para amostragem"],2,"É a operação mais cara: groupBy, join e orderBy causam shuffle."],
["Quando usar broadcast join?",["Duas tabelas enormes","Quando as duas estão particionadas pela mesma chave","Uma tabela pequena com uma grande","Quando a junção é por mais de uma coluna"],2,"A pequena vai inteira para cada executor e a grande não precisa ser reembaralhada."]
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

## Janelas e watermark

Em streaming, "soma por minuto" é uma **janela**. O problema: eventos chegam **atrasados** (rede, sensor que reconecta). O **watermark** diz até quando esperar: "aceito atraso de até X; depois disso, fecho a janela e publico". Rode e veja o evento das 08:00:50 que chegou tarde demais:

~~~py
from datetime import datetime, timedelta

def ts(hms):
    return datetime.fromisoformat("2026-12-08T" + hms)

# (hora do evento, valor), na ORDEM EM QUE CHEGARAM
chegadas = [("08:00:05", 10), ("08:00:40", 5), ("08:01:10", 7), ("08:00:55", 3),
            ("08:02:20", 4), ("08:00:50", 9), ("08:02:59", 1), ("08:03:30", 2)]
atraso_aceito = timedelta(seconds=30)

janelas, fechadas, maior_visto = {}, {}, None
for hora, valor in chegadas:
    t = ts(hora)
    maior_visto = t if maior_visto is None else max(maior_visto, t)
    watermark = maior_visto - atraso_aceito
    inicio = t.replace(second=0)
    if inicio + timedelta(minutes=1) <= watermark and inicio not in janelas:
        print(f"{hora} chegou depois do watermark ({watermark:%H:%M:%S}): descartado")
        continue
    janelas[inicio] = janelas.get(inicio, 0) + valor
    for ini in sorted(janelas):
        if ini + timedelta(minutes=1) <= watermark:
            fechadas[ini] = janelas.pop(ini)
            print(f"janela {ini:%H:%M} fechada e publicada: {fechadas[ini]}")

print("ainda abertas:", {f"{k:%H:%M}": v for k, v in janelas.items()})
~~~

Aumentar o atraso aceito perde menos eventos, mas o resultado demora mais a sair (e ocupa mais memória). É a troca que todo pipeline de streaming faz.
`,
ex:{mode:"py",
enun:R`
Simule um consumidor Kafka com entrega **at-least-once**. A partição é uma lista de mensagens ‹(offset, id_evento, sensor, valor)›; o produtor às vezes reenvia (o mesmo ‹id_evento› em outro offset), e o consumidor pode cair depois de processar e **antes** de gravar o offset.

- ‹processar(msg, estado)›: ‹estado› é ‹{"totais": {}, "vistos": set()}›. Se o ‹id_evento› já foi visto, ignora e devolve ‹False›; senão soma ‹valor› em ‹estado["totais"][sensor]›, marca como visto e devolve ‹True› (é o consumidor **idempotente**);
- ‹consumir(particao, offset, estado, max_msgs)›: lê até ‹max_msgs› mensagens a partir do ‹offset› (as de offset ‹>= offset›, em ordem), processa cada uma e devolve o **próximo offset a commitar** (o último lido + 1; se não leu nada, o próprio ‹offset›).

A verificação vai derrubar o seu consumidor no meio do caminho e religar a partir do último offset commitado: os totais têm de sair certos mesmo assim.
`,
start:R`def processar(msg, estado):
    pass

def consumir(particao, offset, estado, max_msgs):
    pass


particao = [(0, "e1", "T1", 10), (1, "e2", "T2", 5), (2, "e3", "T1", 7),
            (3, "e2", "T2", 5), (4, "e4", "T1", 1), (5, "e5", "T2", 2)]
estado = {"totais": {}, "vistos": set()}
commit = consumir(particao, 0, estado, 4)
print("offset commitado:", commit, estado["totais"])
`,
check:R`P = [(0, "e1", "T1", 10), (1, "e2", "T2", 5), (2, "e3", "T1", 7), (3, "e2", "T2", 5),
     (4, "e4", "T1", 1), (5, "e5", "T2", 2), (6, "e6", "T1", 4)]
e = {"totais": {}, "vistos": set()}
assert processar(P[0], e) is True, "processar de uma mensagem nova deve devolver True."
assert e["totais"] == {"T1": 10}, f"Depois de processar e1, os totais deveriam ser {{'T1': 10}}; ficaram {e['totais']!r}."
assert processar(P[0], e) is False and e["totais"] == {"T1": 10}, "Processar a MESMA mensagem de novo deve devolver False e não somar de novo (idempotência)."
e = {"totais": {}, "vistos": set()}
c = consumir(P, 0, e, 3)
assert c == 3, f"Lendo 3 mensagens a partir do offset 0, o próximo offset a commitar é 3; veio {c!r}."
assert e["totais"] == {"T1": 17, "T2": 5}, f"Depois dos offsets 0 a 2, totais esperados T1=17, T2=5; vieram {e['totais']!r}."
c = consumir(P, c, e, 2)
assert c == 5, f"Do offset 3, lendo 2, o próximo commit é 5; veio {c!r}."
assert e["totais"] == {"T1": 18, "T2": 5}, f"O offset 3 é o e2 reenviado pelo produtor: não pode somar de novo. Esperado T1=18, T2=5; veio {e['totais']!r}."
_perdido = consumir(P, c, e, 1)        # processou o offset 5 e CAIU antes do commit
c = consumir(P, c, e, 10)              # religou do último commit (5): o offset 5 chega de novo
assert c == 7, f"Depois de ler tudo, o próximo offset é 7; veio {c!r}."
assert e["totais"] == {"T1": 22, "T2": 7}, f"Com a queda, o offset 5 foi entregue duas vezes (at-least-once). Totais certos: T1=22, T2=7; vieram {e['totais']!r}."
assert consumir(P, 7, e, 5) == 7, "Sem mensagens novas, consumir devolve o mesmo offset."
e2 = {"totais": {}, "vistos": set()}
assert consumir(P, 4, e2, 2) == 6 and e2["totais"] == {"T1": 1, "T2": 2}, "consumir deve começar no offset pedido (aqui, 4), não no começo da partição."
`,
sol:R`def processar(msg, estado):
    _offset, id_evento, sensor, valor = msg
    if id_evento in estado["vistos"]:
        return False                                  # repetida: efeito zero
    estado["totais"][sensor] = estado["totais"].get(sensor, 0) + valor
    estado["vistos"].add(id_evento)
    return True

def consumir(particao, offset, estado, max_msgs):
    lote = [m for m in particao if m[0] >= offset][:max_msgs]
    for msg in lote:
        processar(msg, estado)
    return lote[-1][0] + 1 if lote else offset


particao = [(0, "e1", "T1", 10), (1, "e2", "T2", 5), (2, "e3", "T1", 7),
            (3, "e2", "T2", 5), (4, "e4", "T1", 1), (5, "e5", "T2", 2)]
estado = {"totais": {}, "vistos": set()}
commit = consumir(particao, 0, estado, 4)
print("offset commitado:", commit, estado["totais"])
`,
dica:R`Desempacote a mensagem: ‹_offset, id_evento, sensor, valor = msg›. No ‹consumir›, ‹[m for m in particao if m[0] >= offset][:max_msgs]› pega o lote; o retorno é ‹lote[-1][0] + 1›, ou ‹offset› se o lote vier vazio.`,
porque:R`Em produção, "vistos" é a chave primária da tabela de destino (um upsert/MERGE por id_evento) e o commit do offset vem depois da gravação. Assim, cair no meio só causa reprocessamento, nunca perda nem duplicidade.`},
faca:[
"No Trino do seu lake, rodar ‹EXPLAIN ANALYZE› numa consulta com e sem filtro de partição e comparar os dados lidos",
"Instalar o DuckDB (‹pip install duckdb›) e consultar um arquivo Parquet direto: ‹duckdb.sql(\"SELECT ... FROM 'arquivo.parquet'\")›",
"Subir um Kafka com docker compose (imagem oficial, modo KRaft), criar um tópico e produzir/consumir mensagens pelo terminal"
],
q:[
["No Athena, o que mais reduz o custo de uma consulta?",["Selecionar só as colunas necessárias e filtrar pela partição","Usar ‹LIMIT› no fim","Rodar fora do horário comercial","Ordenar o resultado"],0,"O custo é pelo volume lido; ‹LIMIT› não reduz o que é varrido na maioria das consultas."],
["No Kafka, a ordem dos eventos é garantida:",["No tópico inteiro","Só com entrega exactly-once","Dentro de cada partição","Por consumidor, em qualquer partição"],2,"Eventos da mesma chave vão para a mesma partição e mantêm a ordem."],
["Com entrega at-least-once, o consumidor deve ser:",["Único no grupo","Idempotente","Síncrono","Mais rápido que o produtor"],1,"Mensagens podem chegar repetidas; o efeito tem de ser o mesmo."]
]}
]});
}
