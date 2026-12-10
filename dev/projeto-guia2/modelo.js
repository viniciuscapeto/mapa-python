{
/* Projeto-guia 2. ARQUIVO GERADO: o código dos arquivos vem do projeto testado (dev/projeto-guia/gerar_projeto.js). */
const R=String.raw;
(window.AULAS=window.AULAS||[]).push({
id:"p2",t:"Projeto-guia 2: pipeline de uma loja (dbt e Airflow)",c:"#5fd4c8",fase:"Trilha · fases 3 a 6 · no seu PC",
aulas:[

{id:"p2-0",t:"O projeto 2: um pipeline de verdade",min:15,tr:["c51"],
body:R`
O primeiro projeto-guia foi um pipeline em miniatura, todo em pandas. Este é o passo seguinte: **o mesmo tipo de pipeline que times de dados usam no trabalho**, com as ferramentas que aparecem nas vagas.

Você vai construir o pipeline de vendas de uma loja online: todo dia ele busca pedidos, clientes e produtos de uma **API paginada**, guarda tudo num **lake em Parquet**, transforma com **dbt** (SQL versionado e testado) sobre **DuckDB** e roda sozinho, orquestrado pelo **Airflow**. Um **CI** no GitHub testa cada mudança.

~~~txt
 API da loja         bronze (Parquet)        prata (dbt)            ouro (dbt)
 api_loja.py   -->   um dia por pasta  -->   limpa, sem      -->   fato, dimensões e
 (paginada,          + marca d'água          duplicatas            vendas_diarias
  incremental)
      ingerir.py                  \______ dbt build (pasta transformar/) ______/
          pipeline.py (no seu PC)  ou  DAG do Airflow 3, todo dia às 06:00
~~~

## O que é diferente do projeto 1

| Projeto 1 | Projeto 2 |
| origem: um SQLite gerado | origem: uma API paginada, com dados que mudam com o tempo |
| transformação em pandas | transformação em SQL com dbt, testes em YAML |
| um arquivo por camada | modelos incrementais e histórico (SCD tipo 2) |
| agendador do Windows | Airflow 3 (e um ‹pipeline.py› para rodar sem ele) |
| testes com pytest | pytest + testes do dbt + CI no GitHub Actions |

## A fonte: uma API simulada

Não dá para usar a API de uma loja de verdade, então o projeto traz uma: o ‹api_loja.py›. Ela gera dados **realistas e sempre iguais** (o mesmo pedido tem sempre os mesmos itens), com o que dá trabalho na vida real:

- **paginação**: os dados vêm em páginas de até 500 registros;
- **mudanças**: um pedido nasce ‹pago›, depois vira ‹enviado› e ‹entregue› (ou ‹cancelado›); um cliente pode trocar de e-mail;
- **sujeira**: e-mails com espaços e maiúsculas, UF em minúsculas;
- **instabilidade**: rodando como servidor HTTP, ela pode falhar de propósito, para você testar os retries.

## Os passos

| Passo | O que faz | Aulas que usa |
| 1 | ambiente, a fonte e o conferidor | venv, Git, requests |
| 2 | ingestão incremental para a bronze | marca d'água, idempotência, Parquet |
| 3 | testes da ingestão | pytest |
| 4 | dbt: a camada prata | dbt, SQL analítico |
| 5 | dbt: ouro, incremental, snapshot e testes | modelagem dimensional, qualidade |
| 6 | orquestração: pipeline.py e Airflow | Airflow, Docker |
| 7 | CI, README e GitHub, e os desafios | GitHub Actions, portfólio |

## Antes de começar

- Faça antes o **Projeto-guia 1** (ou tenha experiência equivalente): este supõe que venv, Git e pytest já são naturais para você.
- Tempo: de 10 a 15 horas. Um passo por sessão, um commit no fim de cada um.
- Python 3.12 ou mais novo. O Docker só é necessário no passo 6, para o Airflow (e ele é opcional: o ‹pipeline.py› faz o mesmo sem Docker).

> Como no projeto 1: se travar, insista antes de voltar aqui. Ler o erro do dbt, abrir o SQL compilado em ‹target/compiled›, testar a consulta no DuckDB: é isso que se faz no trabalho.
`,
q:[
["Por que o projeto usa uma API simulada em vez de dados fixos num arquivo?",["Porque arquivos fixos não funcionam com o dbt","Para treinar o que dá trabalho na vida real: paginação, registros que mudam e falhas","Porque o DuckDB só lê de APIs","Para o projeto rodar mais rápido"],1,"Uma origem que muda com o tempo é o que torna a carga incremental e a idempotência necessárias."],
["O que o dbt faz neste projeto?",["Busca os dados na API","Agenda as execuções diárias","Transforma a bronze em prata e ouro com SQL versionado e testado","Guarda os arquivos Parquet"],2,"Ingestão é o ingerir.py; agendamento é o Airflow; o dbt cuida das transformações e dos testes."]
]},

{id:"p2-1",t:"Passo 1: ambiente, a fonte e o conferidor",min:45,st:["requests"],
prep:R`# uma loja de mentira, que responde como o api_loja.consultar
_PEDIDOS = [{"id": i, "status": s} for i, s in enumerate(["pago", "enviado", "entregue", "pago", "cancelado", "pago", "entregue"], start=1)]
chamadas = []
def consultar(endpoint, params):
    chamadas.append(dict(params))
    regs = {"pedidos": _PEDIDOS, "clientes": []}[endpoint]
    pagina, por_pagina = int(params.get("pagina", 1)), int(params.get("por_pagina", 100))
    ini = (pagina - 1) * por_pagina
    return {"dados": regs[ini:ini + por_pagina], "pagina": pagina, "por_pagina": por_pagina,
            "total": len(regs), "proxima_pagina": pagina + 1 if ini + por_pagina < len(regs) else None}
`,
body:R`
## A pasta do projeto

Crie uma pasta com caminho curto e fora do OneDrive, por exemplo ‹C:\projetos\loja-pipeline›, e abra no VS Code. No terminal:

~~~sh
python -m venv .venv
.venv\Scripts\activate
git init
~~~

## As dependências

Crie o ‹requirements.txt› e instale com ‹python -m pip install -r requirements.txt›:

~~~txt
@@ARQ:requirements.txt@@
~~~

O ‹dbt-duckdb› traz o dbt e o adaptador para o DuckDB. Não precisa instalar banco nenhum: o DuckDB é um arquivo, como o SQLite.

E o ‹.gitignore›, para dados, ambiente e o que o dbt gera não irem para o Git:

~~~txt
@@ARQ:.gitignore@@
~~~

## A fonte: api_loja.py

Copie o arquivo abaixo **como está**: ele é a "loja", e não é o foco do projeto. Mas leia com calma as funções ‹_pedido› e ‹consultar›: é assim que muitas APIs de verdade se comportam.

~~~pyx
@@ARQ:api_loja.py@@
~~~

Experimente dos dois jeitos:

~~~pyx
python -c "import api_loja; r = api_loja.consultar('pedidos', {'por_pagina': 2}); print(r['total'], r['dados'][0])"
~~~

~~~sh
python api_loja.py --porta 8000
# em outro terminal (ou no navegador):
curl "http://localhost:8000/pedidos?atualizado_desde=2026-12-01T00:00:00Z&atualizado_ate=2026-12-02T00:00:00Z&por_pagina=3"
~~~

Repare em ‹total› e ‹proxima_pagina›: quem chama a API precisa pedir página por página até ‹proxima_pagina› vir vazio.

## O conferidor

Crie o ‹conferir.py›. Rode ‹python conferir.py› quando quiser: ele confere cada passo, para no primeiro que ainda não está pronto e diz o que falta.

~~~pyx
@@ARQ:conferir.py@@
~~~

Neste momento, ele deve passar dos passos 1 e 2 e parar no 3.
`,
ex:{mode:"py",
enun:R`
Revisão do passo, aqui na página. Aqui já existe um ‹consultar(endpoint, params)› que responde como o ‹api_loja.consultar›: ‹{"dados": [...], "pagina": 1, "por_pagina": 3, "total": 7, "proxima_pagina": 2}›. Cada chamada fica anotada na lista ‹chamadas›.

Escreva ‹buscar_todos(consultar, endpoint, params)›, que devolve **todos** os registros, na ordem:

- comece na página 1 e peça a próxima enquanto ‹proxima_pagina› não vier ‹None›;
- **não altere** o dicionário ‹params› de quem chamou (monte um novo, com a ‹pagina›);
- no fim, confira com o ‹total› da resposta: se a quantidade não bater, levante ‹ValueError› (registro perdido no caminho é pior que erro).
`,
start:R`def buscar_todos(consultar, endpoint, params):
    resp = consultar(endpoint, params)
    return resp["dados"]


pedidos = buscar_todos(consultar, "pedidos", {"por_pagina": 3})
print(len(pedidos), "pedidos:", [p["id"] for p in pedidos])
print("chamadas:", chamadas)
`,
check:R`chamadas.clear()
params = {"por_pagina": 3}
r = buscar_todos(consultar, "pedidos", params)
assert [p["id"] for p in r] == [1, 2, 3, 4, 5, 6, 7], f"Deveriam vir os 7 pedidos, na ordem; vieram os ids {[p.get('id') for p in r]}."
assert [c.get("pagina", 1) for c in chamadas] == [1, 2, 3], f"Com 3 por página, são 3 chamadas (páginas 1, 2 e 3); foram {chamadas}."
assert all(c.get("por_pagina") == 3 for c in chamadas), "Mantenha os outros parâmetros (por_pagina) em todas as chamadas."
assert params == {"por_pagina": 3}, f"O dicionário params de quem chamou não pode mudar; ficou {params}."
chamadas.clear()
assert buscar_todos(consultar, "clientes", {}) == [] and len(chamadas) == 1, "Sem registros, é uma chamada só e a lista vem vazia."
def _perde_um(endpoint, params):
    resp = consultar(endpoint, params)
    if resp["pagina"] == 2:
        resp = dict(resp, dados=resp["dados"][1:])
    return resp
try:
    buscar_todos(_perde_um, "pedidos", {"por_pagina": 3})
except ValueError:
    pass
else:
    raise AssertionError("Quando a soma dos registros não bate com o total da API, levante ValueError.")
`,
sol:R`def buscar_todos(consultar, endpoint, params):
    registros, pagina, total = [], 1, None
    while pagina is not None:
        resp = consultar(endpoint, {**params, "pagina": pagina})
        registros.extend(resp["dados"])
        total = resp["total"]
        pagina = resp["proxima_pagina"]
    if len(registros) != total:
        raise ValueError(f"vieram {len(registros)} registros, mas a API diz {total}")
    return registros


pedidos = buscar_todos(consultar, "pedidos", {"por_pagina": 3})
print(len(pedidos), "pedidos:", [p["id"] for p in pedidos])
print("chamadas:", chamadas)
`,
dica:R`Um laço ‹while pagina is not None:› com ‹resp = consultar(endpoint, {**params, "pagina": pagina})›: o ‹{**params, ...}› cria um dicionário novo. Depois de juntar os ‹dados›, ‹pagina = resp["proxima_pagina"]›. No fim, compare ‹len(registros)› com ‹resp["total"]›.`},
faca:[
"Criar a pasta, o venv e o repositório (git init)",
"Criar o requirements.txt e instalar as dependências",
"Criar o .gitignore",
"Copiar o api_loja.py e consultar a API como biblioteca e como servidor HTTP",
"Criar o conferir.py e ver os passos 1 e 2 com [ok]",
"Fazer o primeiro commit"
],
q:[
["A API respondeu com ‹\"total\": 730› e ‹\"proxima_pagina\": 2›. O que isso quer dizer?",["Que houve erro e é preciso repetir a chamada","Que há mais registros: é preciso pedir a página 2, e assim por diante","Que a API só tem 2 páginas","Que vieram 730 registros nesta resposta"],1,"Cada resposta traz uma página só; o total é de todas as páginas juntas."],
["Por que ‹transformar/target/› vai no .gitignore?",["Porque tem senhas","Porque é gerado pelo dbt a cada execução (SQL compilado, resultados)","Porque o dbt não funciona se a pasta estiver no Git","Porque é a pasta dos dados"],1,"O que se versiona são os modelos (.sql e .yml); o que o dbt gera se recria."],
["O que muda num pedido com o passar dos dias, nesta API?",["Os itens e os preços","O status e a data de atualização","O cliente","Nada: pedidos não mudam"],1,"É por isso que a ingestão usa ‹atualizado_em›, e não ‹criado_em›, para buscar as mudanças."]
]},

{id:"p2-2",t:"Passo 2: ingestão incremental para a bronze",min:90,st:["requests"],tr:["c21","c20"],
body:R`
## O que a ingestão precisa garantir

1. **Incremental**: buscar só o que mudou desde a última carga, e não a loja inteira todo dia.
2. **Idempotente**: carregar o mesmo dia duas vezes dá o mesmo resultado que carregar uma.
3. **Sem buracos**: se um dia falhou, o próximo dia continua de onde parou.
4. **A mesma lógica para pasta local ou bucket S3.**

## Como o ingerir.py resolve cada um

- **Marca d'água.** O último dia carregado fica em ‹dados/bronze/_estado/marca_dagua.json›. Sem ‹--desde›, a carga começa no dia seguinte à marca e vai até ontem (o último dia completo). Em cada dia, a API é chamada com ‹atualizado_desde› e ‹atualizado_ate›.
- **Uma pasta por dia.** Cada dia vai para ‹bronze/pedidos/data_carga=2026-12-08/parte-0000.parquet›. Antes de gravar, a pasta do dia é esvaziada: recarregar **substitui**, nunca duplica.
- **A marca só avança.** Um backfill de dias antigos (‹--desde 2026-10-01›) não faz a marca voltar.
- **Carga inicial.** Na primeira execução, o cadastro inteiro de clientes é carregado (na partição ‹data_carga=2024-12-31›, antes de a loja abrir). Sem ela, quem se cadastrou antes da primeira carga e nunca mudou de dados não chegaria à bronze, e quase todo pedido ficaria sem cliente.
- **Pasta ou bucket.** O destino vem de ‹BRONZE_URI›. O ‹pyarrow.fs› dá a mesma interface para disco e S3 (MinIO incluso, com ‹S3_ENDPOINT_URL›).
- **Retries.** Pela API HTTP (‹--url›), falhas temporárias (429, 5xx) são repetidas com espera crescente.

~~~pyx
@@ARQ:ingerir.py@@
~~~

## Rodando

~~~sh
python ingerir.py --desde 2026-11-01     # carga inicial + backfill
python ingerir.py                        # de novo: "nada a carregar", a marca já está em ontem
python ingerir.py --dia 2026-11-15       # recarrega um dia: os arquivos são substituídos
~~~

Abra uma pasta ‹data_carga=...› e confira: um Parquet por dia e por endpoint. Leia um com DuckDB, direto do arquivo:

~~~pyx
import duckdb
duckdb.sql("""
    select data_carga, count(*) as pedidos
    from read_parquet('dados/bronze/pedidos/*/*.parquet', hive_partitioning = true)
    group by all order by 1
""").show()
~~~

>! O mesmo pedido aparece em várias pastas: no dia em que foi pago, no dia em que foi enviado e no dia da entrega. Isso é **certo** na bronze (ela guarda o que chegou). Quem escolhe a versão mais nova é a prata, no passo 4.
`,
ex:{mode:"py",
enun:R`
O coração da ingestão é decidir **quais dias carregar**. Escreva ‹dias_para_carregar(marca, hoje, desde=None)›, que devolve a lista de datas (‹date›) a carregar, em ordem:

- o último dia possível é **ontem** (‹hoje› ainda não terminou);
- com ‹desde› (backfill), começa em ‹desde›;
- sem ‹desde›, começa no dia seguinte à ‹marca›;
- sem ‹desde› e sem marca (‹None›, a primeira execução), começa 30 dias antes de ‹hoje›;
- se não houver nada a carregar, devolve ‹[]›.
`,
start:R`from datetime import date, timedelta

def dias_para_carregar(marca, hoje, desde=None):
    dias = []
    # complete
    return dias


print(dias_para_carregar(date(2026, 12, 5), date(2026, 12, 9)))
print(dias_para_carregar(None, date(2026, 12, 9))[:2], "...")
`,
check:R`from datetime import date
assert dias_para_carregar(date(2026, 12, 5), date(2026, 12, 9)) == [date(2026, 12, 6), date(2026, 12, 7), date(2026, 12, 8)], "Com marca em 05/12 e hoje 09/12, carrega 06, 07 e 08 (ontem é o último)."
assert dias_para_carregar(date(2026, 12, 8), date(2026, 12, 9)) == [], "Se a marca já é ontem, não há nada a carregar: []."
p = dias_para_carregar(None, date(2026, 12, 9))
assert len(p) == 30 and p[0] == date(2026, 11, 9) and p[-1] == date(2026, 12, 8), f"Primeira execução: os 30 dias até ontem (09/11 a 08/12). Veio {len(p)} dia(s)."
assert dias_para_carregar(date(2026, 12, 8), date(2026, 12, 9), desde=date(2026, 12, 1))[0] == date(2026, 12, 1), "Com desde (backfill), comece no desde, mesmo que a marca esteja mais à frente."
assert dias_para_carregar(None, date(2026, 12, 9), desde=date(2026, 12, 10)) == [], "Um desde no futuro não carrega nada."
`,
sol:R`from datetime import date, timedelta

def dias_para_carregar(marca, hoje, desde=None):
    if desde is None:
        desde = marca + timedelta(days=1) if marca else hoje - timedelta(days=30)
    dias = []
    d = desde
    while d < hoje:
        dias.append(d)
        d += timedelta(days=1)
    return dias


print(dias_para_carregar(date(2026, 12, 5), date(2026, 12, 9)))
print(dias_para_carregar(None, date(2026, 12, 9))[:2], "...")
`,
dica:R`Primeiro decida o dia inicial (‹desde›, ou ‹marca + timedelta(days=1)›, ou ‹hoje - timedelta(days=30)›). Depois um ‹while d < hoje›: o ‹<› (e não ‹<=›) é o que deixa o dia de hoje de fora.`},
faca:[
"Criar o ingerir.py",
"Rodar a carga inicial com --desde e conferir as pastas data_carga=...",
"Rodar de novo sem argumentos e ver 'nada a carregar'",
"Recarregar um dia com --dia e confirmar que o número de linhas não muda",
"Rodar a API como servidor (python api_loja.py --falhas 0.3) e ingerir com --url http://localhost:8000: ver os retries no log",
"Ver o passo 3 com [ok] no conferir.py e fazer commit"
],
q:[
["Por que a ingestão carrega até ontem, e não até agora?",["Porque a API não tem dados de hoje","Porque o dia de hoje ainda não terminou: carregá-lo daria um dia incompleto","Porque o Parquet não aceita a data de hoje","Para a carga rodar mais rápido"],1,"Carrega-se o período que já fechou, como no Airflow."],
["O que torna a gravação de um dia idempotente aqui?",["A marca d'água","Esvaziar a pasta do dia antes de gravar","Usar Parquet em vez de CSV","Gravar com o horário no nome do arquivo"],1,"Recarregar substitui. Com o horário no nome, cada recarga criaria um arquivo a mais (duplicando)."],
["Sem a carga inicial de clientes, o que aconteceria?",["Nada: os clientes chegariam com os pedidos","Os pedidos de quem se cadastrou antes da primeira carga ficariam sem cliente","A carga de pedidos falharia","Os clientes seriam duplicados"],1,"A busca incremental só traz o que mudou na janela; cadastros antigos e sem mudança nunca apareceriam."]
]},

{id:"p2-3",t:"Passo 3: testes da ingestão",min:40,
body:R`
A ingestão tem regras que, se quebrarem, estragam tudo em silêncio: a marca voltar, um dia duplicar, a paginação pular registros. Cada regra vira um teste.

Dois truques deixam os testes rápidos e estáveis:

- **‹tmp_path›**: o pytest dá uma pasta temporária nova para cada teste; a bronze de teste nunca se mistura com a sua.
- **Um "agora" fixo**: ‹FonteLocal(agora=...)› faz a API responder como se fosse sempre o mesmo instante. O resultado não depende do dia em que o teste roda.

## tests/test_api_loja.py

~~~pyx
@@ARQ:tests/test_api_loja.py@@
~~~

## tests/test_ingerir.py

~~~pyx
@@ARQ:tests/test_ingerir.py@@
~~~

Rode com ‹python -m pytest -q›. Depois **quebre de propósito**: troque, no ‹ingerir.py›, ‹if marca is None or dia > marca› por ‹if True›, rode os testes e veja qual acusa. Desfaça.
`,
ex:{mode:"py",
enun:R`
Revisão do passo, aqui na página. A regra da marca d'água do ‹ingerir.py› está isolada em ‹nova_marca(marca, dias_carregados)›: recebe a marca atual (uma ‹date›, ou ‹None› na primeira carga) e a lista de dias que acabaram de ser carregados, e devolve a marca nova. **A marca só avança, nunca volta.**

Escreva funções ‹test_...› com ‹assert›, como no pytest. A verificação roda os seus testes contra a função certa (todos têm de passar) e contra **4 versões com um erro cada**: a do ‹if True› da aula, uma que quebra na primeira carga, uma que zera a marca quando nada foi carregado e uma que nunca avança depois da primeira. Cada uma precisa ser pega por pelo menos um teste.
`,
start:R`from datetime import date


def nova_marca(marca, dias_carregados):
    for dia in dias_carregados:
        if marca is None or dia > marca:   # a marca só avança, nunca volta
            marca = dia
    return marca


def test_carga_normal_avanca():
    assert nova_marca(date(2026, 12, 5), [date(2026, 12, 6)]) == date(2026, 12, 6)

# TODO: mais testes (backfill de dias antigos, primeira carga, nada carregado)


for nome, f in list(globals().items()):
    if nome.startswith("test_"):
        f()
        print("passou:", nome)
`,
check:R`testes = {n: f for n, f in list(globals().items()) if n.startswith("test_") and callable(f)}
assert len(testes) >= 3, f"Escreva pelo menos 3 funções test_...; há {len(testes)}."
_certa = nova_marca
for n, f in testes.items():
    try:
        f()
    except AssertionError:
        raise AssertionError(f"O teste {n} falhou contra a função CERTA. Confira o valor esperado nele.")
def _m1(marca, dias):
    for dia in dias:
        marca = dia
    return marca
def _m2(marca, dias):
    for dia in dias:
        if dia > marca:
            marca = dia
    return marca
def _m3(marca, dias):
    return max(dias) if dias else None
def _m4(marca, dias):
    if marca is not None:
        return marca
    return max(dias) if dias else None
mutantes = [(_m1, "if True: a marca volta num backfill de dias antigos"), (_m2, "quebra na primeira carga (marca None)"),
            (_m3, "zera a marca quando nada foi carregado"), (_m4, "nunca avança depois da primeira carga")]
vivos = []
for m, desc in mutantes:
    globals()["nova_marca"] = m
    pegou = False
    for f in testes.values():
        try:
            f()
        except Exception:
            pegou = True
            break
    if not pegou:
        vivos.append(desc)
globals()["nova_marca"] = _certa
assert not vivos, f"Seus testes passaram em versões erradas da função: {'; '.join(vivos)}. Escreva um teste que pegue cada uma."
`,
sol:R`from datetime import date


def nova_marca(marca, dias_carregados):
    for dia in dias_carregados:
        if marca is None or dia > marca:   # a marca só avança, nunca volta
            marca = dia
    return marca


def test_carga_normal_avanca():
    assert nova_marca(date(2026, 12, 5), [date(2026, 12, 6)]) == date(2026, 12, 6)

def test_marca_nunca_volta():
    # backfill de dias antigos depois de a marca já estar em 08/12
    assert nova_marca(date(2026, 12, 8), [date(2026, 10, 1), date(2026, 10, 2)]) == date(2026, 12, 8)

def test_primeira_carga():
    assert nova_marca(None, [date(2026, 11, 9), date(2026, 11, 10)]) == date(2026, 11, 10)

def test_nada_carregado_mantem_a_marca():
    assert nova_marca(date(2026, 12, 8), []) == date(2026, 12, 8)


for nome, f in list(globals().items()):
    if nome.startswith("test_"):
        f()
        print("passou:", nome)
`,
dica:R`Um teste por regra: um backfill de outubro com a marca em dezembro (a marca fica em dezembro); a primeira carga com ‹marca=None›; uma carga com a lista vazia (a marca não muda). O ‹test_carga_normal_avanca› já pega a versão que nunca avança.`},
faca:[
"Criar a pasta tests/ com os dois arquivos",
"Rodar python -m pytest -q e ver tudo passar",
"Quebrar a regra da marca d'água de propósito e ver o teste falhar; desfazer",
"Ver o passo 4 com [ok] no conferir.py e fazer commit"
],
q:[
["Por que os testes usam ‹FonteLocal(agora=...)› com uma data fixa?",["Porque a API não funciona com a data atual","Para o resultado não depender do dia em que o teste roda","Para os testes rodarem em paralelo","Porque o pytest exige datas fixas"],1,"Teste que muda de resultado sozinho (flaky) perde a confiança do time."],
["O que o teste ‹test_marca_nunca_volta› protege?",["Que o backfill de dias antigos não faça a carga seguinte recarregar dias já carregados","Que a marca d'água seja gravada em JSON","Que a API devolva os dias em ordem","Que a pasta _estado exista"],0,"Se a marca voltasse, a próxima carga incremental repetiria dias à toa (ou pior, pularia)."]
]},

{id:"p2-4",t:"Passo 4: dbt, a camada prata",min:90,st:["Jinja2"],tr:["c23"],
prep:R`import duckdb
con = duckdb.connect()
# a bronze dos clientes: cada mudança vira uma linha nova, e um reprocesso pode trazer a mesma linha duas vezes
con.execute("""
create table bronze_clientes as select * from (values
    (1, ' Ana Souza ', 'ANA@Loja.com ',      'sp',  '2026-11-01 10:00:00', '2026-11-01'),
    (1, 'Ana Souza',   'ana.souza@loja.com', ' sp', '2026-12-03 09:00:00', '2026-12-03'),
    (2, 'Bruno Lima',  'bruno@loja.com',     'RJ',  '2026-11-20 08:00:00', '2026-11-20'),
    (3, 'Carla Dias',  'Carla@Loja.com',     'mg ', '2026-12-01 12:00:00', '2026-12-01'),
    (3, 'Carla Dias',  'Carla@Loja.com',     'mg ', '2026-12-01 12:00:00', '2026-12-02')
) as t(id, nome, email, uf, atualizado_em, data_carga)
""")
`,
body:R`
## O projeto dbt

O dbt fica na pasta ‹transformar/›. Ele lê **modelos** (arquivos ‹.sql› com um ‹select›), descobre a ordem pelas referências entre eles e cria views e tabelas no DuckDB.

~~~txt
transformar/
  dbt_project.yml        nome, pastas e materializações padrão
  profiles.yml           onde gravar: dados/loja.duckdb
  macros/                generate_schema_name.sql
  models/
    sources.yml          a bronze (arquivos Parquet)
    staging/             a prata: stg_*.sql e staging.yml (testes)
    marts/               o ouro: passo 5
  snapshots/  tests/     passo 5
~~~

~~~yml
@@ARQ:transformar/dbt_project.yml@@
~~~

O ‹profiles.yml› normalmente fica na pasta do usuário. Aqui ele mora no projeto, e o dbt o acha porque você roda os comandos **de dentro** de ‹transformar/›. Repare que os caminhos são relativos a essa pasta (‹../dados/...›).

~~~yml
@@ARQ:transformar/profiles.yml@@
~~~

Por padrão o dbt criaria os schemas ‹main_prata› e ‹main_ouro›. Esta macro faz ele usar os nomes como estão:

~~~sqlx
@@ARQ:transformar/macros/generate_schema_name.sql@@
~~~

## A bronze como source

A bronze não é uma tabela: são arquivos. O dbt-duckdb deixa declarar uma source com um ‹external_location›, e o ‹{name}› vira o nome de cada tabela:

~~~yml
@@ARQ:transformar/models/sources.yml@@
~~~

## Os modelos de staging

Cada modelo de staging faz o mesmo trabalho: renomear, padronizar tipos e **ficar com a versão mais recente** de cada registro. O ‹qualify row_number() over (...) = 1› do DuckDB faz isso sem subconsulta.

~~~sqlx
@@ARQ:transformar/models/staging/stg_clientes.sql@@
~~~

~~~sqlx
@@ARQ:transformar/models/staging/stg_pedidos.sql@@
~~~

Os itens vêm aninhados dentro do pedido (uma lista de ‹struct›). O ‹unnest› abre a lista em linhas:

~~~sqlx
@@ARQ:transformar/models/staging/stg_itens_pedido.sql@@
~~~

~~~sqlx
@@ARQ:transformar/models/staging/stg_produtos.sql@@
~~~

## Testes em YAML

~~~yml
@@ARQ:transformar/models/staging/staging.yml@@
~~~

O teste de relacionamento dos pedidos com os clientes é só um **aviso** (‹severity: warn›): um cliente que mudou depois da janela carregada só chega no dia da mudança, e nesse meio-tempo o pedido fica sem cliente. Isso é esperado em fontes incrementais, mas vale saber que acontece.

## Rodando

~~~sh
cd transformar
dbt debug                      # confere o profile e a conexão
dbt build --select staging     # cria as views da prata e roda os testes delas
~~~

Abra o resultado com DuckDB (‹python -c "import duckdb; duckdb.connect('../dados/loja.duckdb').sql('select * from prata.stg_clientes limit 5').show()"›) e confira: e-mails em minúsculas, UF em maiúsculas, um cliente por linha.

>💡 Quando um modelo der erro, abra o SQL que o dbt realmente rodou em ‹target/compiled/loja/models/...›. Copie, rode no DuckDB e ache o problema por lá.
`,
ex:{mode:"py",
enun:R`
Revisão do passo, aqui na página, com o DuckDB de verdade. A tabela ‹bronze_clientes› (na conexão ‹con›) tem as colunas ‹id›, ‹nome›, ‹email›, ‹uf›, ‹atualizado_em› e ‹data_carga›, todas como texto, com **todas as versões** de cada cliente. O cliente 3 foi carregado duas vezes com a mesma mudança (um reprocesso).

Escreva em ‹STG_CLIENTES› o ‹select› do modelo de staging, como o ‹stg_clientes.sql› (aqui lendo ‹bronze_clientes› no lugar do ‹source›). As colunas, nesta ordem:

- ‹cliente_id› (o ‹id›), ‹nome› sem espaços nas pontas, ‹email› sem espaços e em minúsculas, ‹uf› sem espaços e em maiúsculas, ‹atualizado_em› como ‹timestamp›;
- **uma linha por cliente**, a versão mais recente (empate em ‹atualizado_em›: a de ‹data_carga› maior).
`,
start:R`STG_CLIENTES = """
select
    id as cliente_id,
    nome,
    email,
    uf,
    atualizado_em
from bronze_clientes
"""

print(con.sql(STG_CLIENTES + " order by cliente_id"))
`,
check:R`rel = con.sql(STG_CLIENTES)
assert rel.columns == ["cliente_id", "nome", "email", "uf", "atualizado_em"], f"As colunas devem ser cliente_id, nome, email, uf e atualizado_em, nessa ordem; vieram {rel.columns}."
linhas = sorted(rel.fetchall())
assert len(linhas) == 3, f"Deve sair uma linha por cliente (3); saíram {len(linhas)}. O cliente 3 veio duas vezes? Use row_number(), e não rank(), no qualify."
esperado = [(1, "Ana Souza", "ana.souza@loja.com", "SP"), (2, "Bruno Lima", "bruno@loja.com", "RJ"), (3, "Carla Dias", "carla@loja.com", "MG")]
obtido = [tuple(l[:4]) for l in linhas]
assert obtido == esperado, f"Esperado (versão mais recente, padronizada): {esperado}. Veio: {obtido}."
assert str(linhas[0][4]).startswith("2026-12-03 09:00"), f"A Ana deve vir com a versão de 2026-12-03 09:00; veio {linhas[0][4]}."
assert "timestamp" in str(rel.types[4]).lower(), f"atualizado_em deve ser timestamp (cast); é {rel.types[4]}."
`,
sol:R`STG_CLIENTES = """
select
    id                                as cliente_id,
    trim(nome)                        as nome,
    lower(trim(email))                as email,
    upper(trim(uf))                   as uf,
    cast(atualizado_em as timestamp)  as atualizado_em
from bronze_clientes
qualify row_number() over (partition by id order by atualizado_em desc, data_carga desc) = 1
"""

print(con.sql(STG_CLIENTES + " order by cliente_id"))
`,
dica:R`As colunas: ‹trim(nome)›, ‹lower(trim(email))›, ‹upper(trim(uf))› e ‹cast(atualizado_em as timestamp)›. A última versão, sem subconsulta: ‹qualify row_number() over (partition by id order by atualizado_em desc, data_carga desc) = 1› no fim do ‹select›.`,
porque:R`Repare no que o ‹rank()› faria com o cliente 3: as duas linhas empatam em tudo e ganham rank 1, e o cliente sai duplicado na prata. O ‹row_number()› sempre escolhe uma só. É por isso que o modelo do projeto usa ‹row_number()› e desempata pela ‹data_carga›.`},
faca:[
"Criar a pasta transformar/ com dbt_project.yml, profiles.yml e a macro",
"Rodar dbt debug até aparecer All checks passed",
"Criar sources.yml e os quatro modelos de staging, com o staging.yml",
"Rodar dbt build --select staging e ver os testes passarem",
"Abrir target/compiled e ler o SQL gerado de um modelo",
"Fazer commit"
],
q:[
["Para que serve o ‹qualify row_number() over (partition by cliente_id order by atualizado_em desc) = 1›?",["Ordenar os clientes por data","Ficar só com a versão mais recente de cada cliente","Numerar os clientes para criar uma chave","Remover clientes sem e-mail"],1,"A bronze guarda todas as versões; a prata fica com a última de cada chave."],
["Por que os modelos de staging são views, e não tabelas?",["Porque o DuckDB não cria tabelas","Porque são baratos de calcular e assim sempre refletem a bronze atual","Porque o dbt não deixa staging ser tabela","Para economizar espaço no Git"],1,"É a materialização definida no dbt_project.yml; dá para mudar se ficar lento."],
["O que o ‹source('bronze', 'pedidos')› faz no modelo?",["Copia os arquivos da bronze para o banco","Aponta para os arquivos Parquet declarados no sources.yml e registra a dependência","Executa a ingestão antes do modelo","Cria uma tabela pedidos na bronze"],1,"Assim o dbt sabe de onde o modelo lê e mostra isso no grafo de linhagem."]
]},

{id:"p2-5",t:"Passo 5: dbt, ouro, incremental, snapshot e testes",min:90,tr:["c23"],
prep:R`import duckdb
con = duckdb.connect()
con.execute("""
create table fct_itens_vendidos as select * from (values
    (101, 'P1', date '2026-12-01',  50.00, true),
    (101, 'P2', date '2026-12-01',  25.50, true),
    (102, 'P1', date '2026-12-01',  50.00, false),
    (103, 'P3', date '2026-12-02', 120.00, true),
    (104, 'P2', date '2026-12-02',  25.50, true),
    (105, 'P3', date '2026-12-03', 120.00, true)
) as t(pedido_id, produto_id, dia_pedido, valor, conta_na_receita)
""")

def montar_ouro(com_cancelados=False, sem_dia=None):
    """A vendas_diarias (simplificada: dia e receita). Os parâmetros montam versões com defeito."""
    filtro = "true" if com_cancelados else "conta_na_receita"
    if sem_dia:
        filtro += " and dia_pedido <> date '" + sem_dia + "'"
    con.execute("create or replace table vendas_diarias as select dia_pedido as dia, round(sum(valor), 2) as receita "
                "from fct_itens_vendidos where " + filtro + " group by all order by 1")

montar_ouro()
`,
body:R`
## O ouro: fato e dimensões

O grão da fato é **um item de um pedido**. As dimensões descrevem clientes e produtos. A tabela ‹vendas_diarias› é a que o negócio consome.

~~~sqlx
@@ARQ:transformar/models/marts/dim_clientes.sql@@
~~~

~~~sqlx
@@ARQ:transformar/models/marts/dim_produtos.sql@@
~~~

## A fato incremental

Recalcular a fato inteira todo dia funciona, mas não escala. Com ‹materialized='incremental'›, na primeira execução o dbt cria a tabela; nas seguintes, roda o ‹select› só com o filtro do ‹is_incremental()› e **substitui** as linhas com a mesma ‹unique_key›.

~~~sqlx
@@ARQ:transformar/models/marts/fct_itens_vendidos.sql@@
~~~

Por que a folga de 1 dia? Um pedido pago hoje pode ser cancelado amanhã. Reprocessando os pedidos que mudaram (com folga para atrasos), a fato acompanha o status sem recalcular tudo. Para reconstruir do zero: ‹dbt build --full-refresh›.

~~~sqlx
@@ARQ:transformar/models/marts/vendas_diarias.sql@@
~~~

## Testes do ouro

Além dos testes prontos (‹unique›, ‹not_null›, ‹relationships›), dá para escrever os seus. Um **teste genérico** é reaproveitável em qualquer modelo:

~~~sqlx
@@ARQ:transformar/tests/generic/unique_combination.sql@@
~~~

~~~yml
@@ARQ:transformar/models/marts/marts.yml@@
~~~

Um **teste singular** é uma consulta que deve voltar vazia. Este reconcilia a receita do ouro com a soma dos itens, centavo por centavo:

~~~sqlx
@@ARQ:transformar/tests/receita_bate_com_os_itens.sql@@
~~~

~~~sqlx
@@ARQ:transformar/tests/email_valido.sql@@
~~~

## O histórico: snapshot (SCD tipo 2)

A prata só tem a versão atual de cada cliente. O **snapshot** guarda as anteriores: quando o e-mail muda, a linha antiga ganha ‹dbt_valid_to› e uma nova é aberta.

~~~yml
@@ARQ:transformar/snapshots/clientes.yml@@
~~~

## Rodando tudo

~~~sh
dbt build        # modelos, testes e snapshot, na ordem do grafo
dbt docs generate && dbt docs serve    # a documentação, com o grafo de linhagem
~~~

O ‹dbt build› para os dependentes de um modelo cujo teste falhou: dado errado não se propaga para o ouro.

Rode a ingestão de mais um dia e o ‹dbt build› de novo: no log, a fato aparece como incremental e processa só os pedidos que mudaram.
`,
ex:{mode:"py",
enun:R`
Revisão do passo, aqui na página, com o DuckDB de verdade. Na conexão ‹con› estão a ‹fct_itens_vendidos› (com ‹dia_pedido›, ‹valor› e ‹conta_na_receita›) e uma ‹vendas_diarias› simplificada (‹dia› e ‹receita›). O código inicial traz o teste singular ‹receita_bate_com_os_itens.sql› do projeto, que compara os **totais**.

Melhore o teste em ‹TESTE_RECEITA›: compare **dia a dia** e devolva uma linha por dia que não bate (diferença maior que 0.05), com as colunas ‹dia›, ‹receita_ouro› e ‹receita_itens›. Ele precisa pegar três defeitos, que a verificação monta com ‹montar_ouro(...)›:

- o ouro somou os itens cancelados;
- o ouro perdeu um dia inteiro (o dia existe nos itens, mas não no ouro: use ‹full outer join› e ‹coalesce›);
- dois dias errados que **se compensam** (um com 10 a mais, outro com 10 a menos). O teste de totais deixa esse passar.
`,
start:R`TESTE_RECEITA = """
with ouro as (
    select sum(receita) as total from vendas_diarias
),
itens as (
    select sum(valor) as total from fct_itens_vendidos where conta_na_receita
)
select ouro.total as total_ouro, itens.total as total_itens
from ouro, itens
where abs(ouro.total - itens.total) > 0.05
"""

montar_ouro(com_cancelados=True)       # um ouro com defeito, para ver o teste acusar
print(con.sql(TESTE_RECEITA))
montar_ouro()
`,
check:R`def _rodar():
    r = con.sql(TESTE_RECEITA)
    return r.columns, r.fetchall()
montar_ouro()
cols, linhas = _rodar()
assert linhas == [], f"Com o ouro certo, o teste deve voltar vazio; voltou {linhas}."
assert cols == ["dia", "receita_ouro", "receita_itens"], f"As colunas devem ser dia, receita_ouro e receita_itens; vieram {cols}."
dias = lambda ls: sorted(str(l[0]) for l in ls)
montar_ouro(com_cancelados=True)
d = dias(_rodar()[1])
assert d == ["2026-12-01"], f"Com os cancelados somados, só o dia 2026-12-01 não bate; o teste apontou {d}."
montar_ouro(sem_dia="2026-12-02")
d = dias(_rodar()[1])
assert d == ["2026-12-02"], f"Com o dia 2026-12-02 faltando no ouro, o teste deve apontar esse dia (full outer join e coalesce); apontou {d}."
montar_ouro()
con.execute("update vendas_diarias set receita = receita + 10 where dia = date '2026-12-01'")
con.execute("update vendas_diarias set receita = receita - 10 where dia = date '2026-12-02'")
d = dias(_rodar()[1])
assert d == ["2026-12-01", "2026-12-02"], f"Com +10 num dia e -10 no outro, o total bate, mas os dois dias estão errados; o teste apontou {d}."
montar_ouro()
`,
sol:R`TESTE_RECEITA = """
with ouro as (
    select dia, sum(receita) as receita_ouro
    from vendas_diarias
    group by dia
),
itens as (
    select dia_pedido as dia, sum(valor) as receita_itens
    from fct_itens_vendidos
    where conta_na_receita
    group by dia_pedido
)
select
    coalesce(o.dia, i.dia)          as dia,
    coalesce(o.receita_ouro, 0)     as receita_ouro,
    coalesce(i.receita_itens, 0)    as receita_itens
from ouro o
full outer join itens i on o.dia = i.dia
where abs(coalesce(o.receita_ouro, 0) - coalesce(i.receita_itens, 0)) > 0.05
"""

montar_ouro(com_cancelados=True)       # um ouro com defeito, para ver o teste acusar
print(con.sql(TESTE_RECEITA))
montar_ouro()
`,
dica:R`Agrupe os dois lados por dia (no ouro, ‹group by dia›; nos itens, ‹group by dia_pedido›, com ‹where conta_na_receita›). Junte com ‹full outer join ... on o.dia = i.dia›, para um dia que só existe de um lado também aparecer, e troque o nulo por 0 com ‹coalesce›.`,
porque:R`Um teste por total é bom alarme, mas não diz **onde** está o problema e deixa passar erros que se compensam. O teste por dia aponta a linha exata a investigar. No dbt, uma linha devolvida já é uma falha, e o ‹dbt build› mostra quantas foram.`},
faca:[
"Criar os modelos de marts, os testes e o snapshot",
"Rodar dbt build e ver tudo PASS",
"Quebrar o teste de propósito: no vendas_diarias, troque where f.conta_na_receita por where true; ver o teste de receita falhar; desfazer",
"Ingerir mais um dia, rodar dbt build de novo e ver o modelo incremental",
"Abrir o dbt docs serve e navegar pelo grafo de linhagem",
"Ver o passo 5 com [ok] no conferir.py e fazer commit"
],
q:[
["Num modelo incremental, o que o filtro dentro de ‹{% if is_incremental() %}› faz na PRIMEIRA execução?",["Filtra os dados do último dia","Nada: na primeira execução (e no --full-refresh) ele não entra","Dá erro, porque a tabela ainda não existe","Carrega só a folga de 1 dia"],1,"Sem a tabela, não há o que comparar: o modelo é criado com tudo."],
["Para que serve o ‹unique_key=['pedido_id', 'produto_id']›?",["Criar um índice","Substituir as linhas que já existem com a mesma chave, em vez de duplicar","Ordenar a tabela","Garantir que o teste unique passe"],1,"Com delete+insert, as linhas da mesma chave são apagadas e regravadas."],
["Um teste singular falha quando...",["a consulta devolve alguma linha","a consulta devolve zero linhas","a consulta demora mais que 1 minuto","o modelo testado é incremental"],0,"Escreva a consulta procurando o problema: se achou alguma linha, há problema."]
]},

{id:"p2-6",t:"Passo 6: orquestração com pipeline.py e Airflow",min:90,st:["APScheduler"],tr:["c22","c42"],
body:R`
## Sem Airflow: pipeline.py

Antes da ferramenta, a lógica: ingestão, depois ‹dbt build›, e código de saída 1 se algo falhar. O dbt é chamado pelo Python com o ‹dbtRunner›, a forma oficial de usar o dbt de dentro de um programa.

~~~pyx
@@ARQ:pipeline.py@@
~~~

~~~sh
python pipeline.py
~~~

Isso já resolve muita coisa: dá para agendar no Agendador de Tarefas (como no projeto 1) ou no cron.

## Com Airflow: o DAG

O DAG faz o mesmo, com o que o Airflow acrescenta: horário, retries, histórico de cada execução, backfill pela interface e alerta de falha. Repare no ‹logical_date›: no Airflow 3, ele é o horário do disparo, então o dia a carregar é o **anterior**. Uma execução manual pode vir **sem** ‹logical_date› (no Airflow 3 ele é opcional); por isso o código cai para ‹dag_run.run_after›, o momento em que a execução foi pedida.

~~~pyx
@@ARQ:dags/pipeline_loja.py@@
~~~

A tarefa de ingestão também faz um teste de sanidade: um dia sem nenhum pedido levanta erro (a fonte pode ter parado), e o Airflow tenta de novo e depois marca a falha.

## Rodando o Airflow sem instalar nada: GitHub Codespaces

O Airflow não roda direto no Windows. Se você não tem Docker (ou o PC do trabalho não deixa instalar), use o **Codespaces**: uma máquina Linux na nuvem, aberta no navegador com o VS Code, que o GitHub dá de graça por algumas horas por mês.

O que o Codespaces monta vem de uma pasta ‹.devcontainer› no repositório, com quatro arquivos.

‹.devcontainer/devcontainer.json›: a receita do ambiente, que diz qual compose usar, que script rodar ao criar e quais portas abrir.

~~~json
@@ARQ:.devcontainer/devcontainer.json@@
~~~

‹.devcontainer/compose.yml›: o container onde você trabalha e um RustFS ao lado (um servidor S3 local, compatível com o MinIO).

~~~yml
@@ARQ:.devcontainer/compose.yml@@
~~~

‹.devcontainer/preparar.sh›: instala os pacotes do projeto e o Airflow.

~~~sh
@@ARQ:.devcontainer/preparar.sh@@
~~~

‹.devcontainer/airflow.sh›: chama o Airflow já apontando para a pasta ‹dags›.

~~~sh
@@ARQ:.devcontainer/airflow.sh@@
~~~

Por que o Airflow fica num **venv separado**? Ele fixa a versão de dezenas de bibliotecas (o arquivo de *constraints*). No mesmo ambiente do dbt, um dos dois acabaria com a versão errada de algo. O DAG não precisa do dbt dentro do venv do Airflow: a tarefa ‹dbt_build› chama o comando ‹dbt› pelo PATH.

Para usar:

1. Faça commit e push da pasta ‹.devcontainer›.
2. No GitHub, no seu repositório: **Code → Codespaces → Create codespace on main**. O primeiro preparo leva alguns minutos (o ‹preparar.sh› roda sozinho).
3. No terminal do Codespaces: ‹python pipeline.py --desde 2026-11-01›, para ter dados.
4. Teste o DAG uma vez, sem agendador: ‹bash .devcontainer/airflow.sh dags test pipeline_loja $(date -u +%F)›. A data é a de hoje, então ele carrega o dia de ontem e roda o ‹dbt build›, mostrando o log de cada tarefa.

>! Por que hoje, e não uma data antiga? A API devolve cada pedido no estado **atual**, com o ‹atualizado_em› da última mudança. Um pedido criado no dia 2 e entregue no dia 8 aparece na janela do dia 8, não na do dia 2. Por isso, rodar o DAG para um dia antigo traz quase só pedidos cancelados (que pararam de mudar), e a ouro não ganha receita nova. Essa é a regra da carga incremental por ‹atualizado_em›: cada execução pega **o que mudou** naquela janela, não **o que foi criado** nela. Para recarregar o passado, use ‹python pipeline.py --desde ...›.
5. Suba a interface: ‹bash .devcontainer/airflow.sh standalone›. Na aba **PORTS**, abra a porta 8080. Ative o DAG ‹pipeline_loja›, dispare uma execução e abra os logs de cada tarefa.

>! Pare o codespace quando terminar (ele para sozinho depois de 30 minutos parado, mas as horas grátis contam enquanto ele está ligado).

## Rodando o Airflow no seu PC (precisa de Docker)

Com Docker Desktop, o caminho é o ‹docker-compose.yaml› oficial ("Running Airflow in Docker", na documentação do Airflow):

1. Instale o Docker Desktop.
2. Na pasta do projeto, baixe o ‹docker-compose.yaml› da versão 3 do Airflow, seguindo a documentação, e crie as pastas ‹logs› e ‹plugins› (a ‹dags› você já tem). Crie também um arquivo ‹.env›, com uma linha só: ‹AIRFLOW_UID=50000›. Sem ele, o compose para com ‹env file ... .env not found›. Crie pelo VS Code (Novo arquivo): no PowerShell 5, o ‹echo AIRFLOW_UID=50000 > .env› grava o arquivo em UTF-16, e o Docker reclama de ‹unexpected character "�" in variable name›. No Linux, use ‹echo "AIRFLOW_UID=$(id -u)" > .env›.
3. No bloco ‹x-airflow-common› do arquivo, dois ajustes. A linha ‹_PIP_ADDITIONAL_REQUIREMENTS› **já existe** no ‹environment›: troque o valor dela, para que fique ‹_PIP_ADDITIONAL_REQUIREMENTS: "dbt-duckdb pyarrow requests"› (uma segunda linha com a mesma chave dá ‹mapping key "_PIP_ADDITIONAL_REQUIREMENTS" already defined›). E acrescente o volume ‹- ./:/opt/projeto› aos ‹volumes›, logo abaixo do das ‹dags›, para o DAG enxergar o código e os dados. Confira com ‹docker compose config -q›: sem mensagem, está certo.
4. ‹docker compose up airflow-init› e depois ‹docker compose up -d›. Abra http://localhost:8080 (usuário e senha estão na documentação).
5. Ative o DAG ‹pipeline_loja› e dispare uma execução manual. Abra os logs de cada tarefa.

>! O ‹_PIP_ADDITIONAL_REQUIREMENTS› instala pacotes a cada vez que o container sobe: serve para estudar. Em produção, o certo é uma imagem própria (um ‹Dockerfile› que parte da imagem do Airflow e instala os pacotes).

Sem Docker e sem Codespaces? Siga com o ‹pipeline.py›: o conferidor aceita o DAG escrito, e a lógica é a mesma.
`,
ex:{mode:"py",
enun:R`
Revisão do passo, aqui na página: a conta de datas da tarefa ‹ingerir_dia› do DAG. Escreva ‹janela(logical_date, run_after)›, que devolve a tupla ‹(desde, ate)› de ‹date›s que a tarefa passa para o ‹ingerir.ingerir(desde=..., ate=...)›:

- o momento de referência é o ‹logical_date›; numa execução manual sem ele (‹None›), vale o ‹run_after›;
- o dia a carregar é o **anterior** ao momento de referência (o dia que já fechou);
- ‹desde› é esse dia e ‹ate› é o dia seguinte a ele (o ‹ingerir› carrega ‹[desde, ate)›).

Os momentos chegam como ‹datetime› com fuso UTC, como no Airflow 3.
`,
start:R`from datetime import date, datetime, timedelta, timezone


def janela(logical_date, run_after):
    momento = logical_date
    dia = momento.date()
    return dia, dia + timedelta(days=1)


print(janela(datetime(2026, 12, 10, 6, 0, tzinfo=timezone.utc), None))
`,
check:R`from datetime import date, datetime, timezone
utc = timezone.utc
r = janela(datetime(2026, 12, 10, 6, 0, tzinfo=utc), datetime(2026, 12, 10, 6, 0, 3, tzinfo=utc))
assert r == (date(2026, 12, 9), date(2026, 12, 10)), f"Disparo agendado às 06:00 do dia 10: carrega o dia 9, janela (09/12, 10/12). Veio {r}."
assert all(type(x) is date for x in r), f"desde e ate devem ser date (use .date()), não datetime; vieram {[type(x).__name__ for x in r]}."
try:
    r = janela(None, datetime(2026, 12, 10, 14, 30, tzinfo=utc))
except (AttributeError, TypeError):
    raise AssertionError("Uma execução manual pode vir com logical_date None: aí use o run_after (logical_date or run_after).")
assert r == (date(2026, 12, 9), date(2026, 12, 10)), f"Execução manual às 14:30 do dia 10, sem logical_date: carrega o dia 9. Veio {r}."
r = janela(datetime(2026, 12, 1, 0, 30, tzinfo=utc), None)
assert r == (date(2026, 11, 30), date(2026, 12, 1)), f"Disparo à 00:30 do dia 01/12: carrega 30/11, mesmo virando o mês. Veio {r}."
`,
sol:R`from datetime import date, datetime, timedelta, timezone


def janela(logical_date, run_after):
    momento = logical_date or run_after
    dia = (momento - timedelta(days=1)).date()
    return dia, dia + timedelta(days=1)


print(janela(datetime(2026, 12, 10, 6, 0, tzinfo=timezone.utc), None))
`,
dica:R`‹momento = logical_date or run_after› e ‹dia = (momento - timedelta(days=1)).date()›: subtrair um dia do ‹datetime› e só depois pegar a data cuida da virada de mês sozinho.`},
faca:[
"Criar o pipeline.py e rodar o pipeline inteiro com um comando",
"Criar dags/pipeline_loja.py",
"Criar a pasta .devcontainer e abrir o projeto num Codespace (ou usar o compose oficial, com Docker)",
"Rodar o DAG com airflow dags test, depois subir a interface, ativar o DAG e disparar uma execução",
"Fazer uma tarefa falhar de propósito e ver os retries na interface",
"Ver o passo 6 com [ok] no conferir.py e fazer commit"
],
q:[
["Uma execução do DAG disparada às 06:00 do dia 10 carrega qual dia?",["O dia 10","O dia 9","Os dias 9 e 10","Depende do catchup"],1,"No Airflow 3, o logical_date de uma execução agendada é o próprio disparo; o código calcula o dia anterior."],
["Por que o DAG tem ‹max_active_runs=1›?",["Para economizar memória","Porque a marca d'água é uma só: duas execuções ao mesmo tempo podem se atrapalhar","Porque o dbt não roda em paralelo","Porque o Airflow exige"],1,"Duas cargas simultâneas gravariam a mesma marca e as mesmas pastas."],
["Qual a vantagem de ter também o ‹pipeline.py›, se já existe o DAG?",["Nenhuma, é duplicação","Rodar e depurar o pipeline inteiro no seu PC, sem Airflow, e no CI","O pipeline.py é mais rápido que o Airflow","O Airflow precisa dele para rodar"],1,"A lógica mora no código Python e no dbt; o orquestrador só decide quando e em que ordem."]
]},

{id:"p2-7",t:"Passo 7: CI, README e GitHub, e os desafios",min:60,tr:["c43","c51"],
body:R`
## O CI

A cada push e pull request, o GitHub sobe uma máquina limpa, instala tudo e roda: os testes do pytest, a ingestão de uma semana fixa e o ‹dbt build›. Como a API simulada é determinística, o CI vê sempre os mesmos dados.

~~~yml
@@ARQ:.github/workflows/ci.yml@@
~~~

Crie o repositório no GitHub, faça o push e acompanhe a aba **Actions**. Depois proteja a ‹main›: em Settings → Branches, exija o check do CI antes do merge.

## O README

O README é a primeira coisa que quem avalia o seu GitHub vai ler. Responda nesta ordem:

1. **Qual problema** o projeto resolve, em duas frases.
2. **Arquitetura**: um desenho (o diagrama em texto do passo 0 serve).
3. **Como rodar**: os comandos, do venv ao ‹python pipeline.py›.
4. **Decisões**: por que Parquet por dia, por que a marca d'água fica na bronze, por que deduplicar na prata, por que a fato é incremental. É o que mostra que você entendeu, e não só copiou.
5. **O que faria a seguir.**

Escreva com as suas palavras. O conferidor só verifica se o arquivo existe; quem avalia de verdade é quem vai ler.

## Desafios (sem guia)

1. **Bucket S3.** No Codespaces, o RustFS já está rodando ao lado (veja o ‹compose.yml›), com ‹S3_ENDPOINT_URL› e as chaves definidas. Abra o console dele pela porta 9001 da aba PORTS (usuário e senha ‹rustfsadmin›), crie o bucket ‹loja› e rode com ‹BRONZE_URI=s3://loja/bronze› e o ‹dbt build --target s3›. Fora do Codespaces, suba um RustFS (ou MinIO) no Docker. O RustFS entrou no lugar do MinIO porque a MinIO parou de publicar imagens gratuitas no Docker Hub em 2025: em infraestrutura, uma dependência pode sumir, e é por isso que o código fala **S3**, e não com um produto. O código já está pronto: o desafio é a infraestrutura, e entender por que nada no ‹ingerir.py› precisou mudar.
2. **Alerta.** Quando um teste do dbt falhar, mande uma mensagem no Teams ou no Slack (webhook), usando o ‹on_failure_callback› do Airflow.
3. **Iceberg.** Grave a prata como tabela Iceberg (pyiceberg) e consulte pelo Trino ou pelo próprio DuckDB.
4. **Terraform.** Crie o bucket e uma política de acesso só de leitura ao ouro, como no exercício de IAM.
5. **Painel.** Um Streamlit lendo ‹ouro.vendas_diarias›, com receita por categoria e ticket médio.
6. **Fonte de verdade.** Troque a API simulada por uma API pública com paginação, ou pelo banco do seu trabalho.
`,
faca:[
"Criar .github/workflows/ci.yml, fazer push e ver o CI verde na aba Actions",
"Proteger a main exigindo o CI",
"Escrever o README com as cinco partes",
"Ver todos os passos com [ok] no conferir.py",
"Fazer pelo menos um desafio, sem guia",
"Contar o projeto em voz alta como numa entrevista: problema, arquitetura, decisões e o que faria diferente"
],
q:[
["Por que o CI ingere uma semana fixa (‹--desde 2026-06-01 --ate 2026-06-08›) e não 'até ontem'?",["Porque o CI não tem acesso à data de hoje","Para os dados (e o resultado dos testes) serem sempre os mesmos, em qualquer dia","Porque a API só tem dados de junho","Para o CI rodar mais rápido"],1,"CI precisa ser reproduzível: com a fonte determinística e o período fixo, um teste que falha aponta mudança de código, não de dados."],
["Qual parte do README mais mostra que você entendeu o projeto?",["A lista de bibliotecas","As decisões e o porquê de cada uma","As instruções de instalação","O desenho da arquitetura"],1,"Instalação e lista qualquer um copia; justificar escolhas, não."]
]}
]});
}
