/* Mapa do Python: aplicação (mapa, laboratório, roteiro, carreira, quiz e glossário).
   Os dados das estações estão em js/dados.js; as aulas em aulas/, com o motor em aulas/motor.js. */
{

const LV={1:"Comece aqui",2:"Intermediário",3:"Avançado"};
const ORDER=["python",...LINES.flatMap(l=>l.st.map(s=>s[0]))];
const lineOf=id=>LINES.find(l=>l.st.some(s=>s[0]===id));
const colorOf=id=>{const l=lineOf(id);return l?`var(--${l.k})`:"var(--ink)"};
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const norm=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const $=id=>document.getElementById(id);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(_){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}};
const pill=id=>`<button class="pill" data-go="${esc(id)}" style="--c:${colorOf(id)}">${esc(id)}</button>`;
const svg=$("map"),wrap=$("mapwrap");
let sel="pandas",filt=null,qhits=null,drawn=false,trains=[],tab="ex";
const studied=new Set(load("mapa-python-estudadas",[]));

const KW=/^(import|from|as|def|return|for|in|if|else|elif|with|class|True|False|None|lambda|and|or|not|print|try|except|finally|raise|while|break|continue|is|pass|async|await|yield)$/;
function hl(code){
  const re=/(#[^\n]*)|("""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(@[\w.]+)|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)\b(?=\s*\()|\b([A-Za-z_]\w*)\b/g;
  let o="",i=0,m;
  while((m=re.exec(code))){
    o+=esc(code.slice(i,m.index));i=re.lastIndex;
    if(m[1])o+=`<i class="c">${esc(m[1])}</i>`;
    else if(m[2])o+=`<i class="s">${esc(m[2])}</i>`;
    else if(m[3])o+=`<i class="d">${esc(m[3])}</i>`;
    else if(m[4])o+=`<i class="n">${m[4]}</i>`;
    else if(m[5])o+=KW.test(m[5])?`<i class="k">${m[5]}</i>`:`<i class="f">${m[5]}</i>`;
    else o+=KW.test(m[6])?`<i class="k">${m[6]}</i>`:m[6];
  }
  return o+esc(code.slice(i));
}
const SQLK=/^(SELECT|TOP|FROM|WHERE|AND|GROUP|BY|ORDER|DESC|ASC|AS|SUM|AVG|COUNT|MAX)$/;
function sqlhl(s){
  return esc(s).replace(/('[^']*')|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]+)\b/g,(m,str,num,w)=>str?`<i class="s">${str}</i>`:num?`<i class="n">${num}</i>`:SQLK.test(w)?`<i class="k">${w}</i>`:w);
}

/* terminal que "digita" a saída */
function typeOut(el,full){
  const my=el._run=(el._run||0)+1;
  if(reduce){el.textContent=full;return}
  let i=0;
  (function st(){
    if(el._run!==my)return;
    i+=Math.max(2,Math.round(full.length/70));
    el.textContent=full.slice(0,i);
    if(i<full.length)setTimeout(st,18);
  })();
}

/* ---------- mapa ---------- */
function label(side,x,y){
  if(side==="n")return[x,y-25,"middle"];
  if(side==="s")return[x,y+37,"middle"];
  if(side==="e")return[x+24,y+5,"start"];
  return[x-24,y+5,"end"];
}

function draw(){
  const W=Math.max(wrap.clientWidth,760),H=Math.round(W*.56),ux=W/20,uy=H/12;
  svg.setAttribute("width",W);svg.setAttribute("height",H);svg.setAttribute("viewBox",`0 0 ${W} ${H}`);
  const hx=10*ux,hy=6*uy;
  let s="";
  LINES.forEach(l=>{
    const pts=[[hx,hy],...l.st.map(t=>[t[1]*ux,t[2]*uy])];
    s+=`<path class="ln" data-l="${l.k}" d="M${pts.map(p=>p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" L")}" stroke="var(--${l.k})"${l.future?' stroke-dasharray="1 16"':""}/>`;
  });
  s+=`<g id="trains"></g>`;
  let n=0;
  LINES.forEach(l=>l.st.forEach(t=>{
    const x=t[1]*ux,y=t[2]*uy,[lx,ly,a]=label(t[3],x,y);
    s+=`<g class="st" data-id="${esc(t[0])}" data-l="${l.k}" tabindex="0" role="button" aria-label="${esc(t[0])}" style="--c:var(--${l.k});animation-delay:${(0.5+n++*0.04).toFixed(2)}s"><circle class="ring" cx="${x}" cy="${y}" r="12"/><circle class="dot" cx="${x}" cy="${y}" r="9"/><path class="ck" d="M${x-4} ${y} l3 3 l5 -6"/><text x="${lx}" y="${ly}" text-anchor="${a}">${esc(t[0])}</text></g>`;
  }));
  s+=`<g class="st hub" data-id="python" tabindex="0" role="button" aria-label="Python, estação central"><circle cx="${hx}" cy="${hy}" r="34"/><text x="${hx}" y="${hy+5}" text-anchor="middle">Python</text></g>`;
  svg.innerHTML=s;
  const paths=[...svg.querySelectorAll(".ln")];
  if(!drawn&&!reduce){
    paths.forEach((p,i)=>{
      if(p.dataset.l==="grey")return;
      const L=p.getTotalLength();
      p.style.strokeDasharray=L;p.style.strokeDashoffset=L;
      p.getBoundingClientRect();
      p.style.transition=`stroke-dashoffset 1.4s cubic-bezier(.6,0,.2,1) ${i*0.12}s`;
      p.style.strokeDashoffset=0;
    });
  } else svg.classList.remove("intro");
  drawn=true;
  const tg=svg.querySelector("#trains");
  trains=paths.map((p,i)=>{
    const el=document.createElementNS("http://www.w3.org/2000/svg","g");
    el.innerHTML=`<rect x="-14" y="-6" width="28" height="12" rx="6" fill="#fff" stroke="var(--${p.dataset.l})" stroke-width="3"/>`;
    tg.appendChild(el);
    return{p,el,k:p.dataset.l,L:p.getTotalLength(),t:(i*0.23)%1,d:1,wait:0};
  });
  place();
  mark();
}

const lineDim=k=>(filt&&filt!==k)||(qhits&&!LINES.find(l=>l.k===k).st.some(s=>qhits.has(s[0])));
function place(){
  trains.forEach(tr=>{
    const at=tr.t*tr.L,a=tr.p.getPointAtLength(at),b=tr.p.getPointAtLength(Math.min(tr.L,at+2)),c=tr.p.getPointAtLength(Math.max(0,at-2));
    const ang=Math.atan2(b.y-c.y,b.x-c.x)*180/Math.PI;
    tr.el.setAttribute("transform",`translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
    tr.el.style.opacity=lineDim(tr.k)?.1:1;
  });
}

let last=0;
function tick(ts){
  const dt=Math.min(60,ts-(last||ts))/1000;last=ts;
  trains.forEach(tr=>{
    if(tr.wait>0){tr.wait-=dt;return}
    tr.t+=tr.d*dt*80/tr.L;
    if(tr.t>=1){tr.t=1;tr.d=-1;tr.wait=.8}
    if(tr.t<=0){tr.t=0;tr.d=1;tr.wait=1.2}
  });
  place();
  requestAnimationFrame(tick);
}

function mark(){
  svg.querySelectorAll(".st").forEach(g=>{
    const id=g.dataset.id,hub=g.classList.contains("hub");
    g.classList.toggle("on",id===sel);
    g.classList.toggle("done",studied.has(id));
    g.classList.toggle("dim",!hub&&((!!filt&&g.dataset.l!==filt)||(!!qhits&&!qhits.has(id))));
  });
  svg.querySelectorAll(".ln").forEach(p=>p.classList.toggle("dim",!!lineDim(p.dataset.l)));
  document.querySelectorAll(".chip").forEach(c=>c.setAttribute("aria-pressed",String((c.dataset.k||null)===filt)));
  const n=studied.size;
  $("scount").textContent=`${n} de ${ORDER.length} estações estudadas`;
  $("sbar").style.width=`${n/ORDER.length*100}%`;
}

function run(){
  const info=INFO[sel];
  typeOut($("term"),`$ ${info.cmd||"python "+(info.fname||"exemplo.py")}\n${info.out}`);
}

function setTab(t){
  tab=t;
  $("stabs").querySelectorAll("button").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.t===t)));
  $("pex").hidden=t!=="ex";$("pfn").hidden=t!=="fn";$("ptr").hidden=t!=="tr";
  if(t==="ex")run();
}

function updStudy(){
  const on=studied.has(sel),b=$("sstudy");
  b.textContent=on?"✓ Estudada":"Marcar como estudada";
  b.classList.toggle("on",on);
}

function updAula(){
  const b=$("saula"),a=window.AULAS_API&&AULAS_API.forStation(sel);
  b.hidden=!a;if(!a)return;
  b.href="#aula-"+a.id;b.textContent=(AULAS_API.isDone(a.id)?"✓ ":"▶ ")+"Aula: "+a.t;
}
function select(id,scroll){
  sel=id;
  const info=INFO[id],l=lineOf(id);
  const p=$("panel");p.style.setProperty("--c",colorOf(id));
  $("stag").textContent=l?`Linha ${l.n} · ${l.name}`:"Estação central";
  $("sname").innerHTML=`${esc(id)}<span class="lv">${esc(LV[info.lv])}</span>`;
  $("sdesc").textContent=info.d;
  $("suse").textContent=info.u;
  $("savoid").textContent=info.e;
  $("spip").textContent=info.pip.startsWith("(")||id==="python"?info.pip:`pip install ${info.pip}`;
  $("copy").textContent="Copiar";
  $("srel").innerHTML=`<small>Combina com</small>`+info.rel.map(pill).join("");
  $("sdoc").href=info.doc;
  $("fname").textContent=info.fname||(id==="python"?"terminal":"exemplo.py");
  $("scode").innerHTML=hl(info.code);
  $("pfn").innerHTML=info.fn.map((f,i)=>`<li style="animation-delay:${i*0.04}s"><code>${hl(f[0])}</code><span>${esc(f[1])}</span></li>`).join("");
  $("ptr").innerHTML=info.tr.map((t,i)=>`<li style="animation-delay:${i*0.05}s"><span style="color:inherit;font-size:inherit">${esc(t)}</span></li>`).join("");
  const left=$("pleft");left.classList.remove("fresh");void left.offsetWidth;left.classList.add("fresh");
  updStudy();mark();updAula();
  if(tab==="ex")run();
  if(scroll==="force"||(scroll&&p.getBoundingClientRect().top>innerHeight*.8))p.scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"});
}

function step(dir){
  const list=ORDER.filter(id=>(!filt||lineOf(id)?.k===filt)&&(!qhits||qhits.has(id)));
  const use=list.length?list:ORDER;
  let i=use.indexOf(sel);
  i=i<0?0:(i+dir+use.length)%use.length;
  select(use[i]);
}

$("chips").innerHTML=`<button class="chip all" data-k="" style="--c:var(--ink)">Todas as linhas</button>`+LINES.map(l=>`<button class="chip" data-k="${l.k}" style="--c:var(--${l.k})"><i>${l.n}</i>${esc(l.name)}</button>`).join("");
$("chips").addEventListener("click",e=>{
  const b=e.target.closest(".chip");if(!b)return;
  const k=b.dataset.k||null;
  filt=filt===k?null:k;
  if(filt&&lineOf(sel)?.k!==filt)select(LINES.find(l=>l.k===filt).st[0][0]);else mark();
  place();
});
svg.addEventListener("click",e=>{const g=e.target.closest(".st");if(g)select(g.dataset.id,true)});
svg.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){const g=e.target.closest(".st");if(g){e.preventDefault();select(g.dataset.id,true)}}});
document.addEventListener("keydown",e=>{
  if(e.target.closest("input,textarea,select"))return;
  if(e.key==="ArrowRight"){step(1)}else if(e.key==="ArrowLeft"){step(-1)}
});
document.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b)select(b.dataset.go,"force")});
$("prev").addEventListener("click",()=>step(-1));
$("next").addEventListener("click",()=>step(1));
$("run").addEventListener("click",run);
$("stabs").addEventListener("click",e=>{const b=e.target.closest("button");if(b)setTab(b.dataset.t)});
$("sstudy").addEventListener("click",()=>{
  if(studied.has(sel))studied.delete(sel);else studied.add(sel);
  save("mapa-python-estudadas",[...studied]);
  updStudy();mark();
});
$("copy").addEventListener("click",()=>{
  const b=$("copy"),t=$("spip").textContent;
  try{navigator.clipboard.writeText(t).then(()=>b.textContent="Copiado!",()=>b.textContent="Selecione e copie")}catch(_){b.textContent="Selecione e copie"}
});

/* busca */
const q=$("q");
q.addEventListener("input",()=>{
  const v=norm(q.value.trim());
  if(!v){qhits=null;$("qres").innerHTML=""}
  else{
    qhits=new Set(ORDER.filter(id=>norm(`${id} ${INFO[id].tags} ${INFO[id].d}`).includes(v)));
    $("qres").innerHTML=qhits.size?[...qhits].map(pill).join(""):`<span class="none">Nenhuma estação com "${esc(q.value.trim())}". Tente outra palavra.</span>`;
  }
  mark();place();
});
q.addEventListener("keydown",e=>{if(e.key==="Enter"&&qhits&&qhits.size){e.preventDefault();select([...qhits][0],"force")}});

const ro=new ResizeObserver(()=>draw());ro.observe(wrap);
select("pandas");
if(!reduce)requestAnimationFrame(tick);

/* ---------- qual biblioteca eu uso? ---------- */
const GOALS=[
 ["Ler e gerar planilhas Excel",["pandas","openpyxl"],"pd.read_excel e df.to_excel resolvem a maioria dos casos (o pandas usa o openpyxl por baixo). Chame o openpyxl direto quando precisar de formatação, várias abas ou preencher um modelo pronto."],
 ["Consultar o SQL Server",["pyodbc","SQLAlchemy","pandas"],"O pyodbc é o driver. Crie um engine do SQLAlchemy em cima dele e use pd.read_sql para receber a consulta já como tabela."],
 ["Consultar o Oracle",["oracledb","SQLAlchemy","pandas"],"Mesmo caminho do SQL Server, trocando o driver. Banco 10g ou 11g precisa do modo thick (oracledb.init_oracle_client)."],
 ["Comparar dados de dois bancos",["SQLAlchemy","pandas"],"Leia as duas consultas em DataFrames e use a.merge(b, on=chave, how=\"outer\", indicator=True): a coluna _merge mostra o que só existe de um lado."],
 ["Ler e-mails e anexos do Outlook",["pywin32","pathlib"],"O pywin32 abre o Outlook clássico, percorre a pasta e salva os anexos; o pathlib organiza os arquivos salvos."],
 ["Rodar todo dia sozinho",["logging","APScheduler"],"Para um script diário, o Agendador de Tarefas do Windows chamando o Python da .venv é o mais robusto. O APScheduler serve quando o agendamento vive dentro de um programa que já fica rodando. Nos dois casos, logging é obrigatório."],
 ["Mandar relatório por e-mail",["pandas","Jinja2","pywin32"],"O pandas prepara os dados, o Jinja2 monta o HTML e o pywin32 envia pelo Outlook (ou o smtplib, que já vem com o Python, se houver servidor SMTP liberado)."],
 ["Fazer um gráfico",["pandas","matplotlib"],"df.plot() já desenha com o matplotlib. Para salvar em PNG use fig.savefig; para gráfico interativo num painel, Streamlit."],
 ["Painel para o gestor",["SQLAlchemy","pandas","Streamlit"],"Consulta com cache (st.cache_data), filtros na lateral e st.dataframe/st.metric. Fica pronto numa tarde."],
 ["Expor dados para outro sistema",["SQLAlchemy","FastAPI"],"FastAPI com o pool de conexões do SQLAlchemy. A documentação automática em /docs vira o contrato com o outro time."],
 ["Arquivo enorme (vários GB)",["polars","trino","pyiceberg"],"O polars com scan_csv/scan_parquet lê só o necessário. Se o dado já está no lake, consulte pelo Trino ou leia com o pyiceberg filtrando colunas."],
 ["Prever o crescimento do banco",["pandas","statsmodels","scikit-learn"],"Monte a série diária de tamanho com o pandas; o statsmodels (ExponentialSmoothing) projeta a tendência; o scikit-learn entra quando houver várias variáveis."],
 ["Resumir logs com IA",["pathlib","anthropic"],"O pathlib acha os logs do dia e o SDK anthropic manda o texto ao Claude, que devolve um resumo ou um JSON com os erros."]
];
$("goals").innerHTML=GOALS.map((g,i)=>`<button class="goal" data-g="${i}" aria-pressed="false"><i>${g[1].map(id=>`<b style="--c:${colorOf(id)}"></b>`).join("")}</i>${esc(g[0])}</button>`).join("");
$("goals").addEventListener("click",e=>{
  const b=e.target.closest(".goal");if(!b)return;
  const g=GOALS[b.dataset.g],on=b.getAttribute("aria-pressed")==="true";
  document.querySelectorAll(".goal").forEach(x=>x.setAttribute("aria-pressed","false"));
  if(on){$("gout").innerHTML="";return}
  b.setAttribute("aria-pressed","true");
  const out=$("gout");out.innerHTML="";void out.offsetWidth;
  out.innerHTML=`<h3>${esc(g[0])}</h3><div class="gpath">${g[1].map(pill).join(`<span class="arr">→</span>`)}</div><p>${esc(g[2])}</p>`;
});

/* ---------- fundamentos ---------- */
const CONC=[
 ["Tipos e o None","<b>Tipos de coluna:</b> VARCHAR vira str, INT vira int, DECIMAL/FLOAT vira float, BIT vira bool e o NULL vira None.",`banco = "ERP_PROD"      # str
tamanho = 238.4          # float
tabelas = 412            # int
online = True            # bool
dono = None              # o NULL do Python

print(type(tamanho), dono is None)`,`<class 'float'> True`],
 ["Listas e dicionários","<b>Uma lista é como uma coluna</b> e um dicionário é como uma linha (coluna → valor). Uma lista de dicionários é uma tabela.",`bancos = ["ERP_PROD", "RH_PROD", "BI_STAGE"]   # lista
linha = {"banco": "ERP_PROD", "gb": 238.4}      # dicionário

bancos.append("PORTAL")
print(len(bancos), linha["gb"])`,`4 238.4`],
 ["f-strings","<b>Como CONCAT e FORMAT</b>, mas direto no texto. Nunca use para montar SQL com valores: aí são parâmetros.",`banco, gb = "ERP_PROD", 238.4567

print(f"{banco}: {gb:.1f} GB")
print(f"{banco:<10}|{gb:>8.2f}")`,`ERP_PROD: 238.5 GB
ERP_PROD  |  238.46`],
 ["if e for","<b>if/elif/else é o CASE WHEN</b> e o for percorre item por item, como um cursor. A indentação de 4 espaços é o BEGIN/END do Python.",`tamanhos = {"ERP_PROD": 238.4, "PORTAL": 41.9, "BI_STAGE": 78.2}

for banco, gb in tamanhos.items():
    if gb > 100:
        print(banco, "grande")
    elif gb > 50:
        print(banco, "médio")
    else:
        print(banco, "pequeno")`,`ERP_PROD grande
PORTAL pequeno
BI_STAGE médio`],
 ["Compreensões","<b>Um SELECT ... WHERE em uma linha:</b> monta uma lista ou um dicionário novo filtrando e transformando outro.",`tamanhos = {"ERP_PROD": 238.4, "PORTAL": 41.9, "BI_STAGE": 78.2}

grandes = [b for b, gb in tamanhos.items() if gb > 50]
em_mb = {b: gb * 1024 for b, gb in tamanhos.items()}

print(grandes)
print(em_mb["PORTAL"])`,`['ERP_PROD', 'BI_STAGE']
42905.6`],
 ["Funções","<b>Como uma function ou procedure:</b> parâmetros, valor padrão e retorno. A docstring é a documentação.",`def status_backup(horas, limite=26):
    """Classifica a idade do último backup."""
    if horas is None:
        return "nunca"
    return "ok" if horas <= limite else "atrasado"

print(status_backup(12), status_backup(40), status_backup(None))
print(status_backup(30, limite=48))`,`ok atrasado nunca
ok`],
 ["try / except","<b>BEGIN TRY ... BEGIN CATCH:</b> o except trata o erro e o finally roda sempre, dando certo ou não.",`try:
    gb = float("3,14")
except ValueError as erro:
    print("valor inválido:", erro)
    gb = float("3,14".replace(",", "."))
finally:
    print("gb =", gb)`,`valor inválido: could not convert string to float: '3,14'
gb = 3.14`],
 ["with","<b>Fecha sozinho</b> o arquivo, o cursor ou a conexão, mesmo se der erro. Com engine.begin() do SQLAlchemy vira uma transação: COMMIT no fim, ROLLBACK no erro.",`from pathlib import Path

with open("relatorio.txt", "w", encoding="utf-8") as f:
    f.write("backup ok\\n")

# aqui o arquivo já foi fechado
print(Path("relatorio.txt").read_text(encoding="utf-8"))`,`backup ok`],
 ["Módulos e import","<b>Reaproveitar código</b> entre scripts, como uma function usada em várias procedures: separe em arquivos e importe com from util import gb.",`# arquivo util.py
def gb(bytes_):
    return round(bytes_ / 1024**3, 2)

if __name__ == "__main__":
    # só roda quando você executa: python util.py
    print(gb(3_371_000_000))`,`3.14`],
 ["Datas","<b>timedelta é o DATEADD</b>, subtrair datas é o DATEDIFF e strftime é o FORMAT/CONVERT.",`from datetime import datetime, timedelta

ultimo = datetime(2026, 12, 1, 22, 30)
agora = datetime(2026, 12, 2, 7, 0)

horas = (agora - ultimo).total_seconds() / 3600
print(f"{horas:.1f} h desde o backup")
print((agora - timedelta(days=7)).strftime("%d/%m/%Y"))`,`8.5 h desde o backup
25/11/2026`]
];
let ci=0;
$("clist").innerHTML=CONC.map((c,i)=>`<button role="tab" data-c="${i}" aria-selected="${i===0}"><b>${String(i+1).padStart(2,"0")}</b>${esc(c[0])}</button>`).join("");
function showConc(i,runIt){
  ci=i;const c=CONC[i];
  $("clist").querySelectorAll("button").forEach(b=>b.setAttribute("aria-selected",String(+b.dataset.c===i)));
  const n=$("cnote");n.innerHTML=c[1];n.style.animation="none";void n.offsetWidth;n.style.animation="";
  $("ccode").innerHTML=hl(c[2]);
  if(runIt)typeOut($("cterm"),`$ python conceito.py\n${c[3]}`);else{$("cterm")._run=($("cterm")._run||0)+1;$("cterm").textContent=`$ python conceito.py\n${c[3]}`}
}
$("clist").addEventListener("click",e=>{const b=e.target.closest("button");if(b)showConc(+b.dataset.c,true)});
$("crun").addEventListener("click",()=>showConc(ci,true));
showConc(0,false);

/* ---------- laboratório ---------- */
const DATA=[
 ["SRVSQL01","ERP_PROD","SQL Server",238.4,"ok"],["SRVSQL01","RH_PROD","SQL Server",96.1,"ok"],["SRVSQL01","BI_STAGE","SQL Server",78.2,"falhou"],
 ["SRVSQL02","PORTAL","SQL Server",41.9,"ok"],["SRVSQL02","LOGS_APP","SQL Server",156.4,"ok"],
 ["SRVORA01","ProcomEAF","Oracle",1.65,"ok"],["SRVORA01","ProcomLF","Oracle",2.48,"ok"],["SRVORA01","ProcomRHF","Oracle",3.14,"falhou"],
 ["SRVORA02","ProcomLAB","Oracle",0.51,"ok"],["SRVORA02","ProcomRM","Oracle",1.22,"ok"]
].map(r=>({servidor:r[0],banco:r[1],motor:r[2],gb:r[3],backup:r[4]}));
const CTRL=[
 ["motor","WHERE motor",[["","Todos"],["SQL Server","SQL Server"],["Oracle","Oracle"]]],
 ["bk","WHERE backup",[["","Todos"],["ok","ok"],["falhou","falhou"]]],
 ["min","WHERE gb >=",[[0,"0"],[1,"1"],[50,"50"],[100,"100"]]],
 ["grp","GROUP BY",[["","nenhum"],["servidor","servidor"],["motor","motor"]]],
 ["agg","agregação",[["sum","SUM"],["mean","AVG"],["count","COUNT"],["max","MAX"]]],
 ["ord","ORDER BY",[["desc","gb ↓"],["asc","gb ↑"],["nome","nome"]]],
 ["lim","TOP",[[0,"todos"],[3,"3"],[5,"5"]]]
];
const L={motor:"",bk:"",min:0,grp:"",agg:"sum",ord:"desc",lim:0};
$("ctrl").innerHTML=CTRL.map(c=>`<div data-k="${c[0]}"><div class="lbl">${esc(c[1])}</div><div class="seg">${c[2].map(o=>`<button data-v="${esc(o[0])}" aria-pressed="false">${esc(o[1])}</button>`).join("")}</div></div>`).join("");
$("ctrl").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  const k=b.closest("[data-k]").dataset.k,v=b.dataset.v;
  L[k]=typeof L[k]==="number"?+v:v;
  lab();
});
function lab(){
  $("ctrl").querySelectorAll("[data-k]").forEach(d=>d.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(String(L[d.dataset.k])===b.dataset.v))));
  $("ctrl").querySelector('[data-k="agg"]').style.opacity=L.grp?1:.4;
  let rows=DATA.filter(r=>(!L.motor||r.motor===L.motor)&&(!L.bk||r.backup===L.bk)&&r.gb>=L.min);
  const val=L.agg==="count"?"qtd":"gb";
  let cols;
  if(L.grp){
    const m=new Map();
    rows.forEach(r=>{if(!m.has(r[L.grp]))m.set(r[L.grp],[]);m.get(r[L.grp]).push(r.gb)});
    rows=[...m].map(([k,a])=>({[L.grp]:k,[val]:L.agg==="sum"?a.reduce((x,y)=>x+y,0):L.agg==="mean"?a.reduce((x,y)=>x+y,0)/a.length:L.agg==="count"?a.length:Math.max(...a)}));
    cols=[L.grp,val];
  } else cols=["servidor","banco","motor","gb","backup"];
  const ordcol=L.ord==="nome"?(L.grp||"banco"):(L.grp?val:"gb");
  rows.sort((a,b)=>{const x=a[ordcol],y=b[ordcol];const c=typeof x==="number"?x-y:String(x).localeCompare(String(y));return L.ord==="desc"?-c:c});
  if(L.lim)rows=rows.slice(0,L.lim);
  /* SQL */
  const w=[];
  if(L.motor)w.push(`motor = '${L.motor}'`);
  if(L.bk)w.push(`backup = '${L.bk}'`);
  if(L.min)w.push(`gb >= ${L.min}`);
  const AG={sum:"SUM",mean:"AVG",count:"COUNT",max:"MAX"};
  const selc=L.grp?`${L.grp}, ${AG[L.agg]}(${L.agg==="count"?"*":"gb"}) AS ${val}`:"*";
  const dir=L.ord==="desc"?" DESC":"";
  let sql=`SELECT ${L.lim?`TOP ${L.lim} `:""}${selc}\nFROM bancos`;
  if(w.length)sql+=`\nWHERE ${w.join("\n  AND ")}`;
  if(L.grp)sql+=`\nGROUP BY ${L.grp}`;
  sql+=`\nORDER BY ${ordcol}${dir}`;
  $("lsql").innerHTML=sqlhl(sql);
  /* pandas */
  const c=[];
  if(L.motor)c.push(`df.motor == "${L.motor}"`);
  if(L.bk)c.push(`df.backup == "${L.bk}"`);
  if(L.min)c.push(`df.gb >= ${L.min}`);
  const pd=[];
  pd.push(c.length===0?`r = df`:c.length===1?`r = df[${c[0]}]`:`r = df[${c.map(x=>`(${x})`).join("\n       & ")}]`);
  if(L.grp)pd.push(`r = r.groupby("${L.grp}", as_index=False).agg(\n    ${val}=("${L.agg==="count"?"banco":"gb"}", "${L.agg==="count"?"count":L.agg}"))`);
  pd.push(`r = r.sort_values("${ordcol}"${L.ord==="desc"?", ascending=False":""})`);
  if(L.lim)pd.push(`r = r.head(${L.lim})`);
  pd.push(`print(r)`);
  $("lpd").innerHTML=hl(pd.join("\n"));
  /* PySpark */
  const sc=[];
  if(L.motor)sc.push(`F.col("motor") == "${L.motor}"`);
  if(L.bk)sc.push(`F.col("backup") == "${L.bk}"`);
  if(L.min)sc.push(`F.col("gb") >= ${L.min}`);
  const sp=[`from pyspark.sql import functions as F`,``];
  sp.push(sc.length===0?`r = df`:sc.length===1?`r = df.filter(${sc[0]})`:`r = df.filter(${sc.map(x=>`(${x})`).join("\n             & ")})`);
  const SAG={sum:`F.sum("gb")`,mean:`F.avg("gb")`,count:`F.count("*")`,max:`F.max("gb")`};
  if(L.grp)sp.push(`r = r.groupBy("${L.grp}").agg(\n    ${SAG[L.agg]}.alias("${val}"))`);
  sp.push(L.ord==="desc"?`r = r.orderBy(F.col("${ordcol}").desc())`:`r = r.orderBy("${ordcol}")`);
  if(L.lim)sp.push(`r = r.limit(${L.lim})`);
  sp.push(`r.show()`);
  $("lspk").innerHTML=hl(sp.join("\n"));
  /* tabela */
  const fmt=(k,v)=>typeof v==="number"?(k==="qtd"?String(v):v.toFixed(2)):esc(v);
  $("ltab").innerHTML=`<thead><tr>${cols.map(k=>`<th><div>${esc(k)}</div></th>`).join("")}</tr></thead><tbody>${rows.length?rows.map((r,i)=>`<tr style="animation-delay:${i*0.03}s">${cols.map(k=>`<td class="${typeof r[k]==="number"?"num":""}${r[k]==="falhou"?" bad":""}">${fmt(k,r[k])}</td>`).join("")}</tr>`).join(""):`<tr><td colspan="${cols.length}" class="none">Nenhuma linha: o filtro não deixou passar nada.</td></tr>`}</tbody>`;
  $("lcount").textContent=`${rows.length} linha${rows.length===1?"":"s"} · tabela de exemplo com ${DATA.length} bancos`;
}
lab();

/* ---------- cartas ---------- */
const CARDS=[
 ["SELECT * FROM t WHERE gb > 1",`df[df.gb > 1]`,`df.filter(F.col("gb") > 1)`],
 ["SELECT banco, gb FROM t",`df[["banco", "gb"]]`,`df.select("banco", "gb")`],
 ["ORDER BY gb DESC",`df.sort_values("gb", ascending=False)`,`df.orderBy(F.col("gb").desc())`],
 ["SELECT servidor, SUM(gb) FROM t GROUP BY servidor",`df.groupby("servidor").gb.sum()`,`df.groupBy("servidor").agg(F.sum("gb"))`],
 ["SELECT TOP 10 * FROM t",`df.head(10)`,`df.limit(10)`],
 ["LEFT JOIN b ON a.banco = b.banco",`a.merge(b, on="banco", how="left")`,`a.join(b, on="banco", how="left")`],
 ["SELECT COUNT(DISTINCT banco) FROM t",`df.banco.nunique()`,`df.select(F.countDistinct("banco"))`],
 ["WHERE nome LIKE 'Procom%'",`df[df.nome.str.startswith("Procom")]`,`df.filter(F.col("nome").like("Procom%"))`],
 ["WHERE motor IN ('Oracle', 'MySQL')",`df[df.motor.isin(["Oracle", "MySQL"])]`,`df.filter(F.col("motor").isin("Oracle", "MySQL"))`],
 ["WHERE dono IS NULL",`df[df.dono.isna()]`,`df.filter(F.col("dono").isNull())`],
 ["SELECT DISTINCT servidor FROM t",`df.servidor.drop_duplicates()`,`df.select("servidor").distinct()`],
 ["CASE WHEN gb > 100 THEN 'grande' ELSE 'ok' END",`np.where(df.gb > 100, "grande", "ok")`,`F.when(F.col("gb") > 100, "grande")\\\n .otherwise("ok")`],
 ["HAVING SUM(gb) > 100",`g = df.groupby("servidor").gb.sum()\ng[g > 100]`,`(df.groupBy("servidor")\n   .agg(F.sum("gb").alias("gb"))\n   .filter("gb > 100"))`],
 ["UNION ALL",`pd.concat([a, b])`,`a.unionByName(b)`],
 ["ROW_NUMBER() OVER (PARTITION BY servidor ORDER BY gb DESC)",`df.groupby("servidor").gb.rank(\n    method="first", ascending=False)`,`w = (Window.partitionBy("servidor")\n       .orderBy(F.col("gb").desc()))\nF.row_number().over(w)`],
 ["SELECT banco, gb * 1024 AS mb FROM t",`df.assign(mb=df.gb * 1024)`,`df.withColumn("mb", F.col("gb") * 1024)`],
 ["COALESCE(dono, 'sem dono')",`df.dono.fillna("sem dono")`,`F.coalesce(F.col("dono"), F.lit("sem dono"))`],
 ["UPDATE t SET gb = gb * 1024 WHERE motor = 'Oracle'",`df.loc[df.motor == "Oracle", "gb"] *= 1024`,`oracle = F.col("motor") == "Oracle"\ngb = F.col("gb")\ndf.withColumn("gb", F.when(oracle, gb * 1024)\n                    .otherwise(gb))`]
];
const brk=s=>hl(s).replace(/\n/g,"<br>").replace(/ {2,}/g,m=>"&nbsp;".repeat(m.length));
$("cards").innerHTML=CARDS.map(c=>`<button class="card" aria-label="Virar carta"><div class="inner"><div class="face front"><small>SQL</small><code>${esc(c[0])}</code><small>clique para virar ↻</small></div><div class="face back"><small>pandas</small><code>${brk(c[1])}</code><small class="spk">PySpark</small><code>${brk(c[2])}</code></div></div></button>`).join("");
$("dtabs").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  $("dtabs").querySelectorAll("button").forEach(x=>x.setAttribute("aria-selected",String(x===b)));
  $("dlab").hidden=b.dataset.d!=="lab";$("dcards").hidden=b.dataset.d!=="cards";
});
$("cards").addEventListener("click",e=>{const c=e.target.closest(".card");if(c)c.classList.toggle("on")});
$("flipall").addEventListener("click",()=>{
  const cs=[...document.querySelectorAll(".card")],to=!cs.every(c=>c.classList.contains("on"));
  cs.forEach((c,i)=>setTimeout(()=>c.classList.toggle("on",to),reduce?0:i*45));
  $("flipall").textContent=to?"Desvirar todas":"Virar todas";
});

/* ---------- projeto completo ---------- */
const PROJ=[
 ["Coletar",["SQLAlchemy","pyodbc","pandas"],"Uma consulta no msdb traz o último backup de cada banco. O engine do SQLAlchemy usa o pyodbc por baixo, e o pandas recebe tudo já como tabela.","coleta.py","python coleta.py",`import pandas as pd
from sqlalchemy import create_engine

engine = create_engine(
    "mssql+pyodbc://SRVSQL01/master"
    "?driver=ODBC+Driver+17+for+SQL+Server&trusted_connection=yes")

SQL = """
SELECT d.name AS banco,
       MAX(b.backup_finish_date) AS ultimo_backup
FROM sys.databases d
LEFT JOIN msdb.dbo.backupset b ON b.database_name = d.name
WHERE d.name <> 'tempdb'
GROUP BY d.name
"""
df = pd.read_sql(SQL, engine)
print(df.head(3))`,`      banco       ultimo_backup
0  BI_STAGE 2026-11-29 23:10:04
1  ERP_PROD 2026-12-01 22:41:17
2    PORTAL 2026-12-01 22:05:53`],
 ["Analisar",["pandas"],"Calcula há quantas horas foi o último backup e classifica cada banco: mais de 26 h é alerta; mais de 50 h, ou nunca, é crítico. Tudo com operações na coluna inteira, sem laço.","coleta.py","python coleta.py",`agora = pd.Timestamp("2026-12-02 07:00")   # em produção: pd.Timestamp.now()

df["horas"] = (agora - df["ultimo_backup"]).dt.total_seconds() / 3600
df["status"] = "ok"
df.loc[df["horas"] > 26, "status"] = "alerta"
df.loc[df["ultimo_backup"].isna() | (df["horas"] > 50), "status"] = "crítico"

print(df[["banco", "horas", "status"]].round(1))`,`      banco  horas   status
0  BI_STAGE   55.8  crítico
1  ERP_PROD    8.3       ok
2    PORTAL    8.9       ok`],
 ["Registrar",["pathlib","logging"],"Guarda uma foto diária em CSV, que vira o histórico do painel, e registra no log o que aconteceu. Se algo falhar de madrugada, o log conta.","coleta.py","type C:\\monitor\\historico\\monitor.log",`import logging
from pathlib import Path

pasta = Path(r"C:\\monitor\\historico")
pasta.mkdir(parents=True, exist_ok=True)

logging.basicConfig(filename=pasta / "monitor.log", level=logging.INFO,
                    format="%(asctime)s %(levelname)s %(message)s",
                    encoding="utf-8")

df.to_csv(pasta / f"backups_{agora:%Y-%m-%d}.csv", index=False)
logging.info("%d bancos verificados, %d com problema",
             len(df), (df["status"] != "ok").sum())`,`2026-12-02 07:00:03,412 INFO 3 bancos verificados, 1 com problema`],
 ["Avisar",["Jinja2","pywin32"],"Só manda e-mail quando há problema. O Jinja2 monta uma tabela HTML com os bancos atrasados e o pywin32 envia pelo Outlook clássico.","coleta.py","python coleta.py",`from jinja2 import Template
import win32com.client

problemas = df[df["status"] != "ok"]

if not problemas.empty:
    html = Template("""
    <h3>{{ n }} banco(s) com backup atrasado</h3>
    <table>
    {% for r in linhas %}
      <tr><td>{{ r.banco }}</td><td>{{ r.horas|round(1) }} h</td><td>{{ r.status }}</td></tr>
    {% endfor %}
    </table>""").render(n=len(problemas), linhas=problemas.to_dict("records"))

    mail = win32com.client.Dispatch("Outlook.Application").CreateItem(0)
    mail.To = "dba@empresa.com.br"
    mail.Subject = "Backups atrasados"
    mail.HTMLBody = html
    mail.Send()
    print(f"E-mail enviado: {len(problemas)} banco(s) com backup atrasado")`,`E-mail enviado: 1 banco(s) com backup atrasado`],
 ["Mostrar",["Streamlit","pandas","pathlib"],"Um painel lê os CSVs do histórico: escolha o dia e veja números em destaque e a tabela completa. Quem acessar o endereço vê sem instalar nada.","painel.py","streamlit run painel.py",`import streamlit as st
import pandas as pd
from pathlib import Path

pasta = Path(r"C:\\monitor\\historico")
arquivos = sorted(pasta.glob("backups_*.csv"))

st.title("Monitor de backups")
escolha = st.selectbox("Dia", arquivos[::-1], format_func=lambda p: p.stem[8:])
df = pd.read_csv(escolha)

c1, c2, c3 = st.columns(3)
c1.metric("Bancos", len(df))
c2.metric("Em alerta", int((df.status == "alerta").sum()))
c3.metric("Críticos", int((df.status == "crítico").sum()))
st.dataframe(df)`,`  You can now view your Streamlit app in your browser.

  Local URL: http://localhost:8501`],
 ["Agendar",["logging"],"O Agendador de Tarefas do Windows roda o coleta.py todo dia às 7h, usando o Python da .venv. Nada precisa ficar aberto, e o log da parada 3 mostra cada execução.","terminal","schtasks /Create ...",`# no cmd (ou pela tela do Agendador de Tarefas)
schtasks /Create /SC DAILY /ST 07:00 /TN "MonitorBackups" ^
  /TR "C:\\monitor\\.venv\\Scripts\\python.exe C:\\monitor\\coleta.py"`,`SUCESSO: a tarefa agendada "MonitorBackups" foi criada com êxito.`]
];
let pi=0;
$("steps").innerHTML=PROJ.map((p,i)=>`<button class="stp" data-p="${i}"><span>${i+1}</span>${esc(p[0])}</button>`).join("");
function showProj(i,runIt){
  pi=i;const p=PROJ[i];
  $("steps").querySelectorAll(".stp").forEach((b,j)=>{b.classList.toggle("on",j===i);b.classList.toggle("past",j<i)});
  $("pgrid").innerHTML=`<div class="fresh"><span class="tag" style="--c:var(--green)">Parada ${i+1} de ${PROJ.length}</span><h3 style="font-size:28px;margin:6px 0 10px">${esc(p[0])}</h3><p>${esc(p[2])}</p><div class="rel"><small>Estações</small>${p[1].map(pill).join("")}</div><div class="nav">${i>0?`<button class="btn" data-pn="${i-1}">← Parada anterior</button>`:""}${i<PROJ.length-1?`<button class="btn run" data-pn="${i+1}">Próxima parada →</button>`:`<button class="btn" data-pn="0">Voltar ao início</button>`}</div></div>
  <div class="win"><div class="bar"><b></b><b></b><b></b><span>${esc(p[3])}</span><button class="btn run" id="prun">▶ Rodar</button></div><pre><code>${hl(p[5])}</code></pre><pre class="term" id="pterm" aria-live="polite"></pre></div>`;
  const t=$("pterm"),full=`$ ${p[4]}\n${p[6]}`;
  if(runIt)typeOut(t,full);else t.textContent=full;
  $("prun").addEventListener("click",()=>typeOut($("pterm"),full));
}
$("steps").addEventListener("click",e=>{const b=e.target.closest(".stp");if(b)showProj(+b.dataset.p,true)});
$("pgrid").addEventListener("click",e=>{const b=e.target.closest("[data-pn]");if(b)showProj(+b.dataset.pn,true)});
showProj(0,false);

/* ---------- roteiro ---------- */
const WEEKS=[
 ["red","Semana 1 · Python + pandas",["Instalar o Python e criar um venv","Ler um CSV e filtrar com pandas","Refazer uma consulta do SSMS com groupby e salvar em Excel"]],
 ["blue","Semana 2 · Bancos",["Conectar no SQL Server com pyodbc","Conectar no Oracle com oracledb","Coletar o tamanho de todos os bancos num CSV diário"]],
 ["amber","Semana 3 · Automação",["Gravar um log do script com logging","Ler e-mails do Outlook com pywin32","Agendar o script no Agendador de Tarefas"]],
 ["green","Semana 4 · Uma tela",["Primeira tela no Streamlit","Filtro e gráfico com o CSV da semana 2","Mostrar os alertas da semana 3 no painel"]]
];
const KEY="mapa-python-roteiro";
const done=load(KEY,[]);
$("weeks").innerHTML=WEEKS.map((w,i)=>`<div class="week" style="--c:var(--${w[0]})"><small>${esc(w[1])}</small>${w[2].map((t,j)=>`<label><input type="checkbox" id="t${i}${j}"${done.includes(`t${i}${j}`)?" checked":""}><span>${esc(t)}</span></label>`).join("")}</div>`).join("");
const route=document.querySelector(".route");
route.insertAdjacentHTML("beforeend",`<div class="arrive">Chegou! Fim da linha, seu painel está no ar</div>`);
let prevN=null;
function party(){
  if(reduce)return;
  route.classList.remove("party");void route.offsetWidth;route.classList.add("party");
  const cols=["var(--red)","var(--blue)","var(--amber)","var(--green)","#eef2f7"];
  for(let i=0;i<46;i++){
    const c=document.createElement("span");
    c.className="cf";
    c.style.left=`calc(100% - ${20+Math.random()*30}px)`;
    c.style.background=cols[i%cols.length];
    c.style.setProperty("--dx",`${Math.round(-260+Math.random()*300)}px`);
    c.style.setProperty("--dy",`${Math.round(-170+Math.random()*90)}px`);
    c.style.setProperty("--r",`${Math.round(-540+Math.random()*1080)}deg`);
    c.style.animationDelay=`${(0.5+Math.random()*0.25).toFixed(2)}s`;
    route.appendChild(c);
    setTimeout(()=>c.remove(),2600);
  }
}
function prog(){
  const all=[...document.querySelectorAll("#weeks input")],n=all.filter(x=>x.checked).length,pct=n/all.length*100,end=n===all.length;
  $("fill").style.width=pct+"%";
  $("rtrain").style.left=`calc(28px + (100% - 56px) * ${pct/100})`;
  $("ptext").innerHTML=end?`<b>${n} de ${all.length}</b> tarefas feitas. Parabéns!`:`<b>${n} de ${all.length}</b> tarefas feitas`;
  route.classList.toggle("end",end);
  if(end&&prevN!==null&&prevN<all.length)party();
  prevN=n;
  save(KEY,all.filter(x=>x.checked).map(x=>x.id));
}
$("weeks").addEventListener("change",prog);
$("reset").addEventListener("click",()=>{document.querySelectorAll("#weeks input").forEach(x=>x.checked=false);prog()});
prog();

/* ---------- carreira: ritmo, registro de estudo, trilha ---------- */
const TK="mapa-python-estudo",PLAN_H=260;
const T=load(TK,{ritmo:"rec",log:{}});
if(!T.log||typeof T.log!=="object")T.log={};
const RIT={
 leve:{n:"Leve",m:[0,45,45,45,45,0,120]},
 rec:{n:"Recomendado",m:[0,60,60,60,60,60,180]},
 int:{n:"Intenso",m:[90,90,90,90,90,90,180]}
};
if(!RIT[T.ritmo])T.ritmo="rec";
const DN=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
const ACT=["Leitura e revisão da semana","Conceito novo: teoria + exercício","Praticar o conceito de ontem","Conceito novo: teoria + exercício","Aplicar no projeto da fase","Revisão leve e anotar as dúvidas","Bloco longo: projeto da fase"];
const weekMin=()=>RIT[T.ritmo].m.reduce((a,b)=>a+b,0);
const dkey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const kd=k=>{const [y,m,d]=k.split("-").map(Number);return new Date(y,m-1,d)};
const today0=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const mins=k=>(T.log[k]&&T.log[k].m)||0;
const target=d=>RIT[T.ritmo].m[d.getDay()];
const fmtM=m=>m>=60?`${Math.floor(m/60)} h${m%60?` ${m%60}`:""}`:`${m} min`;
const fmtD=d=>d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"});
const monday=d=>{const x=new Date(d);x.setDate(x.getDate()-(x.getDay()+6)%7);return x};
let selDay=dkey(today0());
const saveT=()=>save(TK,T);

function addMin(k,v){
  const e=T.log[k]||{m:0,n:""};
  e.m=Math.max(0,Math.min(720,e.m+v));
  if(!e.m&&!e.n)delete T.log[k];else T.log[k]=e;
  saveT();renderT();
}
function curStreak(){
  const d=today0();let n=0;
  if(!mins(dkey(d)))d.setDate(d.getDate()-1);
  for(let i=0;i<2000;i++){
    if(mins(dkey(d))>0)n++;else if(target(d)>0)break;
    d.setDate(d.getDate()-1);
  }
  return n;
}
function bestStreak(){
  const ks=Object.keys(T.log).filter(k=>mins(k)>0).sort();
  if(!ks.length)return 0;
  const d=kd(ks[0]),end=today0();let run=0,best=0;
  while(d<=end){
    if(mins(dkey(d))>0){run++;best=Math.max(best,run)}else if(target(d)>0)run=0;
    d.setDate(d.getDate()+1);
  }
  return best;
}

function renderRitmo(){
  $("ritmo").innerHTML=Object.entries(RIT).map(([k,r])=>{
    const h=r.m.reduce((a,b)=>a+b,0)/60,meses=Math.round(PLAN_H/h/4.345);
    return `<button data-r="${k}" aria-pressed="${k===T.ritmo}">${r.n}<small>~${h.toLocaleString("pt-BR",{maximumFractionDigits:1})} h por semana · trilha em ~${meses} meses</small></button>`;
  }).join("");
  const td=today0().getDay();
  $("wplan").innerHTML=[1,2,3,4,5,6,0].map(i=>{
    const m=RIT[T.ritmo].m[i];
    return `<div class="wday${m?"":" off"}${i===td?" now":""}"><b>${DN[i]}${i===td?" · hoje":""}</b><strong>${m?fmtM(m):"folga"}</strong>${m?ACT[i]:"Descanso também é plano."}</div>`;
  }).join("");
  $("wsum").innerHTML=`Total: <b>${fmtM(weekMin())} por semana</b>. Dica: marque esses horários na agenda como compromisso fixo.`;
}

function renderT(){
  const t0=today0(),tk=dkey(t0),sd=kd(selDay),m=mins(selDay),tg=target(sd);
  $("tday").textContent=selDay===tk?`Hoje · ${DN[sd.getDay()]} ${fmtD(sd)}`:`${DN[sd.getDay()]} ${fmtD(sd)}`;
  const pct=tg?Math.min(1,m/tg):(m?1:0);
  $("rfg").style.strokeDashoffset=String(389.6*(1-pct));
  $("ring").classList.toggle("hit",tg>0&&m>=tg);
  $("rmin").textContent=m;
  $("rtgt").textContent=tg?`de ${tg} min`:"dia de folga";
  const msg=$("tmsg");
  msg.className=tg&&m>=tg?"ok":"";
  msg.textContent=tg?(m>=tg?"Meta do dia batida!":`faltam ${tg-m} min para a meta`):(m?"Estudou na folga: bônus!":"Folga planejada");
  const nt=$("tnote");if(document.activeElement!==nt)nt.value=(T.log[selDay]&&T.log[selDay].n)||"";
  /* números */
  const total=Object.keys(T.log).reduce((a,k)=>a+mins(k),0);
  const ws=monday(t0);let wk=0;for(let i=0;i<7;i++){const d=new Date(ws);d.setDate(d.getDate()+i);wk+=mins(dkey(d))}
  let l28=0;for(let i=0;i<28;i++){const d=new Date(t0);d.setDate(d.getDate()-i);l28+=mins(dkey(d))}
  const avg=l28/4,useAvg=avg>=60,pace=useAvg?avg:weekMin();
  const rest=Math.max(0,PLAN_H*60-total),fim=new Date(t0);fim.setDate(fim.getDate()+Math.ceil(rest/pace*7));
  const days=Object.keys(T.log).filter(k=>mins(k)>0).length;
  const K=[
   [`${curStreak()} dia${curStreak()===1?"":"s"}`,"sequência atual (folgas não quebram)"],
   [`${bestStreak()}`,"maior sequência"],
   [`${days}`,"dias estudados"],
   [`${(total/60).toLocaleString("pt-BR",{maximumFractionDigits:1})} h`,`de ~${PLAN_H} h da trilha (${Math.min(100,Math.round(total/60/PLAN_H*100))}%)`],
   [`${fmtM(wk)}`,`nesta semana, meta ${fmtM(weekMin())}`],
   [rest?fim.toLocaleDateString("pt-BR",{month:"short",year:"numeric"}).replace(". de "," ").replace(" de "," "):"concluída!",rest?(useAvg?"previsão de término no seu ritmo real":"previsão de término no ritmo escolhido"):"trilha de horas completa"]
  ];
  $("kpis").innerHTML=K.map(k=>`<div class="kpi"><b>${esc(k[0])}</b><span>${esc(k[1])}</span></div>`).join("");
  /* calendário */
  const start=monday(t0);start.setDate(start.getDate()-25*7);
  let h="";
  for(let i=0;i<26*7;i++){
    const d=new Date(start);d.setDate(d.getDate()+i);
    const k=dkey(d),v=mins(k),fut=d>t0;
    const lv=v===0?"":v<30?"l1":v<60?"l2":v<90?"l3":"l4";
    h+=`<button class="${lv}${fut?" fut":""}${k===tk?" td":""}${k===selDay?" sel":""}" data-d="${k}" title="${DN[d.getDay()]} ${fmtD(d)}: ${v?fmtM(v):"sem estudo"}"${fut?' tabindex="-1" disabled':""}></button>`;
  }
  $("heat").innerHTML=h;
  /* últimos registros */
  const rec=Object.keys(T.log).filter(k=>mins(k)>0).sort().reverse().slice(0,6);
  $("recent").innerHTML=rec.length?rec.map(k=>{const d=kd(k);return `<li><b>${DN[d.getDay()]} ${fmtD(d)}</b><em>${fmtM(mins(k))}</em><span>${esc(T.log[k].n||"")}</span></li>`}).join(""):`<li><span class="none">Nenhum dia registrado ainda. Comece hoje: +15 min já conta.</span></li>`;
}

$("ritmo").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;T.ritmo=b.dataset.r;saveT();renderRitmo();renderT();renderPhases()});
document.querySelector(".tbox").addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(b)addMin(selDay,+b.dataset.add)});
$("tnote").addEventListener("input",e=>{
  const v=e.target.value.slice(0,140),cur=T.log[selDay]||{m:0,n:""};
  cur.n=v;if(!cur.m&&!cur.n)delete T.log[selDay];else T.log[selDay]=cur;
  saveT();
});
$("tnote").addEventListener("change",renderT);
$("heat").addEventListener("click",e=>{const b=e.target.closest("button");if(b&&!b.disabled){selDay=b.dataset.d;renderT()}});

/* timer pomodoro: o foco concluído entra no dia de hoje */
const FOCO=25,PAUSA=5,TITLE=document.title;
const tm={mode:null,start:0,end:0,iv:0};
let somOn=load("mapa-python-timer-som",true),actx=null;
function updSom(){$("tmsom").textContent=somOn?"🔔 Som: ligado":"🔕 Som: desligado"}
function beep(){
  /* 3 sequências de dois tons (~3 s no total) */
  if(!somOn)return;
  try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const a=actx;a.resume&&a.resume();
  for(let r=0;r<3;r++)[880,1175].forEach((f,i)=>{
    const t=a.currentTime+r*1+i*.25,o=a.createOscillator(),g=a.createGain();
    o.frequency.value=f;o.connect(g);g.connect(a.destination);
    g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.45);
    o.start(t);o.stop(t+.45)})}catch(_){}
}
function updNot(){
  const el=$("tmnot");if(!("Notification" in window)){el.textContent="Este navegador não mostra notificações.";return}
  el.textContent=Notification.permission==="granted"?"✔ Aviso na tela ativado":
    Notification.permission==="denied"?"Notificações bloqueadas: libere no cadeado ao lado do endereço.":
    "Ao começar, o navegador vai pedir para mostrar notificações: aceite para receber o aviso na tela.";
}
function avisar(titulo,corpo){
  beep();
  try{if("Notification" in window&&Notification.permission==="granted"){
    const n=new Notification(titulo,{body:corpo,tag:"mapa-python-timer",requireInteraction:true});
    n.onclick=()=>{window.focus();n.close()}}}catch(_){}
}
$("tmsom").addEventListener("click",()=>{somOn=!somOn;save("mapa-python-timer-som",somOn);updSom();if(somOn)beep()});
updSom();updNot();
function tmStart(mode){
  tm.mode=mode;tm.start=Date.now();tm.end=tm.start+(mode==="foco"?FOCO:PAUSA)*60000;
  clearInterval(tm.iv);tm.iv=setInterval(tmTick,500);
  $("tmgo").hidden=true;$("tmstop").hidden=false;
  $("tmstop").textContent=mode==="foco"?"■ Parar e registrar":"Pular a pausa";
  $("timer").className="timer "+(mode==="foco"?"run":"pause");
  $("tmlab").textContent=mode==="foco"?"Foco: celular longe, uma coisa só":"Pausa: levante, beba água";
  tmTick();
}
function tmIdle(){
  clearInterval(tm.iv);tm.mode=null;
  $("tmgo").hidden=false;$("tmstop").hidden=true;
  $("timer").className="timer";$("tmclock").textContent=`${FOCO}:00`;
  $("tmlab").textContent="Sessão de foco (Pomodoro 25 + 5)";
  document.title=TITLE;
}
function tmTick(){
  const left=Math.max(0,tm.end-Date.now()),s=Math.ceil(left/1000);
  const txt=`${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
  $("tmclock").textContent=txt;document.title=`${txt} · ${tm.mode==="foco"?"foco":"pausa"}`;
  if(left<=0){
    if(tm.mode==="foco"){avisar("⏰ Foco concluído!",`${FOCO} min registrados. Pausa de ${PAUSA} min: levante, beba água.`);selDay=dkey(today0());addMin(selDay,FOCO);tmStart("pausa")}
    else{avisar("▶ Pausa acabou","Hora de voltar a estudar: clique em Começar foco.");tmIdle()}
  }
}
$("tmgo").addEventListener("click",()=>{
  /* o clique libera o áudio e pede a permissão de notificação uma única vez */
  try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume&&actx.resume()}catch(_){}
  if("Notification" in window&&Notification.permission==="default")Notification.requestPermission().then(updNot);
  tmStart("foco")});
$("tmstop").addEventListener("click",()=>{
  if(tm.mode==="foco"){const el=Math.floor((Date.now()-tm.start)/60000);if(el>=1){selDay=dkey(today0());addMin(selDay,el)}}
  tmIdle();
});

/* backup do progresso (tudo do mapa: estações, roteiro, quiz, estudo, trilha) */
$("tkexp").addEventListener("click",()=>{
  const data={};
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith("mapa-python"))data[k]=localStorage.getItem(k)}
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:"application/json"}));
  a.download=`mapa-python-progresso-${dkey(today0())}.json`;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
});
$("tkimp").addEventListener("click",()=>$("tkfile").click());
$("tkfile").addEventListener("change",e=>{
  const f=e.target.files[0];if(!f)return;
  e.target.value="";
  f.text().then(t=>{
    const o=JSON.parse(t);let n=0;
    for(const k in o)if(k.startsWith("mapa-python")&&typeof o[k]==="string"){localStorage.setItem(k,o[k]);n++}
    if(!n)throw new Error("vazio");
    location.reload();
  }).catch(()=>alert("Arquivo inválido: use o arquivo gerado em \"Baixar meu progresso\"."));
});

/* trilha em 6 fases */
const PH=[
 {c:"var(--red)",t:"Base de engenheiro",h:40,it:[
  ["Completar o Roteiro de 4 semanas deste mapa",["pandas"]],
  ["Git e GitHub: commit, branch, merge e pull request; todo script versionado",[]],
  ["Terminal Linux: navegar, permissões, ssh, variáveis de ambiente e cron",[]],
  ["Python intermediário: funções, módulos, tratamento de erro e logging",["logging"]],
  ["Ler e gravar Parquet com pandas e polars",["polars"]],
  ["NumPy e pandas em notebooks: exercícios extras para fixar o Roteiro",["numpy","pandas"],"RT 2–3"],
  ["pandas → PostgreSQL no Docker com SQLAlchemy, e o Spark lendo do banco",["SQLAlchemy"],"RT lab 4"],
  ["Mini-projeto: painel em Streamlit com Plotly e mapa",["Streamlit"],"DA mp 1"],
  ["Lógica de programação do zero: variáveis, condições, repetição, listas e funções (se você já programa, só marque)",["python"]],
  ["Testes automatizados com pytest: assert, rodar os testes e ler a falha",[]]]},
 {c:"var(--blue)",t:"SQL analítico e modelagem",h:35,it:[
  ["OLTP x OLAP: por que o modelo do sistema transacional não serve para análise",[]],
  ["Modelagem dimensional (Kimball): fato, dimensão, grão e esquema estrela",[]],
  ["Dimensões que mudam com o tempo: SCD tipo 1 e tipo 2",[]],
  ["SQL analítico a fundo: window functions, CTEs e GROUPING SETS",[]],
  ["Arquitetura medallion: bronze, prata e ouro",["trino"]],
  ["Labs de Power BI: ver o modelo estrela do lado de quem consome os dados",[],"DA 11"]]},
 {c:"var(--amber)",t:"Pipelines e orquestração",h:60,it:[
  ["ETL x ELT, carga full x incremental e idempotência (rodar duas vezes dá o mesmo resultado)",[]],
  ["Carga incremental por marca d'água (data de alteração) e noções de CDC",["SQLAlchemy"]],
  ["Airflow: DAGs, tasks, agendamento, retries e backfill",["APScheduler"]],
  ["dbt: models, ref, sources, materializações, testes e documentação",["Jinja2"]],
  ["Qualidade de dados: testes de nulo, unicidade, volume e frescor",[]],
  ["Ingestão a partir do Oracle na prática (no lugar do Sqoop, aposentado, use oracledb + Parquet ou Spark JDBC)",["oracledb"],"ED 08"]]},
 {c:"var(--green)",t:"Big data e lakehouse",h:50,it:[
  ["Parquet a fundo: formato colunar, particionamento e compactação",["polars"]],
  ["Table formats: Iceberg e Delta (snapshots, time travel, evolução de schema)",["pyiceberg"]],
  ["Spark com PySpark: transformações x ações, partições, shuffle e joins",[]],
  ["Motores SQL de lake (Trino, Athena) e custo por consulta",["trino"]],
  ["Streaming na teoria: Kafka, eventos e garantias de entrega",[]],
  ["Computação distribuída, HDFS e a ideia do MapReduce (só o conceito)",[],"ED 01·05"],
  ["Hadoop x Spark, RDD x DataFrame e anatomia de uma aplicação Spark",[],"ED 11"],
  ["Mini-projeto: job PySpark rodando com spark-submit",[],"ED mp 3"],
  ["Hive: tabela externa com SQL sobre arquivos, a base do lake",["trino"],"ED 07 · mp 2"],
  ["Spark SQL na prática: select, filter, explode e tabelas temporárias",[],"RT 11–12 · mp 4"],
  ["Spark Structured Streaming",[],"RT lab 6"],
  ["Mini-projeto: Kafka + Spark Streaming com sensores IoT",[],"RT mp 6"],
  ["PySpark no Google Colab para praticar sem instalar nada",[],"RT lab 7"]]},
 {c:"#b18cff",t:"Cloud e infraestrutura",h:45,it:[
  ["Escolher uma nuvem (AWS ou Azure) e aprender armazenamento, permissões (IAM), rede e custo",[]],
  ["Serviços de dados da nuvem escolhida (AWS: S3, Glue, Athena · Azure: ADLS, Data Factory, Fabric)",[]],
  ["Docker e docker compose: subir Airflow e um banco localmente",[]],
  ["CI/CD com GitHub Actions: rodar testes e dbt a cada commit",[]],
  ["Infra como código na prática: criar um bucket e um banco com Terraform",[]],
  ["Mini-projeto: cluster Kafka com docker-compose (use Kafka com KRaft, sem ZooKeeper)",[],"RT mp 7"]]},
 {c:"var(--ink)",t:"Portfólio e transição",h:30,it:[
  ["Projeto 1 no GitHub com README, diagrama e instruções para rodar",[]],
  ["Projeto 2 juntando Airflow, dbt e lake",[]],
  ["Certificação (opcional): AWS Data Engineer Associate, Microsoft DP-700 ou Databricks Data Engineer Associate",[]],
  ["Currículo e LinkedIn de engenheiro de dados: projetos e resultados na frente",[]],
  ["Treinar entrevista: SQL ao vivo, modelagem e desenho de pipeline",[]],
  ["Propor ao gestor um pipeline real para você assumir na empresa",[]]]}
];
const CK="mapa-python-carreira";
const cdone=new Set(load(CK,[]));
function aulaLink(c){
  const ls=window.AULAS_API?AULAS_API.forTopic(c):[];
  if(!ls.length)return "";
  const n=ls.filter(a=>AULAS_API.isDone(a.id)).length;
  return ` <a class="alink" href="#aula-${ls[0].id}">▶ ${ls.length>1?`${ls.length} aulas`:"aula"}${n?` · ${n}/${ls.length}`:""}</a>`;
}
function renderPhases(){
  const wh=weekMin()/60;let acc=0,cur=-1;
  PH.forEach((p,i)=>{if(cur<0&&!p.it.every((_,j)=>cdone.has(`c${i}${j}`)))cur=i});
  $("phases").innerHTML=PH.map((p,i)=>{
    const w0=Math.floor(acc/wh)+1;acc+=p.h;const w1=Math.max(w0,Math.ceil(acc/wh));
    const n=p.it.filter((_,j)=>cdone.has(`c${i}${j}`)).length;
    return `<div class="week phase${i===cur?" cur":""}" style="--c:${p.c}">${i===cur?`<span class="now">você está aqui</span>`:""}<small>Fase ${i+1}</small><h4>${esc(p.t)}</h4><span class="meta">Semanas ${w0}–${w1} · ~${p.h} h · ${n} de ${p.it.length} tópicos</span><div class="pbar"><i style="width:${n/p.it.length*100}%"></i></div>${p.it.map((t,j)=>`<label><input type="checkbox" data-c="c${i}${j}"${cdone.has(`c${i}${j}`)?" checked":""}><span>${t[2]?`<b class="dsa" title="Opcional: exercício de um curso em vídeo complementar">Prática extra</b>`:""}${esc(t[0])}${t[2]?` <span class="xref">${esc(t[2])}</span>`:""}${t[1].map(pill).join("")}${aulaLink(`c${i}${j}`)}</span></label>`).join("")}</div>`;
  }).join("");
  const tot=PH.reduce((a,p)=>a+p.it.length,0),dn=PH.reduce((a,p,i)=>a+p.it.filter((_,j)=>cdone.has(`c${i}${j}`)).length,0);
  const dsaT=PH.reduce((a,p)=>a+p.it.filter(t=>t[2]).length,0),dsaD=PH.reduce((a,p,i)=>a+p.it.filter((t,j)=>t[2]&&cdone.has(`c${i}${j}`)).length,0);
  $("ovtext").innerHTML=`<b>${dn} de ${tot}</b> tópicos concluídos (${Math.round(dn/tot*100)}%) · <b>${dsaD} de ${dsaT}</b> práticas extras`;
  $("ovcur").innerHTML=cur<0?`<b>Trilha completa. Hora de mandar currículo!</b>`:`Fase atual: <b>${cur+1} · ${esc(PH[cur].t)}</b>`;
  $("ovbar").style.width=`${dn/tot*100}%`;
}
$("phases").addEventListener("change",e=>{
  const c=e.target.dataset.c;if(!c)return;
  if(e.target.checked)cdone.add(c);else cdone.delete(c);
  save(CK,[...cdone]);renderPhases();
});

const PROJS=[
 ["var(--blue)","Projeto 1","Do banco relacional ao lake","Extraia tabelas do Oracle e do SQL Server com carga incremental, grave em Parquet/Iceberg nas camadas bronze, prata e ouro e consulte pelo Trino. Mostra que você sabe mover dados com segurança, o que um DBA já domina.","oracledb · pyodbc · Parquet · Iceberg · Trino"],
 ["var(--amber)","Projeto 2","Monitor de bancos orquestrado","Uma DAG diária coleta tamanho, crescimento, backups e queries lentas de todos os bancos, grava no lake e alerta quando algo foge do normal. Junta a sua experiência de DBA com orquestração.","Airflow · Python · SQL Server · Oracle · Streamlit"],
 ["var(--green)","Projeto 3","Data warehouse com dbt","Um esquema estrela (fato + dimensões, com uma SCD tipo 2) construído em dbt, com testes de qualidade e a documentação publicada no GitHub Pages.","dbt · modelagem dimensional · testes"],
 ["#b18cff","Projeto 4","Pipeline na nuvem","Dados públicos (por exemplo, dados abertos do governo) chegando num bucket, transformados e servidos num painel, com a infraestrutura criada por código e o deploy automático.","AWS ou Azure · Terraform · GitHub Actions · Docker"]
];
$("projs").innerHTML=PROJS.map(p=>`<div class="projc" style="--c:${p[0]}"><small>${p[1]}</small><h4>${esc(p[2])}</h4><p>${esc(p[3])}</p><code>${esc(p[4])}</code></div>`).join("");

const STIPS=[
 ["var(--green)","Constância vence intensidade","1 hora todo dia rende mais que 7 horas no domingo. O cérebro fixa no intervalo entre as sessões."],
 ["var(--blue)","Horário fixo na agenda","Mesmo horário, celular em outro cômodo, Pomodoro de 25 + 5. Estudo que depende de \"sobrar tempo\" não acontece."],
 ["var(--amber)","20% teoria, 80% prática","Leu um conceito? Implemente no mesmo dia, nem que seja um exemplo pequeno."],
 ["var(--red)","Um projeto âncora","Tudo o que estudar vira peça do mesmo projeto. No fim da trilha ele é o seu portfólio."],
 ["var(--green)","Seu trabalho é o laboratório","Automatize uma rotina real de DBA com as ferramentas novas. Isso vira experiência para contar na entrevista."],
 ["var(--blue)","Escreva o que aprendeu","Anotação do dia, README, post curto no LinkedIn. Explicar é a forma mais rápida de descobrir o que você ainda não entendeu."],
 ["var(--amber)","Revise em 1, 7 e 30 dias","Use o registro acima: volte nos assuntos de uma semana e de um mês atrás antes de começar algo novo."],
 ["var(--red)","Uma fase por vez","Não abra cinco cursos. Cloud só depois da base: sem SQL analítico e pipeline, a nuvem vira só clicar em botão."],
 ["var(--green)","Travou 30 minutos? Peça ajuda","Pergunte ao Claude, a um fórum ou a um colega, anote a resposta e siga. Insistir sozinho por horas só desanima."],
 ["var(--blue)","Folga também é plano","Um dia livre por semana evita largar tudo no segundo mês. A sequência do registro não quebra nas folgas."]
];
$("stips").innerHTML=STIPS.map(t=>`<div style="--c:${t[0]}"><h3>${esc(t[1])}</h3><p>${esc(t[2])}</p></div>`).join("");

renderRitmo();renderT();renderPhases();

/* ---------- quiz ---------- */
const QS=[
 ["Você precisa ler uma planilha .xlsx e cruzar com uma consulta do SQL Server. Qual a dupla principal?",["requests + Flask","pandas + SQLAlchemy","PyTorch + numpy","Jinja2 + logging"],1,"pd.read_excel lê a planilha, pd.read_sql (com um engine do SQLAlchemy) traz a consulta e o merge faz o JOIN entre as duas."],
 ["Seu script roda às 3h da manhã. Como saber depois o que aconteceu?",["print() no código","logging gravando em arquivo","Deixar o terminal aberto","Um e-mail a cada linha"],1,"O print some quando ninguém está olhando. O logging grava data, hora e nível num arquivo, e log.exception guarda o erro completo."],
 ["O oracledb dá DPY-3010 ao conectar num Oracle 11g. O que fazer?",["Trocar para o pyodbc","Reinstalar o Python","Ligar o modo thick com oracledb.init_oracle_client()","Montar a conexão com f-string"],2,"O modo thin (padrão) só conversa com Oracle 12.1 ou mais novo. O modo thick usa o Oracle Instant Client e conecta nas versões antigas."],
 ["Qual o equivalente do GROUP BY no pandas?",["df.groupby()","df.merge()","df.sort_values()","df.drop()"],0,"df.groupby(\"servidor\").agg(total=(\"gb\", \"sum\")) é o SELECT servidor, SUM(gb) AS total ... GROUP BY servidor."],
 ["Por que usar ? ou :nome em vez de montar o SQL com f-string?",["É obrigatório no Python","Deixa o código mais curto","Evita SQL injection e erro com aspas, e o banco reaproveita o plano","Só funciona assim no Oracle"],2,"Com parâmetros, o valor viaja separado do comando: não tem como virar código, aspas no texto não quebram nada e o banco reutiliza o plano de execução."],
 ["O gestor quer um painel com filtros e você não sabe HTML. Qual biblioteca?",["Django","Streamlit","FastAPI","openpyxl"],1,"No Streamlit cada linha de Python vira um elemento na tela: st.selectbox, st.metric, st.dataframe. Sem HTML, sem front."],
 ["Um CSV de 8 GB estoura a memória no pandas. Qual a saída mais direta?",["polars com scan_csv (leitura preguiçosa)","Abrir no Excel","matplotlib","Aumentar o timeout"],0,"O scan_csv do polars monta um plano e só lê as colunas e linhas que o resultado precisa, em paralelo. Outra saída é o chunksize do pandas."],
 ["Seu requests.get() fica travado para sempre quando a API não responde. O que faltou?",["verify=False","timeout=10","json=True","Session()"],1,"O requests não tem timeout padrão: sem ele, uma conexão parada espera indefinidamente. Sempre passe timeout."],
 ["Para ler e-mails do Outlook com pywin32, o que é preciso?",["Outlook novo instalado","Outlook clássico instalado e configurado","Servidor SMTP liberado","Uma conta Gmail"],1,"O pywin32 usa a automação COM, que só existe no Outlook clássico. Se ele estiver fechado, o próprio Dispatch o abre escondido."],
 ["Você vai disponibilizar dados para outro sistema consumir em JSON. Qual estação?",["Streamlit","matplotlib","FastAPI","APScheduler"],2,"O FastAPI transforma funções Python em rotas HTTP que respondem JSON, valida os parâmetros e gera a documentação em /docs."]
];
const QKEY="mapa-python-quiz";
let qi=0,score=0;
function quiz(){
  const box=$("qbox"),best=load(QKEY,null);
  if(qi>=QS.length){
    const nb=Math.max(best??0,score);save(QKEY,nb);
    const msg=score===QS.length?"Gabaritou! Você já anda pelo mapa inteiro.":score>=7?"Muito bom. Revise as estações das que errou.":score>=4?"Bom começo. Volte ao mapa e tente de novo.":"Vale passear mais pelo mapa antes de tentar de novo.";
    box.innerHTML=`<div class="qend"><b>${score}/${QS.length}</b><p>${msg}<br>Seu melhor resultado: ${nb}/${QS.length}</p><button class="btn run" id="qagain">Refazer o teste</button></div>`;
    $("qagain").addEventListener("click",()=>{qi=0;score=0;quiz()});
    if(score===QS.length&&!reduce)box.querySelector("b").animate([{transform:"scale(.6)"},{transform:"scale(1.15)"},{transform:"scale(1)"}],{duration:600,easing:"ease-out"});
    return;
  }
  const [qq,opts]=QS[qi];
  box.innerHTML=`<div class="qtop"><span>Pergunta ${qi+1} de ${QS.length}</span><span>${score} acerto${score===1?"":"s"}${best!==null?` · melhor: ${best}/${QS.length}`:""}</span></div><div class="qbar"><i style="width:${qi/QS.length*100}%"></i></div><div class="qq">${esc(qq)}</div><div class="opts">${opts.map((o,i)=>`<button class="opt" data-o="${i}">${esc(o)}</button>`).join("")}</div><div id="qafter"></div>`;
}
$("qbox").addEventListener("click",e=>{
  const o=e.target.closest(".opt");
  if(o&&!o.disabled){
    const [,,ans,exp]=QS[qi],pick=+o.dataset.o,ok=pick===ans;
    if(ok)score++;
    $("qbox").querySelectorAll(".opt").forEach((b,i)=>{b.disabled=true;if(i===ans)b.classList.add("ok");else if(i===pick)b.classList.add("bad")});
    $("qafter").innerHTML=`<div class="qexp" style="--c:var(--${ok?"green":"red"})"><b>${ok?"Certo!":"Não foi dessa vez."}</b> ${esc(exp)}</div><button class="btn run" id="qnext">${qi===QS.length-1?"Ver resultado":"Próxima pergunta →"}</button>`;
    return;
  }
  if(e.target.id==="qnext"){qi++;quiz()}
});
quiz();

/* ---------- glossário ---------- */
const GLO=[
 ["venv","Ambiente virtual: uma pasta com um Python e as bibliotecas só daquele projeto."],
 ["pip","O instalador de bibliotecas. Baixa do PyPI."],
 ["PyPI","O repositório público de bibliotecas Python (pypi.org)."],
 ["requirements.txt","Lista de bibliotecas e versões do projeto. Recria o ambiente com pip install -r."],
 ["módulo / pacote","Módulo é um arquivo .py; pacote é uma pasta de módulos. Biblioteca é um pacote que você instala."],
 ["import ... as","Traz um módulo para o código. import pandas as pd dá o apelido pd."],
 ["DataFrame","A tabela do pandas: linhas e colunas com nome e tipo."],
 ["Series","Uma coluna do DataFrame (ou um vetor com rótulos)."],
 ["índice (pandas)","O rótulo das linhas. Depois de um groupby a coluna agrupada vira índice; reset_index() a devolve como coluna."],
 ["NaN / NaT","Not a Number / Not a Time: o NULL do pandas para números e datas."],
 ["DBAPI (PEP 249)","O padrão que todo driver Python segue: connect, cursor, execute, fetchall, commit."],
 ["driver","A biblioteca que fala o protocolo do banco: pyodbc, oracledb, trino."],
 ["cursor","O objeto que executa comandos e traz as linhas. Em Python ele é usado em toda consulta."],
 ["bind / parâmetro","Valor enviado separado do SQL (? ou :nome). Evita SQL injection e reaproveita o plano."],
 ["ORM","Mapeia tabelas para classes e consulta sem escrever SQL (SQLAlchemy ORM, Django)."],
 ["engine","No SQLAlchemy, o objeto que sabe conectar e mantém o pool de conexões."],
 ["thin / thick","Modos do oracledb: thin é Python puro; thick usa o Oracle Client e conecta em versões antigas."],
 ["traceback","O relatório de erro. Leia a última linha primeiro."],
 ["API REST","Serviço que responde JSON em URLs, com GET, POST, PUT e DELETE."],
 ["JSON","Formato de texto para dados; vira dict e list em Python com json.loads."],
 ["lazy (preguiçoso)","Monta o plano e só executa quando você pede o resultado (polars scan_*, Spark)."],
 ["Parquet","Formato colunar comprimido: bem menor e mais rápido de ler que CSV."],
 ["Jupyter","Caderno com células de código e resultado lado a lado; ótimo para explorar dados."],
 ["type hints","Anotações de tipo (def f(gb: float) -> str). Não mudam a execução; ajudam o editor e o FastAPI."],
 ["decorador","A linha com @ acima de uma função que muda o comportamento dela (@app.get, @st.cache_data)."],
 ["COM","A automação do Windows que o pywin32 usa para controlar Outlook, Excel e Word."]
];
function glo(){
  const v=norm($("gq").value.trim());
  const list=GLO.filter(g=>!v||norm(g[0]+" "+g[1]).includes(v));
  $("gl").innerHTML=list.length?list.map(g=>`<div><dt>${esc(g[0])}</dt><dd>${esc(g[1])}</dd></div>`).join(""):`<span class="none">Nenhum termo encontrado.</span>`;
}
$("gq").addEventListener("input",glo);
glo();

/* ---------- navegação ativa ---------- */
const navLinks=[...document.querySelectorAll('.topnav a[href^="#"]')];
const io=new IntersectionObserver(es=>{
  es.forEach(en=>{if(en.isIntersecting){navLinks.forEach(a=>a.classList.toggle("on",a.getAttribute("href")==="#"+en.target.id))}});
},{rootMargin:"-45% 0px -50% 0px"});
navLinks.forEach(a=>{const s=document.querySelector(a.getAttribute("href"));if(s)io.observe(s)});

/* ---------- ponte com as aulas (aulas/motor.js) ---------- */
window.MAPA={
  hl,pill,
  topicName:c=>{const m=/^c(\d)(\d+)$/.exec(c);const t=m&&PH[+m[1]]&&PH[+m[1]].it[+m[2]];return t?t[0].split(":")[0]:""},
  markTopic:c=>{if(cdone.has(c))return false;cdone.add(c);save(CK,[...cdone]);renderPhases();return true},
  markStation:s=>{if(!INFO[s]||studied.has(s))return;studied.add(s);save("mapa-python-estudadas",[...studied]);updStudy();mark()},
  addMin:(m,note)=>{const k=dkey(today0());addMin(k,m);const e=T.log[k];if(e&&note&&!e.n.includes(note)){e.n=(e.n?e.n+"; ":"")+note;e.n=e.n.slice(0,140);saveT();renderT()}},
  refreshLinks:()=>{updAula();renderPhases()}
};
}
