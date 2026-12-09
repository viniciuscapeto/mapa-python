// uso: node embaralhar_tudo.js <arquivo.js>
// Em toda linha de quiz ["perg",[...],1,"exp"], leva a resposta certa para uma posição
// derivada do texto da pergunta (determinística). As outras opções mantêm a ordem relativa.
const fs = require("fs");
const alvo = process.argv[2];
const ls = fs.readFileSync(alvo, "utf8").split("\n");
let n = 0;
for (let i = 0; i < ls.length; i++) {
  const l = ls[i], t = l.trim();
  if (!t.startsWith('["')) continue;
  const cr = l.endsWith("\r") ? "\r" : "";
  const virg = t.replace(/\r$/, "").endsWith(",");
  let q;
  try { q = eval(t.replace(/\r$/, "").replace(/,$/, "")); } catch { continue; }
  if (!Array.isArray(q) || q.length !== 4 || !Array.isArray(q[1]) || !(q[2] >= 0)) continue;
  let h = 2166136261; for (const ch of q[0] + "|" + q[1].length) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const pos = h % q[1].length;
  if (pos === q[2]) continue;
  const certa = q[1][q[2]], resto = q[1].filter((_, k) => k !== q[2]);
  resto.splice(pos, 0, certa);
  ls[i] = "[" + JSON.stringify(q[0]) + "," + JSON.stringify(resto) + "," + pos + "," + JSON.stringify(q[3]) + "]" + (virg ? "," : "") + cr;
  n++;
}
fs.writeFileSync(alvo, ls.join("\n"));
console.log(alvo, n, "perguntas com a resposta movida");
