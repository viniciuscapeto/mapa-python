-- Ouro: dimensão de produtos.
select produto_id, nome, categoria, preco_atual
from {{ ref('stg_produtos') }}
