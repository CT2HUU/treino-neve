# Treino para a neve

Web app (PWA) de treino de ~15 min/dia com o peso do corpo, para preparar uma semana de ski. Dois perfis, animações de cada exercício, adaptação automática do nível, funciona offline e instala-se no ecrã inicial do telemóvel.


**Abrir a app:** https://ct2huu.github.io/treino-neve/

## Tour da app

Capturas tiradas num ecrã de telemóvel, com dados de demonstração (datas e valores inventados).

<table>
<tr><td width="33%" valign="top"><img src="tour/01-data-da-viagem.png" width="240" alt="Primeira vez"><br><b>Primeira vez</b><br><sub>A app pergunta quando partes para a neve. A data fica só no telemóvel.</sub></td><td width="33%" valign="top"><img src="tour/02-inicio.png" width="240" alt="Ecrã inicial"><br><b>Ecrã inicial</b><br><sub>Contagem até à neve, fase do plano, treino de hoje com o nível e as razões, e os botões Começar, Estou cansado (Leve) e Treino extra.</sub></td><td width="33%" valign="top"><img src="tour/03-evolucao.png" width="240" alt="Histórico e evolução"><br><b>Histórico e evolução</b><br><sub>Últimos 14 dias, nível atual e gráficos da FC média e das calorias de cada treino (toca num ponto para ver o detalhe).</sub></td></tr>
<tr><td width="33%" valign="top"><img src="tour/04-treino-extra.png" width="240" alt="Treino extra"><br><b>Treino extra</b><br><sub>Escolhe 10, 15 ou 20 min. Conta como Leve, como treino do dia, ou soma ao treino já feito.</sub></td><td width="33%" valign="top"><img src="tour/05-plano-da-sessao.png" width="240" alt="Plano da sessão"><br><b>Plano da sessão</b><br><sub>Todos os exercícios do dia, com tempo, repetições e a versão adequada ao teu nível.</sub></td><td width="33%" valign="top"><img src="tour/06-aquecimento.png" width="240" alt="Durante o exercício"><br><b>Durante o exercício</b><br><sub>Animação a marcar o ritmo, tempo do exercício, tempo que falta para o fim, pontos-chave e "Como fazer".</sub></td></tr>
<tr><td width="33%" valign="top"><img src="tour/07-a-seguir.png" width="240" alt="Transição"><br><b>Transição</b><br><sub>Uns segundos para mudar de posição, com o exercício seguinte já animado.</sub></td><td width="33%" valign="top"><img src="tour/08-muda-de-lado.png" width="240" alt="Troca de lado"><br><b>Troca de lado</b><br><sub>A meio dos exercícios por lados, o tempo para 3 s para te virares. Cada lado tem o tempo inteiro.</sub></td><td width="33%" valign="top"><img src="tour/09-circuito.png" width="240" alt="Circuito"><br><b>Circuito</b><br><sub>Volta e posição no treino, repetições alternadas e a variante mais fácil ou mais difícil consoante o nível. Um bip curto marca cada repetição.</sub></td></tr>
<tr><td width="33%" valign="top"><img src="tour/10-descanso-em-pausa.png" width="240" alt="Descanso em pausa"><br><b>Descanso em pausa</b><br><sub>Em pausa aparece o botão para ver o exercício seguinte no YouTube.</sub></td><td width="33%" valign="top"><img src="tour/11-reforco.png" width="240" alt="Reforço opcional"><br><b>Reforço opcional</b><br><sub>No fim do circuito: queres mais 5 min? Sem resposta em 15 s, segue para os alongamentos.</sub></td><td width="33%" valign="top"><img src="tour/12-fim-do-treino.png" width="240" alt="Fim do treino"><br><b>Fim do treino</b><br><sub>Calorias e FC média (opcionais), aviso de dor articular e avaliação Fácil, Bom ou Difícil.</sub></td></tr>
<tr><td width="33%" valign="top"><img src="tour/13-registado.png" width="240" alt="Adaptação"><br><b>Adaptação</b><br><sub>A app diz como o treino conta para o nível: quantos faltam para subir, ou se desce.</sub></td><td width="33%" valign="top"><img src="tour/14-exercicios.png" width="240" alt="Biblioteca de exercícios"><br><b>Biblioteca de exercícios</b><br><sub>Animação, descrição, pontos-chave, erros a evitar, versões mais fácil e mais difícil, e vídeos no YouTube.</sub></td><td width="33%" valign="top"><img src="tour/15-como-funciona.png" width="240" alt="Como funciona"><br><b>Como funciona</b><br><sub>As regras de adaptação, as fases até à neve e as suposições de cada perfil.</sub></td></tr>
<tr><td width="33%" valign="top"><img src="tour/16-definicoes.png" width="240" alt="Definições"><br><b>Definições</b><br><sub>Nome, nível manual, data da viagem, tema (Sistema, Claro, Escuro), voz e bips, e mais abaixo o histórico e as cópias de segurança.</sub></td><td width="33%" valign="top"><img src="tour/17-copia-de-seguranca.png" width="240" alt="Exportar os dados"><br><b>Exportar os dados</b><br><sub>Nas definições, o histórico de treinos com FC e calorias, e os botões para exportar e importar uma cópia de segurança (ficheiro JSON), apagar o último treino ou recomeçar o perfil.</sub></td><td width="33%" valign="top"><img src="tour/18-modo-escuro.png" width="240" alt="Modo escuro"><br><b>Modo escuro</b><br><sub>O mesmo ecrã inicial com o tema escuro, escolhido nas definições.</sub></td></tr>
</table>

Para voltar a gerar as imagens: `python3 tools/tour.py tour` (precisa do Playwright e do Chrome).

## Como está feito

- `docs/` é o site estático (abre `index.html`). Os dados ficam no `localStorage` do telemóvel.
- `docs/data.js` é gerado a partir dos perfis JSON (guardados fora do repositório). As datas das fases ficam como "dias antes da partida"; a data da viagem escolhe-se na app e fica só no telemóvel.
- `docs/figures.js` define as poses das animações (bonecos de palitos em SVG).
- Ao publicar alterações, muda `CACHE` em `docs/sw.js` para os telemóveis apanharem a nova versão.
