{
const R=String.raw;
(window.AULAS=window.AULAS||[]).push({
id:"py",t:"Python do zero, para quem sabe SQL",c:"#7cb7ff",fase:"Roteiro · semana 1",
aulas:[

{id:"py-1",t:"Variáveis, tipos e f-strings",min:20,st:["python"],
body:R`
Python roda o arquivo de cima para baixo, uma linha por vez. Não existe DECLARE: uma variável nasce quando você atribui um valor a ela, e o tipo vem do próprio valor.

~~~py
servidor = "SRVSQL01"     # str   -> texto, como VARCHAR
bancos = 14               # int   -> INT
uso_gb = 412.7            # float -> FLOAT / DECIMAL
ativo = True              # bool  -> BIT (True / False)
ultimo_erro = None        # None  -> NULL

print(servidor, bancos, uso_gb, ativo, ultimo_erro)
print(type(uso_gb))
~~~

Aperte **▶ Rodar** em qualquer exemplo: é Python de verdade, rodando no seu navegador. A primeira execução demora alguns segundos porque o Python é carregado; depois é instantâneo. Pode mudar o código? Não neste bloco, mas o exercício lá embaixo é todo seu.

## Contas e texto, lado a lado com o SQL

| SQL | Python | Observação |
| ‹a + b›, ‹a * b› | ‹a + b›, ‹a * b› | igual |
| ‹7 / 2› entre INT dá 3 (SQL Server, PostgreSQL; no Oracle dá 3.5) | ‹7 / 2› dá 3.5 | ‹/› sempre devolve decimal |
| ‹7 / 2› inteiro | ‹7 // 2› dá 3 | divisão inteira |
| ‹7 % 2› | ‹7 % 2› | resto |
| ‹POWER(2, 10)› | ‹2 ** 10› | potência |
| ‹'a' + 'b'› ou CONCAT | ‹"a" + "b"› | junta textos |
| ‹UPPER(x)›, ‹LEN(x)› | ‹x.upper()›, ‹len(x)› | métodos de texto |
| ‹ROUND(x, 1)› | ‹round(x, 1)› | arredonda |
| ‹ISNULL(x, 0)› | ‹x if x is not None else 0› | NULL vira None |

## f-string: o jeito certo de montar texto

Coloque um ‹f› antes das aspas e escreva variáveis entre chaves. Depois de ‹:› vem o formato: ‹.1f› é uma casa decimal, ‹>8› alinha à direita em 8 posições, ‹,› separa milhar.

~~~py
servidor = "SRVORA01"
livre = 91.4567
linhas = 1284533

print(f"{servidor}: {livre:.1f} GB livres")
print(f"|{servidor:<10}|{livre:>8.2f}|")
print(f"{linhas:,} linhas")
print(f"{0.8734:.1%} usado")
~~~

## Convertendo tipos

Texto que veio de arquivo ou de tela é sempre ‹str›. Para fazer conta, converta: ‹int("42")›, ‹float("3.14")›; para texto, ‹str(10)›. Misturar texto e número sem converter dá erro:

~~~py
total = 5
print("total: " + str(total))   # funciona
print(f"total: {total}")        # melhor ainda
print("total: " + total)        # TypeError
~~~

> Leia o erro da última linha para cima: ‹TypeError: can only concatenate str (not "int") to str› diz exatamente o que aconteceu. Você vai ver muito traceback nas aulas, e é assim que se aprende.

Nomes de variável: letras minúsculas com ‹_› (‹uso_gb›, ‹total_bancos›). Maiúsculas e minúsculas são diferentes: ‹Total› e ‹total› são duas variáveis.
`,
ex:{mode:"py",
enun:R`
O disco E: tem ‹total_gb = 500› e ‹livre_gb = 87.5›. Crie a variável ‹pct_usado› com o percentual usado (de 0 a 100) e imprima **exatamente** a frase:

~~~txt
Disco E: 82.5% usado
~~~
`,
start:R`total_gb = 500
livre_gb = 87.5

# crie pct_usado e imprima a frase
`,
check:R`assert "pct_usado" in globals(), "Crie a variável pct_usado."
assert isinstance(pct_usado, (int, float)), "pct_usado deve ser um número, não texto."
assert abs(pct_usado - 82.5) < 0.01, f"pct_usado deveria ser 82.5, mas ficou {pct_usado}. Usado = total - livre."
assert "Disco E: 82.5% usado" in _saida, "A conta está certa. Agora a saída precisa ter exatamente: Disco E: 82.5% usado"
`,
sol:R`total_gb = 500
livre_gb = 87.5

pct_usado = (total_gb - livre_gb) / total_gb * 100
print(f"Disco E: {pct_usado:.1f}% usado")
`,
dica:R`Usado é ‹total_gb - livre_gb›. Divida pelo total e multiplique por 100. No print, use ‹{pct_usado:.1f}› dentro da f-string.`},
q:[
["Quanto dá ‹7 / 2› em Python?",["3.5","3","4","Erro"],0,"‹/› sempre devolve decimal. Para a divisão inteira, use ‹7 // 2›, que dá 3."],
["Qual é o NULL do Python?",["‹0›","‹None›","‹\"\"›","‹False›"],1,"‹None› é a ausência de valor. Teste com ‹x is None›."],
["O que imprime ‹print(f\"{3.14159:.2f}\")›?",["3.14159","3.1","{3.14159:.2f}","3.14"],3,"‹.2f› formata com duas casas decimais."]
]},

{id:"py-2",t:"Listas e dicionários: colunas e linhas",min:25,st:["python"],
body:R`
Duas estruturas resolvem quase tudo no dia a dia:

- **lista** ‹[...]›: uma sequência em ordem, como os valores de uma coluna;
- **dicionário** ‹{chave: valor}›: pares nome e valor, como uma linha com o nome das colunas.

~~~py
bancos = ["master", "ERP_PROD", "msdb"]
bancos.append("DW")                 # INSERT no fim
print(bancos)
print(bancos[0], bancos[-1])        # primeiro e último
print(bancos[1:3])                  # fatia: do índice 1 até antes do 3
print(len(bancos), "bancos")
print("DW" in bancos)               # como o IN do SQL
~~~

O índice começa em **0**. Índice negativo conta do fim: ‹[-1]› é o último.

~~~py
linha = {"banco": "ERP_PROD", "gb": 412.7, "recovery": "FULL"}

print(linha["gb"])
linha["gb"] = 415.0                     # UPDATE de um campo
linha["dono"] = "financeiro"            # nova "coluna"
print(linha)
print(linha.get("backup", "nunca"))     # chave que não existe: valor padrão
print(list(linha.keys()))
~~~

> ‹linha["backup"]› com uma chave que não existe dá ‹KeyError›. Use ‹linha.get("backup")› quando a chave pode faltar: devolve ‹None› (ou o padrão que você passar), como um ISNULL.

## Lista de dicionários = o resultado de um SELECT

~~~py
resultado = [
    {"banco": "ERP_PROD", "gb": 412.7},
    {"banco": "DW",       "gb": 198.3},
    {"banco": "msdb",     "gb": 1.2},
]
for r in resultado:
    print(r["banco"], r["gb"])
~~~

## Compreensão de lista: um SELECT ... WHERE em uma linha

A leitura é a mesma do SQL: **o que** trazer, **de onde**, **com qual filtro**.

~~~py
resultado = [
    {"banco": "ERP_PROD", "gb": 412.7},
    {"banco": "DW",       "gb": 198.3},
    {"banco": "msdb",     "gb": 1.2},
]
grandes = [r["banco"] for r in resultado if r["gb"] > 100]
print(grandes)                              # SELECT banco ... WHERE gb > 100

print(sum(r["gb"] for r in resultado))       # SUM(gb)
print(max(r["gb"] for r in resultado))       # MAX(gb)
print(sorted(r["banco"] for r in resultado)) # ORDER BY banco
~~~

## Mais duas que aparecem sempre

- **tupla** ‹("SRVSQL01", 1433)›: uma lista que não muda. É o que os drivers de banco devolvem em cada linha.
- **set** ‹{"FULL", "SIMPLE"}›: sem repetição e sem ordem, como um DISTINCT. ‹set(lista)› tira as duplicatas.

~~~py
recovery = ["FULL", "SIMPLE", "FULL", "FULL", "SIMPLE"]
print(set(recovery))           # SELECT DISTINCT
servidor, porta = ("SRVSQL01", 1433)   # desempacotar a tupla
print(servidor, porta)
~~~
`,
ex:{mode:"py",
enun:R`
A lista ‹backups› tem um dicionário por banco. Crie:

- ‹atrasados›: lista com o **nome** dos bancos com mais de 24 horas sem backup, em ordem alfabética;
- ‹total_gb›: a soma do ‹gb› de todos os bancos.
`,
start:R`backups = [
    {"banco": "ERP_PROD", "gb": 412.7, "horas_sem_backup": 6},
    {"banco": "DW",       "gb": 198.3, "horas_sem_backup": 30},
    {"banco": "RH",       "gb": 45.0,  "horas_sem_backup": 52},
    {"banco": "msdb",     "gb": 1.2,   "horas_sem_backup": 2},
]

atrasados = []
total_gb = 0
`,
check:R`assert isinstance(atrasados, list), "atrasados deve ser uma lista."
assert sorted(atrasados) == ["DW", "RH"], f"atrasados deveria ter DW e RH, mas tem {atrasados}."
assert atrasados == ["DW", "RH"], "Os nomes estão certos, falta a ordem alfabética (sorted)."
assert abs(total_gb - 657.2) < 0.001, f"total_gb deveria ser 657.2, mas ficou {total_gb}."
`,
sol:R`backups = [
    {"banco": "ERP_PROD", "gb": 412.7, "horas_sem_backup": 6},
    {"banco": "DW",       "gb": 198.3, "horas_sem_backup": 30},
    {"banco": "RH",       "gb": 45.0,  "horas_sem_backup": 52},
    {"banco": "msdb",     "gb": 1.2,   "horas_sem_backup": 2},
]

atrasados = sorted(b["banco"] for b in backups if b["horas_sem_backup"] > 24)
total_gb = sum(b["gb"] for b in backups)
print(atrasados, total_gb)
`,
dica:R`Use uma compreensão com filtro: ‹[b["banco"] for b in backups if ...]› e envolva com ‹sorted(...)›. Para o total, ‹sum(b["gb"] for b in backups)›.`},
q:[
["‹bancos[-1]› devolve:",["o primeiro item","o último item","um erro","a lista invertida"],1,"Índices negativos contam do fim da lista."],
["Que estrutura parece uma linha com o nome das colunas?",["list","dict","tuple","set"],1,"O dicionário guarda pares chave e valor, como coluna e valor."],
["Como tirar duplicatas de uma lista, como um DISTINCT?",["‹list.unique()›","‹set(lista)›","‹lista.distinct()›","‹del lista›"],1,"O set não aceita repetidos. Se precisar de lista de novo, ‹sorted(set(lista))›."]
]},

{id:"py-3",t:"if e for: CASE WHEN e cursor",min:25,st:["python"],
body:R`
## if / elif / else

É o CASE WHEN do Python. Repare em duas coisas: os **dois-pontos** no fim da linha e a **indentação** (4 espaços) do bloco de dentro. Em Python a indentação não é estética: ela é o BEGIN ... END.

~~~py
uso = 88

if uso >= 90:
    nivel = "CRÍTICO"
elif uso >= 80:
    nivel = "ALERTA"
else:
    nivel = "OK"

print(nivel)
~~~

Comparações: ‹==› (igual, com dois sinais), ‹!=›, ‹>›, ‹>=›, ‹<›, ‹<=›. Para juntar condições: ‹and›, ‹or›, ‹not›. Para lista de valores: ‹in›, como no SQL.

~~~py
banco = "msdb"
if banco in ("master", "model", "msdb", "tempdb"):
    print(banco, "é banco de sistema")

uso, crescendo = 85, True
if uso > 80 and crescendo:
    print("abrir chamado")
~~~

Para um CASE WHEN simples, existe a forma de uma linha: ‹status = "ALERTA" if uso >= 80 else "ok"›.

## for: percorrer, como um cursor (só que sem dor)

~~~py
ts = {"SYSTEM": 71, "USERS": 43, "APP_DATA": 88, "UNDO": 95}

for nome, uso in ts.items():          # .items() dá chave e valor
    status = "ALERTA" if uso >= 80 else "ok"
    print(f"{nome:<10}{uso:>4}%  {status}")
~~~

## range, enumerate, break e continue

~~~py
for i in range(3):                    # 0, 1, 2
    print("tentativa", i + 1)

for n, banco in enumerate(["ERP", "DW", "RH"], start=1):
    if banco == "DW":
        continue                      # pula para o próximo
    print(n, banco)

for banco in ["ERP", "LIXO", "RH"]:
    if banco == "LIXO":
        print("achei, parando")
        break                         # sai do laço
~~~

## Acumular dentro do laço

O padrão mais comum: começar com um valor vazio e ir somando ou guardando.

~~~py
usos = [71, 43, 88, 95, 80]
total = 0
alertas = []
for u in usos:
    total += u                        # o mesmo que total = total + u
    if u >= 80:
        alertas.append(u)
print("média:", total / len(usos), "| alertas:", alertas)
~~~

> Existe também o ‹while condição:›, que repete enquanto a condição for verdadeira. Útil para tentativas de reconexão, mas cuidado: se a condição nunca ficar falsa, o laço não termina.
`,
ex:{mode:"py",
enun:R`
Classifique cada tablespace de ‹ts›. Crie:

- o dicionário ‹classif›, com o nome da tablespace como chave e o nível como valor: ‹"CRITICO"› se uso >= 90, ‹"ALERTA"› se uso >= 80, senão ‹"OK"›;
- ‹n_problemas›: quantas não estão ‹"OK"›.

Escreva os níveis sem acento, exatamente como acima.
`,
start:R`ts = {"SYSTEM": 71, "USERS": 43, "APP_DATA": 88, "UNDO": 95, "TEMP": 80}

classif = {}
n_problemas = 0

for nome, uso in ts.items():
    # complete aqui
    pass

print(classif, n_problemas)
`,
check:R`esp = {"SYSTEM": "OK", "USERS": "OK", "APP_DATA": "ALERTA", "UNDO": "CRITICO", "TEMP": "ALERTA"}
assert isinstance(classif, dict) and classif, "classif deve ser um dicionário preenchido."
for k, v in esp.items():
    assert k in classif, f"Faltou a tablespace {k} em classif."
    assert classif[k] == v, f"{k} (uso {ts[k]}%) deveria ser {v}, mas ficou {classif[k]!r}. Lembre: 80 já é ALERTA (>=)."
assert n_problemas == 3, f"n_problemas deveria ser 3, mas ficou {n_problemas}."
`,
sol:R`ts = {"SYSTEM": 71, "USERS": 43, "APP_DATA": 88, "UNDO": 95, "TEMP": 80}

classif = {}
n_problemas = 0

for nome, uso in ts.items():
    if uso >= 90:
        classif[nome] = "CRITICO"
    elif uso >= 80:
        classif[nome] = "ALERTA"
    else:
        classif[nome] = "OK"
    if classif[nome] != "OK":
        n_problemas += 1

print(classif, n_problemas)
`,
dica:R`Dentro do for: um ‹if / elif / else› gravando ‹classif[nome] = ...›. Depois, ‹if classif[nome] != "OK": n_problemas += 1›. Troque o ‹pass›.`},
q:[
["O que define o que está dentro de um ‹if› em Python?",["As chaves { }","A indentação","BEGIN e END","O ponto e vírgula"],1,"O bloco é tudo o que está indentado abaixo da linha com dois-pontos."],
["Qual operador testa igualdade?",["‹==›","‹is›","‹=›","‹===›"],0,"‹=› atribui valor; ‹==› compara. ‹is› testa se é o mesmo objeto (use só com None) e ‹===› não existe em Python."],
["‹for i in range(3)› passa por quais valores?",["1, 2, 3","0, 1, 2, 3","3","0, 1, 2"],3,"O range começa em 0 e para antes do número final."]
]},

{id:"py-4",t:"Funções: as suas procedures",min:25,st:["python"],tr:["c03"],
body:R`
Função é um pedaço de código com nome, que recebe parâmetros e devolve um resultado. Pense numa function do SQL Server: você escreve uma vez e chama em vários lugares.

~~~py
def status_backup(horas, limite=24):
    """Classifica o backup pelas horas desde o último."""
    if horas is None:
        return "SEM BACKUP"
    if horas > limite:
        return "ATRASADO"
    return "OK"

print(status_backup(6))
print(status_backup(30))
print(status_backup(30, limite=48))   # argumento nomeado
print(status_backup(None))
~~~

- ‹def nome(parâmetros):› cria a função; o corpo é o bloco indentado.
- ‹limite=24› é um **valor padrão**: se não passar, vale 24.
- ‹return› devolve o valor e **sai** da função na hora. Sem return, a função devolve ‹None›.
- O texto entre ‹"""› é a docstring, a documentação da função.

## Devolver mais de um valor

~~~py
def resumo(valores):
    return min(valores), max(valores), sum(valores) / len(valores)

menor, maior, media = resumo([3.10, 3.12, 3.13, 3.14])
print(menor, maior, round(media, 3))
~~~

## Escopo: o que nasce na função fica na função

Variável criada dentro da função é local, como uma variável declarada dentro de uma procedure. Para usar o resultado fora, devolva com ‹return›.

~~~py
def dobro(x):
    resultado = x * 2
    return resultado

print(dobro(21))
print(resultado)   # NameError: resultado só existia dentro da função
~~~

## lambda: função de uma linha

Muito usada como critério de ordenação, o ORDER BY do Python:

~~~py
bancos = [("ERP", 412.7), ("RH", 45.0), ("DW", 198.3)]
print(sorted(bancos, key=lambda b: b[1], reverse=True))   # ORDER BY gb DESC
~~~

## Comparar um item com o anterior

Muito comum em monitoramento: diferença entre medições seguidas.

~~~py
tamanhos = [100, 104, 109, 115]
for i in range(1, len(tamanhos)):
    print(f"dia {i}: cresceu {tamanhos[i] - tamanhos[i - 1]} GB")
~~~

> Uma função boa faz uma coisa só e tem um nome que diz o quê. Se você está copiando e colando um trecho pela terceira vez, ele virou função.
`,
ex:{mode:"py",
enun:R`
Escreva duas funções para prever quando um disco enche:

- ‹crescimento(tamanhos)›: recebe uma lista de tamanhos diários e devolve o **crescimento médio por dia**, arredondado a 2 casas. Com menos de 2 valores, devolve ‹0.0›.
- ‹dias_ate_encher(atual, limite, cresc_dia)›: quantos dias faltam para ‹atual› chegar ao ‹limite›, **arredondando para cima** (use ‹math.ceil›). Se ‹cresc_dia› for zero ou negativo, devolva ‹None›.

Exemplo: ‹crescimento([10, 12, 15])› dá ‹2.5› e ‹dias_ate_encher(80, 100, 3)› dá ‹7›.
`,
start:R`import math

def crescimento(tamanhos):
    pass

def dias_ate_encher(atual, limite, cresc_dia):
    pass

print(crescimento([10, 12, 15]))
print(dias_ate_encher(80, 100, 3))
`,
check:R`assert callable(crescimento), "Defina a função crescimento."
assert crescimento([10, 12, 15]) == 2.5, f"crescimento([10, 12, 15]) deveria dar 2.5, deu {crescimento([10, 12, 15])}."
assert crescimento([5]) == 0.0, f"Com um valor só, crescimento deve devolver 0.0 (deu {crescimento([5])})."
assert crescimento([]) == 0.0, "Com a lista vazia, crescimento deve devolver 0.0."
assert crescimento([3.10, 3.12, 3.13, 3.14]) == 0.01, "Arredonde o resultado com round(..., 2)."
assert dias_ate_encher(80, 100, 3) == 7, f"dias_ate_encher(80, 100, 3) deveria dar 7 (6,67 arredondado para cima), deu {dias_ate_encher(80, 100, 3)}."
assert dias_ate_encher(90, 100, 5) == 2, "dias_ate_encher(90, 100, 5) deveria dar 2."
assert dias_ate_encher(80, 100, 0) is None, "Com crescimento 0, devolva None."
assert dias_ate_encher(80, 100, -1) is None, "Com crescimento negativo, devolva None."
`,
sol:R`import math

def crescimento(tamanhos):
    if len(tamanhos) < 2:
        return 0.0
    difs = [tamanhos[i] - tamanhos[i - 1] for i in range(1, len(tamanhos))]
    return round(sum(difs) / len(difs), 2)

def dias_ate_encher(atual, limite, cresc_dia):
    if cresc_dia <= 0:
        return None
    return math.ceil((limite - atual) / cresc_dia)

print(crescimento([10, 12, 15]))
print(dias_ate_encher(80, 100, 3))
`,
dica:R`Para as diferenças, percorra ‹range(1, len(tamanhos))› fazendo ‹tamanhos[i] - tamanhos[i - 1]›. Teste ‹len(tamanhos) < 2› antes. Em ‹dias_ate_encher›, ‹math.ceil((limite - atual) / cresc_dia)›.`},
q:[
["Uma função sem ‹return› devolve:",["0","Um erro","O último valor calculado","‹None›"],3,"Sem return, o resultado é None."],
["Em ‹def f(x, limite=24)›, o que é ‹limite=24›?",["Uma variável global","Um erro de sintaxe","Uma constante","Um valor padrão do parâmetro"],3,"Se quem chama não passar limite, ele vale 24."],
["Como ordenar uma lista de tuplas pelo segundo item, do maior para o menor?",["‹sorted(l, reverse=True)›","‹l.order(2)›","‹sorted(l, key=lambda t: t[1], reverse=True)›","‹sorted(l[1])›"],2,"O ‹key› diz por qual valor ordenar."]
]},

{id:"py-5",t:"Erros: ler o traceback e tratar com try",min:20,st:["python"],tr:["c03"],
body:R`
Erro em Python vem com um **traceback**: o caminho que o código fez até quebrar. A regra de ouro: **leia de baixo para cima**. A última linha diz o tipo e o motivo; as de cima dizem a linha onde aconteceu.

~~~py
def pct(usado, total):
    return usado / total * 100

print(pct(50, 200))
print(pct(50, 0))
~~~

## Os erros que você mais vai ver

| Erro | Quer dizer | Exemplo |
| ‹NameError› | nome não existe (erro de digitação?) | ‹pirnt(x)› |
| ‹TypeError› | tipo errado para a operação | ‹"a" + 1› |
| ‹KeyError› | chave não existe no dicionário | ‹linha["dono"]› |
| ‹IndexError› | posição não existe na lista | ‹[1, 2][5]› |
| ‹ValueError› | valor com o tipo certo mas inválido | ‹float("n/d")› |
| ‹ZeroDivisionError› | divisão por zero | ‹1 / 0› |
| ‹FileNotFoundError› | arquivo não existe | ‹open("x.csv")› |
| ‹IndentationError› | espaços do começo da linha errados | bloco desalinhado |

## try / except: tratar o erro esperado

Como o BEGIN TRY ... BEGIN CATCH. Coloque no ‹try› o que pode falhar e no ‹except› o que fazer nesse caso.

~~~py
valores = ["412.7", "198,3", "n/d", "45"]
total = 0
for v in valores:
    try:
        total += float(v)
    except ValueError:
        print(f"ignorado: {v!r}")
print("total:", total)
~~~

Repare que ‹"198,3"› também foi ignorado: vírgula não é separador decimal para o Python. Corrigir isso é o exercício.

## finally, else e raise

- ‹finally:› roda sempre, com ou sem erro: é onde se fecha a conexão.
- ‹else:› roda só se não houve erro.
- ‹raise› lança um erro (ou relança o que você pegou), como o THROW.

~~~pyx
cn = conectar()
try:
    cn.execute("UPDATE ...")
    cn.commit()
except Exception:
    cn.rollback()
    raise             # devolve o erro para cima depois de desfazer
finally:
    cn.close()
~~~

~~~py
def validar_porta(p):
    if not 1 <= p <= 65535:
        raise ValueError(f"porta inválida: {p}")
    return p

try:
    validar_porta(99999)
except ValueError as e:
    print("Erro tratado:", e)
~~~

> Nunca escreva ‹except:› vazio ou ‹except Exception: pass›. O erro some em silêncio e você só descobre semanas depois, com dado errado. Pegue só o erro que você sabe tratar.
`,
ex:{mode:"py",
enun:R`
Os tamanhos chegaram de uma planilha bagunçada. Escreva ‹ler_gb(texto)› que:

- converte para float textos como ‹"412.7"›, ‹"198,3"› (vírgula decimal) e ‹" 45 "› (com espaços);
- devolve ‹None› para valores inválidos como ‹"n/d"›, ‹""› e ‹None›, usando try/except.

Depois calcule ‹total› somando só os valores válidos da lista ‹brutos›.
`,
start:R`brutos = ["412.7", "198,3", "n/d", " 45 ", None, ""]

def ler_gb(texto):
    pass

total = 0
print(total)
`,
check:R`assert ler_gb("412.7") == 412.7, "ler_gb('412.7') deveria dar 412.7."
assert ler_gb("198,3") == 198.3, "ler_gb('198,3') deveria dar 198.3: troque a vírgula por ponto (.replace)."
assert ler_gb(" 45 ") == 45.0, "ler_gb(' 45 ') deveria dar 45.0: tire os espaços com .strip()."
assert ler_gb("n/d") is None, "ler_gb('n/d') deveria devolver None."
assert ler_gb("") is None, "ler_gb('') deveria devolver None."
assert ler_gb(None) is None, "ler_gb(None) deveria devolver None (None.strip() dá AttributeError: pegue esse erro também)."
assert abs(total - 656.0) < 0.001, f"total deveria ser 656.0, mas ficou {total}."
`,
sol:R`brutos = ["412.7", "198,3", "n/d", " 45 ", None, ""]

def ler_gb(texto):
    try:
        return float(texto.strip().replace(",", "."))
    except (ValueError, AttributeError):
        return None

valores = [ler_gb(b) for b in brutos]
total = sum(v for v in valores if v is not None)
print(valores, total)
`,
dica:R`‹texto.strip().replace(",", ".")› limpa o texto; ‹float(...)› converte. Pegue dois erros de uma vez: ‹except (ValueError, AttributeError):›. O ‹AttributeError› acontece com ‹None.strip()›.`,
porque:R`Pegar só ValueError e AttributeError é intencional: qualquer outro erro inesperado continua aparecendo, em vez de sumir em silêncio.`},
q:[
["Num traceback, onde está o motivo do erro?",["Na primeira linha, onde tudo começou","Na linha do seu arquivo mais acima","Na linha marcada com ^","Na última linha"],3,"A última linha traz o tipo e a mensagem. As de cima mostram o caminho até o erro, e o ^ só aponta o trecho."],
["Para que serve o ‹finally›?",["Roda só se deu erro","Roda sempre","Roda só se não deu erro","Encerra o programa"],1,"É o lugar de fechar conexão e arquivo, com ou sem erro."],
["Por que evitar ‹except Exception: pass›?",["O ‹pass› relança o erro no fim do bloco","Só captura erros de sintaxe","Deixa o programa bem mais lento","Esconde qualquer erro em silêncio"],3,"O ‹pass› não faz nada: o erro some e o problema aparece muito depois, longe da causa. Erro de sintaxe nem chega a rodar."]
]},

{id:"py-6",t:"Arquivos e módulos: pathlib, CSV e JSON",min:25,st:["pathlib"],tr:["c03"],
prep:R`from pathlib import Path
Path("backup").mkdir(exist_ok=True)
for d, kb in [("2026-11-30", 66), ("2026-12-01", 67), ("2026-12-02", 0)]:
    Path(f"backup/exp_full_orcl_{d}.log").write_text("x" * kb * 1024)
Path("backup/leia-me.txt").write_text("pasta de dumps")
Path("bancos.csv").write_text("""banco,servidor,gb
ERP_PROD,SRVSQL01,412.7
DW,SRVSQL02,198.3
RH,SRVSQL01,45.0
FIN,SRVORA01,91.5
msdb,SRVSQL01,1.2
""", encoding="utf-8")
`,
body:R`
## import: trazer código de outro lugar

Biblioteca é código pronto que você importa. As da instalação padrão (‹pathlib›, ‹csv›, ‹json›, ‹logging›, ‹datetime›) não precisam de pip.

~~~pyx
import json                     # o módulo inteiro: json.loads(...)
from pathlib import Path        # só um nome: Path(...)
import pandas as pd             # com apelido: pd.read_csv(...)
from coleta import status       # do seu arquivo coleta.py, na mesma pasta
~~~

Separe o código em arquivos (‹conexoes.py›, ‹alertas.py›) e importe: é o mesmo princípio de quebrar uma procedure gigante em várias menores.

## pathlib: pastas e arquivos sem sofrimento

Nos exemplos, os arquivos ficam num disco virtual dentro do navegador. Na sua máquina, é só usar o caminho real, como ‹Path(r"E:\oracle\backup")› (o ‹r› antes das aspas evita problema com as barras invertidas).

~~~py
from pathlib import Path

pasta = Path("backup")
for arq in sorted(pasta.glob("*.log")):
    kb = arq.stat().st_size // 1024
    aviso = "  <- VAZIO" if kb == 0 else ""
    print(f"{arq.name:<32}{kb:>4} KB{aviso}")

print(pasta / "novo.log")      # a barra junta caminhos
print(Path("bancos.csv").exists(), Path("bancos.csv").suffix)
~~~

‹glob("*.log")› procura na pasta; ‹rglob› procura também nas subpastas. ‹.name›, ‹.stem›, ‹.suffix› e ‹.parent› pegam pedaços do caminho.

## Ler e escrever texto: sempre com with

O ‹with› abre o arquivo e garante que ele será fechado, mesmo se der erro no meio.

~~~py
import csv

with open("bancos.csv", encoding="utf-8") as f:
    for linha in csv.DictReader(f):      # cada linha vira um dicionário
        print(linha["banco"], linha["gb"], type(linha["gb"]))
~~~

Repare: o CSV entrega tudo como texto. Para somar, converta com ‹float(linha["gb"])›.

## JSON: dicionários em arquivo

JSON é o formato das APIs e dos arquivos de configuração. ‹json.dumps› transforma dicionário em texto; ‹json.loads› faz o caminho de volta.

~~~py
import json
from pathlib import Path

config = {"servidores": ["SRVSQL01", "SRVORA01"], "limite_gb": 500}
Path("config.json").write_text(json.dumps(config, indent=2), encoding="utf-8")

lido = json.loads(Path("config.json").read_text(encoding="utf-8"))
print(lido["servidores"], lido["limite_gb"])
print(Path("config.json").read_text())
~~~

> Sempre passe ‹encoding="utf-8"› ao ler e gravar texto. No Windows o padrão é outro, e os acentos viram lixo.
`,
ex:{mode:"py",
enun:R`
O arquivo ‹bancos.csv› tem as colunas ‹banco›, ‹servidor› e ‹gb›. Leia o arquivo e:

- monte o dicionário ‹por_servidor›, com o servidor como chave e a **soma** de gb (float) como valor;
- grave esse dicionário no arquivo ‹resumo.json›.
`,
start:R`import csv
import json
from pathlib import Path

por_servidor = {}

# 1) leia bancos.csv e some o gb por servidor

# 2) grave por_servidor em resumo.json

print(por_servidor)
`,
check:R`import json
from pathlib import Path
esp = {"SRVSQL01": 458.9, "SRVSQL02": 198.3, "SRVORA01": 91.5}
assert isinstance(por_servidor, dict) and por_servidor, "por_servidor deve ser um dicionário preenchido."
assert set(por_servidor) == set(esp), f"As chaves deveriam ser {sorted(esp)}, mas são {sorted(por_servidor)}."
for k, v in esp.items():
    assert isinstance(por_servidor[k], float), f"O valor de {k} deve ser float: converta com float(linha['gb'])."
    assert abs(por_servidor[k] - v) < 0.001, f"{k} deveria somar {v}, mas ficou {por_servidor[k]}."
assert Path("resumo.json").exists(), "Falta gravar o arquivo resumo.json."
lido = json.loads(Path("resumo.json").read_text(encoding="utf-8"))
assert set(lido) == set(esp) and all(abs(lido[k] - esp[k]) < 0.001 for k in esp), "O resumo.json não tem os mesmos valores de por_servidor."
`,
sol:R`import csv
import json
from pathlib import Path

por_servidor = {}

with open("bancos.csv", encoding="utf-8") as f:
    for linha in csv.DictReader(f):
        s = linha["servidor"]
        por_servidor[s] = por_servidor.get(s, 0.0) + float(linha["gb"])

Path("resumo.json").write_text(json.dumps(por_servidor, indent=2), encoding="utf-8")
print(por_servidor)
`,
dica:R`Dentro do laço do ‹csv.DictReader›: ‹por_servidor[s] = por_servidor.get(s, 0.0) + float(linha["gb"])›. O ‹.get(s, 0.0)› começa do zero quando o servidor ainda não está no dicionário.`},
q:[
["Por que abrir arquivos com ‹with open(...) as f:›?",["Sem ele o arquivo não abre para escrita","Fecha o arquivo sozinho, mesmo com erro","Lê o arquivo todo para a memória de uma vez","Trava o arquivo para outros programas"],1,"O with garante o fechamento, como um finally automático. Ele não muda o modo de abertura, não lê tudo de uma vez nem trava o arquivo."],
["O ‹csv.DictReader› devolve os números como:",["int","texto (str)","float","Decimal"],1,"CSV é texto. Converta com int() ou float() antes de fazer conta."],
["Como achar todos os .log, incluindo subpastas?",["‹Path(p).glob(\"*.log\")›","‹os.find(\"*.log\")›","‹open(\"*.log\")›","‹Path(p).rglob(\"*.log\")›"],3,"‹rglob› é o glob recursivo."]
]},

{id:"py-7",t:"Classes e dataclasses: organizar o código",min:25,st:["python"],tr:["c03"],
body:R`
Dicionário resolve muito, mas tem um problema: nada impede ‹{"bnaco": "ERP"}› (nome errado) ou um campo faltando. Quando o mesmo "tipo de registro" aparece no código inteiro, vale criar uma **classe**: um molde que diz quais campos existem e o que dá para fazer com eles. Pense numa tabela com as suas colunas **e** as suas regras.

## dataclass: a classe sem burocracia

O decorador ‹@dataclass› gera sozinho o construtor, a comparação e um print legível. Você só declara os campos, com tipo e valor padrão:

~~~py
from dataclasses import dataclass

@dataclass
class Banco:
    nome: str
    servidor: str
    gb: float
    limite_gb: float = 500.0          # valor padrão: como DEFAULT na coluna

erp = Banco("ERP_PROD", "SRVSQL01", 412.7)
print(erp)
print(erp.nome, erp.gb)               # acesso por atributo, com ponto
erp.gb = 420.0
print(erp == Banco("ERP_PROD", "SRVSQL01", 420.0))
~~~

Os tipos (‹: str›, ‹: float›) não são verificados na execução: servem para o editor avisar e completar. Mas o nome dos campos é: ‹Banco("x", "y")› sem o ‹gb› dá erro na hora, e ‹erp.bnaco› também.

## Métodos: o comportamento junto dos dados

Uma função dentro da classe é um **método**. O primeiro parâmetro, ‹self›, é o próprio objeto:

~~~py
from dataclasses import dataclass

@dataclass
class Banco:
    nome: str
    gb: float
    limite_gb: float = 500.0

    def pct_uso(self):
        return round(self.gb / self.limite_gb * 100, 1)

    def em_alerta(self, corte=80):
        return self.pct_uso() >= corte

bancos = [Banco("ERP_PROD", 412.7), Banco("DW", 198.3, limite_gb=250), Banco("RH", 45.0)]
for b in bancos:
    print(f"{b.nome:<10}{b.pct_uso():>6}%  alerta={b.em_alerta()}")
~~~

## Quando usar o quê

| Estrutura | Use quando |
| dicionário | dados soltos, vindos de JSON, de vida curta |
| dataclass | o mesmo tipo de registro circula pelo código, com regras |
| DataFrame | muitas linhas e contas em coluna inteira |
| classe "de verdade" | algo com estado e várias operações: uma conexão, um cliente de API |

> Você não precisa escrever classes para ser engenheiro de dados, mas vai **ler** muitas: o ‹engine› do SQLAlchemy, o ‹DataFrame›, os operadores do Airflow são classes. Entender ‹objeto.atributo› e ‹objeto.metodo()› é o que importa.
`,
ex:{mode:"py",
enun:R`
Crie a dataclass ‹Tablespace› com os campos ‹nome› (str), ‹usado_mb› (float) e ‹total_mb› (float), e os métodos:

- ‹pct()›: percentual usado, arredondado a 1 casa;
- ‹livre_mb()›: quanto falta, em MB;
- ‹critica(corte=90)›: ‹True› se ‹pct()› for maior ou igual ao corte.

Depois, a partir da lista ‹dados›, monte ‹tss› (lista de objetos ‹Tablespace›) e ‹criticas› (lista com o **nome** das tablespaces críticas, na ordem original).
`,
start:R`from dataclasses import dataclass

dados = [("SYSTEM", 710, 1000), ("UNDO", 1940, 2000), ("USERS", 430, 1000), ("APP_DATA", 9100, 10000)]

# crie a dataclass Tablespace aqui


tss = []
criticas = []
print(criticas)
`,
check:R`assert "Tablespace" in globals(), "Crie a classe Tablespace."
t = Tablespace("X", 450, 600)
assert t.nome == "X" and t.usado_mb == 450 and t.total_mb == 600, "Os campos devem ser nome, usado_mb e total_mb, nessa ordem."
assert t.pct() == 75.0, f"Tablespace('X', 450, 600).pct() deveria dar 75.0, deu {t.pct()}."
assert t.livre_mb() == 150, f"livre_mb() deveria dar 150, deu {t.livre_mb()}."
assert t.critica() is False and t.critica(corte=70) is True, "critica() usa corte 90 por padrão e aceita outro corte."
assert Tablespace("Y", 1, 3).pct() == 33.3, "Arredonde pct() com round(..., 1)."
assert len(tss) == 4 and all(isinstance(x, Tablespace) for x in tss), "tss deve ter 4 objetos Tablespace."
assert criticas == ["UNDO", "APP_DATA"], f"criticas deveria ser ['UNDO', 'APP_DATA'], veio {criticas}."
`,
sol:R`from dataclasses import dataclass

dados = [("SYSTEM", 710, 1000), ("UNDO", 1940, 2000), ("USERS", 430, 1000), ("APP_DATA", 9100, 10000)]

@dataclass
class Tablespace:
    nome: str
    usado_mb: float
    total_mb: float

    def pct(self):
        return round(self.usado_mb / self.total_mb * 100, 1)

    def livre_mb(self):
        return self.total_mb - self.usado_mb

    def critica(self, corte=90):
        return self.pct() >= corte


tss = [Tablespace(n, u, t) for n, u, t in dados]
criticas = [t.nome for t in tss if t.critica()]
print(criticas)
`,
dica:R`Declare os três campos com tipo dentro de ‹@dataclass class Tablespace:›. Os métodos recebem ‹self› e usam ‹self.usado_mb›. Para montar a lista: ‹[Tablespace(n, u, t) for n, u, t in dados]›.`},
q:[
["O que o ‹@dataclass› gera sozinho?",["A validação dos tipos ao criar o objeto","O construtor, a comparação e o print legível","Uma tabela no banco com os mesmos campos","Getters e setters para cada campo"],1,"Você só declara os campos. Tipo errado passa sem erro (validar é papel do pydantic), e em Python o campo é acessado direto, sem getter."],
["Dentro de um método, o que é ‹self›?",["A classe","O módulo","Um parâmetro opcional","O próprio objeto"],3,"É por ele que o método enxerga os campos: ‹self.gb›."],
["Os tipos declarados (‹gb: float›) são verificados ao rodar?",["Sim: passar texto em ‹gb› dá TypeError","Sim, e o valor é convertido para float","Não; servem para o editor e para ferramentas","Só em dataclass"],2,"São anotações. O FastAPI e o pydantic usam para validar, mas o Python puro não."]
]},

{id:"py-8",t:"venv, pip e requirements: o ambiente do projeto",min:15,st:["python"],
body:R`
Cada projeto precisa das **suas** bibliotecas, nas **suas** versões. Se tudo for instalado no mesmo Python, um dia o projeto A atualiza o pandas e quebra o projeto B. O **ambiente virtual** (venv) é uma pasta com um Python só daquele projeto.

## O ritual de todo projeto novo

~~~sh
cd C:\projetos\coleta
python -m venv .venv                 # cria o ambiente (uma vez)
.venv\Scripts\activate               # ativa (no Linux: source .venv/bin/activate)
python -m pip install pandas sqlalchemy oracledb
python -m pip freeze > requirements.txt
~~~

Com o ambiente ativo, o terminal mostra ‹(.venv)› no começo da linha, e ‹python› e ‹pip› passam a ser os da pasta do projeto.

## requirements.txt: a receita do ambiente

~~~txt
pandas==3.0.0
SQLAlchemy==2.0.36
oracledb==3.0.0
~~~

Em outra máquina (ou no servidor, ou no Docker), o ambiente é recriado igualzinho com ‹python -m pip install -r requirements.txt›. A pasta ‹.venv› **não** vai para o Git (está no ‹.gitignore›); o ‹requirements.txt› vai.

## Por que ‹python -m pip› e não só ‹pip›?

Garante que o pip usado é o do Python que você está chamando. Com vários Pythons instalados, o ‹pip› solto pode instalar no lugar errado, e aí vem o famoso "instalei e continua dando ModuleNotFoundError".

## Na rede da empresa

Atrás de proxy, o pip pode falhar com timeout ou erro de certificado. As saídas, na ordem: configurar o proxy (‹python -m pip config set global.proxy http://usuario@proxy:porta›), apontar o certificado da empresa (‹global.cert›) ou pedir à TI um espelho interno do PyPI. Evite ‹--trusted-host› como solução permanente.

## No VS Code

Abra a pasta do projeto, ‹Ctrl+Shift+P› → "Python: Select Interpreter" → escolha o ‹.venv›. O terminal integrado já abre com ele ativo, e o editor passa a reconhecer as bibliotecas.

> Alternativas modernas: **uv** (muito mais rápido que o pip, faz venv e instalação num comando só: ‹uv venv› e ‹uv pip install›) e **Poetry**. Os conceitos são os mesmos.
`,
ex:{mode:"py",
enun:R`
O colega diz que "no PC dele funciona". Você compara o ‹requirements.txt› do projeto com o que está instalado no seu venv (a saída do ‹pip freeze›). Escreva:

1. ‹ler_requirements(texto)›: devolve um dicionário ‹{pacote: versão}›. Ignore linhas vazias e comentários (o que vem depois de ‹#›). O nome do pacote vai em **minúsculas**. Linha com ‹==› tem versão; linha sem versão (só o nome) fica com ‹None›.
2. ‹problemas(requisitos, instalados)›: recebe dois dicionários como esse e devolve a lista, **em ordem alfabética**, de textos assim: ‹"falta: oracledb"› (não instalado) ou ‹"versão: pandas 2.2.3 (pede 3.0.0)"› (instalado em outra versão). Pacote sem versão no requirements só precisa estar instalado.
`,
start:R`REQ = """
# o que o projeto precisa
pandas==3.0.0
SQLAlchemy==2.0.36
oracledb==3.0.0   # driver do Oracle
python-dotenv
"""

FREEZE = """
numpy==2.4.1
pandas==2.2.3
sqlalchemy==2.0.36
python-dotenv==1.0.1
"""

def ler_requirements(texto):
    pacotes = {}
    # TODO
    return pacotes

def problemas(requisitos, instalados):
    lista = []
    # TODO
    return lista

print(ler_requirements(REQ))
print(problemas(ler_requirements(REQ), ler_requirements(FREEZE)))
`,
check:R`r = ler_requirements(REQ)
assert r == {"pandas": "3.0.0", "sqlalchemy": "2.0.36", "oracledb": "3.0.0", "python-dotenv": None}, f"ler_requirements(REQ) deveria dar pandas, sqlalchemy (minúsculo), oracledb e python-dotenv (None); veio {r}."
assert ler_requirements("\n# só comentário\n\n") == {}, "Texto só com comentários e linhas vazias dá {}."
p = problemas(r, ler_requirements(FREEZE))
assert p == ["falta: oracledb", "versão: pandas 2.2.3 (pede 3.0.0)"], f"Deveria ser ['falta: oracledb', 'versão: pandas 2.2.3 (pede 3.0.0)'], em ordem alfabética do pacote; veio {p}."
assert problemas({"requests": None}, {}) == ["falta: requests"], "Sem versão no requirements, o pacote só precisa estar instalado."
assert problemas({"requests": None}, {"requests": "2.32.3"}) == [], "requests instalado e sem versão pedida: nenhum problema."
`,
sol:R`REQ = """
# o que o projeto precisa
pandas==3.0.0
SQLAlchemy==2.0.36
oracledb==3.0.0   # driver do Oracle
python-dotenv
"""

FREEZE = """
numpy==2.4.1
pandas==2.2.3
sqlalchemy==2.0.36
python-dotenv==1.0.1
"""

def ler_requirements(texto):
    pacotes = {}
    for linha in texto.splitlines():
        linha = linha.split("#")[0].strip()
        if not linha:
            continue
        if "==" in linha:
            nome, versao = linha.split("==")
            pacotes[nome.strip().lower()] = versao.strip()
        else:
            pacotes[linha.lower()] = None
    return pacotes

def problemas(requisitos, instalados):
    lista = []
    for nome in sorted(requisitos):
        pede = requisitos[nome]
        if nome not in instalados:
            lista.append(f"falta: {nome}")
        elif pede is not None and instalados[nome] != pede:
            lista.append(f"versão: {nome} {instalados[nome]} (pede {pede})")
    return lista

print(ler_requirements(REQ))
print(problemas(ler_requirements(REQ), ler_requirements(FREEZE)))
`,
dica:R`Para cada linha: ‹linha.split("#")[0].strip()› tira o comentário e os espaços; se sobrar vazio, ‹continue›. Com ‹==›, ‹nome, versao = linha.split("==")›. Em ‹problemas›, percorra ‹sorted(requisitos)›: ‹nome not in instalados› é falta; versão diferente (quando há versão pedida) é problema de versão.`},
faca:[
"Criar uma pasta de projeto, um venv e ativar (ver o ‹(.venv)› no terminal)",
"Instalar pandas com ‹python -m pip install pandas› e gerar o ‹requirements.txt›",
"Apagar a pasta ‹.venv›, recriar e reinstalar tudo com ‹-r requirements.txt›",
"Selecionar o interpretador do venv no VS Code e rodar um script pelo botão ▶"
],
q:[
["Para que serve o venv?",["Instalar o Python na máquina","Guardar o código-fonte do projeto","Isolar as bibliotecas e versões de cada projeto","Atualizar as bibliotecas sozinho"],2,"Cada projeto com o seu ambiente: um não quebra o outro. O venv usa um Python já instalado e não guarda o seu código."],
["O que vai para o Git?",["A pasta .venv, para ninguém reinstalar","Os dois, para garantir as versões","Nenhum: cada um instala o que precisar","Só o requirements.txt"],3,"O ambiente é recriado a partir da receita. A .venv é pesada, depende do sistema e quebra em outra máquina."],
["Por que preferir ‹python -m pip›?",["Instala para todos os usuários da máquina","Baixa sempre a versão mais nova","Dispensa o uso do venv","Garante que instala no Python que você está usando"],3,"Evita instalar num Python e rodar em outro. Com o venv ativo, ‹python› é o do venv."]
]}
]});
}
