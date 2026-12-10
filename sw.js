/* Service worker do Mapa Python: guarda no navegador o que o site baixa (o próprio site, o Python do
   navegador e os pacotes), para as aulas funcionarem sem internet depois da primeira vez.
   - Arquivos com versão no endereço (o Pyodide em cdn.jsdelivr.net/pyodide/vX, o stlite em @stlite/...@X,
     os pacotes do PyPI em files.pythonhosted.org): nunca mudam, então vêm do cache primeiro.
   - O site e as listas de versões do PyPI: da rede primeiro (para as atualizações chegarem), e do cache
     quando não há internet.
   Só funciona com o site servido por HTTP(S): aberto direto do disco (file://), o navegador não usa service worker. */
const CACHE = "mapa-python-v1";
const IMUTAVEL = [
  /^https:\/\/cdn\.jsdelivr\.net\/pyodide\/v\d[^/]*\//,
  /^https:\/\/cdn\.jsdelivr\.net\/npm\/[^/]+@\d[^/]*\//,
  /^https:\/\/cdn\.jsdelivr\.net\/npm\/@[^/]+\/[^/]+@\d[^/]*\//,
  /^https:\/\/files\.pythonhosted\.org\//,
];
const REDE_PRIMEIRO = /^https:\/\/(pypi\.org|cdn\.jsdelivr\.net)\//;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || r.headers.has("range")) return;
  const url = r.url;
  if (IMUTAVEL.some(re => re.test(url))) e.respondWith(cachePrimeiro(r));
  else if (url.startsWith(self.location.origin + "/") || REDE_PRIMEIRO.test(url)) e.respondWith(redePrimeiro(r));
});

const guarda = (c, r, resp) => { if (resp.ok && resp.type !== "opaque") c.put(r, resp.clone()).catch(() => {}); return resp; };

async function cachePrimeiro(r) {
  const c = await caches.open(CACHE);
  const achou = await c.match(r, { ignoreVary: true });
  return achou || guarda(c, r, await fetch(r));
}

async function redePrimeiro(r) {
  const c = await caches.open(CACHE);
  try {
    return guarda(c, r, await fetch(r));
  } catch (err) {
    const achou = await c.match(r, { ignoreVary: true, ignoreSearch: r.mode === "navigate" });
    if (achou) return achou;
    throw err;
  }
}
