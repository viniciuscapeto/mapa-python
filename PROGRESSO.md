# Progresso das melhorias (dez/2026)

Este arquivo existe para retomar o trabalho em outro PC ou em outra sessão do Claude.
O texto é o mesmo nos dois repositórios: `planta-web` e `mapa-python`.

## Para retomar (estado em 10/12/2026 à noite)

**Tudo pronto, sem pendência.** A rodada 6 terminou, com as notas em **Planta Web 9,6** e **Mapa Python 9,7**. Nos dois repositórios, tudo está no GitHub: `main` e `wip-melhorias` iguais (mapa-python d428ff6, planta-web 6088acd), no ar (GitHub Pages) e com o CI verde. Nenhuma alteração local e nenhum stash. O Docker Desktop está fechado, e os arquivos temporários de teste foram apagados. A página central (`viniciuscapeto.github.io`) não tem nada pendente.

Depois da rodada 6, ainda em 10/12: o workflow **Validar** da planta-web falhou 2 vezes na `main` com "Chrome não abriu". No runner do GitHub, a 1ª partida do Chrome às vezes passava dos 15 s que o `dev/validar.mjs` esperava. Não era erro nas aulas. Corrigido: agora ele espera até 45 s e tenta abrir 2 vezes (o mapa-python já esperava 45 s). Passou no CI da wip e da `main`.

Resumo em linguagem simples (o que são os sites, as rodadas, o gráfico das notas, o rascunho e a versão oficial, e o robô Validar), no claude.ai, com a mesma conta: https://claude.ai/artifact/6XiWDhNkNUDr2zykgYHJii (o das rodadas 3 e 4: https://claude.ai/artifact/BMs5aHK2j6pm4ocpo5D9TP).

### 1. Retomar (amanhã)

```
# nos dois repositórios (planta-web e mapa-python), dentro de cada pasta:
git checkout wip-melhorias
git pull
# clone novo: git checkout -B wip-melhorias origin/wip-melhorias
# e, se o git não tiver identidade neste PC: git config user.name "SEU NOME" / git config user.email "SEU EMAIL"
```

Depois, abra o Claude Code na pasta `estudos` e peça: **"leia o PROGRESSO.md do mapa-python e continue de onde parou"**. Precisa de: Node 22 ou mais novo (o vitest-real e o playwright-real pedem o 24), Python 3.12 ou mais novo, Google Chrome e Git. Neste PC do trabalho, o Node só chega à internet com `NODE_USE_ENV_PROXY=1` e `NODE_OPTIONS=--use-system-ca` (só para experimentos; os testes do site não precisam).

### 2. Conferir que está tudo verde (opcional; o CI já confere a cada push)

Mapa Python:
```
python -m venv %TEMP%\venv-ex
%TEMP%\venv-ex\Scripts\python -m pip install "pandas==3.0.2" -r dev/requirements-exercicios.txt
set PYTHON=%TEMP%\venv-ex\Scripts\python
node dev/testar_exercicios.mjs             # 108 exercícios no Python
node dev/testar_navegador.mjs              # 108 no navegador (Pyodide 314) + os 3 painéis do Streamlit
node dev/testar_navegador.mjs --file       # o mesmo por file:// (Pyodide 0.27)
node dev/testar_navegador.mjs --file tl-5 tl-2   # Streamlit antes do FastAPI, na mesma página
node dev/testar_offline.mjs                # o modo sem internet (uns 2 min)
```

Planta Web:
```
node dev/validar.mjs m11-testes            # um módulo (todos de uma vez: uns 17 min)
node dev/conferir_navegador.mjs            # conferidor no navegador = conferidor do terminal (precisa do git)
cd dev/vitest-real && npm install && node conferir.mjs
cd dev/playwright-real && npm install && set PW_CHANNEL=chrome && node conferir.mjs && node conferir-pagina.mjs
```

### 3. O que dá para fazer a seguir (só se você quiser uma rodada 7)

Os pontos fracos que ficaram depois da avaliação da rodada 6 (detalhes no fim da seção "Rodada 6"):
- Mapa Python: o modo `file://` continua precisando de internet (limite do navegador; o botão ensina a servir a pasta). O stlite 1.14.0, o mais novo, traz o Streamlit 1.65.0, e o `AppTest` usa o 1.68.0: trocar quando sair um stlite novo. O Codespaces em si continua sem teste (exige login).
- Planta Web: no navegador, o conferidor não roda o `--rodar`. No Firefox e no Safari, a escolha da pasta lê também o `node_modules` (lento). O aviso de push fica "não consegui ler" quando os commits locais já foram empacotados. Os minis de teste só têm parte da API: um matcher que eles não têm (por exemplo `toBeCloseTo`) dá erro no lab. Uma ideia: uma mensagem clara ("o lab não tem toBeCloseTo; no projeto ele existe") ou implementar os mais comuns, com caso na bateria.

### 4. Cuidados para o Claude (estão também nas "Regras do projeto" e nas notas da rodada 3)

- **Um teste de navegador por vez.** No fim, conferir se não sobrou nenhum `chrome.exe --headless`. Em 09/12, 102 processos travaram o PC.
- **API do GitHub sem token:** 60 chamadas por hora, sem polling em loop. Não usar o token do git. Para ver o CI, usar as páginas públicas: `github.com/viniciuscapeto/<repo>/actions`, a página da execução (as anotações aparecem ali) e o selo `actions/workflows/validar.yml/badge.svg?branch=wip-melhorias`. Pela API pública, `actions/runs?branch=...` e `runs/<id>/jobs` mostram o passo que falhou.
- **Merge na `main` só no fim de cada rodada**, com o CI verde, por fast-forward.
- **Um commit e um push por item**, e o PROGRESSO.md copiado para o outro repositório a cada marcação.
- Nunca mudar os ids das aulas, e nas listas `faca` só acrescentar no fim (o progresso salvo usa os índices).
- Responder ao usuário em português, em linguagem simples: em 10/12 ele se perdeu com os termos técnicos. Explique o que está rodando e por quê.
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

(atualizado a cada ponto de controle; última atualização: 09/12/2026; as 6 correções feitas e validadas)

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
- [x] Merge em main (nos três repositórios) e push.

### Notas para a próxima sessão

- O Git deste PC não tem identidade global. Os três repositórios têm `user.name` e `user.email` locais.
- Python neste PC: use `py -3.14` (o comando `python` abre a Microsoft Store).
- No Git Bash, rode `dev/foto.mjs` com `MSYS_NO_PATHCONV=1`. Sem isso, "#/planta" vira um caminho do Windows.

## Próxima rodada: as 6 correções (pedidas em 09/12, "o mais perfeito possível")

Ordem combinada. Fazer uma de cada vez, com commit e push na `wip-melhorias` ao fim de cada uma, e marcar aqui.

1. [x] **Validadores no repositório e no CI.** (feito em 09/12)
   - Mapa Python: `node dev/testar_exercicios.mjs [ids]`, que chama `dev/testar_exercicios.py`. Python pela variável `PYTHON`; as bibliotecas estão em `dev/requirements-exercicios.txt`. Resultado: 86 de 87 ok. O único que falha é o pl-9, com pandas 3 (veja a correção 6). O CI usa pandas 2.2.3 e Python 3.12, iguais ao Pyodide.
   - pd-1: o start agora tem `top2 = None`. Antes ele dava NameError antes da verificação.
   - CI do Mapa Python (`.github/workflows/validar.yml`): exercícios, geradores do pg/p2 sem diferença, `total.json` em dia, projeto-guia 1 (pipeline + pytest) e projeto-guia 2 (pytest, ingestão e `dbt build`).
   - Planta Web: `dev/chrome.mjs` acha o Chrome no Windows e no Linux (com `--no-sandbox`). `validar`, `foto` e `depurar` usam esse arquivo.
   - CI da Planta Web: `dev/validar.mjs`, `total.json` em dia e `conferir-next.mjs` contra o projeto montado por `dev/montar_fixture.js`.
   - Saiu a pasta `dev/rascunho-ferramentas`. O `embaralhar_planta.js` virou `planta-web/dev/embaralhar_quizzes.js` (útil na correção 4).
   - Mapa Python: transformar `dev/rascunho-ferramentas/testar_ex.py` num `dev/testar_exercicios.mjs` (ou `.py`) oficial. Ele exporta todos os `ex` de `aulas/*.js` (com PRELUDE do `aulas/motor.js` + `prep`) e roda sol (deve passar) e start (deve falhar com AssertionError). Hoje o export é um `node -e` solto: ver o comando no histórico, ou refazer (window.AULAS, `a.prep ?? m.prep`).
   - Também conferir no CI: `node dev/total.mjs` sem diferença e o gerador do pg/p2 sem diferença.
   - Planta Web: `dev/validar.mjs` precisa de Chrome. No Actions, usar o Chrome que já vem no ubuntu-latest.
   - Criar `.github/workflows/validar.yml` nos dois repositórios, rodando em push e pull request.
   - A pasta `dev/rascunho-ferramentas/` tem as ferramentas desta sessão (embaralhar quizzes, trocar_quiz, montar_fixture). Aproveitar o que servir e apagar a pasta.
   - Pendência pequena: o start do pd-1 dá NameError em vez de AssertionError. Dar ao check uma mensagem amigável quando `top2` não existe.
2. [x] **`.devcontainer` nos projetos-guia:** (feito em 09/12)
   - Em `dev/projeto-guia2/projeto/.devcontainer/` estão `devcontainer.json`, `compose.yml` (dev + MinIO fixado em RELEASE.2025-04-22), `preparar.sh` e `airflow.sh`. O Airflow 3.4.0 fica num venv separado (`~/airflow-venv`), com constraints, e roda com `airflow standalone`, sem Docker para o Airflow.
   - A aula p2-6 ganhou a seção "Rodando o Airflow sem instalar nada: GitHub Codespaces". O desafio 1 da p2-7 usa o MinIO do Codespaces. O README do projeto também cita o Codespaces.
   - Job `airflow` no CI do mapa-python: roda o `preparar.sh`, confere `dags list-import-errors`, roda `airflow dags test pipeline_loja $(date -u +%F)` (carrega ontem) e confere se a ouro tem dados de ontem. Assim o DAG é testado de verdade. **Verde desde o commit 54227ee.**
   - Ainda não testado: abrir o Codespace de fato (com o MinIO) e o compose oficial com Docker. Fica para o PC do trabalho ou para um Codespace.
   - Texto original do plano: rodar Airflow e MinIO no GitHub Codespaces sem Docker no Windows.
   - Pensar em `dev/projeto-guia2/projeto/.devcontainer/` com docker-in-docker ou com um compose (Airflow 3 standalone + MinIO).
   - Explicar na aula p2-6 e no desafio 1 da p2-7.
   - Neste PC não tem Docker. Validar só a sintaxe e deixar o teste real para o PC do trabalho.
3. [x] **Revisão espaçada:** (feito em 09/12)
   - Mapa Python: chave `mapa-python-revisao` em `aulas/motor.js`, com o botão "↻ Revisar o que errei" no topo das Aulas e a tela `#revisar`. Entram as perguntas de fixação erradas e os exercícios que falharam na verificação (falha de carregamento do Python não conta).
   - Planta Web: `PW.Rev` em `js/lab.js` (chave `planta-web-revisao`), a rota `#/revisar` com "Revisar (N)" no menu, um botão no índice de Aulas e `#/aula/<id>?lab=1` para "Refazer do zero".
   - Regra: errou, volta em 1 dia (n=0). Acertou quando já venceu, volta em 3, 7 e 14 dias e depois sai da lista. Acertar antes de vencer não conta.
   - Testado no Chrome headless, com localStorage simulado, nos dois sites. `dev/validar.mjs` deu "Tudo certo.".
   - Texto original do plano: uma tela "Revisar o que errei" nos dois sites, juntando as perguntas erradas dos quizzes e os exercícios/labs que falharam, guardada no localStorage.
   - Não mexer nas chaves de progresso que já existem.
   - Repetir em 1, 3, 7 e 14 dias.
4. [x] **Quizzes da Planta Web com 4 alternativas.** (feito e validado em 09/12)
   - As 339 perguntas têm 4 opções. A 4ª foi escrita à mão, uma por pergunta, e a posição da certa foi rebalanceada com `dev/embaralhar_quizzes.js` (79/77/93/90). Nenhuma explicação cita a posição.
   - `node dev/validar.mjs` deu "Tudo certo." nos 16 módulos, rodados um por vez (cerca de 17 min no total; rodar tudo de uma vez passa de 10 min).
   - Texto original do plano:
   - Hoje são 339 perguntas com 3 opções (`{p,o,c,exp}`). Acrescentar uma 4ª opção plausível em cada uma.
   - Manter o `c` certo, rebalancear as posições depois e rodar o `dev/validar.mjs`.
5. [x] **Dividir o `index.html` do Mapa Python** (feito em 09/12)
   - `css/app.css` (413 linhas), `js/dados.js` (LINES, INFO e DEEP como `const` globais, 364 linhas) e `js/app.js` (o bloco `{ ... }` com o resto, 1.026 linhas). O `index.html` caiu de 2.095 para 295 linhas.
   - Ordem: `dados.js`, `app.js`, as aulas e o `motor.js`, a mesma ordem de antes. O `dev/total.mjs` continua lendo as tags das aulas, e o `total.json` não mudou.
   - Conferido: screenshots de #carreira e #lab idênticas byte a byte às de antes, o celular a 390px, e a página sem erros no console, com mapa, aulas, guia, conceitos, quiz e glossário montados. O README do mapa-python foi atualizado (estrutura e #revisar).
   - Texto original do plano: (cerca de 2.100 linhas) em `css/` e `js/`, como a Planta Web.
   - Sem build: tags `<link>` e `<script>` simples.
   - O `dev/total.mjs` lê as tags `<script src="aulas/...">` do `index.html`. Manter isso funcionando.
   - Depois conferir com screenshots (`planta-web/dev/foto.mjs` com BASE=index do mapa) e com o testador.
6. [x] **pandas 2 x 3:** (feito e validado em 09/12)
   - O site publicado (https) usa o **Pyodide 314.0.8** (Python 3.14, pandas 3.0.2), num worker **de módulo**: o 314 recusa worker clássico.
   - Aberto direto do disco (`file://`), o Chrome não abre worker de módulo, então o site usa o Pyodide 0.27.8 (pandas 2.2.3) num worker clássico. A variável é `MODULO`, em `aulas/motor.js`.
   - O pl-9 foi reescrito com tipos lógicos (`tipo_logico` via `pandas.api.types`), e os textos do pd-1, da m2 e da m3b2 dizem "pandas 3 / str".
   - CI: matriz de exercícios (Python 3.14 + pandas 3.0.2 e Python 3.12 + pandas 2.2.3). As duas passaram com os 87.
   - Bug achado: quando o pandas é importado antes de o pyarrow ser baixado, o pandas tenta remendar o pyarrow e dá `ArrowKeyError: arrow.py_extension_type`. Acontecia no pp-4, no pp-5 e no lk-5, depois de rodar outras aulas. A correção, no `motor.js` antes de rodar o código, marca `pyarrow._hotfix_installed=True`.
   - Bug achado no teste de navegador: a linha do remendo do pyarrow usava `\n` (e não `\\n`) dentro do template `WSRC`, e o worker não compilava. O Python do site não carregava em nenhum modo. Foi corrigido. O CI não pegava isso, porque testava só com o Python fora do navegador.
   - Novo `dev/testar_navegador.mjs`: Chrome headless + Pyodide do site, pela interface (cola no editor e clica em "✓ Verificar"). Serve a pasta por HTTP sozinho, ou usa `--file`. Resultado: **87/87 nos dois modos** (HTTP com Pyodide 314 e `file://` com 0.27), cerca de 1,3 min cada. Entrou no CI como job `navegador` (matriz HTTP e file://).
   - Texto original do plano: ver se há Pyodide com pandas 3 (o motor usa o Pyodide 0.27.7).
   - Se houver, atualizar e rodar todos os exercícios.
   - Se não houver, garantir que nenhum exercício dependa da versão (o pl-9 já está ok).

Depois das 6:
- [x] Atualizar este arquivo.
- [x] Fazer uma nova avaliação (09/12, depois das 6 correções): **Planta Web 9,0** (era 8,8) e **Mapa Python 8,9** (era 8,6).
  - O que subiu: revisão espaçada nos dois sites, quizzes com 4 alternativas, Python do navegador igual ao atual (pandas 3) e CI que testa tudo, inclusive no navegador e o DAG no Airflow.
  - Pontos fracos que ficam (candidatos à próxima rodada):
    - Mapa Python: "Telas e APIs" (tl) tem só 2 aulas, e Streamlit e FastAPI aparecem só como lógica, sem rodar. "Comece aqui" tem 2 aulas. Em "Nuvem" (nv), 2 de 7 aulas não têm exercício. O Codespaces e o Airflow com Docker nunca foram testados de fato.
    - Planta Web: só 3 dos 6 labs de TypeScript usam `tipos` (checagem de tipos de verdade). Em "Testes", 2 de 6 aulas não têm lab, entre elas o Playwright. No "Projeto-guia", 3 de 9 aulas não têm lab, e o conferidor depende do PC do aluno.
- [x] Juntar a `wip-melhorias` na `main` nos 3 repositórios (09/12, com o CI verde). A página central foi junto (889d1eb e e970419).
- O teste do Airflow com Docker continua para o PC do trabalho.

CI do Airflow (job `airflow` no mapa-python): **verde desde 54227ee**. Ele falhou duas vezes. Na 1ª, a data do `dags test` era anterior ao `start_date`. Na 2ª, com uma data antiga, a API (que devolve o estado atual de cada pedido) só trazia pedidos cancelados para aquele dia, e a ouro não ganhava receita. Agora o teste usa a data de hoje (carrega ontem), e a aula p2-6 explica essa armadilha da janela por `atualizado_em`. Sem token, os logs não abrem, mas as anotações abrem pela API pública: `/repos/viniciuscapeto/mapa-python/check-runs/<id>/annotations`. O GitHub mostra só 10 anotações por passo, então o passo "Diagnóstico" junta cada bloco numa anotação só.

**Cuidado com o Chrome headless:** em 09/12 acumularam 102 processos, que travaram o PC. A causa: no Windows, o `chrome.exe` aberto pelo node repassa o trabalho a outro processo e sai na hora, e nem o `ch.kill()` nem o `taskkill /T` no pid alcançam o navegador de verdade. Agora `planta-web/dev/chrome.mjs` tem `abrirChrome(args)`, que fecha **pelo perfil** (todo processo com aquela `--user-data-dir`), fecha na saída do node e, ao começar, limpa os órfãos de execuções mortas à força. O `mapa-python/dev/testar_navegador.mjs` faz o mesmo. Rode **um teste de navegador por vez** (a limpeza de órfãos fecharia um teste paralelo) e, no fim, confira se não sobrou nenhum `chrome.exe --headless`.

Ferramentas úteis:
- `planta-web/dev/foto.mjs` (screenshots; `BASE=` outro index).
- `planta-web/dev/validar.mjs`.
- `mapa-python/dev/total.mjs`.
- O venv com dbt e pandas 3 ficou em `%TEMP%\claude\...\scratchpad\venv-pg2`. Pode sumir: se sumir, recriar com o `requirements.txt` do projeto-guia2.
- Python neste PC: `py -3.14`.
- Git Bash: `MSYS_NO_PATHCONV=1` para argumentos com `#/`.

## Rodada 3: os pontos fracos da avaliação de 09/12 (pedida em 09/12)

A `wip-melhorias` foi recriada a partir da `main`. Fazer um item por vez, com commit e push na `wip-melhorias` ao fim de cada um, e marcar aqui. O merge na `main` vai no fim, com o CI verde.

1. [x] **Planta Web: checagem de tipos nos labs ts-4, ts-5 e ts-6** (hoje só ts-1 a ts-3 têm `tipos`). Validar com `node dev/validar.mjs m04-ts`. *Feito:* o lab ts-6 é React em `.tsx`, então a checagem agora aceita labs `react` com `arquivos.tsx` (JSX e `@types/react` 19 de verdade, carregados do jsdelivr). ts-4 10/10, ts-5 11/11, ts-6 10/10.
2. [x] **Mapa Python: exercícios nas 2 aulas de "Nuvem" que não têm** (fe-5, "o que aprender primeiro", e fe-7, "Portfólio"). Conferir com `node dev/testar_exercicios.mjs fe-5 fe-7` e `node dev/testar_navegador.mjs fe-5 fe-7`. *Feito:* fe-5 `revisar_projeto` (bucket público, banco em sub-rede pública, permissão `*`, tag e alerta de orçamento); fe-7 `faltando_no_readme` e `linha_forte`. Passam no Python e no navegador (HTTP e file://).
3. [x] **Mapa Python: CI testa o Codespaces e o Airflow com Docker** (os runners do GitHub têm Docker). Subir o `.devcontainer` com o `@devcontainers/cli` e rodar o compose oficial do Airflow 3 do jeito que a aula p2-6 ensina. *Feito:* jobs `codespaces` e `airflow-docker`, os dois verdes. O teste achou 3 problemas reais, que um aluno também encontraria: (1) a imagem `minio/minio` saiu do Docker Hub, e o devcontainer não subia; o MinIO foi trocado pelo RustFS 1.0.7, e a aula foi atualizada; (2) o `conferir.py` pedia venv dentro do container, e agora aceita `CODESPACES`/`DEVCONTAINER`; (3) o DAG falhava em execução manual sem `logical_date`, e agora usa `run_after`. Sem login, o log do job não abre; por isso cada passo do job escreve o fim da própria saída numa anotação.
4. [x] **Planta Web: labs nas aulas de Testes que não têm** (testes-1 e testes-5, Playwright). *Feito:* testes-1 escreve testes para `precoComCupom` e confere se pegam 3 bugs (mutação). testes-5 usa um mini Playwright (`page.getByRole/getByLabel/getByText`, `expect` com espera automática, modo estrito): proíbe CSS e `setTimeout`, e os testes têm de pegar 2 bugs e sobreviver a uma mudança só visual. As esperas usam `MessageChannel`, porque o Chrome atrasa cada `setTimeout` para cerca de 1 s no iframe escondido.
5. [x] **Planta Web: labs nas 3 aulas do Projeto-guia que não têm.** *Feito:* projeto-1 (modelo de dados em TS, com checagem de tipos), projeto-2 (o que vai para o commit, segundo o `.gitignore`) e projeto-9 (conferir as variáveis de produção).
6. [x] **Mapa Python: "Telas e APIs" com mais aulas** (hoje são 2), com algo rodando de verdade no navegador (por exemplo, pydantic no Pyodide). *Feito:* tl-3 (pydantic de verdade: modelo, `Field`, `field_validator`, quarentena) e tl-4 (API paginada por cursor, 429 com `Retry-After`, validação e tabela), com a API simulada no `prep` da aula. `pydantic` entrou em `dev/requirements-exercicios.txt`.
7. [x] **Mapa Python: "Comece aqui" com mais 1 ou 2 aulas** (hoje são 2). *Feito:* in-3 (ler o erro do Python: tipos de erro e um roteiro; o exercício corrige 3 bugs lendo as mensagens) e in-4 (montar o ambiente: Python, VS Code, terminal, venv e caminhos com `pathlib`). Agora são 112 aulas e 93 exercícios.

Depois dos 7:
- [x] Validadores (09/12): Planta Web com `validar.mjs` módulo por módulo, tudo certo (111 labs). Mapa Python: 93/93 exercícios no Python (pandas 3), e no navegador nos dois modos (HTTP e `file://`). CI verde nos dois repositórios, inclusive os jobs novos `codespaces` e `airflow-docker`.
- [x] Nova avaliação (09/12, depois da rodada 3): **Planta Web 9,2** (era 9,0) e **Mapa Python 9,2** (era 8,9).
  - O que subiu na Planta Web: os 7 labs de TypeScript checam tipos de verdade, inclusive o React em `.tsx`. Só 2 de 113 aulas ficam sem lab. Testes ganhou o lab de mutação e o de Playwright, e o Projeto-guia ganhou 3 labs.
  - O que subiu no Mapa Python: 112 aulas e 93 exercícios. "Comece aqui" ensina a ler erro e a montar o ambiente. "Telas e APIs" roda pydantic de verdade e ensina a consumir uma API paginada. O Codespaces do projeto-guia 2 agora é testado de ponta a ponta, e o teste achou 3 defeitos que todo aluno encontraria (MinIO fora do ar, venv exigido no container, DAG manual sem `logical_date`).
  - Pontos fracos que ficam (candidatos a uma próxima rodada):
    - Mapa Python: Streamlit e FastAPI (tl-1, tl-2) ainda são só lógica, sem rodar a tela. O RustFS é um projeto novo, e se sumir como o MinIO, o CI avisa. O teste usa o `@devcontainers/cli`, não o Codespaces do GitHub em si. Quatro aulas conceituais seguem sem exercício: in-2, py-8, au-4 e pp-1. Os projetos-guia (pg, p2) não têm exercício no site de propósito: o `conferir.py` cobre esse papel no PC do aluno.
    - Planta Web: comece-5 e producao-1 seguem sem lab. O lab de Playwright usa um mini-Playwright no navegador, não o de verdade. O conferidor do Projeto-guia depende do PC do aluno.
- [x] Juntar a `wip-melhorias` na `main` nos dois repositórios, com o CI verde (09/12, fast-forward: mapa-python 0cbbff0, planta-web 51fc610). Conferido no ar: Mapa com 112 aulas e 93 exercícios, Planta com 111 labs. A página central não mudou nesta rodada.

## Rodada 4: os pontos fracos da avaliação da rodada 3 (pedida em 09/12)

A `wip-melhorias` está igual à `main` (756c74b no mapa-python, 6f5f6c1 na planta-web). Um item por vez, com commit e push na wip e a marcação aqui. O merge na `main` vai no fim, com o CI verde.

1. [x] **Mapa Python: FastAPI de verdade no navegador (tl-2).** *Feito:* o `api.py` da aula roda no navegador, inclusive o 422 de validação. O exercício pede a rota `/bancos/{nome}/status` (404 com `HTTPException`, `limite_gb` pela query) e as chamadas com o `AsyncClient`. O motor instala o FastAPI no 0.27, calando as mensagens de instalação, e roda as rotas `def` sem thread. O `testar_exercicios.py` aceita `await` no nível de cima (`PyCF_ALLOW_TOP_LEVEL_AWAIT`). Passa no Python e no navegador, nos dois modos, e os exemplos da aula também rodam nos dois. O protótipo de 09/12 funcionou nos dois Pyodides: no 314, o FastAPI 0.136 já vem no pacote; no 0.27.8, o motor instala o `fastapi==0.115.12` pelo `micropip`. A chamada é com `httpx.AsyncClient` e `ASGITransport`, com `await` no nível de cima, o mesmo jeito que a documentação do FastAPI ensina para testes assíncronos. Rotas com `def` comum precisam de um remendo no `prep`: o `run_in_threadpool` vira chamada direta, porque o Pyodide não tem threads. O testador local (`testar_exercicios.mjs`) precisa aceitar `await` no nível de cima, como o `runPythonAsync`.
2. [x] **Mapa Python: Streamlit rodando no navegador (tl-1)**, com o stlite (Streamlit em Pyodide), num botão que abre o app do exemplo. Se for pesado ou frágil demais, registrar aqui e manter só a lógica. *Feito:* novo tipo de bloco `~~~stl`, com o botão "▶ Abrir o painel". O código do bloco e os arquivos da aula (`stl.arquivos`, aqui o `coleta.csv`, que vem da mesma constante `COLETA` do `prep`) vão pelo `localStorage` para a `streamlit.html`, que monta o app com o `@stlite/browser@1.14.0`. Abre em cerca de 10 s, por HTTP e por `file://`. O `testar_navegador.mjs` segue o caminho do aluno (clique com `userGesture`, aba nova, métricas na tela) na execução completa ou com `--streamlit`, então entra no CI.
3. [x] **Mapa Python: exercícios nas 4 aulas conceituais que não têm** (in-2, py-8, au-4 e pp-1). *Feito:* in-2 classifica tarefas nas 5 etapas, só com textos, porque vem antes do Python. py-8 lê um `requirements.txt` e compara com o `pip freeze` (`ler_requirements` e `problemas`). au-4 calcula a próxima execução de um agendamento diário, com opção de só dias úteis. pp-1 simula o `cd` com `PureWindowsPath` (relativo, absoluto, `..` e `.`). Agora são 97 exercícios. Passam no Python e no navegador, nos dois modos.
4. [x] **Planta Web: labs nas 2 aulas que não têm** (comece-5 e producao-1). *Feito:* comece-5 tem `conferirAmbiente`, que lê a saída de `node`, `pnpm` e `git --version`, exige Node 24 ou mais novo em versão par (LTS) e pnpm 10 ou mais novo. producao-1 tem `planoDeDeploy`: produção só no push na main, preview com URL pelo slug do branch, e o preview nunca recebe as variáveis de produção. Agora todas as 113 aulas têm lab. `validar.mjs`: 5/5 nas duas soluções.
5. [x] **Planta Web: o CI roda os testes do lab testes-5 com o Playwright de verdade**, para provar que o mini-Playwright do lab se comporta como o real (o mesmo código de teste passa nos dois e pega os mesmos bugs). *Feito:* `dev/playwright-real/conferir.mjs` (`@playwright/test` 1.65.2) tira o app do `setup` do lab e serve cada versão em `/`. Ele roda a solução e o código inicial do lab. Os 5 casos batem com o lab: a solução passa no app certo e no visual mudado e falha nos 2 bugs, e o código inicial, com seletores CSS, quebra no visual mudado. Job `playwright-real` no CI.

Fora do alcance (e por quê): testar o Codespaces do GitHub em si exige login na conta. O job `codespaces` usa o mesmo `.devcontainer` pelo `@devcontainers/cli`. Se a imagem do RustFS sumir, o CI avisa.

Depois dos 5:
- [x] Validadores (09/12): Planta Web com `validar.mjs` módulo por módulo, os 16 módulos certos (113 labs), mais o `playwright-real`. Mapa Python: 97/97 exercícios no Python, e no navegador nos dois modos, com o painel do Streamlit. CI verde nos dois repositórios, na última execução.
- [x] Nova avaliação (09/12, depois da rodada 4): **Planta Web 9,4** (era 9,2) e **Mapa Python 9,4** (era 9,2).
  - O que subiu na Planta Web: todas as 113 aulas têm lab. O lab de Playwright foi conferido contra o Playwright de verdade no CI, e os mesmos testes dão o mesmo resultado nas 4 versões do app.
  - O que subiu no Mapa Python: Streamlit e FastAPI rodam de verdade no navegador, com a mesma API do PC e o 422 de validação real. Todas as aulas fora dos projetos-guia têm exercício (97).
  - Pontos fracos que ficam:
    - Mapa Python: os projetos-guia (pg, p2) continuam sem exercício no site, de propósito, porque o `conferir.py` faz esse papel no PC. O painel do Streamlit é um exemplo para abrir e mexer, sem correção automática. O site depende de CDNs (jsdelivr, PyPI no modo `file://`), e o Streamlit baixa uns 30 MB na primeira vez. O CI usa o `@devcontainers/cli`, não o Codespaces em si.
    - Planta Web: o conferidor do Projeto-guia depende do PC do aluno. A prova contra o Playwright real cobre só o lab testes-5.
- [x] Juntar a `wip-melhorias` na `main` nos dois repositórios, com o CI verde (09/12, fast-forward: mapa-python d96bf52, planta-web e1d3d6e). Conferido no ar: Mapa com 97 exercícios e a `streamlit.html`, Planta com 113 labs. A página central não mudou.

## Rodada 5: os pontos fracos da avaliação da rodada 4 (pedida em 10/12, no PC do trabalho)

Pedido: "continue TUDO de acordo com o arquivo de progresso". A `wip-melhorias` estava igual à `main` (6ecd438 no mapa-python, 8b4d996 na planta-web). Um item por vez, com commit e push na wip e a marcação aqui. O merge na `main` vai no fim, com o CI verde.

Antes de começar: este PC tinha alterações locais antigas, que impediam o `git pull`. Elas eram uma versão mais velha do mesmo trabalho e foram guardadas num stash (`backup-local-antes-do-pull-2026-12-10`) nos dois repositórios, sem apagar nada.

1. [x] **Mapa Python: exercício que confere o painel do Streamlit com o `AppTest`.** *Feito:* aula nova **tl-5** ("Testar o painel: o AppTest do Streamlit"), no fim do módulo tl. Novo tipo de exercício `mode:"stl"`: o aluno escreve o `painel.py` inteiro, igual ao do PC. "▶ Rodar" passa o painel pelo `AppTest` e mostra a tela em texto (título, filtros, métricas, avisos, tabela e o erro com a linha do painel). "▶ Abrir o painel" abre a tela de verdade no stlite. O `check` lê as métricas, escolhe um servidor no filtro, muda o limite e confere se a tela respondeu. Como foi feito:
   - O Streamlit não vem em nenhum dos dois Pyodides. O motor instala o `streamlit==1.68.0` do PyPI pelo `micropip`, sem as dependências de servidor (`tornado` e `watchdog` não têm wheel para o Pyodide, e o `AppTest` não precisa delas), mais `pyarrow`, `protobuf`, `typing-extensions`, `click`, `starlette`, `anyio`, `packaging` e `altair`. São uns 15 MB, só na primeira vez, com 3 tentativas: nos testes deste PC, o download caiu 2 vezes em 11 execuções. Com as tentativas, passou em todas as seguintes.
   - O `AppTest` roda o script numa thread, e o Pyodide não tem threads. O `STL_PRE` do `motor.js` (só no Pyodide, `sys.platform == "emscripten"`) roda o script direto e troca o timer do "carregando…" do `@st.cache_data` por um que não abre thread. Testado nos dois Pyodides com título, métricas, colunas, filtros, tabela, gráfico, cache e abas.
   - Erro de sintaxe no painel: o `AppTest` só mostraria uma tela vazia. O motor compila o painel antes, e o aluno vê a linha e a dica de sempre.
   - `dev/testar_exercicios.mjs` e `.py` montam as partes do modo `stl` igual ao motor, e o `streamlit==1.68.0` entrou em `dev/requirements-exercicios.txt` (a mesma versão da constante `STREAMLIT` do motor). O `dev/testar_navegador.mjs` também abre o painel da tl-5 pelo botão do exercício, com a solução no editor.
   - Resultado: 98/98 no Python (pandas 3) e no navegador, nos dois modos (HTTP e `file://`), com os painéis da tl-1 e da tl-5. Agora são 113 aulas e 98 exercícios.
   - Neste PC, o Node só chega à internet com `NODE_USE_ENV_PROXY=1` e `NODE_OPTIONS=--use-system-ca` (proxy da empresa, com certificado próprio). Os testes do site não precisam disso; só os experimentos com o Pyodide no Node.
2. [x] **Mapa Python: exercícios pequenos de revisão nos projetos-guia** (pg e p2 tinham 1 exercício cada; o `conferir.py` cobre o resto no PC). *Feito:* 10 exercícios novos, escritos nos `modelo.js` e gerados com o `gerar_projeto.js` (o CI confere que o gerador não deixa diferença). Cada um revisa a regra principal do passo, com os mesmos nomes do projeto:
   - pg-2 `gravar` (INSERT OR IGNORE, devolve só as linhas novas com `total_changes`) e `dias_sem_medicao`; pg-3 `extrair_dia` e `extrair_periodo` (Parquet de verdade, a pasta do dia é substituída, dia sem dados não deixa pasta); pg-5 escrever testes que pegam 5 versões erradas de `classificar` (teste de mutação: os limites exatos e o `None`); pg-6 painel no modo `stl`, com as métricas "Em alerta" e "Críticos" e as abas "Todos" e "Atenção", conferido pelo `AppTest`; pg-7 `rodar_pipeline`, que para no primeiro código de saída diferente de 0.
   - p2-1 `buscar_todos` (paginação por `proxima_pagina`, sem alterar o `params` de quem chamou, e `ValueError` se não bater com o `total`); p2-3 testes que pegam 4 versões erradas de `nova_marca` (inclusive o `if True` da aula); p2-4 o `select` do `stg_clientes` no DuckDB de verdade (`qualify row_number()`, com o reprocesso duplicado que o `rank()` deixaria passar); p2-5 o teste singular de receita **por dia**, que pega os cancelados somados, um dia perdido (`full outer join`) e dois erros que se compensam no total; p2-6 `janela(logical_date, run_after)`.
   - Além de "a solução passa e o código inicial falha", cada exercício foi testado com versões erradas típicas (15 ao todo): todas caem na verificação, com a mensagem certa. O `dev/testar_navegador.mjs` também abre o painel do pg-6 no stlite.
   - Resultado: no Python (pandas 3) e no navegador, nos dois modos, com os 3 painéis. Agora são 113 aulas e 108 exercícios.
3. [x] **Mapa Python: menos dependência de internet.** O site baixa o Pyodide e os pacotes do jsdelivr e do PyPI a cada visita nova. *Feito:* modo sem internet, para o site publicado (HTTP/HTTPS):
   - `sw.js` (service worker, registrado no `index.html` e na `streamlit.html`): o que tem versão no endereço (o Pyodide em `cdn.jsdelivr.net/pyodide/vX`, o stlite em `@stlite/browser@X` e as wheels em `files.pythonhosted.org`) vem do cache primeiro; o próprio site e as listas de versões do PyPI vêm da rede primeiro, e do cache quando não há internet. Assim as atualizações do site continuam chegando.
   - Botão "⤓ Preparar para usar sem internet", no topo das Aulas: importa, num passo só, todas as bibliotecas que o código das aulas usa (tirado dos `prep`, dos exercícios e dos blocos `~~~py` e `~~~stl`), inclusive o Streamlit do `AppTest`. São uns 75 MB e 35 s neste PC. A chave `mapa-python-offline` guarda o dia. O botão some no `file://`, onde o navegador não usa service worker.
   - `dev/testar_offline.mjs` prova o modo de ponta a ponta: com internet, clica no botão e abre um painel do Streamlit; fecha o Chrome (pelo `Browser.close`, para o cache ir para o disco) e o abre de novo com o mesmo perfil, sem rede (`--host-resolver-rules` só com 127.0.0.1 e `--no-proxy-server`); confere que a internet está cortada e resolve 10 exercícios (Python puro, SQL, pandas, pyarrow, polars, DuckDB, FastAPI, pydantic e Streamlit com `AppTest`) e abre o painel do stlite. Tudo passou. Entrou no CI, no job do navegador (só no modo HTTP).
   - O que continua precisando de internet: a primeira visita (ou o botão), as fontes do Google (sem elas, o site usa as fontes do sistema) e o modo `file://`.
4. [x] **Planta Web: as ferramentas de verdade nos outros labs de teste** (só o testes-5 era conferido contra o real no CI). Só o testes-5 usa Playwright; os outros labs usam um mini-Vitest (testes-1, 2, 4 e 6) e uma mini-Testing Library (testes-3). *Feito:*
   - `dev/vitest-real/conferir.mjs` (Vitest 5.1.2, `@testing-library/react` 16.3.3, React 19.3 e jsdom 31): o mesmo código roda no mini-Vitest (no Node, num contexto novo, como o iframe do lab) e no Vitest de verdade, contra a função certa e contra cada versão com bug que o verificador do lab usa, e o resultado de cada teste tem de ser igual. Entram a solução, o código inicial e erros clássicos (`toBe` com objetos, `toThrow` sem a função, mocks, `resolves` e `rejects`). No testes-3, as 5 verificações do lab rodam com a mini-TL e com a TL de verdade em 10 versões do componente (input dentro do label, `aria-label`, só placeholder, `div` com `role="button"`, `li` fora de lista, maiúsculas...). Job novo `vitest-real` no CI.
   - `dev/playwright-real/conferir.mjs` agora também compara, teste por teste, o mini-Playwright (rodando no jsdom) com o Playwright 1.65.2, com a solução, o código inicial e 3 códigos extras (maiúsculas e pedaços de texto, `exact`, `toContainText`, `toHaveText`, `not.toBeVisible` e o modo estrito), nas 4 versões do app.
   - **Achou 6 diferenças reais, corrigidas em `aulas/m11-testes.js`:** a mini-TL comparava `name` e label sem diferenciar maiúsculas (a TL de verdade diferencia: um aluno com "adicionar" passava no lab e falharia no projeto); o mini-Playwright fazia o contrário: exigia o texto inteiro e com as mesmas maiúsculas no `getByRole`, `getByLabel` e `getByText` (o Playwright ignora maiúsculas e aceita um pedaço, e tem `{ exact: true }`), e o `toContainText` ignorava maiúsculas (no Playwright, diferencia). Rodando os dois conferidores contra a versão antiga, os dois acusam; com a nova, tudo bate. A aula testes-5 ganhou uma nota sobre essa diferença entre as duas ferramentas.
   - `node dev/validar.mjs m11-testes`: os 6 labs certos depois da mudança.
5. [x] **Airflow com Docker de verdade, neste PC** (ele tem Docker 29.7). O Codespaces do GitHub em si continua fora do alcance: exige login na conta. *Feito (10/12):* seguindo a aula p2-6 ao pé da letra, no Windows 11 com o Docker Desktop, numa cópia do projeto: compose oficial do Airflow 3.4.0, `airflow-init` (2 min, baixando as imagens), `docker compose up -d` (os 7 containers saudáveis; o pip instalou o dbt-duckdb pelo proxy da empresa sem ajuste), DAG `pipeline_loja` ativado e disparado sem data lógica: a execução manual e a agendada terminaram em `success`, com `ingerir_dia` e `dbt_build` certos na 1ª tentativa, e a ouro ganhou os dados de ontem (lidos pelo DuckDB do Windows). Depois, `docker compose down -v`.
   - **Achou 2 problemas reais na aula, que o CI (Linux) não pegava porque o job já cria o `.env`:** (1) o compose do 3.4.0 exige um arquivo `.env`, e a aula não mandava criar; sem ele, nada sobe (`env file ... .env not found`). No Windows, o `echo ... > .env` do PowerShell 5 grava em UTF-16, e o Docker falha com `unexpected character "�" in variable name` (testado; UTF-8, com ou sem BOM, funciona). (2) A aula dizia "acrescente `_PIP_ADDITIONAL_REQUIREMENTS`", mas essa linha já existe no compose, e uma segunda dá `mapping key ... already defined` (testado). A aula p2-6 agora manda criar o `.env` pelo VS Code, trocar o valor da linha que já existe e conferir com `docker compose config -q`.
   - O Docker Desktop foi iniciado para o teste e continua aberto.

Depois dos 5:
- [x] Validadores (10/12): Mapa Python com 108/108 exercícios no Python (pandas 3) e no navegador nos dois modos (HTTP e `file://`), com os painéis do Streamlit da tl-1, da tl-5 e do pg-6, e o `testar_offline.mjs`. Planta Web com `validar.mjs m11-testes` (o único módulo que mudou), o `playwright-real` e o `vitest-real`. Nenhum Chrome sobrando.
- [x] Nova avaliação (10/12, depois da rodada 5): **Planta Web 9,5** (era 9,4) e **Mapa Python 9,6** (era 9,4).
  - O que subiu no Mapa Python: o painel do Streamlit agora tem correção automática de verdade (o `AppTest`, que é a ferramenta que se usa no trabalho), e o aluno escreve o `painel.py` inteiro. Os dois projetos-guia ganharam 10 exercícios de revisão, um por passo, cada um conferido também contra erros típicos. O site funciona sem internet depois de preparado. E o caminho do Airflow com Docker foi testado num Windows de verdade, o que achou e corrigiu 2 problemas que travariam o aluno.
  - O que subiu na Planta Web: os 6 labs de teste agora são provados contra o Vitest, a Testing Library e o Playwright de verdade, teste por teste, e a prova achou e corrigiu 6 diferenças de comportamento (maiúsculas e pedaços de texto) que ensinariam errado. A aula testes-5 explica essa diferença entre as ferramentas.
  - Pontos fracos que ficam:
    - Mapa Python: o modo sem internet não funciona em `file://` e precisa de uma primeira visita com internet; o stlite só fica guardado depois de abrir um painel. No Streamlit, só o pacote principal tem versão fixa (as dependências vêm na versão mais nova do PyPI); se uma delas quebrar, o CI avisa. O Codespaces do GitHub em si continua sem teste (exige login).
    - Planta Web: o conferidor do Projeto-guia depende do PC do aluno. Os mini-executores foram comparados nos matchers e consultas que os labs usam; um matcher que nenhum lab usa pode divergir sem ninguém ver. Os labs de React fora do módulo Testes não usam a mini-TL, então não entram na comparação.
- [x] Juntar a `wip-melhorias` na `main` nos dois repositórios, com o CI verde (10/12, fast-forward: mapa-python fbffb2c, planta-web 5f255bf). Conferido no ar: Mapa com 113 aulas, 108 exercícios e o `sw.js`; Planta com o `m11-testes.js` novo. A página central não mudou (ela lê o `total.json`).

## Rodada 6: os pontos fracos da avaliação da rodada 5 (pedida em 10/12, no PC do trabalho)

Pedido: "faz a rodada 6 com os pontos fracos que ficaram". A `wip-melhorias` estava igual à `main` (ff5ab78 no mapa-python, 82c59d1 na planta-web). Um item por vez, com commit e push na wip e a marcação aqui. O merge na `main` vai no fim, com o CI verde.

1. [x] **Mapa Python: versões fixas nas dependências do Streamlit.** *Feito:* a lista do `micropip` foi conferida nos dois Pyodides, rodando no Node. No 314, todas as dependências já vêm do pacote do próprio Pyodide, com a versão fixada por ele. No 0.27.8 (`file://`), duas não vinham: o `starlette` vinha do PyPI na versão mais nova (1.10.0), e o `altair` do pacote é o 5.4.1, que o Streamlit 1.68 recusa (`altair!=5.4.0,!=5.4.1`). Agora a lista fica na constante `STL_DEPS` do `motor.js`, com `starlette==0.46.2` (serve ao Streamlit, que pede `>=0.46`, e ao FastAPI 0.115.12, que pede `<0.47`) e `altair==5.5.0` no modo `file://`.
   - **Achou um bug real:** no `file://`, quem fazia um exercício de Streamlit (tl-5, pg-6) e depois o de FastAPI (tl-2) na mesma visita via o erro `Requested 'starlette<0.47.0,>=0.40.0', but starlette==1.10.0 is already installed`. A execução completa dos testes não via, porque vai na ordem das aulas (FastAPI antes). Agora o `testar_navegador.mjs` respeita a ordem dos ids da linha de comando, e o CI roda `tl-5 tl-2` nos dois modos. Com o motor antigo, esse teste falha com o mesmo erro; com o novo, passa.
2. [x] **Mapa Python: o botão "Preparar para usar sem internet" também guarda os painéis do Streamlit, e o `file://` explica a saída.** *Feito:* antes, o stlite (o Python do "▶ Abrir o painel") só ficava guardado depois de o aluno abrir um painel com internet, e no `file://` o botão sumia sem explicação.
   - Depois do Python e dos pacotes, o botão abre cada painel das aulas (o bloco da tl-1 e as soluções da tl-5 e do pg-6, com os arquivos de cada aula) num iframe fora da tela, `streamlit.html?preparar=N`. A página avisa por `postMessage` quando o painel terminou: o script parou (`data-test-script-state="notRunning"`), já há elementos na tela e nada muda por 3 s, porque a tabela e o gráfico são pedaços da tela que o stlite só baixa quando aparecem. Erro no painel ou mais de 4 minutos viram mensagem para o aluno. São uns 120 MB e 70 s neste PC.
   - No `file://`, o botão vira "⤓ Usar sem internet?" e explica as duas saídas: o site publicado, ou servir a pasta com `py -m http.server 8000` e abrir `http://localhost:8000` (o `localhost` conta como site seguro, e o service worker funciona). O `testar_navegador.mjs --file` confere essa mensagem.
   - `dev/testar_offline.mjs` não abre mais nenhum painel com internet: só clica no botão. Sem rede, abre os 3 painéis e confere, além dos textos, que a tabela (`stDataFrame`), o gráfico (`stVegaLiteChart`) e as abas (`stTabs`) foram desenhados. Tudo passou (2 min).
3. [x] **Planta Web: o conferidor do Projeto-guia também no navegador, sem terminal.** *Feito:* página nova `ferramentas/conferir.html`. O aluno escolhe Diário de Estudos ou minha-loja, clica em "Escolher a pasta do projeto" e vê, aula por aula, o mesmo que o `node conferir-next.mjs` mostraria, com os links para as aulas. Nada sai do computador. Só o `--rodar` (lint, typecheck, testes e build) continua precisando do terminal.
   - **Uma regra só:** as regras continuam no `conferir-next.mjs` (o arquivo que o aluno baixa), agora numa função `regras(PASTA)` entre as marcas `REGRAS (início)` e `REGRAS (fim)`, que só enxerga o projeto por `existe`, `ler`, `listar`, `procura` e `git`. A página lê o trecho das regras do próprio arquivo. A saída do terminal ficou idêntica à de antes, nos dois modos, no projeto do CI.
   - `ferramentas/conferir-pasta.mjs` monta essas funções a partir da pasta escolhida: `showDirectoryPicker` no Chrome e no Edge (o "Conferir de novo" relê sem perguntar outra vez) e `<input webkitdirectory>` nos outros navegadores. Ele lê o `.git` sem o programa git: o índice nas versões 2, 3 e 4 (para o `ls-files`: `.env.local` no Git, migrations e `ci.yml` commitados), as refs soltas e o `packed-refs`, o upstream do `.git/config` e os commits soltos, descompactados com `DecompressionStream`, para o `[ahead N]` do `git status -sb`. Se um commit necessário estiver num pack, o aviso diz "não consegui ler o git status", igual ao terminal quando o git falha. A versão do Node do PC não dá para saber no navegador, então esse aviso não aparece lá.
   - `dev/conferir_navegador.mjs` (job `aulas` do CI) compara os dois, item por item (1590 itens), em 15 estados: sem git, sem remoto, como o CI, arquivos faltando com `middleware.ts`, `src/`, `.env.local` no Git com `drizzle/` fora, índice v4, tudo enviado, 2 commits sem push, atrás, divergente, depois de um `git gc`, e 3 estados de um minha-loja (com `node_modules` e pastas com ponto que a busca tem de pular). Cada estado também confere que mexeu no item que quer testar. Duas sabotagens de propósito no módulo (o `ahead` e o tamanho das entradas do índice) foram pegas.
   - `dev/playwright-real/conferir-pagina.mjs` (job `playwright-real`) abre a página no Chromium: pelo `<input webkitdirectory>` (com o `setInputFiles` de uma pasta) e pelo `showDirectoryPicker` com um handle de pasta de verdade (a pasta copiada para o OPFS do navegador). O resumo tem de ser igual ao do terminal, nos dois modos, e o "Conferir de novo" tem de ver um arquivo apagado. Passou no Chrome deste PC.
   - Aulas: o texto "O conferidor" (projeto-1) e o passo de PC da next-1 apontam para a página. `validar.mjs m13-projeto` e `m09-next`: tudo certo.
4. [x] **Planta Web: os mini-executores comparados em tudo o que eles têm, não só no que os labs usam.** *Feito:* duas baterias novas, que rodam no mini e na ferramenta de verdade e comparam caso a caso:
   - `dev/vitest-real/bateria.mjs`: 116 casos do mini-Vitest (os 19 matchers com e sem `.not`, `resolves`, `rejects`, `beforeEach` e `afterEach`, `describe` aninhado, `vi.fn` com os 5 métodos, `mock.calls`, `mock.results` e `vi.spyOn` com `mockRestore`) e 54 consultas da mini-Testing Library num HTML com elementos escondidos, `role` explícito, `aria-labelledby`, `alt`, `title`, `select` e os tipos de `input`. `dev/playwright-real/bateria-pw.mjs`: 52 casos do mini-Playwright (as 5 consultas do `page`, os 8 métodos do locator e os 5 matchers, com e sem `.not`), numa página própria com texto em pedaços, elementos escondidos e um texto que só aparece depois.
   - **Guarda de cobertura:** cada conferidor lê do próprio mini o que ele tem (as chaves do `expect`, do `vi`, do `vi.fn()`, os globais, as consultas e os papéis da mini-TL, os métodos do `page` e do locator) e falha se um nome não estiver na bateria. Um matcher novo no mini sem caso na bateria quebra o CI.
   - **Achou 36 diferenças reais, todas corrigidas em `aulas/m11-testes.js`:**
     - mini-Vitest (17): o `toEqual` dava iguais datas, `Map`, `Set` e regex diferentes e não ignorava propriedades `undefined`; o `toStrictEqual` não olhava a classe; o `toContain` achava `NaN` (o Vitest usa `===`); `toBeGreaterThan` e companhia aceitavam texto e `undefined`, e o `toMatch` aceitava número; o `toThrow(new Error(...))` aceitava qualquer erro (agora exige o mesmo nome e a mesma mensagem, como o Vitest); o `mock.results` guardava o valor puro em vez de `{ type, value }`; o `beforeEach` de um `describe` valia para os testes de fora; e o `afterEach` não rodava quando o teste falhava.
     - mini-Testing Library (16): devolvia elementos escondidos (`hidden`, `display: none`); ignorava o `role` escrito no elemento (um `<button role="tab">` era botão); não conhecia `searchbox`, `spinbutton`, `combobox` nem os `input` `tel` e `url`; o nome não vinha do `alt` de uma imagem dentro do botão nem do `title`; dava nome de conteúdo a um `listitem`; e o `queryByRole` devolvia o primeiro quando achava vários (a de verdade dá erro).
     - mini-Playwright (3): o `getByLabel` não seguia o `aria-labelledby`, e o `getByText` não achava texto que atravessa elementos (`Arroz <b>5 kg</b>`, "Total: R$ 10"). Agora ele segue a regra do Playwright: o elemento cujo texto casa e nenhum filho casa sozinho.
   - **Achou também uma cópia antiga do mini-Vitest** em `aulas/m13-projeto.js` (lab projeto-8), sem `rejects`, `resolves`, ganchos nem as correções acima. Agora é idêntica à do m11, o `vitest-real` falha se as duas ficarem diferentes, e o projeto-8 entrou na comparação com o Vitest de verdade (solução e as 3 versões com bug).
   - Resultado: a bateria e os labs batem com o Vitest 5.1.2, a Testing Library 16.3.3 e o Playwright 1.65.2. `validar.mjs m11-testes` e `m13-projeto`: tudo certo.
5. [x] **Planta Web: os labs de React fora do módulo Testes.** Eles não têm imitação para comparar: rodam o React de verdade no navegador. *O que estava errado:* a versão. Os labs usavam o React 19.1.0 (com `@types/react` 19.1.17 e Babel 7.27), enquanto a prova com a Testing Library de verdade (`dev/vitest-real`) já rodava o 19.3.1, o mais novo. *Feito:* `js/lab.js` agora usa o React e o React DOM 19.3.1, o `@types/react` 19.3.3 e o Babel standalone 7.29.18 (o mais novo da linha 7). O jsdelivr fixa a versão exata que o `react-dom` importa (`/npm/react@19.3.1/+esm`), e o import map aponta para a mesma URL, então a página tem um React só. O `dev/vitest-real/conferir.mjs` agora falha se o React dele for diferente do de `js/lab.js`. `node dev/validar.mjs` (todos os 16 módulos, 113 labs, inclusive os de `.tsx` com a checagem de tipos): tudo certo.

Depois dos 5:
- [x] Validadores (10/12): Mapa Python com 108/108 exercícios no Python (pandas 3) e no navegador nos dois modos (HTTP e `file://`), com os 3 painéis do Streamlit, o `tl-5 tl-2` (Streamlit antes do FastAPI) nos dois modos e o `testar_offline.mjs` (sem abrir painel com internet). Planta Web com `validar.mjs` completo (os 16 módulos, 113 labs, depois da troca do React), o `conferir_navegador.mjs`, o `playwright-real` (com a bateria e a página do conferidor) e o `vitest-real` (com a bateria). Nenhum Chrome sobrando.
- [x] Nova avaliação (10/12, depois da rodada 6): **Planta Web 9,6** (era 9,5) e **Mapa Python 9,7** (era 9,6).
  - O que subiu no Mapa Python: o painel do Streamlit funciona de verdade sem internet, só com o botão, inclusive a tabela e o gráfico. As versões das dependências ficaram fixas. Isso achou e corrigiu um bug real: no `file://`, o FastAPI deixava de instalar depois de um exercício de Streamlit. No `file://`, o botão explica como servir a pasta para usar sem internet.
  - O que subiu na Planta Web: o conferidor do Projeto-guia roda no navegador, sem terminal, com as mesmas regras e provado igual ao do terminal em 15 estados do projeto, inclusive o `.git`. Os três minis de teste foram comparados com as ferramentas de verdade em tudo o que têm (222 casos), não só no que os labs usam. A comparação achou e corrigiu 36 diferenças, e uma guarda impede que um matcher novo fique sem prova. A cópia antiga do mini-Vitest no projeto-8 foi trocada. Os labs de React usam o mesmo React da prova (19.3.1).
  - Pontos fracos que ficam:
    - Mapa Python: o `file://` continua precisando de internet (o navegador não deixa um site aberto do disco guardar nada; o botão ensina a saída). O stlite 1.14.0, o mais novo, traz o Streamlit 1.65.0, e o `AppTest` usa o 1.68.0: os elementos das aulas existem nos dois, e o CI abre os 3 painéis, mas um elemento novo do Streamlit poderia funcionar no "Rodar" e não no "Abrir o painel". O Codespaces em si continua sem teste (exige login).
    - Planta Web: no navegador, o conferidor não roda o `--rodar` (lint, typecheck, testes e build). No Firefox e no Safari, a escolha da pasta lê também o `node_modules` (lento em projetos grandes). O aviso de push fica "não consegui ler" quando os commits locais já foram empacotados. Os minis só têm parte da API: um matcher que eles não têm (por exemplo `toBeCloseTo`) dá erro no lab e funcionaria no projeto.
- [x] Juntar a `wip-melhorias` na `main` nos dois repositórios, com o CI verde (10/12, fast-forward: mapa-python 36194ee, planta-web 22656de). A página central não mudou (os totais são os mesmos: 113 aulas e 108 exercícios no Mapa, 113 labs na Planta).
- [x] Depois da rodada (10/12, à noite): o Validar da planta-web falhava às vezes na `main` com "Chrome não abriu" (o runner do GitHub demorava mais de 15 s para abrir o Chrome). O `dev/validar.mjs` agora espera até 45 s e tenta 2 vezes (6088acd, CI verde na wip e na `main`). Arquivos temporários de teste apagados.
