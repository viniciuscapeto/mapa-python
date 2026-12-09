-- Prata: o catálogo da carga mais recente.
select
    id                                   as produto_id,
    nome,
    categoria,
    preco                                as preco_atual,
    data_carga
from {{ source('bronze', 'produtos') }}
qualify data_carga = max(data_carga) over ()
