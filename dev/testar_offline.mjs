// Confere o modo sem internet (sw.js + o botão "⤓ Preparar para usar sem internet"), num Chrome de verdade:
//   1. com internet: abre o site por HTTP e clica no botão (sem abrir nenhum painel: o botão guarda o stlite);
//   2. fecha o Chrome e abre de novo, com o MESMO perfil, mas SEM rede (o DNS só resolve 127.0.0.1, e sem proxy);
//   3. sem rede: confere que a internet está mesmo cortada, resolve exercícios que usam pandas, pyarrow, polars,
//      DuckDB, SQL, FastAPI, pydantic e o Streamlit (AppTest), e abre os 3 painéis do Streamlit (tl-1, tl-5, pg-6).
// Uso: node dev/testar_offline.mjs        (variável CHROME: caminho do Chrome, se ele não for achado sozinho)
// Rode UM teste de navegador por vez (como o dev/testar_navegador.mjs, ele fecha os Chromes que abriu pelo perfil).
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { join, dirname, resolve, extname, normalize, basename } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const EXERCICIOS = ["in-1", "sb-1", "pd-1", "lk-5", "lk-6", "lk-7", "tl-2", "tl-3", "tl-5", "p2-4"];
const CHROME = [process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(p => p && existsSync(p));
if (!CHROME) { console.error("Não achei o Chrome. Informe o caminho na variável CHROME."); process.exit(2); }

const dorme = ms => new Promise(r => setTimeout(r, ms));
const anota = (titulo, texto) => { if (process.env.GITHUB_ACTIONS) console.log(`::error title=${titulo}::${String(texto).replace(/%/g, "%25").replace(/\r?\n/g, "%0A")}`); };
const perfil = mkdtempSync(join(tmpdir(), "mp-chrome-offline-"));
function matarPeloPerfil() {
  const marca = basename(perfil);
  if (process.platform === "win32")
    spawnSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", `Get-CimInstance Win32_Process -Filter "name='${basename(CHROME)}'" | Where-Object { $_.CommandLine -like '*${marca}*' } | ForEach-Object { taskkill /PID $_.ProcessId /T /F | Out-Null }`], { stdio: "ignore" });
  else spawnSync("pkill", ["-9", "-f", marca], { stdio: "ignore" });
}
process.on("exit", matarPeloPerfil);

// servidor estático mínimo; fica de pé nas duas fases (o service worker é da origem 127.0.0.1:porta)
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };
const servidor = createServer((req, res) => {
  let caminho = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (caminho.endsWith("/")) caminho += "index.html";
  const arq = normalize(join(raiz, caminho));
  if (!arq.startsWith(raiz) || !existsSync(arq) || !statSync(arq).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TIPOS[extname(arq)] || "application/octet-stream" });
  res.end(readFileSync(arq));
});
await new Promise(r => servidor.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${servidor.address().port}/index.html`;
const sair = code => { servidor.close(); process.exit(code); };

// abre o Chrome e devolve funções para falar com a aba (Chrome DevTools Protocol)
async function abrirChrome(extras) {
  const porta = 9300 + Math.floor(Math.random() * 600);
  spawn(CHROME, [...(process.platform === "linux" ? ["--no-sandbox"] : []), `--remote-debugging-port=${porta}`, "--headless=new",
    `--user-data-dir=${perfil}`, "--no-first-run", "--disable-gpu", "--window-size=1280,900", ...extras, "about:blank"], { stdio: "ignore" });
  let alvo;
  for (let i = 0; i < 180 && !alvo; i++) {
    await dorme(250);
    try { alvo = (await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json()).find(t => t.type === "page"); } catch {}
  }
  if (!alvo) throw new Error("o Chrome não abriu");
  const conecta = async url => {
    const ws = new WebSocket(url); await new Promise(r => ws.addEventListener("open", r, { once: true }));
    let seq = 0; const pend = new Map();
    ws.addEventListener("message", ev => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
    const cdp = (method, params = {}) => new Promise(r => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
    const avalia = async (expr, gesto = false) => (await cdp("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true, userGesture: gesto })).result?.result?.value;
    await cdp("Runtime.enable");
    return { ws, cdp, avalia };
  };
  const aba = await conecta(alvo.webSocketDebuggerUrl);
  const abas = async () => (await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json()).filter(x => x.type === "page");
  // fecha pelo próprio Chrome (Browser.close), para o cache do service worker ser gravado no disco
  const fechar = async () => {
    try { const v = await (await fetch(`http://127.0.0.1:${porta}/json/version`)).json(); const b = await conecta(v.webSocketDebuggerUrl); b.cdp("Browser.close"); } catch {}
    for (let i = 0; i < 40; i++) { await dorme(250); try { await fetch(`http://127.0.0.1:${porta}/json/version`); } catch { break; } }
    await dorme(1500); matarPeloPerfil();
  };
  return { ...aba, abas, conecta, fechar };
}

async function abrirSite(c) {
  await c.cdp("Page.navigate", { url: base });
  for (let i = 0; i < 60 && !(await c.avalia("!!(window.AULAS && document.getElementById('aula'))")); i++) await dorme(250);
}
async function verificar(c, id) {
  const a = await c.avalia(`(() => { const a = window.AULAS.flatMap(m => m.aulas).find(x => x.id === ${JSON.stringify(id)}); return a && { t: a.t, sol: a.ex.sol }; })()`);
  if (!a) return "exercício não encontrado";
  await c.avalia(`location.hash = '#aula-${id}'`);
  for (let i = 0; i < 60; i++) {
    if (await c.avalia(`(() => { const h = document.querySelector('#aula .ahead h3'); return !!h && h.textContent === ${JSON.stringify(a.t)} && !!document.getElementById('achk'); })()`)) break;
    await dorme(250);
  }
  await c.avalia(`(() => { const ed = document.getElementById('aed'); ed.value = ${JSON.stringify(a.sol)}; ed.dispatchEvent(new Event('input', { bubbles: true }));
    const r = document.getElementById('ares'); r.hidden = true; r.textContent = ''; document.getElementById('achk').click(); })()`);
  for (let fim = Date.now() + 180000; Date.now() < fim;) {
    await dorme(400);
    const r = await c.avalia(`(() => { const b = document.getElementById('achk'), r = document.getElementById('ares'), o = document.getElementById('aout');
      return b && !b.disabled && r && !r.hidden && r.textContent ? { msg: r.textContent, saida: o ? o.textContent : '' } : null; })()`);
    if (r) return r.msg.startsWith("✓") ? "" : `${r.msg} | ${r.saida.split("\n").slice(-3).join(" | ")}`;
  }
  return "sem resposta em 3 min";
}
// "▶ Abrir o painel": o bloco da tl-1, ou o exercício (tl-5, pg-6) com a solução no editor;
// segue a aba streamlit.html e espera os textos do painel (os mesmos do dev/testar_navegador.mjs)
const PAINEIS = [
  { id: "tl-1", seletor: "#aula [data-stl]", espera: ["Total (GB)", "952.5", "ERP_PROD"], elementos: ["stDataFrame", "stVegaLiteChart"] },
  { id: "tl-5", seletor: "#astl", editor: true, espera: ["Total (GB)", "952.5", "ERP_PROD"] },
  { id: "pg-6", seletor: "#astl", editor: true, espera: ["Em alerta", "Críticos", "Atenção"], elementos: ["stDataFrame", "stTabs"] },
];
async function painel(c, p) {
  await c.avalia(`location.hash = '#aula-${p.id}'`);
  for (let i = 0; i < 60 && !(await c.avalia(`!!document.querySelector(${JSON.stringify(p.seletor)})`)); i++) await dorme(250);
  if (p.editor) await c.avalia(`(() => { const ed = document.getElementById('aed'); ed.value = window.AULAS.flatMap(m => m.aulas).find(a => a.id === ${JSON.stringify(p.id)}).ex.sol; ed.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await c.avalia(`document.querySelector(${JSON.stringify(p.seletor)}).click()`, true);
  let aba;
  for (let i = 0; i < 40 && !aba; i++) { await dorme(250); aba = (await c.abas()).find(x => x.url.includes("streamlit.html")); }
  if (!aba) return "o botão não abriu a aba streamlit.html";
  const t = await c.conecta(aba.webSocketDebuggerUrl);
  let texto = "";
  for (let i = 0; i < 180; i++) {
    await dorme(1000);
    texto = (await t.avalia("document.getElementById('root')?.innerText || ''")) || "";
    if (p.espera.every(x => texto.includes(x))) break;
  }
  // a tabela e o gráfico são pedaços da tela que o stlite só baixa quando aparecem: têm de estar guardados também
  let faltam = p.elementos || [];
  for (let i = 0; i < 40 && faltam.length; i++) {
    faltam = (await t.avalia(`${JSON.stringify(faltam)}.filter(id => !document.querySelector('[data-testid="' + id + '"] canvas, [data-testid="' + id + '"] svg, [data-testid="' + id + '"] [role="tab"]'))`)) || [];
    if (faltam.length) await dorme(500);
  }
  const ids = faltam.length ? await t.avalia(`[...new Set([...document.querySelectorAll("[data-testid]")].map(e => e.dataset.testid))].join(" ")`) : "";
  await t.cdp("Page.close").catch(() => {}); t.ws.close();
  if (!p.espera.every(x => texto.includes(x))) return `o painel não mostrou ${p.espera.join(", ")}: ${texto.replace(/\s+/g, " ").slice(0, 200)}`;
  return faltam.length ? `o painel não desenhou ${faltam.join(", ")} (na tela: ${ids})` : "";
}

const falhas = [];
const falha = (o, msg) => { falhas.push(`${o}: ${msg}`); console.log(`  ✘ ${o}\n     - ${msg}`); };
const t0 = Date.now();
try {
  // 1. com internet: registra o service worker, prepara e guarda o stlite
  console.log(`1. com internet · ${base}`);
  let c = await abrirChrome([]);
  await abrirSite(c);
  let sw = false;
  for (let i = 0; i < 80 && !sw; i++) { sw = await c.avalia("navigator.serviceWorker.ready.then(() => true)"); if (!sw) await dorme(250); }
  await abrirSite(c);   // de novo, agora com a página (e o worker do Python) sob o service worker
  const controlada = await c.avalia("!!navigator.serviceWorker.controller");
  if (!controlada) falha("service worker", "a página não ficou sob o service worker");
  await c.avalia("window.confirm = () => true; document.getElementById('aoff').click()");
  let msg = "";
  for (let fim = Date.now() + 900000; Date.now() < fim && !msg;) { await dorme(1000); msg = await c.avalia("(() => { const m = document.getElementById('aoffmsg'); return m && !m.hidden ? m.textContent : ''; })()"); }
  const mb = await c.avalia("navigator.storage.estimate().then(e => Math.round(e.usage / 1048576))");
  if (msg.startsWith("Pronto")) console.log(`  ✔ preparar para usar sem internet (${((Date.now() - t0) / 1000).toFixed(0)}s, ${mb} MB guardados): ${msg}`); else falha("preparar", msg || "não terminou em 15 min");
  // nenhum painel foi aberto com internet: o stlite tem de ter sido guardado só pelo botão
  await c.fechar();

  // 2. sem rede: o DNS só resolve 127.0.0.1, e sem proxy
  console.log("2. sem internet");
  c = await abrirChrome(["--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1"]);
  await abrirSite(c);
  const rede = await c.avalia(`fetch("https://pypi.org/simple/?x=" + Date.now()).then(() => "abriu", () => "bloqueado")`);
  if (rede !== "bloqueado") falha("rede", "a internet não foi cortada (o teste não vale)");
  for (const id of EXERCICIOS) {
    const t = Date.now(), r = await verificar(c, id);
    if (r) falha(id, r); else console.log(`  ✔ ${id} sem internet (${((Date.now() - t) / 1000).toFixed(1)}s)`);
  }
  for (const p of PAINEIS) {
    const t = Date.now(), r = await painel(c, p);
    if (r) falha(`painel ${p.id} sem internet`, r); else console.log(`  ✔ painel do Streamlit da ${p.id} sem internet (${((Date.now() - t) / 1000).toFixed(1)}s)`);
  }
  await c.fechar();
} catch (e) { falha("teste", e.stack || String(e)); }

if (falhas.length) anota(`${falhas.length} problema(s) no modo sem internet`, falhas.join("\n"));
console.log(`\n${falhas.length ? `${falhas.length} problema(s)` : "Tudo certo"} em ${((Date.now() - t0) / 60000).toFixed(1)} min.`);
sair(falhas.length ? 1 : 0);
