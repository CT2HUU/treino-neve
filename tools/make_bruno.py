import json, sys, copy
src, dst = sys.argv[1], sys.argv[2]
w = json.load(open(src))
b = copy.deepcopy(w)
b["perfil"] = {
  "id": "bruno", "nome": "Bruno", "nascimento": 1983, "altura_m": 1.72, "peso_kg": 69,
  "suposicoes": [
    "Sem lesões atuais (confirmado pelo Bruno)",
    "Sem doença cardíaca nem tensão alta conhecidas (a confirmar; o exame médico de piloto ajuda)",
    "Já esquiou antes, não é iniciante (confirmado pelo Bruno)",
    "20 anos sem treino regular: começa no nível 1 e sobe com mais calma do que o perfil 2",
    "Treina sobretudo logo após acordar, muitas vezes a horas estranhas: aquecimento sempre completo"
  ],
  "enfase": "Voltar ao exercício sem lesões: técnica primeiro, resistência das pernas na posição de ski, core e equilíbrio. Sem corrida. Sessão Leve sem culpa depois de voos noturnos."
}
b["regras_adaptativas"]["nivel_inicial"] = 1
caps = [3, 6, 8, 5]
for f, c in zip(b["fases"], caps):
    f["nivel_max"] = c
b["regras_adaptativas"]["cansaco"] = "Botão 'Estou cansado' (voo noturno, acordar às 2h30, jet lag): faz a sessão Leve sem penalização."
s = json.dumps(b, ensure_ascii=False, indent=1)
for a, c in [("Deitada", "Deitado"), ("deitada", "deitado"), ("mais alta", "mais alto"), ("cansada", "cansado"), ("fresca", "fresco")]:
    s = s.replace(a, c)
open(dst, "w").write(s)
print("ok")
