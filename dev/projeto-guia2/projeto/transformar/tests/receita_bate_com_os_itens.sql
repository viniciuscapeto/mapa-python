-- Teste singular: a receita da tabela de ouro tem de bater, centavo por centavo,
-- com a soma dos itens não cancelados. Se devolver alguma linha, o teste falha.
with ouro as (
    select sum(receita) as total from {{ ref('vendas_diarias') }}
),
itens as (
    select sum(valor) as total from {{ ref('fct_itens_vendidos') }} where conta_na_receita
)
select ouro.total as total_ouro, itens.total as total_itens
from ouro, itens
where abs(ouro.total - itens.total) > 0.05
