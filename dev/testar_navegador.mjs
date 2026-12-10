// Confere os exercícios no navegador de verdade (Chrome headless + o Pyodide do site), pela interface,
// como um aluno: abre #aula-<id>, cola o código no editor, clica em "✓ Verificar" e lê o resultado.
// Para cada exercício: a solução (sol) precisa dar "✓ Correto" e o código inicial (start) precisa
// falhar NA VERIFICAÇÃO (não antes dela, com erro de execução). No SQL, o inicial pode dar erro de sintaxe.
//
// Uso:
//   node dev/testar_navegador.mjs [ids...]          serve a pasta por HTTP: Pyodide 314 (pandas 3), worker de módulo
//   node dev/testar_navegador.mjs --file [ids...]   abre por file://: Pyodide 0.27 (pandas 2), worker clássico
//   --streamlit: confere também os painéis da tl-1, da tl-5 e do pg-6 (botão "▶ Abrir o painel", streamlit.html com o stlite).
//   Sem ids, ele já entra.
// Variável CHROME: caminho do Chrome, se ele não for achado sozinho.
//
// Abre UM Chrome só e, no fim, fecha todos os processos dele pelo perfil (no Windows, o chrome.exe aberto
// pelo node sai na hora e o navegador de verdade fica órfão; repetido muitas vezes, isso trava o PC).
// Rode UM teste de navegador por vez: ao começar, ele fecha Chromes órfãos de execuções mortas à força.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { join, dirname, resolve, extname, normalize, basename } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const porArquivo = args.includes("--file");
const filtro = args.filter(a => !a.startsWith("--"));
const comStreamlit = args.includes("--streamlit") || !filtro.length;   // o painel da tl-1 (stlite) entra na execução completa

const CHROME = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find(p => p && existsSync(p));
if (!CHROME) { console.error("Não achei o Chrome. Informe o caminho na variável CHROME."); process.exit(2); }

const PREFIXO = "mp-chrome-";
const ps = cmd => spawnSync("powershell", ["-NoProfile", "-NonInteractive", "-Command",
  `Get-CimInstance Win32_Process -Filter "name='${basename(CHROME)}'" | Where-Object { ${cmd} } | ForEach-Object { taskkill /PID $_.ProcessId /T /F | Out-Null }`], { stdio: "ignore" });
function fecharChrome(ch) {
  if (!ch || ch.fechado) return;
  ch.fechado = true;
  const marca = basename(ch.perfil);
  if (process.platform === "win32") ps(`$_.CommandLine -like '*${marca}*'`);
  else { if (ch.exitCode === null) ch.kill("SIGKILL"); spawnSync("pkill", ["-9", "-f", marca], { stdio: "ignore" }); }
}
// órfãos de uma execução anterior que morreu à força (o pai deles já não existe)
if (process.platform === "win32")
  ps(`$_.CommandLine -like '*--headless*${PREFIXO}*' -and $_.CommandLine -notlike '*--type=*' -and -not (Get-Process -Id $_.ParentProcessId -ErrorAction SilentlyContinue)`);

// servidor estático mínimo (só para o modo HTTP)
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };
let servidor = null, base;
if (porArquivo) base = pathToFileURL(join(raiz, "index.html")).href;
else {
  servidor = createServer((req, res) => {
    let caminho = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (caminho.endsWith("/")) caminho += "index.html";
    const arq = normalize(join(raiz, caminho));
    if (!arq.startsWith(raiz) || !existsSync(arq) || !statSync(arq).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TIPOS[extname(arq)] || "application/octet-stream" });
    res.end(readFileSync(arq));
  });
  await new Promise(r => servidor.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${servidor.address().port}/index.html`;
}

const dorme = ms => new Promise(r => setTimeout(r, ms));
// no GitHub Actions, as falhas viram anotações (dá para lê-las pela API sem abrir os logs)
const anota = (titulo, texto) => { if (process.env.GITHUB_ACTIONS) console.log(`::error title=${titulo}::${String(texto).replace(/%/g, "%25").replace(/\r?\n/g, "%0A")}`); };
const porta = 9300 + Math.floor(Math.random() * 600);
const perfil = mkdtempSync(join(tmpdir(), PREFIXO));
const ch = spawn(CHROME, [...(process.platform === "linux" ? ["--no-sandbox"] : []), `--remote-debugging-port=${porta}`, "--headless=new",
  `--user-data-dir=${perfil}`, "--no-first-run", "--disable-gpu", "--allow-file-access-from-files", "--window-size=1280,900", "about:blank"], { stdio: "ignore" });
ch.perfil = perfil;
process.on("exit", () => fecharChrome(ch));
const sair = code => { servidor?.close(); process.exit(code); };
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => sair(130));

let alvo;
for (let i = 0; i < 180 && !alvo; i++) {  // até 45 s: no runner do CI, a 1ª partida do Chrome pode demorar
  await dorme(250);
  try { alvo = (await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json()).find(t => t.type === "page"); } catch {}
}
if (!alvo) { console.error("O Chrome não abriu."); anota("Chrome", `não abriu em 45 s (${CHROME})`); sair(2); }
const ws = new WebSocket(alvo.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener("open", r, { once: true }));
let seq = 0; const pend = new Map(); const erros = [];
ws.addEventListener("message", ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") erros.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
});
const cdp = (method, params = {}) => new Promise(r => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const avalia = async expr => (await cdp("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;

await cdp("Runtime.enable");
await cdp("Page.enable");
await cdp("Page.navigate", { url: base });
for (let i = 0; i < 40 && !(await avalia("!!(window.AULAS && document.getElementById('aula'))")); i++) await dorme(250);

const lista = await avalia(`window.AULAS.flatMap(m => m.aulas.filter(a => a.ex).map(a => ({ id: a.id, t: a.t, sol: a.ex.sol, start: a.ex.start, sql: a.ex.mode === 'sql' })))`);
// com ids, a ordem é a da linha de comando: o worker é o mesmo para a página toda, então "tl-5 tl-2"
// confere o FastAPI depois do Streamlit (os pacotes que um instala não podem quebrar o outro)
const alvos = filtro.length ? filtro.map(id => lista.find(e => e.id === id)).filter(Boolean) : lista;
if (!alvos.length && !comStreamlit) { console.error("Nenhum exercício encontrado."); anota("Página", "nenhum exercício encontrado em " + base); sair(1); }
console.log(`${porArquivo ? "file://" : "HTTP"} · ${alvos.length} exercício(s) · ${base}`);
// no file://, o botão "Usar sem internet?" não baixa nada: explica como servir a pasta por HTTP
if (porArquivo) {
  const off = await avalia(`(() => { const b = document.getElementById('aoff'); if (!b || b.hidden) return 'o botão sumiu';
    b.click(); const m = document.getElementById('aoffmsg'); const t = m && !m.hidden ? m.textContent : ''; b.click(); return t; })()`);
  if (!/http\.server/.test(off || "")) { console.log(`  ✘ botão "Usar sem internet?" no file://: ${off}`); anota("Sem internet no file://", String(off)); sair(1); }
  console.log('  ✔ botão "Usar sem internet?" no file:// explica o http.server');
}

// verifica um código na aula aberta e devolve {ok, msg, saida}
async function verificar(id, titulo, codigo) {
  // só seguimos quando a aula aberta for a certa: o título dela no cabeçalho (.ahead h3) e o editor na tela
  await avalia(`location.hash = '#aula-${id}'`);
  let pronto = false;
  for (let i = 0; i < 60 && !pronto; i++) {
    pronto = await avalia(`(() => { const h = document.querySelector('#aula .ahead h3'); return !!h && h.textContent === ${JSON.stringify(titulo)} && !!document.getElementById('aed') && !!document.getElementById('achk'); })()`);
    if (!pronto) await dorme(250);
  }
  if (!pronto) return { ok: false, antes: true, msg: "a aula não abriu", saida: "" };
  await avalia(`(() => { const ed = document.getElementById('aed'); ed.value = ${JSON.stringify(codigo)}; ed.dispatchEvent(new Event('input', { bubbles: true }));
    const r = document.getElementById('ares'); r.hidden = true; r.textContent = ''; document.getElementById('achk').click(); })()`);
  const limite = Date.now() + 180000;
  while (Date.now() < limite) {
    await dorme(400);
    const r = await avalia(`(() => { const b = document.getElementById('achk'), r = document.getElementById('ares'), o = document.getElementById('aout');
      return b && !b.disabled && r && !r.hidden && r.textContent ? { msg: r.textContent, saida: o ? o.textContent : '' } : null; })()`);
    if (r) return { ok: r.msg.startsWith("✓"), antes: r.msg.includes("deu erro antes"), ...r };
  }
  return { ok: false, antes: true, msg: "sem resposta em 3 min", saida: "" };
}

let falhas = 0; const resumo = [];
const inicio = Date.now();
for (const e of alvos) {
  const t0 = Date.now();
  const s = await verificar(e.id, e.t, e.sol);
  const i = await verificar(e.id, e.t, e.start);
  const problemas = [];
  if (!s.ok) problemas.push(`solução não passou: ${s.msg}\n${s.saida.split("\n").slice(-6).join("\n")}`);
  if (i.ok) problemas.push("o código inicial passou na verificação");
  // no SQL, o código inicial costuma ter "SELECT ...": erro de sintaxe é esperado (igual ao dev/testar_exercicios.py)
  else if (i.antes && !(e.sql && i.saida.includes("Erro no SQL"))) problemas.push(`o código inicial deu erro antes da verificação: ${i.saida.split("\n").slice(-3).join(" | ")}`);
  const seg = ((Date.now() - t0) / 1000).toFixed(1);
  if (problemas.length) { resumo.push(`${e.id}: ${problemas.join(" / ").slice(0, 400)}`); falhas++; console.log(`  ✘ ${e.id} (${seg}s)`); problemas.forEach(p => console.log("     - " + p.replace(/\n/g, "\n       "))); }
  else console.log(`  ✔ ${e.id} (${seg}s)`);
}
// o painel do Streamlit: clica em "▶ Abrir o painel", segue a aba nova (streamlit.html, com o stlite)
// e espera as métricas calculadas a partir do coleta.csv da aula. Na tl-1, o botão do bloco da aula;
// na tl-5, o botão do exercício, com a solução no editor.
const PAINEIS = [
  { id: "tl-1", seletor: "#aula [data-stl]", espera: ["Total (GB)", "952.5", "ERP_PROD"] },
  { id: "tl-5", seletor: "#astl", editor: true, espera: ["Total (GB)", "952.5", "ERP_PROD"] },
  { id: "pg-6", seletor: "#astl", editor: true, espera: ["Em alerta", "Críticos", "Atenção"] },
];
for (const p of comStreamlit ? PAINEIS : []) {
  const t0 = Date.now();
  let msg = "";
  await avalia(`location.hash = '#aula-${p.id}'`);
  let botao = false;
  for (let i = 0; i < 60 && !botao; i++) { botao = await avalia(`!!document.querySelector(${JSON.stringify(p.seletor)})`); if (!botao) await dorme(250); }
  if (!botao) msg = `a aula ${p.id} não mostrou o botão ▶ Abrir o painel`;
  else {
    if (p.editor) await avalia(`(() => { const ed = document.getElementById('aed'); ed.value = window.AULAS.flatMap(m => m.aulas).find(a => a.id === ${JSON.stringify(p.id)}).ex.sol; ed.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    // fecha a aba de um painel anterior, para seguir a nova
    for (const x of (await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json()).filter(x => x.type === "page" && x.url.includes("streamlit.html")))
      await fetch(`http://127.0.0.1:${porta}/json/close/${x.id}`);
    // userGesture: como um clique de verdade (sem ele, o bloqueador de pop-ups barra o window.open)
    await cdp("Runtime.evaluate", { expression: `document.querySelector(${JSON.stringify(p.seletor)}).click()`, userGesture: true });
    let aba;
    for (let i = 0; i < 40 && !aba; i++) { await dorme(250); try { aba = (await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json()).find(x => x.type === "page" && x.url.includes("streamlit.html")); } catch {} }
    if (!aba) msg = "o botão não abriu a aba streamlit.html";
    else {
      const ws2 = new WebSocket(aba.webSocketDebuggerUrl); await new Promise(r => ws2.addEventListener("open", r, { once: true }));
      let s2 = 0; const p2 = new Map(); const erros2 = [];
      ws2.addEventListener("message", ev => { const m = JSON.parse(ev.data); if (m.id && p2.has(m.id)) { p2.get(m.id)(m); p2.delete(m.id); }
        if (m.method === "Runtime.exceptionThrown") erros2.push(m.params.exceptionDetails.exception?.description?.split("\n")[0] || m.params.exceptionDetails.text); });
      const cdp2 = (method, params = {}) => new Promise(r => { const id = ++s2; p2.set(id, r); ws2.send(JSON.stringify({ id, method, params })); });
      await cdp2("Runtime.enable");
      let texto = "";
      for (let i = 0; i < 180; i++) {
        await dorme(1000);
        texto = (await cdp2("Runtime.evaluate", { expression: "document.getElementById('root')?.innerText || ''", returnByValue: true })).result?.result?.value || "";
        if (p.espera.every(t => texto.includes(t))) break;
      }
      if (!p.espera.every(t => texto.includes(t))) msg = `o painel não mostrou ${p.espera.join(", ")} em 3 min. Texto: ${texto.replace(/\s+/g, " ").slice(0, 200)} ${erros2.join(" | ").slice(0, 300)}`;
      ws2.close();
    }
  }
  const seg = ((Date.now() - t0) / 1000).toFixed(1);
  if (msg) { falhas++; resumo.push(`Streamlit (${p.id}): ` + msg); console.log(`  ✘ Streamlit no navegador, ${p.id} (${seg}s)\n     - ${msg}`); }
  else console.log(`  ✔ Streamlit no navegador, ${p.id} (${seg}s)`);
}
if (erros.length) { console.log("\nErros de JavaScript na página:"); [...new Set(erros)].forEach(x => console.log("  " + x)); falhas += erros.length; resumo.push(...new Set(erros)); }
if (resumo.length) anota(`${falhas} problema(s)`, resumo.slice(0, 40).join("\n"));
console.log(`\n${falhas ? `${falhas} problema(s)` : "Tudo certo"} em ${((Date.now() - inicio) / 60000).toFixed(1)} min.`);
ws.close();
sair(falhas ? 1 : 0);
