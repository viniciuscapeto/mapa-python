-- Ouro: fato no grão "um item de um pedido". Incremental: a cada execução, só reprocessa
-- os pedidos que mudaram desde a última vez (um pedido pago hoje pode ser cancelado amanhã).
{{ config(
    materialized='incremental',
    unique_key=['pedido_id', 'produto_id'],
    incremental_strategy='delete+insert',
    on_schema_change='append_new_columns'
) }}

select
    i.pedido_id,
    i.produto_id,
    p.cliente_id,
    p.dia_pedido,
    p.status,
    p.status <> 'cancelado'      as conta_na_receita,
    i.quantidade,
    i.preco_unitario,
    i.valor,
    p.atualizado_em
from {{ ref('stg_itens_pedido') }} i
join {{ ref('stg_pedidos') }} p using (pedido_id)
{% if is_incremental() %}
-- só o que mudou desde a última execução (com 1 dia de folga para mudanças que chegaram atrasadas)
where p.atualizado_em > (select max(atualizado_em) - interval 1 day from {{ this }})
{% endif %}
