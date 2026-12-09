# Chamado por dev/testar_exercicios.mjs (não rode direto).
# Cada exercício roda num diretório temporário novo e num namespace novo, como no Pyodide do site.
import contextlib, io, json, os, sys, tempfile

def rodar(ex, qual):
    ns, out = {"__name__": "__main__"}, io.StringIO()
    os.chdir(tempfile.mkdtemp())
    try:
        with contextlib.redirect_stdout(out):
            for nome, cod in zip(("prelude", "prep"), ex["pre"]):
                if cod:
                    exec(compile(cod, f"<{nome}>", "exec"), ns)
            exec(compile(ex[qual]["user"], "<user>", "exec"), ns)
        ns["_saida"] = out.getvalue().rstrip("\n")
        with contextlib.redirect_stdout(io.StringIO()):
            exec(compile(ex[qual]["check"], "<check>", "exec"), ns)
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
