-- Prata: uma linha por item de pedido. O unnest "abre" a lista aninhada que veio da API.
with pedidos as (
    select id as pedido_id, itens
    from {{ source('bronze', 'pedidos') }}
    -- os itens não mudam depois da compra, mas o pedido aparece em várias cargas: pega uma só
    qualify row_number() over (partition by id order by atualizado_em desc, data_carga desc) = 1
),
itens as (
    select pedido_id, unnest(itens) as item
    from pedidos
)
select
    pedido_id,
    item.produto_id                          as produto_id,
    item.quantidade                          as quantidade,
    item.preco_unitario                      as preco_unitario,
    round(item.quantidade * item.preco_unitario, 2) as valor
from itens
