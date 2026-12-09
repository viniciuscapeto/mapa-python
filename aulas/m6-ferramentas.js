{
const R=String.raw;
(window.AULAS=window.AULAS||[]).push({
id:"fe",t:"Ferramentas: Git, Linux, Docker e testes",c:"#b18cff",fase:"Trilha · fases 1 e 5",
aulas:[

{id:"fe-1",t:"Git e GitHub no dia a dia",min:30,tr:["c01"],
body:R`
Todo código de dados vive no Git: pipelines, modelos dbt, DAGs, infraestrutura. Sem Git não há revisão, histórico nem deploy automático. E é o seu GitHub que o recrutador vai abrir.

## O modelo mental

- **working directory**: os arquivos como estão na pasta;
- **staging** (‹git add›): o que vai entrar no próximo commit;
- **commit**: uma foto do projeto com mensagem, autor e data;
- **branch**: uma linha de trabalho paralela; a principal é a ‹main›;
- **remote** (‹origin›): a cópia no GitHub.

## O ciclo de todo dia

~~~sh
git clone https://github.com/voce/coleta-bancos.git    # uma vez
cd coleta-bancos

git switch -c feature/alerta-backup     # nova branch para a mudança
# ... edita os arquivos ...
git status                              # o que mudou?
git diff                                # o que exatamente mudou?
git add coleta.py alertas.py
git commit -m "Alerta quando o backup passa de 24 h"
git push -u origin feature/alerta-backup
~~~

No GitHub, abra um **pull request** (PR) da branch para a ‹main›: alguém revisa, os testes automáticos rodam (aula de CI/CD) e só então entra. Depois de aprovado:

~~~sh
git switch main
git pull                 # traz o que entrou no remoto
git branch -d feature/alerta-backup
~~~

## .gitignore: o que nunca vai para o Git

~~~txt
.venv/
__pycache__/
.env
*.log
dados/
~~~

> Senha commitada uma vez fica no histórico para sempre, mesmo que você apague o arquivo depois. Se acontecer, **troque a senha**; limpar o histórico é o segundo passo, não o primeiro.

## Conflito de merge

Quando duas branches mudam a mesma linha, o Git para e marca o arquivo:

~~~txt
<<<<<<< HEAD
limite = 24
=======
limite = 48
>>>>>>> feature/limite
~~~

Escolha o que fica, apague os marcadores, ‹git add› e ‹git commit›. Não é erro: é o Git perguntando.

## Mensagens de commit

Curtas, no imperativo, dizendo o **porquê** quando não for óbvio: "Corrige carga duplicada no reprocessamento", e não "ajustes".
`,
faca:[
"Instalar o Git e configurar ‹git config --global user.name› e ‹user.email›",
"Criar um repositório no GitHub para o seu primeiro script de coleta, com ‹README.md› e ‹.gitignore› (incluindo ‹.venv/› e ‹.env›)",
"Fazer uma mudança numa branch nova, abrir um pull request e fazer o merge pelo GitHub",
"Provocar um conflito de propósito (mesma linha em duas branches) e resolver",
"Ver o histórico com ‹git log --oneline --graph› e voltar um arquivo com ‹git restore›"
],
ex:{mode:"py",
enun:R`
O ‹git status --porcelain› é a versão "para máquinas" do status: uma linha por arquivo, com **duas letras** na frente. A 1ª letra é o **staging** (o que vai no próximo commit) e a 2ª é a **pasta de trabalho** (mudou e ainda não foi para o staging). ‹??› é arquivo que o Git ainda não conhece.

~~~txt
M  extrair.py        mudou e já está no staging
 M transformar.py    mudou, mas ainda não deu git add
MM painel.py         tem uma parte no staging e outra mudança depois do add
A  config.py         arquivo novo, já adicionado
?? notas.txt         o Git não conhece (untracked)
~~~

Escreva ‹resumo(saida)› que recebe esse texto e devolve um dicionário com três listas: ‹"vai_no_commit"› (1ª letra diferente de espaço e de ‹?›), ‹"falta_add"› (2ª letra é ‹M› ou ‹D›) e ‹"novos"› (‹??›). Um arquivo pode estar em duas listas (como o ‹painel.py›). O nome do arquivo começa na 4ª posição da linha.
`,
start:R`def resumo(saida):
    r = {"vai_no_commit": [], "falta_add": [], "novos": []}
    for linha in saida.splitlines():
        if not linha.strip():
            continue
        x, y, nome = linha[0], linha[1], linha[3:]
        # complete: decida em qual (ou quais) listas o arquivo entra
    return r


exemplo = """M  extrair.py
 M transformar.py
MM painel.py
A  config.py
?? notas.txt"""
print(resumo(exemplo))
`,
check:R`r = resumo("M  a.py\n M b.py\nMM c.py\nA  d.py\n?? e.txt\nD  f.py\n D g.py")
assert sorted(r["vai_no_commit"]) == ["a.py", "c.py", "d.py", "f.py"], f"vai_no_commit deveria ter a.py, c.py, d.py e f.py (1ª letra M, A ou D); veio {sorted(r['vai_no_commit'])}"
assert sorted(r["falta_add"]) == ["b.py", "c.py", "g.py"], f"falta_add deveria ter b.py, c.py e g.py (2ª letra M ou D); veio {sorted(r['falta_add'])}"
assert r["novos"] == ["e.txt"], f"novos deveria ter só e.txt (linhas com ??); veio {r['novos']}"
assert resumo("") == {"vai_no_commit": [], "falta_add": [], "novos": []}, "Com a saída vazia (nada mudou), as três listas ficam vazias."
`,
sol:R`def resumo(saida):
    r = {"vai_no_commit": [], "falta_add": [], "novos": []}
    for linha in saida.splitlines():
        if not linha.strip():
            continue
        x, y, nome = linha[0], linha[1], linha[3:]
        if x == "?" and y == "?":
            r["novos"].append(nome)
            continue
        if x != " ":
            r["vai_no_commit"].append(nome)
        if y in ("M", "D"):
            r["falta_add"].append(nome)
    return r


exemplo = """M  extrair.py
 M transformar.py
MM painel.py
A  config.py
?? notas.txt"""
print(resumo(exemplo))
`,
dica:R`Trate primeiro o caso ‹??› (e use ‹continue›). Depois, dois ‹if› independentes (não ‹elif›): um para a 1ª letra e outro para a 2ª, porque o ‹MM› entra nas duas listas.`},
q:[
["O que o ‹git add› faz?",["Coloca a mudança no staging para o próximo commit","Grava a mudança no histórico do repositório","Envia a mudança para o GitHub","Marca o arquivo para o Git ignorar"],0,"O commit leva o que está no staging; quem grava no histórico é o ‹git commit› e quem envia é o ‹git push›."],
["Commitou uma senha. Qual o primeiro passo?",["Trocar a senha","Apagar o arquivo e fazer outro commit","Fazer ‹git commit --amend› para tirar a senha","Tornar o repositório privado"],0,"Ela já está no histórico (e talvez em clones e forks): considere-a vazada. Limpar o histórico vem depois, se for o caso."],
["Para que serve o pull request?",["Baixar as mudanças da main para a sua branch","Juntar a branch na main na hora, sem revisão","Criar uma cópia do repositório na sua conta","Propor a mudança para revisão e testes antes de entrar na main"],3,"É o ponto de revisão e de CI. Baixar é ‹git pull›; cópia na sua conta é fork."]
]},

{id:"fe-8",t:"Git além do básico: desfazer, stash e rebase",min:25,tr:["c01"],
body:R`
O dia a dia com Git é tranquilo até a primeira vez que algo dá errado. Esta aula é o kit de primeiros socorros.

## Desfazer, do mais leve ao mais pesado

| Situação | Comando |
| desfazer a edição de um arquivo (ainda não fez add) | ‹git restore arquivo.py› |
| tirar do staging (desfazer o add) | ‹git restore --staged arquivo.py› |
| corrigir a mensagem ou esquecer um arquivo no **último** commit (ainda não enviado) | ‹git commit --amend› |
| desfazer o último commit mantendo as mudanças | ‹git reset --soft HEAD~1› |
| desfazer um commit **já enviado** ao GitHub | ‹git revert <hash>› (cria um commit que desfaz) |
| "perdi um commit depois de um reset" | ‹git reflog› mostra tudo por onde o HEAD passou |

A regra: **o que já foi enviado (push) não se reescreve**, se reverte. Reescrever histórico compartilhado bagunça a cópia de todo mundo.

## stash: guardar a bagunça por um minuto

Está no meio de uma mudança e precisa trocar de branch para corrigir algo urgente:

~~~sh
git stash push -m "metade do alerta"   # guarda as mudanças e limpa a pasta
git switch main
# ... corrige, commita, volta ...
git switch feature/alerta
git stash pop                          # devolve as mudanças
~~~

## merge ou rebase?

As duas juntam o trabalho da ‹main› na sua branch:

- ‹git merge main›: cria um commit de junção; o histórico mostra exatamente o que aconteceu;
- ‹git rebase main›: "replanta" os seus commits em cima da main mais nova; o histórico fica em linha reta.

Use rebase **só na sua branch, antes de compartilhar**. No dia a dia de equipe, o mais simples é o pull request com "Squash and merge": todos os commits da branch viram um só na main.

## Achar quem mudou e quando

~~~sh
git log --oneline --graph --all        # o mapa das branches
git log -p -- coleta.py                 # cada mudança deste arquivo
git blame coleta.py                     # quem escreveu cada linha
git log -S "limite_gb"                  # commits que mexeram nesse texto
~~~

## Tags e versões

Marque versões que foram para produção: ‹git tag v1.2.0› e ‹git push --tags›. Se precisar voltar, você sabe exatamente qual código estava rodando.

> Antes de um comando que você não conhece bem, copie a pasta do projeto. Com Git quase tudo tem volta (o reflog guarda), mas paz de espírito vale.
`,
faca:[
"Fazer um commit com a mensagem errada e corrigir com ‹git commit --amend›",
"Usar ‹git stash› para trocar de branch no meio de uma mudança e depois ‹git stash pop›",
"Fazer ‹git reset --hard HEAD~1›, achar o commit perdido com ‹git reflog› e recuperar com ‹git reset --hard <hash>›",
"Desfazer um commit já enviado com ‹git revert› e ver o novo commit no GitHub"
],
ex:{mode:"py",
enun:R`
Você rodou ‹git reset --hard HEAD~2› no lugar errado e "perdeu" dois commits. Eles não sumiram: o **reflog** lembra cada posição do HEAD, da mais nova (‹HEAD@{0}›) para a mais antiga.

Escreva ‹antes_do_reset(reflog)› que recebe a saída do ‹git reflog› e devolve o **hash** da posição do HEAD **imediatamente antes** do reset mais recente, ou seja, a linha logo abaixo da primeira linha que tem ‹reset:›. Com esse hash, ‹git reset --hard <hash>› desfaz o estrago. Se não houver nenhum reset, devolva ‹None›.
`,
start:R`def antes_do_reset(reflog):
    linhas = [l for l in reflog.splitlines() if l.strip()]
    # complete: ache a primeira linha com "reset:" e devolva o hash da linha seguinte
    return None


reflog = """3f2a9c1 HEAD@{0}: reset: moving to HEAD~2
b81e0d4 HEAD@{1}: commit: corrige filtro de datas
77c3a10 HEAD@{2}: commit: adiciona testes
3f2a9c1 HEAD@{3}: commit: primeira versão do pipeline"""
print(antes_do_reset(reflog))
`,
check:R`r1 = """3f2a9c1 HEAD@{0}: reset: moving to HEAD~2
b81e0d4 HEAD@{1}: commit: corrige filtro de datas
77c3a10 HEAD@{2}: commit: adiciona testes"""
assert antes_do_reset(r1) == "b81e0d4", f"No primeiro exemplo, antes do reset o HEAD estava em b81e0d4; veio {antes_do_reset(r1)!r}"
r2 = """aa11bb2 HEAD@{0}: commit: novo trabalho
cc33dd4 HEAD@{1}: checkout: moving from main to ajuste
ee55ff6 HEAD@{2}: reset: moving to HEAD~1
1234abc HEAD@{3}: commit: commit perdido
9999999 HEAD@{4}: reset: moving to HEAD~3
0000aaa HEAD@{5}: commit: bem antigo"""
assert antes_do_reset(r2) == "1234abc", "Use o reset MAIS RECENTE (o primeiro de cima para baixo) e devolva o hash da linha logo abaixo dele."
assert antes_do_reset("aa11bb2 HEAD@{0}: commit: x\ncc33dd4 HEAD@{1}: commit: y") is None, "Sem nenhum reset no reflog, devolva None."
`,
sol:R`def antes_do_reset(reflog):
    linhas = [l for l in reflog.splitlines() if l.strip()]
    for i, linha in enumerate(linhas):
        if "reset:" in linha and i + 1 < len(linhas):
            return linhas[i + 1].split()[0]
    return None


reflog = """3f2a9c1 HEAD@{0}: reset: moving to HEAD~2
b81e0d4 HEAD@{1}: commit: corrige filtro de datas
77c3a10 HEAD@{2}: commit: adiciona testes
3f2a9c1 HEAD@{3}: commit: primeira versão do pipeline"""
print(antes_do_reset(reflog))
`,
dica:R`‹for i, linha in enumerate(linhas)›; quando achar ‹"reset:"›, a resposta é ‹linhas[i + 1].split()[0]› (o primeiro "pedaço" da linha é o hash).`},
q:[
["Como desfazer um commit que já está no GitHub sem reescrever o histórico?",["git revert <commit>","git reset --hard HEAD~1","git commit --amend","git checkout <commit>"],0,"O revert cria um commit novo que desfaz o anterior. Reset e amend reescrevem o histórico e exigem push forçado."],
["Para que serve o ‹git stash›?",["Desfazer o último commit mantendo os arquivos","Apagar de vez as mudanças não commitadas","Criar uma branch nova com as mudanças","Guardar mudanças temporariamente e limpar a pasta"],3,"Depois, ‹git stash pop› devolve. Apagar de vez é ‹git restore .›."],
["Onde achar um commit 'perdido' depois de um reset?",["git log --all","git status","git blame","git reflog"],3,"O reflog registra cada posição do HEAD, inclusive as que o ‹git log› já não mostra."]
]},

{id:"fe-2",t:"Terminal Linux para quem vem do Windows",min:25,tr:["c02"],
body:R`
Servidor de Airflow, container Docker, máquina na nuvem, cluster Spark: quase tudo roda em Linux, e você vai entrar por ‹ssh›. Os comandos que resolvem 90% do dia:

## Navegar e olhar

| Comando | Faz | No Windows |
| ‹pwd› | mostra a pasta atual | ‹cd› |
| ‹ls -la› | lista, com ocultos e detalhes | ‹dir› |
| ‹cd /opt/airflow› | entra na pasta | ‹cd› |
| ‹cat arq› / ‹less arq› | mostra o arquivo / pagina | ‹type› |
| ‹tail -f coleta.log› | acompanha o log ao vivo | ‹Get-Content -Wait› |
| ‹grep -i erro coleta.log› | procura texto | ‹findstr› |
| ‹find . -name "*.parquet"› | acha arquivos | ‹dir /s› |
| ‹du -sh *› / ‹df -h› | tamanho das pastas / dos discos | — |

## Arquivos e permissões

~~~sh
mkdir -p dados/bronze          # cria com as pastas intermediárias
cp coleta.py coleta.bak        # copia
mv coleta.bak /tmp/            # move ou renomeia
rm -r pasta_velha              # apaga (sem lixeira!)

ls -l coleta.sh
# -rwxr-x---  1 vini  dados  ...   dono: rwx, grupo: r-x, outros: nada
chmod +x coleta.sh             # torna executável
sudo chown airflow:airflow /opt/dados
~~~

## Juntar comandos: o pipe

A saída de um vira a entrada do outro. Muito parecido com encadear CTEs:

~~~sh
grep ERROR coleta.log | cut -d" " -f1 | sort | uniq -c | sort -rn | head
# quantos erros por dia, do dia com mais erros para o com menos
~~~

## Variáveis de ambiente, ssh e processos

~~~sh
export ORA_SENHA='...'           # vale para esta sessão
echo $ORA_SENHA
ssh vini@srv-airflow             # entrar num servidor
scp dump.parquet vini@srv:/dados # copiar para lá
ps aux | grep python             # processos rodando
kill 4321                        # encerrar um processo
~~~

## cron: o agendador do Linux

~~~sh
crontab -e
# min hora dia mês dia_semana  comando
  0   6    *   *   *           /opt/coleta/.venv/bin/python /opt/coleta/coleta.py >> /opt/coleta/cron.log 2>&1
~~~

> No Windows, o **WSL** (‹wsl --install›) dá um Linux de verdade sem máquina virtual separada. É o melhor lugar para treinar estes comandos.
`,
faca:[
"Instalar o WSL com Ubuntu (‹wsl --install›) ou abrir o Git Bash",
"Criar uma pasta de projeto, um arquivo de log com algumas linhas de ERROR e usar ‹grep›, ‹tail› e o pipe com ‹sort | uniq -c›",
"Criar um script ‹.sh›, dar permissão com ‹chmod +x› e executar",
"Agendar o script no cron para rodar a cada minuto, conferir a saída e depois remover o agendamento"
],
ex:{mode:"py",
enun:R`
No Linux, para contar os erros por hora de um log você faria:

~~~bash
grep ERROR app.log | cut -c1-13 | sort | uniq -c
~~~

Cada comando faz uma coisa só, e o pipe liga um ao outro. Reproduza o mesmo encadeamento em Python, uma etapa por linha: escreva ‹erros_por_hora(log)› que devolve um dicionário ‹{"2026-12-08 03": 2, ...}›, só com as linhas que têm ‹ERROR›, usando os 13 primeiros caracteres (data e hora) como chave. Depois mostre o resultado em ordem de hora, como o ‹sort›.
`,
start:R`def erros_por_hora(log):
    linhas = log.splitlines()
    erros = linhas          # grep ERROR  (complete: só as linhas com ERROR)
    horas = erros           # cut -c1-13  (complete: só os 13 primeiros caracteres)
    contagem = {}           # uniq -c     (complete: conte cada hora)
    return contagem


log = """2026-12-08 03:00:01 INFO backup iniciado
2026-12-08 03:12:44 ERROR timeout no banco
2026-12-08 03:40:02 ERROR disco cheio
2026-12-08 04:00:00 INFO backup ok
2026-12-08 05:05:05 ERROR timeout no banco"""
for hora, n in sorted(erros_por_hora(log).items()):
    print(n, hora)
`,
check:R`log = """2026-12-08 03:00:01 INFO backup iniciado
2026-12-08 03:12:44 ERROR timeout no banco
2026-12-08 03:40:02 ERROR disco cheio
2026-12-08 04:00:00 INFO backup ok
2026-12-08 05:05:05 ERROR timeout no banco
2026-12-09 05:00:00 WARN quase cheio"""
r = erros_por_hora(log)
assert r == {"2026-12-08 03": 2, "2026-12-08 05": 1}, f"Esperado {{'2026-12-08 03': 2, '2026-12-08 05': 1}}; veio {r}"
assert erros_por_hora("2026-12-08 01:00:00 INFO ok") == {}, "Sem nenhuma linha ERROR, o resultado é um dicionário vazio."
assert "2 2026-12-08 03" in _saida, "Mostre o resultado como o uniq -c: a contagem, um espaço e a hora (ex.: 2 2026-12-08 03)."
`,
sol:R`def erros_por_hora(log):
    linhas = log.splitlines()
    erros = [l for l in linhas if "ERROR" in l]
    horas = [l[:13] for l in erros]
    contagem = {}
    for h in horas:
        contagem[h] = contagem.get(h, 0) + 1
    return contagem


log = """2026-12-08 03:00:01 INFO backup iniciado
2026-12-08 03:12:44 ERROR timeout no banco
2026-12-08 03:40:02 ERROR disco cheio
2026-12-08 04:00:00 INFO backup ok
2026-12-08 05:05:05 ERROR timeout no banco"""
for hora, n in sorted(erros_por_hora(log).items()):
    print(n, hora)
`,
dica:R`‹[l for l in linhas if "ERROR" in l]› é o grep; ‹[l[:13] for l in erros]› é o cut; para o uniq -c, ‹contagem[h] = contagem.get(h, 0) + 1›.`},
q:[
["Qual comando acompanha um log em tempo real?",["tail -n 50","tail -f","less","grep -c"],1,"‹tail -f› fica mostrando as linhas novas; ‹tail -n 50› mostra as últimas 50 e termina."],
["O que o ‹|› (pipe) faz?",["Manda a saída de um comando para a entrada do outro","Grava a saída de um comando num arquivo","Roda os dois comandos ao mesmo tempo, sem ligação","Roda o segundo só se o primeiro der certo"],0,"É o encadeamento de comandos. Gravar em arquivo é ‹>›; rodar só se der certo é ‹&&›."],
["Em ‹0 6 * * *› no cron, quando o comando roda?",["Todo dia às 06:00","A cada 6 horas","Dia 6 de cada mês, à meia-noite","Às 00:06, todo dia"],0,"Minuto 0, hora 6, todo dia, todo mês, todo dia da semana. A cada 6 horas seria ‹0 */6 * * *›."]
]},

{id:"fe-9",t:"Shell script: automatizar no Linux",min:25,tr:["c02"],
body:R`
Juntar comandos num arquivo ‹.sh› é o jeito mais rápido de automatizar tarefas de servidor: limpar arquivos antigos, rodar um backup, checar se um serviço está no ar. Muitas imagens Docker e jobs de CI começam com um script desses.

## A estrutura de um script seguro

~~~sh
#!/usr/bin/env bash
set -euo pipefail                      # para no primeiro erro, variável indefinida é erro

PASTA="/dados/bronze"
DIAS="${"$"}{1:-7}"                         # 1º argumento, ou 7 se não vier
LOG="/var/log/limpeza.log"

echo "$(date '+%F %T') limpando arquivos com mais de $DIAS dias em $PASTA" >> "$LOG"

find "$PASTA" -name "*.parquet" -mtime +"$DIAS" -print -delete >> "$LOG"

echo "$(date '+%F %T') ok" >> "$LOG"
~~~

- ‹#!/usr/bin/env bash› (o "shebang"): diz qual programa executa o arquivo;
- ‹set -euo pipefail›: sem ele, o script segue depois de um erro como se nada tivesse acontecido. **Sempre** use;
- variáveis **sem espaço** no ‹=›, e sempre entre aspas ao usar (‹"$PASTA"›): nome de arquivo com espaço quebra o script sem as aspas;
- ‹$1›, ‹$2›: os argumentos; ‹$(comando)›: a saída de um comando.

## if, for e código de saída

~~~sh
if ! pg_isready -h banco -p 5432; then
    echo "banco fora do ar" >&2
    exit 1                             # código diferente de 0 = falha para o cron/CI
fi

for arq in /dados/entrada/*.csv; do
    python carregar.py "$arq" && mv "$arq" /dados/processados/
done
~~~

Todo comando devolve um **código de saída**: 0 é sucesso, qualquer outro número é falha. ‹&&› roda o segundo só se o primeiro deu certo; ‹||›, só se falhou.

## Quando trocar por Python

Shell é ótimo para colar comandos. Passou de umas 50 linhas, tem lógica com dados, datas ou JSON? Escreva em Python: é mais legível e testável.

> No Windows, o equivalente é o PowerShell (‹.ps1›). A ideia é a mesma: parar no erro (‹$ErrorActionPreference = "Stop"›), registrar em log e devolver código de saída.
`,
faca:[
"Escrever um script ‹limpa.sh› com ‹set -euo pipefail› que apaga arquivos ‹.tmp› com mais de 1 dia numa pasta de teste",
"Passar a pasta como argumento (‹$1›) e testar com um nome de pasta que tem espaço",
"Fazer o script devolver ‹exit 1› quando a pasta não existir e conferir com ‹echo $?›",
"Agendar o script no cron e conferir o log no dia seguinte"
],
ex:{mode:"py",
enun:R`
Num script bash **sem** ‹set -e›, um comando que falha não para nada: o script segue, e o código de saída final é o do **último** comando. **Com** ‹set -e›, o script para no primeiro comando que sair com código diferente de 0, e sai com esse código.

Simule isso. Escreva ‹executar(passos, set_e)›: ‹passos› é uma lista de pares ‹(nome, codigo_de_saida)›. Devolva ‹(rodados, codigo_final)›: a lista dos nomes que **chegaram a rodar** e o código de saída do script. Uma lista vazia de passos sai com 0.
`,
start:R`def executar(passos, set_e):
    rodados = []
    codigo = 0
    for nome, cod in passos:
        rodados.append(nome)
        codigo = cod
        # complete: com set -e, pare no primeiro erro
    return rodados, codigo


passos = [("baixar", 0), ("descompactar", 2), ("carregar no banco", 0)]
print("sem set -e:", executar(passos, False))
print("com set -e:", executar(passos, True))
`,
check:R`p = [("baixar", 0), ("descompactar", 2), ("carregar no banco", 0)]
assert executar(p, False) == (["baixar", "descompactar", "carregar no banco"], 0), "Sem set -e: todos rodam e o código final é o do ÚLTIMO comando (0). É assim que um erro passa despercebido."
assert executar(p, True) == (["baixar", "descompactar"], 2), "Com set -e: para depois do 'descompactar' (que falhou) e sai com o código dele, 2."
assert executar([("a", 0), ("b", 0)], True) == (["a", "b"], 0), "Sem erro nenhum, com set -e roda tudo e sai com 0."
assert executar([], True) == ([], 0), "Sem passos, sai com 0."
assert executar([("a", 0), ("b", 1)], False) == (["a", "b"], 1), "Sem set -e, se o último falhar, o código final é o dele."
`,
sol:R`def executar(passos, set_e):
    rodados = []
    codigo = 0
    for nome, cod in passos:
        rodados.append(nome)
        codigo = cod
        if set_e and cod != 0:
            break
    return rodados, codigo


passos = [("baixar", 0), ("descompactar", 2), ("carregar no banco", 0)]
print("sem set -e:", executar(passos, False))
print("com set -e:", executar(passos, True))
`,
dica:R`Depois de guardar o código, ‹if set_e and cod != 0: break›. Repare no primeiro caso: sem ‹set -e›, o "descompactar" falhou e mesmo assim o script terminou com 0.`},
q:[
["O que ‹set -e› faz num script bash?",["Mostra cada comando antes de rodar","Exige que toda variável esteja definida","Exporta as variáveis para os comandos filhos","Para o script no primeiro erro"],3,"Sem ele, o script segue depois de uma falha. Mostrar comandos é ‹set -x›; variável indefinida é ‹set -u›."],
["Por que usar aspas em ‹\"$PASTA\"›?",["Para o bash tratar o valor como texto e não como número","Para não quebrar com nomes que têm espaço","Para a variável valer também nos comandos filhos","Para o bash não expandir o ‹$›"],1,"Sem aspas, o espaço separa em dois argumentos. Aspas simples é que impedem a expansão do ‹$›."],
["Código de saída 0 significa:",["Que o script não imprimiu nada","Erro genérico","Sucesso","Que o script foi interrompido pelo usuário"],2,"Qualquer outro valor indica falha. Interrupção com Ctrl+C costuma dar 130."]
]},

{id:"fe-3",t:"Docker e docker compose",min:30,tr:["c42"],
body:R`
"Na minha máquina funciona" acaba com o Docker. Uma **imagem** empacota o sistema, o Python, as bibliotecas e o seu código; um **container** é essa imagem rodando, isolada. Mesmo comportamento no seu PC, no servidor e na nuvem.

## Dockerfile: a receita da imagem

~~~txt
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["python", "coleta.py"]
~~~

~~~sh
docker build -t coleta:1.0 .                  # monta a imagem
docker run --rm -e ORA_SENHA=... coleta:1.0   # roda um container
docker ps                                     # o que está rodando
docker logs -f <id>                           # log do container
docker exec -it <id> bash                     # entrar no container
~~~

A ordem das linhas importa: o Docker guarda cada passo em cache. Copiar o ‹requirements.txt› e instalar **antes** de copiar o código faz a imagem reconstruir em segundos quando só o código muda.

## docker compose: vários serviços juntos

Para subir um ambiente inteiro (banco + ferramenta) com um comando. Exemplo: um PostgreSQL para praticar e o seu script:

~~~yml
# docker-compose.yml
services:
  banco:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: treino
    ports: ["5432:5432"]
    volumes: ["pgdata:/var/lib/postgresql/data"]

  coleta:
    build: .
    environment:
      DB_URL: postgresql://postgres:treino@banco:5432/postgres
    depends_on: [banco]

volumes:
  pgdata:
~~~

~~~sh
docker compose up -d        # sobe tudo em segundo plano
docker compose logs -f coleta
docker compose down         # derruba (os volumes continuam)
~~~

Repare: dentro do compose, o script acessa o banco pelo **nome do serviço** (‹banco›), não por ‹localhost›.

## Volumes: onde o dado mora

O container é descartável: tudo o que ele grava some quando ele é removido, **exceto** o que está num volume. Banco em container sem volume é banco que perde os dados.

> O Airflow tem um ‹docker-compose.yaml› oficial: baixar e rodar ‹docker compose up› é o jeito mais rápido de ter um Airflow local para a fase 3. O mesmo vale para Kafka, Trino e MinIO.
`,
faca:[
"Instalar o Docker Desktop (ou o Docker no WSL) e rodar ‹docker run hello-world›",
"Escrever um Dockerfile para um script seu, construir a imagem e rodar",
"Subir um PostgreSQL com docker compose e conectar nele pelo Python (‹psycopg› ou SQLAlchemy)",
"Subir o Airflow com o docker-compose oficial e abrir a interface no navegador"
],
ex:{mode:"py",
enun:R`
O ‹docker compose› abaixo (já lido como dicionário Python) tem um banco e o script. Dentro da rede do compose, o script acha o banco **pelo nome do serviço**, na porta **interna** do container. O ‹ports: "5433:5432"› só serve para você acessar do **seu PC** (porta 5433 do PC → 5432 do container).

Escreva ‹url_banco(compose)› que monte a URL de conexão que o serviço ‹pipeline› deve usar, no formato ‹postgresql://usuario:senha@host:porta/banco›, pegando usuário, senha e banco das variáveis ‹POSTGRES_*› do serviço ‹banco›.
`,
start:R`compose = {
    "services": {
        "banco": {
            "image": "postgres:17",
            "environment": {"POSTGRES_USER": "dados", "POSTGRES_PASSWORD": "segredo", "POSTGRES_DB": "loja"},
            "ports": ["5433:5432"],
        },
        "pipeline": {"build": ".", "depends_on": ["banco"]},
    }
}


def url_banco(compose):
    env = compose["services"]["banco"]["environment"]
    return "postgresql://dados:segredo@localhost:5433/loja"   # complete: monte a URL certa


print(url_banco(compose))
`,
check:R`assert url_banco(compose) == "postgresql://dados:segredo@banco:5432/loja", f"Esperado postgresql://dados:segredo@banco:5432/loja; veio {url_banco(compose)}. Dentro do compose: host = nome do serviço, porta = a do container (a da direita no ports)."
outro = {"services": {"banco": {"environment": {"POSTGRES_USER": "u", "POSTGRES_PASSWORD": "p", "POSTGRES_DB": "dw"}, "ports": ["15432:5432"]}, "pipeline": {}}}
assert url_banco(outro) == "postgresql://u:p@banco:5432/dw", "Leia usuário, senha e banco do environment, não escreva fixo."
`,
sol:R`compose = {
    "services": {
        "banco": {
            "image": "postgres:17",
            "environment": {"POSTGRES_USER": "dados", "POSTGRES_PASSWORD": "segredo", "POSTGRES_DB": "loja"},
            "ports": ["5433:5432"],
        },
        "pipeline": {"build": ".", "depends_on": ["banco"]},
    }
}


def url_banco(compose):
    env = compose["services"]["banco"]["environment"]
    porta_container = compose["services"]["banco"]["ports"][0].split(":")[1]
    return f"postgresql://{env['POSTGRES_USER']}:{env['POSTGRES_PASSWORD']}@banco:{porta_container}/{env['POSTGRES_DB']}"


print(url_banco(compose))
`,
dica:R`O host é ‹banco› (o nome do serviço), não ‹localhost›: dentro de um container, localhost é o próprio container. A porta é a da direita em ‹"5433:5432"›: ‹.split(":")[1]›.`},
q:[
["Qual a diferença entre imagem e container?",["Imagem é o container parado; container é a imagem rodando, e um vira o outro ao parar","Imagem é para Linux e container para Windows","Container é a receita (Dockerfile) e imagem é o resultado rodando","Imagem é a receita empacotada; container é ela rodando"],3,"De uma imagem saem vários containers, e parar um container não muda a imagem."],
["Dentro do compose, como o script acessa o serviço ‹banco›?",["Por ‹localhost›, porque estão na mesma máquina","Pelo IP do PC na rede","Pela porta publicada no ‹ports›, em localhost","Pelo nome do serviço: banco"],3,"O compose cria uma rede onde os serviços se acham pelo nome. Dentro do container, ‹localhost› é o próprio container."],
["O que acontece com os dados de um container removido sem volume?",["Somem","Ficam na imagem, para o próximo container","Ficam salvos até reiniciar o Docker","Vão para a pasta do projeto"],0,"Dado que precisa sobreviver vai num volume (ou bind mount)."]
]},

{id:"fe-10",t:"Docker a fundo: imagens enxutas, redes e saúde",min:25,tr:["c42"],
body:R`
## Imagens menores e mais seguras

Imagem grande demora para baixar, ocupa disco e carrega mais falhas de segurança. As práticas que mais fazem diferença:

~~~txt
# 1) base enxuta
FROM python:3.12-slim

# 2) não rodar como root
RUN useradd --create-home app
WORKDIR /home/app

# 3) dependências antes do código (cache) e sem guardar o cache do pip
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY --chown=app:app . .
USER app

# 4) saúde: o Docker sabe se o serviço está de pé de verdade
HEALTHCHECK --interval=30s --timeout=5s CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')"

CMD ["uvicorn", "api:app", "--host", "0.0.0.0", "--port", "8000"]
~~~

E um ‹.dockerignore› (como o .gitignore) para não copiar ‹.venv›, ‹.git›, dados e o ‹.env› para dentro da imagem.

## Redes: como os containers se acham

No compose, todos os serviços entram numa rede própria e se acham pelo **nome do serviço**. Só publique portas (‹ports›) do que precisa ser acessado de fora; o banco, por exemplo, pode ficar só na rede interna.

~~~yml
services:
  banco:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/pg_senha
    secrets: [pg_senha]
    volumes: ["pgdata:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "postgres"]
      interval: 10s
  api:
    build: .
    ports: ["8000:8000"]
    depends_on:
      banco:
        condition: service_healthy      # só sobe quando o banco estiver pronto
secrets:
  pg_senha:
    file: ./pg_senha.txt
volumes:
  pgdata:
~~~

## Comandos de investigação

~~~sh
docker compose ps                     # estado e saúde de cada serviço
docker compose logs -f --tail 100 api
docker exec -it <container> sh        # entrar para investigar
docker stats                          # CPU e memória ao vivo
docker image ls; docker system df     # o que está ocupando disco
docker system prune                   # limpa o que não está em uso
~~~

> Fixe as versões das imagens (‹postgres:16.4›, não ‹postgres:latest›). O ‹latest› de hoje não é o de amanhã, e o ambiente muda sem ninguém ter mexido.
`,
faca:[
"Reescrever um Dockerfile seu com base ‹slim›, usuário sem root e ‹.dockerignore›, e comparar o tamanho com ‹docker image ls›",
"Acrescentar um ‹healthcheck› ao banco no compose e usar ‹condition: service_healthy› no serviço que depende dele",
"Derrubar o banco de propósito e ver o estado com ‹docker compose ps›",
"Passar a senha do banco por ‹secrets› em vez de variável no arquivo"
],
ex:{mode:"py",
enun:R`
O Docker reaproveita (cache) cada linha do Dockerfile até a primeira que **mudou**: dali para baixo, refaz tudo. Uma linha ‹COPY› muda quando algum dos arquivos que ela copia mudou (‹COPY . .› copia todos). As outras linhas só mudam se uma linha de cima já foi refeita.

Escreva ‹primeira_refeita(dockerfile, mudou)›: recebe a lista de linhas e o conjunto de arquivos alterados e devolve o **índice** da primeira linha que será refeita (ou ‹None› se tudo vier do cache). Depois, compare as duas ordens abaixo quando só o ‹pipeline.py› muda: a "ruim" refaz o ‹pip install› a cada mudança de código.
`,
start:R`def primeira_refeita(dockerfile, mudou):
    for i, linha in enumerate(dockerfile):
        partes = linha.split()
        if partes[0] == "COPY":
            origens = partes[1:-1]          # tudo menos o destino
            # complete: "." copia tudo; senão, veja se algum arquivo copiado está em mudou
    return None


ruim = ["FROM python:3.13-slim", "WORKDIR /app", "COPY . .", "RUN pip install -r requirements.txt", "CMD python pipeline.py"]
boa = ["FROM python:3.13-slim", "WORKDIR /app", "COPY requirements.txt .", "RUN pip install -r requirements.txt", "COPY . .", "CMD python pipeline.py"]
print("ruim refaz a partir da linha", primeira_refeita(ruim, {"pipeline.py"}))
print("boa refaz a partir da linha", primeira_refeita(boa, {"pipeline.py"}))
`,
check:R`ruim = ["FROM python:3.13-slim", "WORKDIR /app", "COPY . .", "RUN pip install -r requirements.txt", "CMD python pipeline.py"]
boa = ["FROM python:3.13-slim", "WORKDIR /app", "COPY requirements.txt .", "RUN pip install -r requirements.txt", "COPY . .", "CMD python pipeline.py"]
assert primeira_refeita(ruim, {"pipeline.py"}) == 2, "Na ordem ruim, o COPY . . (linha 2) já pega a mudança do pipeline.py, e o pip install (linha 3) é refeito junto."
assert primeira_refeita(boa, {"pipeline.py"}) == 4, "Na ordem boa, requirements.txt não mudou: o cache vale até o pip install, e só o COPY . . (linha 4) é refeito."
assert primeira_refeita(boa, {"requirements.txt"}) == 2, "Se o requirements.txt mudou, a linha 2 (COPY requirements.txt .) é a primeira refeita."
assert primeira_refeita(boa, set()) is None, "Se nada mudou, tudo vem do cache: None."
`,
sol:R`def primeira_refeita(dockerfile, mudou):
    for i, linha in enumerate(dockerfile):
        partes = linha.split()
        if partes[0] == "COPY":
            origens = partes[1:-1]
            if "." in origens and mudou:
                return i
            if any(o in mudou for o in origens):
                return i
    return None


ruim = ["FROM python:3.13-slim", "WORKDIR /app", "COPY . .", "RUN pip install -r requirements.txt", "CMD python pipeline.py"]
boa = ["FROM python:3.13-slim", "WORKDIR /app", "COPY requirements.txt .", "RUN pip install -r requirements.txt", "COPY . .", "CMD python pipeline.py"]
print("ruim refaz a partir da linha", primeira_refeita(ruim, {"pipeline.py"}))
print("boa refaz a partir da linha", primeira_refeita(boa, {"pipeline.py"}))
`,
dica:R`Dois casos dentro do ‹if partes[0] == "COPY"›: se ‹"." in origens› e algo mudou, é esta linha; senão, ‹any(o in mudou for o in origens)›. Como as linhas de baixo de uma linha refeita são sempre refeitas, basta devolver a primeira.`},
q:[
["Por que copiar o requirements.txt antes do resto do código?",["Porque o pip só acha o arquivo se ele vier primeiro","Para a imagem final ficar menor","Aproveitar o cache: mudar código não reinstala as dependências","Para o código rodar antes da instalação"],2,"Cada linha do Dockerfile vira uma camada em cache; a camada do ‹pip install› só refaz quando o requirements muda."],
["O que o ‹condition: service_healthy› garante?",["Que o serviço só sobe depois que a dependência passar no healthcheck","Que o container reinicia sozinho se cair","Que o serviço só sobe depois que o container da dependência for criado","Que o compose para tudo se um serviço ficar doente"],0,"Sem isso, a aplicação pode subir antes do banco aceitar conexões. O ‹depends_on› simples só espera o container iniciar."],
["Por que evitar a tag ‹latest›?",["Porque muda com o tempo e o ambiente muda sem ninguém mexer","Porque ela sempre aponta para uma versão beta","Porque ela não é baixada do cache","Porque o compose não aceita tags sem número"],0,"Fixe a versão para builds reproduzíveis."]
]},

{id:"fe-11",t:"Testes automatizados com pytest",min:30,tr:["c43"],
body:R`
Teste automatizado é código que confere o seu código. Você roda uma vez e ele avisa, para sempre, se alguém quebrar a regra sem querer. Em dados, testa-se principalmente a **lógica de transformação**: as funções que classificam, limpam e calculam.

## Um teste é uma função com assert

~~~py
def classificar(uso):
    if uso is None:
        return "SEM DADO"
    if uso >= 90:
        return "CRITICO"
    if uso >= 80:
        return "ALERTA"
    return "OK"

def test_normal():
    assert classificar(50) == "OK"

def test_limites():
    assert classificar(80) == "ALERTA"     # o limite exato
    assert classificar(89.9) == "ALERTA"
    assert classificar(90) == "CRITICO"

# o pytest acha e roda sozinho as funções test_*; aqui chamamos na mão
for t in (test_normal, test_limites):
    t()
    print(t.__name__, "passou")
~~~

Na sua máquina: ‹python -m pip install pytest› e, na pasta do projeto, ‹pytest -q›. Ele procura arquivos ‹test_*.py›, roda cada função ‹test_*› e mostra o que falhou, com os valores.

## O que testar

- **os limites**: 79,9 / 80 / 80,1. A maioria dos bugs mora na fronteira (‹>› em vez de ‹>=›);
- **os casos estranhos**: nulo, vazio, zero, texto onde devia ser número;
- **um exemplo típico**, para documentar o uso normal;
- **bugs que já aconteceram**: corrigiu? escreva o teste que teria pego.

## Recursos do pytest que você vai usar

~~~pyx
import pytest

@pytest.mark.parametrize("uso, esperado", [(0, "OK"), (80, "ALERTA"), (90, "CRITICO"), (None, "SEM DADO")])
def test_classificar(uso, esperado):
    assert classificar(uso) == esperado          # um teste por linha da tabela

def test_erro():
    with pytest.raises(ValueError):
        ler_porta("abc")                         # confere que o erro acontece

@pytest.fixture
def df_exemplo():
    return pd.DataFrame({"banco": ["A", "B"], "gb": [10.0, None]})

def test_limpeza(df_exemplo):                    # a fixture entra como parâmetro
    assert limpar(df_exemplo)["gb"].isna().sum() == 0
~~~

## Como saber se os testes são bons?

Quebre o código de propósito (troque ‹>=› por ‹>›, apague um ‹if›) e veja se algum teste falha. Se nenhum falhar, os testes não estão protegendo aquilo. Isso tem nome: **teste de mutação**. É exatamente o que a verificação do exercício faz com os seus testes.
`,
ex:{mode:"py",
enun:R`
A função ‹classificar(uso)› já está pronta e correta. Escreva **testes** para ela: funções ‹test_...› com ‹assert›.

A verificação vai rodar seus testes contra a função certa (todos precisam passar) e contra **três versões com bugs escondidos**. Cada versão com bug precisa ser pega por pelo menos um teste. Pense nos limites e nos casos estranhos.
`,
start:R`def classificar(uso):
    if uso is None:
        return "SEM DADO"
    if uso >= 90:
        return "CRITICO"
    if uso >= 80:
        return "ALERTA"
    return "OK"


def test_normal():
    assert classificar(50) == "OK"

# escreva mais testes aqui
`,
check:R`testes = [v for k, v in list(globals().items()) if k.startswith("test_") and callable(v)]
assert testes, "Escreva funções cujo nome começa com test_."
certa = globals()["classificar"]
for t in testes:
    try:
        t()
    except AssertionError:
        raise AssertionError(f"O teste {t.__name__} falhou com a função correta: o teste está errado.")
def m1(uso):
    if uso is None: return "SEM DADO"
    if uso > 90: return "CRITICO"
    if uso >= 80: return "ALERTA"
    return "OK"
def m2(uso):
    if uso is None: return "SEM DADO"
    if uso >= 90: return "CRITICO"
    if uso > 80: return "ALERTA"
    return "OK"
def m3(uso):
    if uso is None: return "OK"
    if uso >= 90: return "CRITICO"
    if uso >= 80: return "ALERTA"
    return "OK"
pistas = {"m1": "o limite de 90", "m2": "o limite de 80", "m3": "o valor None"}
for nome, mut in (("m1", m1), ("m2", m2), ("m3", m3)):
    globals()["classificar"] = mut
    pegou = False
    for t in testes:
        try:
            t()
        except Exception:
            pegou = True
            break
    globals()["classificar"] = certa
    assert pegou, f"Uma versão com bug passou em todos os seus testes. Pista: teste {pistas[nome]}."
`,
sol:R`def classificar(uso):
    if uso is None:
        return "SEM DADO"
    if uso >= 90:
        return "CRITICO"
    if uso >= 80:
        return "ALERTA"
    return "OK"


def test_normal():
    assert classificar(50) == "OK"

def test_limite_alerta():
    assert classificar(79.9) == "OK"
    assert classificar(80) == "ALERTA"

def test_limite_critico():
    assert classificar(89.9) == "ALERTA"
    assert classificar(90) == "CRITICO"

def test_sem_dado():
    assert classificar(None) == "SEM DADO"
`,
dica:R`Os bugs moram nas fronteiras e no caso estranho: teste exatamente ‹80›, exatamente ‹90› e ‹None›.`},
q:[
["Onde costumam estar os bugs de regras com faixas?",["No meio da faixa","Nos valores negativos, sempre","Na primeira faixa","Nos limites (>, >=)"],3,"Teste o valor exato do limite e os vizinhos: é onde ‹>› e ‹>=› se confundem."],
["Como saber se seus testes protegem o código?",["Quebrando o código de propósito e vendo se algum teste falha","Olhando a cobertura: 100% de linhas garante","Rodando os testes em outra máquina","Contando quantos testes existem por função"],0,"É a ideia do teste de mutação. Cobertura diz que a linha rodou, não que algo verificou o resultado."],
["Para que serve o ‹@pytest.mark.parametrize›?",["Rodar o mesmo teste com uma tabela de entradas e saídas","Passar dados preparados (fixtures) para o teste","Rodar os testes em paralelo","Marcar testes para pular"],0,"Um caso por linha, sem repetir código. Fixture é outra coisa; pular é ‹@pytest.mark.skip›."]
]},

{id:"fe-4",t:"CI/CD com GitHub Actions",min:20,tr:["c43"],
body:R`
**CI** (integração contínua): a cada push ou pull request, uma máquina limpa roda os testes automaticamente. **CD** (entrega contínua): passando, publica sozinho (a imagem Docker, o dbt em produção, a DAG no servidor). Ninguém precisa lembrar de rodar nada.

No GitHub, isso é um arquivo YAML em ‹.github/workflows/›:

~~~yml
# .github/workflows/ci.yml
name: CI
on:
  pull_request:
  push:
    branches: [main]

jobs:
  testes:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: pip install -r requirements.txt
      - run: ruff check .          # estilo e erros comuns
      - run: pytest -q             # testes
~~~

## Testes em Python: pytest

Todo arquivo ‹test_*.py› com funções ‹test_*› é encontrado sozinho. Um ‹assert› por regra, como nos exercícios das aulas:

~~~pyx
# test_coleta.py
from coleta import status_backup

def test_atrasado():
    assert status_backup(30) == "ATRASADO"

def test_sem_backup():
    assert status_backup(None) == "SEM BACKUP"
~~~

## CI para dados

- rodar ‹dbt build› contra um ambiente de teste a cada PR (com ‹--select state:modified+›, só o que mudou);
- validar que as DAGs do Airflow importam sem erro;
- ‹terraform plan› no PR e ‹terraform apply› no merge (próxima aula).

## Segredos

Senha e token não vão no YAML. Cadastre em **Settings → Secrets and variables → Actions** e use ‹${"$"}{{ secrets.DB_SENHA }}›. O GitHub esconde o valor nos logs.

> Comece pequeno: um workflow que instala as dependências e roda ‹pytest› já pega metade dos problemas antes de chegarem na main.
`,
faca:[
"Escrever dois ou três testes com pytest para as funções do seu script de coleta e rodar ‹pytest› localmente",
"Criar o ‹.github/workflows/ci.yml› no seu repositório e ver o check verde no pull request",
"Quebrar um teste de propósito, abrir um PR e ver o CI barrar",
"Cadastrar um segredo no repositório e usá-lo num passo do workflow"
],
ex:{mode:"py",
enun:R`
Monte o workflow do GitHub Actions como um dicionário Python (é o mesmo conteúdo do YAML, lido pelo ‹yaml.safe_load›). Ele deve:

- rodar em ‹push› na branch ‹main› **e** em todo ‹pull_request›;
- ter um job ‹testes› com ‹runs-on: ubuntu-latest›;
- nos ‹steps›: ‹actions/checkout@v5›, ‹actions/setup-python@v6› com ‹python-version: "3.13"›, um ‹run› com ‹pip install -r requirements.txt› e um ‹run› com ‹pytest›, **nesta ordem**;
- passar a senha do banco para os testes na variável ‹DB_SENHA› do job (‹env›), vinda dos **Secrets** (‹secrets.DB_SENHA›), nunca escrita no arquivo.
`,
start:R`import json

workflow = {
    "name": "CI",
    "on": {"push": {"branches": ["main"]}},
    "jobs": {
        "testes": {
            "runs-on": "ubuntu-latest",
            "env": {"DB_SENHA": "123456"},
            "steps": [
                {"uses": "actions/checkout@v5"},
                {"run": "pytest"},
            ],
        }
    },
}
print(json.dumps(workflow, indent=2))
`,
check:R`on = workflow.get("on", {})
assert "main" in on.get("push", {}).get("branches", []), "Faltou rodar no push da main."
assert "pull_request" in on, "Faltou rodar em pull_request: é ali que o CI barra o erro ANTES de entrar na main."
job = workflow.get("jobs", {}).get("testes")
assert job, "Crie o job testes."
assert job.get("runs-on") == "ubuntu-latest", "Use runs-on: ubuntu-latest."
senha = str(job.get("env", {}).get("DB_SENHA", ""))
assert "secrets.DB_SENHA" in senha, "DB_SENHA deve vir de secrets.DB_SENHA (com a sintaxe de expressão do Actions), não de um valor escrito no arquivo."
passos = [s.get("uses") or s.get("run", "") for s in job.get("steps", [])]
def pos(trecho):
    for i, p in enumerate(passos):
        if trecho in p:
            return i
    raise AssertionError(f"Faltou o passo com {trecho!r}.")
assert pos("actions/checkout") < pos("actions/setup-python") < pos("pip install -r requirements.txt") < pos("pytest"), "A ordem dos passos é: checkout, setup-python, pip install, pytest."
sp = [s for s in job["steps"] if "setup-python" in (s.get("uses") or "")][0]
assert str(sp.get("with", {}).get("python-version")) == "3.13", "No setup-python, use with: {python-version: '3.13'} (como texto: 3.10 vira 3.1 se for número!)."
`,
sol:R`import json

workflow = {
    "name": "CI",
    "on": {"push": {"branches": ["main"]}, "pull_request": {}},
    "jobs": {
        "testes": {
            "runs-on": "ubuntu-latest",
            "env": {"DB_SENHA": "${"${"}{ secrets.DB_SENHA }}"},
            "steps": [
                {"uses": "actions/checkout@v5"},
                {"uses": "actions/setup-python@v6", "with": {"python-version": "3.13"}},
                {"run": "python -m pip install -r requirements.txt"},
                {"run": "python -m pytest -q"},
            ],
        }
    },
}
print(json.dumps(workflow, indent=2))
`,
dica:R`Para o pull_request basta a chave existir: ‹"pull_request": {}›. A senha fica ‹"DB_SENHA": "$"› seguido de ‹"{{ secrets.DB_SENHA }}"› (tudo junto, num texto só), e o valor real é cadastrado em Settings → Secrets do repositório.`},
q:[
["O que a CI faz a cada push?",["Roda os testes numa máquina limpa","Publica em produção","Junta a branch na main se compilar","Roda os testes na sua máquina antes do push"],0,"Integração contínua é testar automaticamente cada mudança. Publicar é a parte de CD, e costuma ter regras próprias."],
["Onde guardar a senha usada no workflow?",["Nos Secrets do repositório","No YAML do workflow, num repositório privado","Num arquivo .env commitado","Numa variável de ambiente escrita no ‹env:› do job"],0,"E referenciar com ‹secrets.NOME›. Repositório privado ainda deixa a senha no histórico."],
["Como o pytest acha os testes?",["Você lista os arquivos no pytest.ini","Qualquer função com ‹assert›","Arquivos dentro da pasta tests/, só","Arquivos test_*.py e funções test_*"],3,"Por convenção de nomes. A pasta tests/ é costume, não exigência."]
]},


]});

(window.AULAS=window.AULAS||[]).push({
id:"nv",t:"Nuvem, segurança e carreira",c:"#ff9f6b",fase:"Trilha · fases 5 e 6",
aulas:[

{id:"fe-5",t:"Nuvem: o que aprender primeiro",min:25,tr:["c40","c41"],
body:R`
Escolha **uma** nuvem e vá fundo: os conceitos se transferem. AWS tem mais vagas no mercado em geral; Azure é forte em empresas que já usam Microsoft (e o Fabric está crescendo). Comece pelos fundamentos, não pelos serviços da moda.

## Os quatro fundamentos

1. **Armazenamento de objetos**: S3 (AWS) / ADLS Gen2 (Azure). É onde o lake mora. Buckets, pastas (prefixos), classes de armazenamento (quente, frio, arquivo) e regras de ciclo de vida.
2. **Identidade e permissão (IAM)**: usuários, grupos, **papéis** (roles) e políticas de privilégio mínimo. Quem pode ler qual bucket. É a segurança de banco que você já domina, com outro nome.
3. **Rede**: VPC/VNet, sub-redes públicas e privadas, security groups, endpoints privados. Um banco nunca fica na internet aberta.
4. **Custo**: tudo é cobrado por uso. Etiquetas (tags) em todos os recursos, alertas de orçamento e desligar o que não usa.

## Os serviços de dados

| Função | AWS | Azure |
| lake | S3 | ADLS Gen2 |
| catálogo | Glue Data Catalog | Unity Catalog / Purview |
| ETL gerenciado | Glue (Spark) | Data Factory |
| SQL sobre o lake | Athena | Synapse serverless / Fabric |
| warehouse | Redshift | Synapse / Fabric Warehouse |
| orquestração | MWAA (Airflow gerenciado) | Data Factory / Airflow no Fabric |
| Spark | EMR / Databricks | Databricks / Fabric |
| streaming | Kinesis / MSK (Kafka) | Event Hubs |

## Um primeiro projeto

Arquivos chegam num bucket → uma função ou job lê, converte para Parquet e grava na prata → o catálogo registra a tabela → Athena (ou Synapse) consulta → um painel mostra. Todos os serviços têm camada gratuita ou custo de centavos nesse volume, mas **crie um alerta de orçamento antes de começar**.

> Certificações que valem para a transição: **AWS Certified Data Engineer – Associate**, **Microsoft DP-700 (Fabric Data Engineer)** ou **Databricks Data Engineer Associate**. Estude para ela depois do projeto, não no lugar dele.
`,
ex:{mode:"py",
enun:R`
Antes de subir o "primeiro projeto", o time faz uma revisão dos **quatro fundamentos**. Cada recurso é um dicionário com ‹nome›, ‹tipo› (‹"bucket"›, ‹"banco"›, ‹"papel"›, ‹"funcao"› ou ‹"alerta_orcamento"›) e ‹tags›. Conforme o tipo, ele tem mais um campo: ‹publico› (bucket), ‹subrede› (banco, ‹"publica"› ou ‹"privada"›) ou ‹acoes› (papel, lista como ‹["s3:GetObject"]›).

Escreva ‹revisar_projeto(recursos)›, que devolve a **lista de problemas**, recurso por recurso, na ordem da lista:

- bucket com ‹publico› verdadeiro: ‹"NOME: bucket público"›;
- banco com ‹subrede == "publica"›: ‹"NOME: banco em sub-rede pública"›;
- papel com alguma ação ‹"*"› ou terminada em ‹":*"› (como ‹"s3:*"›): ‹"NOME: permissão ampla demais (*)"›;
- qualquer recurso (menos o alerta de orçamento) sem a tag ‹"projeto"›: ‹"NOME: sem tag projeto"›. Essa vem depois do problema do próprio tipo.

No fim da lista, se não houver nenhum recurso do tipo ‹"alerta_orcamento"›, acrescente ‹"sem alerta de orçamento"›. Guarde o resultado para ‹PROJETO› em ‹problemas›.
`,
start:R`PROJETO = [
    {"nome": "lake-loja", "tipo": "bucket", "publico": True, "tags": {"projeto": "loja"}},
    {"nome": "pg-vendas", "tipo": "banco", "subrede": "publica", "tags": {}},
    {"nome": "papel-bi", "tipo": "papel", "acoes": ["s3:GetObject", "s3:ListBucket"], "tags": {"projeto": "loja"}},
    {"nome": "papel-etl", "tipo": "papel", "acoes": ["s3:*"], "tags": {"projeto": "loja"}},
    {"nome": "converte-parquet", "tipo": "funcao", "tags": {"dono": "ana"}},
]

def revisar_projeto(recursos):
    problemas = []
    # TODO: um if para cada regra, recurso por recurso
    return problemas

problemas = revisar_projeto(PROJETO)
for p in problemas:
    print("-", p)
`,
check:R`esp = ["lake-loja: bucket público", "pg-vendas: banco em sub-rede pública", "pg-vendas: sem tag projeto",
       "papel-etl: permissão ampla demais (*)", "converte-parquet: sem tag projeto", "sem alerta de orçamento"]
assert isinstance(problemas, list), "revisar_projeto deve devolver uma lista de textos."
for e in esp:
    assert e in problemas, f"Faltou apontar: {e!r}."
assert problemas == esp, f"Os problemas estão certos, mas fora de ordem ou com algum a mais.\nEsperava: {esp}\nVeio:     {problemas}"
ok = [{"nome": "b", "tipo": "bucket", "publico": False, "tags": {"projeto": "x"}}, {"nome": "orc", "tipo": "alerta_orcamento", "tags": {}}]
assert revisar_projeto(ok) == [], f"Bucket privado com tag + alerta de orçamento: nenhum problema (o alerta não precisa de tag). Veio {revisar_projeto(ok)}."
adm = [{"nome": "adm", "tipo": "papel", "acoes": ["*"], "tags": {"projeto": "x"}}]
assert revisar_projeto(adm) == ["adm: permissão ampla demais (*)", "sem alerta de orçamento"], f"A ação '*' sozinha também é ampla demais. Veio {revisar_projeto(adm)}."
`,
sol:R`PROJETO = [
    {"nome": "lake-loja", "tipo": "bucket", "publico": True, "tags": {"projeto": "loja"}},
    {"nome": "pg-vendas", "tipo": "banco", "subrede": "publica", "tags": {}},
    {"nome": "papel-bi", "tipo": "papel", "acoes": ["s3:GetObject", "s3:ListBucket"], "tags": {"projeto": "loja"}},
    {"nome": "papel-etl", "tipo": "papel", "acoes": ["s3:*"], "tags": {"projeto": "loja"}},
    {"nome": "converte-parquet", "tipo": "funcao", "tags": {"dono": "ana"}},
]

def revisar_projeto(recursos):
    problemas = []
    for r in recursos:
        nome, tipo = r["nome"], r["tipo"]
        if tipo == "bucket" and r.get("publico"):
            problemas.append(f"{nome}: bucket público")
        if tipo == "banco" and r.get("subrede") == "publica":
            problemas.append(f"{nome}: banco em sub-rede pública")
        if tipo == "papel" and any(a == "*" or a.endswith(":*") for a in r.get("acoes", [])):
            problemas.append(f"{nome}: permissão ampla demais (*)")
        if tipo != "alerta_orcamento" and "projeto" not in r.get("tags", {}):
            problemas.append(f"{nome}: sem tag projeto")
    if not any(r["tipo"] == "alerta_orcamento" for r in recursos):
        problemas.append("sem alerta de orçamento")
    return problemas

problemas = revisar_projeto(PROJETO)
for p in problemas:
    print("-", p)
`,
dica:R`Percorra com ‹for r in recursos:› e use ‹r.get(...)›, porque nem todo recurso tem todos os campos. Para as ações: ‹any(a == "*" or a.endswith(":*") for a in r.get("acoes", []))›. O alerta de orçamento é conferido uma vez só, depois do ‹for›: ‹if not any(r["tipo"] == "alerta_orcamento" for r in recursos)›.`},
faca:[
"Criar uma conta na nuvem escolhida e configurar um alerta de orçamento (ex.: US$ 5)",
"Criar um bucket/container, subir um arquivo Parquet e consultar com Athena ou Synapse serverless",
"Criar um papel (role) com permissão só de leitura nesse bucket e testar que ele não consegue gravar",
"Ligar as tags de custo e conferir o gasto do projeto no fim do mês"
],
q:[
["Onde o lake mora na nuvem?",["No disco de uma VM grande","No armazenamento de objetos (S3, ADLS)","No próprio warehouse (Redshift, Synapse)","Num banco relacional gerenciado"],1,"Armazenamento barato, durável e separado do processamento."],
["O que é privilégio mínimo no IAM?",["Dar só a permissão necessária para a tarefa","Dar a cada pessoa o menor cargo possível","Usar a conta root só uma vez por dia","Dar permissão de leitura a todos e escrita a ninguém"],0,"Exatamente o que você já faz com GRANT no banco."],
["O primeiro passo ao abrir uma conta de nuvem para estudar:",["Criar um usuário admin com chave de acesso","Criar um alerta de orçamento","Escolher a região mais barata","Ligar o nível gratuito de todos os serviços"],1,"Evita a fatura surpresa. Chave de acesso de admin é justamente o que não se cria."]
]},

{id:"fe-12",t:"Armazenamento na nuvem e permissões (IAM)",min:30,tr:["c40","c41"],
body:R`
## Armazenamento de objetos

O S3 (AWS), o ADLS/Blob (Azure) e o GCS (Google) guardam **objetos**: um arquivo com um nome (a **chave**) dentro de um **bucket**. Não existem pastas de verdade: ‹ouro/producao/data=2026-12-02/parte-0.parquet› é só um nome comprido com barras, que as ferramentas mostram como pastas.

~~~pyx
import boto3

s3 = boto3.client("s3")
s3.upload_file("producao.parquet", "lake-empresa", "bronze/producao/data=2026-12-02/parte-0.parquet")

resp = s3.list_objects_v2(Bucket="lake-empresa", Prefix="bronze/producao/")
for o in resp.get("Contents", []):
    print(o["Key"], o["Size"])

import pandas as pd                       # pandas lê direto com o pacote s3fs
df = pd.read_parquet("s3://lake-empresa/bronze/producao/")
~~~

- **classes de armazenamento**: padrão (acesso frequente), infrequente, arquivo (Glacier): quanto mais fria, mais barata para guardar e mais cara/lenta para ler;
- **ciclo de vida**: regra automática, como "bronze vai para infrequente depois de 30 dias e é apagada depois de 2 anos";
- **versionamento**: guarda versões anteriores de cada objeto; salva você de um apagamento acidental.

## IAM: quem pode fazer o quê

Toda chamada à nuvem é autorizada por uma **política**: um JSON que lista ações permitidas sobre recursos. É o GRANT do mundo cloud.

~~~py
import json

politica = {
    "Version": "2012-10-17",
    "Statement": [{
        "Sid": "LerBronze",
        "Effect": "Allow",
        "Action": ["s3:GetObject"],
        "Resource": "arn:aws:s3:::lake-empresa/bronze/*",
    }],
}
print(json.dumps(politica, indent=2))
~~~

- **ARN** é o nome completo do recurso: ‹arn:aws:s3:::bucket› é o bucket (para **listar**); ‹arn:aws:s3:::bucket/prefixo/*› são os objetos (para **ler e gravar**);
- ‹s3:ListBucket› age sobre o bucket; ‹s3:GetObject› e ‹s3:PutObject›, sobre os objetos. Confundir os dois é o erro número um;
- dá para restringir a listagem a um prefixo com ‹Condition› e ‹s3:prefix›;
- **privilégio mínimo**: nada de ‹"Action": "*"› ou ‹"Resource": "*"›;
- programas usam **papéis** (roles) com credenciais temporárias, não usuário com chave fixa no código.

> Comece negando tudo e libere aos poucos, olhando o erro ‹AccessDenied›: ele diz qual ação faltou. É o mesmo raciocínio de conceder permissões num banco de produção.
`,
ex:{mode:"py",
enun:R`
O time de BI precisa **listar e ler** os arquivos da camada ouro do bucket ‹lake-empresa› (prefixo ‹ouro/›) e **nada mais**. Monte o dicionário ‹politica› com:

- ‹"Version": "2012-10-17"›;
- um statement com ‹s3:ListBucket› no **bucket** (‹arn:aws:s3:::lake-empresa›), com a condição ‹{"StringLike": {"s3:prefix": ["ouro/*"]}}›;
- um statement com ‹s3:GetObject› nos **objetos** de ‹ouro/› (‹arn:aws:s3:::lake-empresa/ouro/*›).

Todos com ‹"Effect": "Allow"›. Nenhum curinga em ação ou recurso além do ‹ouro/*›.
`,
start:R`import json

politica = {
    "Version": "2012-10-17",
    "Statement": [
        # complete
    ],
}

print(json.dumps(politica, indent=2))
`,
check:R`assert politica.get("Version") == "2012-10-17", "Version deve ser '2012-10-17'."
st = politica.get("Statement")
assert isinstance(st, list) and st, "Statement deve ser uma lista com os statements."
acoes = {}
for s in st:
    assert s.get("Effect") == "Allow", "Use Effect 'Allow' em todos os statements."
    a = s.get("Action"); a = [a] if isinstance(a, str) else a
    r = s.get("Resource"); r = [r] if isinstance(r, str) else r
    for x in a:
        assert x in ("s3:ListBucket", "s3:GetObject"), f"A ação {x!r} dá mais do que o necessário: só ListBucket e GetObject."
        acoes.setdefault(x, []).append((r, s.get("Condition")))
    for y in r:
        assert y in ("arn:aws:s3:::lake-empresa", "arn:aws:s3:::lake-empresa/ouro/*"), f"Recurso {y!r} não deveria estar na política: só o bucket e lake-empresa/ouro/*."
assert "s3:ListBucket" in acoes and "s3:GetObject" in acoes, "Faltou ListBucket ou GetObject."
for r, cond in acoes["s3:ListBucket"]:
    assert r == ["arn:aws:s3:::lake-empresa"], "ListBucket age sobre o BUCKET: arn:aws:s3:::lake-empresa (sem /...)."
    assert cond and cond.get("StringLike", {}).get("s3:prefix") in (["ouro/*"], "ouro/*"), "Restrinja a listagem com Condition {'StringLike': {'s3:prefix': ['ouro/*']}}."
for r, cond in acoes["s3:GetObject"]:
    assert r == ["arn:aws:s3:::lake-empresa/ouro/*"], "GetObject age sobre os OBJETOS: arn:aws:s3:::lake-empresa/ouro/*."
`,
sol:R`import json

politica = {
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "ListarOuro",
            "Effect": "Allow",
            "Action": ["s3:ListBucket"],
            "Resource": "arn:aws:s3:::lake-empresa",
            "Condition": {"StringLike": {"s3:prefix": ["ouro/*"]}},
        },
        {
            "Sid": "LerOuro",
            "Effect": "Allow",
            "Action": ["s3:GetObject"],
            "Resource": "arn:aws:s3:::lake-empresa/ouro/*",
        },
    ],
}

print(json.dumps(politica, indent=2))
`,
dica:R`Dois dicionários dentro de ‹Statement›. O de ‹s3:ListBucket› usa o ARN do bucket e a ‹Condition›; o de ‹s3:GetObject› usa o ARN com ‹/ouro/*›.`},
q:[
["No S3, uma 'pasta' é:",["Um diretório real, como no disco","Um bucket dentro do bucket","Uma partição física no disco","Parte do nome (chave) do objeto"],3,"As barras são só convenção de nome; o console mostra como pasta."],
["‹s3:ListBucket› age sobre qual recurso?",["Os objetos, com o ARN ‹bucket/*›","A conta inteira","Qualquer recurso, sem ARN","O bucket, com o ARN sem ‹/*›"],3,"Ler e gravar objetos usam o ARN com ‹/prefixo/*›; listar usa o ARN do bucket."],
["Como um programa deve se autenticar na nuvem?",["Chave de acesso fixa num arquivo de configuração fora do Git","Usuário e senha de uma conta só do programa","Chave de acesso numa variável de ambiente do servidor","Um papel (role) com credenciais temporárias"],3,"Nada de credencial permanente: a role entrega credenciais que expiram sozinhas."]
]},

{id:"fe-13",t:"Segurança, segredos e LGPD",min:25,tr:["c40"],
body:R`
Engenheiro de dados mexe com o dado mais sensível da empresa: salários, CPFs, saúde, clientes. Segurança não é tarefa de outra equipe.

## Segredos

- nunca no código nem no Git: variável de ambiente, arquivo ‹.env› fora do Git ou, melhor, um **cofre** (AWS Secrets Manager, Azure Key Vault, HashiCorp Vault, as Connections do Airflow);
- uma credencial por sistema e por ambiente (desenvolvimento ≠ produção), com o mínimo de permissão;
- troca periódica (rotação) e troca imediata se vazar;
- cuidado com logs: ‹print(conexao_str)› grava a senha no log.

~~~pyx
import os
senha = os.environ["ORA_SENHA"]             # falha logo se não estiver definida

import boto3, json                           # ou de um cofre
seg = json.loads(boto3.client("secretsmanager").get_secret_value(SecretId="prd/oracle")["SecretString"])
~~~

## LGPD em uma página

A Lei Geral de Proteção de Dados vale para **dado pessoal** (identifica uma pessoa: nome, CPF, e-mail, placa) e com regras mais duras para **dado sensível** (saúde, biometria, religião, origem racial...). O que muda no seu trabalho:

- **finalidade e minimização**: só traga para o lake o que tem uso definido. "Vai que um dia precisa" não é justificativa;
- **acesso restrito**: camadas com dado pessoal têm permissão própria;
- **retenção**: dado pessoal tem prazo; o ciclo de vida apaga sozinho;
- **direito de exclusão**: o titular pode pedir para apagar. Em lake com Iceberg, isso é um ‹DELETE› seguido de ‹expire_snapshots› (senão o dado continua nos snapshots antigos).

## Técnicas de proteção

| Técnica | O que faz | Reversível? |
| **mascaramento** | esconde parte (‹***.456.789-**›) para exibição | não |
| **pseudonimização** | troca por um código estável (hash com segredo) | só com o segredo/tabela |
| **anonimização** | remove de vez a ligação com a pessoa | não (aí deixa de ser dado pessoal) |
| **criptografia** | protege em repouso e em trânsito | sim, com a chave |

A pseudonimização com **hash + segredo** (HMAC) é muito útil em dados: o mesmo CPF vira sempre o mesmo código, então os JOINs continuam funcionando, mas ninguém lê o CPF:

~~~py
import hmac, hashlib

def pseudonimo(valor, segredo):
    return hmac.new(segredo.encode(), valor.encode(), hashlib.sha256).hexdigest()[:16]

print(pseudonimo("12345678909", "segredo-do-cofre"))
print(pseudonimo("12345678909", "segredo-do-cofre"))   # igual: dá para fazer JOIN
print(pseudonimo("12345678909", "outro-segredo"))      # sem o segredo, não dá para recalcular
~~~

> Hash **sem** segredo não protege CPF: existem só cerca de 1 bilhão de CPFs possíveis, e dá para calcular o hash de todos em minutos.
`,
ex:{mode:"py",
enun:R`
Escreva três funções de proteção:

- ‹mascarar_cpf(cpf)›: aceita ‹"123.456.789-09"› ou ‹"12345678909"› e devolve ‹"***.456.789-**"› (mostra só os 6 dígitos do meio, sempre nesse formato);
- ‹mascarar_email(email)›: ‹"ana.lima@empresa.com"› → ‹"a***@empresa.com"› (primeira letra, ‹***›, e o domínio inteiro);
- ‹pseudonimo(valor, segredo)›: os 16 primeiros caracteres do HMAC-SHA256 em hexadecimal, como no exemplo.
`,
start:R`import hmac, hashlib

def mascarar_cpf(cpf):
    pass

def mascarar_email(email):
    pass

def pseudonimo(valor, segredo):
    pass

print(mascarar_cpf("123.456.789-09"), mascarar_email("ana.lima@empresa.com"))
`,
check:R`import hmac, hashlib
assert mascarar_cpf("123.456.789-09") == "***.456.789-**", f"mascarar_cpf('123.456.789-09') deveria dar '***.456.789-**', deu {mascarar_cpf('123.456.789-09')!r}."
assert mascarar_cpf("98765432100") == "***.654.321-**", f"Também deve aceitar só dígitos: '98765432100' -> '***.654.321-**', deu {mascarar_cpf('98765432100')!r}. Tire a pontuação antes."
assert mascarar_email("ana.lima@empresa.com") == "a***@empresa.com", f"mascarar_email deveria dar 'a***@empresa.com', deu {mascarar_email('ana.lima@empresa.com')!r}."
assert mascarar_email("b@x.org") == "b***@x.org", "Para 'b@x.org', o resultado é 'b***@x.org'."
p1, p2, p3 = pseudonimo("123", "s1"), pseudonimo("123", "s1"), pseudonimo("123", "s2")
assert isinstance(p1, str) and len(p1) == 16, "pseudonimo deve devolver 16 caracteres hexadecimais."
assert p1 == p2, "O mesmo valor com o mesmo segredo deve dar sempre o mesmo pseudônimo."
assert p1 != p3, "Segredos diferentes devem dar pseudônimos diferentes."
assert p1 == hmac.new(b"s1", b"123", hashlib.sha256).hexdigest()[:16], "Use hmac.new(segredo.encode(), valor.encode(), hashlib.sha256).hexdigest()[:16]."
`,
sol:R`import hmac, hashlib

def mascarar_cpf(cpf):
    d = "".join(c for c in cpf if c.isdigit())
    return f"***.{d[3:6]}.{d[6:9]}-**"

def mascarar_email(email):
    usuario, dominio = email.split("@")
    return f"{usuario[0]}***@{dominio}"

def pseudonimo(valor, segredo):
    return hmac.new(segredo.encode(), valor.encode(), hashlib.sha256).hexdigest()[:16]

print(mascarar_cpf("123.456.789-09"), mascarar_email("ana.lima@empresa.com"))
`,
dica:R`Para o CPF, fique só com os dígitos (‹"".join(c for c in cpf if c.isdigit())›) e monte com fatias ‹d[3:6]› e ‹d[6:9]›. Para o e-mail, ‹usuario, dominio = email.split("@")›.`},
q:[
["Onde guardar a senha de produção de um pipeline?",["No código, num repositório privado","Num cofre de segredos ou nas connections do orquestrador","Num arquivo .env que vai junto no Git","Na variável de ambiente escrita no Dockerfile"],1,"E com rotação periódica. O que entra no Git (ou na imagem) fica para sempre no histórico."],
["Por que hash de CPF sem segredo não protege?",["Porque SHA-256 é reversível","Porque dois CPFs diferentes dão o mesmo hash","Porque dá para calcular o hash de todos os CPFs possíveis em pouco tempo","Porque o hash muda a cada execução"],2,"São só um bilhão de CPFs possíveis. Use HMAC com um segredo guardado no cofre."],
["Depois de um DELETE de dado pessoal no Iceberg, o que mais é preciso?",["Rodar ‹OPTIMIZE› para compactar","Recriar a tabela","Expirar os snapshots antigos, que ainda contêm o dado","Nada: o DELETE já apaga os arquivos"],2,"Senão o time travel ainda mostra o dado. O DELETE cria um snapshot novo; os arquivos velhos continuam lá."]
]},

{id:"fe-14",t:"Custos na nuvem: estimar e cortar",min:20,tr:["c41"],
body:R`
Na nuvem, cada consulta e cada GB têm preço, e a conta chega no fim do mês. Engenheiro de dados que sabe estimar custo vale ouro.

## Onde está o dinheiro

| Item | Cobra por | Como cortar |
| armazenamento | GB por mês, conforme a classe | ciclo de vida, Parquet comprimido, apagar o que não usa |
| consulta (Athena, BigQuery) | dado **lido** (ex.: Athena US$ 5 por TB; BigQuery sob demanda US$ 6,25) | colunas certas, filtro na partição, formato colunar |
| processamento (Spark, Glue) | tempo × tamanho do cluster | desligar quando acaba, dimensionar certo, spot |
| transferência | GB que **sai** da nuvem ou entre regiões | processar onde o dado está |

## A conta de uma consulta

No Athena (e no BigQuery sob demanda), o custo depende do volume **lido**, não do tamanho do resultado. Um ‹SELECT *› numa tabela de 2 TB em CSV lê 2 TB. A mesma pergunta em Parquet, lendo 3 de 20 colunas e 7 de 365 partições, lê uma fração mínima:

~~~py
tabela_gb = 2000
preco_tb = 5.0

def custo(gb_lidos):
    return gb_lidos / 1000 * preco_tb

ruim = custo(tabela_gb)
boa = custo(tabela_gb * (3 / 20) * (7 / 365))
print(f"SELECT * em tudo:  US$ {ruim:.2f} por consulta")
print(f"colunas + partição: US$ {boa:.4f} por consulta  ({ruim / boa:.0f}x mais barato)")
print(f"num painel com 200 consultas por dia: US$ {ruim * 200 * 30:,.0f} x US$ {boa * 200 * 30:,.2f} por mês")
~~~

## Hábitos que economizam

- **etiquete** tudo (projeto, dono, ambiente) e acompanhe o custo por etiqueta;
- **alerta de orçamento** em toda conta;
- ambientes de teste **desligam sozinhos** à noite;
- tabelas de ouro **pré-agregadas** para painéis: o painel lê 10 MB em vez de varrer a prata;
- limite de dados lidos por consulta (o Athena permite por grupo de trabalho).

> Custo também é argumento de projeto: "essa mudança economiza US$ 3 mil por mês" convence qualquer gestor, e é uma ótima linha de currículo.
`,
ex:{mode:"py",
enun:R`
Escreva ‹custo_consulta(gb_tabela, frac_colunas=1.0, frac_particoes=1.0, preco_tb=5.0)›:

- GB lidos = ‹gb_tabela × frac_colunas × frac_particoes›, com **mínimo de 0,01 GB** (10 MB, a cobrança mínima por consulta);
- custo = GB lidos / 1000 × ‹preco_tb›, arredondado a **4 casas**.

Depois calcule ‹mensal_antes› e ‹mensal_depois›: o custo de **30 dias** de um painel que roda **200 consultas por dia** numa tabela de 2000 GB, antes (lendo tudo) e depois (3 de 20 colunas, 7 de 365 partições). Arredonde os dois a 2 casas.
`,
start:R`def custo_consulta(gb_tabela, frac_colunas=1.0, frac_particoes=1.0, preco_tb=5.0):
    pass

mensal_antes = 0
mensal_depois = 0
print(mensal_antes, mensal_depois)
`,
check:R`assert custo_consulta(2000) == 10.0, f"Ler 2000 GB a US$ 5/TB custa 10.0; deu {custo_consulta(2000)}."
assert custo_consulta(1000, 0.5, 0.5) == 1.25, f"1000 GB x 0,5 x 0,5 = 250 GB = 1.25; deu {custo_consulta(1000, 0.5, 0.5)}."
assert custo_consulta(0.001) == 0.0001, f"Abaixo de 10 MB cobra o mínimo de 0,01 GB = 0.0001; deu {custo_consulta(0.001)}."
assert custo_consulta(100, preco_tb=6.25) == 0.625, "Respeite o parâmetro preco_tb."
assert mensal_antes == 60000.0, f"mensal_antes deveria ser 60000.0 (10 x 200 x 30); veio {mensal_antes}."
esp = round(custo_consulta(2000, 3 / 20, 7 / 365) * 200 * 30, 2)
assert mensal_depois == esp, f"mensal_depois deveria ser {esp}; veio {mensal_depois}."
`,
sol:R`def custo_consulta(gb_tabela, frac_colunas=1.0, frac_particoes=1.0, preco_tb=5.0):
    gb_lidos = max(gb_tabela * frac_colunas * frac_particoes, 0.01)
    return round(gb_lidos / 1000 * preco_tb, 4)

mensal_antes = round(custo_consulta(2000) * 200 * 30, 2)
mensal_depois = round(custo_consulta(2000, 3 / 20, 7 / 365) * 200 * 30, 2)
print(mensal_antes, mensal_depois)
`,
dica:R`‹gb_lidos = max(gb_tabela * frac_colunas * frac_particoes, 0.01)› e ‹round(gb_lidos / 1000 * preco_tb, 4)›. Para o mensal: ‹round(custo_consulta(...) * 200 * 30, 2)›.`},
q:[
["No Athena, o que define o custo de uma consulta?",["O tamanho do resultado","O tempo que a consulta leva","O número de consultas por mês","O volume de dados lidos"],3,"Por isso formato colunar e partição economizam tanto."],
["Qual hábito evita a fatura surpresa?",["Usar sempre a região mais barata","Desligar os recursos toda sexta","Alerta de orçamento e etiquetas em tudo","Usar só serviços do nível gratuito"],2,"Sem etiqueta, ninguém sabe de onde veio o gasto."],
["Painel lento e caro lendo a camada prata inteira. Melhor saída?",["Uma tabela de ouro pré-agregada para o painel","Aumentar o cluster","Pôr um cache na frente do painel","Particionar a prata por cliente"],0,"O painel passa a ler megabytes em vez de terabytes. Cache ajuda, mas a primeira leitura continua cara."]
]},

{id:"fe-6",t:"Infraestrutura como código com Terraform",min:20,tr:["c44"],
body:R`
Criar recurso clicando no console da nuvem não tem histórico, não tem revisão e não dá para repetir igual em outro ambiente. Com **Terraform**, a infraestrutura é descrita em arquivos ‹.tf›, versionados no Git como qualquer código.

~~~txt
# main.tf
terraform {
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }
  }
}

provider "aws" {
  region = "sa-east-1"
}

resource "aws_s3_bucket" "lake" {
  bucket = "lake-producao-treino-1234"
  tags   = { projeto = "lake", dono = "dados" }
}

resource "aws_s3_bucket_versioning" "lake" {
  bucket = aws_s3_bucket.lake.id
  versioning_configuration { status = "Enabled" }
}
~~~

## O ciclo

~~~sh
terraform init      # baixa os providers
terraform plan      # mostra o que VAI mudar, sem mudar nada
terraform apply     # aplica (pede confirmação)
terraform destroy   # remove tudo o que criou
~~~

O ‹plan› é o coração: como um script de mudança revisado antes da janela de manutenção. Em equipe, o plan roda no pull request (aula de CI/CD) e o apply, depois do merge.

## O state

O Terraform guarda num arquivo de **state** o que ele criou, para comparar com o código. Em equipe, o state fica num bucket remoto com trava, nunca no Git (pode conter segredos).

> Mesmo papel de um script DDL versionado, mas para a nuvem toda: buckets, permissões, redes, bancos, o Airflow gerenciado.
`,
faca:[
"Instalar o Terraform e criar um bucket na nuvem escolhida com ‹init›, ‹plan› e ‹apply›",
"Mudar uma tag no código, rodar ‹plan› e ler o que ele mostra antes de aplicar",
"Rodar ‹terraform destroy› e confirmar que o bucket sumiu",
"Colocar o projeto no Git com ‹.terraform/› e ‹*.tfstate› no ‹.gitignore›"
],
ex:{mode:"py",
enun:R`
O ‹terraform plan› compara o que o **código** pede com o que o **state** diz que existe, e mostra três tipos de mudança: criar (‹+›), alterar (‹~›) e destruir (‹-›).

Escreva ‹plano(codigo, state)›: os dois são dicionários ‹{nome_do_recurso: {atributos}}›. Devolva ‹{"criar": [...], "alterar": [...], "destruir": [...]}›, cada lista com os nomes **em ordem alfabética**. Um recurso é alterado quando existe nos dois lados com atributos diferentes.
`,
start:R`def plano(codigo, state):
    p = {"criar": [], "alterar": [], "destruir": []}
    # complete
    return p


codigo = {
    "aws_s3_bucket.lake": {"bucket": "lake-empresa", "versionamento": True},
    "aws_s3_bucket.logs": {"bucket": "logs-empresa"},
    "aws_glue_catalog_database.ouro": {"name": "ouro"},
}
state = {
    "aws_s3_bucket.lake": {"bucket": "lake-empresa", "versionamento": False},
    "aws_s3_bucket.logs": {"bucket": "logs-empresa"},
    "aws_instance.teste_antigo": {"tipo": "t3.micro"},
}
p = plano(codigo, state)
for sinal, chave in (("+", "criar"), ("~", "alterar"), ("-", "destruir")):
    for nome in p[chave]:
        print(sinal, nome)
print(f"Plan: {len(p['criar'])} to add, {len(p['alterar'])} to change, {len(p['destruir'])} to destroy.")
`,
check:R`p = plano(codigo, state)
assert p["criar"] == ["aws_glue_catalog_database.ouro"], f"criar: o que está no código e não está no state; veio {p['criar']}"
assert p["alterar"] == ["aws_s3_bucket.lake"], f"alterar: está nos dois, com atributos diferentes (versionamento mudou); veio {p['alterar']}"
assert p["destruir"] == ["aws_instance.teste_antigo"], f"destruir: está no state e saiu do código; veio {p['destruir']}"
assert plano(codigo, codigo) == {"criar": [], "alterar": [], "destruir": []}, "Código igual ao state: plano vazio (No changes)."
p2 = plano({"b": {}, "a": {}}, {})
assert p2["criar"] == ["a", "b"], "Devolva as listas em ordem alfabética."
assert "Plan: 1 to add, 1 to change, 1 to destroy." in _saida, "Mostre a linha final no formato do Terraform: Plan: 1 to add, 1 to change, 1 to destroy."
`,
sol:R`def plano(codigo, state):
    p = {"criar": [], "alterar": [], "destruir": []}
    for nome in sorted(codigo):
        if nome not in state:
            p["criar"].append(nome)
        elif codigo[nome] != state[nome]:
            p["alterar"].append(nome)
    for nome in sorted(state):
        if nome not in codigo:
            p["destruir"].append(nome)
    return p


codigo = {
    "aws_s3_bucket.lake": {"bucket": "lake-empresa", "versionamento": True},
    "aws_s3_bucket.logs": {"bucket": "logs-empresa"},
    "aws_glue_catalog_database.ouro": {"name": "ouro"},
}
state = {
    "aws_s3_bucket.lake": {"bucket": "lake-empresa", "versionamento": False},
    "aws_s3_bucket.logs": {"bucket": "logs-empresa"},
    "aws_instance.teste_antigo": {"tipo": "t3.micro"},
}
p = plano(codigo, state)
for sinal, chave in (("+", "criar"), ("~", "alterar"), ("-", "destruir")):
    for nome in p[chave]:
        print(sinal, nome)
print(f"Plan: {len(p['criar'])} to add, {len(p['alterar'])} to change, {len(p['destruir'])} to destroy.")
`,
dica:R`Percorra ‹sorted(codigo)›: não está no state → criar; está, mas ‹codigo[nome] != state[nome]› → alterar. Depois percorra ‹sorted(state)›: não está no código → destruir.`},
q:[
["O que o ‹terraform plan› faz?",["Aplica as mudanças pedindo confirmação","Baixa os providers e prepara a pasta","Mostra o que vai mudar, sem mudar nada","Confere só a sintaxe dos arquivos"],2,"É a revisão antes do apply. Baixar providers é ‹init›; sintaxe é ‹validate›."],
["Onde fica o state em equipe?",["No Git, junto com o código","Na máquina de quem rodou o último apply","Num backend remoto com trava","Dentro de cada recurso, na própria nuvem"],2,"Assim todos usam o mesmo state, sem conflito. No Git ele vaza segredos e não tem trava."],
["Por que infraestrutura como código?",["Porque fica mais barato que criar pelo console","Porque o console não deixa criar alguns recursos","Histórico, revisão e repetição idêntica entre ambientes","Porque assim a nuvem não cobra pelos recursos parados"],2,"A infraestrutura ganha as mesmas garantias do código."]
]},

{id:"fe-15",t:"Terraform a fundo: variáveis, módulos e ambientes",min:25,tr:["c44"],
body:R`
O Terraform da primeira aula cria um bucket. Na vida real, você precisa do **mesmo** conjunto de recursos em desenvolvimento, homologação e produção, com pequenas diferenças. É aí que entram variáveis, módulos e ambientes.

## Variáveis e saídas

~~~txt
# variables.tf
variable "ambiente" {
  type        = string
  description = "dev, hml ou prd"
}
variable "dias_bronze" {
  type    = number
  default = 30
}

# main.tf
resource "aws_s3_bucket" "lake" {
  bucket = "lake-empresa-${"$"}{var.ambiente}"
  tags   = { ambiente = var.ambiente, projeto = "lake" }
}

# outputs.tf
output "bucket_lake" {
  value = aws_s3_bucket.lake.bucket
}
~~~

Os valores vêm de um arquivo por ambiente: ‹terraform apply -var-file=prd.tfvars›.

## Módulos: reaproveitar um conjunto

Um módulo é uma pasta de ‹.tf› usada como bloco. Em vez de repetir bucket + regras + permissões em cada projeto:

~~~txt
module "lake_vendas" {
  source       = "./modulos/lake"
  nome         = "vendas"
  ambiente     = var.ambiente
  dias_bronze  = 15
}
~~~

## State remoto, travado

~~~txt
terraform {
  backend "s3" {
    bucket         = "empresa-terraform-state"
    key            = "lake/prd.tfstate"
    region         = "sa-east-1"
    dynamodb_table = "terraform-lock"     # impede dois applies ao mesmo tempo
    encrypt        = true
  }
}
~~~

## Recursos que já existem

Criou algo na mão antes do Terraform? ‹terraform import› (ou o bloco ‹import›) traz para o state, e daí em diante ele gerencia. E ‹terraform plan› mostrando mudanças que ninguém fez no código revela **drift**: alguém alterou pelo console.

## No pipeline de CI

1. pull request → ‹terraform fmt -check›, ‹validate› e ‹plan›; o plan vai como comentário no PR;
2. revisão humana lendo o plan (atenção a qualquer **destroy**);
3. merge → ‹apply› automático, com a credencial de um papel só para isso.

> ‹prevent_destroy = true› no ‹lifecycle› de recursos críticos (o bucket do lake, o banco) faz o Terraform se recusar a apagá-los, mesmo que alguém remova do código por engano.
`,
faca:[
"Transformar o bucket da primeira aula em código com ‹variable \"ambiente\"› e criar dois ambientes (‹dev.tfvars› e ‹prd.tfvars›)",
"Extrair o bucket com as regras de ciclo de vida para um módulo em ‹modulos/lake› e usar duas vezes",
"Configurar o state remoto num bucket com trava e rodar ‹plan› de duas máquinas (ou terminais)",
"Mudar uma tag pelo console e ver o drift aparecer no ‹terraform plan›"
],
ex:{mode:"py",
enun:R`
Alguns atributos não podem ser alterados no lugar: trocar o **nome** de um bucket, por exemplo, obriga o Terraform a destruir e criar de novo (o plan mostra ‹-/+ ... forces replacement›). Num bucket com dados, isso é um desastre, e é para isso que existe o ‹prevent_destroy›.

Escreva ‹revisar(mudancas, imutaveis, protegidos)›. ‹mudancas› é um dicionário ‹{recurso: {atributo: (antes, depois)}}›. Devolva ‹{recurso: "alterar" | "recriar"}›: é ‹"recriar"› se algum atributo mudado estiver em ‹imutaveis›. Se um recurso a recriar estiver em ‹protegidos›, levante ‹ValueError› com o nome do recurso na mensagem (como o Terraform faz: o plan falha).
`,
start:R`def revisar(mudancas, imutaveis, protegidos):
    acoes = {}
    for recurso, attrs in mudancas.items():
        acoes[recurso] = "alterar"     # complete: recriar? protegido?
    return acoes


mudancas = {
    "aws_s3_bucket.lake": {"tags": ({"time": "dados"}, {"time": "dados", "custo": "lake"})},
    "aws_s3_bucket.bruto": {"bucket": ("bruto-empresa", "bronze-empresa")},
}
print(revisar(mudancas, imutaveis={"bucket", "region"}, protegidos=set()))
try:
    revisar(mudancas, imutaveis={"bucket", "region"}, protegidos={"aws_s3_bucket.bruto"})
except ValueError as e:
    print("plan falhou:", e)
`,
check:R`m = {
    "aws_s3_bucket.lake": {"tags": ({"t": 1}, {"t": 2})},
    "aws_s3_bucket.bruto": {"bucket": ("bruto", "bronze"), "tags": ({}, {"a": 1})},
}
assert revisar(m, {"bucket", "region"}, set()) == {"aws_s3_bucket.lake": "alterar", "aws_s3_bucket.bruto": "recriar"}, "Mudar só tags é alterar no lugar; mudar o bucket (imutável) obriga a recriar."
try:
    revisar(m, {"bucket"}, {"aws_s3_bucket.bruto"})
except ValueError as e:
    assert "aws_s3_bucket.bruto" in str(e), "A mensagem do ValueError deve dizer qual recurso está protegido."
else:
    raise AssertionError("Recurso protegido (prevent_destroy) que precisaria ser recriado: levante ValueError.")
assert revisar(m, {"bucket"}, {"aws_s3_bucket.lake"})["aws_s3_bucket.lake"] == "alterar", "prevent_destroy não impede alteração no lugar, só destruição."
`,
sol:R`def revisar(mudancas, imutaveis, protegidos):
    acoes = {}
    for recurso, attrs in mudancas.items():
        recriar = any(a in imutaveis for a in attrs)
        if recriar and recurso in protegidos:
            raise ValueError(f"{recurso} tem prevent_destroy e a mudança exige recriar o recurso")
        acoes[recurso] = "recriar" if recriar else "alterar"
    return acoes


mudancas = {
    "aws_s3_bucket.lake": {"tags": ({"time": "dados"}, {"time": "dados", "custo": "lake"})},
    "aws_s3_bucket.bruto": {"bucket": ("bruto-empresa", "bronze-empresa")},
}
print(revisar(mudancas, imutaveis={"bucket", "region"}, protegidos=set()))
try:
    revisar(mudancas, imutaveis={"bucket", "region"}, protegidos={"aws_s3_bucket.bruto"})
except ValueError as e:
    print("plan falhou:", e)
`,
dica:R`‹recriar = any(a in imutaveis for a in attrs)›. Se ‹recriar and recurso in protegidos›, ‹raise ValueError(f"{recurso} ...")›.`},
q:[
["Como usar o mesmo código para dev e produção?",["Copiar a pasta e mudar os valores","Editar os valores antes de cada apply","Um workspace para cada ambiente com código diferente","Um arquivo .tfvars por ambiente para as variáveis"],3,"O código é o mesmo; os valores mudam."],
["O que é drift?",["Diferença entre a infraestrutura real e o código, por mudança manual","State travado por outro apply","Diferença de versão entre providers","Um recurso que o Terraform não sabe criar"],0,"O plan mostra e permite corrigir."],
["Para que serve ‹prevent_destroy›?",["Impedir mudanças manuais pelo console","Travar o state durante o apply","Impedir que o Terraform apague um recurso crítico","Fazer backup antes de destruir"],2,"Proteção contra remoção acidental: o plan falha se tentar destruir o recurso."]
]},

{id:"fe-7",t:"Portfólio, currículo e entrevista",min:25,tr:["c53","c54"],
body:R`
## O projeto de portfólio que funciona

Recrutador abre o GitHub e dá 2 minutos para cada repositório. O README precisa responder, nesta ordem:

1. **O problema**: "Monitorar o tamanho e os backups de 40 bancos SQL Server e Oracle".
2. **A arquitetura**: um diagrama (origem → ingestão → bronze/prata/ouro → painel) com as ferramentas.
3. **Como rodar**: ‹docker compose up› e pronto, com dados de exemplo.
4. **Decisões**: por que incremental, por que Iceberg, o que você faria com mais tempo.
5. **Resultado**: uma imagem do painel.

Os projetos da trilha (do banco ao lake, monitor orquestrado, warehouse com dbt, pipeline na nuvem) foram escolhidos porque juntam o que você já sabe de DBA com as ferramentas novas.

## Currículo de transição

- título: **Engenheiro de Dados** (ou "DBA → Engenharia de Dados"), não "DBA buscando oportunidade";
- em cada experiência, troque tarefas por **resultados com números**: "automatizei a coleta de 40 bancos com Python, eliminando 5 h/semana de trabalho manual";
- a experiência de DBA conta muito: confiabilidade, desempenho, segurança, recuperação. Escreva com o vocabulário de dados: "pipelines", "SLAs", "observabilidade".

## A entrevista técnica

Quase sempre tem três partes:

**1. SQL ao vivo.** Os temas que mais caem estão nas aulas: JOINs e anti-join, GROUP BY com HAVING, window functions (ranking, LAG, acumulado), deduplicar com ROW_NUMBER, CTEs. Pense em voz alta, comece simples, confira com um exemplo pequeno.

**2. Modelagem.** "Modele as vendas de uma rede de lojas." Declare o **grão** primeiro, depois dimensões e medidas, e pergunte sobre histórico (SCD).

**3. Desenho de pipeline.** "Traga os pedidos do sistema para o lake, de hora em hora." Um roteiro que impressiona:

- volume e frequência? (decide lote x streaming);
- como saber o que mudou? (marca d'água, CDC; e os DELETEs?);
- formato e camadas (Parquet/Iceberg, bronze/prata/ouro);
- idempotência e reprocessamento;
- testes de qualidade e alertas;
- orquestração, retries e monitoramento;
- custo e segurança.

> Na transição, o seu diferencial é contar casos reais: "quando o backup falhava de madrugada, eu…". Engenharia de dados é, no fundo, confiabilidade de dados, e isso você faz há anos.
`,
ex:{mode:"py",
enun:R`
Duas ferramentas para revisar o portfólio antes de mandar o link:

1. ‹faltando_no_readme(md)›: devolve as seções de ‹SECOES› que **faltam** no README, na ordem de ‹SECOES›. Uma seção conta só se aparecer num **título** do Markdown (linha que começa com ‹#›), ignorando maiúsculas. Um título com outras palavras também vale (‹### DECISÕES técnicas›). A palavra solta num parágrafo **não** conta.
2. ‹linha_forte(linha)›: ‹True› se a linha do currículo tem **algum número** e **não** começa com "Responsável por" (ignorando maiúsculas): resultado medido, não tarefa.

Depois guarde ‹faltam = faltando_no_readme(README)› e ‹fortes›, as linhas de ‹CURRICULO› que passam em ‹linha_forte›, na ordem.
`,
start:R`SECOES = ["problema", "arquitetura", "como rodar", "decisões", "resultado"]

README = """# Monitor de bancos
## O problema
Monitorar o tamanho e os backups de 40 bancos SQL Server e Oracle.
## Arquitetura
Coleta em Python -> bronze (Parquet) -> prata -> ouro (DuckDB) -> painel.
## Como rodar
docker compose up
Resultado: em breve.
"""

CURRICULO = [
    "Responsável por 40 bancos SQL Server",
    "Automatizei a coleta de 40 bancos com Python, eliminando 5 h/semana de trabalho manual",
    "Melhorei o desempenho das consultas",
    "Reduzi o tempo de restore de 4 h para 40 min com backups testados toda semana",
]

def faltando_no_readme(md):
    # TODO: pegue só as linhas de título e procure cada seção nelas
    return []

def linha_forte(linha):
    # TODO
    return True

faltam = faltando_no_readme(README)
fortes = [l for l in CURRICULO if linha_forte(l)]
print("faltam:", faltam)
print("fortes:", fortes)
`,
check:R`r = faltando_no_readme(README)
assert r == ["decisões", "resultado"], f"No README de exemplo faltam 'decisões' e 'resultado' (a palavra Resultado aparece, mas num parágrafo, não num título). Veio {r}."
completo = "# X\n## Problema\n## A arquitetura\n## Como rodar\n### DECISÕES técnicas\n## Resultado\n"
r = faltando_no_readme(completo)
assert r == [], f"Ignore maiúsculas e aceite títulos com outras palavras ('### DECISÕES técnicas'). Faltando, segundo o seu código: {r}."
assert faltando_no_readme("") == SECOES, "Num README vazio faltam as 5 seções, na ordem de SECOES."
assert linha_forte("Automatizei 3 relatórios mensais") is True, "Uma linha com número e sem 'Responsável por' é forte (devolva True)."
assert linha_forte("Melhorei o desempenho das consultas") is False, "Sem número, não há resultado medido (devolva False)."
assert linha_forte("responsável por 40 bancos") is False, "'Responsável por' descreve tarefa, não resultado. Ignore maiúsculas."
assert faltam == ["decisões", "resultado"], "Guarde faltam = faltando_no_readme(README)."
assert fortes == [CURRICULO[1], CURRICULO[3]], f"As linhas fortes são a 2ª e a 4ª do CURRICULO; veio {fortes}."
`,
sol:R`SECOES = ["problema", "arquitetura", "como rodar", "decisões", "resultado"]

README = """# Monitor de bancos
## O problema
Monitorar o tamanho e os backups de 40 bancos SQL Server e Oracle.
## Arquitetura
Coleta em Python -> bronze (Parquet) -> prata -> ouro (DuckDB) -> painel.
## Como rodar
docker compose up
Resultado: em breve.
"""

CURRICULO = [
    "Responsável por 40 bancos SQL Server",
    "Automatizei a coleta de 40 bancos com Python, eliminando 5 h/semana de trabalho manual",
    "Melhorei o desempenho das consultas",
    "Reduzi o tempo de restore de 4 h para 40 min com backups testados toda semana",
]

def faltando_no_readme(md):
    titulos = [l.lower() for l in md.splitlines() if l.startswith("#")]
    return [s for s in SECOES if not any(s in t for t in titulos)]

def linha_forte(linha):
    tem_numero = any(c.isdigit() for c in linha)
    return tem_numero and not linha.lower().startswith("responsável por")

faltam = faltando_no_readme(README)
fortes = [l for l in CURRICULO if linha_forte(l)]
print("faltam:", faltam)
print("fortes:", fortes)
`,
dica:R`Títulos: ‹[l.lower() for l in md.splitlines() if l.startswith("#")]›. Depois, para cada seção ‹s›, ela falta se ‹not any(s in t for t in titulos)›. Número na linha: ‹any(c.isdigit() for c in linha)›; e ‹linha.lower().startswith("responsável por")›.`},
faca:[
"Escrever o README do Projeto 1 seguindo os 5 pontos acima, com um diagrama",
"Reescrever três linhas do currículo no formato ação + ferramenta + resultado com número",
"Treinar em voz alta o roteiro de desenho de pipeline com o exemplo dos pedidos, em até 15 minutos",
"Resolver 10 exercícios de SQL de entrevista (sites como DataLemur ou StrataScratch) cronometrando"
],
q:[
["O que vem primeiro numa pergunta de modelagem?",["Declarar o grão","Escolher as dimensões","Listar as métricas do painel","Escolher entre estrela e floco de neve"],0,"Sem grão definido, o resto da modelagem desanda."],
["Num desenho de pipeline, por que perguntar sobre DELETEs na origem?",["Porque DELETE trava a tabela durante a extração","Porque linhas apagadas quebram o particionamento","Porque a marca d'água não os enxerga e isso muda a estratégia de captura","Porque o Airflow não processa DELETEs"],2,"Mostra que você conhece os limites da carga incremental (e quando usar CDC)."],
["Como descrever uma experiência no currículo?",["Lista das tarefas do cargo","Lista de todas as ferramentas que você já usou","Descrição da empresa e do time","Ação, ferramenta e resultado com número"],3,"Resultado mensurável chama a atenção: 'reduzi o tempo da carga de 3 h para 20 min com X'."]
]}
]});
}
