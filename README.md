# Mapa Python

Plataforma de estudo de **Python para engenharia de dados**, pensada para quem já sabe SQL.
Site estático, sem build e sem backend. No ar em **https://viniciuscapeto.github.io/mapa-python/**.
Faz parte da página central de estudos: https://viniciuscapeto.github.io/

## O que tem

| Seção (âncora) | O que é |
|---|---|
| `#mapa` | Mapa de metrô das bibliotecas: cada linha é uma área e cada estação uma biblioteca, com explicação e exemplo |
| `#aulas` | 113 aulas em 17 módulos (de lógica do zero a nuvem, carreira e dois projetos-guia), com Python de verdade rodando no navegador, exercícios com correção automática, fixação e checklist "No seu PC" |
| `#revisar` | Revisão espaçada: perguntas e exercícios que você errou voltam em 1, 3, 7 e 14 dias |
| `#qual` | "Qual biblioteca eu uso?": um guia de decisão |
| `#fundamentos` | Python em 10 conceitos, traduzidos do SQL |
| `#lab` | A mesma consulta em SQL, pandas e PySpark |
| `#projeto` | Projeto completo: monitor de backups |
| `#roteiro` | Roteiro de 4 semanas, ajustável ao seu ritmo |
| `#carreira` | Trilha em 6 fases, de DBA a engenheiro de dados (com práticas extras opcionais) |
| `#quiz` / `#glossario` | Teste rápido e glossário |
| `#estudar` | Como estudar, com timer de foco (25 min, notificação na tela e som opcional) |

## Estrutura

```
index.html            as seções da página (HTML), sem build: só tags <link> e <script>
css/app.css           estilos
js/dados.js           dados do mapa: linhas, estações e o conteúdo de cada uma (LINES, INFO, DEEP)
js/app.js             mapa SVG, laboratório, roteiro, trilha (const PH), timer, quiz e glossário
aulas/motor.js        motor das aulas: leitor, markdown, Pyodide num Web Worker, correção, progresso
streamlit.html        abre os blocos ~~~stl das aulas (painel do Streamlit) no navegador, com o stlite
sw.js                 service worker: guarda o site, o Pyodide e os pacotes no navegador (modo sem internet)
aulas/m0-inicio.js    módulos de aulas, cada um faz window.AULAS.push({...})
aulas/m0b-logica.js   lógica de programação do zero (id lg)
aulas/m1-python.js … m6-ferramentas.js
total.json            totais (módulos, aulas, exercícios, minutos), lidos pela página central
dev/total.mjs         gera o total.json
dev/testar_exercicios.mjs  confere cada exercício com o Python de verdade (sol passa, start falha)
dev/testar_navegador.mjs   o mesmo no site, no Chrome headless com o Pyodide (HTTP, ou --file para file://),
                           e os painéis do Streamlit da tl-1, da tl-5 e do pg-6 (na execução completa, ou com --streamlit)
dev/testar_offline.mjs     o modo sem internet: prepara com internet e resolve exercícios com a rede cortada
.github/workflows/    CI: exercícios (Python e navegador), arquivos gerados, projetos-guia e o DAG no Airflow
dev/projeto-guia/     projeto de referência do módulo Projeto-guia e o gerador da aula m3c
dev/projeto-guia2/    projeto de referência do Projeto-guia 2 (API, ingestão, dbt, Airflow, CI); gera aulas/m6b-projeto2.js
```

### Formato de uma aula

```js
{id:"py-1", t:"Título", min:20, st:["pandas"],   // st = estações do mapa ligadas à aula
 tr:["c1"],                                        // tópicos da trilha (aparece "▶ aula" lá)
 body:R`markdown simples: ## títulos, **negrito**, ‹código›, tabelas com |, blocos ~~~py`,
 ex:{mode:"py"|"sql"|"stl", enun:R`...`, start:R`código inicial`,   // stl: o código é um painel.py do Streamlit
     check:R`asserts em Python (a saída impressa está em _saida)`, sol:R`solução`, dica:R`...`},
 q:[["pergunta",["opção A","opção B"],índiceCerto,"explicação"]],
 faca:["passo a fazer no próprio PC", ...]}
```

`R` é `String.raw`. Por isso, dentro de `R`…`` um `\n` fica literal: para quebra de linha, use uma quebra real.

## Como funciona

- **Python no navegador**: Pyodide do `cdn.jsdelivr.net`, num Web Worker: o 314 (Python 3.14, pandas 3) pelo site publicado e o 0.27.8 (Python 3.12, pandas 2.2) quando a página é aberta direto do disco. Na primeira execução ele baixa o Python, o que leva alguns segundos; depois a execução é imediata. O pandas é carregado sob demanda. O FastAPI e o Streamlit vêm do PyPI pelo `micropip` quando uma aula usa.
- **Correção**: o motor roda o código do aluno e depois o `check`. Um `assert` que falha vira a mensagem mostrada ao aluno. Nos exercícios `stl`, o código do aluno é o `painel.py` inteiro: ele roda pelo `AppTest` do Streamlit (sem servidor; o `STL_PRE` do motor faz ele rodar sem threads no Pyodide), e o `check` lê a tela e simula cliques com o `at`.
- **Sem internet**: com o site servido por HTTP(S), o `sw.js` guarda tudo o que o site baixa (o site e as listas do PyPI da rede primeiro; o Pyodide, o stlite e os pacotes, que têm versão no endereço, do cache primeiro). O botão "⤓ Preparar para usar sem internet", no topo das Aulas, baixa de uma vez o Python, todas as bibliotecas que as aulas importam e os painéis do Streamlit (cada painel das aulas abre uma vez num iframe fora da tela, `streamlit.html?preparar=N`, para o stlite e os pedaços da tela, como a tabela e o gráfico, ficarem guardados; uns 120 MB). Aberto direto do disco (`file://`), o navegador não usa service worker: ali o botão vira "⤓ Usar sem internet?" e explica as duas saídas (o site publicado, ou servir a pasta com `py -m http.server 8000` e abrir `http://localhost:8000`).
- **Progresso**: fica no `localStorage` do navegador, não em servidor. Dá para baixar e importar o progresso em JSON.

| Chave | Conteúdo |
|---|---|
| `mapa-python-aulas` | `{done, ok, code, quiz, faca}` das aulas |
| `mapa-python-estudo` | registro de estudo por dia (lido pela página central) |
| `mapa-python-carreira` | tópicos marcados na trilha |
| `mapa-python-roteiro`, `-estudadas`, `-quiz` | roteiro, estações estudadas e teste rápido |
| `mapa-python-timer`, `-timer-som` | estado do timer e som ligado/desligado |
| `mapa-python-offline` | dia em que o "Preparar para usar sem internet" terminou |
| `mapa-python-stlite`, `-stlite-preparar` | o painel que o "▶ Abrir o painel" abre; a lista de painéis durante o preparo (apagada no fim) |
| `mapa-python-revisao` | revisão espaçada: itens errados e a próxima data de cada um |

## Rodar localmente

Abra o `index.html` direto no navegador, ou sirva a pasta por HTTP (por exemplo `python -m http.server`). O site precisa de internet para o Pyodide e as fontes, a não ser que tenha sido preparado para usar sem internet (só por HTTP: `http://localhost` conta como site seguro, e o service worker funciona).

## Publicar

Depois de acrescentar ou remover aulas, rode `node dev/total.mjs` para atualizar o `total.json`. Depois, basta dar push na `main`. O GitHub Pages serve a raiz do repositório.

## Projeto-guia

Para mudar o projeto de referência, edite `dev/projeto-guia/projeto/` e depois regenere a aula:

```
node dev/projeto-guia/gerar_projeto.js dev/projeto-guia/modelo.js dev/projeto-guia/projeto aulas/m3c-projeto.js
```
