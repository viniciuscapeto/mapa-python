// Monta um projeto falso com os arquivos que as aulas do m13 mandam criar (versão final de cada um).
// uso: node montar_fixture.js <planta-web> <destino>
const fs = require("fs"), path = require("path");
const [raiz, dest] = process.argv.slice(2);
global.window = { MODULOS: [] }; global.R = String.raw;
require(path.join(raiz, "aulas", "m13-projeto.js"));
const mod = window.MODULOS.find(m => m.id === "projeto");
const arquivos = {};
for (const a of mod.aulas) {
  for (const m of String(a.body).replace(/\r/g, "").matchAll(/^~~~[a-z]+ \| ([^\n]+)\n([\s\S]*?)\n~~~[ \t]*$/gm)) {
    const cap = m[1].trim();
    const p = cap.split(" (")[0].trim();
    if (!/[./]/.test(p) || /\s/.test(p) || p.endsWith("/")) continue;
    if (/acréscimo|alteraç|trecho/.test(cap)) { arquivos[p] = (arquivos[p] || "") + "\n" + m[2]; continue; }
    arquivos[p] = m[2];
  }
}
fs.rmSync(dest, { recursive: true, force: true });
for (const [p, t] of Object.entries(arquivos)) {
  if (p === "package.json") continue;
  const f = path.join(dest, p);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, t);
}
// package.json com tudo que as aulas instalam
const pkg = {
  name: "diario-estudos", private: true, packageManager: "pnpm@10.20.0",
  scripts: { dev: "next dev", build: "next build", start: "next start", lint: "eslint", typecheck: "tsc --noEmit",
    "db:generate": "drizzle-kit generate", "db:migrate": "drizzle-kit migrate", "db:studio": "drizzle-kit studio", "db:seed": "tsx --env-file=.env.local db/seed.ts",
    test: "vitest", "test:run": "vitest run", e2e: "playwright test" },
  dependencies: { next: "16.0.7", react: "19.2.0", "react-dom": "19.2.0", "drizzle-orm": "*", postgres: "*", "server-only": "*", zod: "*", "better-auth": "*" },
  devDependencies: { "drizzle-kit": "*", tsx: "*", dotenv: "*", vitest: "*", "@vitejs/plugin-react": "*", jsdom: "*", "@testing-library/react": "*", "@testing-library/dom": "*", "@testing-library/jest-dom": "*", "vite-tsconfig-paths": "*", "@playwright/test": "*" }
};
fs.writeFileSync(path.join(dest, "package.json"), JSON.stringify(pkg, null, 2));
// o que o create-next-app e o shadcn geram e a aula não mostra
const extra = {
  "pnpm-lock.yaml": "lockfileVersion: '9.0'\n",
  "components.json": "{}",
  ".gitignore": "node_modules\n.next\n.env*\n!.env.example\ntest-results/\nplaywright-report/\ne2e/.auth/\n",
  "drizzle/0000_inicio.sql": "create table x();",
  "db/auth-schema.ts": "export const user = 1;",
};
for (const n of ["button", "card", "input", "label", "textarea"]) extra[`components/ui/${n}.tsx`] = "export {}";
extra[".env.local"] = (arquivos[".env.local"] || "").replace("cole-aqui-um-segredo-aleatorio-de-32-ou-mais-caracteres", "k".repeat(44));
for (const [p, t] of Object.entries(extra)) { const f = path.join(dest, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); }
console.log(Object.keys(arquivos).sort().join("\n"));
