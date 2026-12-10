{
const R=String.raw;
/* ajudante das aulas de pytest: roda o pytest de verdade sobre arquivos test_*.py e mostra a saída de uma vez */
const PYTEST=R`import sys as _sys, io as _io, contextlib as _cl

def rodar_pytest(*arquivos):
    import pytest
    for _k in [k for k in _sys.modules if k.startswith("test_")]:
        del _sys.modules[_k]
    _buf = _io.StringIO()
    with _cl.redirect_stdout(_buf):
        codigo = pytest.main(["-q", "-p", "no:cacheprovider", *arquivos])
    print(_buf.getvalue().rstrip())
    return int(codigo)
`;
(window.AULAS=window.AULAS||[]).push({
id:"pp",t:"Preparo: o mínimo para o projeto-guia",c:"#ffb3d1",fase:"Fim do Roteiro · antes do projeto",
aulas:[

{id:"pp-1",t:"Terminal em 10 minutos",min:15,tr:["c02"],
body:R`
O projeto-guia, logo depois deste módulo, é feito **no seu computador**, com as ferramentas de verdade. Ele usa quatro coisas que o resto da plataforma só aprofunda mais adiante: **terminal**, **Git**, **pytest** e **Parquet com camadas bronze, prata e ouro**. Este módulo dá o mínimo de cada uma, para você chegar no projeto sem tropeçar. O aprofundamento vem nos módulos de ferramentas e de pipelines.

## O que é o terminal

O **terminal** é uma janela onde você dá ordens ao computador escrevendo, em vez de clicar. No Windows, use o **PowerShell** (ou o terminal integrado do VS Code, em **Terminal › New Terminal**). No Linux e no Mac, o terminal usa o **bash** ou o **zsh**.

A linha que espera seu comando mostra **onde você está** (a pasta atual):

~~~sh
PS C:\Users\ana\projetos>
~~~

## Os comandos que o projeto usa

| Para | PowerShell (Windows) | bash (Linux/Mac) |
| ver em que pasta estou | ‹pwd› | ‹pwd› |
| listar o que tem na pasta | ‹dir› (ou ‹ls›) | ‹ls› |
| entrar numa pasta | ‹cd projetos› | ‹cd projetos› |
| voltar uma pasta | ‹cd ..› | ‹cd ..› |
| criar uma pasta | ‹mkdir monitor› | ‹mkdir monitor› |
| rodar um script Python | ‹python extrair.py› | ‹python3 extrair.py› |
| instalar uma biblioteca | ‹python -m pip install pandas› | ‹python3 -m pip install pandas› |
| interromper o que está rodando | **Ctrl+C** | **Ctrl+C** |

Uma sessão típica:

~~~sh
cd C:\projetos
mkdir monitor
cd monitor
python --version
python -m venv .venv
.venv\Scripts\activate
python extrair.py --dias 30
~~~

## Caminho absoluto e relativo

- **absoluto**: começa da raiz, vale de qualquer lugar: ‹C:\projetos\monitor\dados›;
- **relativo**: parte da pasta atual: ‹dados\bronze›, ou ‹..\outro› (uma pasta acima).

Quando um script diz que "não achou o arquivo", 9 em 10 vezes o terminal está na pasta errada. Confira com ‹pwd›.

## Atalhos que poupam horas

- **Tab** completa nomes de pastas e arquivos: digite ‹cd proj› e aperte Tab;
- **seta para cima** traz os comandos anteriores;
- o texto depois do comando são os **argumentos**: em ‹python extrair.py --dias 30›, o script recebe ‹--dias 30›.

> O módulo **Ferramentas** tem a aula completa de terminal Linux (permissões, ssh, variáveis de ambiente, cron). Para o projeto, o que está aqui basta.
`,
ex:{mode:"py",
enun:R`
Treine a cabeça do terminal sem abrir um. Escreva ‹cd(atual, destino)›, que devolve a pasta em que você fica depois de digitar ‹cd destino› estando em ‹atual› (os dois são textos com caminhos do Windows):

- ‹destino› absoluto (começa com a letra do disco, como ‹C:\dados›): você vai direto para lá;
- relativo (‹projetos\monitor›): entra a partir da pasta atual;
- ‹..› sobe uma pasta, e pode aparecer no meio (‹..\outro›, ‹monitor\..\..›);
- ‹.› é a própria pasta; na raiz (‹C:\›), ‹..› não sobe mais.

Devolva o texto do caminho, como ‹C:\projetos\monitor›. O ‹PureWindowsPath› do ‹pathlib› ajuda a juntar e quebrar os pedaços.
`,
start:R`from pathlib import PureWindowsPath

def cd(atual, destino):
    # TODO
    return atual

print(cd(r"C:\Users\ana", r"projetos\monitor"))
print(cd(r"C:\projetos\monitor", ".."))
`,
check:R`casos = [
    ((r"C:\Users\ana", r"projetos\monitor"), r"C:\Users\ana\projetos\monitor", "relativo: entra a partir da pasta atual"),
    ((r"C:\projetos\monitor", ".."), r"C:\projetos", ".. sobe uma pasta"),
    ((r"C:\projetos\monitor", r"..\outro"), r"C:\projetos\outro", "..\\outro: sobe e entra em outro"),
    ((r"C:\projetos\monitor", r"D:\dados"), r"D:\dados", "absoluto: vai direto, mesmo em outro disco"),
    ((r"C:\projetos", "."), r"C:\projetos", ". é a própria pasta"),
    ((r"C:\projetos", r"monitor\..\..\.."), "C:\\", "na raiz, .. não sobe mais"),
    ((r"C:\a", r"b\.\c"), r"C:\a\b\c", ". no meio do caminho não muda nada"),
]
for (atual, destino), esperado, porque in casos:
    veio = cd(atual, destino)
    assert str(veio) == esperado, f"cd({atual!r}, {destino!r}) deveria dar {esperado!r} ({porque}); veio {str(veio)!r}."
`,
sol:R`from pathlib import PureWindowsPath

def cd(atual, destino):
    caminho = PureWindowsPath(atual) / destino   # absoluto no destino substitui o atual
    partes = [caminho.anchor]
    for parte in caminho.parts[1:]:
        if parte == "..":
            if len(partes) > 1:
                partes.pop()
        elif parte != ".":
            partes.append(parte)
    return str(PureWindowsPath(*partes))

print(cd(r"C:\Users\ana", r"projetos\monitor"))
print(cd(r"C:\projetos\monitor", ".."))
`,
dica:R`‹PureWindowsPath(atual) / destino› já resolve o absoluto (ele substitui o atual). Depois percorra ‹caminho.parts›: o primeiro é a raiz (‹caminho.anchor›, como ‹C:\›); ‹..› tira o último pedaço (se não for a raiz) e ‹.› é ignorado. Monte de volta com ‹PureWindowsPath(*partes)›.`},
q:[
["O script diz ‹FileNotFoundError: dados/origem.db›, mas o arquivo existe. Qual a causa mais provável?",["O Python está desatualizado","O arquivo está corrompido","Falta instalar o pandas","O terminal está em outra pasta e o caminho relativo aponta para o lugar errado"],3,"Caminho relativo parte da pasta atual. Confira com ‹pwd› e entre na pasta do projeto com ‹cd›."],
["Como parar um script que está rodando no terminal?",["Fechar a janela do editor","Ctrl+C","Ctrl+Z e Enter","Digitar ‹exit› e Enter enquanto ele roda"],1,"Ctrl+C interrompe o programa em execução. No Windows, Ctrl+Z e Enter só fecha o Python interativo."],
["Em ‹python extrair.py --dias 30›, o que é ‹--dias 30›?",["Uma opção do próprio Python","Argumentos que o script recebe","Uma variável de ambiente","Um parâmetro do terminal, ignorado pelo script"],1,"O script lê os argumentos (no projeto, com argparse)."]
],
faca:["Abrir o PowerShell (ou o terminal do VS Code) e rodar ‹pwd›, ‹dir› e ‹python --version›","Criar uma pasta de teste com ‹mkdir›, entrar nela com ‹cd› e voltar com ‹cd ..›","Criar um arquivo ‹ola.py› com ‹print(\"olá\")› nessa pasta e rodar com ‹python ola.py›"]},

{id:"pp-2",t:"Git em 15 minutos: o básico para o projeto",min:20,tr:["c01"],
body:R`
**Git** guarda o histórico do seu código: cada vez que você **commita**, ele tira uma "foto" de todos os arquivos, com uma mensagem dizendo o que mudou. Dá para ver o que mudou, quando, e voltar atrás. O **GitHub** é um site que guarda uma cópia do seu repositório na internet: serve de backup, de portfólio e para trabalhar em equipe.

## Uma vez por computador

~~~sh
git config --global user.name "Seu Nome"
git config --global user.email "seu@email.com"
~~~

## Começar um repositório

Na pasta do projeto:

~~~sh
git init
~~~

Isso cria a pasta oculta ‹.git›, onde fica todo o histórico. Nada mais muda.

## O ciclo do dia a dia

~~~txt
edita os arquivos  ->  git status  ->  git add  ->  git commit  ->  (git push)
~~~

~~~sh
git status                          # o que mudou desde o último commit?
git add extrair.py                  # coloca este arquivo no próximo commit
git add .                           # ou: todos os arquivos que mudaram
git commit -m "Extração da bronze"  # tira a foto, com uma mensagem
git log --oneline                   # lista os commits
~~~

O ‹git add› escolhe **o que** entra na foto; o ‹git commit› **tira** a foto. Mensagem boa diz o que mudou e por quê: "Corrige o limite de 90% no status", e não "ajustes".

## .gitignore: o que NÃO vai para o Git

Nem tudo deve ser versionado. Crie um arquivo chamado ‹.gitignore› na pasta do projeto, um padrão por linha:

~~~txt
.venv/
__pycache__/
dados/
.env
~~~

- ‹.venv/›: o ambiente virtual se recria com ‹pip install -r requirements.txt›;
- ‹__pycache__/›: cache que o Python gera sozinho;
- ‹dados/›: dados se recriam rodando o pipeline; repositório é lugar de **código**;
- ‹.env›: senhas e chaves. **Nunca** vão para o Git, nem em repositório privado.

Padrão terminado em ‹/› é uma pasta (e tudo dentro dela); ‹*› vale qualquer coisa: ‹*.log› ignora todos os arquivos ‹.log›.

## Mandar para o GitHub

No GitHub, crie um repositório **vazio** (sem README). Depois, no terminal:

~~~sh
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/monitor-bancos.git
git push -u origin main
~~~

Na primeira vez, o Windows abre o navegador para você entrar na conta do GitHub. Daí em diante, a cada novo commit, basta ‹git push›.

> Isto é o mínimo. A aula **Git e GitHub no dia a dia** (módulo Ferramentas) mostra branch, merge, pull request e como desfazer erros.
`,
ex:{mode:"py",
enun:R`
O projeto-guia vai ter estes arquivos e pastas. Escreva, no texto ‹gitignore›, os padrões (um por linha) para que **fiquem de fora do Git**:

- a pasta do ambiente virtual ‹.venv›;
- o cache ‹__pycache__›;
- a pasta ‹dados› (bronze, prata e ouro);
- a pasta ‹logs›;
- o arquivo de senhas ‹.env›.

E **sem** ignorar o código: ‹extrair.py›, ‹test_transformar.py›, ‹requirements.txt›, ‹README.md› e o próprio ‹.gitignore› precisam ir para o Git.

A verificação simula o Git: confere arquivo por arquivo se seria ignorado.
`,
start:R`gitignore = """
# um padrão por linha
"""

print(gitignore)
`,
check:R`import fnmatch as _fn
padroes = [l.strip() for l in gitignore.splitlines() if l.strip() and not l.strip().startswith("#")]
assert padroes, "Escreva os padrões dentro do texto gitignore, um por linha (por exemplo .venv/)."

def _ignorado(caminho):
    partes = caminho.split("/")
    for p in padroes:
        pasta = p.endswith("/")
        q = p.strip("/")
        if "/" in q:
            if _fn.fnmatchcase(caminho, q) or caminho.startswith(q + "/"):
                return True
            continue
        alvos = partes[:-1] if pasta else partes
        if any(_fn.fnmatchcase(x, q) for x in alvos):
            return True
    return False

deve = {
    ".venv/Lib/site-packages/pandas/__init__.py": "a pasta do ambiente virtual (.venv)",
    "__pycache__/transformar.cpython-312.pyc": "o cache do Python (__pycache__)",
    "dados/bronze/medicoes/data=2026-12-01/parte-0.parquet": "a pasta dados",
    "dados/origem.db": "a pasta dados",
    "logs/pipeline.log": "a pasta logs",
    ".env": "o arquivo de senhas .env",
}
for c, oque in deve.items():
    assert _ignorado(c), f"Do jeito que está, {oque} iria para o GitHub (exemplo: {c}). Falta um padrão para ela."
for c in ["extrair.py", "transformar.py", "test_transformar.py", "requirements.txt", "README.md", ".gitignore", "painel.py"]:
    assert not _ignorado(c), f"Cuidado: {c} ficaria fora do Git, mas é parte do projeto e precisa ser versionado. Algum padrão está largo demais."
`,
sol:R`gitignore = """
.venv/
__pycache__/
dados/
logs/
.env
"""

print(gitignore)
`,
dica:R`Pastas terminam com ‹/›: ‹.venv/›, ‹__pycache__/›, ‹dados/›, ‹logs/›. O arquivo de senhas é só ‹.env›. Evite padrões largos como ‹*.py›.`},
q:[
["Qual a diferença entre ‹git add› e ‹git commit›?",["‹add› escolhe o que entra na próxima foto; ‹commit› tira a foto com uma mensagem","‹add› manda para o GitHub; ‹commit› salva localmente","‹add› cria a branch; ‹commit› grava nela","‹commit› escolhe os arquivos; ‹add› grava a mensagem"],0,"Quem manda para o GitHub é o ‹git push›."],
["Por que a pasta ‹.venv› vai no ‹.gitignore›?",["Porque guarda as senhas do projeto","Porque o Git não versiona arquivos binários","Porque se recria com ‹pip install -r requirements.txt› e é enorme","Porque cada sistema operacional usa um nome diferente para ela"],2,"O que vai para o Git é a receita (requirements.txt), não o bolo."],
["Você commitou o ‹.env› com a senha do banco num repositório privado. E agora?",["Troque a senha (considere vazada), tire o arquivo do Git e coloque no ‹.gitignore›","Tudo bem: só o time tem acesso","Basta apagar o arquivo e commitar de novo","Basta pôr o ‹.env› no ‹.gitignore›"],0,"O histórico guarda a versão antiga, e o ‹.gitignore› não tira o que já foi commitado."],
["Qual a ordem certa para publicar um projeto novo?",["git init, git commit, git add, git push","git clone, git add, git commit, git push","git remote add, git init, git push, git commit","git init, git add, git commit, git remote add, git push"],3,"‹git clone› é para baixar um repositório que já existe."]
],
faca:["Instalar o Git (git-scm.com) e rodar ‹git config --global user.name› e ‹user.email›","Numa pasta de teste: ‹git init›, criar um arquivo, ‹git add .› e ‹git commit -m \"primeiro commit\"›","Mudar o arquivo, ver a diferença com ‹git status› e ‹git diff›, commitar de novo e conferir com ‹git log --oneline›","Criar uma conta no GitHub, um repositório vazio, e dar ‹git push› da pasta de teste"]},

{id:"pp-3",t:"pytest em 15 minutos: testes que se rodam sozinhos",min:20,tr:["c09"],prep:PYTEST,
body:R`
Um **teste automatizado** é um código que confere outro código. Você escreve uma vez e, daí em diante, um comando confere tudo em segundos. Se alguém (inclusive você, mês que vem) quebrar uma regra sem querer, o teste avisa.

## A peça básica: assert

‹assert condição› não faz nada se a condição for verdadeira; se for falsa, para o programa com ‹AssertionError›. Rode (o segundo assert falha de propósito):

~~~py
total = 10 + 5
assert total == 15
print("o primeiro assert passou: silêncio quer dizer que deu certo")
assert total == 16, "o total deveria ser 16"
~~~

## Um teste é uma função test_ com assert

O **pytest** é a ferramenta que acha e roda os testes. As regras:

- os testes ficam em arquivos com nome ‹test_alguma_coisa.py›;
- cada teste é uma função cujo nome começa com ‹test_›;
- dentro, ‹assert› compara o resultado com o esperado.

~~~pyx
# arquivo test_contas.py
from contas import pct

def test_metade():
    assert pct(50, 100) == 50
~~~

No seu PC, na pasta do projeto: ‹python -m pip install pytest› uma vez, e depois

~~~sh
python -m pytest -q
~~~

## Ler a falha

Aqui no navegador, a função ‹rodar_pytest› faz o mesmo que esse comando: roda o **pytest de verdade** sobre o arquivo. Um dos testes abaixo está errado de propósito. Rode e leia a saída:

~~~py
from pathlib import Path

Path("test_contas.py").write_text("""
def pct(parte, total):
    return parte / total * 100

def test_metade():
    assert pct(50, 100) == 50

def test_um_quarto():
    assert pct(1, 4) == 20
""")

rodar_pytest("test_contas.py")
~~~

Como ler:

- a linha de cima tem um caractere por teste: ‹.› passou, ‹F› falhou;
- em ‹FAILURES›, o pytest mostra **o teste**, a **linha** com ‹>› e, nas linhas com ‹E›, os **valores**: ‹assert 25.0 == 20› quer dizer "veio 25.0, o teste esperava 20";
- no fim, o resumo: ‹1 failed, 1 passed›.

Aí você decide: o **código** está errado ou o **teste** está errado? Aqui é o teste (1 de 4 é 25%).

## O que testar

- **os limites**: se a regra é "a partir de 90", teste 89.9, 90 e 90.1. A maioria dos bugs mora na fronteira (‹>› no lugar de ‹>=›);
- **os casos estranhos**: zero, vazio, nulo;
- **um caso típico**, que documenta o uso normal.

> No projeto-guia (passo 5) você escreve os testes do ‹transformar.py›. A aula **Testes automatizados com pytest** (módulo Ferramentas) mostra parametrize, fixtures e como saber se os testes são bons.
`,
ex:{mode:"py",
enun:R`
A regra é: backup com **24 horas ou mais** desde o último está ‹ATRASADO›. A função ‹status_backup› tem um bug nessa fronteira, e os dois testes que existem não pegam.

1. Escreva o teste ‹test_limite›, que confere que **24 horas** dá ‹"ATRASADO"›;
2. rode, veja o seu teste falhar (é ele mostrando o bug);
3. corrija a função até todos passarem.

O ‹for› do final roda os testes como o pytest faria.
`,
start:R`def status_backup(horas):
    if horas > 24:
        return "ATRASADO"
    return "OK"


def test_recente():
    assert status_backup(2) == "OK"


def test_atrasado():
    assert status_backup(30) == "ATRASADO"


# escreva aqui o test_limite


# roda as funções test_ como o pytest faria
for nome, teste in list(globals().items()):
    if nome.startswith("test_"):
        try:
            teste()
            print("PASSOU", nome)
        except AssertionError:
            print("FALHOU", nome)
`,
check:R`_testes = {k: v for k, v in list(globals().items()) if k.startswith("test_") and callable(v)}
assert len(_testes) >= 3, "Escreva mais um teste: uma função cujo nome começa com test_ (por exemplo test_limite) que confere status_backup(24)."
assert status_backup(24) == "ATRASADO", "status_backup(24) ainda devolve OK. Seu teste deve estar mostrando isso. Corrija a função: 24 horas já é ATRASADO (> vira >=)."
assert status_backup(23.5) == "OK", "status_backup(23.5) deveria ser OK: só a partir de 24 é atrasado."
assert status_backup(30) == "ATRASADO" and status_backup(2) == "OK", "A função precisa continuar certa para 2 horas (OK) e 30 horas (ATRASADO)."
for _n, _t in _testes.items():
    try:
        _t()
    except AssertionError:
        raise AssertionError(f"O teste {_n} falha com a função corrigida. Confira o valor esperado nele.")
_certa = status_backup
def _com_bug(horas):
    if horas > 24:
        return "ATRASADO"
    return "OK"
globals()["status_backup"] = _com_bug
_pegou = False
for _t in _testes.values():
    try:
        _t()
    except AssertionError:
        _pegou = True
globals()["status_backup"] = _certa
assert _pegou, "A função está certa, mas os seus testes passam até com a versão antiga (com o bug). Escreva um teste que confira exatamente 24 horas."
`,
sol:R`def status_backup(horas):
    if horas >= 24:
        return "ATRASADO"
    return "OK"


def test_recente():
    assert status_backup(2) == "OK"


def test_atrasado():
    assert status_backup(30) == "ATRASADO"


def test_limite():
    assert status_backup(24) == "ATRASADO"


# roda as funções test_ como o pytest faria
for nome, teste in list(globals().items()):
    if nome.startswith("test_"):
        try:
            teste()
            print("PASSOU", nome)
        except AssertionError:
            print("FALHOU", nome)
`,
dica:R`O teste: ‹def test_limite():› e, recuado, ‹assert status_backup(24) == "ATRASADO"›. A correção: na função, troque ‹horas > 24› por ‹horas >= 24›.`},
q:[
["Como o pytest sabe quais funções são testes?",["Pelos nomes: arquivos ‹test_*.py› e funções que começam com ‹test_›","Você lista no ‹pytest.ini›","Toda função com ‹assert› é teste","Toda função dentro da pasta ‹tests›"],0,"Por isso o nome importa."],
["Na falha, o pytest mostra ‹E  assert 25.0 == 20›. O que isso diz?",["O teste esperava 25.0 e o código devolveu 20","Os dois valores são iguais, mas de tipos diferentes","O ‹assert› está escrito errado","O código devolveu 25.0 e o teste esperava 20"],3,"O lado esquerdo é o que o código devolveu. Depois decida quem está errado: o código ou o teste."],
["A regra é \"a partir de 90% é crítico\". Qual conjunto de testes pega mais bugs?",["Só 50 e 100","89.9, 90 e 90.1","Só 90","Um valor sorteado a cada execução"],1,"Os bugs moram na fronteira. Teste sorteado não é repetível."]
],
faca:["No seu PC: ‹python -m pip install pytest›","Criar ‹contas.py› com uma função e ‹test_contas.py› com dois testes; rodar ‹python -m pytest -q›","Quebrar a função de propósito e rodar de novo: ler a falha e desfazer"]},

{id:"pp-4",t:"Parquet em 10 minutos",min:15,st:["pandas"],tr:["c04"],
body:R`
O projeto-guia guarda os dados em **Parquet**, não em CSV. Por quê?

| | CSV | Parquet |
| formato | texto, uma linha por registro | binário, guardado **por coluna** |
| tipos | não guarda: tudo volta como texto ou número "adivinhado" | guarda: data volta como data |
| tamanho | grande | comprimido, várias vezes menor |
| ler só algumas colunas | precisa ler o arquivo todo | lê só as colunas pedidas |
| abrir no Excel | sim | não (é para programas) |

Para análise e pipelines, Parquet é o padrão. O pandas lê e grava com a biblioteca **pyarrow** (no seu PC: ‹python -m pip install pyarrow›). Aqui no navegador ela já existe; o ‹import pyarrow› nos exemplos só avisa que ela é necessária.

## Gravar e ler

~~~py
import pandas as pd
import pyarrow

df = pd.DataFrame({
    "data": pd.to_datetime(["2026-12-01", "2026-12-02"]),
    "banco": ["ERP", "DW"],
    "gb": [410.5, 198.0],
})
df.to_parquet("medicoes.parquet", index=False)
df.to_csv("medicoes.csv", index=False)

print("do Parquet:")
print(pd.read_parquet("medicoes.parquet").dtypes)
print()
print("do CSV:")
print(pd.read_csv("medicoes.csv").dtypes)
~~~

Repare: do Parquet, ‹data› volta como ‹datetime64›; do CSV, volta como texto (‹str›), e você teria de converter de novo.

## Uma pasta de Parquets é uma tabela só

No projeto, a bronze grava **um arquivo por dia**, numa pasta com o nome ‹data=AAAA-MM-DD›. O pandas lê a pasta inteira de uma vez e transforma o nome das subpastas numa coluna:

~~~py
import pandas as pd
import pyarrow
from pathlib import Path

for dia, gb in [("2026-12-01", 410.5), ("2026-12-02", 412.7)]:
    pasta = Path("bronze/medicoes") / f"data={dia}"
    pasta.mkdir(parents=True, exist_ok=True)
    pd.DataFrame({"banco": ["ERP"], "gb": [gb]}).to_parquet(pasta / "parte-0.parquet", index=False)

for p in sorted(Path("bronze").rglob("*.parquet")):
    print(p)

tudo = pd.read_parquet("bronze/medicoes")
print(tudo)
~~~

## Ler só o necessário

~~~pyx
pd.read_parquet("medicoes.parquet", columns=["banco", "gb"])            # só duas colunas
pd.read_parquet("bronze/medicoes", filters=[("data", "=", "2026-12-02")])  # só uma pasta
~~~

> Formato colunar, row groups, compressão e particionamento a fundo estão nas aulas de Parquet do módulo **Big data e lakehouse**.
`,
ex:{mode:"py",
enun:R`
Com o DataFrame ‹medicoes›:

1. crie a pasta ‹bronze› (‹Path("bronze").mkdir(exist_ok=True)›);
2. grave ‹medicoes› em ‹bronze/medicoes.parquet›, **sem o índice**;
3. leia o arquivo de volta na variável ‹volta›, **só** com as colunas ‹banco› e ‹gb›.
`,
start:R`import pandas as pd
import pyarrow
from pathlib import Path

medicoes = pd.DataFrame({
    "data": pd.to_datetime(["2026-12-01", "2026-12-01", "2026-12-02"]),
    "banco": ["ERP", "DW", "ERP"],
    "gb": [410.5, 198.0, 412.7],
})

# 1) crie a pasta bronze

# 2) grave em bronze/medicoes.parquet

# 3) leia de volta só banco e gb
volta = None

print(volta)
`,
check:R`from pathlib import Path as _P
import pandas as _pd
assert _P("bronze").is_dir(), "Crie a pasta bronze: Path(\"bronze\").mkdir(exist_ok=True)."
assert _P("bronze/medicoes.parquet").exists(), "Não achei o arquivo bronze/medicoes.parquet. Use medicoes.to_parquet(\"bronze/medicoes.parquet\", index=False)."
_tudo = _pd.read_parquet("bronze/medicoes.parquet")
assert list(_tudo.columns) == ["data", "banco", "gb"], f"O arquivo deveria ter as colunas data, banco e gb, mas tem {list(_tudo.columns)}. Grave com index=False."
assert len(_tudo) == 3 and str(_tudo["data"].dtype).startswith("datetime64"), "O arquivo precisa ter as 3 linhas de medicoes, com a data como data."
assert isinstance(volta, _pd.DataFrame), "volta ainda não é um DataFrame. Use pd.read_parquet(...)."
assert list(volta.columns) == ["banco", "gb"], f"volta deveria ter só as colunas banco e gb, mas tem {list(volta.columns)}. Use columns=[\"banco\", \"gb\"]."
assert len(volta) == 3 and volta["gb"].tolist() == [410.5, 198.0, 412.7], "volta precisa ter as 3 linhas do arquivo."
`,
sol:R`import pandas as pd
import pyarrow
from pathlib import Path

medicoes = pd.DataFrame({
    "data": pd.to_datetime(["2026-12-01", "2026-12-01", "2026-12-02"]),
    "banco": ["ERP", "DW", "ERP"],
    "gb": [410.5, 198.0, 412.7],
})

Path("bronze").mkdir(exist_ok=True)
medicoes.to_parquet("bronze/medicoes.parquet", index=False)
volta = pd.read_parquet("bronze/medicoes.parquet", columns=["banco", "gb"])

print(volta)
`,
dica:R`‹medicoes.to_parquet("bronze/medicoes.parquet", index=False)› grava; ‹pd.read_parquet("bronze/medicoes.parquet", columns=["banco", "gb"])› lê só as duas colunas.`},
q:[
["Qual a principal vantagem do Parquet sobre o CSV num pipeline?",["Abre direto no Excel","É texto, fácil de conferir no editor","Guarda os tipos, comprime e permite ler só as colunas necessárias","Aceita linhas com número de colunas diferente"],2,"Por isso é o formato padrão dos data lakes."],
["O pandas precisa de qual biblioteca para ler e gravar Parquet?",["pyarrow (ou fastparquet)","openpyxl","numpy, só","sqlalchemy"],0,"No seu PC: ‹python -m pip install pyarrow›. O openpyxl é para Excel."],
["Uma pasta com subpastas ‹data=2026-12-01›, ‹data=2026-12-02›... lida com ‹pd.read_parquet(pasta)› vira:",["Uma tabela só, com uma coluna ‹data› vinda do nome das pastas","Um erro: só lê um arquivo por vez","Um dicionário com um DataFrame por pasta","Uma tabela só, mas sem a coluna ‹data›"],0,"É assim que o projeto lê a bronze de vários dias de uma vez."]
]},

{id:"pp-5",t:"Bronze, prata, ouro e idempotência em 10 minutos",min:20,st:["pandas"],tr:["c14","c20"],
body:R`
## As três camadas

Num pipeline, os dados passam por camadas, cada uma com uma regra clara. É a **arquitetura medallion**:

| Camada | O que tem | Regra |
| **bronze** | os dados **como vieram** da origem | não transforma nada: se der problema, dá para refazer tudo a partir daqui |
| **prata** | dados **limpos**: tipos certos, sem duplicatas, sem valores inválidos | uma linha por fato, confiável |
| **ouro** | dados **prontos para uma pergunta**: resumos, indicadores | é o que o painel e as pessoas usam |

~~~py
import pandas as pd

# bronze: exatamente como veio (texto, espaço sobrando, duplicata, valor inválido)
bronze = pd.DataFrame({
    "data":  ["2026-12-01", "2026-12-01", "2026-12-01", "2026-12-02", "2026-12-02"],
    "banco": [" erp ", "ERP", "DW", "ERP", "DW"],
    "gb":    ["410.5", "410.5", "n/d", "412.7", "199.1"],
})

# prata: limpa e com os tipos certos
prata = bronze.copy()
prata["banco"] = prata["banco"].str.strip().str.upper()
prata["gb"] = pd.to_numeric(prata["gb"], errors="coerce")   # "n/d" vira NaN
prata["data"] = pd.to_datetime(prata["data"])
prata = prata.dropna(subset=["gb"]).drop_duplicates()
print(prata)
print()

# ouro: responde uma pergunta (o tamanho mais recente de cada banco)
ouro = prata.sort_values("data").groupby("banco", as_index=False).last()
print(ouro)
~~~

Por que não limpar direto na extração? Porque a regra de limpeza muda (descobre-se um caso novo), e com a bronze guardada você **reprocessa** a prata e o ouro sem ir de novo à origem.

## Idempotência: rodar duas vezes dá o mesmo resultado

Pipelines rodam de novo o tempo todo: falhou e tentou outra vez, alguém reprocessou um dia, o agendador disparou duas vezes. Uma etapa é **idempotente** quando rodar uma ou dez vezes deixa o mesmo resultado. Veja o contrário, uma extração que **acumula**:

~~~py
import pandas as pd
import pyarrow
from pathlib import Path

def extrair_acumulando(data, linhas):
    pasta = Path("bronze") / f"data={data}"
    pasta.mkdir(parents=True, exist_ok=True)
    n = len(list(pasta.glob("*.parquet")))
    pd.DataFrame(linhas).to_parquet(pasta / f"parte-{n}.parquet", index=False)

linhas = [{"banco": "ERP", "gb": 410.5}, {"banco": "DW", "gb": 198.0}]
extrair_acumulando("2026-12-01", linhas)
extrair_acumulando("2026-12-01", linhas)     # rodou de novo
print(len(pd.read_parquet("bronze")), "linhas: duplicou!")
~~~

Duas receitas comuns de idempotência:

- **apagar e regravar a fatia**: antes de gravar o dia, apaga a pasta daquele dia (é o que o projeto faz);
- **chave única**: no banco, uma chave primária com ‹INSERT OR IGNORE› (ou ‹MERGE›) impede a mesma linha de entrar duas vezes.

> Medallion a fundo está em **Modelagem dimensional**; idempotência, carga incremental e MERGE, em **Pipelines** e **Big data e lakehouse**.
`,
ex:{mode:"py",
enun:R`
A função ‹extrair_dia› grava as linhas de um dia em ‹bronze/medicoes/data=AAAA-MM-DD›, mas **acumula**: rodar duas vezes duplica. Deixe-a **idempotente**: se a pasta do dia já existe, apague-a (com ‹shutil.rmtree(pasta)›) antes de gravar.

A verificação roda o mesmo dia várias vezes, grava outro dia e reprocessa um dia com dados novos.
`,
start:R`import pandas as pd
import pyarrow
import shutil
from pathlib import Path


def extrair_dia(data, linhas):
    pasta = Path("bronze/medicoes") / f"data={data}"
    # deixe idempotente aqui
    pasta.mkdir(parents=True, exist_ok=True)
    n = len(list(pasta.glob("*.parquet")))
    pd.DataFrame(linhas).to_parquet(pasta / f"parte-{n}.parquet", index=False)


linhas = [{"banco": "ERP", "gb": 410.5}, {"banco": "DW", "gb": 198.0}]
extrair_dia("2026-12-01", linhas)
extrair_dia("2026-12-01", linhas)
print(len(pd.read_parquet("bronze/medicoes")), "linhas (o certo são 2)")
`,
check:R`import shutil as _sh
import pandas as _pd
from pathlib import Path as _P
if _P("bronze").exists():
    _sh.rmtree("bronze")
_l1 = [{"banco": "ERP", "gb": 410.5}, {"banco": "DW", "gb": 198.0}]
extrair_dia("2026-12-01", _l1)
extrair_dia("2026-12-01", _l1)
extrair_dia("2026-12-01", _l1)
_dia1 = _P("bronze/medicoes/data=2026-12-01")
assert _dia1.is_dir(), "Não achei a pasta bronze/medicoes/data=2026-12-01. Não mude o caminho da pasta."
_n = len(_pd.read_parquet(_dia1))
assert _n == 2, f"Depois de rodar o mesmo dia três vezes, ele tem {_n} linhas; deveria ter 2. Antes de gravar: if pasta.exists(): shutil.rmtree(pasta)."
extrair_dia("2026-12-02", [{"banco": "ERP", "gb": 412.7}])
assert len(_pd.read_parquet(_dia1)) == 2, "Gravar o dia 02 não pode mexer no dia 01: apague só a pasta do dia que está gravando."
_l2 = [{"banco": "ERP", "gb": 411.0}, {"banco": "DW", "gb": 198.0}, {"banco": "BI", "gb": 50.0}]
extrair_dia("2026-12-01", _l2)
_d = _pd.read_parquet(_dia1)
assert len(_d) == 3 and 411.0 in _d["gb"].tolist() and 410.5 not in _d["gb"].tolist(), "Reprocessar o dia com dados novos deve SUBSTITUIR o que havia nele."
assert len(_pd.read_parquet("bronze/medicoes")) == 4, "A bronze inteira deveria ter 4 linhas: 3 do dia 01 e 1 do dia 02."
`,
sol:R`import pandas as pd
import pyarrow
import shutil
from pathlib import Path


def extrair_dia(data, linhas):
    pasta = Path("bronze/medicoes") / f"data={data}"
    if pasta.exists():
        shutil.rmtree(pasta)
    pasta.mkdir(parents=True, exist_ok=True)
    n = len(list(pasta.glob("*.parquet")))
    pd.DataFrame(linhas).to_parquet(pasta / f"parte-{n}.parquet", index=False)


linhas = [{"banco": "ERP", "gb": 410.5}, {"banco": "DW", "gb": 198.0}]
extrair_dia("2026-12-01", linhas)
extrair_dia("2026-12-01", linhas)
print(len(pd.read_parquet("bronze/medicoes")), "linhas (o certo são 2)")
`,
dica:R`Logo depois de montar ‹pasta›: ‹if pasta.exists():› e, recuado, ‹shutil.rmtree(pasta)›. O resto da função pode ficar igual.`},
q:[
["Em qual camada os dados ficam exatamente como vieram da origem?",["Ouro","Prata","Nenhuma: sempre se limpa na extração","Bronze"],3,"Guardar o bruto permite reprocessar quando a regra de limpeza mudar."],
["O que é uma etapa idempotente?",["Uma que nunca falha","Uma que dá o mesmo resultado rodando uma ou várias vezes","Uma que só processa as linhas novas","Uma que roda uma vez por dia"],1,"Retries e reprocessos ficam seguros."],
["Onde fica o resumo que o painel mostra?",["Ouro","Bronze","Prata","Direto na origem, por consulta"],0,"O ouro é feito para responder perguntas."],
["Qual destas cargas NÃO é idempotente?",["Apagar a pasta do dia e regravar","Acrescentar (append) as linhas do dia a cada execução","INSERT OR IGNORE com chave primária","MERGE pela chave"],1,"Cada execução a mais duplica as linhas."]
]}
]});
}
