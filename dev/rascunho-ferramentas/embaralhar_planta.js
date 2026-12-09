// uso: node embaralhar_planta.js <arquivos...>
// Linhas de quiz da Planta Web:  { p: "...", o: [...], c: N, exp: "..." },
// Leva a resposta certa para uma posição derivada do texto da pergunta (FNV-1a), sem mudar o resto.
const fs = require("fs");
const fraco = /^(nada|nenhum[a]?|tanto faz|enfeite|não|sim|erro|por estilo|estilo|sorte|não existe|nenhuma diferença)$/i;
let total = 0;
for (const alvo of process.argv.slice(2)) {
  const ls = fs.readFileSync(alvo, "utf8").split("\n");
  let n = 0;
  for (let i = 0; i < ls.length; i++) {
    const l = ls[i];
    const m = l.match(/^(\s*)(\{ p: .*\})(,?)(\r?)$/);
    if (!m) continue;
    let q; try { q = eval("(" + m[2] + ")"); } catch { continue; }
    if (!q || !Array.isArray(q.o) || typeof q.c !== "number") continue;
    for (const o of q.o) if (fraco.test(String(o).trim())) console.log("FRACA", alvo.split(/[\\/]/).pop(), "|", q.p.slice(0, 70), "|", o);
    let h = 2166136261; for (const ch of q.p + "|" + q.o.length) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    const pos = h % q.o.length;
    if (pos === q.c) continue;
    const certa = q.o[q.c], resto = q.o.filter((_, k) => k !== q.c);
    resto.splice(pos, 0, certa);
    const novo = `{ p: ${JSON.stringify(q.p)}, o: [${resto.map(x => JSON.stringify(x)).join(", ")}], c: ${pos}, exp: ${JSON.stringify(q.exp)} }`;
    // confere que só a ordem mudou
    const chk = eval("(" + novo + ")");
    if (chk.o[chk.c] !== certa || chk.p !== q.p || chk.exp !== q.exp) throw new Error("conferência falhou: " + q.p);
    ls[i] = m[1] + novo + m[3] + m[4];
    n++;
  }
  fs.writeFileSync(alvo, ls.join("\n"));
  total += n;
}
console.log(total, "perguntas com a resposta movida");
