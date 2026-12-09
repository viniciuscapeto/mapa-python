-- Ouro: dimensão de clientes, com a data do primeiro pedido.
select
    c.cliente_id,
    c.nome,
    c.email,
    c.uf,
    c.criado_em::date               as dia_cadastro,
    min(p.dia_pedido)               as dia_primeiro_pedido,
    count(p.pedido_id)              as qtd_pedidos
from {{ ref('stg_clientes') }} c
left join {{ ref('stg_pedidos') }} p on p.cliente_id = c.cliente_id
group by all
