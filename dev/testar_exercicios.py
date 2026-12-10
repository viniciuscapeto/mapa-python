# Chamado por dev/testar_exercicios.mjs (não rode direto).
# Cada exercício roda num diretório temporário novo e num namespace novo, como no Pyodide do site.
import ast, asyncio, contextlib, inspect, io, json, os, sys, tempfile

def executar(cod, nome, ns):
    # como o runPythonAsync do Pyodide: aceita await no nível de cima (usado nas aulas de API)
    r = eval(compile(cod, nome, "exec", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT), ns)
    if inspect.iscoroutine(r):
        asyncio.run(r)

def rodar(ex, qual):
    ns, out = {"__name__": "__main__"}, io.StringIO()
    os.chdir(tempfile.mkdtemp())
    try:
        with contextlib.redirect_stdout(out):
            for nome, cod in zip(("prelude", "prep"), ex["pre"]):
                if cod:
                    executar(cod, f"<{nome}>", ns)
            executar(ex[qual]["user"], "<user>", ns)
        ns["_saida"] = out.getvalue().rstrip("\n")
        with contextlib.redirect_stdout(io.StringIO()):
            executar(ex[qual]["check"], "<check>", ns)
        return "passa"
    except AssertionError as e:
        return "falha: " + str(e)[:90]
    except BaseException as e:
        return f"ERRO {type(e).__name__}: {e}"[:110]

falhas = 0
lista = json.load(open(sys.argv[1], encoding="utf-8"))
for ex in lista:
    sol, start = rodar(ex, "sol"), rodar(ex, "start")
    # no SQL o código inicial é um modelo ("SELECT ...") e pode falhar já na execução
    ok = sol == "passa" and (start.startswith("falha") or (ex["sql"] and start.startswith("ERRO OperationalError")))
    falhas += not ok
    print(("ok  " if ok else "XX  ") + ex["id"].ljust(8), "| sol:", sol, "| start:", start)
print(f"\n{len(lista)} exercícios: " + ("tudo certo." if not falhas else f"{falhas} problema(s)."))
sys.exit(1 if falhas else 0)
