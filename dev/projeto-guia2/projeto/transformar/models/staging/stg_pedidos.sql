-- Prata: um pedido por linha, no status mais recente. Os itens vão para stg_itens_pedido.
select
    id                                   as pedido_id,
    cliente_id,
    status,
    cast(criado_em as timestamptz)       as criado_em,
    cast(atualizado_em as timestamptz)   as atualizado_em,
    cast(criado_em as timestamptz)::date as dia_pedido,
    data_carga
from {{ source('bronze', 'pedidos') }}
qualify row_number() over (partition by id order by atualizado_em desc, data_carga desc) = 1
