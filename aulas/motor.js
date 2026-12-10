/* Motor das aulas: lista de módulos, leitor de aula, Python de verdade no navegador (Pyodide num Web Worker),
   exercícios com correção automática, fixação e progresso salvo no navegador. */
(()=>{
const MODS=window.AULAS||[];
const M=window.MAPA;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const AK="mapa-python-aulas";
let S;try{S=JSON.parse(localStorage.getItem(AK))||{}}catch(_){S={}}
for(const k of ["done","ok","code","quiz","faca"])if(!S[k]||typeof S[k]!=="object")S[k]={};
const saveS=()=>{try{localStorage.setItem(AK,JSON.stringify(S))}catch(_){}};
/* revisão espaçada (chave própria; não mexe no progresso): o que você errou volta em 1 dia;
   acertando na revisão, volta em 3, 7 e 14 dias e depois sai da lista. Errou de novo? Volta para 1 dia. */
const RK="mapa-python-revisao",GAP=[1,3,7,14];
let RV;try{RV=JSON.parse(localStorage.getItem(RK))||{}}catch(_){RV={}}
if(typeof RV!=="object"||Array.isArray(RV))RV={};
const saveR=()=>{try{localStorage.setItem(RK,JSON.stringify(RV))}catch(_){}};

const ALL=MODS.flatMap((m,mi)=>m.aulas.map((a,ai)=>Object.assign(a,{m,mi,ai})));
const BY=Object.fromEntries(ALL.map(a=>[a.id,a]));
const prepOf=a=>a.prep??a.m.prep??"";

/* ---------- texto das aulas: markdown simples ---------- */
const inl=s=>esc(s).replace(/‹([^›]*)›/g,"<code>$1</code>").replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>");
let BLK=[];
function sqlhl(s){
  return esc(s).replace(/(--[^\n]*)|('[^']*')|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]+)\b/g,(m,c,str,num,w)=>c?`<i class="c">${c}</i>`:str?`<i class="s">${str}</i>`:num?`<i class="n">${num}</i>`:/^(SELECT|FROM|WHERE|AND|OR|NOT|GROUP|BY|ORDER|DESC|ASC|AS|SUM|AVG|COUNT|MAX|MIN|WITH|RECURSIVE|JOIN|LEFT|INNER|ON|OVER|PARTITION|ROW_NUMBER|RANK|DENSE_RANK|LAG|LEAD|CASE|WHEN|THEN|ELSE|END|HAVING|LIMIT|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|VIEW|IN|IS|NULL|DISTINCT|UNION|ALL|ROWS|BETWEEN|UNBOUNDED|PRECEDING|CURRENT|ROW|COALESCE|ROUND|MERGE|USING|MATCHED|CAST|SELECT|TOP|FOLLOWING|FIRST_VALUE|NTILE|ON|CONFLICT|DO|REPLACE|IF|EXISTS|PRIMARY|KEY|INTEGER|TEXT|REAL|DATE)$/i.test(w)?`<i class="k">${w}</i>`:w);
}
const hlOf=(lang,code)=>lang==="sql"||lang==="sqlx"?sqlhl(code):(lang==="py"||lang==="pyx"||lang==="stl")?M.hl(code):esc(code);
function codeBlock(lang,code){
  const run=lang==="py"||lang==="sql";
  const name={py:"exemplo.py",pyx:"no seu PC",stl:"painel.py (Streamlit)",sql:"consulta.sql",sqlx:"SQL",sh:"terminal",yml:"arquivo .yml",txt:""}[lang]??"";
  const i=BLK.push({lang,code})-1;
  return `<div class="win acode" data-b="${i}"><div class="bar"><b></b><b></b><b></b><span>${esc(name)}</span>${lang==="stl"?`<button class="btn run" data-stl="${i}">▶ Abrir o painel</button>`:""}${run?`<button class="btn run" data-runb="${i}">▶ Rodar</button>`:`${lang==="pyx"?`<em class="off">não roda no navegador</em>`:""}<button class="btn" data-copyb="${i}">Copiar</button>`}</div><pre><code>${hlOf(lang,code)}</code></pre>${run?`<pre class="term" hidden></pre>`:""}</div>`;
}
function md(src){
  const L=String(src).replace(/^\s*\n/,"").replace(/\s+$/,"").split("\n");let h="",i=0;
  const special=l=>/^(~~~|## |> |- |\||\d+\. )/.test(l)||!l.trim();
  while(i<L.length){
    const ln=L[i];
    if(ln.startsWith("~~~")){const lang=ln.slice(3).trim()||"txt",b=[];i++;while(i<L.length&&!L[i].startsWith("~~~"))b.push(L[i++]);i++;h+=codeBlock(lang,b.join("\n"));continue}
    if(ln.startsWith("## ")){h+=`<h4>${inl(ln.slice(3))}</h4>`;i++;continue}
    if(ln.startsWith("> ")){const b=[];while(i<L.length&&L[i].startsWith("> "))b.push(L[i++].slice(2));h+=`<div class="sqlnote">${inl(b.join(" "))}</div>`;continue}
    if(ln.startsWith("- ")){const b=[];while(i<L.length&&L[i].startsWith("- "))b.push(L[i++].slice(2));h+=`<ul>${b.map(x=>`<li>${inl(x)}</li>`).join("")}</ul>`;continue}
    if(/^\d+\. /.test(ln)){const b=[];while(i<L.length&&/^\d+\. /.test(L[i]))b.push(L[i++].replace(/^\d+\. /,""));h+=`<ol>${b.map(x=>`<li>${inl(x)}</li>`).join("")}</ol>`;continue}
    if(ln.startsWith("|")){
      const b=[];while(i<L.length&&L[i].startsWith("|"))b.push(L[i++].replace(/^\||\|$/g,"").split("|").map(c=>c.trim()));
      h+=`<div class="rtable atab"><table><thead><tr>${b[0].map(c=>`<th><div>${inl(c)}</div></th>`).join("")}</tr></thead><tbody>${b.slice(1).map(r=>`<tr>${r.map(c=>`<td>${inl(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;continue;
    }
    if(!ln.trim()){i++;continue}
    const b=[];while(i<L.length&&!special(L[i]))b.push(L[i++]);
    h+=`<p>${inl(b.join(" "))}</p>`;
  }
  return h;
}

/* ---------- Python no navegador (Pyodide em Web Worker) ---------- */
/* O Pyodide 314 (Python 3.14, pandas 3) só roda em worker de módulo, e o Chrome não abre worker de módulo
   numa página aberta direto do disco (file://). Nesse caso, usa o Pyodide 0.27 (Python 3.12, pandas 2.2)
   num worker clássico. Os exercícios são testados nas duas versões (dev/testar_exercicios.mjs e o CI). */
const MODULO=location.protocol!=="file:";
const STREAMLIT="1.68.0";   /* a mesma versão de dev/requirements-exercicios.txt */
/* As dependências do Streamlit que o AppTest usa. No Pyodide 314, todas vêm do pacote do próprio Pyodide, com a
   versão fixada por ele. No 0.27.8 (file://), duas precisam de versão escrita aqui: o starlette não vem no pacote
   (sem versão, viria a mais nova do PyPI, e o FastAPI da aula tl-2 pede menos que 0.47; com Streamlit antes,
   o FastAPI não instalava), e o altair do pacote é o 5.4.1, que o Streamlit 1.68 recusa. */
const STL_DEPS=["pyarrow","protobuf","typing-extensions","click","anyio","packaging"].concat(MODULO?["starlette","altair"]:["starlette==0.46.2","altair==5.5.0"]);
const PYO=MODULO?"https://cdn.jsdelivr.net/pyodide/v314.0.8/full/":"https://cdn.jsdelivr.net/pyodide/v0.27.8/full/";
const WSRC=(MODULO?`import {loadPyodide} from "${PYO}pyodide.mjs";`:`importScripts("${PYO}pyodide.js");`)+`
const ready=loadPyodide({indexURL:"${PYO}"});
ready.then(()=>postMessage({boot:1}),e=>postMessage({bootErr:String(e&&e.message||e)}));
self.onmessage=async e=>{
  const {id,parts}=e.data,out=[];let stage="prep";
  try{
    const py=await ready;
    py.setStdout({batched:s=>out.push(s)});py.setStderr({batched:s=>out.push(s)});
    const src=parts.map(p=>p.code).join("\\n");
    /* FastAPI: o Pyodide 314 traz no pacote; no 0.27.8 (file://) ele vem do PyPI pelo micropip */
    const usaFastapi=/^\\s*(from|import)\\s+fastapi\\b/m.test(src);
    if(usaFastapi&&!${MODULO}&&!self.__fastapi){
      const cala={batched:()=>{}};py.setStdout(cala);py.setStderr(cala);   /* sem as mensagens "Loading ..." na saída do aluno */
      await py.loadPackage("micropip",{messageCallback:()=>{}});await py.runPythonAsync("import micropip\\nawait micropip.install(['fastapi==0.115.12'])");self.__fastapi=1;
      py.setStdout({batched:s=>out.push(s)});py.setStderr({batched:s=>out.push(s)});
    }
    /* Streamlit (exercícios de painel, com o AppTest): não vem em nenhum dos dois Pyodides. Vem do PyPI sem as
       dependências de servidor (tornado e watchdog não rodam aqui; o AppTest não precisa delas). */
    if(/^\\s*(from|import)\\s+streamlit\\b/m.test(src)&&!self.__streamlit){
      const cala={batched:()=>{}};py.setStdout(cala);py.setStderr(cala);
      for(let t=0;;t++){   /* são uns 15 pacotes do PyPI: um download que cai tenta de novo */
        try{await py.loadPackage("micropip",{messageCallback:()=>{},errorCallback:()=>{}});await py.runPythonAsync("import micropip\\nawait micropip.install('streamlit==${STREAMLIT}', deps=False)\\nawait micropip.install(${JSON.stringify(STL_DEPS).replace(/"/g,"'")})");break}
        catch(e){if(t>=2){stage="boot";throw new Error("Não consegui baixar o Streamlit (uns 15 MB, só na primeira vez). Confira a internet e clique de novo.\\n("+String(e&&e.message||e).trim().split("\\n").pop()+")")}}
        await new Promise(r=>setTimeout(r,1500*(t+1)));
      }
      self.__streamlit=1;
      py.setStdout({batched:s=>out.push(s)});py.setStderr({batched:s=>out.push(s)});
    }
    for(let t=0;;t++){
      const errs=[];
      await py.loadPackagesFromImports(src,{messageCallback:()=>{},errorCallback:m=>errs.push(m)});
      if(!errs.length)break;
      if(t>=2){stage="boot";throw new Error("Não consegui baixar um pacote do Python (falha de rede). Confira a internet e clique em Rodar de novo.")}
      await new Promise(r=>setTimeout(r,1500*(t+1)));
    }
    /* O pandas decide na primeira importação se há pyarrow. Aqui os pacotes chegam sob demanda: se o pandas
       foi importado antes do pyarrow ser baixado, ele tenta "remendar" o pyarrow novo e quebra
       (ArrowKeyError: arrow.py_extension_type). Marcar o remendo como feito evita isso. */
    py.runPython("import sys as _s\\nif 'pandas' in _s.modules and 'pyarrow' not in _s.modules:\\n    try:\\n        import pyarrow as _pa\\n        _pa._hotfix_installed = True\\n    except ImportError:\\n        pass");
    /* O Pyodide não tem threads, e o FastAPI roda as rotas com def comum numa thread (run_in_threadpool).
       Aqui elas rodam direto: o aluno escreve a API igual à do PC. */
    if(usaFastapi)py.runPython("import fastapi.routing as _r, fastapi.dependencies.utils as _d\\nasync def _direto(f, *a, **k):\\n    return f(*a, **k)\\n_r.run_in_threadpool = _d.run_in_threadpool = _direto");
    postMessage({id,running:1});
    const ns=py.globals.get("dict")();
    for(const p of parts){stage=p.k;if(p.k==="check")ns.set("_saida",out.join("\\n"));await py.runPythonAsync(p.code,{globals:ns,filename:"<"+p.k+">"})}
    ns.destroy();
    postMessage({id,ok:1,out:out.join("\\n")});
  }catch(err){postMessage({id,ok:0,stage,out:out.join("\\n"),err:String(err&&err.message||err)})}
};`;
let W=null,booted=false,seq=0;const pend={};
function worker(){
  if(W)return W;
  W=new Worker(URL.createObjectURL(new Blob([WSRC],{type:"text/javascript"})),MODULO?{type:"module"}:undefined);
  W.onmessage=e=>{
    const d=e.data;
    if(d.boot){booted=true;pyStatus("pronto");return}
    if(d.bootErr){pyStatus("erro");failAll("Não consegui carregar o Python do navegador ("+d.bootErr+"). Confira a internet e recarregue a página.");return}
    const p=pend[d.id];if(!p)return;
    if(d.running){p.running();return}
    delete pend[d.id];p.done(d);
  };
  W.onerror=e=>{pyStatus("erro");failAll("Não consegui carregar o Python do navegador. A página precisa de internet na primeira vez (cdn.jsdelivr.net).");e.preventDefault&&e.preventDefault()};
  pyStatus("carregando");
  return W;
}
function failAll(msg){for(const k in pend){const p=pend[k];delete pend[k];p.done({ok:0,stage:"boot",out:"",err:msg})}W&&W.terminate();W=null;booted=false}
function runPy(parts,onRunning,lim={carga:120000,exec:20000}){
  return new Promise(res=>{
    const id=++seq,w=worker();let t=setTimeout(()=>kill(`Demorou demais para carregar o Python (mais de ${lim.carga/60000} min). Confira a internet e tente de novo.`),lim.carga);
    function kill(msg){if(!pend[id])return;delete pend[id];W.terminate();W=null;booted=false;pyStatus("parado");res({ok:0,stage:"user",out:"",err:msg})}
    pend[id]={running(){clearTimeout(t);onRunning&&onRunning();t=setTimeout(()=>kill(`Tempo esgotado: o código rodou por mais de ${lim.exec/1000} segundos. Tem algum loop que nunca termina (while sem saída)?`),lim.exec)},done(d){clearTimeout(t);res(d)}};
    w.postMessage({id,parts});
  });
}
function pyStatus(s){
  const el=$("apy");if(!el)return;
  el.dataset.s=s;
  el.textContent={carregando:"Python: carregando…",pronto:"Python: pronto",erro:"Python: sem conexão",parado:"Python: reiniciado"}[s]||"";
}

const PRELUDE=String.raw`import os as _os, tempfile as _tf, logging as _lg
_os.chdir(_tf.mkdtemp())
for _h in _lg.root.handlers[:]:
    _lg.root.removeHandler(_h)
_lg.root.setLevel(_lg.WARNING)

def _fmt(v):
    if v is None:
        return "NULL"
    if isinstance(v, float):
        return str(round(v, 2))
    return str(v)

def _tabela(cols, rows, lim=40):
    vis = [[_fmt(v) for v in r] for r in rows[:lim]]
    larg = [max([len(str(c))] + [len(r[i]) for r in vis]) for i, c in enumerate(cols)]
    num = [all(isinstance(r[i], (int, float)) and not isinstance(r[i], bool) for r in rows[:lim] if r[i] is not None) and len(rows) > 0 for i in range(len(cols))]
    cel = lambda t, i: t.rjust(larg[i]) if num[i] else t.ljust(larg[i])
    linhas = [" | ".join(cel(str(c), i) for i, c in enumerate(cols)), "-+-".join("-" * w for w in larg)]
    linhas += [" | ".join(cel(t, i) for i, t in enumerate(r)) for r in vis]
    rodape = f"({len(rows)} linha{'s' if len(rows) != 1 else ''}" + (f", mostrando {lim})" if len(rows) > lim else ")")
    return "\n".join(linhas + [rodape])

def _sql(s):
    return s.strip().rstrip(";").strip()

def _mostrar(db, sql):
    cur = db.execute(_sql(sql))
    if cur.description is None:
        db.commit()
        print(f"ok ({cur.rowcount} linha(s) afetada(s))")
        return
    print(_tabela([c[0] for c in cur.description], cur.fetchall()))

def _norm(rows):
    f = lambda v: round(float(v), 2) if isinstance(v, (int, float)) and not isinstance(v, bool) else v
    return [tuple(f(v) for v in r) for r in rows]

def _comparar(db, user, sol, ordem):
    cs = db.execute(_sql(sol))
    esperado, ncol = _norm(cs.fetchall()), len(cs.description)
    cu = db.execute(_sql(user))
    assert cu.description is not None, "A resposta precisa ser um SELECT que devolve linhas."
    obtido = _norm(cu.fetchall())
    assert len(cu.description) == ncol, f"Sua consulta devolve {len(cu.description)} coluna(s); o esperado são {ncol}. Confira o SELECT."
    assert len(obtido) == len(esperado), f"Sua consulta trouxe {len(obtido)} linha(s); o esperado são {len(esperado)}. Confira filtros, JOINs e o GROUP BY."
    if not ordem:
        obtido, esperado = sorted(obtido, key=repr), sorted(esperado, key=repr)
    if obtido != esperado and sorted(obtido, key=repr) == sorted(esperado, key=repr):
        raise AssertionError("Os valores estão certos, mas a ordem das linhas não. Confira o ORDER BY.")
    assert obtido == esperado, "Mesma quantidade de linhas, mas os valores não batem. Confira os cálculos e a ordem das colunas."
`;

/* Exercícios de painel (mode "stl"): o código do aluno é o painel.py inteiro, igual ao do PC. Ele roda pelo
   AppTest do Streamlit (streamlit.testing), que executa o script sem servidor e deixa ler e clicar na tela.
   O ‹at› fica para a verificação; ‹_painel()› dá um AppTest novo, para simular outros cliques. */
const STL_PRE=String.raw`import os as _os2, sys as _sys2, re as _re2
from pathlib import Path as _Path
from streamlit.testing.v1 import AppTest
import streamlit.logger as _stlog
_stlog.set_log_level("error")
if _sys2.platform == "emscripten":
    # o Pyodide não tem threads: o AppTest roda o script direto, e o "carregando…" do cache não abre timer
    import threading as _th, types as _ty
    from streamlit.testing.v1 import local_script_runner as _lsr
    import streamlit.elements.spinner as _spn
    class _SemThread:
        def join(self, *a):
            pass
        def is_alive(self):
            return False
    def _comecar(self):
        self._script_thread = _SemThread()
        self._run_script_thread()
    _lsr.LocalScriptRunner.start = _comecar
    _lsr.LocalScriptRunner._is_in_script_thread = lambda self: True
    class _SemTimer:
        def __init__(self, *a, **k):
            pass
        start = cancel = run = lambda self: None
    _spn.threading = _ty.SimpleNamespace(Lock=_th.Lock, Timer=_SemTimer)

def _painel():
    return AppTest.from_file(_os2.path.abspath("painel.py"), default_timeout=30)

def _widget(at, tipo, rotulo):
    for w in getattr(at, tipo):
        if w.label == rotulo:
            return w
    return None

def _metrica(at, rotulo):
    for m in at.metric:
        if m.label == rotulo:
            return str(m.value)
    return None

def _resumo(at):
    L = ["O que o painel mostrou (lido pelo AppTest; para ver a tela, use ▶ Abrir o painel):"]
    L += [f"  título: {t.value}" for t in at.title]
    L += [f"  cabeçalho: {h.value}" for h in list(at.header) + list(at.subheader)]
    for tipo in ["multiselect", "selectbox", "number_input", "slider", "text_input", "date_input", "checkbox"]:
        for w in getattr(at, tipo):
            L.append(f"  filtro «{w.label}» ({tipo}): {w.value!r}")
    L += [f"  métrica «{m.label}»: {m.value}" for m in at.metric]
    for tipo in ["success", "info", "warning", "error"]:
        L += [f"  aviso ({tipo}): {w.value}" for w in getattr(at, tipo)]
    L += [f"  texto: {m.value}" for m in at.markdown]
    for d in at.dataframe:
        v = d.value
        L.append(f"  tabela: {len(v)} linha(s) x {len(v.columns)} coluna(s) ({', '.join(map(str, v.columns))})" + (f"; a primeira: {' | '.join(map(str, v.iloc[0]))}" if len(v) else ""))
    for e in at.exception:
        L.append(f"  ERRO no painel: {getattr(e.proto, 'type', '') or 'Erro'}: {e.message}")
        for s in e.stack_trace:   # só as linhas do painel.py, não as de dentro do pandas e do Streamlit
            m = _re2.search(r'painel\.py", line (\d+)', s)
            if m:
                cod = s.splitlines()[1].strip() if len(s.splitlines()) > 1 else ""
                L.append(f"    na linha {m.group(1)} do painel: {cod}")
    return "\n".join(L)

def _rodar_painel(codigo):
    global at
    _Path("painel.py").write_text(codigo, encoding="utf-8")
    compile(codigo, "painel.py", "exec")   # erro de sintaxe: o AppTest só mostraria uma tela vazia
    at = _painel().run()
    print(_resumo(at))
`;

function cleanErr(d,sql){
  const e=d.err||"";
  if(d.stage==="boot")return e;
  if(/^Tempo esgotado|^Demorou/.test(e))return e;
  const lines=e.split("\n");
  const last=(lines.filter(l=>l.trim()).pop()||e).trim();
  if(d.stage==="check"){
    const m=last.match(/^AssertionError: ?([\s\S]*)$/);
    if(m)return "✗ "+(m[1]||"A verificação não passou.");
    const n=last.match(/NameError: name '([^']+)' is not defined/);
    if(n)return `✗ Não encontrei «${n[1]}». Confira se você criou (ou definiu) exatamente com esse nome.`;
    return "✗ A verificação deu erro ao testar o seu código:\n"+last;
  }
  const sq=last.match(/^sqlite3\.\w+: (.*)$/);
  if(sql&&sq){
    const m=sq[1];let t="";
    if(/no such table: (.+)/.test(m))t=`a tabela «${RegExp.$1}» não existe. Confira o nome (as tabelas aparecem nos exemplos da aula).`;
    else if(/no such column: (.+)/.test(m))t=`a coluna «${RegExp.$1}» não existe (ou falta o alias da tabela na frente dela).`;
    else if(/near "(.+)": syntax error/.test(m))t=`erro de sintaxe perto de «${RegExp.$1}». Confira vírgulas, parênteses e palavras-chave.`;
    else if(/incomplete input/.test(m))t="o SQL terminou no meio. Falta fechar parêntese ou completar a cláusula?";
    else if(/misuse of window function/.test(m))t="window function não pode ir no WHERE nem no GROUP BY: calcule numa CTE e filtre fora.";
    else if(/aggregate/.test(m))t="uso inválido de agregação. Confira o GROUP BY e o HAVING.";
    return `Erro no SQL: ${m}${t?"\n\nDica: "+t:""}`;
  }
  const k=lines.findIndex(l=>/File "<user>"/.test(l));
  /* mantém só os quadros do código do aluno (e de bibliotecas como o pandas), sem os internos do Pyodide e das aulas */
  let body=[];
  if(k>=0){let skip=false;for(const l of lines.slice(k)){
    if(/^  File /.test(l))skip=/_pyodide|File "<(prelude|prep|stl)>"/.test(l);
    else if(!/^    /.test(l))skip=false;
    if(!skip)body.push(l);
  }}else body=[last];
  body=body.map(l=>l.replace('File "<user>"','File "seu código"'));
  let tip="";
  if(/ModuleNotFoundError/.test(last))tip="\n\nDica: essa biblioteca não existe no Python do navegador. Ela funciona no seu PC (pip install).";
  else if(/IndentationError/.test(last))tip="\n\nDica: confira os espaços no começo das linhas (4 espaços por nível).";
  else if(/SyntaxError/.test(last))tip="\n\nDica: procure parêntese, aspas ou dois-pontos faltando na linha indicada.";
  else if(/sqlite3\.OperationalError/.test(last))tip="\n\nDica: erro de SQL. Confira nomes de tabela e coluna e a sintaxe perto do trecho indicado.";
  else if(/You can only execute one statement/.test(last))tip="\n\nDica: mande uma consulta só (um SELECT).";
  return "Traceback (most recent call last):\n"+body.join("\n")+tip;
}

/* ---------- estado da tela ---------- */
let cur=null,mOpen=new Set();
const isDone=id=>!!S.done[id];
const nextUndone=()=>ALL.find(a=>!isDone(a.id))||null;
function setMsg(el,txt,cls){el.className="ares "+(cls||"");el.textContent=txt;el.hidden=!txt}

function renderSide(){
  const tot=ALL.length,dn=ALL.filter(a=>isDone(a.id)).length;
  $("aprog").innerHTML=`<b>${dn} de ${tot}</b> aulas concluídas (${Math.round(dn/tot*100)}%)`;
  $("aprogbar").style.width=`${dn/tot*100}%`;
  const nx=nextUndone();
  $("acont").hidden=!nx||(cur&&cur.id===nx.id);
  if(nx)$("acont").textContent=`▶ Continuar: ${nx.t}`;
  $("amods").innerHTML=MODS.map((m,mi)=>{
    const n=m.aulas.filter(a=>isDone(a.id)).length,open=mOpen.has(mi);
    return `<div class="amod${open?" open":""}" style="--c:${m.c}"><button class="amh" data-m="${mi}" aria-expanded="${open}"><span class="amn">${mi+1}</span><span class="amt"><b>${esc(m.t)}</b><small>${esc(m.fase)} · ${n}/${m.aulas.length}</small></span><span class="amr" style="--p:${n/m.aulas.length*100}%"></span></button>${open?`<ol>${m.aulas.map(a=>`<li><button data-a="${a.id}" class="${isDone(a.id)?"dn":""}${cur&&cur.id===a.id?" on":""}"><i></i><span>${esc(a.t)}</span><small>${a.min} min</small></button></li>`).join("")}</ol>`:""}</div>`;
  }).join("");
}

function open(id,scroll,keepHash){
  const a=BY[id];if(!a)return;
  cur=a;S.last=id;saveS();mOpen.add(a.mi);
  BLK=[];
  const m=a.m,idx=ALL.indexOf(a),prev=ALL[idx-1],next=ALL[idx+1];
  const trs=(a.tr||[]).map(c=>M.topicName(c)).filter(Boolean);
  let h=`<div class="ahead" style="--c:${m.c}"><span class="tag">Módulo ${a.mi+1} · ${esc(m.t)} · aula ${a.ai+1} de ${m.aulas.length}</span><h3>${esc(a.t)}</h3><div class="ameta"><span>⏱ ~${a.min} min</span><span>${esc(m.fase)}</span>${(a.st||[]).length?`<span class="rel" style="margin:0">${a.st.map(s=>M.pill(s)).join("")}</span>`:""}</div>${trs.length?`<p class="atr">Conta para a trilha: ${trs.map(t=>`<b>${esc(t)}</b>`).join(" · ")}</p>`:""}</div>`;
  h+=`<div class="abody">${md(a.body)}</div>`;
  if(a.ex){
    const ex=a.ex,saved=S.code[id];
    h+=`<div class="aex" id="aex"><h4><span class="abadge">Pratique</span>${S.ok[id]?`<span class="aok">✓ resolvido</span>`:""}</h4><div class="aenun">${md(ex.enun)}</div>
    <div class="win"><div class="bar"><b></b><b></b><b></b><span>${ex.mode==="sql"?"sua_consulta.sql":ex.mode==="stl"?"painel.py (Streamlit)":"seu_codigo.py"} · Ctrl+Enter roda</span></div>
    <textarea class="ed" id="aed" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-label="Editor de código">${esc(saved??ex.start)}</textarea>
    <div class="aedbar"><button class="btn run" id="arun">▶ Rodar</button><button class="btn" id="achk">✓ Verificar</button>${ex.mode==="stl"?`<button class="btn" id="astl">▶ Abrir o painel</button>`:""}<button class="btn" id="adica">Dica</button><button class="btn" id="asol">Ver solução</button><button class="linkbtn" id="areset">restaurar código inicial</button></div>
    <pre class="term" id="aout" hidden></pre></div>
    <div class="ares" id="ares" hidden></div><div id="axtra"></div></div>`;
  }
  if(a.faca&&a.faca.length){
    h+=`<div class="aex"><h4><span class="abadge">No seu PC</span></h4><p class="note" style="margin:0 0 8px">Este assunto se aprende com as mãos no terminal. Faça na sua máquina e vá marcando:</p><div class="afaca">${a.faca.map((f,j)=>`<label><input type="checkbox" data-f="${id}-${j}"${S.faca[`${id}-${j}`]?" checked":""}><span>${inl(f)}</span></label>`).join("")}</div></div>`;
  }
  if(a.q&&a.q.length){
    h+=`<div class="aq"><h4><span class="abadge">Fixação</span></h4>${a.q.map((q,qi)=>{
      const pk=(S.quiz[id]||{})[qi];
      return `<div class="aqq" data-q="${qi}"><p><b>${qi+1}.</b> ${inl(q[0])}</p><div class="opts">${q[1].map((o,oi)=>`<button class="opt${pk!==undefined?(oi===q[2]?" ok":oi===pk?" bad":""):""}" data-o="${oi}"${pk!==undefined?" disabled":""}>${inl(o)}</button>`).join("")}</div>${pk!==undefined?expl(q,pk):""}</div>`;
    }).join("")}</div>`;
  }
  const dn=isDone(id);
  h+=`<div class="afoot"><button class="btn" id="aprev"${prev?"":" disabled"}>← ${prev?esc(short(prev.t)):"Início"}</button><button class="btn run" id="adone">${dn?"✓ Aula concluída":"Concluir aula"}</button><button class="btn" id="anext"${next?"":" disabled"}>${next?esc(short(next.t)):"Fim"} →</button></div><div id="adonemsg"></div>`;
  const box=$("aula");box.innerHTML=h;box.style.setProperty("--c",m.c);
  box.classList.remove("fresh");void box.offsetWidth;box.classList.add("fresh");
  if(dn)$("adone").classList.add("on");
  renderSide();
  if(!keepHash&&location.hash!=="#aula-"+id)history.replaceState(null,"","#aula-"+id);
  if(scroll){const t=box.getBoundingClientRect().top;if(t<0||t>innerHeight*.6)box.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"})}
}
const short=t=>t.length>34?t.slice(0,32)+"…":t;
const expl=(q,pk)=>`<div class="qexp" style="--c:var(--${pk===q[2]?"green":"red"})"><b>${pk===q[2]?"Certo!":"Não foi dessa vez."}</b> ${inl(q[3])}</div>`;

/* ---------- revisão espaçada ---------- */
const dia=(n=0)=>{const d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString("sv")};
const ddmm=d=>d.slice(8,10)+"/"+d.slice(5,7);
function itemRev(k){
  const [tipo,id,qi]=k.split("|"),a=BY[id];if(!a)return null;
  if(tipo==="q")return a.q&&a.q[+qi]?{k,tipo,a,qi:+qi,q:a.q[+qi]}:null;
  return tipo==="ex"&&a.ex?{k,tipo,a}:null;
}
const itensRev=()=>Object.keys(RV).map(itemRev).filter(Boolean);
function errou(k){RV[k]={n:0,d:dia(GAP[0])};saveR();renderRev()}
function acertou(k){
  const r=RV[k];if(!r||r.d>dia())return; /* só conta quando a revisão já venceu */
  if(r.n>=GAP.length-1)delete RV[k];else RV[k]={n:r.n+1,d:dia(GAP[r.n+1])};
  saveR();renderRev();
}
function renderRev(){
  const b=$("arev");if(!b)return;
  const it=itensRev(),hoje=it.filter(x=>RV[x.k].d<=dia()).length;
  b.hidden=!it.length;
  b.classList.toggle("run",hoje>0);
  b.textContent=hoje?`↻ Revisar o que errei (${hoje} para hoje)`:`↻ Revisão: nada para hoje (próxima ${ddmm(it.map(x=>RV[x.k].d).sort()[0]||dia())})`;
}
function openRev(scroll){
  cur=null;BLK=[];
  const it=itensRev(),hoje=dia(),vence=it.filter(x=>RV[x.k].d<=hoje);
  const qs=vence.filter(x=>x.tipo==="q"),exs=vence.filter(x=>x.tipo==="ex");
  let h=`<div class="ahead" style="--c:var(--blue)"><span class="tag">Revisão espaçada</span><h3>Revisar o que errei</h3><p class="atr" style="max-width:70ch">Cada pergunta de fixação que você errou e cada exercício que não passou na verificação voltam aqui <b>1 dia</b> depois. Acertou na revisão? Ele volta em <b>3</b>, <b>7</b> e <b>14 dias</b> e então sai da lista. Errou de novo, volta para 1 dia. Lembrar depois de um intervalo é o que fixa.</p></div>`;
  if(!vence.length)h+=`<p class="none">Nada para revisar hoje.${it.length?"":" Quando errar uma pergunta ou um exercício, ele aparece aqui."}</p>`;
  if(qs.length){
    h+=`<div class="aq"><h4><span class="abadge">Perguntas para hoje</span> <small class="note">${qs.length}</small></h4>${qs.map((x,i)=>{
      const ord=x.q[1].map((_,j)=>j).sort(()=>Math.random()-.5);
      return `<div class="aqq" data-k="${esc(x.k)}"><p class="note" style="margin:0 0 4px">da aula <a href="#aula-${x.a.id}">${esc(x.a.t)}</a></p><p><b>${i+1}.</b> ${inl(x.q[0])}</p><div class="opts">${ord.map(j=>`<button class="opt ropt" data-o="${j}">${inl(x.q[1][j])}</button>`).join("")}</div></div>`;
    }).join("")}</div>`;
  }
  if(exs.length){
    h+=`<div class="aex"><h4><span class="abadge">Exercícios para refazer</span></h4><p class="note" style="margin:0 0 8px">Abra e resolva do zero, sem olhar a solução. Quando a verificação passar, a revisão conta.</p><div class="afaca">${exs.map(x=>`<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap"><span>${esc(x.a.t)} <small class="note">· ${esc(x.a.m.t)}</small></span><button class="btn run" data-rex="${x.a.id}">Refazer do zero</button></div>`).join("")}</div></div>`;
  }
  const fut={};for(const x of it){const d=RV[x.k].d;if(d>hoje)fut[d]=(fut[d]||0)+1}
  const ds=Object.keys(fut).sort();
  if(ds.length)h+=`<p class="note">Próximas revisões: ${ds.slice(0,8).map(d=>`${ddmm(d)} (${fut[d]})`).join(" · ")}${ds.length>8?" …":""}</p>`;
  const box=$("aula");box.innerHTML=h;box.style.setProperty("--c","var(--blue)");
  renderSide();
  if(location.hash!=="#revisar")history.replaceState(null,"","#revisar");
  if(scroll)box.scrollIntoView({block:"start"});
}

/* ---------- execução ---------- */
function partsFor(a,userCode,lang,check){
  const prep=prepOf(a);
  const p=[{k:"prelude",code:PRELUDE}];
  if(prep)p.push({k:"prep",code:prep});
  if(lang==="sql"){
    p.push({k:"user",code:`_mostrar(_db, ${JSON.stringify(userCode)})`});
    if(check)p.push({k:"check",code:`_comparar(_db, ${JSON.stringify(userCode)}, ${JSON.stringify(a.ex.sol)}, ${a.ex.ordem?"True":"False"})`});
  }else if(lang==="stl"){
    p.push({k:"stl",code:STL_PRE},{k:"user",code:`_rodar_painel(${JSON.stringify(userCode)})`});
    if(check)p.push({k:"check",code:a.ex.check});
  }else{
    p.push({k:"user",code:userCode});
    if(check)p.push({k:"check",code:a.ex.check});
  }
  return p;
}
const LOADMSG=()=>booted?"rodando…":"Carregando o Python no navegador (só na primeira vez, uns 10 a 20 segundos)…";
async function runBlock(i,btn){
  const b=BLK[i],term=btn.closest(".acode").querySelector(".term"),a=cur;
  term.hidden=false;term.className="term busy";term.textContent=LOADMSG();btn.disabled=true;
  const d=await runPy(partsFor(a,b.code,b.lang,false),()=>{term.textContent="rodando…"});
  if(cur!==a)return;
  btn.disabled=false;term.className="term";
  term.textContent=(d.out?d.out+"\n":"")+(d.ok?(d.out?"":"(rodou sem imprimir nada)"):"\n"+cleanErr(d,b.lang==="sql"));
  if(!d.ok)term.classList.add("err");
}
async function runEx(check){
  const a=cur,ed=$("aed"),out=$("aout"),res=$("ares");
  const code=ed.value;S.code[a.id]=code;saveS();
  ["arun","achk"].forEach(k=>$(k).disabled=true);
  out.hidden=false;out.className="term busy";out.textContent=LOADMSG();setMsg(res,"");
  const d=await runPy(partsFor(a,code,a.ex.mode,check),()=>{out.textContent="rodando…"});
  if(cur!==a)return;
  ["arun","achk"].forEach(k=>$(k).disabled=false);
  out.className="term";
  if(d.ok){
    out.textContent=d.out||"(rodou sem imprimir nada)";
    if(check){
      const first=!S.ok[a.id];S.ok[a.id]=1;saveS();acertou("ex|"+a.id);
      setMsg(res,"✓ Correto! "+(a.ex.parabens||"Exercício resolvido."),"good");
      if(first&&!document.querySelector("#aex .aok"))$("aex").querySelector("h4").insertAdjacentHTML("beforeend",`<span class="aok">✓ resolvido</span>`);
      if(first){topicToast(evalTopics(a));M.refreshLinks()}
    }
  }else if(d.stage==="check"){
    if(check)errou("ex|"+a.id);
    out.textContent=d.out||"(rodou sem imprimir nada)";
    setMsg(res,cleanErr(d),"bad");
  }else{
    out.textContent=(d.out?d.out+"\n\n":"")+cleanErr(d,a.ex.mode==="sql");out.classList.add("err");
    if(check)setMsg(res,"✗ O código deu erro antes de chegar na verificação. Leia a última linha do erro acima.","bad");
    if(check&&d.stage!=="boot"&&!/^Tempo esgotado|^Demorou/.test(d.err||""))errou("ex|"+a.id);
  }
}

/* ---------- eventos ---------- */
const box=$("aula");
box.addEventListener("click",e=>{
  const t=e.target.closest("button");if(!t)return;
  if(t.dataset.runb!==undefined){runBlock(+t.dataset.runb,t);return}
  /* Streamlit: o painel abre em streamlit.html (stlite), com o código do bloco e os arquivos da aula */
  if(t.dataset.stl!==undefined||t.id==="astl"){
    const codigo=t.id==="astl"?$("aed").value:BLK[+t.dataset.stl].code;
    try{localStorage.setItem("mapa-python-stlite",JSON.stringify({codigo,arquivos:cur.stl?.arquivos||{}}))}catch(_){}
    window.open("streamlit.html","_blank");return}
  if(t.dataset.copyb!==undefined){
    const txt=BLK[+t.dataset.copyb].code,ok=()=>{t.textContent="Copiado!";setTimeout(()=>t.textContent="Copiar",1500)};
    try{navigator.clipboard.writeText(txt).then(ok,()=>{t.textContent="Selecione e copie"})}catch(_){t.textContent="Selecione e copie"}
    return;
  }
  if(t.classList.contains("ropt")&&!t.disabled){
    const qd=t.closest(".aqq"),x=itemRev(qd.dataset.k),pk=+t.dataset.o;if(!x)return;
    qd.querySelectorAll(".opt").forEach(b=>{b.disabled=true;const o=+b.dataset.o;if(o===x.q[2])b.classList.add("ok");else if(o===pk)b.classList.add("bad")});
    qd.insertAdjacentHTML("beforeend",expl(x.q,pk));
    if(pk===x.q[2])acertou(x.k);else errou(x.k);
    return;
  }
  if(t.dataset.rex!==undefined){
    const a=BY[t.dataset.rex];open(a.id,false);$("aed").value=a.ex.start;$("aout").hidden=true;
    $("aex").scrollIntoView({block:"start"});return;
  }
  if(t.classList.contains("opt")&&!t.disabled){
    const qd=t.closest(".aqq"),qi=+qd.dataset.q,q=cur.q[qi],pk=+t.dataset.o;
    (S.quiz[cur.id]=S.quiz[cur.id]||{})[qi]=pk;saveS();
    qd.querySelectorAll(".opt").forEach((b,i)=>{b.disabled=true;if(i===q[2])b.classList.add("ok");else if(i===pk)b.classList.add("bad")});
    qd.insertAdjacentHTML("beforeend",expl(q,pk));
    if(pk!==q[2])errou(`q|${cur.id}|${qi}`);
    return;
  }
  switch(t.id){
    case "arun":runEx(false);break;
    case "achk":runEx(true);break;
    case "adica":$("axtra").innerHTML=`<div class="sqlnote"><b>Dica:</b> ${inl(cur.ex.dica||"Releia o enunciado e os exemplos da aula.")}</div>`;break;
    case "asol":
      if(!S.ok[cur.id]&&!confirm("Ver a solução agora? Tentar mais um pouco fixa melhor. Ok para mostrar."))break;
      $("axtra").innerHTML=`<div class="asolbox"><div class="bar"><span>solução</span><button class="btn" id="ausesol">Colocar no editor</button></div><pre><code>${hlOf(cur.ex.mode==="sql"?"sql":"py",cur.ex.sol)}</code></pre>${cur.ex.porque?`<p class="note">${inl(cur.ex.porque)}</p>`:""}</div>`;break;
    case "ausesol":$("aed").value=cur.ex.sol;S.code[cur.id]=cur.ex.sol;saveS();break;
    case "areset":if(confirm("Voltar o editor para o código inicial?")){$("aed").value=cur.ex.start;delete S.code[cur.id];saveS()}break;
    case "aprev":{const i=ALL.indexOf(cur);if(i>0)open(ALL[i-1].id,true);break}
    case "anext":{const i=ALL.indexOf(cur);if(i<ALL.length-1)open(ALL[i+1].id,true);break}
    case "adone":toggleDone();break;
    case "areg":M.addMin(cur.min,"Aula: "+cur.t);t.disabled=true;t.textContent=`✓ ${cur.min} min registrados hoje`;break;
  }
});
box.addEventListener("change",e=>{const f=e.target.dataset.f;if(f){if(e.target.checked)S.faca[f]=1;else delete S.faca[f];saveS();topicToast(evalTopics(cur));M.refreshLinks()}});
box.addEventListener("input",e=>{if(e.target.id==="aed"){S.code[cur.id]=e.target.value;clearTimeout(box._t);box._t=setTimeout(saveS,400)}});
box.addEventListener("keydown",e=>{
  const ed=e.target;if(ed.id!=="aed")return;
  if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();runEx(e.shiftKey);return}
  const s=ed.selectionStart,en=ed.selectionEnd,v=ed.value;
  if(e.key==="Tab"){
    e.preventDefault();
    const ls=v.lastIndexOf("\n",s-1)+1;
    if(s===en&&!e.shiftKey){ed.setRangeText("    ",s,en,"end")}
    else{
      const le=v.indexOf("\n",en-(en>s&&v[en-1]==="\n"?1:0));const end=le<0?v.length:le;
      const blk=v.slice(ls,end).split("\n").map(l=>e.shiftKey?l.replace(/^ {1,4}/,""):"    "+l).join("\n");
      ed.setRangeText(blk,ls,end,"select");
    }
    ed.dispatchEvent(new Event("input",{bubbles:true}));
  }else if(e.key==="Enter"&&!e.shiftKey){
    const ls=v.lastIndexOf("\n",s-1)+1,line=v.slice(ls,s),ind=line.match(/^ */)[0]+(/:\s*$/.test(line)?"    ":"");
    e.preventDefault();ed.setRangeText("\n"+ind,s,en,"end");ed.dispatchEvent(new Event("input",{bubbles:true}));
  }else if(e.key==="Backspace"&&s===en){
    const ls=v.lastIndexOf("\n",s-1)+1,line=v.slice(ls,s);
    if(line.length&&/^ +$/.test(line)&&line.length%4===0){e.preventDefault();ed.setRangeText("",s-4,s,"end");ed.dispatchEvent(new Event("input",{bubbles:true}))}
  }
});

const fullFaca=a=>(a.faca||[]).every((_,j)=>S.faca[`${a.id}-${j}`]);
const complete=a=>isDone(a.id)&&(!a.ex||S.ok[a.id])&&fullFaca(a);
/* um tópico da trilha é marcado quando todas as aulas ligadas a ele estão completas */
function evalTopics(a){
  const out=[];
  for(const c of a.tr||[]){
    if(ALL.filter(x=>(x.tr||[]).includes(c)).every(complete)&&M.markTopic(c))out.push(M.topicName(c));
  }
  return out;
}
function topicToast(names){
  if(!names.length)return;
  const el=document.createElement("div");el.className="adonebox";
  el.innerHTML=`<b>Tópico da trilha concluído:</b> ${names.map(t=>esc(t)).join(" · ")}`;
  $("adonemsg").appendChild(el);
}
function toggleDone(){
  const a=cur,msg=$("adonemsg"),b=$("adone");
  if(isDone(a.id)){delete S.done[a.id];saveS();b.textContent="Concluir aula";b.classList.remove("on");msg.innerHTML="";renderSide();M.refreshLinks();return}
  S.done[a.id]=new Date().toISOString().slice(0,10);saveS();
  b.textContent="✓ Aula concluída";b.classList.add("on");
  const marked=evalTopics(a);
  for(const s of a.st||[])M.markStation(s);
  const falta=[];
  if(a.ex&&!S.ok[a.id])falta.push("verificar o exercício");
  if(a.faca&&!fullFaca(a))falta.push("marcar o checklist “No seu PC”");
  const pend=falta.length&&(a.tr||[]).length?`<p class="note">Para este assunto contar na trilha, falta ${falta.join(" e ")}.</p>`:falta.length?`<p class="note">Ainda falta ${falta.join(" e ")}. Vale voltar nele.</p>`:"";
  const nx=ALL[ALL.indexOf(a)+1];
  msg.innerHTML=`<div class="adonebox"><b>Boa! Aula concluída.</b>${marked.length?`<p>Tópico da trilha marcado como feito: ${marked.map(t=>`<b>${esc(t)}</b>`).join(" · ")}</p>`:""}${pend}<div class="acts" style="margin:10px 0 0"><button class="btn" id="areg">+${a.min} min no registro de estudo de hoje</button>${nx?`<button class="btn run" data-goa="${nx.id}">Próxima aula: ${esc(short(nx.t))} →</button>`:""}</div></div>`;
  renderSide();M.refreshLinks();
}
document.addEventListener("click",e=>{
  const g=e.target.closest("[data-goa]");if(g){e.preventDefault();open(g.dataset.goa,true);return}
  const al=e.target.closest('a[href^="#aula-"]');if(al){const id=al.getAttribute("href").slice(6);if(BY[id]){e.preventDefault();open(id,false);$("aula").scrollIntoView({block:"start"})}return}
  const h=e.target.closest(".amh");if(h){const mi=+h.dataset.m;if(mOpen.has(mi))mOpen.delete(mi);else mOpen.add(mi);renderSide();return}
  const l=e.target.closest("#amods [data-a]");if(l){open(l.dataset.a,true)}
});
$("acont").addEventListener("click",()=>{const nx=nextUndone();if(nx)open(nx.id,true)});
$("arev").addEventListener("click",()=>openRev(true));
window.addEventListener("hashchange",()=>{
  if(location.hash==="#revisar"){if(cur)openRev(true);return}
  const m=location.hash.match(/^#aula-(.+)$/);if(m&&BY[m[1]]&&(!cur||cur.id!==m[1]))open(m[1],true);
});

/* ---------- usar sem internet ---------- */
/* O sw.js guarda no navegador tudo o que o site baixa. Este botão baixa de uma vez o Python e todos os pacotes
   que as aulas usam (importando cada um), para o site funcionar depois sem internet. Só com o site servido por
   HTTP(S): aberto direto do disco (file://), o navegador não usa service worker. */
const OFF="mapa-python-offline";
function importsDasAulas(){
  const fontes=[];
  for(const m of MODS){
    if(m.prep)fontes.push(m.prep);
    for(const a of m.aulas){
      if(a.prep)fontes.push(a.prep);
      if(a.ex)fontes.push(a.ex.sol,a.ex.start);
      for(const b of String(a.body).matchAll(/^~~~(py|stl)\n([\s\S]*?)^~~~/gm))fontes.push(b[2]);   /* só o que roda aqui (não o ~~~pyx) */
    }
  }
  const mods=new Set();
  for(const f of fontes)for(const m of String(f).matchAll(/^[ \t]*(?:import[ \t]+([A-Za-z]\w*)|from[ \t]+([A-Za-z]\w*)[\w.]*[ \t]+import\b)/gm))mods.add(m[1]||m[2]);
  return [...mods].sort();
}
/* os painéis do Streamlit das aulas (blocos ~~~stl e a solução dos exercícios de painel), com os arquivos de cada aula */
function paineisDasAulas(){
  const ps=[];
  for(const m of MODS)for(const a of m.aulas){
    const arquivos=a.stl?.arquivos||{};
    for(const b of String(a.body).matchAll(/^~~~stl\n([\s\S]*?)^~~~/gm))ps.push({codigo:b[1],arquivos});
    if(a.ex?.mode==="stl")ps.push({codigo:a.ex.sol,arquivos});
  }
  return ps;
}
/* O "▶ Abrir o painel" usa outro Python (o do stlite) e baixa a tela do Streamlit aos pedaços, conforme os
   elementos aparecem (tabela, gráfico...). Para guardar tudo, cada painel das aulas abre uma vez num iframe
   fora da tela (streamlit.html?preparar=N), que avisa quando o painel terminou de desenhar. */
function guardarPainel(i){
  return new Promise(ok=>{
    const f=document.createElement("iframe");
    f.style.cssText="position:fixed;left:-12000px;top:0;width:1200px;height:900px;border:0";
    f.setAttribute("aria-hidden","true");f.tabIndex=-1;
    const fim=r=>{clearTimeout(t);removeEventListener("message",ouve);f.remove();ok(r)};
    const ouve=e=>{if(e.source===f.contentWindow&&e.data&&e.data.stlitePronto===i)fim(e.data.ok?"":e.data.erro||"erro")};
    const t=setTimeout(()=>fim("demorou mais de 4 minutos"),240000);
    addEventListener("message",ouve);
    f.src="streamlit.html?preparar="+i;document.body.append(f);
  });
}
function renderOff(){
  const b=$("aoff");if(!b)return;
  const http=location.protocol.startsWith("http");
  b.hidden=!("serviceWorker" in navigator)&&http;
  const q=localStorage.getItem(OFF);
  b.disabled=false;
  b.textContent=!http?"⤓ Usar sem internet?":q?`✓ Pronto para usar sem internet (${ddmm(q)}) · atualizar`:"⤓ Preparar para usar sem internet";
}
async function prepararOff(){
  const b=$("aoff"),msg=$("aoffmsg");
  /* aberto direto do disco, o navegador não deixa o site guardar nada: explica como servir a pasta */
  if(!location.protocol.startsWith("http")){
    msg.innerHTML=`Aberto direto do disco (file://), o navegador não deixa o site guardar o Python. Duas saídas: <b>use o site publicado</b> (<a href="https://viniciuscapeto.github.io/mapa-python/" target="_blank" rel="noopener">viniciuscapeto.github.io/mapa-python</a>) e clique neste botão lá; ou <b>sirva esta pasta</b> no seu PC: no terminal, dentro da pasta do site, rode <code>py -m http.server 8000</code> (no Mac e no Linux, <code>python3 -m http.server 8000</code>), abra <a href="http://localhost:8000/" target="_blank" rel="noopener">http://localhost:8000</a> e clique neste botão lá.`;
    msg.hidden=!msg.hidden;return}
  if(!confirm("Baixar agora o Python do navegador, todos os pacotes das aulas e os painéis do Streamlit (uns 120 MB, uma vez só)? Depois, as aulas funcionam sem internet neste navegador."))return;
  b.disabled=true;b.textContent="⤓ Baixando o Python e os pacotes… (alguns minutos)";msg.hidden=true;
  const mods=importsDasAulas();
  const code=mods.map(m=>`try:\n    import ${m}\nexcept Exception:\n    pass`).join("\n")+`\nprint("ok")`;
  const d=await runPy([{k:"prep",code}],null,{carga:900000,exec:120000});
  if(!d.ok){msg.textContent="Não terminou: "+cleanErr(d).trim().split("\n").pop()+" Tente de novo com internet.";msg.hidden=false;renderOff();return}
  const ps=paineisDasAulas();let falhou="";
  try{localStorage.setItem("mapa-python-stlite-preparar",JSON.stringify(ps))}catch(_){}
  for(let i=0;i<ps.length&&!falhou;i++){
    b.textContent=`⤓ Guardando os painéis do Streamlit (${i+1} de ${ps.length})…`;
    falhou=await guardarPainel(i);
  }
  try{localStorage.removeItem("mapa-python-stlite-preparar")}catch(_){}
  if(falhou){msg.textContent=`O Python e ${mods.length} bibliotecas ficaram guardados, mas os painéis do Streamlit não terminaram (${falhou}). Tente de novo com internet.`;msg.hidden=false;renderOff();return}
  try{localStorage.setItem(OFF,dia())}catch(_){}
  msg.textContent=`Pronto: o Python, ${mods.length} bibliotecas e os ${ps.length} painéis do Streamlit ficaram guardados neste navegador.`;
  msg.hidden=false;renderOff();
}
if($("aoff")){$("aoff").addEventListener("click",prepararOff);renderOff()}

/* links para as aulas a partir do mapa e da trilha */
window.AULAS_API={
  forStation:s=>ALL.find(a=>(a.st||[]).includes(s)),
  forTopic:c=>ALL.filter(a=>(a.tr||[]).includes(c)),
  isDone,
  count:ALL.length
};
M.refreshLinks();
if($("naulas"))$("naulas").textContent=ALL.length;

const hm=location.hash.match(/^#aula-(.+)$/);
const first=(hm&&BY[hm[1]]?hm[1]:null)||(S.last&&BY[S.last]?S.last:null)||ALL[0]&&ALL[0].id;
renderRev();
if(location.hash==="#revisar"){openRev(false);setTimeout(()=>$("aula").scrollIntoView(),0)}
else if(first){open(first,false,!hm);if(hm)setTimeout(()=>$("aula").scrollIntoView(),0)}
})();
