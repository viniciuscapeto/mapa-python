{
const R=String.raw;
(window.AULAS=window.AULAS||[]).push({
id:"lg",t:"Lógica de programação do zero",c:"#f4a261",fase:"Antes de tudo · se nunca programou",
aulas:[

{id:"lg-1",t:"O que é um programa",min:15,st:["python"],tr:["c08"],
body:R`
Se você nunca programou, comece por aqui. Este módulo não supõe nada: nem SQL, nem matemática além das quatro operações. Vá devagar e rode todos os exemplos.

## Um programa é uma receita

Um **programa** é uma lista de instruções escritas numa linguagem que o computador entende. Aqui a linguagem é o **Python**. O computador segue as instruções **uma de cada vez, de cima para baixo**, exatamente como estão escritas. Ele não adivinha o que você quis dizer.

A instrução mais simples é o ‹print›: ela mostra alguma coisa na tela. Aperte **▶ Rodar**:

~~~py
print("Primeira linha")
print("Segunda linha")
print("Terceira linha")
~~~

Troque mentalmente a ordem das linhas: a saída também mudaria. **A ordem importa.**

## Texto e conta

O que está entre aspas é **texto**: o Python mostra do jeito que está. Sem aspas, ele **calcula**:

~~~py
print("2 + 3")
print(2 + 3)
print("O resultado é", 2 + 3)
~~~

Repare na última linha: dá para mostrar várias coisas num ‹print›, separadas por vírgula. Ele coloca um espaço entre elas.

## Comentários

Tudo que vem depois de ‹#› numa linha é **comentário**: o Python ignora. Serve para você (e quem ler depois) entender o código.

~~~py
# isto é um comentário e não faz nada
print("isto roda")   # o comentário pode ficar no fim da linha
~~~

## Quando dá erro

Se uma linha tem um problema, o Python **para nela** e mostra uma mensagem de erro. As linhas de baixo não rodam. Rode e veja (o erro aqui é de propósito):

~~~py
print("esta linha roda")
prin("esta tem um erro de digitação")
print("esta nunca chega a rodar")
~~~

A última linha da mensagem diz o problema: ‹NameError: name 'prin' is not defined› quer dizer "não conheço nada chamado prin". Errar faz parte: o importante é **ler a mensagem**. Você vai ficar bom nisso ao longo do módulo.

> Erro de digitação em nome (como ‹prin›) só aparece quando o Python chega naquela linha. Já um erro de **sintaxe**, como esquecer de fechar as aspas, impede o programa inteiro de começar: o Python lê tudo antes e recusa.
`,
ex:{mode:"py",
enun:R`
Escreva um programa que mostre estas três linhas, **nesta ordem**:

~~~txt
Bom dia!
Hoje eu escrevi meu primeiro programa.
2 + 2 = 4
~~~

Dica extra: a terceira linha pode ser feita com ‹print("2 + 2 =", 2 + 2)›, deixando o Python fazer a conta.
`,
start:R`print("...")
`,
check:R`linhas = [l.strip() for l in _saida.splitlines() if l.strip()]
esperado = ["Bom dia!", "Hoje eu escrevi meu primeiro programa.", "2 + 2 = 4"]
assert len(linhas) == 3, f"O programa deveria mostrar 3 linhas, mas mostrou {len(linhas)}. Use um print para cada linha."
for i, (veio, quero) in enumerate(zip(linhas, esperado), 1):
    assert veio == quero, f"A linha {i} saiu «{veio}», mas deveria ser «{quero}». Confira letras, pontuação e espaços."
`,
sol:R`print("Bom dia!")
print("Hoje eu escrevi meu primeiro programa.")
print("2 + 2 =", 2 + 2)
`,
dica:R`Use três ‹print›, um embaixo do outro. Texto vai entre aspas: ‹print("Bom dia!")›.`},
q:[
["Em que ordem o Python executa as linhas de um arquivo?",["Primeiro as linhas com ‹print›, depois as outras","Todas ao mesmo tempo","Da mais curta para a mais longa","De cima para baixo, uma de cada vez"],3,"Uma por vez, de cima para baixo. Por isso a ordem das linhas muda o resultado."],
["O que mostra ‹print(\"3 + 4\")›?",["7","3 + 4","Um erro, porque não dá para somar texto","\"7\""],1,"Entre aspas é texto: o Python mostra como está. Sem aspas, ‹print(3 + 4)› mostraria 7."],
["Um programa de 5 linhas tem ‹prin› (erro de digitação) na linha 2. O que acontece?",["A linha 1 roda e o programa para na linha 2 com um erro","O Python pula a linha 2 e roda o resto","O Python corrige para ‹print› sozinho","Nada roda, nem a linha 1"],0,"Erro de nome aparece quando o Python chega na linha. Já um erro de sintaxe (aspas sem fechar) impede tudo de rodar."]
],
faca:["(Opcional, para quem quer já ter o Python no PC) Instalar o Python em python.org, marcando “Add python.exe to PATH”","Abrir o IDLE (vem com o Python), criar um arquivo novo (File › New File), colar a solução do exercício, salvar como ‹primeiro.py› e rodar com F5"]},

{id:"lg-2",t:"Variáveis e tipos",min:20,st:["python"],tr:["c08"],
body:R`
## Variável: um nome para um valor

Uma **variável** é um nome que guarda um valor, como uma etiqueta colada numa caixa. Você cria com ‹=›:

~~~py
nome = "Ana"
idade = 30
print(nome)
print(idade)
~~~

Leia ‹idade = 30› como "**idade recebe 30**", e não "idade é igual a 30". O ‹=› guarda o valor da direita no nome da esquerda.

## A variável pode mudar

~~~py
pontos = 10
print(pontos)
pontos = pontos + 5
print(pontos)
pontos = pontos * 2
print(pontos)
~~~

Acompanhe linha a linha, como o computador faz:

| Linha | O que acontece | ‹pontos› vale |
| ‹pontos = 10› | guarda 10 | 10 |
| ‹pontos = pontos + 5› | calcula a direita (10 + 5) e guarda o resultado | 15 |
| ‹pontos = pontos * 2› | calcula 15 × 2 e guarda | 30 |

O lado direito é calculado **primeiro**, com o valor antigo; depois o resultado substitui o que estava guardado.

## Tipos: que espécie de valor é

| Tipo | Nome no Python | Exemplos |
| número inteiro | ‹int› | ‹10›, ‹-3›, ‹2026› |
| número com casas decimais | ‹float› | ‹3.5›, ‹0.1› (ponto, não vírgula!) |
| texto | ‹str› | ‹"Ana"›, ‹"42"›, ‹""› |
| verdadeiro ou falso | ‹bool› | ‹True›, ‹False› |

A função ‹type› diz o tipo de um valor:

~~~py
print(type(42))
print(type(4.2))
print(type("42"))
print(type(True))
~~~

## "42" não é 42

Com aspas, é texto, mesmo que pareça número. Texto que vem de fora (o que alguém digitou, uma linha de arquivo) chega como texto. Para fazer conta, **converta**:

~~~py
idade_texto = "30"
idade = int(idade_texto)      # texto -> inteiro
altura = float("1.75")        # texto -> decimal
print(idade + 1, altura * 2)
print("idade: " + str(idade)) # número -> texto, para juntar com texto
~~~

## Regras para nomes

- só letras, números e ‹_›, sem espaço e sem começar com número: ‹total_vendas›, ‹nota2›;
- maiúsculas e minúsculas contam: ‹Total› e ‹total› são duas variáveis diferentes;
- escolha nomes que digam o que guardam: ‹preco› é melhor que ‹x›.
`,
ex:{mode:"py",
enun:R`
Uma loja recebeu o preço de um produto como **texto**, do jeito que veio de um formulário: ‹preco = "12.50"›. A quantidade é ‹quantidade = 3›.

1. Crie ‹preco_num› com o preço convertido para número decimal;
2. crie ‹total› com o preço vezes a quantidade;
3. mostre o total com ‹print(total)›.
`,
start:R`preco = "12.50"
quantidade = 3

preco_num = preco   # converta para número
total = 0           # calcule o total

print(total)
`,
check:R`assert isinstance(preco_num, float), f"preco_num ainda é do tipo {type(preco_num).__name__}. Converta com float(preco)."
assert preco_num == 12.5, f"preco_num deveria ser 12.5, mas é {preco_num}."
assert isinstance(total, (int, float)) and abs(total - 37.5) < 0.001, f"total deveria ser 37.5 (12.5 × 3), mas é {total!r}."
assert "37.5" in _saida, "A conta está certa. Falta mostrar o total com print(total)."
`,
sol:R`preco = "12.50"
quantidade = 3

preco_num = float(preco)
total = preco_num * quantidade

print(total)
`,
dica:R`‹float("12.50")› vira o número 12.5. Depois, ‹total = preco_num * quantidade›.`},
q:[
["Depois de ‹x = 5›, ‹x = x + 2› e ‹x = x * 2›, quanto vale ‹x›?",["7","12","10","14"],3,"5 + 2 = 7; depois 7 × 2 = 14. Cada linha usa o valor guardado pela anterior."],
["Qual é o tipo de ‹\"42\"›?",["‹int›, porque é um número","‹float›","‹bool›","‹str›, porque está entre aspas"],3,"Aspas fazem ser texto. Para virar número: ‹int(\"42\")›."],
["Qual destes é um nome de variável válido?",["‹total vendas›","‹total_vendas›","‹2total›","‹total-vendas›"],1,"Sem espaço, sem começar com número e sem hífen (o hífen seria lido como subtração)."]
]},

{id:"lg-3",t:"Operadores e f-string",min:20,st:["python"],tr:["c08"],
body:R`
## Contas

| Operador | Faz | Exemplo | Resultado |
| ‹+› ‹-› ‹*› | soma, subtração, multiplicação | ‹7 * 2› | 14 |
| ‹/› | divisão (sempre com decimais) | ‹7 / 2› | 3.5 |
| ‹//› | divisão inteira (descarta o resto) | ‹7 // 2› | 3 |
| ‹%› | resto da divisão | ‹7 % 2› | 1 |
| ‹**› | potência | ‹2 ** 3› | 8 |

~~~py
print(7 / 2, 7 // 2, 7 % 2)
print(2 + 3 * 4)      # multiplicação primeiro, como na escola
print((2 + 3) * 4)    # parênteses mudam a ordem
~~~

O ‹%› parece estranho, mas é muito útil: ‹n % 2 == 0› diz se um número é par.

## Comparações: perguntas de sim ou não

Comparar devolve ‹True› (verdadeiro) ou ‹False› (falso):

~~~py
idade = 17
print(idade >= 18)     # maior ou igual
print(idade < 18)      # menor
print(idade == 17)     # igual (dois sinais!)
print(idade != 17)     # diferente
~~~

> ‹=› **guarda** um valor (‹idade = 17›). ‹==› **pergunta** se dois valores são iguais (‹idade == 17›). Confundir os dois é um dos erros mais comuns do começo.

## Operadores com texto

~~~py
print("bom" + " dia")   # + junta textos
print("-" * 20)         # * repete
~~~

## f-string: montar frases com variáveis

Juntar texto com ‹+› fica chato (e exige ‹str()› nos números). O jeito moderno é a **f-string**: coloque um ‹f› antes das aspas e as variáveis entre chaves ‹{ }›:

~~~py
nome = "Ana"
idade = 30
print(f"{nome} tem {idade} anos.")
print(f"Daqui a 5 anos, {nome} terá {idade + 5}.")
~~~

Dentro das chaves vale qualquer conta. Para controlar as casas decimais, use ‹:.2f› (duas casas):

~~~py
preco = 10 / 3
print(preco)
print(f"R$ {preco:.2f}")
~~~
`,
ex:{mode:"py",
enun:R`
Um vídeo tem ‹minutos = 135›. Calcule quantas **horas inteiras** ele tem (variável ‹horas›) e quantos **minutos sobram** (variável ‹resto›), usando ‹//› e ‹%›. Depois mostre, com uma f-string, exatamente:

~~~txt
135 minutos = 2 h 15 min
~~~
`,
start:R`minutos = 135

horas = 0
resto = 0

print("...")
`,
check:R`assert horas == 2, f"horas deveria ser 2, mas é {horas}. Uma hora tem 60 minutos: use minutos // 60."
assert resto == 15, f"resto deveria ser 15, mas é {resto}. O que sobra da divisão por 60 é minutos % 60."
assert "135 minutos = 2 h 15 min" in _saida, "As contas estão certas. Agora mostre a frase exata com f\"{minutos} minutos = {horas} h {resto} min\"."
`,
sol:R`minutos = 135

horas = minutos // 60
resto = minutos % 60

print(f"{minutos} minutos = {horas} h {resto} min")
`,
dica:R`‹horas = minutos // 60› e ‹resto = minutos % 60›. No print: ‹f"{minutos} minutos = {horas} h {resto} min"›.`},
q:[
["Quanto dão ‹7 // 2› e ‹7 % 2›?",["3.5 e 0","3 e 0.5","3 e 1","4 e 1"],2,"‹//› é a divisão inteira (3) e ‹%› é o resto (1)."],
["Quanto dá ‹2 + 3 * 4›?",["20","24","14","9"],2,"A multiplicação vem antes: 3 × 4 = 12, mais 2 = 14. Use parênteses quando quiser outra ordem."],
["Qual a diferença entre ‹=› e ‹==›?",["Nenhuma, são sinônimos","‹==› guarda; ‹=› compara","‹==› só funciona com texto","‹=› guarda um valor; ‹==› pergunta se dois valores são iguais"],3,"‹x = 5› guarda; ‹x == 5› devolve True ou False."],
["O que mostra ‹print(f\"{10 / 4:.1f}\")›?",["2.50","2","2.5","{10 / 4:.1f}"],2,"10 / 4 = 2.5, e ‹:.1f› mostra uma casa decimal. Sem o ‹f› antes das aspas, sairia o texto com as chaves."]
]},

{id:"lg-4",t:"Condições: if, elif e else",min:25,st:["python"],tr:["c08"],
body:R`
Até aqui, todas as linhas rodavam sempre. Com o ‹if› o programa **decide**: roda um trecho só quando uma condição é verdadeira.

~~~py
temperatura = 31

if temperatura > 30:
    print("Está quente.")
    print("Beba água.")
print("Fim.")
~~~

Três detalhes que o Python exige:

1. **dois-pontos** ‹:› no fim da linha do ‹if›;
2. as linhas que pertencem ao ‹if› ficam **recuadas** com 4 espaços (a tecla Tab faz isso nos editores);
3. a primeira linha sem recuo marca o fim do bloco: ‹print("Fim.")› roda sempre.

Troque a temperatura para 25 de cabeça: só "Fim." apareceria.

## else e elif: os outros caminhos

~~~py
nota = 6.5

if nota >= 7:
    print("Aprovado")
elif nota >= 5:
    print("Recuperação")
else:
    print("Reprovado")
~~~

- ‹else› ("senão"): o que fazer se a condição for falsa;
- ‹elif› ("senão, se"): outra condição, testada só se as de cima falharam.

O Python testa **de cima para baixo** e para na **primeira** verdadeira. Por isso a ordem importa. Veja este erro de lógica:

~~~py
nota = 9

if nota >= 5:
    print("Recuperação")     # 9 >= 5 é verdadeiro: para aqui!
elif nota >= 7:
    print("Aprovado")        # nunca chega aqui
~~~

Regra prática: com faixas de valor, comece pela condição **mais restrita**.

## and, or e not: juntar condições

| Operador | Verdadeiro quando |
| ‹a and b› | as **duas** são verdadeiras |
| ‹a or b› | **pelo menos uma** é verdadeira |
| ‹not a› | ‹a› é falsa (inverte) |

~~~py
idade = 16
com_responsavel = True

if idade >= 18 or com_responsavel:
    print("Pode entrar.")

dia_util = True
chovendo = False
if dia_util and not chovendo:
    print("Vou de bicicleta.")
~~~
`,
ex:{mode:"py",
enun:R`
Classifique a temperatura do corpo assim:

| Temperatura | Situação |
| abaixo de 37.5 | ‹normal› |
| de 37.5 até abaixo de 39 | ‹febre› |
| 39 ou mais | ‹febre alta› |

Escreva o ‹if›/‹elif›/‹else› que dá valor à variável ‹situacao›. O ‹for› em volta (você vai aprender na próxima aula) **repete o seu código** para várias temperaturas e mostra cada resultado. Não mexa nele, só no miolo.
`,
start:R`for temperatura in [36.8, 37.5, 38.9, 39.0, 40.1]:
    # escreva aqui o if / elif / else (com 4 espaços a mais de recuo)
    situacao = "?"

    print(temperatura, situacao)
`,
check:R`esperado = {"36.8": "normal", "37.5": "febre", "38.9": "febre", "39.0": "febre alta", "40.1": "febre alta"}
linhas = [l.strip() for l in _saida.splitlines() if l.strip()]
assert len(linhas) == 5, f"Deveriam sair 5 linhas (uma por temperatura), mas saíram {len(linhas)}. Deixe o print dentro do for, com o mesmo recuo."
for l in linhas:
    t, _, s = l.partition(" ")
    assert t in esperado, f"Não reconheci a linha «{l}». Não mude o print do final."
    assert s == esperado[t], f"Para {t}, a situação deveria ser «{esperado[t]}», mas saiu «{s}». " + ("Confira os limites: 37.5 já é febre e 39 já é febre alta (use >=)." if t in ("37.5", "39.0") else "Confira a ordem e as comparações.")
`,
sol:R`for temperatura in [36.8, 37.5, 38.9, 39.0, 40.1]:
    if temperatura >= 39:
        situacao = "febre alta"
    elif temperatura >= 37.5:
        situacao = "febre"
    else:
        situacao = "normal"

    print(temperatura, situacao)
`,
dica:R`Comece pela mais restrita: ‹if temperatura >= 39:› → ‹"febre alta"›; ‹elif temperatura >= 37.5:› → ‹"febre"›; ‹else:› → ‹"normal"›. Cada linha dentro do ‹if› tem 8 espaços de recuo (4 do for + 4 do if).`},
q:[
["Com ‹x = 15›, o que este código mostra? ‹if x > 10: print(\"A\")›, ‹elif x > 5: print(\"B\")›, ‹else: print(\"C\")›",["A","B","A e B","C"],0,"15 > 10 é verdadeiro: mostra A e para. O ‹elif› nem é testado, mesmo sendo verdadeiro também."],
["Quanto vale ‹not (3 > 2 and 1 > 5)›?",["False","True","Erro","None"],1,"3 > 2 é True, 1 > 5 é False; True and False dá False; ‹not False› é True."],
["O que falta em ‹if idade >= 18 print(\"maior\")›?",["Parênteses em volta da condição","A palavra ‹then›","Um ponto e vírgula no fim","Os dois-pontos depois da condição (e o print na linha de baixo, recuado)"],3,"Em Python: ‹if condição:›, e o bloco recuado embaixo."]
]},

{id:"lg-5",t:"Repetição: for, range e while",min:25,st:["python"],tr:["c08"],
body:R`
Computador é bom em repetir sem cansar. Existem dois jeitos.

## for: para cada item

~~~py
for fruta in ["maçã", "banana", "uva"]:
    print("Eu gosto de", fruta)
print("Acabou.")
~~~

Leia: "**para cada** ‹fruta› na lista, faça o bloco recuado". A cada volta, a variável ‹fruta› recebe o próximo item. Depois do último, o programa segue para a linha sem recuo.

## range: uma sequência de números

~~~py
for i in range(5):
    print(i)
~~~

| Escrita | Gera |
| ‹range(5)› | 0, 1, 2, 3, 4 (começa no 0 e **não inclui** o 5) |
| ‹range(1, 6)› | 1, 2, 3, 4, 5 |
| ‹range(0, 10, 2)› | 0, 2, 4, 6, 8 (de 2 em 2) |

## O acumulador: somar e contar dentro do for

Um padrão que você vai usar a vida inteira: uma variável começa em zero **antes** do for e vai crescendo **dentro** dele.

~~~py
total = 0
for n in [10, 20, 30]:
    total = total + n
    print("somei", n, "-> total agora é", total)
print("Total final:", total)
~~~

Atalho: ‹total += n› é o mesmo que ‹total = total + n›.

## while: enquanto for verdade

O ‹while› repete **enquanto** a condição for verdadeira. Use quando você não sabe quantas voltas serão, só quando parar:

~~~py
saldo = 100
meses = 0
while saldo < 150:
    saldo = saldo + 10
    meses = meses + 1
print(f"Em {meses} meses o saldo chegou a {saldo}.")
~~~

## Quando parar

Todo ‹while› precisa de algo **dentro dele** que um dia torne a condição falsa. Senão, ele nunca termina (o famoso **loop infinito**). Aqui no navegador, o código é interrompido depois de 20 segundos; no seu PC, aperte **Ctrl+C**.

~~~pyx
n = 10
while n > 0:
    print(n)      # n nunca muda: repete para sempre!
~~~

Também dá para sair no meio com ‹break›:

~~~py
for numero in [3, 8, 12, 5, 20]:
    if numero > 10:
        print("Achei o primeiro maior que 10:", numero)
        break
    print(numero, "não serve")
~~~
`,
ex:{mode:"py",
enun:R`
Duas partes:

1. Com ‹for› e ‹range›, some todos os números de **1 a 100** na variável ‹soma›.
2. Um investimento começa com ‹valor = 1000› e rende **10% por mês** (a cada mês, ‹valor = valor * 1.1›). Com ‹while›, descubra em quantos meses ele chega a **2000 ou mais**, na variável ‹meses›.
`,
start:R`# parte 1
soma = 0


print("soma:", soma)

# parte 2
valor = 1000
meses = 0


print("meses:", meses)
`,
check:R`assert soma == 5050, f"soma deveria ser 5050, mas é {soma}. Lembre: range(1, 101) vai de 1 até 100 (o fim não entra)." + (" Parece que o 100 ficou de fora." if soma == 4950 else "")
assert meses == 8, f"meses deveria ser 8, mas é {meses}. Repita enquanto valor < 2000, multiplicando por 1.1 e somando 1 em meses a cada volta."
assert valor >= 2000, "Ao final, valor deveria ter chegado a 2000 ou mais."
`,
sol:R`# parte 1
soma = 0
for n in range(1, 101):
    soma = soma + n

print("soma:", soma)

# parte 2
valor = 1000
meses = 0
while valor < 2000:
    valor = valor * 1.1
    meses = meses + 1

print("meses:", meses)
`,
dica:R`Parte 1: ‹for n in range(1, 101):› e, recuado, ‹soma = soma + n›. Parte 2: ‹while valor < 2000:› e, recuado, as duas linhas que mudam ‹valor› e ‹meses›.`},
q:[
["O que ‹range(1, 5)› gera?",["1, 2, 3, 4","1, 2, 3, 4, 5","0, 1, 2, 3, 4","Só o 1 e o 5"],0,"O fim não entra: vai de 1 até 4."],
["Qual o problema de ‹n = 10› seguido de ‹while n > 0: print(n)›?",["Não mostra nada","Nunca termina, porque ‹n› não muda dentro do while","Mostra de 10 até 1","Dá erro de sintaxe"],1,"Faltou algo como ‹n = n - 1› dentro do bloco."],
["Quando o ‹while› é mais natural que o ‹for›?",["Nunca: o for sempre resolve melhor","Quando você não sabe quantas voltas serão, só a condição de parada","Quando a lista é muito grande","Quando há números envolvidos"],1,"Com uma lista ou um range conhecido, use for; com \"até acontecer tal coisa\", while."]
]},

{id:"lg-6",t:"Funções: dar nome a um pedaço de lógica",min:25,st:["python"],tr:["c08"],
body:R`
Você já usou funções prontas: ‹print›, ‹type›, ‹int›, ‹range›. Agora vai criar as suas. Uma **função** é um bloco de código com nome, que você escreve uma vez e usa quantas vezes quiser.

~~~py
def saudacao(nome):
    print(f"Olá, {nome}! Seja bem-vindo.")

saudacao("Ana")
saudacao("Bruno")
~~~

- ‹def› começa a definição; depois vem o **nome** e, entre parênteses, os **parâmetros** (os valores que a função recebe);
- o corpo fica recuado, como no ‹if›;
- definir **não** executa nada: o código só roda quando alguém **chama** a função, com ‹saudacao("Ana")›.

## return: devolver um resultado

A maioria das funções **calcula** algo e **devolve** com ‹return›, para quem chamou usar como quiser:

~~~py
def area_retangulo(largura, altura):
    return largura * altura

sala = area_retangulo(4, 5)
quarto = area_retangulo(3, 3)
print("sala:", sala, "| quarto:", quarto, "| total:", sala + quarto)
~~~

## print não é return

Esta é a confusão número um. Compare:

~~~py
def dobro_mostrando(n):
    print(n * 2)        # só MOSTRA na tela

def dobro_devolvendo(n):
    return n * 2        # DEVOLVE o valor

a = dobro_mostrando(5)
b = dobro_devolvendo(5)
print("a vale", a)      # None: a função não devolveu nada
print("b vale", b)
~~~

Uma função sem ‹return› devolve ‹None› (o "nada" do Python). Regra prática: a função **calcula e devolve**; quem chamou decide se mostra, guarda ou usa numa conta.

## Funções com if dentro

~~~py
def maior(a, b):
    if a > b:
        return a
    return b            # só chega aqui se o if não devolveu antes

print(maior(3, 9), maior(10, 2))
~~~

O ‹return› **encerra** a função na hora. As variáveis criadas dentro dela também somem quando ela termina: elas são **locais**.
`,
ex:{mode:"py",
enun:R`
Crie duas funções:

1. ‹media(a, b, c)›: **devolve** a média das três notas;
2. ‹situacao(nota)›: **devolve** ‹"aprovado"› se a nota for 7 ou mais, ‹"recuperação"› se for 5 ou mais (e menos de 7), senão ‹"reprovado"›.

As linhas do final já usam as funções para você conferir.
`,
start:R`def media(a, b, c):
    pass   # troque por um return


def situacao(nota):
    pass


m = media(6, 7, 8.5)
print("média:", m)
print("situação:", situacao(m))
`,
check:R`r = media(6, 7, 8.5)
assert r is not None, "media devolveu None. Use return (e não print) para devolver o resultado."
assert abs(r - 7.1666) < 0.01, f"media(6, 7, 8.5) deveria devolver 7.17, mas devolveu {r}. Some as três e divida por 3, com parênteses: (a + b + c) / 3."
assert media(10, 10, 10) == 10, "media(10, 10, 10) deveria ser 10."
casos = {9: "aprovado", 7: "aprovado", 6.9: "recuperação", 5: "recuperação", 4.9: "reprovado", 0: "reprovado"}
for n, quero in casos.items():
    veio = situacao(n)
    assert veio is not None, "situacao devolveu None. Cada caminho do if precisa de um return."
    assert veio == quero, f"situacao({n}) deveria devolver «{quero}», mas devolveu «{veio}». Confira os limites (7 e 5 entram com >=) e a ordem."
`,
sol:R`def media(a, b, c):
    return (a + b + c) / 3


def situacao(nota):
    if nota >= 7:
        return "aprovado"
    elif nota >= 5:
        return "recuperação"
    else:
        return "reprovado"


m = media(6, 7, 8.5)
print("média:", m)
print("situação:", situacao(m))
`,
dica:R`‹return (a + b + c) / 3› (sem os parênteses, só o ‹c› seria dividido). Na outra: ‹if nota >= 7: return "aprovado"›, depois ‹elif nota >= 5:›, depois ‹else:›.`},
q:[
["Qual a diferença entre ‹print› e ‹return› dentro de uma função?",["‹return› mostra o valor na tela e encerra a função","‹print› devolve o valor e também mostra","Só dá para usar um dos dois por função","‹print› mostra na tela; ‹return› devolve o valor para quem chamou"],3,"Com ‹return› você pode guardar o resultado numa variável e usar depois; o ‹print› só mostra."],
["Com ‹def soma(a, b): a + b› (sem return), quanto vale ‹x = soma(2, 3)›?",["5","None","Erro","‹a + b›"],1,"A conta é feita, mas ninguém devolve: a função devolve None."],
["Por que criar funções?",["Funções sempre deixam o programa mais rápido","Para o código poder ter variáveis","Para dar nome a um pedaço de lógica e reusar sem copiar e colar","Para o Python rodar as linhas fora de ordem"],2,"E quando precisar corrigir, corrige num lugar só."]
]},

{id:"lg-7",t:"Listas: guardar vários valores",min:25,st:["python"],tr:["c08"],
body:R`
Uma **lista** guarda vários valores em ordem, entre colchetes ‹[ ]›, separados por vírgula.

~~~py
nomes = ["Ana", "Bia", "Caio"]
print(nomes)
print(len(nomes), "nomes")      # len: quantos itens
print(nomes[0])                 # o primeiro: a contagem começa em 0!
print(nomes[2])                 # o terceiro
print(nomes[-1])                # negativo conta do fim: o último
~~~

A **posição** (índice) começa em **0**. Numa lista de 3 itens, as posições são 0, 1 e 2; ‹nomes[3]› dá ‹IndexError›.

## Mudar a lista

~~~py
compras = ["arroz", "feijão"]
compras.append("café")          # acrescenta no fim
compras[0] = "arroz integral"   # troca o item da posição 0
print(compras)
print("café" in compras)        # está na lista?
~~~

## Percorrer, somar e achar o maior à mão

Com o ‹for› da aula passada:

~~~py
vendas = [120, 80, 340, 55]

total = 0
maior = vendas[0]               # começa com o primeiro
for v in vendas:
    total = total + v
    if v > maior:
        maior = v

print("total:", total, "| maior:", maior, "| média:", total / len(vendas))
~~~

## Filtrar à mão: uma lista nova com os que passam

Crie uma lista vazia e dê ‹append› só nos itens que passam no ‹if›:

~~~py
vendas = [120, 80, 340, 55]
boas = []
for v in vendas:
    if v >= 100:
        boas.append(v)
print(boas)
~~~

> O Python já tem ‹sum(vendas)›, ‹max(vendas)› e ‹min(vendas)› prontos. Use à vontade no dia a dia. Mas fazer à mão uma vez ensina o padrão que serve para tudo que **não** tem pronto.
`,
ex:{mode:"py",
enun:R`
‹vendas› tem o valor vendido em cada dia da semana. Usando ‹for›, calcule:

- ‹total›: a soma de tudo;
- ‹maior›: o maior valor;
- ‹acima_100›: uma lista com os valores **maiores que 100**, na ordem em que aparecem;
- ‹dias_sem_venda›: quantos dias tiveram venda igual a 0.
`,
start:R`vendas = [120, 80, 0, 340, 55, 210, 0]

total = 0
maior = 0
acima_100 = []
dias_sem_venda = 0

for v in vendas:
    pass   # escreva aqui

print(total, maior, acima_100, dias_sem_venda)
`,
check:R`assert total == 805, f"total deveria ser 805, mas é {total}. Dentro do for: total = total + v."
assert maior == 340, f"maior deveria ser 340, mas é {maior}. Dentro do for: se v > maior, maior = v."
assert isinstance(acima_100, list), "acima_100 precisa ser uma lista."
assert acima_100 == [120, 340, 210], f"acima_100 deveria ser [120, 340, 210], mas é {acima_100}. Use if v > 100: acima_100.append(v)."
assert dias_sem_venda == 2, f"dias_sem_venda deveria ser 2, mas é {dias_sem_venda}. Some 1 quando v == 0 (dois sinais de igual)."
`,
sol:R`vendas = [120, 80, 0, 340, 55, 210, 0]

total = 0
maior = 0
acima_100 = []
dias_sem_venda = 0

for v in vendas:
    total = total + v
    if v > maior:
        maior = v
    if v > 100:
        acima_100.append(v)
    if v == 0:
        dias_sem_venda = dias_sem_venda + 1

print(total, maior, acima_100, dias_sem_venda)
`,
dica:R`Dentro do for, quatro coisas independentes: some ‹v› ao total; um ‹if v > maior›; um ‹if v > 100› com ‹append›; e um ‹if v == 0› que soma 1. Use ‹if› separados (não ‹elif›), porque um mesmo valor pode cair em mais de um.`},
q:[
["Com ‹nomes = [\"Ana\", \"Bia\", \"Caio\"]›, o que é ‹nomes[1]›?",["Bia","Ana","Caio","Erro"],0,"A contagem começa em 0: posição 0 é Ana, 1 é Bia."],
["E ‹nomes[3]›?",["Caio","None","Ana (volta ao começo)","IndexError: a posição 3 não existe"],3,"Com 3 itens, as posições vão de 0 a 2. O último é ‹nomes[-1]›."],
["Qual o jeito seguro de filtrar uma lista à mão?",["Apagar os itens que não servem enquanto percorre a lista","Usar print nos que servem","Criar uma lista vazia e dar ‹append› só nos que passam no ‹if›","Ordenar a lista primeiro"],2,"Apagar itens da lista enquanto o for passa por ela faz o for pular itens. Uma lista nova não tem esse problema."]
]},

{id:"lg-8",t:"Dicionários: valores com nome",min:25,st:["python"],tr:["c08"],
body:R`
Numa lista, você acha um valor pela **posição**. Num **dicionário**, pelo **nome** (a **chave**). Ele guarda pares ‹chave: valor›, entre chaves ‹{ }›:

~~~py
aluno = {"nome": "Ana", "idade": 30, "cidade": "Volta Redonda"}
print(aluno["nome"])
print(aluno["idade"] + 1)
~~~

Pense numa ficha de cadastro: cada campo tem um nome e um valor.

## Mudar, acrescentar e consultar com segurança

~~~py
estoque = {"caneta": 10, "caderno": 4}
estoque["caneta"] = 8           # muda um valor que existe
estoque["borracha"] = 15        # chave nova: acrescenta
print(estoque)
print("lápis" in estoque)       # a chave existe?
print(estoque.get("lápis", 0))  # se não existir, devolve o padrão (0)
~~~

‹estoque["lápis"]›, com uma chave que não existe, dá ‹KeyError›. Quando a chave pode faltar, use ‹.get(chave, padrão)›.

## Percorrer um dicionário

~~~py
estoque = {"caneta": 8, "caderno": 4, "borracha": 15}
for produto, qtd in estoque.items():
    print(f"{produto}: {qtd} unidades")
~~~

‹.items()› entrega os pares; o ‹for› separa cada par em duas variáveis.

## Contar com dicionário

Um uso clássico: contar quantas vezes cada coisa aparece.

~~~py
cores = ["azul", "verde", "azul", "rosa", "azul", "verde"]
contagem = {}
for c in cores:
    if c in contagem:
        contagem[c] = contagem[c] + 1
    else:
        contagem[c] = 1
print(contagem)
~~~

## Lista de dicionários: uma tabela

Cada dicionário é uma linha; a lista é a tabela inteira. É assim que dados chegam de arquivos e sistemas:

~~~py
pessoas = [
    {"nome": "Ana", "idade": 30},
    {"nome": "Bia", "idade": 25},
    {"nome": "Caio", "idade": 41},
]
for p in pessoas:
    if p["idade"] >= 30:
        print(p["nome"], "tem 30 anos ou mais")
~~~
`,
ex:{mode:"py",
enun:R`
Uma lanchonete anotou os pedidos do dia na lista ‹pedidos›.

1. Monte o dicionário ‹contagem› com quantas vezes cada item foi pedido (ex.: ‹{"café": 3, ...}›);
2. descubra, percorrendo ‹contagem›, qual foi o item mais pedido, na variável ‹mais_pedido› (só o nome).
`,
start:R`pedidos = ["café", "pão", "café", "suco", "pão", "café", "bolo"]

contagem = {}
# 1) conte aqui


mais_pedido = ""
# 2) ache o mais pedido aqui


print(contagem)
print("mais pedido:", mais_pedido)
`,
check:R`assert isinstance(contagem, dict), "contagem precisa ser um dicionário."
quero = {"café": 3, "pão": 2, "suco": 1, "bolo": 1}
faltam = [k for k in quero if k not in contagem]
assert not faltam, f"Faltam itens na contagem: {faltam}. Todo pedido precisa virar uma chave."
for k, v in quero.items():
    assert contagem[k] == v, f"«{k}» foi pedido {v} vez(es), mas a contagem diz {contagem[k]}. Na primeira vez a contagem começa em 1; depois soma 1."
assert len(contagem) == 4, f"A contagem tem chaves a mais: {list(contagem)}."
assert mais_pedido == "café", f"mais_pedido deveria ser «café», mas é «{mais_pedido}». Guarde o nome junto com a maior quantidade vista até agora."
`,
sol:R`pedidos = ["café", "pão", "café", "suco", "pão", "café", "bolo"]

contagem = {}
for p in pedidos:
    if p in contagem:
        contagem[p] = contagem[p] + 1
    else:
        contagem[p] = 1

mais_pedido = ""
maior = 0
for item, qtd in contagem.items():
    if qtd > maior:
        maior = qtd
        mais_pedido = item

print(contagem)
print("mais pedido:", mais_pedido)
`,
dica:R`A contagem é igual ao exemplo das cores. Para o mais pedido, use duas variáveis (‹maior = 0› e ‹mais_pedido = ""›) e percorra ‹contagem.items()›: quando ‹qtd > maior›, atualize as duas.`},
q:[
["Com ‹estoque = {\"caneta\": 10}›, o que dá ‹estoque[\"lápis\"]›?",["0","None","Cria a chave lápis com 0","KeyError"],3,"Chave que não existe dá KeyError. Para ter um padrão, use ‹.get›."],
["E ‹estoque.get(\"lápis\", 0)›?",["KeyError","None","0","lápis"],2,"‹.get› devolve o padrão quando a chave falta, sem erro."],
["Quando usar dicionário em vez de lista?",["Sempre: dicionário substitui lista","Quando você quer achar um valor por um nome (chave), não pela posição","Só quando os valores são números","Quando a ordem dos itens é o mais importante"],1,"Lista: posição e ordem. Dicionário: busca por nome."]
]},

{id:"lg-9",t:"Textos: limpar, cortar e juntar",min:25,st:["python"],tr:["c08"],
body:R`
Dados de verdade chegam bagunçados: espaços sobrando, maiúsculas misturadas, vírgula no lugar de ponto. Os **métodos de texto** resolvem. Um método se chama com ponto: ‹texto.metodo()›.

~~~py
nome = "   maria SILVA  "
print("[" + nome.strip() + "]")       # tira espaços das pontas
print(nome.strip().upper())           # MAIÚSCULAS
print(nome.strip().lower())           # minúsculas
print(nome.strip().title())           # Primeira Letra Maiúscula
print("12,50".replace(",", "."))      # troca um pedaço por outro
print(len("café"))                    # quantos caracteres
~~~

> Texto não muda no lugar: ‹nome.strip()› **devolve um texto novo** e ‹nome› continua igual. Para guardar, atribua: ‹nome = nome.strip()›.

## split e join: cortar e juntar

‹split› corta um texto num separador e devolve uma **lista**. ‹join› faz o contrário:

~~~py
linha = "Ana;30;Volta Redonda"
partes = linha.split(";")
print(partes)
print(partes[0], "mora em", partes[2])

data = "08/12/2026"
dia, mes, ano = data.split("/")       # separa direto em três variáveis
print("-".join([ano, mes, dia]))      # junta com hífen
~~~

## input: perguntar ao usuário

No seu PC, ‹input("pergunta")› mostra a pergunta, **espera** a pessoa digitar e devolve o que ela digitou. Atenção: devolve **sempre texto**, mesmo que a pessoa digite um número.

Aqui no navegador não há teclado para o programa esperar. Por isso **simulamos** o ‹input› com uma função que devolve respostas prontas, como se alguém tivesse digitado:

~~~py
# --- simulação: no seu PC, apague estas 5 linhas e o input de verdade vai funcionar ---
respostas = ["   maria  ", "29"]
def input(pergunta):
    resposta = respostas.pop(0)
    print(pergunta + resposta)
    return resposta
# --- fim da simulação ---

nome = input("Qual o seu nome? ").strip().title()
idade = int(input("Qual a sua idade? "))
print(f"Olá, {nome}! Ano que vem você terá {idade + 1} anos.")
~~~

Repare no ‹int(...)›: sem ele, ‹idade + 1› daria erro, porque ‹"29"› é texto.
`,
ex:{mode:"py",
enun:R`
Uma linha de um arquivo de vendas chegou assim:

~~~txt
  ana lima ; VOLTA REDONDA ;rj ; 1250,50
~~~

Separe e limpe os campos em quatro variáveis:

- ‹nome› → ‹"Ana Lima"›
- ‹cidade› → ‹"Volta Redonda"›
- ‹uf› → ‹"RJ"›
- ‹valor› → o número ‹1250.5› (float)

Depois mostre ‹nome›, ‹cidade› e ‹uf› juntos com ‹" | ".join(...)›, assim: ‹Ana Lima | Volta Redonda | RJ›.
`,
start:R`linha = "  ana lima ; VOLTA REDONDA ;rj ; 1250,50 "

partes = linha.split(";")
print(partes)

nome = ""
cidade = ""
uf = ""
valor = 0
`,
check:R`assert nome == "Ana Lima", f"nome deveria ser «Ana Lima», mas é «{nome}». Pegue partes[0] e use .strip() e .title()."
assert cidade == "Volta Redonda", f"cidade deveria ser «Volta Redonda», mas é «{cidade}». Use .strip().title() em partes[1]."
assert uf == "RJ", f"uf deveria ser «RJ», mas é «{uf}». Use .strip().upper()."
assert isinstance(valor, float), f"valor deveria ser um número decimal (float), mas é do tipo {type(valor).__name__}. Troque a vírgula por ponto e use float()."
assert abs(valor - 1250.5) < 0.001, f"valor deveria ser 1250.5, mas é {valor}."
assert "Ana Lima | Volta Redonda | RJ" in _saida, "Os campos estão certos. Falta mostrar: print(\" | \".join([nome, cidade, uf]))"
`,
sol:R`linha = "  ana lima ; VOLTA REDONDA ;rj ; 1250,50 "

partes = linha.split(";")
print(partes)

nome = partes[0].strip().title()
cidade = partes[1].strip().title()
uf = partes[2].strip().upper()
valor = float(partes[3].strip().replace(",", "."))

print(" | ".join([nome, cidade, uf]))
`,
dica:R`‹partes[0]› é o nome com espaços: ‹partes[0].strip().title()›. Para o valor: ‹float(partes[3].strip().replace(",", "."))›.`},
q:[
["O que dá ‹\"a,b,,c\".split(\",\")›?",["‹['a', 'b', 'c']›","‹'a b c'›","Erro","‹['a', 'b', '', 'c']›"],3,"Entre as duas vírgulas há um texto vazio, e ele vira um item da lista."],
["O que dá ‹\"-\".join([\"2026\", \"12\", \"08\"])›?",["‹['2026', '12', '08']›","‹-2026-12-08-›","‹20261208›","‹2026-12-08›"],3,"O separador vai só entre os itens."],
["O que o ‹input()› devolve quando a pessoa digita 42?",["O número 42 (int)","O número 42.0 (float)","O texto \"42\": para fazer conta, use ‹int()›","Depende do que a pessoa digitar: número ou texto"],2,"input sempre devolve texto, mesmo quando a pessoa digita só algarismos."],
["Com ‹s = \" oi \"›, o que mostra ‹s.strip()› seguido de ‹print(len(s))›?",["4","2","3","Erro: falta guardar o resultado"],0,"‹strip› devolveu um texto novo que ninguém guardou; ‹s› continua com 4 caracteres. O certo seria ‹s = s.strip()›."]
]},

{id:"lg-10",t:"Como pensar um problema (e ler os erros)",min:30,st:["python"],tr:["c08"],
body:R`
Saber os comandos é metade. A outra metade é saber **por onde começar** e **o que fazer quando dá errado**.

## 1. Decompor

Problema grande assusta. Quebre em passos pequenos, cada um fácil de resolver. Exemplo: "a partir das temperaturas do dia, dizer a média e quantas horas passaram de 30 graus". Os passos:

1. ter as temperaturas numa lista;
2. somar todas e contar quantas são → média;
3. contar as que passam de 30;
4. mostrar o resultado.

## 2. Escrever em português antes (pseudocódigo)

**Pseudocódigo** é o programa escrito em português, sem se preocupar com a sintaxe:

~~~txt
soma começa em 0; quentes começa em 0
para cada temperatura da lista:
    soma recebe soma + temperatura
    se temperatura > 30: quentes recebe quentes + 1
média = soma dividida pela quantidade de temperaturas
mostrar média e quentes
~~~

Depois é quase traduzir linha a linha:

~~~py
temperaturas = [24, 27, 31, 33, 29, 22]

soma = 0
quentes = 0
for t in temperaturas:
    soma = soma + t
    if t > 30:
        quentes = quentes + 1
media = soma / len(temperaturas)

print(f"média {media:.1f} graus, {quentes} horas acima de 30")
~~~

Dica: escreva o pseudocódigo como **comentários** no editor e vá preenchendo o código embaixo de cada um.

## 3. Ler a mensagem de erro (traceback)

Quando dá erro, o Python mostra um **traceback**. Leia **de baixo para cima**:

- a **última linha** diz o **tipo** do erro e a **mensagem**;
- logo acima, ‹line N› diz **em que linha** aconteceu.

Rode (o erro é de propósito):

~~~py
precos = {"pão": 1.5, "café": 6.0}
total = precos["pão"] + precos["leite"]
print(total)
~~~

‹KeyError: 'leite'› na linha 2: o dicionário não tem a chave ‹leite›. Os erros que você mais vai ver:

| Erro | O que costuma ser |
| ‹SyntaxError› | escrita inválida: falta ‹:›, parêntese ou aspas |
| ‹IndentationError› | recuo errado (espaços no começo da linha) |
| ‹NameError› | nome que não existe: erro de digitação ou variável ainda não criada |
| ‹TypeError› | tipos que não combinam, como texto + número |
| ‹ValueError› | valor impossível de converter, como ‹int("12,5")› |
| ‹IndexError› | posição que não existe na lista |
| ‹KeyError› | chave que não existe no dicionário |
| ‹ZeroDivisionError› | divisão por zero |

## 4. Depurar com print

Quando **não dá erro, mas o resultado está errado**, o problema é de lógica. A ferramenta mais simples e eficaz: colocar ‹print› no meio do código para **ver os valores** a cada passo.

~~~py
precos = [10, 20, 30]
total = 0
for p in precos:
    total = p                     # bug: deveria somar
    print("depuração: p =", p, "total =", total)
print("total:", total)
~~~

Olhando a depuração, fica claro: o total não acumula, só copia ‹p›. Achou e corrigiu? Apague os ‹print› de depuração.

> Quando travar: (1) leia a última linha do erro; (2) ache a linha indicada; (3) imprima os valores ali perto; (4) explique o código em voz alta, linha por linha. Explicar em voz alta resolve mais problemas do que parece.
`,
ex:{mode:"py",
enun:R`
O código abaixo **roda sem erro, mas dá o resultado errado**. Ele deveria calcular a média só das notas **válidas** (de 0 a 10, inclusive os dois) e contar quantas são inválidas. Para estas notas, o certo é: **média 6.40** e **2 inválidas**.

Use ‹print› para investigar e corrija os bugs (há dois).
`,
start:R`notas = [7.5, 11, 8, -1, 6.5, 10, 0]

soma = 0
validas = 0
invalidas = 0
for n in notas:
    if n > 0 and n < 10:
        soma = soma + n
        validas = validas + 1
    else:
        invalidas = invalidas + 1
    media = soma / len(notas)

print(f"média {media:.2f}, inválidas: {invalidas}")
`,
check:R`assert invalidas == 2, f"invalidas deveria ser 2 (o 11 e o -1), mas é {invalidas}. 0 e 10 são notas válidas: use >= e <= na condição."
assert validas == 5, f"validas deveria ser 5, mas é {validas}."
assert abs(media - 6.4) < 0.001, f"media deveria ser 6.40, mas é {media:.2f}. A soma das válidas é 32; divida pela quantidade de notas VÁLIDAS (validas), não por todas."
assert "média 6.40" in _saida, "As variáveis estão certas; deixe o print do final como estava."
`,
sol:R`notas = [7.5, 11, 8, -1, 6.5, 10, 0]

soma = 0
validas = 0
invalidas = 0
for n in notas:
    if n >= 0 and n <= 10:
        soma = soma + n
        validas = validas + 1
    else:
        invalidas = invalidas + 1

media = soma / validas

print(f"média {media:.2f}, inválidas: {invalidas}")
`,
dica:R`Bug 1: a condição deixa o 0 e o 10 de fora (troque por ‹>=› e ‹<=›). Bug 2: a média divide por ‹len(notas)› (todas, inclusive as inválidas); divida por ‹validas›. Calcular a média fora do for (sem recuo) também é mais claro.`},
q:[
["Num traceback, onde olhar primeiro?",["Na primeira linha, onde aparece ‹Traceback›","Na linha do meio que mostra o nome do arquivo","Na linha com o maior número","Na última: o tipo do erro e a mensagem; depois, a linha indicada logo acima"],3,"De baixo para cima: o que aconteceu, depois onde."],
["Por que ‹int(\"12,5\")› dá ‹ValueError›?",["‹int› não aceita texto, só números","A vírgula precisa vir entre aspas simples","O texto não representa um número inteiro válido (tem vírgula e casa decimal)","‹int› só converte o que veio do ‹input›"],2,"‹int(\"12\")› funciona. Para decimais, ‹float(\"12.5\")›, com ponto."],
["O programa roda sem erro, mas o total sai errado. Qual o melhor próximo passo?",["Colocar print dos valores dentro do for para ver onde o cálculo desvia","Trocar o ‹for› por um ‹while›","Apagar o trecho do cálculo e escrever de novo","Procurar a mensagem de erro no Google"],0,"Erro de lógica não tem traceback: você precisa ver os valores mudando para achar onde desvia."],
["O que é pseudocódigo?",["Código Python que ainda tem erros","Comentários com ‹#› explicando cada linha","Os passos do programa escritos em português, antes de programar","Código copiado da internet"],2,"Pensar primeiro, traduzir depois."]
]},

{id:"lg-11",t:"Mini-projeto: controle de gastos",min:40,st:["python"],tr:["c08"],
body:R`
Hora de juntar tudo num programa de verdade: um **controle de gastos do mês**. Ele lê anotações bagunçadas, organiza, soma por categoria e mostra um relatório. Usa texto, listas, dicionários, ‹for›, ‹if› e funções.

## Os dados

Cada linha é ‹data;categoria;valor›, do jeito que alguém digitou: com espaços sobrando, maiúsculas misturadas, vírgula decimal e uma linha em branco.

~~~txt
2026-12-01; mercado ; 152,30
2026-12-01;transporte;12,50
2026-12-03;Mercado;89,90
2026-12-05;lazer;60
2026-12-07; transporte ;12,50

2026-12-08;mercado;45,00
~~~

## O plano (decompor)

1. ‹ler_gastos(texto)›: transforma o texto numa **lista de dicionários**, um por gasto, já limpos: ‹{"data": "2026-12-01", "categoria": "mercado", "valor": 152.3}›. Linhas vazias são ignoradas;
2. ‹total_por_categoria(gastos)›: devolve um **dicionário** ‹{categoria: total}›;
3. ‹maior_gasto(gastos)›: devolve o **dicionário** do gasto de maior valor;
4. a parte de baixo do programa (já pronta) chama as funções e mostra o relatório.

Repare: cada função faz **uma coisa** e **devolve** o resultado. Dá para testar cada uma separada, e é exatamente o que a verificação faz.

## Um passo de cada vez

Não tente escrever tudo de uma vez. Faça a ‹ler_gastos›, rode, veja o ‹print› dos gastos; só depois passe para a próxima. Se travar, volte às aulas: limpar texto (aula 9), contar com dicionário (aula 8), achar o maior (aula 7).
`,
ex:{mode:"py",
enun:R`
Complete as três funções. A verificação testa cada uma com estes dados **e com outros dados que você não vê** (por isso, nada de escrever os resultados na mão).

O relatório esperado para os dados do exercício:

~~~txt
mercado: R$ 287.20
transporte: R$ 25.00
lazer: R$ 60.00
Total do mês: R$ 372.20
Maior gasto: mercado, R$ 152.30 em 2026-12-01
~~~
`,
start:R`dados = """
2026-12-01; mercado ; 152,30
2026-12-01;transporte;12,50
2026-12-03;Mercado;89,90
2026-12-05;lazer;60
2026-12-07; transporte ;12,50

2026-12-08;mercado;45,00
"""


def ler_gastos(texto):
    gastos = []
    # para cada linha do texto (texto.split("\n")):
    #   pule as linhas vazias
    #   separe por ";" e limpe cada parte
    #   monte o dicionário e dê append em gastos
    return gastos


def total_por_categoria(gastos):
    totais = {}
    # some o valor de cada gasto na sua categoria
    return totais


def maior_gasto(gastos):
    maior = None
    # percorra os gastos guardando o de maior valor
    return maior


# ----- relatório (já pronto) -----
gastos = ler_gastos(dados)
print(gastos)
totais = total_por_categoria(gastos)
for categoria, total in totais.items():
    print(f"{categoria}: R$ {total:.2f}")
print(f"Total do mês: R$ {sum(totais.values()):.2f}")
m = maior_gasto(gastos)
if m:
    print(f"Maior gasto: {m['categoria']}, R$ {m['valor']:.2f} em {m['data']}")
`,
check:R`g = ler_gastos(dados)
assert isinstance(g, list), "ler_gastos precisa devolver uma lista."
assert len(g) == 6, f"ler_gastos deveria devolver 6 gastos, mas devolveu {len(g)}." + (" Pule as linhas vazias: if linha.strip() == \"\": continue (ou um if que só processa linhas com conteúdo)." if len(g) > 6 else "")
assert isinstance(g[0], dict), "Cada gasto deve ser um dicionário, como {\"data\": ..., \"categoria\": ..., \"valor\": ...}."
falta = [k for k in ("data", "categoria", "valor") if k not in g[0]]
assert not falta, f"O dicionário de cada gasto precisa das chaves data, categoria e valor. Faltam: {falta}."
assert g[0]["data"] == "2026-12-01", f"A data do primeiro gasto saiu «{g[0]['data']}». Use .strip()."
assert g[0]["categoria"] == "mercado", f"A categoria do primeiro gasto saiu «{g[0]['categoria']}», mas deveria ser «mercado»: use .strip().lower()."
assert g[2]["categoria"] == "mercado", f"«Mercado» (com M maiúsculo) deveria virar «mercado», mas saiu «{g[2]['categoria']}». Use .lower()."
assert isinstance(g[0]["valor"], float) and abs(g[0]["valor"] - 152.3) < 0.001, f"O valor do primeiro gasto deveria ser o número 152.3, mas é {g[0]['valor']!r}. Troque a vírgula por ponto e use float()."
outro = "2026-11-02;Farmácia;30,00\n\n2026-11-03; farmácia ;20,5\n2026-11-04;MERCADO;100\n"
g2 = ler_gastos(outro)
assert len(g2) == 3, f"Com outros dados (3 gastos e uma linha vazia), ler_gastos devolveu {len(g2)} itens. Não deixe nada fixo no código."
t = total_por_categoria(g)
assert isinstance(t, dict) and t, "total_por_categoria precisa devolver um dicionário com os totais."
assert set(t) == {"mercado", "transporte", "lazer"}, f"As categorias deveriam ser mercado, transporte e lazer, mas vieram {sorted(t)}."
assert abs(t["mercado"] - 287.2) < 0.01 and abs(t["transporte"] - 25) < 0.01 and abs(t["lazer"] - 60) < 0.01, f"Os totais deveriam ser mercado 287.20, transporte 25.00 e lazer 60.00, mas vieram {t}."
t2 = total_por_categoria(g2)
assert abs(t2.get("farmácia", 0) - 50.5) < 0.01, f"Com outros dados, farmácia deveria somar 50.50, mas veio {t2}."
m1 = maior_gasto(g)
assert isinstance(m1, dict), "maior_gasto precisa devolver o dicionário do gasto (não só o valor)."
assert abs(m1["valor"] - 152.3) < 0.001, f"O maior gasto deveria ser o de 152.30, mas veio {m1}."
m2 = maior_gasto(g2)
assert m2 and abs(m2["valor"] - 100) < 0.001, f"Com outros dados, o maior gasto deveria ser o de 100.00, mas veio {m2}."
assert "Maior gasto: mercado, R$ 152.30 em 2026-12-01" in _saida, "As funções estão certas. Deixe o relatório do final como estava."
`,
sol:R`dados = """
2026-12-01; mercado ; 152,30
2026-12-01;transporte;12,50
2026-12-03;Mercado;89,90
2026-12-05;lazer;60
2026-12-07; transporte ;12,50

2026-12-08;mercado;45,00
"""


def ler_gastos(texto):
    gastos = []
    for linha in texto.split("\n"):
        if linha.strip() == "":
            continue
        data, categoria, valor = linha.split(";")
        gastos.append({
            "data": data.strip(),
            "categoria": categoria.strip().lower(),
            "valor": float(valor.strip().replace(",", ".")),
        })
    return gastos


def total_por_categoria(gastos):
    totais = {}
    for g in gastos:
        cat = g["categoria"]
        totais[cat] = totais.get(cat, 0) + g["valor"]
    return totais


def maior_gasto(gastos):
    maior = None
    for g in gastos:
        if maior is None or g["valor"] > maior["valor"]:
            maior = g
    return maior


# ----- relatório (já pronto) -----
gastos = ler_gastos(dados)
print(gastos)
totais = total_por_categoria(gastos)
for categoria, total in totais.items():
    print(f"{categoria}: R$ {total:.2f}")
print(f"Total do mês: R$ {sum(totais.values()):.2f}")
m = maior_gasto(gastos)
if m:
    print(f"Maior gasto: {m['categoria']}, R$ {m['valor']:.2f} em {m['data']}")
`,
dica:R`Em ‹ler_gastos›: ‹for linha in texto.split("\n"):›, pule com ‹if linha.strip() == "": continue›, depois ‹data, categoria, valor = linha.split(";")› e monte o dicionário limpando cada parte. Em ‹total_por_categoria›: ‹totais[cat] = totais.get(cat, 0) + g["valor"]›. Em ‹maior_gasto›: ‹if maior is None or g["valor"] > maior["valor"]: maior = g›.`,
parabens:"Você escreveu um programa completo, com funções testáveis. Agora está pronto para o módulo Python do zero."},
q:[
["Por que dividir o programa em funções que devolvem valores?",["Porque o Python só deixa usar ‹for› dentro de funções","Porque função que só usa ‹print› roda mais devagar","Para não precisar de variáveis","Cada parte pode ser testada e corrigida separadamente"],3,"Foi o que a verificação fez: testou cada função com dados diferentes."],
["A verificação usou dados que você não via. Por quê?",["Para garantir que o código resolve o problema em geral, e não só decorou a resposta destes dados","Porque os dados do enunciado tinham erros","Para o exercício rodar mais rápido","Para testar se o código usa ‹print›"],0,"Programa bom funciona para qualquer entrada do mesmo formato."],
["Para que serve o ‹continue› dentro de um for?",["Sair do for de vez","Repetir a volta atual com o mesmo item","Voltar ao primeiro item da lista","Pular o resto desta volta e ir para o próximo item"],3,"Já o ‹break› sai do for inteiro."]
],
faca:["Salvar a solução como ‹gastos.py› numa pasta sua e rodar no terminal com ‹python gastos.py›","Trocar o texto fixo por um arquivo: criar ‹gastos.txt› com as linhas e ler com ‹texto = open(\"gastos.txt\", encoding=\"utf-8\").read()›","Acrescentar um limite por categoria (por exemplo, mercado até R$ 250) e mostrar um aviso quando passar"]}
]});
}
