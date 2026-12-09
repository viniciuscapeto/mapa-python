{#- Usa o nome do schema do dbt_project.yml como está (prata, ouro, historico),
    em vez do padrão do dbt, que seria main_prata, main_ouro... -#}
{% macro generate_schema_name(custom_schema_name, node) -%}
    {{ custom_schema_name | trim if custom_schema_name else target.schema }}
{%- endmacro %}
