{
const R=String.raw;
const PROD=R`import sqlite3 as _sq
_db = _sq.connect(":memory:")
_db.executescript("""
CREATE TABLE producao(data TEXT, linha TEXT, turno TEXT, toneladas REAL);
INSERT INTO producao VALUES
 ('2026-12-01','LF1','A',410.5),('2026-12-01','LF1','B',402.0),('2026-12-02','LF1','A',398.2),('2026-12-02','LF1','B',415.7),
 ('2026-12-03','LF1','A',405.1),('2026-12-03','LF1','B',388.4),('2026-12-04','LF1','A',420.3),('2026-12-04','LF1','B',411.9),
 ('2026-12-01','LF2','A',380.0),('2026-12-01','LF2','B',395.2),('2026-12-02','LF2','A',401.3),('2026-12-02','LF2','B',377.8),
 ('2026-12-03','LF2','A',390.6),('2026-12-03','LF2','B',399.9),('2026-12-04','LF2','A',372.4),('2026-12-04','LF2','B',385.0),
 ('2026-12-01','RHF','A',330.2),('2026-12-01','RHF','B',325.0),('2026-12-02','RHF','A',318.7),('2026-12-02','RHF','B',340.1),
 ('2026-12-03','RHF','A',0.0),('2026-12-03','RHF','B',210.5),('2026-12-04','RHF','A',335.8),('2026-12-04','RHF','B',329.4);
CREATE TABLE cadastro_raw(id INTEGER, nome TEXT, setor TEXT, atualizado_em TEXT);
INSERT INTO cadastro_raw VALUES
 (1,'Ana','Aciaria','2026-11-01 08:00'),(1,'Ana','Laminação','2026-11-20 14:30'),
 (2,'Bruno','Utilidades','2026-10-15 09:10'),
 (3,'Carla','Aciaria','2026-11-05 07:00'),(3,'Carla','Aciaria','2026-11-05 07:00'),(3,'Carla S.','Aciaria','2026-12-01 10:00'),
 (4,'Davi','Logística','2026-12-02 16:45');
CREATE TABLE equipe(id INTEGER PRIMARY KEY, nome TEXT, cargo TEXT, gestor_id INTEGER);
INSERT INTO equipe VALUES
 (1,'Ana','Diretora',NULL),(2,'Marta','Gerente Aciaria',1),(3,'Paulo','Gerente Laminação',1),
 (4,'Rita','Coordenadora',2),(5,'Caio','Técnico',4),(6,'Bia','Técnica',4),
 (7,'Leo','Coordenador',3),(8,'Duda','Técnica',7),(9,'Igor','Analista',2);
CREATE TABLE execucoes(job TEXT, data TEXT, ok INTEGER);
""")
_falhas = {("dump_erp", 4), ("dump_erp", 8), ("carga_mes", 9)}
_db.executemany("INSERT INTO execucoes VALUES (?, ?, ?)",
    [(j, f"2026-12-{d:02d}", 0 if (j, d) in _falhas else 1)
     for j in ("dump_erp", "carga_mes") for d in range(1, 11) if not (j == "carga_mes" and d == 6)])
`;
const STAR=PROD+R`
_db.executescript("""
CREATE TABLE dim_data(sk_data INTEGER PRIMARY KEY, data TEXT, dia_semana TEXT, mes INTEGER, ano INTEGER);
INSERT INTO dim_data VALUES (20261201,'2026-12-01','terça',12,2026),(20261202,'2026-12-02','quarta',12,2026),
 (20261203,'2026-12-03','quinta',12,2026),(20261204,'2026-12-04','sexta',12,2026);
CREATE TABLE dim_linha(sk_linha INTEGER PRIMARY KEY, linha TEXT, area TEXT, capacidade_dia REAL);
INSERT INTO dim_linha VALUES (-1,'(desconhecida)','(desconhecida)',NULL),(1,'LF1','Aciaria',850),(2,'LF2','Aciaria',850),(3,'RHF','Laminação',700);
CREATE TABLE fato_producao(sk_data INTEGER, sk_linha INTEGER, turno TEXT, toneladas REAL);
INSERT INTO fato_producao
 SELECT d.sk_data, l.sk_linha, p.turno, p.toneladas
 FROM producao p JOIN dim_data d ON d.data = p.data JOIN dim_linha l ON l.linha = p.linha;
CREATE TABLE stg_producao(data TEXT, linha TEXT, turno TEXT, toneladas REAL);
INSERT INTO stg_producao VALUES ('2026-12-04','LF1','A',420.3),('2026-12-04','RHF','B',329.4),('2026-12-04','LF3','A',150.0);
""")
`;
const A=window.AULAS=window.AULAS||[];

A.push({
id:"sq",t:"SQL analítico",c:"#c79bff",fase:"Trilha · fase 2",prep:PROD,
aulas:[

{id:"sq-1",t:"CTEs: consultas em camadas",min:25,tr:["c13"],
body:R`
Nesta fase você escreve SQL de verdade, e ele roda aqui na página (num SQLite em memória). A tabela ‹producao› tem a produção por ‹data›, ‹linha› e ‹turno›. Aperte **▶ Rodar**:

~~~sql
SELECT * FROM producao WHERE data = '2026-12-01'
~~~

## A CTE: dar nome a um passo

Consulta analítica quase sempre tem etapas: primeiro agregue, depois compare, depois filtre. Com subconsulta, isso vira uma cebola difícil de ler. Com **CTE** (‹WITH›), cada etapa ganha um nome e você lê de cima para baixo:

~~~sql
WITH por_dia AS (                      -- passo 1: total por linha e dia
    SELECT linha, data, SUM(toneladas) AS total
    FROM producao
    GROUP BY linha, data
)
SELECT linha,                          -- passo 2: estatística dos dias
       ROUND(AVG(total), 1) AS media_dia,
       MIN(total) AS pior_dia,
       MAX(total) AS melhor_dia
FROM por_dia
GROUP BY linha
ORDER BY media_dia DESC
~~~

## Várias CTEs em sequência

Separe com vírgula. Cada uma pode usar as anteriores, como variáveis temporárias de uma procedure, só que sem tabela temporária:

~~~sql
WITH por_dia AS (
    SELECT linha, data, SUM(toneladas) AS total
    FROM producao GROUP BY linha, data
),
media AS (
    SELECT linha, AVG(total) AS media FROM por_dia GROUP BY linha
)
SELECT p.linha, p.data, p.total, ROUND(m.media, 1) AS media_linha
FROM por_dia p
JOIN media m ON m.linha = p.linha
WHERE p.total < m.media * 0.8          -- dias 20% abaixo da média da linha
~~~

> CTE é sobre **legibilidade**: na maioria dos bancos, o otimizador trata como uma subconsulta. Se a mesma CTE pesada é lida várias vezes, materializar numa tabela temporária pode sair mais barato. Em dbt (fase 3), todo modelo é escrito assim, em camadas de CTE.
`,
ex:{mode:"sql",
enun:R`
Escreva uma consulta com CTE que traga, para cada **linha** cuja média de produção **diária** seja maior que 700 toneladas, as colunas:

- ‹linha›;
- ‹media_diaria›: a média dos totais diários, com ‹ROUND(..., 1)›;
- ‹dias›: quantos dias a linha produziu.

Primeiro some por linha e dia na CTE; depois tire a média.
`,
start:R`WITH por_dia AS (
    -- total por linha e dia
    SELECT ...
)
SELECT ...
`,
sol:R`WITH por_dia AS (
    SELECT linha, data, SUM(toneladas) AS total
    FROM producao
    GROUP BY linha, data
)
SELECT linha,
       ROUND(AVG(total), 1) AS media_diaria,
       COUNT(*) AS dias
FROM por_dia
GROUP BY linha
HAVING AVG(total) > 700
`,
dica:R`Na CTE: ‹SELECT linha, data, SUM(toneladas) AS total FROM producao GROUP BY linha, data›. Fora: agrupe por linha e use ‹HAVING AVG(total) > 700›.`,
porque:R`A média dos totais diários é diferente da média das linhas de turno: por isso o passo intermediário. A RHF fica de fora por causa do dia 03, com um turno parado.`},
q:[
["Qual a principal vantagem da CTE?",["Sempre é mais rápida","Cria um índice","Deixa a consulta em etapas legíveis","Grava os dados em disco"],2,"É uma questão de clareza; o desempenho costuma ser igual ao da subconsulta."],
["Como declarar duas CTEs?",["‹WITH a AS (...), b AS (...)›","‹WITH a AS (...) WITH b AS (...)›","‹WITH a AS (...) AND b AS (...)›","‹WITH a AS (...); WITH b AS (...)›"],0,"Um WITH só, CTEs separadas por vírgula. Repetir WITH dá erro de sintaxe, e o ponto e vírgula encerra o comando, então a segunda nem enxerga a primeira."],
["Uma CTE pode usar outra declarada antes dela?",["Não: cada CTE só enxerga as tabelas do banco","Sim: cada CTE enxerga as declaradas antes dela","Só se for recursiva","Sim, mas só a imediatamente anterior"],1,"Cada CTE enxerga todas as anteriores do mesmo WITH, o que permite montar a consulta em etapas."]
]},

{id:"sq-2",t:"Window functions: ranking sem perder linhas",min:30,tr:["c13"],
body:R`
O GROUP BY **resume** as linhas: de 24 registros, sobram 3. A **window function** calcula sobre um grupo de linhas (a "janela"), mas **mantém todas elas**. A sintaxe é sempre ‹função() OVER (PARTITION BY ... ORDER BY ...)›:

- ‹PARTITION BY›: em que grupos dividir (como o GROUP BY, mas sem juntar as linhas);
- ‹ORDER BY›: em que ordem percorrer dentro de cada grupo.

~~~sql
SELECT linha, data, turno, toneladas,
       SUM(toneladas) OVER (PARTITION BY linha) AS total_linha,
       ROUND(100.0 * toneladas / SUM(toneladas) OVER (PARTITION BY linha), 1) AS pct_da_linha
FROM producao
WHERE data = '2026-12-01'
~~~

Cada linha continua lá, e ganhou o total do seu grupo ao lado. Fazer isso com GROUP BY exigiria um JOIN da tabela com ela mesma.

## Ranking: ROW_NUMBER, RANK e DENSE_RANK

~~~sql
SELECT linha, data, turno, toneladas,
       ROW_NUMBER() OVER (PARTITION BY linha ORDER BY toneladas DESC) AS rn,
       RANK()       OVER (PARTITION BY linha ORDER BY toneladas DESC) AS rk
FROM producao
ORDER BY linha, rn
~~~

| Função | Empate em 1º lugar | Próximo |
| ‹ROW_NUMBER()› | 1, 2 (desempata de qualquer jeito) | 3 |
| ‹RANK()› | 1, 1 | 3 (pula) |
| ‹DENSE_RANK()› | 1, 1 | 2 (não pula) |

## O top N por grupo

Window function não pode ir no WHERE (ela é calculada depois dele). Por isso o padrão é: calcule numa CTE e filtre fora.

~~~sql
WITH r AS (
    SELECT linha, data, turno, toneladas,
           ROW_NUMBER() OVER (PARTITION BY linha ORDER BY toneladas ASC) AS rn
    FROM producao
)
SELECT linha, data, turno, toneladas
FROM r
WHERE rn <= 2                -- os 2 piores turnos de cada linha
ORDER BY linha, rn
~~~

> ‹NTILE(4) OVER (ORDER BY x)› divide em quartis; ‹FIRST_VALUE(x) OVER (...)› pega o primeiro valor da janela. As mesmas funções existem no SQL Server, Oracle, PostgreSQL, Trino e Spark SQL.
`,
ex:{mode:"sql",
enun:R`
Para cada **linha**, traga o **turno de maior produção** de todo o período: as colunas ‹linha›, ‹data›, ‹turno› e ‹toneladas›, uma linha de resultado por linha de produção. Use ‹ROW_NUMBER()›.
`,
start:R`WITH r AS (
    SELECT linha, data, turno, toneladas,
           ...
    FROM producao
)
SELECT ...
`,
sol:R`WITH r AS (
    SELECT linha, data, turno, toneladas,
           ROW_NUMBER() OVER (PARTITION BY linha ORDER BY toneladas DESC) AS rn
    FROM producao
)
SELECT linha, data, turno, toneladas
FROM r
WHERE rn = 1
`,
dica:R`‹ROW_NUMBER() OVER (PARTITION BY linha ORDER BY toneladas DESC) AS rn› dentro da CTE; fora, ‹WHERE rn = 1›. Não traga a coluna rn no SELECT final.`},
q:[
["Qual a diferença entre GROUP BY e window function?",["A window function exige GROUP BY junto","PARTITION BY também agrupa e reduz as linhas","A window function mantém todas as linhas","Window function só aceita ROW_NUMBER e RANK"],2,"PARTITION BY divide em grupos mas não colapsa: cada linha continua lá com o resultado ao lado. Não precisa de GROUP BY e aceita SUM, AVG, COUNT etc."],
["Com empate em 1º, o ‹RANK()› do próximo valor é:",["3","1","2","Nulo"],0,"O RANK pula posições depois do empate; o DENSE_RANK não."],
["Por que filtrar ‹rn = 1› fora, numa CTE?",["O WHERE roda antes da window function existir","Porque a CTE materializa e fica mais rápido","O alias ‹rn› só não vale no WHERE; o ‹ROW_NUMBER()› direto vale","Para o ORDER BY da janela ser respeitado"],0,"Não é só o alias: nem o ‹ROW_NUMBER()› escrito por extenso pode ir no WHERE, que é avaliado antes das window functions. Por isso calcula dentro e filtra fora."]
]},

{id:"sq-3",t:"LAG, LEAD e acumulados",min:25,tr:["c13"],
body:R`
## Comparar com a linha anterior

‹LAG(coluna)› traz o valor da linha **anterior** dentro da janela; ‹LEAD(coluna)›, o da **próxima**. Acabou o JOIN da tabela com ela mesma por "data - 1":

~~~sql
WITH por_dia AS (
    SELECT linha, data, SUM(toneladas) AS total
    FROM producao GROUP BY linha, data
)
SELECT linha, data, total,
       LAG(total)  OVER (PARTITION BY linha ORDER BY data) AS dia_anterior,
       LEAD(total) OVER (PARTITION BY linha ORDER BY data) AS dia_seguinte
FROM por_dia
ORDER BY linha, data
~~~

Na primeira data de cada linha não há anterior, e o LAG devolve NULL. ‹LAG(total, 1, 0)› troca esse NULL por 0; ‹LAG(total, 7)› olha sete linhas para trás.

## Acumulado e média móvel

Com ‹ORDER BY› dentro do OVER, ‹SUM› vira acumulado. O ‹ROWS BETWEEN› define a moldura da janela:

~~~sql
WITH por_dia AS (
    SELECT linha, data, SUM(toneladas) AS total
    FROM producao GROUP BY linha, data
)
SELECT linha, data, total,
       SUM(total) OVER (PARTITION BY linha ORDER BY data
                        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS acumulado,
       ROUND(AVG(total) OVER (PARTITION BY linha ORDER BY data
                        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 1) AS media_3_dias
FROM por_dia
ORDER BY linha, data
~~~

> Sempre escreva o ‹ROWS BETWEEN›. Sem ele, com ORDER BY, o padrão é ‹RANGE ... CURRENT ROW›, que trata datas repetidas como uma coisa só e dá resultados que confundem.

## E o ROLLUP?

Subtotais e total geral numa consulta só: ‹GROUP BY ROLLUP(linha, data)› no SQL Server, Oracle, PostgreSQL e Trino, ou ‹GROUPING SETS ((linha, data), (linha), ())› para escolher cada nível. O SQLite destas aulas não tem esse recurso; o equivalente é um ‹UNION ALL› de agregações:

~~~sql
SELECT linha, SUM(toneladas) AS total FROM producao GROUP BY linha
UNION ALL
SELECT 'TOTAL', SUM(toneladas) FROM producao
~~~
`,
ex:{mode:"sql",ordem:true,
enun:R`
Para cada linha e dia, traga: ‹linha›, ‹data›, ‹total› (soma do dia), ‹anterior› (total do dia anterior da mesma linha) e ‹variacao› (‹total - anterior›, arredondado com ‹ROUND(..., 1)›). Ordene por ‹linha› e ‹data›.

No primeiro dia de cada linha, ‹anterior› e ‹variacao› ficam nulos.
`,
start:R`WITH por_dia AS (
    SELECT linha, data, SUM(toneladas) AS total
    FROM producao
    GROUP BY linha, data
)
SELECT ...
`,
sol:R`WITH por_dia AS (
    SELECT linha, data, SUM(toneladas) AS total
    FROM producao
    GROUP BY linha, data
),
com_lag AS (
    SELECT linha, data, total,
           LAG(total) OVER (PARTITION BY linha ORDER BY data) AS anterior
    FROM por_dia
)
SELECT linha, data, total, anterior, ROUND(total - anterior, 1) AS variacao
FROM com_lag
ORDER BY linha, data
`,
dica:R`Calcule o ‹LAG(total) OVER (PARTITION BY linha ORDER BY data) AS anterior› numa segunda CTE; no SELECT final, ‹ROUND(total - anterior, 1)›. Ou repita a expressão do LAG dentro do ROUND.`},
q:[
["O que ‹LAG(x)› devolve na primeira linha da janela?",["0","NULL","O próprio x","Um erro"],1,"Não há linha anterior. Use ‹LAG(x, 1, 0)› para trocar por 0."],
["Como fazer um acumulado?",["‹SUM(x) GROUP BY d›","‹CUMSUM(x)›","‹ROLLUP(x)›","‹SUM(x) OVER (ORDER BY d ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)›"],3,"A moldura vai do começo da janela até a linha atual."],
["‹LEAD(x)› traz:",["A próxima linha","A linha anterior","O primeiro valor","O maior valor"],0,"LEAD olha para frente; LAG para trás."]
]},

{id:"sq-4",t:"Deduplicar e pegar a versão mais recente",min:20,tr:["c13"],
body:R`
Na engenharia de dados, a mesma chave chega várias vezes: a carga rodou de novo, o sistema mandou a alteração, o arquivo veio duplicado. A pergunta mais comum do mundo é "**qual a versão mais recente de cada registro?**". A tabela ‹cadastro_raw› tem esse problema:

~~~sql
SELECT * FROM cadastro_raw ORDER BY id, atualizado_em
~~~

O id 1 mudou de setor, o 3 veio duplicado e depois mudou de nome.

## O padrão: ROW_NUMBER = 1

Numere as versões de cada chave da mais nova para a mais velha e fique com a número 1:

~~~sql
WITH v AS (
    SELECT *,
           ROW_NUMBER() OVER (PARTITION BY id ORDER BY atualizado_em DESC) AS rn
    FROM cadastro_raw
)
SELECT id, nome, setor, atualizado_em
FROM v
WHERE rn = 1
ORDER BY id
~~~

Esse padrão aparece em toda camada **prata** de um lake e no ‹MERGE› de cargas incrementais (fase 3).

## Duplicata exata

Quando as linhas são idênticas em tudo, ‹SELECT DISTINCT› resolve. Para **achar** duplicatas antes de decidir:

~~~sql
SELECT id, atualizado_em, COUNT(*) AS vezes
FROM cadastro_raw
GROUP BY id, atualizado_em
HAVING COUNT(*) > 1
~~~

> No Trino, Spark e Snowflake existe o atalho ‹QUALIFY›: ‹SELECT * FROM t QUALIFY ROW_NUMBER() OVER (...) = 1›. Sem precisar da CTE. No SQL Server e Oracle, use a CTE.
`,
ex:{mode:"sql",
enun:R`
Monte o "estado atual" do cadastro: uma linha por ‹id›, com a versão de ‹atualizado_em› mais recente. Colunas: ‹id›, ‹nome›, ‹setor›.

Depois, **conte quantos funcionários há por setor** nesse estado atual. O resultado final tem as colunas ‹setor› e ‹qtd›.
`,
start:R`WITH atual AS (
    SELECT ...
)
SELECT ...
`,
sol:R`WITH versoes AS (
    SELECT id, nome, setor,
           ROW_NUMBER() OVER (PARTITION BY id ORDER BY atualizado_em DESC) AS rn
    FROM cadastro_raw
),
atual AS (
    SELECT id, nome, setor FROM versoes WHERE rn = 1
)
SELECT setor, COUNT(*) AS qtd
FROM atual
GROUP BY setor
`,
dica:R`Uma CTE com ‹ROW_NUMBER() OVER (PARTITION BY id ORDER BY atualizado_em DESC) AS rn›, outra (ou o WHERE) com ‹rn = 1›, e no fim ‹GROUP BY setor›.`,
porque:R`O esperado é Aciaria 1 (Carla S.), Laminação 1 (Ana mudou), Utilidades 1 e Logística 1. Contar sobre a tabela crua daria Aciaria 4.`},
q:[
["Qual o padrão para pegar a versão mais recente de cada chave?",["‹MAX(data)› com GROUP BY em todas as colunas","‹TOP 1 ... ORDER BY data DESC›","‹ROW_NUMBER()› por chave, data DESC, e ficar com 1","‹DISTINCT› nas colunas da chave e da data"],2,"Agrupar por todas as colunas devolve uma linha por versão diferente; TOP 1 traz uma linha da tabela inteira, não por chave. Numere por chave, da mais nova para a mais velha, e fique com a 1."],
["‹DISTINCT› resolve quando:",["As linhas são idênticas em todas as colunas","As versões têm datas de carga diferentes","Só a chave se repete, com valores diferentes","Aplicado só na coluna da chave, como ‹DISTINCT(chave)›"],0,"DISTINCT só remove linhas iguais em todas as colunas do SELECT; uma data de carga diferente já torna a linha distinta. E ‹DISTINCT(chave)› não é por coluna: os parênteses são ignorados."],
["‹QUALIFY› serve para:",["Filtrar pelo resultado de uma window function sem CTE","Filtrar agregados, como um HAVING sem GROUP BY","Definir a partição da janela no lugar de PARTITION BY","Filtrar linhas antes da window function calcular"],0,"Ele roda depois das window functions (agregado é com HAVING, e filtrar antes é o WHERE). Existe no Trino, Spark, Snowflake e BigQuery."]
]},

{id:"sq-5",t:"CTE recursiva: hierarquias e árvores",min:25,tr:["c13"],
body:R`
Organograma, plano de contas, estrutura de produto (o que vai dentro do quê), dependência entre jobs: tudo isso é uma **árvore** guardada numa tabela que aponta para ela mesma. A tabela ‹equipe› tem o ‹gestor_id› de cada pessoa:

~~~sql
SELECT * FROM equipe
~~~

Com JOIN comum você sobe ou desce **um** nível por vez. Para andar a árvore inteira, sem saber quantos níveis ela tem, existe a **CTE recursiva**.

## A estrutura

Toda CTE recursiva tem duas partes, unidas por ‹UNION ALL›:

1. **âncora**: o ponto de partida (roda uma vez);
2. **parte recursiva**: junta a própria CTE com a tabela para achar o próximo nível. Repete até não achar mais ninguém.

~~~sql
WITH RECURSIVE abaixo AS (
    SELECT id, nome, cargo, 0 AS nivel          -- âncora: a diretora
    FROM equipe WHERE gestor_id IS NULL
    UNION ALL
    SELECT e.id, e.nome, e.cargo, a.nivel + 1   -- recursão: quem tem gestor na CTE
    FROM equipe e
    JOIN abaixo a ON e.gestor_id = a.id
)
SELECT nivel, nome, cargo FROM abaixo ORDER BY nivel, nome
~~~

## Montando o caminho

Dá para carregar informação de nível em nível, como o caminho até a raiz:

~~~sql
WITH RECURSIVE arvore AS (
    SELECT id, nome, nome AS caminho FROM equipe WHERE gestor_id IS NULL
    UNION ALL
    SELECT e.id, e.nome, a.caminho || ' > ' || e.nome
    FROM equipe e JOIN arvore a ON e.gestor_id = a.id
)
SELECT caminho FROM arvore ORDER BY caminho
~~~

## Diferenças entre bancos

| Banco | Escrita |
| SQL Server | ‹WITH abaixo AS (...)› (sem a palavra RECURSIVE); limite padrão de 100 níveis (‹OPTION (MAXRECURSION 0)›) |
| PostgreSQL, SQLite, MySQL, Trino | ‹WITH RECURSIVE› |
| Oracle | as duas: ‹WITH› recursivo ou o clássico ‹CONNECT BY PRIOR id = gestor_id› |

> Cuidado com ciclos (A gestor de B, B gestor de A): a recursão não termina. Por isso o SQL Server tem o limite de níveis; em outros bancos, guarde o caminho e pare quando o id já estiver nele.
`,
ex:{mode:"sql",
enun:R`
Liste **todo mundo abaixo da Marta** (id 2), direta ou indiretamente, sem incluir a própria Marta. Colunas: ‹nome› e ‹nivel›, em que quem responde direto para ela é nível 1, quem responde para esses é nível 2, e assim por diante.
`,
start:R`WITH RECURSIVE abaixo AS (
    -- âncora: quem responde direto para a Marta (id 2)

    UNION ALL
    -- recursão
)
SELECT nome, nivel FROM abaixo
`,
sol:R`WITH RECURSIVE abaixo AS (
    SELECT id, nome, 1 AS nivel FROM equipe WHERE gestor_id = 2
    UNION ALL
    SELECT e.id, e.nome, a.nivel + 1
    FROM equipe e JOIN abaixo a ON e.gestor_id = a.id
)
SELECT nome, nivel FROM abaixo
`,
dica:R`Âncora: ‹SELECT id, nome, 1 AS nivel FROM equipe WHERE gestor_id = 2›. Recursão: ‹SELECT e.id, e.nome, a.nivel + 1 FROM equipe e JOIN abaixo a ON e.gestor_id = a.id›. A CTE precisa levar o ‹id› para a recursão funcionar.`,
porque:R`Esperado: Rita e Igor no nível 1, Caio e Bia no nível 2. A Duda fica de fora: ela está na árvore do Paulo.`},
q:[
["Quais as duas partes de uma CTE recursiva?",["Âncora e parte recursiva, unidas por JOIN","Duas CTEs, uma chamando a outra","Uma parte só, que se chama com WHERE de parada","Âncora e parte recursiva, unidas por UNION ALL"],3,"Não há JOIN entre as partes nem CTE separada: a âncora gera as linhas iniciais e, via UNION ALL, a recursiva (que faz JOIN com a própria CTE) repete até não achar mais linhas."],
["Quando a recursão para?",["Quando encontra uma linha já vista antes","Quando a parte recursiva não devolve linha nova","Ao chegar a 100 níveis, devolvendo o que achou","Quando a âncora termina de ser lida"],1,"UNION ALL não detecta repetição, por isso um ciclo nos dados não termina. O limite de 100 do SQL Server (MAXRECURSION) aborta com erro, não devolve resultado parcial."],
["No Oracle, o jeito clássico de percorrer hierarquia é:",["‹CONNECT BY›","‹PIVOT›","‹MERGE›","‹ROLLUP›"],0,"‹START WITH ... CONNECT BY PRIOR id = gestor_id›."]
]},

{id:"sq-6",t:"Gaps and islands: sequências e buracos",min:30,tr:["c13"],
body:R`
"Qual a maior sequência de dias seguidos com backup ok?", "em que períodos a linha ficou parada?", "quantos dias seguidos o job falhou?". Isso é o problema de **gaps and islands** (buracos e ilhas), favorito de entrevista e muito útil em monitoramento. A tabela ‹execucoes› tem um registro por job e dia:

~~~sql
SELECT * FROM execucoes WHERE job = 'carga_mes' ORDER BY data
~~~

A ‹carga_mes› nem rodou no dia 06 e falhou no dia 09.

## O truque: data menos número da linha

Numere as linhas boas em ordem. Dentro de uma sequência contínua, a data e o número sobem **juntos**, de 1 em 1, então a diferença entre eles fica **constante**. Quando há um buraco, a data pula e a diferença muda. Essa diferença vira o identificador da ilha:

~~~sql
SELECT job, data,
       ROW_NUMBER() OVER (PARTITION BY job ORDER BY data) AS rn,
       julianday(data) - ROW_NUMBER() OVER (PARTITION BY job ORDER BY data) AS grupo
FROM execucoes
WHERE ok = 1 AND job = 'dump_erp'
ORDER BY data
~~~

Repare na coluna ‹grupo›: ela muda exatamente onde houve falha (dias 04 e 08). Agora é só agrupar por ela:

~~~sql
WITH bons AS (
    SELECT job, data,
           julianday(data) - ROW_NUMBER() OVER (PARTITION BY job ORDER BY data) AS grupo
    FROM execucoes WHERE ok = 1
)
SELECT job, MIN(data) AS inicio, MAX(data) AS fim, COUNT(*) AS dias
FROM bons
GROUP BY job, grupo
ORDER BY job, inicio
~~~

O ‹julianday› transforma a data em número de dias (é do SQLite). Em outros bancos: ‹DATEADD(day, -rn, data)› no SQL Server, ‹data - rn› no Oracle e no PostgreSQL, ‹date_add('day', -rn, data)› no Trino.

## Quando não é data

Com ids ou números de sequência, é o mesmo truque: ‹id - ROW_NUMBER()›. Para achar os **buracos** (gaps) em vez das ilhas, use o ‹LEAD›: onde ‹LEAD(data) - data > 1›, começa um buraco.

~~~sql
SELECT job, data AS ultimo_ok_antes_do_buraco,
       LEAD(data) OVER (PARTITION BY job ORDER BY data) AS proximo_ok
FROM execucoes WHERE ok = 1
ORDER BY job, data
~~~
`,
ex:{mode:"sql",
enun:R`
Liste as **sequências de dias consecutivos com ‹ok = 1›** de cada job que tenham **2 dias ou mais**. Colunas: ‹job›, ‹inicio›, ‹fim›, ‹dias›.

Atenção: dia sem registro (a ‹carga_mes› no dia 06) também quebra a sequência.
`,
start:R`WITH bons AS (
    SELECT job, data,
           ...
    FROM execucoes
    WHERE ok = 1
)
SELECT ...
`,
sol:R`WITH bons AS (
    SELECT job, data,
           julianday(data) - ROW_NUMBER() OVER (PARTITION BY job ORDER BY data) AS grupo
    FROM execucoes
    WHERE ok = 1
)
SELECT job, MIN(data) AS inicio, MAX(data) AS fim, COUNT(*) AS dias
FROM bons
GROUP BY job, grupo
HAVING COUNT(*) >= 2
`,
dica:R`Na CTE: ‹julianday(data) - ROW_NUMBER() OVER (PARTITION BY job ORDER BY data) AS grupo›. Fora: ‹GROUP BY job, grupo› com ‹MIN(data)›, ‹MAX(data)›, ‹COUNT(*)› e ‹HAVING COUNT(*) >= 2›.`,
porque:R`Esperado: dump_erp de 01 a 03, de 05 a 07 e de 09 a 10; carga_mes de 01 a 05 e de 07 a 08. O dia 10 da carga_mes é uma ilha de um dia só e fica de fora.`},
q:[
["Por que ‹data - ROW_NUMBER()› identifica a sequência?",["Porque o resultado é único para cada linha","Porque a diferença dá o tamanho da sequência","Porque ROW_NUMBER reinicia a cada buraco","Em dias seguidos os dois sobem juntos e a diferença não muda"],3,"O resultado se repete dentro da sequência (é isso que agrupa) e não é o tamanho, que sai de um COUNT por grupo. O ROW_NUMBER não reinicia: é a data que pula no buraco."],
["Um dia sem registro na tabela quebra a sequência?",["Não: o truque só olha para as falhas registradas","Só se o dia faltante for fim de semana","Sim, a data pula e o grupo muda","Só se a coluna ok for nula nesse dia"],2,"O truque olha para a data, não só para as falhas registradas."],
["Para achar os buracos (gaps), a função útil é:",["LEAD ou LAG","RANK","NTILE","COUNT"],0,"Compare cada data com a próxima: diferença maior que 1 é buraco."]
]}
]});

A.push({
id:"mo",t:"Modelagem dimensional",c:"var(--blue)",fase:"Trilha · fase 2",prep:STAR,
aulas:[

{id:"mo-1",t:"OLTP x OLAP: dois mundos",min:20,tr:["c10"],
body:R`
Como DBA, você passou anos cuidando de bancos **OLTP**: muitos usuários, transações pequenas, um registro por vez, normalização para não repetir dado. Análise é outro trabalho:

| | OLTP (sistema) | OLAP (análise) |
| Pergunta típica | "grave este pedido" | "quanto produzimos por área, por mês, este ano?" |
| Acesso | poucas linhas por índice | milhões de linhas, poucas colunas |
| Modelo | normalizado (3FN) | dimensional (estrela) |
| Escrita | o tempo todo, linha a linha | em cargas (lote ou streaming) |
| Armazenamento ideal | por linha | por coluna (Parquet, columnstore) |
| Histórico | o estado atual | o que era verdade em cada data |

Rodar relatório pesado no banco do sistema compete com a operação e esbarra no modelo normalizado: para responder uma pergunta simples, 8 JOINs. Por isso os dados são **copiados** para um ambiente analítico e **remodelados**.

## O modelo estrela, na prática

No centro, a **fato** com os números (o que se mede); em volta, as **dimensões** com o contexto (por quem, onde, quando). Nesta aula já existem ‹fato_producao›, ‹dim_data› e ‹dim_linha›:

~~~sql
SELECT * FROM fato_producao LIMIT 5
~~~

~~~sql
SELECT * FROM dim_linha
~~~

A consulta analítica tem sempre a mesma forma: fato no FROM, JOIN nas dimensões, filtro e agrupamento pelos atributos das dimensões:

~~~sql
SELECT d.dia_semana, l.area, SUM(f.toneladas) AS toneladas
FROM fato_producao f
JOIN dim_data  d ON d.sk_data  = f.sk_data
JOIN dim_linha l ON l.sk_linha = f.sk_linha
GROUP BY d.dia_semana, l.area
ORDER BY d.dia_semana, l.area
~~~

> Repare: ninguém precisou saber de onde veio cada dado ou como ele era no sistema. É isso que a modelagem entrega para quem consome (Power BI, analistas, a diretoria).
`,
ex:{mode:"sql",
enun:R`
Usando o modelo estrela, calcule a **utilização** de cada **área** em cada dia: a produção total dividida pela soma da capacidade diária das linhas da área.

Colunas: ‹data› (de ‹dim_data›), ‹area›, ‹toneladas› (soma) e ‹utilizacao_pct› = ‹ROUND(100.0 * SUM(toneladas) / capacidade_da_area, 1)›.

Atenção: a capacidade é **por linha e por dia**, mas cada linha aparece duas vezes por dia na fato (um registro por turno). Some a produção por linha e dia antes de juntar com a capacidade.
`,
start:R`WITH por_linha_dia AS (
    SELECT f.sk_data, f.sk_linha, SUM(f.toneladas) AS toneladas
    FROM fato_producao f
    GROUP BY f.sk_data, f.sk_linha
)
SELECT ...
`,
sol:R`WITH por_linha_dia AS (
    SELECT f.sk_data, f.sk_linha, SUM(f.toneladas) AS toneladas
    FROM fato_producao f
    GROUP BY f.sk_data, f.sk_linha
)
SELECT d.data, l.area,
       SUM(p.toneladas) AS toneladas,
       ROUND(100.0 * SUM(p.toneladas) / SUM(l.capacidade_dia), 1) AS utilizacao_pct
FROM por_linha_dia p
JOIN dim_data d  ON d.sk_data  = p.sk_data
JOIN dim_linha l ON l.sk_linha = p.sk_linha
GROUP BY d.data, l.area
`,
dica:R`Depois da CTE, junte com ‹dim_data› e ‹dim_linha›, agrupe por ‹d.data, l.area› e use ‹SUM(l.capacidade_dia)› no denominador. Como agora há uma linha por linha de produção e dia, a capacidade não é contada em dobro.`,
porque:R`Esse é o problema de grão: misturar números de grãos diferentes (turno x dia) sem cuidado infla os totais. A próxima aula é sobre isso.`},
q:[
["Por que não rodar relatório pesado direto no banco do sistema?",["Basta usar NOLOCK que não atrapalha ninguém","Basta criar mais índices para o relatório","Só é problema se o relatório fizer UPDATE","Compete com a operação e o modelo normalizado pede muitos JOINs"],3,"NOLOCK evita bloqueio mas lê dado sujo e ainda consome CPU e disco; índice extra pesa em cada INSERT da operação. SELECT pesado já compete; o ambiente analítico separa a carga e remodela os dados."],
["No modelo estrela, onde ficam as medidas (toneladas, valores)?",["Nas dimensões","Em views","Na fato","No staging"],2,"A fato guarda os números; as dimensões, o contexto."],
["Que tipo de armazenamento favorece consultas analíticas?",["Por coluna, lendo só as colunas usadas","Por linha, com índice em cada coluna filtrada","Por linha, porque cada registro vem inteiro de uma vez","Tanto faz, se a tabela tiver partição"],0,"Analítico lê poucas colunas de muitas linhas: o colunar pula o resto e comprime bem. Trazer a linha inteira é bom para OLTP; partição ajuda, mas não substitui o formato."]
]},

{id:"mo-2",t:"Fato, dimensão, grão e chave substituta",min:25,tr:["c11"],
body:R`
## Os quatro passos de Kimball

1. **Escolher o processo de negócio**: produção, vendas, backups.
2. **Declarar o grão**: o que é **uma linha** da fato. Ex.: "uma linha = a produção de uma linha de produção, em um turno, em um dia".
3. **Escolher as dimensões**: data, linha, turno, produto.
4. **Escolher os fatos (medidas)**: toneladas, minutos parados, consumo de energia.

O grão é a decisão mais importante. Tudo na fato precisa estar no **mesmo grão**: não misture uma meta mensal numa tabela de turnos.

## Tipos de medida

- **aditiva**: pode somar em qualquer direção (toneladas);
- **semiaditiva**: soma em algumas dimensões mas não no tempo (saldo de estoque: soma por depósito, mas não por dia);
- **não aditiva**: nunca some (percentuais, preços unitários). Guarde numerador e denominador e calcule na consulta.

## Chave substituta (surrogate key)

As dimensões têm uma chave própria do DW (‹sk_linha›), separada do código do sistema (‹linha›). Motivos:

- o sistema de origem pode mudar ou reaproveitar códigos;
- duas origens podem ter o mesmo código para coisas diferentes;
- permite guardar várias versões do mesmo item (próxima aula, SCD tipo 2);
- permite um membro **desconhecido** (‹-1›) para quando o dado chega sem par na dimensão.

~~~sql
SELECT * FROM dim_linha ORDER BY sk_linha
~~~

## Carregando a fato

A carga lê o staging, troca cada código pela chave substituta (lookup) e grava. Linha que não acha par **não pode sumir** (seria produção perdida): vai para o ‹-1›.

~~~sql
SELECT * FROM stg_producao
~~~

A ‹LF3› não existe na ‹dim_linha›. Com INNER JOIN, esses 150 t desaparecem do relatório, e ninguém percebe.
`,
ex:{mode:"sql",
enun:R`
Escreva o SELECT que carregaria a fato a partir de ‹stg_producao›. Colunas: ‹sk_data›, ‹sk_linha›, ‹turno›, ‹toneladas›.

- ‹sk_data› vem de ‹dim_data› (pela coluna ‹data›);
- ‹sk_linha› vem de ‹dim_linha› (pela coluna ‹linha›); quando a linha não existir na dimensão, use ‹-1›.

Nenhuma linha do staging pode ficar de fora.
`,
start:R`SELECT d.sk_data,
       ...
FROM stg_producao s
`,
sol:R`SELECT d.sk_data,
       COALESCE(l.sk_linha, -1) AS sk_linha,
       s.turno,
       s.toneladas
FROM stg_producao s
JOIN dim_data d       ON d.data  = s.data
LEFT JOIN dim_linha l ON l.linha = s.linha
`,
dica:R`‹LEFT JOIN dim_linha› (para não perder a LF3) e ‹COALESCE(l.sk_linha, -1)›.`},
q:[
["O que é o grão de uma fato?",["O tamanho da tabela","O índice principal","A dimensão de data","O que representa uma linha da fato"],3,"Declarar o grão vem antes de escolher dimensões e medidas."],
["Percentual é uma medida:",["Aditiva","Semiaditiva","Não aditiva","Dimensional"],2,"Somar percentuais não faz sentido; guarde as partes e calcule."],
["Para que serve o membro ‹-1› numa dimensão?",["Marcar versões encerradas da dimensão","Deixar a chave nula na fato quando não acha","Descartar na carga os fatos sem dimensão","Receber fatos sem correspondência, sem perdê-los"],3,"Chave nula some num INNER JOIN e descartar perde o dado. Apontando para ‹-1› o fato entra, aparece como desconhecido e pode ser corrigido depois; versão encerrada é assunto de SCD2."]
]},

{id:"mo-3",t:"SCD tipo 2: guardar o histórico",min:30,tr:["c12"],
body:R`
A dimensão muda: o funcionário troca de setor, o cliente muda de cidade. O que fazer com a linha antiga? Isso é **SCD** (Slowly Changing Dimension):

| Tipo | O que faz | Quando |
| 1 | sobrescreve o valor | correções, ou quando o histórico não importa |
| 2 | fecha a linha antiga e abre uma nova | quando os relatórios do passado precisam do valor da época |
| 3 | guarda o anterior numa coluna extra | raro: só "atual" e "anterior" |

## Como fica um tipo 2

Cada versão é uma linha, com chave substituta própria e o período em que valeu:

~~~txt
sk | cod | nome  | setor      | inicio     | fim        | atual
 2 | F02 | Bruno | Laminação  | 2025-01-01 | 2026-12-02 | False
 7 | F02 | Bruno | Utilidades | 2026-12-02 | None       | True
~~~

A fato de março de 2026 aponta para o ‹sk 2› e continua dizendo "Laminação". A de hoje aponta para o ‹sk 7›. O passado não é reescrito.

## O algoritmo

Para cada registro que chega da origem:

- **não existe** na dimensão → insere como versão atual;
- existe e **os atributos monitorados mudaram** → fecha a versão atual (‹fim› = data da carga, ‹atual› = False) e insere a nova;
- existe e **nada mudou** → não faz nada.

Em Python, com a dimensão como lista de dicionários:

~~~py
def versao_atual(dim, cod):
    for r in dim:
        if r["cod"] == cod and r["atual"]:
            return r
    return None

dim = [{"sk": 1, "cod": "F01", "setor": "Aciaria", "atual": True}]
print(versao_atual(dim, "F01"))
print(versao_atual(dim, "F99"))
~~~

> Em SQL, o tipo 2 vira um ‹MERGE› (ou um UPDATE para fechar + INSERT das novas versões). No dbt, existe pronto: os **snapshots**. Entender o algoritmo é o que importa na entrevista.
`,
ex:{mode:"py",
enun:R`
Implemente ‹aplicar_scd2(dim, novos, data_carga)›, que **devolve a dimensão atualizada** (pode alterar a lista recebida e devolvê-la).

- ‹dim›: lista de dicionários com ‹sk›, ‹cod›, ‹nome›, ‹setor›, ‹inicio›, ‹fim›, ‹atual›;
- ‹novos›: lista de dicionários com ‹cod›, ‹nome›, ‹setor› vindos da origem;
- os atributos monitorados são ‹nome› e ‹setor›;
- a nova chave ‹sk› é sempre o maior sk existente + 1;
- versão nova: ‹inicio = data_carga›, ‹fim = None›, ‹atual = True›. Versão fechada: ‹fim = data_carga›, ‹atual = False›.
`,
start:R`def aplicar_scd2(dim, novos, data_carga):
    # para cada registro de novos:
    #   procure a versão atual do mesmo cod
    #   não existe -> insere
    #   mudou nome ou setor -> fecha a atual e insere nova
    #   igual -> nada
    return dim


dim = [
    {"sk": 1, "cod": "F01", "nome": "Ana",   "setor": "Aciaria",   "inicio": "2025-01-01", "fim": None, "atual": True},
    {"sk": 2, "cod": "F02", "nome": "Bruno", "setor": "Laminação", "inicio": "2025-01-01", "fim": None, "atual": True},
]
novos = [
    {"cod": "F01", "nome": "Ana",   "setor": "Aciaria"},
    {"cod": "F02", "nome": "Bruno", "setor": "Utilidades"},
    {"cod": "F03", "nome": "Carla", "setor": "Aciaria"},
]
for r in aplicar_scd2(dim, novos, "2026-12-02"):
    print(r)
`,
check:R`import copy
base = [
    {"sk": 1, "cod": "F01", "nome": "Ana",   "setor": "Aciaria",   "inicio": "2025-01-01", "fim": None, "atual": True},
    {"sk": 2, "cod": "F02", "nome": "Bruno", "setor": "Laminação", "inicio": "2025-01-01", "fim": "2025-06-30", "atual": False},
    {"sk": 5, "cod": "F02", "nome": "Bruno", "setor": "Laminação", "inicio": "2025-06-30", "fim": None, "atual": True},
]
nv = [
    {"cod": "F01", "nome": "Ana",   "setor": "Aciaria"},
    {"cod": "F02", "nome": "Bruno", "setor": "Utilidades"},
    {"cod": "F03", "nome": "Carla", "setor": "Aciaria"},
]
r = aplicar_scd2(copy.deepcopy(base), nv, "2026-12-02")
assert isinstance(r, list), "A função deve devolver a lista da dimensão (return dim)."
por_sk = {x["sk"]: x for x in r}
assert len(r) == 5, f"A dimensão deveria terminar com 5 linhas (3 antigas + nova versão de F02 + F03), terminou com {len(r)}."
assert por_sk[1]["atual"] and por_sk[1]["fim"] is None, "F01 não mudou: a linha dela deve continuar intacta."
assert por_sk[2]["fim"] == "2025-06-30", "A versão já fechada de F02 (sk 2) não pode ser alterada: mexa só na versão atual."
assert por_sk[5]["atual"] is False and por_sk[5]["fim"] == "2026-12-02", "A versão atual de F02 (sk 5) deveria ser fechada: fim = data da carga e atual = False."
assert 6 in por_sk and 7 in por_sk, "As novas chaves devem continuar do maior sk existente (5): 6 e 7."
novas = [x for x in r if x["sk"] in (6, 7)]
f02 = [x for x in novas if x["cod"] == "F02"]
f03 = [x for x in novas if x["cod"] == "F03"]
assert f02 and f02[0]["setor"] == "Utilidades" and f02[0]["atual"] is True and f02[0]["inicio"] == "2026-12-02" and f02[0]["fim"] is None, "Falta a nova versão de F02: setor Utilidades, inicio = data da carga, fim None, atual True."
assert f03 and f03[0]["nome"] == "Carla" and f03[0]["atual"] is True and f03[0]["fim"] is None, "Falta inserir F03 como versão atual."
r2 = aplicar_scd2(copy.deepcopy(r), nv, "2026-12-03")
assert len(r2) == 5, "Rodar de novo com os mesmos dados não pode criar versões: compare nome e setor com a versão atual."
`,
sol:R`def aplicar_scd2(dim, novos, data_carga):
    proximo_sk = max((r["sk"] for r in dim), default=0) + 1
    for n in novos:
        atual = next((r for r in dim if r["cod"] == n["cod"] and r["atual"]), None)
        if atual is not None and atual["nome"] == n["nome"] and atual["setor"] == n["setor"]:
            continue                      # nada mudou
        if atual is not None:             # mudou: fecha a versão atual
            atual["fim"] = data_carga
            atual["atual"] = False
        dim.append({"sk": proximo_sk, "cod": n["cod"], "nome": n["nome"], "setor": n["setor"],
                    "inicio": data_carga, "fim": None, "atual": True})
        proximo_sk += 1
    return dim


dim = [
    {"sk": 1, "cod": "F01", "nome": "Ana",   "setor": "Aciaria",   "inicio": "2025-01-01", "fim": None, "atual": True},
    {"sk": 2, "cod": "F02", "nome": "Bruno", "setor": "Laminação", "inicio": "2025-01-01", "fim": None, "atual": True},
]
novos = [
    {"cod": "F01", "nome": "Ana",   "setor": "Aciaria"},
    {"cod": "F02", "nome": "Bruno", "setor": "Utilidades"},
    {"cod": "F03", "nome": "Carla", "setor": "Aciaria"},
]
for r in aplicar_scd2(dim, novos, "2026-12-02"):
    print(r)
`,
dica:R`Calcule ‹proximo_sk = max(r["sk"] for r in dim) + 1› uma vez no começo e some 1 a cada inserção. Para achar a versão atual, percorra ‹dim› procurando ‹r["cod"] == n["cod"] and r["atual"]›.`,
porque:R`O último teste roda a função duas vezes com os mesmos dados: uma carga SCD2 tem de ser idempotente, senão cada reprocessamento cria versões falsas.`},
q:[
["Qual SCD sobrescreve o valor antigo?",["Tipo 0","Tipo 2","Tipo 3","Tipo 1"],3,"Tipo 1 sobrescreve e não guarda histórico. O tipo 0 nunca muda o valor original, o 2 cria nova linha e o 3 guarda o anterior numa coluna extra."],
["No tipo 2, o que acontece com a versão anterior?",["É atualizada com o valor novo, mantendo o sk","Vai para uma tabela de histórico separada","Ganha uma coluna ‹valor_anterior›","É fechada (fim preenchido, atual = falso)"],3,"Atualizar no lugar é tipo 1 e coluna de valor anterior é tipo 3. No tipo 2 a versão antiga fica na mesma tabela, fechada, para os fatos do passado."],
["Por que o SCD2 precisa de chave substituta?",["O mesmo código terá várias linhas, uma por versão","Porque o código do sistema pode ser texto","Para o JOIN usar o código e a data juntos","Para ocupar menos espaço que o código"],0,"Mesmo código numérico se repete a cada versão, então não serve de chave única. O sk identifica cada versão e a fato aponta para a versão vigente na data, sem JOIN por intervalo."]
]},

{id:"mo-4",t:"Arquitetura medallion: bronze, prata e ouro",min:25,st:["trino"],tr:["c14"],
body:R`
O jeito mais comum de organizar um lake hoje são três camadas, cada uma com um contrato claro:

| Camada | O que tem | Regra |
| **bronze** (bruto) | o dado como chegou da origem, mais a data de ingestão | não altera nada; dá para reprocessar tudo daqui |
| **prata** | limpo, tipado, deduplicado, padronizado | uma linha por entidade/evento, nomes consistentes |
| **ouro** | pronto para consumo: agregados, modelo estrela, métricas | feito para uma área ou pergunta de negócio |

Por que não ir direto da origem para o relatório? Porque quando a regra de negócio mudar (e vai mudar), você reprocessa da bronze sem pedir os dados de novo ao sistema de origem. E quando um número estiver estranho, dá para rastrear camada por camada.

## Bronze → prata, em pandas

Bronze de verdade é bagunçado: texto em vez de número, vírgula decimal, duplicatas, nomes com espaço.

~~~py
import pandas as pd

bronze = pd.DataFrame({
    "data":      ["2026-12-01", "2026-12-01", "2026-12-01", "2026-12-02"],
    "linha":     [" lf1", "LF2", "LF2", "LF1 "],
    "toneladas": ["812,5", "775.2", "775.2", "n/d"],
})

prata = bronze.copy()
prata["linha"] = prata["linha"].str.strip().str.upper()
prata["toneladas"] = pd.to_numeric(prata["toneladas"].str.replace(",", "."), errors="coerce")
prata["data"] = pd.to_datetime(prata["data"])
prata = prata.drop_duplicates()
print(prata)
print(prata.dtypes)
~~~

‹errors="coerce"› transforma o que não converte em nulo, em vez de parar tudo. Depois você decide: descartar, ou separar numa tabela de **quarentena** para alguém olhar.

## Prata → ouro

~~~py
import pandas as pd

prata = pd.DataFrame({"data": pd.to_datetime(["2026-12-01", "2026-12-01", "2026-12-02"]),
                      "linha": ["LF1", "LF2", "LF1"], "toneladas": [812.5, 775.2, 813.9]})
ouro = (prata.assign(mes=prata["data"].dt.to_period("M").astype(str))
             .groupby(["mes", "linha"], as_index=False)
             .agg(toneladas=("toneladas", "sum"), dias=("data", "nunique")))
print(ouro)
~~~

> No lake da empresa, as camadas costumam virar schemas ou namespaces: ‹bruto.producao›, ‹prata.producao›, ‹ouro.producao_mensal›, e o Trino consulta qualquer uma com SQL.
`,
ex:{mode:"py",
enun:R`
Transforme ‹bronze› em duas camadas:

- ‹prata›: DataFrame com ‹linha› sem espaços e em maiúsculas, ‹toneladas› numérico (vírgula decimal vira ponto; o que não converter fica nulo e **a linha é descartada**) e **sem linhas duplicadas**;
- ‹ouro›: DataFrame com as colunas ‹linha› e ‹toneladas› (soma por linha), ordenado por ‹linha›.
`,
start:R`import pandas as pd

bronze = pd.DataFrame({
    "data":      ["2026-12-01", "2026-12-01", "2026-12-01", "2026-12-02", "2026-12-02", "2026-12-02"],
    "linha":     [" lf1", "LF2", "LF2", "LF1 ", "rhf", "LF2"],
    "toneladas": ["812,5", "775.2", "775.2", "813.9", "n/d", "779,1"],
})

prata = None
ouro = None

print(prata)
print(ouro)
`,
check:R`import pandas as pd
assert isinstance(prata, pd.DataFrame), "prata deve ser um DataFrame."
assert len(prata) == 4, f"prata deveria ter 4 linhas (sem a duplicata do LF2 e sem o n/d da RHF), tem {len(prata)}."
assert set(prata["linha"]) == {"LF1", "LF2"}, f"Em prata, linha deveria ter só LF1 e LF2 limpos; tem {sorted(set(prata['linha']))}."
assert pd.api.types.is_numeric_dtype(prata["toneladas"]), "Em prata, toneladas deve ser numérico (pd.to_numeric)."
assert isinstance(ouro, pd.DataFrame), "ouro deve ser um DataFrame."
assert list(ouro.columns) == ["linha", "toneladas"], f"ouro deve ter as colunas linha e toneladas (tem {list(ouro.columns)}). Faltou as_index=False ou reset_index()?"
assert ouro["linha"].tolist() == ["LF1", "LF2"], "ouro deve estar ordenado por linha: LF1, LF2."
assert [round(v, 1) for v in ouro["toneladas"]] == [1626.4, 1554.3], f"Os totais deveriam ser 1626.4 (LF1) e 1554.3 (LF2); vieram {ouro['toneladas'].tolist()}."
`,
sol:R`import pandas as pd

bronze = pd.DataFrame({
    "data":      ["2026-12-01", "2026-12-01", "2026-12-01", "2026-12-02", "2026-12-02", "2026-12-02"],
    "linha":     [" lf1", "LF2", "LF2", "LF1 ", "rhf", "LF2"],
    "toneladas": ["812,5", "775.2", "775.2", "813.9", "n/d", "779,1"],
})

prata = bronze.copy()
prata["linha"] = prata["linha"].str.strip().str.upper()
prata["toneladas"] = pd.to_numeric(prata["toneladas"].str.replace(",", "."), errors="coerce")
prata = prata.dropna(subset=["toneladas"]).drop_duplicates()

ouro = (prata.groupby("linha", as_index=False)
             .agg(toneladas=("toneladas", "sum"))
             .sort_values("linha"))

print(prata)
print(ouro)
`,
dica:R`‹.str.strip().str.upper()› na linha; ‹pd.to_numeric(col.str.replace(",", "."), errors="coerce")› nas toneladas; depois ‹.dropna(subset=["toneladas"]).drop_duplicates()›. Para o ouro: ‹groupby("linha", as_index=False).agg(toneladas=("toneladas", "sum"))›.`},
q:[
["Qual camada guarda o dado exatamente como veio da origem?",["Prata","Staging, truncada a cada carga","Bronze","Ouro"],2,"A bronze guarda o bruto de forma permanente e permite reprocessar tudo sem voltar na origem; uma staging truncada perde esse histórico. Prata já é limpa e ouro já é agregada."],
["Onde ficam deduplicação e tipagem?",["Prata","Bronze","Ouro","No relatório"],0,"A prata é o dado limpo e confiável."],
["O que ‹errors=\"coerce\"› faz no ‹to_numeric›?",["Para com erro","Ignora a coluna","Transforma o que não converte em nulo","Arredonda"],2,"Assim um valor ruim não derruba a carga inteira."]
]}
]});
}
