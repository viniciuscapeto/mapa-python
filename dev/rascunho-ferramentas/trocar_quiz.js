// uso: node trocar_quiz.js <arquivo-da-aula.js> <novas-linhas.txt>
// Cada linha de novas-linhas.txt é uma pergunta completa no formato do arquivo:
// ["pergunta",["op A","op B",...],indiceCerto,"explicação"],
// A pergunta (primeiro texto) identifica a linha antiga que será trocada.
const fs = require("fs");
const [alvo, novas] = process.argv.slice(2);
let src = fs.readFileSync(alvo, "utf8");
const linhas = fs.readFileSync(novas, "utf8").split(/\r?\n/).filter(l => l.trim().startsWith('["'));
let n = 0, erros = 0;
for (const nova of linhas) {
  const corpo = nova.trim().replace(/,$/, "");
  let q;
  try { q = eval(corpo); } catch (e) { console.error("linha inválida:", nova.slice(0, 80), e.message); erros++; continue; }
  if (!Array.isArray(q) || q.length !== 4 || !Array.isArray(q[1]) || !(q[2] >= 0 && q[2] < q[1].length)) { console.error("formato errado:", nova.slice(0, 80)); erros++; continue; }
  const prefixo = nova.trim().slice(0, nova.trim().indexOf('",[') + 1);
  let corpoFinal = corpo;
  if (process.argv.includes("--embaralhar")) {
    let h = 0; for (const ch of q[0]) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const pos = h % q[1].length, certa = q[1][q[2]], resto = q[1].filter((_, i) => i !== q[2]);
    resto.splice(pos, 0, certa);
    corpoFinal = "[" + JSON.stringify(q[0]) + "," + JSON.stringify(resto) + "," + pos + "," + JSON.stringify(q[3]) + "]";
  }
  const idx = src.split("\n").map((l, i) => l.trim().startsWith(prefixo) ? i : -1).filter(i => i >= 0);
  if (idx.length !== 1) { console.error(`pergunta achada ${idx.length}x:`, prefixo.slice(0, 80)); erros++; continue; }
  const ls = src.split("\n");
  const velha = ls[idx[0]];
  const fimVirgula = /\],?\s*$/.test(velha) && velha.trimEnd().endsWith(",");
  ls[idx[0]] = corpoFinal +(fimVirgula ? "," : "") + (velha.endsWith("\r") ? "\r" : "");
  src = ls.join("\n"); n++;
}
fs.writeFileSync(alvo, src);
console.log(`${n} trocadas, ${erros} erros`);
if (erros) process.exit(1);
