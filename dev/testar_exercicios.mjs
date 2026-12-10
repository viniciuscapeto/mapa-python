// Confere todos os exercícios do site com o Python de verdade (fora do navegador).
// Para cada exercício: a solução (sol) precisa passar na verificação e o código inicial (start) precisa falhar com AssertionError.
// Monta as partes do mesmo jeito que aulas/motor.js (PRELUDE + prep + código + check) e chama dev/testar_exercicios.py.
// Uso:  node dev/testar_exercicios.mjs [id-da-aula ...]      (Python: variável PYTHON, senão "py -3" no Windows e "python3" fora dele)
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import vm from "node:vm";
const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(raiz, "index.html"), "utf8");
const arquivos = [...html.matchAll(/<script src="(aulas\/m\d[^"]*\.js)"><\/script>/g)].map(m => m[1]);
const ctx = { window: {} }; vm.createContext(ctx);
for (const f of arquivos) vm.runInContext(readFileSync(join(raiz, f), "utf8"), ctx, { filename: f });
const motor = readFileSync(join(raiz, "aulas/motor.js"), "utf8");
const constante = nome => vm.runInNewContext(motor.match(new RegExp(`const ${nome}=(String\\.raw\`[\\s\\S]*?\`);`))[1]);
const PRELUDE = constante("PRELUDE"), STL_PRE = constante("STL_PRE");
const filtro = process.argv.slice(2);
const lista = [];
for (const m of ctx.window.AULAS) for (const a of m.aulas) {
  if (!a.ex || (filtro.length && !filtro.includes(a.id))) continue;
  const prep = a.prep ?? m.prep ?? "";
  const modo = a.ex.mode;
  const partes = codigo => modo === "sql"
    ? { user: `_mostrar(_db, ${JSON.stringify(codigo)})`, check: `_comparar(_db, ${JSON.stringify(codigo)}, ${JSON.stringify(a.ex.sol)}, ${a.ex.ordem ? "True" : "False"})` }
    : modo === "stl" ? { user: `_rodar_painel(${JSON.stringify(codigo)})`, check: a.ex.check }   // painel: roda pelo AppTest
    : { user: codigo, check: a.ex.check };
  const pre = [["prelude", PRELUDE], ["prep", prep], ...(modo === "stl" ? [["stl", STL_PRE]] : [])];
  lista.push({ id: a.id, sql: modo === "sql", pre, sol: partes(a.ex.sol), start: partes(a.ex.start) });
}
if (!lista.length) { console.error("Nenhum exercício encontrado."); process.exit(1); }
const arq = join(mkdtempSync(join(tmpdir(), "exercicios-")), "exercicios.json");
writeFileSync(arq, JSON.stringify(lista));
const [cmd, ...args] = (process.env.PYTHON || (process.platform === "win32" ? "py -3" : "python3")).split(" ");
const r = spawnSync(cmd, [...args, join(raiz, "dev/testar_exercicios.py"), arq], { stdio: "inherit" });
process.exit(r.status ?? 1);
