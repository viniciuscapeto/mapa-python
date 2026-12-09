// Conta módulos, aulas, exercícios e minutos e grava total.json (lido pela página central de estudos).
// Rode depois de acrescentar ou remover aulas:  node dev/total.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
/* usa a mesma ordem de carregamento do index.html */
const html = readFileSync(join(raiz, "index.html"), "utf8");
const arquivos = [...html.matchAll(/<script src="(aulas\/m\d[^"]*\.js)"><\/script>/g)].map(m => m[1]);
const ctx = { window: {} }; vm.createContext(ctx);
for (const f of arquivos) vm.runInContext(readFileSync(join(raiz, f), "utf8"), ctx, { filename: f });
const mods = ctx.window.AULAS || [];
const aulas = mods.flatMap(m => m.aulas);
const r = { modulos: mods.length, aulas: aulas.length, exercicios: aulas.filter(a => a.ex).length, minutos: aulas.reduce((s, a) => s + (a.min || 0), 0) };
writeFileSync(join(raiz, "total.json"), JSON.stringify(r) + "\n");
for (const m of mods) console.log(m.id.padEnd(4), String(m.aulas.length).padStart(2), "aulas", String(m.aulas.filter(a => a.ex).length).padStart(2), "exercícios ·", m.t);
console.log(r);
