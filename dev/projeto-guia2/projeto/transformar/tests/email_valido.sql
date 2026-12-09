-- Teste singular: depois da limpeza, todo e-mail precisa ter o formato nome@dominio.
select cliente_id, email
from {{ ref('stg_clientes') }}
where not regexp_matches(email, '^[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]+$')
