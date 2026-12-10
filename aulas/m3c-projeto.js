{
/* Projeto-guia. ARQUIVO GERADO: o código dos arquivos vem do projeto testado (gerar_projeto.js). */
const R=String.raw;
/* o ouro do exercício do painel (pg-6): escrito pelo prep e entregue ao "Abrir o painel" (stlite) */
const OURO=`banco,servidor,gb,limite_gb,pct_uso,cresc_dia,dias_ate_encher,status
ERP_PROD,SRVSQL01,412.7,600,68.8,0.6,312,OK
DW,SRVSQL02,252.1,280,90.0,0.35,79,CRITICO
RH,SRVSQL01,57.9,100,57.9,0.05,842,OK
FIN,SRVORA01,111.0,150,74.0,1.5,26,ALERTA
MES,SRVORA01,262.4,320,82.0,0.45,128,ALERTA
LAB,SRVORA02,0.5,10,5.0,0.0,,OK
`;
(window.AULAS=window.AULAS||[]).push({
id:"pg",t:"Projeto-guia: monitor de bancos no seu PC",c:"#ff7ab6",fase:"Fim do Roteiro · no seu PC",
aulas:[

{id:"pg-0",t:"O projeto, e por que fazer fora daqui",min:10,
body:R`
Até aqui, tudo rodou dentro desta página. Ela ajuda a entender, mas tem um limite: **aqui o ambiente já vem pronto, os exercícios são pequenos e alguém já pensou em tudo por você**. No trabalho de verdade não é assim, e é justamente o que ensina mais.

Por isso este módulo é diferente: você vai construir um projeto completo **no seu computador**, com as ferramentas de verdade (Python instalado, VS Code, terminal, Git, GitHub). **Esta página é só o guia**: diz o caminho, mostra o código e ajuda a conferir. Quem constrói é você, lá fora.

> **O mais importante deste módulo:** se travar, insista um pouco antes de voltar aqui. Ler a mensagem de erro, procurar, testar outra coisa: é isso que transforma o que você estudou em habilidade. E, quando terminar, faça de novo **sem o guia**, com uma ideia sua. É aí que se aprende de verdade.

## O que você vai construir

Um **monitor de bancos de dados**: todo dia ele coleta o tamanho de cada banco, guarda o histórico em camadas, calcula o crescimento, prevê quando o disco vai encher e mostra tudo num painel.

~~~txt
 origem.db           bronze/              prata/            ouro/              painel
 (o "sistema")  -->  um Parquet    -->    dado limpo  -->   resumo por   -->   Streamlit
                     por dia              e testado         banco e status
     gerar_dados.py     extrair.py          transformar.py                     painel.py
                              \___________ pipeline.py (roda tudo) ___________/
~~~

É um pipeline de verdade, em miniatura: extração idempotente, camadas bronze/prata/ouro, testes de qualidade, testes automatizados, painel, agendamento e GitHub. Tudo o que as aulas ensinaram, junto.

## Os passos

| Passo | O que faz | Aulas que usa |
| 1 | prepara o ambiente: Python, VS Code, venv, Git | venv, Git |
| 2 | cria os dados de origem | Python com banco |
| 3 | extrai para a bronze, um dia por pasta | idempotência, Parquet, logging |
| 4 | limpa, resume e testa a qualidade | pandas, medallion, qualidade |
| 5 | escreve testes automatizados | pytest |
| 6 | monta o painel | Streamlit |
| 7 | automatiza e publica no GitHub | agendamento, Git, portfólio |
| depois | desafios sem guia | tudo |

## Como conferir se está certo

No passo 1 você cria o arquivo ‹conferir.py›. Rode ‹python conferir.py› quando quiser: ele confere cada passo, para no primeiro que ainda não está pronto e diz o que falta.

## Quanto tempo

De 6 a 10 horas, em várias sessões. Faça um passo por dia e um commit no fim de cada um.

> Trabalha com SQL Server ou Oracle? Faça primeiro como está (com o banco simulado), e depois troque a origem pelo seu banco de verdade: é o primeiro desafio do fim.
`,
q:[
["Onde o projeto-guia deve ser feito?",["No seu computador, com as ferramentas de verdade","Nesta página, no editor de cada passo","Num notebook online, para não instalar nada","Em qualquer um: o resultado é o mesmo"],0,"A página é só o guia. Instalar, configurar e errar no seu PC faz parte do aprendizado."],
["Travou num passo. O que fazer primeiro?",["Ler o erro, procurar e tentar antes de pedir ajuda","Abrir a solução do passo e copiar","Pular para o próximo e voltar depois","Recomeçar o projeto do zero"],0,"É esse esforço que fixa o aprendizado."],
["Terminou o projeto. Qual o próximo passo ideal?",["Refazer o mesmo projeto seguindo o guia","Começar outro curso","Fazer de novo, sem o guia, com uma ideia sua","Publicar e não mexer mais"],2,"Sem o guia é que se vê o que foi aprendido."]
]},

{id:"pg-1",t:"Passo 1: preparar o ambiente",min:60,st:["python"],
body:R`
## 1. Instalar as ferramentas

- **Python 3.12 ou mais novo**: em python.org/downloads. No instalador do Windows, marque **"Add python.exe to PATH"**. No computador da empresa, se não puder instalar, peça à TI ou use a versão da Microsoft Store.
- **VS Code**: code.visualstudio.com, e dentro dele a extensão **Python** (da Microsoft).
- **Git**: git-scm.com. Depois, configure seu nome:

~~~sh
git config --global user.name "Seu Nome"
git config --global user.email "seu@email.com"
~~~

Feche e abra o terminal e confira: ‹python --version› e ‹git --version› precisam responder.

## 2. A pasta do projeto

Use um caminho **curto e sem espaços**, como ‹C:\projetos\monitor-bancos›. Caminho comprido (dentro de várias pastas do OneDrive, por exemplo) faz a instalação de algumas bibliotecas falhar no Windows, com erros estranhos de "módulo não encontrado".

~~~sh
mkdir C:\projetos\monitor-bancos
cd C:\projetos\monitor-bancos
code .
~~~

O ‹code .› abre a pasta no VS Code. Daqui para frente, use o terminal **de dentro do VS Code** (menu Terminal → New Terminal).

## 3. O ambiente virtual e as bibliotecas

~~~sh
python -m venv .venv
.venv\Scripts\activate
~~~

(No Linux/Mac: ‹source .venv/bin/activate›.) O terminal passa a mostrar ‹(.venv)›. No VS Code, ‹Ctrl+Shift+P› → "Python: Select Interpreter" → escolha o ‹.venv›.

Crie o arquivo ‹requirements.txt›:

~~~txt
pandas>=2.2
pyarrow>=15
streamlit>=1.46
pytest>=8
~~~

E instale:

~~~sh
python -m pip install -r requirements.txt
~~~

Na rede da empresa, se der erro de proxy ou certificado, volte na aula "venv, pip e requirements".

## 4. Git e .gitignore

~~~sh
git init
~~~

Crie o ‹.gitignore› (o que **não** vai para o Git: o ambiente, os dados gerados e os logs):

~~~txt
.venv/
__pycache__/
.pytest_cache/
dados/
logs/
.env
~~~

## 5. O conferidor

Crie o arquivo ‹conferir.py› com o conteúdo abaixo. Você não precisa entender tudo agora: ele só olha se cada passo está pronto. Mas leia: ele usa coisas que você já viu (pathlib, sqlite3, subprocess, funções que devolvem ‹None› quando está tudo bem).

~~~pyx
"""Confere o andamento do projeto-guia. Rode a qualquer momento:  python conferir.py

Ele para no primeiro passo que ainda não está pronto e diz o que falta.
"""
import importlib.util
import shutil
import sqlite3
import subprocess
import sys
from pathlib import Path

BASE = Path(__file__).parent
DADOS = BASE / "dados"


def ambiente():
    if sys.prefix == sys.base_prefix:
        return "o venv não está ativo: rode .venv\\Scripts\\activate (Linux/Mac: source .venv/bin/activate)"
    faltam = [p for p in ("pandas", "pyarrow", "streamlit", "pytest") if importlib.util.find_spec(p) is None]
    if faltam:
        return "faltam pacotes: python -m pip install -r requirements.txt  (" + ", ".join(faltam) + ")"
    if not (BASE / "requirements.txt").exists():
        return "crie o requirements.txt"
    if not (BASE / ".git").exists():
        return "a pasta ainda não é um repositório: git init"
    gi = BASE / ".gitignore"
    if not gi.exists() or ".venv" not in gi.read_text(encoding="utf-8") or "dados" not in gi.read_text(encoding="utf-8"):
        return "crie o .gitignore com .venv/, dados/ e logs/"


def origem():
    db = DADOS / "origem.db"
    if not db.exists():
        return "rode: python gerar_dados.py"
    with sqlite3.connect(db) as cn:
        n = cn.execute("SELECT COUNT(*) FROM medicoes").fetchone()[0]
    if n < 300:
        return f"origem.db tem só {n} medições; rode python gerar_dados.py"


def bronze():
    pastas = list((DADOS / "bronze" / "medicoes").glob("data=*"))
    if len(pastas) < 30:
        return f"a bronze tem {len(pastas)} dias; rode o backfill: python extrair.py --desde <data de 60 dias atrás>"


def prata_ouro():
    for f in ("prata/medicoes.parquet", "ouro/resumo.parquet"):
        if not (DADOS / f).exists():
            return f"falta dados/{f}: rode python transformar.py"
    import pandas as pd
    ouro = pd.read_parquet(DADOS / "ouro" / "resumo.parquet")
    faltam = {"banco", "gb", "pct_uso", "dias_ate_encher", "status"} - set(ouro.columns)
    if faltam:
        return "o resumo do ouro não tem as colunas " + ", ".join(sorted(faltam))
    log = BASE / "logs" / "pipeline.log"
    if not log.exists() or "qualidade" not in log.read_text(encoding="utf-8"):
        return "o log não registra os testes de qualidade: confira o checar() no transformar.py"


def testes():
    if not list(BASE.glob("test_*.py")):
        return "crie o test_transformar.py"
    r = subprocess.run([sys.executable, "-m", "pytest", "-q"], cwd=BASE, capture_output=True, text=True)
    if r.returncode != 0:
        return "o pytest tem testes falhando: rode python -m pytest e leia o erro"


def painel():
    p = BASE / "painel.py"
    if not p.exists() or "st." not in p.read_text(encoding="utf-8"):
        return "crie o painel.py e rode: streamlit run painel.py"


def git_e_readme():
    if not (BASE / "README.md").exists():
        return "escreva o README.md"
    if not shutil.which("git"):
        return "o git não foi encontrado no PATH"
    r = subprocess.run(["git", "rev-list", "--count", "HEAD"], cwd=BASE, capture_output=True, text=True)
    n = int(r.stdout.strip() or 0) if r.returncode == 0 else 0
    if n < 3:
        return f"o repositório tem {n} commit(s); faça um commit a cada passo concluído"
    r = subprocess.run(["git", "remote"], cwd=BASE, capture_output=True, text=True)
    if not r.stdout.strip():
        return "ainda não está no GitHub: crie o repositório e faça git remote add origin + git push"


PASSOS = [
    (1, "ambiente (venv, pacotes, git)", ambiente),
    (2, "dados de origem", origem),
    (3, "extração para a bronze", bronze),
    (4, "prata, ouro e qualidade", prata_ouro),
    (5, "testes automatizados", testes),
    (6, "painel", painel),
    (7, "README, commits e GitHub", git_e_readme),
]

for n, nome, f in PASSOS:
    problema = f()
    if problema:
        print(f"[ ] passo {n}: {nome}\n    falta: {problema}")
        sys.exit(1)
    print(f"[ok] passo {n}: {nome}")
print("\nProjeto completo! Agora é com você: veja os desafios do último passo.")
~~~

Rode:

~~~sh
python conferir.py
~~~

O esperado agora é ‹[ok] passo 1› e uma mensagem dizendo que falta o passo 2. Funcionou? Primeiro commit:

~~~sh
git add .
git commit -m "Passo 1: ambiente, requirements e conferidor"
~~~
`,
faca:[
"Instalar Python, VS Code (com a extensão Python) e Git; ‹python --version› e ‹git --version› respondem",
"Criar a pasta num caminho curto, o venv e instalar o ‹requirements.txt›",
"Criar o ‹.gitignore› e rodar ‹git init›",
"Criar o ‹conferir.py› e ver ‹[ok] passo 1›",
"Fazer o primeiro commit"
],
q:[
["Por que usar um caminho curto para a pasta do projeto?",["Para o terminal abrir mais rápido","Porque o venv só funciona na raiz do disco","Para o Git aceitar a pasta","Caminhos longos fazem a instalação de algumas bibliotecas falhar no Windows"],3,"É um limite antigo do Windows para o tamanho dos caminhos."],
["O que NÃO deve ir para o Git?",["O código","O requirements.txt","A pasta .venv e os dados gerados","O README"],2,"O ambiente e os dados se recriam."],
["Como saber se o venv está ativo?",["O VS Code mostra um aviso toda vez","O terminal mostra (.venv) no começo da linha","O comando ‹pip› passa a funcionar","O ‹python --version› muda"],1,"E o conferidor também checa."]
]},

{id:"pg-2",t:"Passo 2: os dados de origem",min:30,st:["python"],
body:R`
Num projeto real, a origem é o sistema da empresa (um SQL Server, um Oracle). Aqui, para todo mundo conseguir fazer, um script **simula** essa origem: cria um banco SQLite com o tamanho diário de seis bancos de dados nos últimos 60 dias.

Crie ‹gerar_dados.py›:

~~~pyx
"""Simula o sistema de origem: um banco SQLite com o tamanho diário de cada banco de dados.

Rodar de novo não duplica nada e só acrescenta os dias que faltam (até hoje).
"""
import argparse
import random
import sqlite3
from datetime import date, timedelta
from pathlib import Path

PASTA = Path(__file__).parent / "dados"
INICIO_SERIE = date(2026, 1, 1)

# banco, servidor, tamanho em 01/01/2026 (GB), crescimento por dia (GB), limite (GB)
BANCOS = [
    ("ERP_PROD", "SRVSQL01", 200.0, 0.60, 600),
    ("DW",       "SRVSQL02", 120.0, 0.35, 280),
    ("RH",       "SRVSQL01",  40.0, 0.05, 100),
    ("FIN",      "SRVORA01",  70.0, 0.12, 150),
    ("MES",      "SRVORA01", 150.0, 0.45, 320),
    ("LAB",      "SRVORA02",   0.5, 0.00,  10),
]


def tamanho(banco, inicial, cresc, dia):
    rnd = random.Random(f"{banco}-{dia}")          # mesmo banco e dia: sempre o mesmo valor
    n = (dia - INICIO_SERIE).days
    return round(inicial + cresc * n + rnd.uniform(-0.3, 0.3), 2)


def main():
    p = argparse.ArgumentParser(description="Gera o banco de origem simulado.")
    p.add_argument("--dias", type=int, default=60, help="quantos dias de histórico (padrão 60)")
    args = p.parse_args()

    PASTA.mkdir(exist_ok=True)
    cn = sqlite3.connect(PASTA / "origem.db")
    cn.execute("CREATE TABLE IF NOT EXISTS bancos(banco TEXT PRIMARY KEY, servidor TEXT, limite_gb REAL)")
    cn.execute("CREATE TABLE IF NOT EXISTS medicoes(data TEXT, banco TEXT, gb REAL, PRIMARY KEY (data, banco))")
    cn.executemany("INSERT OR REPLACE INTO bancos VALUES (?, ?, ?)",
                   [(b, s, lim) for b, s, _, _, lim in BANCOS])

    hoje = date.today()
    linhas = []
    for i in range(args.dias):
        dia = hoje - timedelta(days=args.dias - 1 - i)
        for banco, _, inicial, cresc, _ in BANCOS:
            if banco == "LAB" and dia.toordinal() % 9 == 0:
                continue                             # um banco que às vezes não reporta
            linhas.append((dia.isoformat(), banco, tamanho(banco, inicial, cresc, dia)))
    cn.executemany("INSERT OR IGNORE INTO medicoes VALUES (?, ?, ?)", linhas)
    cn.commit()

    n, ini, fim = cn.execute("SELECT COUNT(*), MIN(data), MAX(data) FROM medicoes").fetchone()
    print(f"origem.db: {n} medições, de {ini} a {fim}")
    cn.close()


if __name__ == "__main__":
    main()
~~~

Leia antes de rodar. Repare:

- ‹argparse›: o script aceita opções na linha de comando (‹python gerar_dados.py --dias 90›);
- ‹random.Random(f"{banco}-{dia}")›: o "aleatório" é sempre o mesmo para o mesmo banco e dia, então rodar de novo não muda o passado;
- ‹INSERT OR IGNORE› com chave primária: rodar duas vezes **não duplica** (idempotência);
- o banco ‹LAB› às vezes não reporta: vai servir para o teste de qualidade.

~~~sh
python gerar_dados.py
python gerar_dados.py
~~~

As duas execuções devem mostrar o **mesmo** número de medições. Os valores dependem da data em que você roda (os bancos crescem com o tempo), então não estranhe se não forem iguais aos dos exemplos.

## Olhe os dados

Explorar a origem antes de construir é hábito de profissional. Abra um Python interativo (digite ‹python› no terminal) e consulte:

~~~pyx
import sqlite3
cn = sqlite3.connect("dados/origem.db")
print(cn.execute("SELECT * FROM bancos").fetchall())
print(cn.execute("SELECT banco, MIN(gb), MAX(gb), COUNT(*) FROM medicoes GROUP BY banco").fetchall())
~~~

(Para sair do Python interativo: ‹exit()›.) Se preferir uma tela, o programa gratuito **DB Browser for SQLite** abre o arquivo ‹origem.db›.

Confira com ‹python conferir.py› e faça o commit do passo 2.
`,
ex:{mode:"py",
enun:R`
Revisão do passo, aqui na página. Escreva as duas funções que o ‹gerar_dados.py› e a exploração da origem usam:

- ‹gravar(cn, linhas)›: cria a tabela ‹medicoes(data TEXT, banco TEXT, gb REAL, PRIMARY KEY (data, banco))› se ela não existir, grava as linhas com ‹INSERT OR IGNORE› e devolve **quantas linhas novas** entraram. Dica: ‹cn.total_changes› conta as linhas alteradas desde que a conexão abriu;
- ‹dias_sem_medicao(cn, banco)›: a lista, em ordem, das datas que existem na tabela (de qualquer banco) mas **sem** medição do ‹banco› informado.
`,
start:R`import sqlite3

def gravar(cn, linhas):
    # TODO: CREATE TABLE IF NOT EXISTS ... e INSERT OR IGNORE
    return 0

def dias_sem_medicao(cn, banco):
    # TODO: as datas da tabela que não têm linha deste banco
    return []

cn = sqlite3.connect(":memory:")
linhas = [("2026-12-01", "ERP_PROD", 410.2), ("2026-12-01", "LAB", 0.5),
          ("2026-12-02", "ERP_PROD", 410.8),
          ("2026-12-03", "ERP_PROD", 411.5), ("2026-12-03", "LAB", 0.5)]
print("1ª vez:", gravar(cn, linhas), "linhas novas")
print("2ª vez:", gravar(cn, linhas), "linhas novas")
print("LAB não reportou em:", dias_sem_medicao(cn, "LAB"))
`,
check:R`import sqlite3
c = sqlite3.connect(":memory:")
L = [("2026-12-01", "ERP_PROD", 410.2), ("2026-12-01", "LAB", 0.5), ("2026-12-02", "ERP_PROD", 410.8),
     ("2026-12-03", "ERP_PROD", 411.5), ("2026-12-03", "LAB", 0.5)]
n1 = gravar(c, L)
assert n1 == 5, f"Na primeira vez, as 5 linhas são novas: gravar deveria devolver 5; devolveu {n1}."
n2 = gravar(c, L)
assert n2 == 0, f"Na segunda vez, nenhuma linha é nova (INSERT OR IGNORE): gravar deveria devolver 0; devolveu {n2}."
tot = c.execute("SELECT COUNT(*) FROM medicoes").fetchone()[0]
assert tot == 5, f"Depois de gravar duas vezes, a tabela deveria continuar com 5 linhas; tem {tot}. A chave primária (data, banco) está no CREATE TABLE?"
n3 = gravar(c, L + [("2026-12-04", "ERP_PROD", 412.0)])
assert n3 == 1, f"Repetindo as 5 linhas e acrescentando 1 dia novo, entra 1 linha; gravar devolveu {n3}."
d = dias_sem_medicao(c, "LAB")
assert d == ["2026-12-02", "2026-12-04"], f"O LAB não reportou em 2026-12-02 e 2026-12-04; veio {d}."
assert dias_sem_medicao(c, "ERP_PROD") == [], "O ERP_PROD reportou todos os dias: a lista deve vir vazia."
`,
sol:R`import sqlite3

def gravar(cn, linhas):
    cn.execute("CREATE TABLE IF NOT EXISTS medicoes(data TEXT, banco TEXT, gb REAL, PRIMARY KEY (data, banco))")
    antes = cn.total_changes
    cn.executemany("INSERT OR IGNORE INTO medicoes VALUES (?, ?, ?)", linhas)
    cn.commit()
    return cn.total_changes - antes

def dias_sem_medicao(cn, banco):
    sql = """SELECT DISTINCT data FROM medicoes
             WHERE data NOT IN (SELECT data FROM medicoes WHERE banco = ?)
             ORDER BY data"""
    return [d for (d,) in cn.execute(sql, (banco,))]

cn = sqlite3.connect(":memory:")
linhas = [("2026-12-01", "ERP_PROD", 410.2), ("2026-12-01", "LAB", 0.5),
          ("2026-12-02", "ERP_PROD", 410.8),
          ("2026-12-03", "ERP_PROD", 411.5), ("2026-12-03", "LAB", 0.5)]
print("1ª vez:", gravar(cn, linhas), "linhas novas")
print("2ª vez:", gravar(cn, linhas), "linhas novas")
print("LAB não reportou em:", dias_sem_medicao(cn, "LAB"))
`,
dica:R`Guarde ‹antes = cn.total_changes›, rode o ‹executemany› com ‹INSERT OR IGNORE› e devolva ‹cn.total_changes - antes›: as linhas ignoradas não contam. Para os dias: ‹SELECT DISTINCT data FROM medicoes WHERE data NOT IN (SELECT data FROM medicoes WHERE banco = ?) ORDER BY data›.`},
faca:[
"Criar e rodar o ‹gerar_dados.py› duas vezes, com o mesmo número de medições nas duas",
"Consultar a origem pelo Python interativo (ou pelo DB Browser for SQLite)",
"Descobrir, com uma consulta, em quais dias o banco LAB não reportou",
"‹python conferir.py› mostra o passo 2 ok; commit feito"
],
q:[
["Por que rodar o gerar_dados.py duas vezes não duplica as medições?",["A chave primária (data, banco) com INSERT OR IGNORE","Porque o script apaga o banco antes de gravar","Porque o SQLite não aceita duas gravações no mesmo dia","Porque a segunda execução não encontra dados novos"],0,"É uma carga idempotente."],
["Para que serve o argparse?",["Receber opções da linha de comando","Ler variáveis de ambiente","Ler o arquivo de configuração","Validar os tipos das colunas"],0,"Ex.: ‹--dias 90›."],
["Antes de construir o pipeline, vale:",["Criar logo o painel, para ver o resultado","Escrever todos os testes","Definir a frequência do agendamento","Explorar a origem com consultas"],3,"Conhecer os dados evita surpresas depois."]
]},

{id:"pg-3",t:"Passo 3: extração para a bronze",min:45,st:["pandas","logging","pathlib"],
prep:R`import pyarrow as _pa
import sqlite3 as _sq
_cn = _sq.connect("origem.db")
_cn.execute("CREATE TABLE medicoes(data TEXT, banco TEXT, gb REAL, PRIMARY KEY (data, banco))")
_cn.executemany("INSERT INTO medicoes VALUES (?, ?, ?)", [
    ("2026-12-01", "ERP_PROD", 410.2), ("2026-12-01", "DW", 197.9), ("2026-12-01", "LAB", 0.5),
    ("2026-12-02", "ERP_PROD", 410.8), ("2026-12-02", "DW", 198.3),
    ("2026-12-04", "ERP_PROD", 412.0), ("2026-12-04", "DW", 198.9), ("2026-12-04", "LAB", 0.5)])
_cn.commit()
_cn.close()
`,
body:R`
A extração copia os dados da origem para o lake **sem transformar nada**: é a camada bronze. Um dia por pasta, em Parquet, e com log.

Crie ‹extrair.py›:

~~~pyx
"""Extração: copia as medições da origem para a camada bronze, uma pasta por dia.

Idempotente: extrair o mesmo dia de novo substitui a pasta daquele dia.
Uso:  python extrair.py                      (hoje)
      python extrair.py --dia 2026-12-02
      python extrair.py --desde 2026-10-01     (backfill até hoje)
"""
import argparse
import logging
import shutil
import sqlite3
from datetime import date, timedelta
from pathlib import Path

import pandas as pd

BASE = Path(__file__).parent
ORIGEM = BASE / "dados" / "origem.db"
BRONZE = BASE / "dados" / "bronze" / "medicoes"

(BASE / "logs").mkdir(exist_ok=True)
logging.basicConfig(filename=BASE / "logs" / "pipeline.log", level=logging.INFO, encoding="utf-8",
                    format="%(asctime)s %(levelname)-7s extrair     %(message)s")


def extrair_dia(cn, dia):
    """Grava em bronze/medicoes/data=DIA/ as medições do dia. Devolve quantas linhas."""
    df = pd.read_sql("SELECT banco, gb FROM medicoes WHERE data = ?", cn, params=(dia,))
    destino = BRONZE / f"data={dia}"
    if destino.exists():
        shutil.rmtree(destino)                       # reprocessar substitui o dia inteiro
    if df.empty:
        logging.warning("%s: nenhuma medição na origem", dia)
        return 0
    destino.mkdir(parents=True)
    df.to_parquet(destino / "parte-0.parquet", index=False)
    logging.info("%s: %d linhas", dia, len(df))
    return len(df)


def main():
    p = argparse.ArgumentParser(description="Extrai da origem para a bronze.")
    p.add_argument("--dia", default=date.today().isoformat(), help="último dia (AAAA-MM-DD), padrão hoje")
    p.add_argument("--desde", help="primeiro dia, para extrair um período (backfill)")
    a = p.parse_args()

    fim = date.fromisoformat(a.dia)
    dia = date.fromisoformat(a.desde) if a.desde else fim
    total = 0
    cn = sqlite3.connect(ORIGEM)
    try:
        while dia <= fim:
            total += extrair_dia(cn, dia.isoformat())
            dia += timedelta(days=1)
    finally:
        cn.close()
    print(f"bronze: {total} linhas extraídas")


if __name__ == "__main__":
    main()
~~~

O que olhar com atenção:

- ‹extrair_dia› apaga a pasta do dia antes de gravar: extrair o mesmo dia de novo **substitui**, nunca duplica;
- o dia é um **parâmetro** (‹--dia›), não "hoje" escondido no código: dá para reprocessar qualquer dia;
- ‹--desde› faz o **backfill**: carrega o histórico de uma vez;
- o log vai para ‹logs/pipeline.log›, com data e hora.

## Rodando

Primeiro o histórico (troque pela data de 59 dias atrás):

~~~sh
python extrair.py --desde 2026-10-05
~~~

Depois, o dia de hoje (é o que vai rodar todo dia):

~~~sh
python extrair.py
~~~

Olhe o resultado: a pasta ‹dados/bronze/medicoes› deve ter uma subpasta ‹data=AAAA-MM-DD› por dia, e o log, uma linha por dia extraído.

~~~sh
dir dados\bronze\medicoes
type logs\pipeline.log
~~~

(No Linux/Mac: ‹ls› e ‹cat›.)

## Prove a idempotência

Rode ‹python extrair.py› três vezes seguidas. A pasta de hoje continua com **um** arquivo, e o total de linhas não muda. Esse teste simples é o que separa um pipeline confiável de um que duplica dado na primeira falha.

> Desafio do passo: rode ‹python extrair.py --dia 2020-01-01›. O que aparece no log? O que deveria acontecer se a origem estivesse fora do ar? (Dica: experimente renomear o ‹origem.db› e rodar.)
`,
ex:{mode:"py",
enun:R`
Revisão do passo, aqui na página. Aqui já existe um ‹origem.db› com as medições de 01, 02 e 04/12 (o dia 03 não tem nenhuma). Escreva, como no ‹extrair.py›:

- ‹extrair_dia(cn, dia, bronze)›: lê ‹banco› e ‹gb› das medições do ‹dia› (texto ‹AAAA-MM-DD›); **apaga** a pasta ‹bronze / f"data={dia}"› se ela existir; se houver linhas, cria a pasta e grava ‹parte-0.parquet› (sem o índice). Devolve o número de linhas: num dia sem dados, devolve 0 e não deixa pasta nenhuma;
- ‹extrair_periodo(cn, desde, ate, bronze)›: chama ‹extrair_dia› para cada dia de ‹desde› até ‹ate› (os dois inclusive, como texto) e devolve o total de linhas. É o backfill.
`,
start:R`import shutil
import sqlite3
from datetime import date, timedelta
from pathlib import Path

import pandas as pd

def extrair_dia(cn, dia, bronze):
    df = pd.read_sql("SELECT banco, gb FROM medicoes WHERE data = ?", cn, params=(dia,))
    destino = bronze / f"data={dia}"
    destino.mkdir(parents=True, exist_ok=True)
    df.to_parquet(destino / "parte-0.parquet", index=False)
    return len(df)

def extrair_periodo(cn, desde, ate, bronze):
    # TODO: um extrair_dia por dia, de desde até ate (inclusive)
    return 0

cn = sqlite3.connect("origem.db")
bronze = Path("bronze")
print("backfill:", extrair_periodo(cn, "2026-12-01", "2026-12-04", bronze), "linhas")
print("de novo, o dia 01:", extrair_dia(cn, "2026-12-01", bronze), "linhas")
print(sorted(p.relative_to(bronze).as_posix() for p in bronze.rglob("*.parquet")))
`,
check:R`import sqlite3
import pandas as pd
from pathlib import Path
c = sqlite3.connect("origem.db")
b = Path("bronze_teste")
arqs = lambda: sorted(p.relative_to(b).as_posix() for p in b.rglob("*") if p.is_file())
n = extrair_dia(c, "2026-12-01", b)
assert n == 3, f"O dia 01/12 tem 3 medições; extrair_dia devolveu {n}."
assert arqs() == ["data=2026-12-01/parte-0.parquet"], f"Deveria haver só data=2026-12-01/parte-0.parquet; há {arqs()}."
df = pd.read_parquet(b / "data=2026-12-01" / "parte-0.parquet")
assert sorted(df.columns) == ["banco", "gb"] and len(df) == 3, f"O Parquet deve ter as colunas banco e gb (sem índice) e 3 linhas; tem {list(df.columns)} e {len(df)}."
(b / "data=2026-12-01" / "velho.parquet").write_bytes(b"lixo de uma carga antiga")
for _ in range(3):
    extrair_dia(c, "2026-12-01", b)
assert arqs() == ["data=2026-12-01/parte-0.parquet"], f"Reextrair o dia deve substituir a pasta inteira (shutil.rmtree antes de gravar): sobrou {arqs()}."
(b / "data=2026-12-03").mkdir()
(b / "data=2026-12-03" / "parte-0.parquet").write_bytes(b"carga errada")
n = extrair_dia(c, "2026-12-03", b)
assert n == 0, f"O dia 03/12 não tem medições: extrair_dia deveria devolver 0; devolveu {n}."
assert not (b / "data=2026-12-03").exists(), "Num dia sem medições, a pasta antiga do dia deve sumir, e nenhuma pasta nova deve ser criada."
b = Path("bronze_periodo")
t = extrair_periodo(c, "2026-12-01", "2026-12-04", b)
assert t == 8, f"De 01 a 04/12 são 3 + 2 + 0 + 3 = 8 linhas; extrair_periodo devolveu {t}. O último dia (ate) entra?"
pastas = sorted(p.name for p in b.iterdir())
assert pastas == ["data=2026-12-01", "data=2026-12-02", "data=2026-12-04"], f"O backfill deveria criar as pastas dos dias 01, 02 e 04 (o 03 não tem dados); criou {pastas}."
`,
sol:R`import shutil
import sqlite3
from datetime import date, timedelta
from pathlib import Path

import pandas as pd

def extrair_dia(cn, dia, bronze):
    df = pd.read_sql("SELECT banco, gb FROM medicoes WHERE data = ?", cn, params=(dia,))
    destino = bronze / f"data={dia}"
    if destino.exists():
        shutil.rmtree(destino)                 # reprocessar substitui o dia inteiro
    if df.empty:
        return 0
    destino.mkdir(parents=True)
    df.to_parquet(destino / "parte-0.parquet", index=False)
    return len(df)

def extrair_periodo(cn, desde, ate, bronze):
    dia, fim, total = date.fromisoformat(desde), date.fromisoformat(ate), 0
    while dia <= fim:
        total += extrair_dia(cn, dia.isoformat(), bronze)
        dia += timedelta(days=1)
    return total

cn = sqlite3.connect("origem.db")
bronze = Path("bronze")
print("backfill:", extrair_periodo(cn, "2026-12-01", "2026-12-04", bronze), "linhas")
print("de novo, o dia 01:", extrair_dia(cn, "2026-12-01", bronze), "linhas")
print(sorted(p.relative_to(bronze).as_posix() for p in bronze.rglob("*.parquet")))
`,
dica:R`No ‹extrair_dia›, antes de gravar: ‹if destino.exists(): shutil.rmtree(destino)›; depois, ‹if df.empty: return 0› **antes** do ‹mkdir›. No período: ‹date.fromisoformat› nas duas pontas e um ‹while dia <= fim› somando ‹extrair_dia(cn, dia.isoformat(), bronze)›.`},
faca:[
"Criar o ‹extrair.py› e rodar o backfill com ‹--desde›",
"Ver as pastas ‹data=...› e as linhas no ‹logs/pipeline.log›",
"Rodar ‹python extrair.py› três vezes e confirmar que nada duplicou",
"Testar um dia sem dados e ver o WARNING no log",
"‹python conferir.py› mostra o passo 3 ok; commit feito"
],
q:[
["Por que a extração apaga a pasta do dia antes de gravar?",["Para economizar espaço em disco","Porque o Parquet não permite acrescentar linhas","Para ser idempotente: reprocessar substitui em vez de duplicar","Para não misturar dias diferentes no mesmo arquivo"],2,"Rodar uma ou dez vezes dá o mesmo resultado."],
["O que é o backfill?",["Reprocessar só o dia que falhou","Preencher os valores nulos","Carregar de uma vez os dias passados","Recriar a origem a partir do lake"],2,"Aqui, ‹--desde›."],
["Por que o dia é um parâmetro e não sempre 'hoje'?",["Para o script rodar mais rápido","Porque o agendador não sabe a data","Porque 'hoje' muda de fuso horário","Para poder reprocessar qualquer dia com o mesmo resultado"],3,"É o mesmo princípio do Airflow."]
]},

{id:"pg-4",t:"Passo 4: prata, ouro e qualidade",min:60,st:["pandas","numpy"],
prep:R`import pandas as pd
`,
body:R`
Agora a transformação: ler toda a bronze, **limpar** (prata), **testar a qualidade** e **resumir** por banco (ouro). O coração é a função ‹resumo›, que calcula para cada banco:

- ‹gb›: o tamanho mais recente;
- ‹cresc_dia›: quanto cresceu por dia, na média das últimas 2 semanas;
- ‹pct_uso›: o percentual do limite;
- ‹dias_ate_encher›: em quantos dias chega ao limite, nesse ritmo;
- ‹status›: ‹CRITICO› (90% ou mais), ‹ALERTA› (80% ou mais, ou enche em até 30 dias) ou ‹OK›.

Antes de criar o arquivo, entenda a lógica fazendo uma versão menor dela no exercício abaixo, aqui na página. Depois, no seu PC, você cria o arquivo completo.

## O arquivo completo

Crie ‹transformar.py›:

~~~pyx
"""Transformação: bronze -> prata (limpa) -> ouro (resumo por banco), com testes de qualidade.

Uso:  python transformar.py
"""
import logging
import sqlite3
import sys
from datetime import date, timedelta
from pathlib import Path

import numpy as np
import pandas as pd

BASE = Path(__file__).parent
DADOS = BASE / "dados"

(BASE / "logs").mkdir(exist_ok=True)
logging.basicConfig(filename=BASE / "logs" / "pipeline.log", level=logging.INFO, encoding="utf-8",
                    format="%(asctime)s %(levelname)-7s transformar %(message)s")


def limpar(bruto):
    """Bronze -> prata: tipos certos, nomes padronizados, sem inválidos e sem duplicatas."""
    df = bruto.copy()
    df["data"] = pd.to_datetime(df["data"].astype(str))
    df["banco"] = df["banco"].astype(str).str.strip().str.upper()
    df["gb"] = pd.to_numeric(df["gb"], errors="coerce")
    df = df[df["gb"].notna() & (df["gb"] >= 0)]
    df = df.drop_duplicates(["data", "banco"], keep="last")
    return df.sort_values(["banco", "data"]).reset_index(drop=True)[["data", "banco", "gb"]]


def resumo(prata, bancos, janela=14):
    """Prata -> ouro: tamanho atual, crescimento por dia, uso do limite e status de cada banco."""
    linhas = []
    for banco, g in prata.groupby("banco"):
        g = g.sort_values("data").tail(janela)
        atual = g["gb"].iloc[-1]
        dias = (g["data"].iloc[-1] - g["data"].iloc[0]).days
        cresc = (atual - g["gb"].iloc[0]) / dias if dias > 0 else 0.0
        linhas.append({"banco": banco, "ultima_data": g["data"].iloc[-1], "gb": atual,
                       "cresc_dia": round(cresc, 3)})
    r = pd.DataFrame(linhas).merge(bancos, on="banco", how="left")
    r["pct_uso"] = (100 * r["gb"] / r["limite_gb"]).round(1)
    livre = r["limite_gb"] - r["gb"]
    r["dias_ate_encher"] = np.where(r["cresc_dia"] > 0, np.maximum(np.floor(livre / r["cresc_dia"]), 0), np.nan)
    r["status"] = np.select(
        [r["pct_uso"] >= 90, (r["pct_uso"] >= 80) | (r["dias_ate_encher"] <= 30)],
        ["CRITICO", "ALERTA"], default="OK")
    return r.sort_values("pct_uso", ascending=False).reset_index(drop=True)


def checar(prata, hoje):
    """Testes de qualidade. Devolve (erros, avisos)."""
    erros, avisos = [], []
    if prata.empty:
        return ["prata vazia"], avisos
    if prata.duplicated(["data", "banco"]).any():
        erros.append("medições duplicadas (data, banco)")
    if prata["data"].max() < pd.Timestamp(hoje - timedelta(days=1)):
        erros.append(f"dados velhos: última data {prata['data'].max():%Y-%m-%d}")
    ultimo = prata[prata["data"] == prata["data"].max()]
    faltando = sorted(set(prata["banco"]) - set(ultimo["banco"]))
    if faltando:
        avisos.append(f"sem medição no último dia: {', '.join(faltando)}")
    return erros, avisos


def main():
    bruto = pd.read_parquet(DADOS / "bronze" / "medicoes")
    with sqlite3.connect(DADOS / "origem.db") as cn:
        bancos = pd.read_sql("SELECT banco, servidor, limite_gb FROM bancos", cn)

    prata = limpar(bruto)
    erros, avisos = checar(prata, date.today())
    for a in avisos:
        logging.warning("qualidade: %s", a)
    if erros:
        for e in erros:
            logging.error("qualidade: %s", e)
        print("FALHA na qualidade:", "; ".join(erros))
        sys.exit(1)
    logging.info("qualidade: ok (%d avisos)", len(avisos))

    ouro = resumo(prata, bancos)
    (DADOS / "prata").mkdir(parents=True, exist_ok=True)
    (DADOS / "ouro").mkdir(parents=True, exist_ok=True)
    prata.to_parquet(DADOS / "prata" / "medicoes.parquet", index=False)
    ouro.to_parquet(DADOS / "ouro" / "resumo.parquet", index=False)
    logging.info("prata: %d linhas | ouro: %d bancos", len(prata), len(ouro))
    print(f"prata: {len(prata)} linhas | ouro: {len(ouro)} bancos")
    print(ouro[["banco", "gb", "pct_uso", "cresc_dia", "dias_ate_encher", "status"]].to_string(index=False))


if __name__ == "__main__":
    main()
~~~

Repare nas três funções separadas (‹limpar›, ‹resumo›, ‹checar›) e no ‹main› que só as chama: é isso que vai permitir testar cada uma no passo 5. E no ‹sys.exit(1)› quando a qualidade falha: o pipeline **para** em vez de publicar um painel com dado errado.

~~~sh
python transformar.py
~~~

A saída mostra o resumo. Abra o ‹logs/pipeline.log›: deve ter um aviso sobre o banco LAB (que às vezes não reporta) e a linha "qualidade: ok".

> Experimente quebrar a qualidade de propósito: apague as pastas dos últimos 3 dias da bronze e rode o ‹transformar.py›. Ele deve falhar com "dados velhos". Depois rode o ‹extrair.py --desde› de novo para consertar.
`,
ex:{mode:"py",
enun:R`
Escreva uma versão simples de ‹resumo(prata, bancos)›. ‹prata› tem as colunas ‹data› (datetime), ‹banco› e ‹gb›; ‹bancos› tem ‹banco› e ‹limite_gb›. Devolva um DataFrame com uma linha por banco e as colunas ‹banco›, ‹gb› (o mais recente), ‹cresc_dia› (diferença entre o último e o primeiro valor, dividida pelo número de dias entre eles; 0 se for o mesmo dia), ‹pct_uso› (arredondado a 1 casa) e ‹status› (‹"CRITICO"› se pct_uso >= 90, ‹"ALERTA"› se >= 80, senão ‹"OK"›).
`,
start:R`import numpy as np
import pandas as pd

def resumo(prata, bancos):
    linhas = []
    for banco, g in prata.groupby("banco"):
        g = g.sort_values("data")
        # complete: atual, dias, cresc
        pass
    r = pd.DataFrame(linhas)
    # junte com bancos, calcule pct_uso e status
    return r


prata = pd.DataFrame({
    "data": pd.to_datetime(["2026-12-01", "2026-12-11"] * 3),
    "banco": ["A", "A", "B", "B", "C", "C"],
    "gb": [80.0, 90.0, 10.0, 10.0, 70.0, 82.0],
})
bancos = pd.DataFrame({"banco": ["A", "B", "C"], "limite_gb": [100, 100, 100]})
print(resumo(prata, bancos))
`,
check:R`import pandas as pd
p = pd.DataFrame({"data": pd.to_datetime(["2026-12-01", "2026-12-11"] * 3), "banco": ["A", "A", "B", "B", "C", "C"], "gb": [80.0, 90.0, 10.0, 10.0, 70.0, 82.0]})
b = pd.DataFrame({"banco": ["A", "B", "C"], "limite_gb": [100, 100, 100]})
r = resumo(p, b)
assert isinstance(r, pd.DataFrame) and len(r) == 3, "Devolva um DataFrame com uma linha por banco."
for c in ["banco", "gb", "cresc_dia", "pct_uso", "status"]:
    assert c in r.columns, f"Falta a coluna {c}."
r = r.set_index("banco")
assert r.loc["A", "gb"] == 90.0, "gb deve ser o valor mais recente (90 para o banco A)."
assert r.loc["A", "cresc_dia"] == 1.0, f"A cresceu 10 GB em 10 dias: cresc_dia = 1.0; veio {r.loc['A', 'cresc_dia']}."
assert r.loc["B", "cresc_dia"] == 0.0, "B não cresceu: cresc_dia = 0.0."
assert r.loc["A", "status"] == "CRITICO" and r.loc["C", "status"] == "ALERTA" and r.loc["B", "status"] == "OK", f"Status esperados: A CRITICO (90%), C ALERTA (82%), B OK. Vieram {r['status'].to_dict()}."
um = pd.DataFrame({"data": pd.to_datetime(["2026-12-01"]), "banco": ["A"], "gb": [5.0]})
assert resumo(um, b).set_index("banco").loc["A", "cresc_dia"] == 0.0, "Com uma medição só (0 dias), cresc_dia deve ser 0."
`,
sol:R`import numpy as np
import pandas as pd

def resumo(prata, bancos):
    linhas = []
    for banco, g in prata.groupby("banco"):
        g = g.sort_values("data")
        atual = g["gb"].iloc[-1]
        dias = (g["data"].iloc[-1] - g["data"].iloc[0]).days
        cresc = (atual - g["gb"].iloc[0]) / dias if dias > 0 else 0.0
        linhas.append({"banco": banco, "gb": atual, "cresc_dia": cresc})
    r = pd.DataFrame(linhas).merge(bancos, on="banco", how="left")
    r["pct_uso"] = (100 * r["gb"] / r["limite_gb"]).round(1)
    r["status"] = np.select([r["pct_uso"] >= 90, r["pct_uso"] >= 80], ["CRITICO", "ALERTA"], default="OK")
    return r


prata = pd.DataFrame({
    "data": pd.to_datetime(["2026-12-01", "2026-12-11"] * 3),
    "banco": ["A", "A", "B", "B", "C", "C"],
    "gb": [80.0, 90.0, 10.0, 10.0, 70.0, 82.0],
})
bancos = pd.DataFrame({"banco": ["A", "B", "C"], "limite_gb": [100, 100, 100]})
print(resumo(prata, bancos))
`,
dica:R`No laço: ‹atual = g["gb"].iloc[-1]›, ‹dias = (g["data"].iloc[-1] - g["data"].iloc[0]).days›. Depois: ‹merge› com ‹bancos›, ‹pct_uso› com ‹.round(1)› e ‹np.select› para o status.`},
faca:[
"Fazer o exercício desta página até passar na verificação",
"Criar o ‹transformar.py› e rodar; conferir o resumo na tela",
"Achar no ‹logs/pipeline.log› o aviso do banco LAB e a linha de qualidade ok",
"Quebrar a qualidade de propósito (apagar dias da bronze), ver o erro, e consertar",
"‹python conferir.py› mostra o passo 4 ok; commit feito"
],
q:[
["Por que o transformar.py para (sys.exit(1)) quando a qualidade falha?",["Para liberar a memória do pandas","Para o agendador tentar de novo na hora","Para não publicar dado errado no painel","Para apagar a prata do dia"],2,"Melhor vermelho do que verde com número errado. O código de saída diferente de 0 é o que o agendador enxerga como falha."],
["Por que separar limpar, resumo e checar em funções?",["Para o script rodar mais rápido","Para poder rodar cada uma num processo","Para testar cada uma isoladamente","Porque o pandas exige"],2,"É o que o passo 5 usa."],
["O que vai para a camada prata?",["O dado limpo, tipado e sem duplicatas","O dado bruto, como veio","O resumo por banco","Só as linhas com problema"],0,"O resumo é o ouro."]
]},

{id:"pg-5",t:"Passo 5: testes automatizados",min:40,st:["python"],tr:[],
body:R`
O ‹transformar.py› funciona hoje. Os testes garantem que ele **continue** funcionando quando você (ou outra pessoa) mexer nele daqui a três meses.

Crie ‹test_transformar.py›, na mesma pasta:

~~~pyx
import pandas as pd

from transformar import checar, limpar, resumo


def test_limpar_padroniza_e_remove_invalidos():
    bruto = pd.DataFrame({
        "data": ["2026-12-01", "2026-12-01", "2026-12-01", "2026-12-02"],
        "banco": [" erp ", "ERP", "DW", "DW"],
        "gb": [10.0, 11.0, "n/d", -5],
    })
    df = limpar(bruto)
    assert df["banco"].tolist() == ["ERP"]           # DW: 'n/d' e negativo saem
    assert df["gb"].tolist() == [11.0]               # duplicata: fica a última


def test_resumo_status_e_previsao():
    prata = pd.DataFrame({
        "data": pd.to_datetime(["2026-12-01", "2026-12-11"] * 2),
        "banco": ["A", "A", "B", "B"],
        "gb": [80.0, 90.0, 10.0, 10.0],
    })
    bancos = pd.DataFrame({"banco": ["A", "B"], "servidor": ["S1", "S2"], "limite_gb": [100, 100]})
    r = resumo(prata, bancos).set_index("banco")
    assert r.loc["A", "cresc_dia"] == 1.0
    assert r.loc["A", "dias_ate_encher"] == 10
    assert r.loc["A", "status"] == "CRITICO"         # 90% do limite
    assert r.loc["B", "status"] == "OK"
    assert pd.isna(r.loc["B", "dias_ate_encher"])     # não cresce: não enche


def test_checar_dados_velhos():
    prata = pd.DataFrame({"data": pd.to_datetime(["2026-11-01"]), "banco": ["A"], "gb": [1.0]})
    erros, _ = checar(prata, pd.Timestamp("2026-12-01").date())
    assert erros and "velhos" in erros[0]
~~~

Cada teste monta uma tabelinha pequena, com um caso conhecido, e confere o resultado. Rode:

~~~sh
python -m pytest -q
~~~

O esperado: ‹3 passed›.

## Veja um teste falhar

O teste só vale se ele **pega o erro**. No ‹transformar.py›, troque ‹r["pct_uso"] >= 90› por ‹r["pct_uso"] > 90› e rode o pytest de novo. Um teste deve falhar, mostrando o valor esperado e o obtido. Desfaça a mudança.

## Escreva o seu

Acrescente pelo menos mais um teste, por exemplo:

- um banco com crescimento que enche em menos de 30 dias deve ficar ‹ALERTA›, mesmo abaixo de 80%;
- ‹checar› deve avisar quando um banco não tem medição no último dia.

> No VS Code, o ícone de frasco (Testing) na barra lateral encontra os testes e roda um por um, com o botão de depurar. Vale explorar.
`,
ex:{mode:"py",
enun:R`
Revisão do passo, aqui na página: escrever testes que **pegam erro**. A função ‹classificar(pct_uso, dias_ate_encher)› segue a regra do ‹transformar.py›:

- ‹"CRITICO"› com 90% ou mais;
- ‹"ALERTA"› com 80% ou mais, **ou** se enche em até 30 dias (‹dias_ate_encher <= 30›);
- ‹"OK"› no resto. ‹dias_ate_encher› é ‹None› quando o banco não cresce (nunca enche).

Escreva funções ‹test_...› com ‹assert›, como no pytest. A verificação roda os seus testes contra a função certa (todos têm de passar) e contra **5 versões com um erro cada** (por exemplo, ‹> 90› no lugar de ‹>= 90›). Cada versão errada precisa ser pega por pelo menos um teste. Pense nos **limites exatos** e no ‹None›.
`,
start:R`def classificar(pct_uso, dias_ate_encher):
    if pct_uso >= 90:
        return "CRITICO"
    if pct_uso >= 80 or (dias_ate_encher is not None and dias_ate_encher <= 30):
        return "ALERTA"
    return "OK"


def test_ok_longe_do_limite():
    assert classificar(50, 200) == "OK"

# TODO: mais testes, nos limites exatos e com dias_ate_encher=None


for nome, f in list(globals().items()):
    if nome.startswith("test_"):
        f()
        print("passou:", nome)
`,
check:R`testes = {n: f for n, f in list(globals().items()) if n.startswith("test_") and callable(f)}
assert len(testes) >= 3, f"Escreva pelo menos 3 funções test_...; há {len(testes)}."
_certa = classificar
for n, f in testes.items():
    try:
        f()
    except AssertionError:
        raise AssertionError(f"O teste {n} falhou contra a função CERTA. Confira o valor esperado nele.")
def _m1(p, d):
    return "CRITICO" if p > 90 else ("ALERTA" if p >= 80 or (d is not None and d <= 30) else "OK")
def _m2(p, d):
    return "CRITICO" if p >= 90 else ("ALERTA" if p > 80 or (d is not None and d <= 30) else "OK")
def _m3(p, d):
    return "CRITICO" if p >= 90 else ("ALERTA" if p >= 80 or (d is not None and d < 30) else "OK")
def _m4(p, d):
    return "CRITICO" if p >= 90 else ("ALERTA" if p >= 80 else "OK")
def _m5(p, d):
    return "CRITICO" if p >= 90 else ("ALERTA" if p >= 80 or d is None or d <= 30 else "OK")
mutantes = [(_m1, "CRITICO com > 90 em vez de >= 90"), (_m2, "ALERTA com > 80 em vez de >= 80"),
            (_m3, "dias < 30 em vez de <= 30"), (_m4, "esquece a regra dos dias até encher"),
            (_m5, "banco que não cresce (None) vira ALERTA")]
vivos = []
for m, desc in mutantes:
    globals()["classificar"] = m
    pegou = False
    for f in testes.values():
        try:
            f()
        except Exception:
            pegou = True
            break
    if not pegou:
        vivos.append(desc)
globals()["classificar"] = _certa
assert not vivos, f"Seus testes passaram em versões erradas da função: {'; '.join(vivos)}. Escreva um teste que pegue cada uma."
`,
sol:R`def classificar(pct_uso, dias_ate_encher):
    if pct_uso >= 90:
        return "CRITICO"
    if pct_uso >= 80 or (dias_ate_encher is not None and dias_ate_encher <= 30):
        return "ALERTA"
    return "OK"


def test_ok_longe_do_limite():
    assert classificar(50, 200) == "OK"

def test_critico_exatamente_em_90():
    assert classificar(90, None) == "CRITICO"
    assert classificar(89.9, None) == "ALERTA"

def test_alerta_exatamente_em_80():
    assert classificar(80, None) == "ALERTA"
    assert classificar(79.9, None) == "OK"

def test_alerta_quando_enche_em_ate_30_dias():
    assert classificar(50, 30) == "ALERTA"
    assert classificar(50, 31) == "OK"

def test_banco_que_nao_cresce_fica_ok():
    assert classificar(50, None) == "OK"


for nome, f in list(globals().items()):
    if nome.startswith("test_"):
        f()
        print("passou:", nome)
`,
dica:R`Um teste por fronteira: ‹classificar(90, None) == "CRITICO"› pega o ‹> 90›; ‹classificar(80, None) == "ALERTA"› pega o ‹> 80›; ‹classificar(50, 30) == "ALERTA"› pega o ‹< 30› e o esquecimento da regra dos dias; ‹classificar(50, None) == "OK"› pega o ‹None› virando alerta.`,
porque:R`É a ideia do "quebre de propósito" desta aula, feita de forma sistemática: chama-se **teste de mutação**. Um teste que só confere um caso no meio da faixa (como o ‹test_ok_longe_do_limite›) passa até com a regra errada. Os erros de verdade moram nas fronteiras.`},
faca:[
"Criar o ‹test_transformar.py› e ver ‹3 passed›",
"Quebrar o código de propósito, ver um teste falhar e desfazer",
"Escrever pelo menos um teste novo, seu",
"Rodar os testes pelo painel Testing do VS Code",
"‹python conferir.py› mostra o passo 5 ok; commit feito"
],
q:[
["O que um teste bom faz?",["Falha quando o código quebra a regra","Passa sempre que o código roda sem erro","Cobre todas as linhas do arquivo","Roda contra os dados de produção"],0,"Se nunca falha, não protege nada."],
["Por que os testes usam tabelinhas pequenas e não os dados reais?",["Porque o pytest não lê Parquet","Porque os dados reais têm informação sensível","Para o teste caber na tela","Resultado conhecido e teste rápido e estável"],3,"O teste não pode depender do dia em que roda."],
["Qual comando roda os testes?",["python test_transformar.py","pip test","python -m pytest","python -m unittest pytest"],2,"O pytest acha os arquivos test_*.py sozinho. Rodar o arquivo direto só define as funções, não executa os testes."]
]},

{id:"pg-6",t:"Passo 6: o painel",min:40,st:["Streamlit"],
prep:R`from pathlib import Path
Path("ouro.csv").write_text("""${OURO}""", encoding="utf-8")
`,
stl:{arquivos:{"ouro.csv":OURO}},
body:R`
Hora de mostrar o resultado. O painel lê **só o ouro e a prata** (nunca a origem): é rápido e não pesa no sistema.

Crie ‹painel.py›:

~~~pyx
"""Painel do monitor de bancos.  Uso: streamlit run painel.py"""
from pathlib import Path

import pandas as pd
import streamlit as st

DADOS = Path(__file__).parent / "dados"

st.set_page_config(page_title="Monitor de bancos", layout="wide")
st.title("Monitor de bancos")


@st.cache_data(ttl=300)
def carregar():
    ouro = pd.read_parquet(DADOS / "ouro" / "resumo.parquet")
    prata = pd.read_parquet(DADOS / "prata" / "medicoes.parquet")
    return ouro, prata


ouro, prata = carregar()

servidores = st.sidebar.multiselect("Servidor", sorted(ouro["servidor"].dropna().unique()))
if servidores:
    ouro = ouro[ouro["servidor"].isin(servidores)]
    prata = prata[prata["banco"].isin(ouro["banco"])]

c1, c2, c3, c4 = st.columns(4)
c1.metric("Bancos", len(ouro))
c2.metric("Total (GB)", f"{ouro['gb'].sum():,.1f}")
c3.metric("Em alerta", int((ouro["status"] == "ALERTA").sum()))
c4.metric("Críticos", int((ouro["status"] == "CRITICO").sum()))

st.subheader("Situação de cada banco")
st.dataframe(
    ouro[["banco", "servidor", "gb", "limite_gb", "pct_uso", "cresc_dia", "dias_ate_encher", "status"]],
    hide_index=True, width="stretch",
)

st.subheader("Crescimento")
escolhidos = st.multiselect("Bancos", sorted(prata["banco"].unique()), default=list(ouro["banco"].head(3)))
if escolhidos:
    serie = prata[prata["banco"].isin(escolhidos)].pivot_table(index="data", columns="banco", values="gb")
    st.line_chart(serie)

st.caption(f"Última atualização dos dados: {ouro['ultima_data'].max():%d/%m/%Y}")
~~~

~~~sh
streamlit run painel.py
~~~

O navegador abre em ‹http://localhost:8501›. Teste o filtro de servidor e a escolha de bancos no gráfico. Para parar o painel: ‹Ctrl+C› no terminal.

## Melhore você mesmo

O painel é deliberadamente simples. Escolha uma ou duas melhorias e faça sem guia, consultando a documentação do Streamlit (docs.streamlit.io):

- destacar em vermelho as linhas com status ‹CRITICO›;
- uma aba (‹st.tabs›) só com os bancos em alerta;
- um seletor de período para o gráfico;
- mostrar há quantos dias foi a última medição de cada banco.

> Mudou o ‹painel.py›? O Streamlit mostra "Source file changed" no canto: clique em "Rerun" (ou "Always rerun").
`,
ex:{mode:"stl",
enun:R`
Revisão do passo, aqui na página: uma das melhorias da lista, conferida pelo ‹AppTest› (como na aula tl-5). O código abaixo é um ‹painel.py› menor, que lê o ouro de ‹ouro.csv› (aqui o ouro vem em CSV para caber na página; no seu PC é o Parquet). Complete:

1. mais duas métricas: ‹"Em alerta"› (quantos bancos com status ‹ALERTA›) e ‹"Críticos"› (quantos com ‹CRITICO›), depois do filtro;
2. duas abas, ‹st.tabs(["Todos", "Atenção"])›. Em **Todos**, a tabela com todos os bancos. Em **Atenção**, a tabela só com os bancos em ‹ALERTA› ou ‹CRITICO›, do maior ‹pct_uso› para o menor; se não houver nenhum, ‹st.success("Nenhum banco em alerta.")› no lugar da tabela.

**▶ Abrir o painel** mostra a tela de verdade.
`,
start:R`import pandas as pd
import streamlit as st

st.title("Monitor de bancos")

@st.cache_data
def carregar():
    return pd.read_csv("ouro.csv")

ouro = carregar()

servidores = st.sidebar.multiselect("Servidor", sorted(ouro["servidor"].unique()))
if servidores:
    ouro = ouro[ouro["servidor"].isin(servidores)]

c1, c2, c3 = st.columns(3)
c1.metric("Bancos", len(ouro))
# TODO 1: as métricas "Em alerta" e "Críticos"

# TODO 2: as abas "Todos" e "Atenção"
st.dataframe(ouro, hide_index=True)
`,
check:R`assert not at.exception, f"O painel deu erro ao rodar ({at.exception[0].proto.type}: {at.exception[0].message}). Clique em ▶ Rodar para ver a linha."
for rot, esp in [("Bancos", "6"), ("Em alerta", "2"), ("Críticos", "1")]:
    v = _metrica(at, rot)
    assert v is not None, f"Falta a métrica «{rot}» (st.metric)."
    assert v == esp, f"Sem filtro, a métrica «{rot}» deveria mostrar {esp}; mostrou {v}."
assert [t.label for t in at.tabs] == ["Todos", "Atenção"], f"O painel deve ter as abas «Todos» e «Atenção» (st.tabs), nessa ordem; tem {[t.label for t in at.tabs]}."
todos, atencao = at.tabs
assert len(todos.dataframe) == 1 and len(todos.dataframe[0].value) == 6, "A aba «Todos» deve ter uma tabela com os 6 bancos."
assert len(atencao.dataframe) == 1, "A aba «Atenção» deve ter uma tabela (st.dataframe) com os bancos em alerta."
b = list(atencao.dataframe[0].value["banco"])
assert b == ["DW", "MES", "FIN"], f"Na aba «Atenção», os bancos em ALERTA ou CRITICO, do maior pct_uso para o menor: DW, MES e FIN. Veio {b}."
assert len(at.dataframe) == 2, f"O painel deve ter só as duas tabelas, uma em cada aba; tem {len(at.dataframe)}. A tabela de antes das abas ficou sobrando?"
_widget(at, "multiselect", "Servidor").select("SRVSQL01").run()
assert not at.exception, f"Depois de escolher SRVSQL01 no filtro, o painel deu erro: {at.exception[0].message}."
obtido = [_metrica(at, r) for r in ["Bancos", "Em alerta", "Críticos"]]
assert obtido == ["2", "0", "0"], f"Só com SRVSQL01: 2 bancos, 0 em alerta e 0 críticos; veio {obtido}. As métricas usam o ouro já filtrado?"
atencao = at.tabs[1]
assert not atencao.dataframe and [s.value for s in atencao.success] == ["Nenhum banco em alerta."], "Sem nenhum banco em alerta, a aba «Atenção» mostra só st.success(\"Nenhum banco em alerta.\"), sem tabela."
`,
sol:R`import pandas as pd
import streamlit as st

st.title("Monitor de bancos")

@st.cache_data
def carregar():
    return pd.read_csv("ouro.csv")

ouro = carregar()

servidores = st.sidebar.multiselect("Servidor", sorted(ouro["servidor"].unique()))
if servidores:
    ouro = ouro[ouro["servidor"].isin(servidores)]

c1, c2, c3 = st.columns(3)
c1.metric("Bancos", len(ouro))
c2.metric("Em alerta", int((ouro["status"] == "ALERTA").sum()))
c3.metric("Críticos", int((ouro["status"] == "CRITICO").sum()))

todos, atencao = st.tabs(["Todos", "Atenção"])
with todos:
    st.dataframe(ouro, hide_index=True)
with atencao:
    alerta = ouro[ouro["status"].isin(["ALERTA", "CRITICO"])].sort_values("pct_uso", ascending=False)
    if alerta.empty:
        st.success("Nenhum banco em alerta.")
    else:
        st.dataframe(alerta, hide_index=True)
`,
dica:R`As métricas: ‹int((ouro["status"] == "ALERTA").sum())›. As abas: ‹todos, atencao = st.tabs(["Todos", "Atenção"])› e depois ‹with todos:› e ‹with atencao:›, com o que vai dentro de cada uma indentado. Os bancos em alerta: ‹ouro[ouro["status"].isin(["ALERTA", "CRITICO"])].sort_values("pct_uso", ascending=False)›.`},
faca:[
"Criar o ‹painel.py› e abrir com ‹streamlit run painel.py›",
"Testar o filtro de servidor e o gráfico",
"Fazer pelo menos uma melhoria da lista, sozinho, consultando a documentação",
"‹python conferir.py› mostra o passo 6 ok; commit feito"
],
q:[
["Por que o painel lê o ouro e não a origem?",["Porque o Streamlit não lê SQLite","É rápido e não pesa no sistema de origem","Porque a origem não tem as colunas do painel","Por segurança apenas"],1,"Cada camada tem o seu consumidor."],
["Como parar o painel?",["Ctrl+C no terminal","Fechar a aba do navegador","Clicar em Stop no menu do Streamlit","Fechar o VS Code"],0,"O navegador é só a tela; o servidor roda no terminal."],
["Onde aprender a fazer uma melhoria nova?",["Num curso pago sobre Streamlit","No código-fonte do Streamlit","Na documentação oficial (docs.streamlit.io)","Copiando painéis prontos do GitHub"],2,"Ler documentação é uma habilidade que se treina."]
]},

{id:"pg-7",t:"Passo 7: automatizar e publicar",min:60,st:["APScheduler"],
body:R`
## Um comando para tudo

Crie ‹pipeline.py›, que roda os passos na ordem e para no primeiro erro:

~~~pyx
"""Roda o pipeline inteiro, na ordem, e para no primeiro erro.  Uso: python pipeline.py"""
import subprocess
import sys
from pathlib import Path

BASE = Path(__file__).parent
PASSOS = [
    ["gerar_dados.py"],        # no mundo real, este passo não existe: a origem é o sistema
    ["extrair.py"],
    ["transformar.py"],
]

for passo in PASSOS:
    print(f"==> {' '.join(passo)}")
    r = subprocess.run([sys.executable, *passo], cwd=BASE)
    if r.returncode != 0:
        print(f"Pipeline parou em {passo[0]} (código {r.returncode}). Veja logs/pipeline.log")
        sys.exit(r.returncode)
print("Pipeline concluído.")
~~~

~~~sh
python pipeline.py
~~~

## Rodar sozinho todo dia

No Windows, crie uma tarefa no **Agendador de Tarefas** (ou pelo terminal, ajustando o caminho):

~~~sh
schtasks /Create /TN "Monitor de bancos" /SC DAILY /ST 07:00 /TR "C:\projetos\monitor-bancos\.venv\Scripts\python.exe C:\projetos\monitor-bancos\pipeline.py"
~~~

Repare: o Python **do venv** e caminhos completos. Para testar sem esperar o dia seguinte, clique com o direito na tarefa → Executar, e confira o ‹logs/pipeline.log›. No Linux, a mesma linha vai no ‹crontab -e›.

## README: a vitrine

O ‹README.md› é a primeira coisa que alguém vê no GitHub. Escreva com as suas palavras; use este esqueleto:

~~~txt
# Monitor de bancos de dados

Coleta diariamente o tamanho de cada banco, guarda o histórico em camadas
(bronze, prata e ouro em Parquet), calcula o crescimento, prevê quando
cada banco atinge o limite e mostra tudo num painel.

## Arquitetura
(cole aqui um desenho: origem -> bronze -> prata -> ouro -> painel)

## Como rodar
    python -m venv .venv
    .venv\Scripts\activate
    python -m pip install -r requirements.txt
    python pipeline.py
    streamlit run painel.py

## Decisões
- Extração idempotente por dia (reprocessar substitui o dia).
- Testes de qualidade param o pipeline antes de publicar dado errado.
- ...

## O que eu faria com mais tempo
- ...
~~~

## Publicar no GitHub

1. Em github.com, **New repository** → nome ‹monitor-bancos›, sem README (você já tem).
2. No terminal:

~~~sh
git add .
git commit -m "Passo 7: pipeline, agendamento e README"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/monitor-bancos.git
git push -u origin main
~~~

3. Abra o repositório no navegador e confira se o README aparece bonito. Tire um print do painel e coloque no README (‹![painel](painel.png)›).

Rode ‹python conferir.py› uma última vez: os 7 passos devem estar ‹[ok]›.

> Este repositório já é um projeto de portfólio. Mas o que vai impressionar de verdade é a próxima aula: o que você fizer **sem guia**.
`,
ex:{mode:"py",
enun:R`
Revisão do passo, aqui na página: a lógica do ‹pipeline.py›, sem rodar processos de verdade. Escreva ‹rodar_pipeline(passos, executar)›:

- para cada passo, na ordem, imprime ‹==> nome› e chama ‹executar(nome)›, que devolve o **código de saída** do passo (0 é sucesso);
- no primeiro código diferente de 0, imprime ‹Pipeline parou em NOME (código N). Veja logs/pipeline.log›, **não roda os passos seguintes** e devolve esse código;
- se todos derem 0, imprime ‹Pipeline concluído.› e devolve 0.

No ‹pipeline.py› de verdade, o ‹executar› é o ‹subprocess.run›, e o código devolvido vai para o ‹sys.exit›: é assim que o Agendador de Tarefas (ou o cron) fica sabendo que falhou.
`,
start:R`def rodar_pipeline(passos, executar):
    for passo in passos:
        print(f"==> {passo}")
        executar(passo)
    print("Pipeline concluído.")
    return 0


def executar_de_mentira(passo):
    print(f"    (rodando {passo})")
    return 2 if passo == "extrair.py" else 0

codigo = rodar_pipeline(["gerar_dados.py", "extrair.py", "transformar.py"], executar_de_mentira)
print("código de saída:", codigo)
`,
check:R`rodados = []
def _ok(p):
    rodados.append(p)
    return 0
assert rodar_pipeline(["a.py", "b.py", "c.py"], _ok) == 0, "Com todos os passos dando 0, rodar_pipeline deve devolver 0."
assert rodados == ["a.py", "b.py", "c.py"], f"Todos os passos devem rodar, na ordem; rodaram {rodados}."
rodados.clear()
def _falha_no_b(p):
    rodados.append(p)
    return 3 if p == "b.py" else 0
r = rodar_pipeline(["a.py", "b.py", "c.py"], _falha_no_b)
assert r == 3, f"Quando o b.py devolve 3, rodar_pipeline deve devolver 3; devolveu {r}."
assert rodados == ["a.py", "b.py"], f"Depois de uma falha, os passos seguintes não podem rodar; rodaram {rodados}."
assert codigo == 2, f"No exemplo, o extrair.py falha com 2: o código de saída deveria ser 2; foi {codigo}."
assert "Pipeline parou em extrair.py (código 2)" in _saida, "No exemplo, a saída deveria ter «Pipeline parou em extrair.py (código 2). Veja logs/pipeline.log»."
assert "(rodando transformar.py)" not in _saida, "No exemplo, o transformar.py não pode rodar depois que o extrair.py falhou."
assert "Pipeline concluído." not in _saida, "Quando um passo falha, não imprima «Pipeline concluído.»."
`,
sol:R`def rodar_pipeline(passos, executar):
    for passo in passos:
        print(f"==> {passo}")
        codigo = executar(passo)
        if codigo != 0:
            print(f"Pipeline parou em {passo} (código {codigo}). Veja logs/pipeline.log")
            return codigo
    print("Pipeline concluído.")
    return 0


def executar_de_mentira(passo):
    print(f"    (rodando {passo})")
    return 2 if passo == "extrair.py" else 0

codigo = rodar_pipeline(["gerar_dados.py", "extrair.py", "transformar.py"], executar_de_mentira)
print("código de saída:", codigo)
`,
dica:R`Guarde o retorno: ‹codigo = executar(passo)›. Logo depois, ‹if codigo != 0:›, imprima a mensagem e ‹return codigo›: o ‹return› sai da função e o laço para ali.`},
faca:[
"Criar o ‹pipeline.py› e rodar o pipeline inteiro com um comando",
"Agendar no Agendador de Tarefas (ou cron) e confirmar uma execução pelo log",
"Escrever o README com as suas palavras, com desenho da arquitetura e print do painel",
"Publicar no GitHub e conferir a página do repositório",
"‹python conferir.py› mostra os 7 passos ok"
],
q:[
["No agendador, qual Python usar?",["O do sistema, que está no PATH","O ‹py› do lançador do Windows","O python.exe de dentro do .venv do projeto","O do Anaconda, se instalado"],2,"É ele que tem as bibliotecas do projeto."],
["O que o README precisa responder primeiro?",["Como instalar o Python","Qual problema o projeto resolve","Quais bibliotecas foram usadas","Quem fez o projeto"],1,"Depois: arquitetura, como rodar e decisões."],
["Por que a pasta dados/ não vai para o GitHub?",["Os dados se recriam com o pipeline, e repositório não é lugar de dados","Porque o GitHub não aceita Parquet","Só por causa do tamanho","Porque o Git não versiona binários"],0,"Código no Git; dados no lake."]
]},

{id:"pg-8",t:"Agora sem guia: desafios",min:15,
body:R`
Você construiu um pipeline completo seguindo o guia. A próxima etapa é a que mais ensina: **fazer sem ninguém dizer como**. Escolha um desafio, pesquise, erre, corrija. É assim no trabalho, e é assim que o conhecimento vira seu.

As aulas da plataforma continuam aqui para consulta, mas tente primeiro a documentação oficial de cada ferramenta: ler documentação é uma das habilidades mais valiosas da profissão.

## Desafios, do mais próximo ao mais longe

1. **Origem de verdade.** Troque o ‹gerar_dados.py› por uma extração do seu SQL Server ou Oracle (‹sys.master_files›, ‹dba_segments›) com pyodbc ou oracledb. Senha fora do código.
2. **Alerta.** Quando um banco ficar ‹CRITICO›, mande um e-mail ou uma mensagem no Teams (webhook).
3. **DuckDB.** Reescreva o ‹transformar.py› em SQL com DuckDB lendo a bronze direto. Compare a legibilidade.
4. **Docker.** Um ‹Dockerfile› e um ‹docker-compose.yml› que sobem o pipeline e o painel.
5. **CI.** Um workflow do GitHub Actions que roda o pytest a cada push.
6. **dbt.** Faça as camadas prata e ouro como modelos dbt (com o adaptador DuckDB), com testes em YAML.
7. **Airflow.** Uma DAG com as tarefas extrair → transformar, com retries, rodando no Airflow em Docker.
8. **Iceberg.** Grave a prata como tabela Iceberg (pyiceberg) e consulte pelo Trino.
9. **Nuvem.** A bronze num bucket S3 ou ADLS, com a infraestrutura criada por Terraform.

Cada desafio vira um commit (ou uma branch com pull request) no seu repositório. Ao fim de alguns, o seu GitHub conta a história de alguém que sabe construir pipelines, não só alguém que fez cursos.

## E um projeto seu

Por fim, o mais importante: pense num problema **do seu trabalho** (ou da sua vida) que envolva dados repetitivos, e faça o projeto inteiro do zero, sem copiar a estrutura deste. Use este como referência só quando travar. Esse é o projeto que você vai contar na entrevista.

> Lembre: esta plataforma foi um guia. O aprendizado de verdade acontece no seu computador, com as ferramentas, os erros e as soluções que você mesmo encontrou.
`,
faca:[
"Escolher e concluir pelo menos dois desafios da lista, sem guia",
"Definir um projeto seu, com um problema real",
"Construir o projeto seu do zero e publicar no GitHub com README",
"Contar o projeto em voz alta como numa entrevista: problema, arquitetura, decisões e o que faria diferente"
],
q:[
["Qual a melhor forma de fazer os desafios?",["Seguir um tutorial pronto que faça o mesmo","Pesquisar na documentação, errar e corrigir sozinho","Pedir a solução e estudar o código","Fazer só os que já sabe resolver"],1,"É o que transforma conhecimento em habilidade."],
["O que mais impressiona num portfólio?",["Projetos próprios, resolvendo problemas reais, bem documentados","Muitos certificados","Muitos repositórios de cursos","Um projeto enorme com todas as ferramentas da moda"],0,"E saber contar as decisões."]
]}
]});
}
