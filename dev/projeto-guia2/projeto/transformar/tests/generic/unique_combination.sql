{#- Teste genérico próprio: a combinação de colunas não pode se repetir (o grão da tabela). -#}
{% test unique_combination(model, colunas) %}
select {{ colunas | join(', ') }}, count(*) as vezes
from {{ model }}
group by all
having count(*) > 1
{% endtest %}
