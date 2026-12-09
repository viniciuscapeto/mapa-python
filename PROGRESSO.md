# Progresso das melhorias (dez/2026)

Este arquivo existe para retomar o trabalho em outro PC ou em outra sessão do Claude.
O texto é o mesmo nos dois repositórios: `planta-web` e `mapa-python`.

## Pedido do usuário (08/12/2026)

> Fazer as melhorias na ordem sugerida pela revisão, incluir uma parte de "lógica do zero" para quem ainda não aprendeu nada, corrigir os pontos fracos apontados na tabela de notas e fazer uma nova avaliação no final.

Avaliação anterior: **mapa-python 8/10** e **planta-web 8,3/10**.

## Onde está o trabalho

- **`main`**: o que está publicado no GitHub Pages. Inclui toda a auditoria de 08/12 (bugs corrigidos, conteúdo atualizado e READMEs).
- **`wip-melhorias`**: as melhorias em andamento, salvas em pontos de controle.

Para continuar a partir da branch:

```
git fetch
git checkout -B wip-melhorias origin/wip-melhorias
```

Para ver a diferença: `git diff main...wip-melhorias --stat`.

Quando tudo estiver validado:

```
git checkout main
git merge wip-melhorias
git push
```

## Frentes de trabalho

### Planta Web (`planta-web`)

| # | Frente | Arquivos | Como validar |
|---|---|---|---|
| W1 | Checagem de tipos de verdade nos labs TS: compilador TypeScript via jsdelivr, rodando na página pai; item automático "Sem erros de tipo (strict)"; novo campo `tipos: [{d, codigo, espera:"ok"\|"erro"}]` no lab; labs do m04 refeitos | `js/lab.js`, `aulas/m04-ts.js`, `dev/*`, `dev/FORMATO.md` | `node dev/validar.mjs` (todos os módulos) |
| W2 | Novo módulo "Código legado e código alheio": classes, Error Boundary, Pages Router, Redux Toolkit, jQuery convivendo com React, ler repositório alheio, Git em equipe | `aulas/m14-legado.js`, `index.html`, `js/dados.js` (FASES) | `node dev/validar.mjs m14-legado` |
| W3 | Novo módulo "Lógica de programação do zero", em JS, para quem nunca programou; entra no perfil "zero" | `aulas/m00b-logica.js`, `index.html`, `js/dados.js` | `node dev/validar.mjs m00b-logica` |
| W4 | Layout de celular para a Planta e o Simulador; corte no rótulo do Gantt; conferidor `ferramentas/conferir-next.mjs`, que o aluno roda no projeto Next do próprio PC, ligado às aulas m09 e m13 | `js/app.js`, `css/app.css`, `aulas/m09-next.js`, `aulas/m13-projeto.js`, `ferramentas/` | screenshots a 390px e 1280px; `node dev/validar.mjs m09-next m13-projeto` |

Ao terminar todas: rodar `node dev/total.mjs` para atualizar `total.json`, que a página central lê.

### Mapa Python (`mapa-python`)

| # | Frente | Arquivos |
|---|---|---|
| P1 | Novo módulo "Lógica do zero" em Python (`aulas/m0b-logica.js`, id `lg`); aulas curtas antes do projeto-guia com Git, pytest, Parquet, medallion e idempotência (`aulas/m3b2-preparo.js` ou dentro do m3c via `dev/projeto-guia/modelo.js`); trilha PH alinhada (só **acrescentar** itens, nunca reordenar: o progresso usa os índices `cXY`) | `aulas/m0b-logica.js`, `index.html`, `aulas/m0-inicio.js` |
| P2 | Projeto-guia 2: ingestão para Parquet, dbt-duckdb, Airflow 3, MinIO/S3, GitHub Actions, com `conferir.py` por etapa | `aulas/m6b-projeto2.js`, `dev/projeto-guia2/` |
| P3 | Exercícios rodáveis nas aulas de big data, nuvem e ferramentas (Spark, Kafka, Iceberg, IAM e custo simulados em Python, pandas e DuckDB) e quizzes com distratores plausíveis no site todo | `aulas/m5-pipelines.js`, `aulas/m6-ferramentas.js`, campos `q` das outras aulas |

Para validar o mapa-python, use os scripts de auditoria com Chrome headless:
- `parte1.mjs`: navegação e erros;
- `parte2.mjs`: confere que a solução de cada exercício passa e que o código inicial não passa.

Eles estavam na pasta temporária do PC do trabalho. Se não estiverem disponíveis, peça ao Claude para recriá-los: ele abre cada `#aula-<id>`, roda os exemplos com Pyodide e confere `sol`/`start` contra `check`.

### Depois das frentes

1. Página central (`viniciuscapeto.github.io`): o total de aulas do Python está fixo em 84 no `index.html`. É preciso deixar esse número dinâmico (por exemplo, gerando um `mapa-python/total.json`) ou atualizá-lo.
2. Fazer uma nova avaliação de conteúdo dos dois sites: notas por módulo, veredito e próximas melhorias.
3. Fazer merge em `main` e push.

## Regras do projeto

- Responder em português do Brasil.
- Não mostrar "DSA" no site. Os itens do curso aparecem como "Prática extra", com códigos RT, ED e DA.
- Nunca mudar o id das aulas existentes, porque o progresso salvo depende deles.
- Toda tabela deve ter colunas com largura ajustável.

## Status

(atualizado a cada ponto de controle; última atualização: 09/12/2026)

- [x] W1: checagem de tipos validada em todos os módulos. O validador achou um erro de tipo real no bloco "generics" do ts-4, que foi corrigido. O FORMATO.md documenta `tipos`, `erroTS`, `semAny` e `dts`.
- [x] W2: m14-legado.js, com 8 aulas e 8 labs.
- [x] W3: m00b-logica.js, com 11 aulas, validado.
- [x] W4
  - Layout de celular conferido em screenshots a 390px e 1280px. Foi corrigido um "null" que aparecia na lista de passos do Simulador no celular.
  - Criado o `ferramentas/conferir-next.mjs`, testado contra o código das próprias aulas do m13 (8/8 aulas com ✓) e em casos de erro. Ele está ligado às aulas do m09 (`--loja`) e do m13 (seção "O conferidor" no projeto-1 e um item no checklist de cada aula).
- [x] Validação completa da planta-web: `node dev/validar.mjs` deu "Tudo certo." nas 113 aulas. Totais: 16 módulos, 113 aulas, 106 labs.
- [x] P1: lg (11 aulas) e pp (5 aulas). Na trilha PH só foram acrescentados itens.
- [x] P2:
  - Feito: projeto em `dev/projeto-guia2/projeto` e módulo `aulas/m6b-projeto2.js` (id `p2`, 8 aulas e 1 exercício), gerado de `dev/projeto-guia2/modelo.js` (veja o LEIA-ME).
  - Testado de ponta a ponta: pytest (11), `pipeline.py`, `dbt build` (32 OK), `conferir.py` (7/7) e os mesmos comandos do CI.
  - **Pendente:** testar o Airflow com Docker. A aula p2-6 ensina pelo compose oficial do Airflow 3, com `_PIP_ADDITIONAL_REQUIREMENTS` e o volume `./:/opt/projeto`. O MinIO ficou como desafio no p2-7.
- [x] P3:
  - Quizzes do site inteiro.
  - Exercícios rodáveis em pl, lk e fe (9 novos no fe: Git, reflog, pipe, set -e, compose, cache do Docker, Actions, plan e prevent_destroy).
  - Todos os 73 exercícios Python conferidos com o Python de verdade.
- [x] Planta Web: quizzes com a resposta certa em posições variadas e 12 distratores fracos reescritos.
- [x] Total da página central: `mapa-python/total.json`, gerado por `node dev/total.mjs`, e o hub lendo o `total.json` de cada trilha.
  - O commit do hub é **local** (não foi enviado). Ele só pode ir para o ar junto com o merge do mapa-python.
- [x] Nova avaliação (09/12): no fim da conversa com o Claude. Resumo: Planta Web 8,8 e Mapa Python 8,6.
- [ ] Merge em main (nos três repositórios) e push.

### Notas para a próxima sessão

- O Git deste PC não tem identidade global. Os três repositórios têm `user.name` e `user.email` locais.
- Python neste PC: use `py -3.14` (o comando `python` abre a Microsoft Store).
- No Git Bash, rode `dev/foto.mjs` com `MSYS_NO_PATHCONV=1`. Sem isso, "#/planta" vira um caminho do Windows.
