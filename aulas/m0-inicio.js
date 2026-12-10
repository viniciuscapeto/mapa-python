{
const R=String.raw;
const A=window.AULAS=window.AULAS||[];
const LOJA=R`import sqlite3 as _sq
_db = _sq.connect(":memory:")
_db.executescript("""
CREATE TABLE clientes(id INTEGER PRIMARY KEY, nome TEXT, cidade TEXT, uf TEXT);
INSERT INTO clientes VALUES (1,'Ana Lima','Volta Redonda','RJ'),(2,'Bruno Reis','Barra Mansa','RJ'),
 (3,'Carla Dias','São Paulo','SP'),(4,'Davi Souza','Resende','RJ'),(5,'Eva Nunes','Belo Horizonte','MG');
CREATE TABLE pedidos(id INTEGER PRIMARY KEY, cliente_id INTEGER, data TEXT, valor REAL, status TEXT);
INSERT INTO pedidos VALUES (1,1,'2026-11-03',250.0,'pago'),(2,1,'2026-11-20',90.0,'pago'),
 (3,2,'2026-11-21',430.0,'cancelado'),(4,3,'2026-11-25',1200.0,'pago'),(5,3,'2026-12-01',75.5,'aberto'),
 (6,4,'2026-12-02',310.0,'pago'),(7,1,'2026-12-02',55.0,'aberto'),(8,3,'2026-12-03',640.0,'pago');
""")
`;

A.push({
id:"in",t:"Comece aqui",c:"var(--ink)",fase:"Antes de tudo",
aulas:[

{id:"in-1",t:"Como estudar nesta plataforma",min:15,st:["python"],
body:R`
Bem-vindo. Esta plataforma leva você do zero até o nível de um **engenheiro de dados júnior**: alguém que tira dados dos sistemas, organiza, garante que estão certos e entrega para quem analisa. Antes de começar, três minutos sobre como ela funciona.

## O caminho

> **Nunca programou nada?** Antes do Python, faça o módulo **Lógica de programação do zero**, logo depois do SQL do zero. Ele vai devagar e não supõe nenhum conhecimento.

1. **Comece aqui** e **SQL do zero**: a base. Se você já trabalha com banco de dados, pode passar rápido.
2. **Python do zero**, **pandas**, **Python com banco**, **automação** e **telas**: é o Roteiro de 4 semanas do mapa.
3. Os módulos marcados como **Trilha · fase 2 a 6**: SQL analítico, modelagem, pipelines, lakehouse, ferramentas, nuvem e carreira.

Faça na ordem. Cada aula usa o que veio antes.

## Como é cada aula

- **Explicação** curta, com exemplos. Os blocos com **▶ Rodar** executam Python e SQL de verdade, aqui no navegador. Rode todos e tente prever o resultado antes de apertar.
- **Pratique**: um exercício com editor. **▶ Rodar** mostra o que o seu código faz; **✓ Verificar** confere se está certo e diz o que falta. Só abra a solução depois de tentar de verdade.
- **Fixação**: perguntas rápidas.
- **No seu PC**: em alguns assuntos (Git, Docker, nuvem) o navegador não basta. A lista diz o que fazer na sua máquina.

## O que esta plataforma não faz por você

Ninguém aprende programação só lendo. O que fixa é **errar, ler o erro e corrigir**. Por isso:

- erre à vontade nos exercícios: o erro aparece explicado em português;
- a partir do Roteiro, faça cada mini-projeto **no seu computador** (Python instalado, VS Code), não só aqui. No fim do Roteiro, o módulo **Projeto-guia** leva você, passo a passo, a construir um projeto completo na sua máquina. **Esta plataforma é um guia**: quanto mais você praticar fora dela, com as ferramentas de verdade, mais vai aprender;
- quando travar mais de 30 minutos, peça ajuda (um colega, um fórum, o Claude) e anote a resposta.

## Ritmo

Uma hora por dia rende mais que sete no domingo. Na seção **Carreira** do mapa você escolhe o ritmo, registra os dias estudados e usa o timer de foco. Ao concluir uma aula, um botão soma os minutos dela no registro do dia.

Vamos ao primeiro código. O ‹print› mostra um texto na tela:

~~~py
print("Olá, mundo dos dados!")
print(2 + 3)
~~~
`,
ex:{mode:"py",
enun:R`
Seu primeiro exercício. Crie uma variável ‹nome› com o seu nome (entre aspas) e imprima a frase **exatamente** assim, trocando pelo seu nome:

~~~txt
Olá, SEU_NOME! Vamos aprender dados.
~~~

Escreva o código, aperte **▶ Rodar** para ver o resultado e depois **✓ Verificar**.
`,
start:R`nome = ""

print("Olá, " + nome + "! Vamos aprender dados.")
`,
check:R`assert isinstance(nome, str) and nome.strip(), "Coloque o seu nome entre as aspas: nome = \"Maria\"."
assert f"Olá, {nome}! Vamos aprender dados." in _saida, f"A saída deveria ser: Olá, {nome}! Vamos aprender dados."
`,
sol:R`nome = "Maria"

print("Olá, " + nome + "! Vamos aprender dados.")
`,
dica:R`Escreva seu nome entre as aspas da primeira linha: ‹nome = "Maria"›. A segunda linha já monta a frase.`},
q:[
["Qual a melhor forma de usar os exercícios?",["Ler a solução antes e depois reescrever de memória","Ler enunciado e solução sem rodar, para ganhar tempo","Tentar, errar, ler o erro e corrigir antes de ver a solução","Pular os fáceis e fazer só os difíceis"],2,"O erro explicado é o que ensina. Reescrever de memória treina cópia, não raciocínio."],
["Para que serve o ▶ Rodar dos exemplos?",["Executar o código de verdade e ver o resultado","Marcar a aula como concluída","Mostrar a resposta do exercício","Corrigir o código e apontar o erro"],0,"Tente prever o resultado antes de rodar. Ele só executa: se houver erro, quem lê e corrige é você."],
["O que fazer além das aulas a partir do Roteiro?",["Refazer as aulas até decorar os comandos","Ler a documentação inteira antes de praticar","Seguir só no navegador, que já simula tudo","Repetir os mini-projetos no seu computador"],3,"Ambiente real (instalação, pastas, venv, erros de caminho) ensina o que o navegador não mostra."]
]},

{id:"in-2",t:"Dados, bancos e a engenharia de dados",min:15,
body:R`
## Dado, tabela e banco

Uma empresa gera dados o tempo todo: cada venda, cada pedido, cada medição de um sensor. Esses dados ficam guardados em **tabelas**: linhas e colunas, como uma planilha bem organizada. Cada linha é um registro (um pedido); cada coluna, uma informação dele (data, valor, cliente).

Um **banco de dados** guarda muitas tabelas com segurança, para muitos usuários ao mesmo tempo. Os mais comuns nas empresas: **SQL Server**, **Oracle**, **PostgreSQL** e **MySQL**. Para conversar com eles, existe uma linguagem: o **SQL**.

## Os sistemas e a análise

Os sistemas (ERP, sistema de produção, loja virtual) gravam dados para **funcionar**: registrar um pedido rápido, um de cada vez. Mas a diretoria quer perguntas diferentes: "quanto vendemos por região nos últimos 12 meses?". Rodar isso direto no banco do sistema deixa o sistema lento, e os dados estão espalhados em vários bancos.

É aí que entra a **engenharia de dados**:

1. **extrair** os dados dos sistemas, sem atrapalhar;
2. **organizar** num lugar feito para análise (um *data warehouse* ou *data lake*);
3. **limpar e testar**, para que os números estejam certos;
4. **automatizar** tudo, todos os dias, sem ninguém apertar botão;
5. **entregar** para quem analisa: painéis, relatórios, cientistas de dados.

## As ferramentas, em uma frase cada

| Ferramenta | Para quê |
| **SQL** | consultar e transformar dados nos bancos |
| **Python** | automatizar, ligar sistemas, tratar dados (com pandas) |
| **Git** | guardar o histórico do código e trabalhar em equipe |
| **Airflow** | agendar e orquestrar os pipelines |
| **dbt** | transformar dados com SQL organizado como software |
| **Parquet, Iceberg, Spark, Trino** | guardar e processar grandes volumes |
| **Docker, nuvem** | rodar tudo isso em qualquer lugar |

Parece muito, e é: por isso a trilha é longa e vai uma coisa de cada vez. A boa notícia é que **SQL e Python** são 80% do dia a dia. São os próximos módulos.

## Quem trabalha com dados

- **engenheiro de dados**: constrói e mantém os caminhos dos dados (o foco desta plataforma);
- **analista de dados**: responde perguntas de negócio com SQL e painéis;
- **cientista de dados**: cria modelos estatísticos e de machine learning;
- **DBA**: cuida dos bancos (desempenho, backup, segurança). Muitos engenheiros de dados vieram daqui.
`,
ex:{mode:"py",
enun:R`
Ainda sem programar: só textos entre aspas. O dicionário ‹etapas› liga cada tarefa do dia a dia a uma das 5 etapas da engenharia de dados que você acabou de ver. Troque cada ‹"?"› por uma destas palavras, escrita exatamente assim: ‹"extrair"›, ‹"organizar"›, ‹"limpar"›, ‹"automatizar"› ou ‹"entregar"›.

Aperte **▶ Rodar** para ver o que você escolheu e **✓ Verificar** para conferir.
`,
start:R`etapas = {
    "copiar os pedidos do ERP para outro lugar, sem deixar o ERP lento": "?",
    "juntar os dados de vendas e de estoque num data warehouse": "?",
    "tirar pedidos duplicados e conferir se nenhum valor está negativo": "?",
    "fazer tudo isso rodar sozinho, todo dia às 6h": "?",
    "publicar o painel de vendas por região para a diretoria": "?",
}
for tarefa, etapa in etapas.items():
    print(etapa.ljust(12), "<-", tarefa)
`,
check:R`certo = ["extrair", "organizar", "limpar", "automatizar", "entregar"]
validas = set(certo)
valores = list(etapas.values())
assert len(valores) == 5, "Não apague nenhuma linha do dicionário: são 5 tarefas."
for v in valores:
    assert v in validas, f"'{v}' não é uma das 5 palavras. Use exatamente: extrair, organizar, limpar, automatizar ou entregar (minúsculas, entre aspas)."
for i, (tarefa, v) in enumerate(etapas.items()):
    assert v == certo[i], f"Releia: \"{tarefa}\" não é '{v}'. Pense em qual passo da lista (1 a 5) ela é."
`,
sol:R`etapas = {
    "copiar os pedidos do ERP para outro lugar, sem deixar o ERP lento": "extrair",
    "juntar os dados de vendas e de estoque num data warehouse": "organizar",
    "tirar pedidos duplicados e conferir se nenhum valor está negativo": "limpar",
    "fazer tudo isso rodar sozinho, todo dia às 6h": "automatizar",
    "publicar o painel de vendas por região para a diretoria": "entregar",
}
for tarefa, etapa in etapas.items():
    print(etapa.ljust(12), "<-", tarefa)
`,
dica:R`Siga a lista numerada da aula, na ordem: tirar dos sistemas (extrair), pôr num lugar feito para análise (organizar), deixar os números certos (limpar), rodar sem ninguém (automatizar) e mostrar para quem analisa (entregar). As tarefas estão na mesma ordem.`},
q:[
["O que é uma linha numa tabela?",["Um campo, como o status do pedido","O nome de uma informação, como 'valor'","Um registro, como um pedido","A chave que identifica a tabela"],2,"Cada linha é um registro; cada coluna (campo), uma informação dele."],
["Por que não rodar análises pesadas direto no banco do sistema?",["Os dados do sistema estão sempre desatualizados","Banco transacional não aceita JOIN entre muitas tabelas","Só o DBA tem permissão de fazer SELECT lá","Deixa o sistema lento e os dados estão espalhados"],3,"O dado do sistema é o mais atual; o problema é concorrer com a operação do dia a dia e juntar fontes diferentes. Por isso os dados são copiados e organizados para análise."],
["Quais são as duas ferramentas mais usadas no dia a dia de dados?",["Python e Spark","Spark e Airflow","SQL e Python","Docker e Kafka"],2,"O resto da trilha se apoia nas duas. Spark, Airflow, Docker e Kafka vêm depois e dependem delas."]
]},

{id:"in-3",t:"Ler o erro: o seu melhor professor",min:20,st:["python"],
body:R`
Todo programador passa o dia vendo erros. A diferença entre quem trava e quem resolve é **ler o erro com calma**: o Python diz o que aconteceu, onde, e muitas vezes como corrigir.

## A anatomia de um erro

~~~py
precos = [10.0, 25.5, 8.0]
total = 0
for p in precos:
    totl = total + p
print(total / len(precoss))
~~~

Leia **de baixo para cima**:

1. **a última linha** diz o tipo e a mensagem: ‹NameError: name 'precoss' is not defined. Did you mean: 'precos'?› (o Python até sugere a correção);
2. **logo acima**, a linha do seu código onde o erro aconteceu;
3. o resto (quando há) é o caminho até ali: funções que chamaram funções.

Repare que o código tem **outro** bug que não deu erro nenhum: ‹totl› no lugar de ‹total›. O programa roda, mas a soma fica 0. Esses são os piores, e é por isso que os exercícios têm o **✓ Verificar**: ele confere o resultado, não só se rodou.

## Os erros que você mais vai ver

| Erro | O que quer dizer | Exemplo |
| ‹NameError› | nome que não existe (quase sempre, erro de digitação) | ‹totl›, ‹Print› |
| ‹SyntaxError› | o Python nem conseguiu ler: falta ‹:›, parêntese ou aspas | ‹if x > 1› sem ‹:› |
| ‹IndentationError› | recuo (espaços no começo) errado | corpo do ‹for› sem recuo |
| ‹TypeError› | operação com o tipo errado | ‹"Total: " + 10› |
| ‹IndexError› | posição que não existe numa lista | ‹lista[3]› numa lista de 3 itens |
| ‹KeyError› | chave que não existe num dicionário | ‹d["Nome"]› quando a chave é ‹"nome"› |
| ‹ValueError› | o tipo certo, mas um valor que não serve | ‹int("abc")› |
| ‹FileNotFoundError› | arquivo não achado (caminho errado, ou rodou da pasta errada) | ‹open("dados.csv")› |

~~~py
nomes = ["Ana", "Bia", "Caio"]
print(len(nomes))
print(nomes[0], nomes[2])
print(nomes[3])
~~~

As posições começam em **0**: numa lista de 3 itens, a última é a ‹2›. O "um a mais" é um dos bugs mais comuns da programação.

## Um roteiro para qualquer erro

1. Leia a **última linha**. Qual o tipo? O que a mensagem diz?
2. Vá até a **linha indicada**. O problema costuma estar nela ou na de cima.
3. Se não entender a mensagem, **copie e pesquise** (ou pergunte ao Claude), colando o erro inteiro e o trecho do código.
4. Corrija **uma coisa por vez** e rode de novo.

> 💡 Use ‹print› para ver o que está acontecendo: ‹print("total agora:", total)› dentro do laço mostra se a conta está andando.
`,
ex:{mode:"py",
enun:R`
Três funções pequenas, cada uma com **um bug**. A função ‹tenta› (já escrita) roda cada uma e, se der erro, mostra o tipo e a mensagem, sem parar o programa. Aperte **▶ Rodar**, leia os três erros e corrija as funções:

- ‹soma_precos(precos)›: devolve a soma dos preços;
- ‹frase_total(total)›: devolve ‹"Total: 43.5"› para ‹43.5›;
- ‹ultimo_nome(nomes)›: devolve o último nome da lista.

Não mexa na ‹tenta›.
`,
start:R`def tenta(funcao, *args):
    try:
        resultado = funcao(*args)
        print("ok:", funcao.__name__, "->", resultado)
        return resultado
    except Exception as erro:
        print("ERRO em", funcao.__name__ + ":", type(erro).__name__ + ":", erro)

def soma_precos(precos):
    total = 0
    for p in precos:
        total = total + p
    return totl

def frase_total(total):
    return "Total: " + total

def ultimo_nome(nomes):
    return nomes[len(nomes)]

tenta(soma_precos, [10.0, 25.5, 8.0])
tenta(frase_total, 43.5)
tenta(ultimo_nome, ["Ana", "Bia", "Caio"])
`,
check:R`def _roda(funcao, *args):
    try:
        return funcao(*args)
    except Exception as erro:
        raise AssertionError(f"{funcao.__name__} ainda dá erro: {type(erro).__name__}: {erro}. Leia a mensagem e corrija.") from None

assert _roda(soma_precos, [10.0, 25.5, 8.0]) == 43.5, "soma_precos deveria dar 43.5."
assert _roda(soma_precos, []) == 0, "Lista vazia soma 0."
assert _roda(frase_total, 43.5) == "Total: 43.5", "frase_total(43.5) deveria ser 'Total: 43.5'. Junte o texto com str(total) ou use uma f-string."
assert _roda(ultimo_nome, ["Ana", "Bia", "Caio"]) == "Caio", "ultimo_nome deveria devolver 'Caio'. A última posição é len(nomes) - 1 (ou nomes[-1])."
assert _roda(ultimo_nome, ["Zé"]) == "Zé", "Com um nome só, ele é o último."
`,
sol:R`def tenta(funcao, *args):
    try:
        resultado = funcao(*args)
        print("ok:", funcao.__name__, "->", resultado)
        return resultado
    except Exception as erro:
        print("ERRO em", funcao.__name__ + ":", type(erro).__name__ + ":", erro)

def soma_precos(precos):
    total = 0
    for p in precos:
        total = total + p
    return total

def frase_total(total):
    return "Total: " + str(total)

def ultimo_nome(nomes):
    return nomes[len(nomes) - 1]

tenta(soma_precos, [10.0, 25.5, 8.0])
tenta(frase_total, 43.5)
tenta(ultimo_nome, ["Ana", "Bia", "Caio"])
`,
dica:R`Leia a mensagem de cada ERRO: ‹NameError: name 'totl'...› (o nome certo é ‹total›); ‹TypeError: can only concatenate str (not "float") to str› (converta com ‹str(total)›); ‹IndexError: list index out of range› (a última posição é ‹len(nomes) - 1›).`},
q:[
["Onde começar a ler um erro do Python?",["Pela primeira linha","Pela última linha, com o tipo e a mensagem","Pelo meio, onde aparece o arquivo","Tanto faz, é tudo igual"],1,"A última linha diz o tipo e a mensagem; logo acima vem a linha do seu código."],
["‹print(\"Total: \" + 10)› dá qual erro?",["NameError","ValueError","TypeError","SyntaxError"],2,"Juntar texto com número é operação com o tipo errado. Use ‹str(10)› ou f-string."],
["O programa rodou sem erro, mas o resultado está errado. E agora?",["Está certo: se não deu erro, funciona","Use ‹print› para ver os valores no caminho e compare com o esperado","Rode de novo até mudar","Apague e escreva tudo de novo"],1,"Bug sem erro é o mais traiçoeiro: só aparece conferindo o resultado."]
]},

{id:"in-4",t:"Montar o seu ambiente: Python, VS Code e terminal",min:25,st:["python"],
prep:R`from pathlib import Path
Path("projeto/dados").mkdir(parents=True, exist_ok=True)
Path("projeto/dados/vendas_2026-12-01.csv").write_text("produto,valor\nCaneta,3.5\nCaderno,22.0\n", encoding="utf-8")
Path("projeto/dados/vendas_2026-12-02.csv").write_text("produto,valor\nLápis,2.0\nMochila,149.9\nRégua,4.5\n", encoding="utf-8")
Path("projeto/dados/leia-me.txt").write_text("arquivos de vendas, um por dia\n", encoding="utf-8")
`,
body:R`
Aqui no navegador tudo já vem pronto. Para trabalhar de verdade, e para os projetos-guia, você vai precisar do Python no seu computador. É uma tarde de preparo, uma vez só.

## 1. Instalar o Python

- **Windows**: baixe em python.org (versão 3.13 ou mais nova) e, na primeira tela do instalador, marque **"Add python.exe to PATH"**. Ou, no terminal: ‹winget install Python.Python.3.13›. No Windows, o comando costuma ser ‹py›.
- **Mac**: ‹brew install python› (com o Homebrew) ou o instalador do python.org.
- **Linux**: o Python já vem; instale o ‹python3-venv› pelo gerenciador de pacotes.

Confira no terminal:

~~~bash
python --version      # ou: py --version (Windows) / python3 --version (Mac e Linux)
~~~

## 2. O editor: VS Code

Instale o **VS Code** e a extensão **Python** (da Microsoft). Ela mostra os erros enquanto você digita, completa nomes e roda o arquivo com um botão. Abra sempre a **pasta do projeto** (‹File → Open Folder›), não um arquivo solto.

## 3. O terminal, em cinco comandos

| Comando | O que faz |
| ‹cd pasta› | entra na pasta (‹cd ..› volta uma) |
| ‹ls› (Mac, Linux, PowerShell) ou ‹dir› (cmd) | lista o que tem na pasta |
| ‹python script.py› | roda um arquivo Python |
| ‹python -m pip install pandas› | instala uma biblioteca |
| seta para cima | repete o comando anterior |

No VS Code, o terminal abre com ‹Ctrl+'›, já na pasta do projeto.

## 4. Um ambiente virtual por projeto

Cada projeto guarda as **suas** bibliotecas numa pasta ‹.venv›. Assim, o pandas de um projeto não briga com o de outro:

~~~bash
python -m venv .venv
.venv\Scripts\activate          # Windows
source .venv/bin/activate       # Mac e Linux
python -m pip install pandas
python -m pip freeze > requirements.txt   # anota as versões, para outra pessoa (ou o CI) instalar igual
~~~

Com o ambiente ativo, o terminal mostra ‹(.venv)› no começo da linha. O VS Code pergunta se quer usá-lo: diga que sim.

## 5. Caminhos de arquivo: o erro número 1 no PC

Um caminho como ‹"dados/vendas.csv"› é **relativo**: ele parte da pasta de onde você **rodou** o comando, e não da pasta onde o script está. Rodar ‹python projeto/relatorio.py› de fora da pasta ‹projeto› dá ‹FileNotFoundError›. O ‹pathlib› ajuda a montar e conferir caminhos:

~~~py
from pathlib import Path

print("estou em:", Path.cwd())
pasta = Path("projeto") / "dados"          # o / junta pedaços de caminho, em qualquer sistema
print(pasta.exists())
for arq in sorted(pasta.glob("*.csv")):    # só os .csv
    print(arq.name, len(arq.read_text(encoding="utf-8").splitlines()), "linhas")
~~~

> 💡 No script, ‹Path(__file__).parent› é a pasta do próprio script. ‹Path(__file__).parent / "dados"› funciona de onde quer que você rode.
`,
ex:{mode:"py",
enun:R`
A pasta ‹projeto/dados› já existe aqui, com dois CSVs de vendas (um por dia) e um ‹leia-me.txt›. Usando ‹pathlib›:

1. ‹pasta›: o caminho ‹projeto/dados›, montado com ‹/›;
2. ‹arquivos›: a lista dos **nomes** (só o nome, como ‹"vendas_2026-12-01.csv"›) dos ‹.csv› da pasta, em ordem alfabética;
3. ‹linhas_de_venda›: o total de linhas de venda somando todos os CSVs, **sem contar o cabeçalho** de cada um.
`,
start:R`from pathlib import Path

pasta = Path("dados")          # TODO: o caminho está errado
arquivos = []                  # TODO: nomes dos .csv, em ordem
linhas_de_venda = 0            # TODO: some as linhas sem o cabeçalho

print(pasta, pasta.exists())
print(arquivos, linhas_de_venda)
`,
check:R`from pathlib import Path
assert isinstance(pasta, Path) and pasta.as_posix() == "projeto/dados", f"pasta deveria ser Path('projeto') / 'dados'; veio {pasta!r}."
assert pasta.exists(), "pasta não existe: confira o caminho."
assert arquivos == ["vendas_2026-12-01.csv", "vendas_2026-12-02.csv"], f"arquivos deveria ter os nomes dos 2 CSVs, em ordem (sem o leia-me.txt); veio {arquivos}."
assert linhas_de_venda == 5, f"São 2 + 3 linhas de venda (sem os cabeçalhos); veio {linhas_de_venda}."
`,
sol:R`from pathlib import Path

pasta = Path("projeto") / "dados"
arquivos = sorted(arq.name for arq in pasta.glob("*.csv"))
linhas_de_venda = 0
for nome in arquivos:
    linhas = (pasta / nome).read_text(encoding="utf-8").splitlines()
    linhas_de_venda += len(linhas) - 1

print(pasta, pasta.exists())
print(arquivos, linhas_de_venda)
`,
dica:R`‹Path("projeto") / "dados"›; os nomes: ‹sorted(arq.name for arq in pasta.glob("*.csv"))›; para cada arquivo, ‹len((pasta / nome).read_text(encoding="utf-8").splitlines()) - 1›.`},
faca:[
"Instalar o Python e conferir com ‹python --version› (ou ‹py --version›)",
"Instalar o VS Code e a extensão Python, e abrir uma pasta ‹estudos›",
"Criar um ‹.venv›, ativar e instalar o pandas",
"Criar ‹ola.py› com um ‹print›, rodar pelo terminal e pelo botão ▶ do VS Code",
"Rodar o script de fora da pasta, ver o FileNotFoundError e corrigir com ‹Path(__file__).parent›"
],
q:[
["Para que serve o ‹.venv›?",["Para o Python rodar mais rápido","Para cada projeto ter as próprias bibliotecas, sem brigar com as de outro","Para guardar senhas do projeto","É obrigatório para o VS Code abrir arquivos .py"],1,"E o ‹requirements.txt› anota as versões, para instalar igual em outra máquina."],
["‹open(\"dados/vendas.csv\")› dá FileNotFoundError, mas o arquivo existe. Causa provável?",["O arquivo está corrompido","Falta instalar o pandas","O script foi rodado de outra pasta: o caminho relativo parte da pasta atual","O Python não lê CSV sem o pandas"],2,"Confira com ‹Path.cwd()›, ou monte o caminho a partir de ‹Path(__file__).parent›."],
["No Windows, o que marcar no instalador do Python?",["Install for all users","Add python.exe to PATH","Disable path length limit","Nada: o padrão já serve"],1,"Sem isso, o terminal não acha o comando ‹python›."]
]}
]});

A.push({
id:"sb",t:"SQL do zero",c:"#ffd166",fase:"Antes do Roteiro",prep:LOJA,
aulas:[

{id:"sb-1",t:"SELECT: perguntando ao banco",min:25,
body:R`
SQL é a linguagem dos bancos de dados. A frase mais usada é o ‹SELECT›: "me mostre estas colunas, desta tabela". Nesta aula existem duas tabelas de uma loja: ‹clientes› e ‹pedidos›. Rode:

~~~sql
SELECT * FROM clientes
~~~

O ‹*› quer dizer "todas as colunas". Na prática, escolha só as que precisa:

~~~sql
SELECT nome, cidade FROM clientes
~~~

## WHERE: filtrar linhas

~~~sql
SELECT id, data, valor, status
FROM pedidos
WHERE status = 'pago'
~~~

Texto vai entre **aspas simples**; número, sem aspas. Comparações: ‹=›, ‹<>› (diferente), ‹>›, ‹>=›, ‹<›, ‹<=›. Para juntar condições: ‹AND› (as duas), ‹OR› (pelo menos uma), ‹NOT›.

~~~sql
SELECT id, valor, status
FROM pedidos
WHERE status = 'pago' AND valor > 200
~~~

## Atalhos de filtro

~~~sql
SELECT nome, uf FROM clientes WHERE uf IN ('SP', 'MG')
~~~

~~~sql
SELECT id, data, valor FROM pedidos WHERE data BETWEEN '2026-11-01' AND '2026-11-30'
~~~

~~~sql
SELECT nome FROM clientes WHERE nome LIKE 'Ca%'
~~~

No ‹LIKE›, ‹%› significa "qualquer coisa": ‹'Ca%'› começa com Ca; ‹'%Dias'› termina com Dias.

## ORDER BY e LIMIT: ordenar e cortar

~~~sql
SELECT id, valor
FROM pedidos
ORDER BY valor DESC
LIMIT 3
~~~

‹DESC› é do maior para o menor; ‹ASC› (o padrão), do menor para o maior. ‹LIMIT 3› traz só as 3 primeiras linhas. No SQL Server se escreve ‹SELECT TOP 3 ...›, e no Oracle ‹FETCH FIRST 3 ROWS ONLY›.

> A ordem das partes é fixa: ‹SELECT› → ‹FROM› → ‹WHERE› → ‹ORDER BY› → ‹LIMIT›. Trocar a ordem dá erro de sintaxe.
`,
ex:{mode:"sql",ordem:true,
enun:R`
Liste os pedidos com status ‹pago› e valor **maior ou igual a 100**, mostrando as colunas ‹id› e ‹valor›, do **maior valor para o menor**.
`,
start:R`SELECT ...
FROM pedidos
`,
sol:R`SELECT id, valor
FROM pedidos
WHERE status = 'pago' AND valor >= 100
ORDER BY valor DESC
`,
dica:R`‹WHERE status = 'pago' AND valor >= 100› e ‹ORDER BY valor DESC›. Lembre das aspas simples em ‹'pago'›.`},
q:[
["O que ‹SELECT *› traz?",["Só as colunas da chave primária","As colunas de todas as tabelas do banco","Todas as colunas","Só as colunas sem valores nulos"],2,"O ‹*› significa todas as colunas da tabela do FROM. Em consultas de verdade, prefira listar as colunas."],
["Como escrever texto numa condição SQL?",["Entre aspas simples: 'pago'","Entre aspas duplas: \"pago\"","Sem aspas: pago","Entre colchetes: [pago]"],0,"Aspas duplas e colchetes, em muitos bancos, são para nomes de coluna; sem aspas, pago também vira nome de coluna."],
["Qual a ordem correta?",["FROM, SELECT, WHERE","SELECT, WHERE, FROM","ORDER BY, SELECT, FROM","SELECT, FROM, WHERE, ORDER BY"],3,"A ordem das cláusulas é fixa."]
]},

{id:"sb-2",t:"Contar e somar: funções e GROUP BY",min:25,
body:R`
## Funções de agregação

Elas resumem várias linhas num número:

~~~sql
SELECT COUNT(*) AS pedidos,
       SUM(valor) AS total,
       AVG(valor) AS media,
       MIN(valor) AS menor,
       MAX(valor) AS maior
FROM pedidos
~~~

O ‹AS› dá nome à coluna do resultado (um apelido).

## GROUP BY: um resumo por grupo

"Quanto vendemos **por status**?" Agrupe pela coluna e aplique as funções em cada grupo:

~~~sql
SELECT status, COUNT(*) AS qtd, SUM(valor) AS total
FROM pedidos
GROUP BY status
~~~

Regra de ouro: toda coluna do ‹SELECT› que não está dentro de uma função precisa estar no ‹GROUP BY›.

## HAVING: filtrar os grupos

O ‹WHERE› filtra **linhas antes** de agrupar; o ‹HAVING› filtra **grupos depois**:

~~~sql
SELECT cliente_id, COUNT(*) AS pedidos, SUM(valor) AS total
FROM pedidos
WHERE status <> 'cancelado'
GROUP BY cliente_id
HAVING COUNT(*) >= 2
~~~

Leia assim: dos pedidos não cancelados, agrupe por cliente e mostre só os clientes com 2 ou mais pedidos.

## Contas e funções de texto e data

~~~sql
SELECT id,
       valor,
       ROUND(valor * 0.9, 2) AS com_desconto,
       UPPER(status) AS status_maiusculo,
       SUBSTR(data, 1, 7) AS mes
FROM pedidos
~~~

Os nomes das funções mudam um pouco entre bancos (‹SUBSTR› no Oracle e SQLite, ‹SUBSTRING› no SQL Server), mas a ideia é a mesma.
`,
ex:{mode:"sql",
enun:R`
Monte um resumo **por mês** dos pedidos **pagos**: colunas ‹mes› (os 7 primeiros caracteres da data, como ‹2026-11›), ‹qtd› (quantidade de pedidos) e ‹total› (soma do valor).
`,
start:R`SELECT ...
FROM pedidos
`,
sol:R`SELECT SUBSTR(data, 1, 7) AS mes, COUNT(*) AS qtd, SUM(valor) AS total
FROM pedidos
WHERE status = 'pago'
GROUP BY SUBSTR(data, 1, 7)
`,
dica:R`‹SELECT SUBSTR(data, 1, 7) AS mes, COUNT(*) AS qtd, SUM(valor) AS total› com ‹WHERE status = 'pago'› e ‹GROUP BY SUBSTR(data, 1, 7)›.`},
q:[
["Qual a diferença entre WHERE e HAVING?",["WHERE filtra linhas antes de agrupar; HAVING filtra grupos depois","HAVING filtra antes de agrupar; WHERE filtra depois","Fazem o mesmo; HAVING só existe por compatibilidade","WHERE filtra colunas; HAVING, os apelidos do AS"],0,"Condição com COUNT ou SUM vai no HAVING."],
["Para que serve o ‹AS›?",["Dar um apelido à coluna no resultado","Renomear a coluna na tabela, de vez","Converter o tipo da coluna","Criar uma coluna nova na tabela"],0,"Deixa o resultado legível. A tabela não muda; converter tipo é com ‹CAST(x AS tipo)›, onde o AS tem outro papel."],
["Numa consulta com ‹GROUP BY status›, posso ter ‹SELECT status, cliente_id, COUNT(*)›?",["Não: cliente_id precisa estar no GROUP BY ou numa função","Sim: o banco pega o primeiro cliente_id de cada grupo","Sim, desde que haja um HAVING","Só se cliente_id for chave primária"],0,"Toda coluna fora de função precisa estar no GROUP BY. Alguns bancos (MySQL antigo, SQLite) aceitam e devolvem um valor qualquer do grupo, o que é pior do que dar erro."]
]},

{id:"sb-3",t:"JOIN: juntando tabelas",min:30,
body:R`
A tabela ‹pedidos› não tem o nome do cliente, só o ‹cliente_id›. O nome está em ‹clientes›. Essa separação é proposital: o nome fica guardado num lugar só (se mudar, muda uma vez). Para ver os dois juntos, use o **JOIN**, dizendo qual coluna liga uma tabela à outra:

~~~sql
SELECT p.id, p.data, p.valor, c.nome
FROM pedidos p
JOIN clientes c ON c.id = p.cliente_id
~~~

‹p› e ‹c› são apelidos das tabelas, para escrever menos. ‹c.nome› quer dizer "a coluna nome da tabela c".

## INNER e LEFT JOIN

- ‹JOIN› (ou ‹INNER JOIN›): só as linhas que têm par **nas duas** tabelas;
- ‹LEFT JOIN›: **todas** as linhas da tabela da esquerda, com as colunas da direita vazias (‹NULL›) quando não há par.

A Eva nunca comprou. Com ‹JOIN› ela some; com ‹LEFT JOIN› ela aparece:

~~~sql
SELECT c.nome, COUNT(p.id) AS pedidos
FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id
GROUP BY c.nome
ORDER BY pedidos DESC
~~~

Repare no ‹COUNT(p.id)›: conta só os pedidos que existem (o ‹COUNT(*)› contaria a linha da Eva como 1).

## Quem não tem par

Um uso clássico do LEFT JOIN: achar o que está faltando.

~~~sql
SELECT c.nome
FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id
WHERE p.id IS NULL
~~~

> Esqueceu o ‹ON›, ou ligou pela coluna errada? Cada linha de uma tabela se junta com **todas** as da outra, e o resultado explode. Se o número de linhas de um JOIN parecer grande demais, confira o ‹ON› primeiro.
`,
ex:{mode:"sql",
enun:R`
Mostre, para cada cliente que tem **pedidos pagos**, o ‹nome› e o ‹total_pago› (soma do valor dos pedidos com status ‹pago›).
`,
start:R`SELECT ...
FROM pedidos p
JOIN clientes c ON ...
`,
sol:R`SELECT c.nome, SUM(p.valor) AS total_pago
FROM pedidos p
JOIN clientes c ON c.id = p.cliente_id
WHERE p.status = 'pago'
GROUP BY c.nome
`,
dica:R`‹JOIN clientes c ON c.id = p.cliente_id›, ‹WHERE p.status = 'pago'› e ‹GROUP BY c.nome› com ‹SUM(p.valor)›.`},
q:[
["Qual JOIN mantém todas as linhas da tabela da esquerda?",["INNER JOIN","RIGHT JOIN","LEFT JOIN","NATURAL JOIN"],2,"Sem par, as colunas da direita vêm NULL. O RIGHT faz o mesmo pelo lado direito; INNER e NATURAL descartam quem não tem par."],
["Para que serve o ‹ON› no JOIN?",["Filtrar o resultado final, como um WHERE","Escolher qual tabela fica à esquerda","Dizer quais colunas ligam as duas tabelas","Indicar o índice que o banco deve usar"],2,"Sem ele (ou com ele errado), o resultado explode. No LEFT JOIN, condição no ON e no WHERE dão resultados diferentes."],
["Como achar clientes sem pedido?",["INNER JOIN e WHERE p.id IS NULL","LEFT JOIN e WHERE p.id = NULL","LEFT JOIN e WHERE p.id IS NULL","COUNT(*) = 0 no WHERE"],2,"As linhas sem par têm as colunas da direita nulas. Com INNER elas nem aparecem, ‹= NULL› nunca é verdadeiro e COUNT não vai no WHERE."]
]},

{id:"sb-4",t:"CASE, NULL, subconsulta e alterar dados",min:30,
body:R`
## CASE: regra dentro da consulta

~~~sql
SELECT id, valor,
       CASE WHEN valor >= 500 THEN 'alto'
            WHEN valor >= 100 THEN 'médio'
            ELSE 'baixo'
       END AS faixa
FROM pedidos
~~~

Vale a **primeira** condição verdadeira, de cima para baixo.

## NULL: o valor desconhecido

‹NULL› não é zero nem texto vazio: é "não se sabe". Por isso ‹= NULL› nunca é verdadeiro; use ‹IS NULL› e ‹IS NOT NULL›. E ‹COALESCE(x, 0)› troca o nulo por um valor (no SQL Server também ‹ISNULL›, no Oracle ‹NVL›).

~~~sql
SELECT c.nome, COALESCE(SUM(p.valor), 0) AS total
FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id
GROUP BY c.nome
~~~

## Subconsulta: uma consulta dentro da outra

~~~sql
SELECT nome FROM clientes
WHERE id NOT IN (SELECT cliente_id FROM pedidos)
~~~

~~~sql
SELECT id, valor FROM pedidos
WHERE valor > (SELECT AVG(valor) FROM pedidos)
~~~

## Alterar dados: INSERT, UPDATE e DELETE

Até aqui só lemos. Para gravar:

~~~sql
INSERT INTO clientes (id, nome, cidade, uf) VALUES (6, 'Fábio Melo', 'Rio de Janeiro', 'RJ')
~~~

~~~sql
UPDATE pedidos SET status = 'pago' WHERE id = 5
~~~

~~~sql
DELETE FROM pedidos WHERE status = 'cancelado'
~~~

> **Sempre** escreva o ‹WHERE› de um UPDATE ou DELETE antes de rodar, e teste antes com um SELECT usando o mesmo WHERE. ‹DELETE FROM pedidos› sem WHERE apaga a tabela inteira. Em produção, faça dentro de uma transação (‹BEGIN› ... ‹COMMIT›) para poder desfazer com ‹ROLLBACK›.

Aqui o banco é recriado a cada execução, então pode testar sem medo.

## Pronto para o resto

Com SELECT, WHERE, GROUP BY, JOIN, CASE e NULL você já lê 90% das consultas que vai encontrar. O módulo **SQL analítico** (fase 2) continua daqui, com CTEs e window functions.
`,
ex:{mode:"sql",
enun:R`
Para **cada cliente** (inclusive quem nunca comprou), mostre ‹nome›, ‹total› (soma de **todos** os pedidos, ou 0 se não tiver nenhum) e ‹perfil›: ‹'ouro'› se o total for maior ou igual a 1000, ‹'prata'› se for maior que 0, senão ‹'novo'›.
`,
start:R`SELECT c.nome,
       ...
FROM clientes c
`,
sol:R`SELECT c.nome,
       COALESCE(SUM(p.valor), 0) AS total,
       CASE WHEN COALESCE(SUM(p.valor), 0) >= 1000 THEN 'ouro'
            WHEN COALESCE(SUM(p.valor), 0) > 0 THEN 'prata'
            ELSE 'novo'
       END AS perfil
FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id
GROUP BY c.nome
`,
dica:R`‹LEFT JOIN pedidos p ON p.cliente_id = c.id› para manter a Eva; ‹COALESCE(SUM(p.valor), 0)› para o total; e um ‹CASE WHEN ... END› usando a mesma expressão.`},
q:[
["Como testar se uma coluna é nula?",["‹= NULL›","‹IS NULL›","‹== NULL›","‹= ''›"],1,"Comparar com NULL usando = nunca é verdadeiro."],
["O que acontece com ‹DELETE FROM pedidos› sem WHERE?",["Dá erro: o DELETE exige WHERE","Apaga a tabela inteira, estrutura e tudo","Pede confirmação antes de apagar","Apaga todas as linhas da tabela"],3,"A estrutura continua (apagar a tabela é DROP TABLE). Teste o WHERE com um SELECT antes."],
["No CASE, se duas condições forem verdadeiras, qual vale?",["A última, que sobrescreve as anteriores","A primeira","Dá erro de ambiguidade","A mais específica"],1,"O CASE para na primeira condição verdadeira: ponha as mais específicas antes."]
]}
]});
}
