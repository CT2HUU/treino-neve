"""Gera app/data.js a partir dos perfis JSON.
As datas absolutas das fases são convertidas em dias antes da partida, para que
nenhuma data da viagem fique nos ficheiros públicos. A data real é escolhida na app
e fica só no telemóvel."""
import json, sys, re, datetime as dt
src, out = sys.argv[1], sys.argv[2]
D = lambda s: dt.date.fromisoformat(s)
profiles = []
for name in ("perfil-bruno.json", "perfil-mulher.json"):
    p = json.load(open(f"{src}/{name}"))
    ski = D(p["fases"][-1]["ate"]) + dt.timedelta(days=1)  # a viagem começa no dia a seguir à última fase
    for f in p["fases"]:
        f["dias_antes_de"] = (ski - D(f.pop("de"))).days
        f["dias_antes_ate"] = (ski - D(f.pop("ate"))).days
    s = json.dumps(p, ensure_ascii=False)
    s = re.sub(r"\b\d{1,2} (de )?(dez|jan|fev)\w*:? ?descanso", "Véspera da viagem: descanso", s)
    assert not re.search(r"20\d\d-\d\d-\d\d|\b\d{1,2} (de )?(dez|jan|fev)", s), "ainda há datas"
    profiles.append(json.loads(s))
open(out, "w").write("// Gerado por tools/build_data.py. Não editar à mão.\nwindow.PERFIS = " + json.dumps(profiles, ensure_ascii=False) + ";\n")
print("profiles:", [p["perfil"]["id"] for p in profiles], [f["dias_antes_de"] for f in profiles[0]["fases"]])
