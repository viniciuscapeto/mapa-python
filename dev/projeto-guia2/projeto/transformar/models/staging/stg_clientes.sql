-- Prata: um cliente por linha, na versão mais recente, com e-mail e UF padronizados.
with versoes as (
    select
        id                                   as cliente_id,
        trim(nome)                           as nome,
        lower(trim(email))                   as email,
        upper(trim(uf))                      as uf,
        cast(criado_em as timestamptz)       as criado_em,
        cast(atualizado_em as timestamptz)   as atualizado_em,
        data_carga
    from {{ source('bronze', 'clientes') }}
)
select *
from versoes
-- a mesma mudança pode ter sido carregada mais de uma vez (reprocesso): fica a mais nova
qualify row_number() over (partition by cliente_id order by atualizado_em desc, data_carga desc) = 1
