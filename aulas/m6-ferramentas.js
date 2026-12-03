{
const R=String.raw;
(window.AULAS=window.AULAS||[]).push({
id:"fe",t:"Ferramentas do engenheiro de dados",c:"#b18cff",fase:"Trilha · fases 1, 5 e 6",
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
q:[
["O que o ‹git add› faz?",["Envia para o GitHub","Coloca a mudança no staging para o próximo commit","Cria uma branch","Baixa as mudanças"],1,"O commit leva o que está no staging."],
["Commitou uma senha. Qual o primeiro passo?",["Apagar o arquivo","Trocar a senha","Fazer outro commit","Nada"],1,"Ela já está no histórico; considere-a vazada."],
["Para que serve o pull request?",["Baixar código","Propor a mudança para revisão e testes antes de entrar na main","Apagar a branch","Criar o repositório"],1,"É o ponto de revisão e de CI."]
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
q:[
["Qual comando acompanha um log em tempo real?",["cat","tail -f","ls -la","grep"],1,"‹tail -f› fica mostrando as linhas novas."],
["O que o ‹|› (pipe) faz?",["Apaga arquivos","Manda a saída de um comando para a entrada do outro","Cria variáveis","Roda em segundo plano"],1,"É o encadeamento de comandos."],
["Em ‹0 6 * * *› no cron, quando o comando roda?",["A cada 6 minutos","Todo dia às 06:00","Dia 6 de cada mês","A cada 6 horas"],1,"Minuto 0, hora 6, todo dia, todo mês, todo dia da semana."]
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
q:[
["Qual a diferença entre imagem e container?",["Nenhuma","Imagem é a receita empacotada; container é ela rodando","Container é maior","Imagem roda e container não"],1,"De uma imagem saem vários containers."],
["Dentro do compose, como o script acessa o serviço ‹banco›?",["localhost","Pelo nome do serviço: banco","Pelo IP do PC","Não acessa"],1,"O compose cria uma rede onde os serviços se acham pelo nome."],
["O que acontece com os dados de um container removido sem volume?",["Ficam salvos","Somem","Vão para o Git","Viram imagem"],1,"Dado que precisa sobreviver vai num volume."]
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
q:[
["O que a CI faz a cada push?",["Publica em produção sempre","Roda os testes numa máquina limpa","Faz backup","Cria branch"],1,"Integração contínua é testar automaticamente cada mudança."],
["Onde guardar a senha usada no workflow?",["No YAML","Nos Secrets do repositório","No README","Num commit"],1,"E referenciar com ‹secrets.NOME›."],
["Como o pytest acha os testes?",["Você lista no YAML","Arquivos test_*.py e funções test_*","Pelo nome da pasta","Não acha"],1,"Por convenção de nomes."]
]},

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
faca:[
"Criar uma conta na nuvem escolhida e configurar um alerta de orçamento (ex.: US$ 5)",
"Criar um bucket/container, subir um arquivo Parquet e consultar com Athena ou Synapse serverless",
"Criar um papel (role) com permissão só de leitura nesse bucket e testar que ele não consegue gravar",
"Ligar as tags de custo e conferir o gasto do projeto no fim do mês"
],
q:[
["Onde o lake mora na nuvem?",["Numa VM","No armazenamento de objetos (S3, ADLS)","No warehouse","No Git"],1,"Armazenamento barato e separado do processamento."],
["O que é privilégio mínimo no IAM?",["Dar admin para todos","Dar só a permissão necessária para a tarefa","Não usar senhas","Usar um usuário por empresa"],1,"Exatamente o que você já faz com GRANT no banco."],
["O primeiro passo ao abrir uma conta de nuvem para estudar:",["Subir um cluster Spark","Criar um alerta de orçamento","Comprar reserva de instância","Abrir todas as portas"],1,"Evita a fatura surpresa."]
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
q:[
["O que o ‹terraform plan› faz?",["Aplica as mudanças","Mostra o que vai mudar, sem mudar nada","Apaga recursos","Baixa providers"],1,"É a revisão antes do apply."],
["Onde fica o state em equipe?",["No Git","Num backend remoto com trava","Na máquina de cada um","Não existe"],1,"Assim todos usam o mesmo state, sem conflito."],
["Por que infraestrutura como código?",["É mais bonito","Histórico, revisão e repetição idêntica entre ambientes","Porque o console é pago","Não tem vantagem"],1,"A infraestrutura ganha as mesmas garantias do código."]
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
faca:[
"Escrever o README do Projeto 1 seguindo os 5 pontos acima, com um diagrama",
"Reescrever três linhas do currículo no formato ação + ferramenta + resultado com número",
"Treinar em voz alta o roteiro de desenho de pipeline com o exemplo dos pedidos, em até 15 minutos",
"Resolver 10 exercícios de SQL de entrevista (sites como DataLemur ou StrataScratch) cronometrando"
],
q:[
["O que vem primeiro numa pergunta de modelagem?",["Escolher o banco","Declarar o grão","Criar índices","Escrever o SQL"],1,"Sem grão definido, o resto da modelagem desanda."],
["Num desenho de pipeline, por que perguntar sobre DELETEs na origem?",["Por educação","A marca d'água não os enxerga; muda a estratégia de captura","DELETE não existe em produção","Não é relevante"],1,"Mostra que você conhece os limites da carga incremental."],
["Como descrever uma experiência no currículo?",["Lista de tarefas","Ação, ferramenta e resultado com número","Só o nome da empresa","As certificações"],1,"Resultado mensurável chama a atenção."]
]}
]});
}
