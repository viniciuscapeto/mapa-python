// node gerar_projeto.js modelo.js pasta_do_projeto saida.js
const fs=require("fs"),path=require("path");
const [,,modelo,pasta,saida]=process.argv;
let t=fs.readFileSync(modelo,"utf8");
t=t.replace(/@@ARQ:([^@]+)@@/g,(_,nome)=>{
  const c=fs.readFileSync(path.join(pasta,nome),"utf8").replace(/\r\n/g,"\n").replace(/\s+$/,"");
  if(c.includes("`")||c.includes("${"))throw new Error(nome+" tem ` ou ${, que quebram o String.raw");
  if(/^~~~/m.test(c))throw new Error(nome+" tem ~~~");
  return c;
});
if(/@@ARQ/.test(t))throw new Error("marcador sobrando");
fs.writeFileSync(saida,t);console.log("ok",saida,t.length,"bytes");
