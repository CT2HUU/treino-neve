# Treino para a neve

Web app (PWA) de treino de ~15 min/dia com o peso do corpo, para preparar uma semana de ski. Dois perfis, animações de cada exercício, adaptação automática do nível, funciona offline e instala-se no ecrã inicial do telemóvel.

- `docs/` é o site estático (abre `index.html`). Os dados ficam no `localStorage` do telemóvel.
- `docs/data.js` é gerado a partir dos perfis JSON (guardados fora do repositório). As datas das fases ficam como "dias antes da partida"; a data da viagem escolhe-se na app e fica só no telemóvel.
- `docs/figures.js` define as poses das animações (bonecos de palitos em SVG).
- Ao publicar alterações, muda `CACHE` em `docs/sw.js` para os telemóveis apanharem a nova versão.
