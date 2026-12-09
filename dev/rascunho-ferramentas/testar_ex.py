# uso: python testar_ex.py exercicios.json   (lista de {id, start, sol, check})
import contextlib, io, json, sys
falhas = 0
for ex in json.load(open(sys.argv[1], encoding="utf-8")):
    res = {}
    for qual in ("sol", "start"):
        ns, out = {}, io.StringIO()
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                exec(compile(ex.get("pre", ""), "<pre>", "exec"), ns)
            with contextlib.redirect_stdout(out):
                exec(compile(ex[qual], "<" + qual + ">", "exec"), ns)
            ns["_saida"] = out.getvalue().rstrip("\n")
            exec(compile(ex["check"], "<check>", "exec"), ns)
            res[qual] = "passa"
        except AssertionError as e:
            res[qual] = "falha: " + str(e)[:90]
        except Exception as e:
            res[qual] = f"ERRO {type(e).__name__}: {e}"[:110]
    ok = res["sol"] == "passa" and res["start"].startswith("falha")
    falhas += not ok
    print(("ok  " if ok else "XX  ") + ex["id"], "| sol:", res["sol"], "| start:", res["start"])
print("tudo certo" if not falhas else f"{falhas} problema(s)")
sys.exit(1 if falhas else 0)
