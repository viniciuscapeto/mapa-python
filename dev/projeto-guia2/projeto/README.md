# Pipeline de vendas de uma loja online

Todo dia, este pipeline busca os pedidos, clientes e produtos da API de uma loja, guarda tudo
num data lake em camadas e entrega uma tabela de receita por dia e categoria, testada, pronta
para o time de negócio.

## Arquitetura

```
API da loja          bronze (Parquet)          prata (dbt)              ouro (dbt)
(api_loja.py)  -->   uma pasta por dia   -->   limpa, sem duplicatas -->  fct_itens_vendidos
 paginada,           data_carga=AAAA-MM-DD     stg_clientes, stg_pedidos   dim_clientes, dim_produtos
 incremental         + marca d'água            stg_itens_pedido ...        vendas_diarias
      ingerir.py                    \______ dbt build (transformar/) ______/
                pipeline.py (local)  ou  dags/pipeline_loja.py (Airflow 3), todo dia às 06:00
```

- **Ingestão incremental e idempotente.** A marca d'água guarda o último dia carregado. Recarregar um dia substitui a pasta dele, sem duplicar. Na primeira execução, uma carga inicial traz o cadastro completo de clientes.
- **Transformação em SQL com dbt e DuckDB.** O DuckDB lê os arquivos Parquet direto, sem servidor de banco. A fato é incremental, os clientes têm histórico (snapshot SCD tipo 2) e há testes de unicidade, de relacionamento, de valores aceitos e de reconciliação da receita.
- **Mesma bronze, local ou na nuvem.** Para usar um bucket S3 (ou MinIO), basta definir `BRONZE_URI=s3://bucket/bronze` e rodar o dbt com `--target s3`.

## Como rodar

```
python -m venv .venv
.venv\Scripts\activate            # Linux/Mac: source .venv/bin/activate
python -m pip install -r requirements.txt
python pipeline.py --desde 2026-11-01  # carga inicial e backfill
python pipeline.py                     # dias seguintes, a partir da marca d'água
python -m pytest -q                    # testes da ingestão
python conferir.py                     # confere cada etapa do projeto
```

Sem instalar nada: abra o repositório no **GitHub Codespaces**. A pasta `.devcontainer` prepara o Python, o dbt, um Airflow 3 e um RustFS (um S3 local). Para subir o Airflow, rode `bash .devcontainer/airflow.sh standalone` e abra a porta 8080.

O resultado fica em `dados/loja.duckdb` (schemas `prata`, `ouro` e `historico`).

## Decisões

- **Parquet particionado por dia de carga.** Assim cada carga é isolada e o reprocesso é só apagar e regravar uma pasta.
- **A marca d'água fica junto da bronze** (`_estado/marca_dagua.json`), e não na máquina que roda o pipeline. O estado acompanha os dados.
- **Deduplicar na prata, e não na ingestão.** A bronze guarda tudo o que chegou, para dar para auditar e reprocessar. A prata fica com a versão mais recente de cada registro.
- **A fato é incremental com 1 dia de folga.** Um pedido pago hoje pode ser cancelado amanhã, então a cada execução a fato reprocessa os pedidos que mudaram.

## O que eu faria a seguir

- Avisar no Teams ou no Slack quando um teste do dbt falhar.
- Gravar a prata como tabela Iceberg e consultar pelo Trino.
- Criar o bucket e as permissões com Terraform.
