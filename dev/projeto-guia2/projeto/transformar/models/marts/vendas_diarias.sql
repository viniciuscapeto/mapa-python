-- Ouro: o que o painel e o time de negócio consomem. Receita por dia e categoria, sem cancelados.
select
    f.dia_pedido                         as dia,
    d.categoria,
    count(distinct f.pedido_id)          as pedidos,
    sum(f.quantidade)                    as itens,
    round(sum(f.valor), 2)               as receita,
    round(sum(f.valor) / count(distinct f.pedido_id), 2) as ticket_medio
from {{ ref('fct_itens_vendidos') }} f
join {{ ref('dim_produtos') }} d using (produto_id)
where f.conta_na_receita
group by all
order by dia, categoria
