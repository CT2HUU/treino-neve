/* Treino para a neve: app de treino adaptativo (2 perfis). Tudo fica guardado no telemóvel (localStorage). */
(function () {
  'use strict';
  const PERFIS = window.PERFIS;
  const STORE_KEY = 'treino-neve.v1';
  // Exercícios feitos de um lado e depois do outro: a meio do tempo a app avisa para trocar.
  const POR_LADO = new Set(['equilibrio_alcance', 'peso_morto_unilateral', 'abducao_lateral', 'prancha_lateral',
    'along_flexores', 'along_posteriores', 'along_figura4', 'rotacao_toracica']);
  const MUDA_SENTIDO = new Set(['circulos_anca']);
  // Ritmo de cada exercício: [segundos por repetição, repetições por ciclo da animação].
  // null = posição mantida (isométrico/alongamento). A animação passa a marcar este ritmo.
  const RITMO = {
    marcha_lugar: [1, 2], circulos_anca: [4, 1], gato_vaca: [5, 1], rotacao_toracica: [4, 1], bom_dia: [3, 1],
    agachamento_suave: [3, 1], agachamento: [3, 1], ponte_gluteos: [3, 1], afundo_tras: [4, 1], afundo_lateral: [4, 1],
    abducao_lateral: [3, 1], equilibrio_alcance: [3, 2], peso_morto_unilateral: [4, 1], gemeos: [2, 1],
    dead_bug: [4, 1], bird_dog: [4, 1], flexoes: [3, 1], saltos_laterais: [2, 2],
    cadeira_parede: null, prancha: null, prancha_lateral: null, along_flexores: null, along_posteriores: null,
    along_figura4: null, postura_crianca: null,
  };
  const ALTERNADO = new Set(['afundo_tras', 'afundo_lateral', 'dead_bug', 'bird_dog', 'saltos_laterais']);
  function repsText(id, secs) {
    const r = RITMO[id];
    if (r === undefined) return '';
    if (r === null) return /^along_|postura/.test(id) ? 'Mantém a posição e respira fundo' : 'Mantém a posição até ao fim';
    if (id === 'marcha_lugar') return 'Ritmo contínuo: um passo por segundo';
    const n = Math.max(1, Math.floor(secs / r[0]));
    if (POR_LADO.has(id)) return `≈${Math.max(1, Math.floor(n / 2))} repetições por lado · ${r[0]} s cada`;
    if (ALTERNADO.has(id)) return `≈${n} repetições, alternando os lados · ${r[0]} s cada`;
    if (MUDA_SENTIDO.has(id)) return `≈${Math.max(1, Math.floor(n / 2))} círculos para cada lado · ${r[0]} s cada`;
    return `≈${n} repetições · ${r[0]} s cada`;
  }
  const figDur = (id) => { const r = RITMO[id]; return r ? r[0] * r[1] * 1000 : null; };
  const TRANSICAO_S = 5;
  const TROCA_S = 3; // segundos de pausa automática na troca de lado

  // ---------- armazenamento ----------
  const mem = {};
  const storage = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } },
  };
  function load() {
    let s = null;
    try { s = JSON.parse(storage.get(STORE_KEY)); } catch (e) { s = null; }
    s = s || {};
    s.active = s.active || PERFIS[0].perfil.id;
    s.voz = s.voz !== false;
    s.som = s.som !== false;
    s.ritmo = s.ritmo !== false;
    s.p = s.p || {};
    s.ski = s.ski || null; // data de partida: só fica neste telemóvel
    for (const pf of PERFIS) {
      const id = pf.perfil.id;
      if (!s.p[id]) s.p[id] = { level: pf.regras_adaptativas.nivel_inicial || 1, hist: [], rot: 0, good: 0, easy: 0, hard: 0, name: id === 'bruno' ? 'Bruno' : 'Perfil 2' };
    }
    return s;
  }
  let S = load();
  // tema: 'sistema' (segue o telemóvel), 'claro' ou 'escuro'; fica guardado neste telemóvel
  function applyTheme() {
    const t = S.tema || 'sistema', root = document.documentElement;
    if (t === 'sistema') delete root.dataset.theme; else root.dataset.theme = t === 'escuro' ? 'dark' : 'light';
    const dark = t === 'escuro' || (t === 'sistema' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#0d1822' : '#0f2a3d';
  }
  applyTheme();
  if (window.matchMedia) { try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) { /* */ } }
  const save = () => storage.set(STORE_KEY, JSON.stringify(S));

  // ---------- datas ----------
  const pad = (n) => String(n).padStart(2, '0');
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayKey = () => (window.__TODAY__ || keyOf(new Date()));
  const toUTC = (k) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const diffDays = (a, b) => Math.round((toUTC(a) - toUTC(b)) / 86400000); // a - b
  const addDays = (k, n) => { const t = new Date(toUTC(k) + n * 86400000); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`; };
  const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const fmtDate = (k) => { const [y, m, d] = k.split('-').map(Number); return `${d} ${MESES[m - 1]}`; };
  const weekday = (k) => DIAS[new Date(toUTC(k)).getUTCDay()];

  // ---------- motor de adaptação ----------
  const prof = () => PERFIS.find((p) => p.perfil.id === S.active) || PERFIS[0];
  const st = () => S.p[prof().perfil.id];
  const isF = () => prof().perfil.id !== 'bruno';
  const g = (m, f) => (isF() ? f : m);

  function phaseFor(pf, today) {
    const fs = pf.fases.map((f) => Object.assign({}, f, { de: addDays(S.ski, -f.dias_antes_de), ate: addDays(S.ski, -f.dias_antes_ate) }));
    if (today < fs[0].de) return Object.assign({ pre: true }, fs[0]);
    for (const f of fs) if (today >= f.de && today <= f.ate) return f;
    return Object.assign({ post: true }, fs[fs.length - 1]);
  }
  function gapInfo(pf, s, today) {
    const past = s.hist.filter((h) => h.d < today);
    if (!past.length) return { full: null, pen: 0, last: null };
    const last = past[past.length - 1].d;
    const full = diffDays(today, last) - 1; // dias completos sem treino
    const p = pf.regras_adaptativas.pausa;
    let pen = 0;
    if (full >= 7) pen = p['7_ou_mais_dias'];
    else if (full >= 3) pen = p['3_a_6_dias'];
    else if (full >= 2) pen = p['2_dias'];
    return { full, pen, last };
  }
  function consecutive(s, today) {
    const days = new Set(s.hist.map((h) => h.d));
    let n = 0;
    while (days.has(addDays(today, -(n + 1)))) n++;
    return n;
  }
  const doneToday = (s, today) => s.hist.some((h) => h.d === today);

  function plan(mode, mins) {
    const pf = prof(), s = st(), today = todayKey();
    const ph = phaseFor(pf, today);
    const minL = pf.regras_adaptativas.pausa.minimo || 1;
    const maxL = Math.max(...Object.keys(pf.niveis).map(Number));
    const gap = gapInfo(pf, s, today);
    const base = Math.max(minL, s.level + gap.pen);
    const rot = ph.sessoes;
    const rotKey = rot[s.rot % rot.length];
    const notes = [];
    let suggestLeve = false;
    const consec = consecutive(s, today);
    const lastEntry = s.hist[s.hist.length - 1];
    if (lastEntry && lastEntry.dor && diffDays(today, lastEntry.d) <= 2) {
      suggestLeve = true;
      notes.push('No último treino sentiste dor numa articulação. Hoje sugiro a sessão Leve; se a dor continuar, fala com um médico ou fisioterapeuta.');
    }
    if (consec >= 4) {
      suggestLeve = true;
      notes.push(`Treinaste ${consec} dias seguidos. O músculo cresce no descanso: hoje sugiro a sessão Leve (podes ignorar).`);
    }
    if (gap.pen) notes.push(base < s.level ? `${gap.full} dias sem treinar: o nível baixa de ${s.level} para ${base} para retomar com calma.` : `${gap.full} dias sem treinar: retoma com calma, no nível ${base}.`);
    else if (gap.full === 1) notes.push('Um dia de folga não faz mal: o nível mantém-se.');
    else if (gap.full === 0) notes.push('Treinaste ontem: continua.');
    else if (gap.full === null) notes.push('Primeiro treino: começa devagar e foca-te na técnica.');
    const restDay = today === addDays(S.ski, -1);
    const noJumps = diffDays(S.ski, today) <= 4 && diffDays(S.ski, today) >= 0;
    if (restDay) notes.unshift('Amanhã é a viagem: hoje é dia de descanso. Se quiseres mexer-te, faz só a sessão Leve.');
    let key = mode === 'leve' ? 'Leve' : rotKey;
    const isExtra = mode === 'extra';
    let level = Math.min(base, ph.nivel_max);
    if (s.level > ph.nivel_max && !gap.pen && key !== 'Leve') notes.push(`Esta fase tem nível máximo ${ph.nivel_max}.`);
    const sess = pf.sessoes[key];
    if (key === 'Leve') level = Math.min(sess.nivel_fixo || 2, level);
    level = Math.max(minL, Math.min(level, maxL));
    const done = doneToday(s, today);
    // treino extra: 10 min = 1 volta, 15 min = 2, 20 min = 3 (com aquecimento e alongamentos)
    const voltas = isExtra ? ({ 10: 1, 15: 2, 20: 3 })[mins] || 2 : null;
    return { pf, ph, key, sess, level, base, gap, rotKey, notes, suggestLeve, consec, noJumps, restDay, today, isExtra, mins, voltas, extraAfter: isExtra && done };
  }

  function buildItems(P) {
    const pf = P.pf, niv = pf.niveis[String(P.level)];
    const items = [];
    const aq = pf.sessoes.aquecimento.exercicios;
    aq.forEach((e, i) => { if (i > 0) items.push({ trans: true, s: TRANSICAO_S, next: e.id, block: 'Aquecimento' }); items.push({ id: e.id, s: e.s, block: 'Aquecimento' }); });
    items.push({ trans: true, s: 10, next: P.sess.circuito[0], block: 'Circuito', label: 'Prepara-te para o circuito' });
    const voltas = P.voltas || niv.voltas || 2;
    for (let v = 1; v <= voltas; v++) {
      P.sess.circuito.forEach((id, i) => {
        const work = id === 'cadeira_parede' ? (niv.cadeira_parede_s || niv.trabalho_s) : niv.trabalho_s;
        items.push({ id, s: work, block: 'Circuito', volta: v, voltas });
        const last = v === voltas && i === P.sess.circuito.length - 1;
        if (!last) {
          const nx = P.sess.circuito[(i + 1) % P.sess.circuito.length];
          items.push({ rest: true, s: niv.descanso_s + (i === P.sess.circuito.length - 1 ? 15 : 0), next: nx, block: 'Circuito', volta: v, voltas });
        }
      });
    }
    if (!P.isExtra) items.push({ ask: true, s: 15, block: 'Circuito' }); // sem resposta em 15 s, segue para os alongamentos
    const rc = pf.sessoes.retorno_calma.exercicios;
    rc.forEach((e) => { items.push({ trans: true, s: TRANSICAO_S, next: e.id, block: 'Retorno à calma' }); items.push({ id: e.id, s: e.s, block: 'Retorno à calma' }); });
    return items;
  }

  // Volta extra (~5 min) ao mesmo nível, oferecida no fim do circuito.
  function extraItems(P) {
    const niv = P.pf.niveis[String(P.level)], c = P.sess.circuito, out = [];
    c.forEach((id, i) => {
      out.push({ id, s: id === 'cadeira_parede' ? (niv.cadeira_parede_s || niv.trabalho_s) : niv.trabalho_s, block: 'Reforço' });
      // descanso também depois do último, antes dos alongamentos: a volta fica com ~5 min em qualquer nível
      out.push(i < c.length - 1 ? { rest: true, s: niv.descanso_s, next: c[i + 1], block: 'Reforço' } : { rest: true, s: niv.descanso_s, next: P.pf.sessoes.retorno_calma.exercicios[0].id, block: 'Reforço' });
    });
    return out;
  }

  function variantText(P, ex) {
    const v = (P.pf.niveis[String(P.level)].variante || 'base');
    if (P.noJumps && ex.id === 'saltos_laterais') return { tag: 'Hoje', txt: ex.regressao + ' (sem saltos nos últimos dias antes da neve)' };
    if (v === 'regressao') return { tag: 'Versão de hoje', txt: ex.regressao };
    if (v === 'regressao/base') return { tag: 'Se custar', txt: ex.regressao };
    if (v === 'base') return { tag: 'Mais fácil', txt: ex.regressao };
    if (v === 'base/progressao') return { tag: 'Se estiver fácil', txt: ex.progressao };
    return { tag: 'Versão de hoje', txt: ex.progressao };
  }

  function applyResult(P, rating, dor) {
    const pf = P.pf, s = st();
    const msgs = [];
    const minL = pf.regras_adaptativas.pausa.minimo || 1;
    if (P.gap.pen && !s.hist.some((h) => h.d === P.today)) {
      s.level = Math.max(minL, s.level + P.gap.pen);
      s.good = s.easy = s.hard = 0;
    }
    // treino extra: depois do treino do dia só soma (não mexe no nível); sem treino no dia, 10 min = leve, 15+ = treino do dia
    if (P.extraAfter) {
      s.hist.push({ d: P.today, s: P.key, lvl: P.level, r: rating, dor: !!dor, leve: false, xtra: P.mins, fc: P.fc || null, kcal: P.kcal == null ? null : P.kcal });
      if (dor) { s.good = s.easy = 0; }
      save();
      return [`Treino extra de ${P.mins} min somado ao de hoje. Não mexe no nível.`].concat(dor ? ['Registei a dor: no próximo treino a app sugere a sessão Leve.'] : []);
    }
    const leve = P.key === 'Leve' || (P.isExtra && P.mins < 15);
    if (!leve && !dor) {
      if (rating === 'facil') { s.easy++; s.good++; s.hard = 0; }
      else if (rating === 'bom') { s.good++; s.easy = 0; s.hard = 0; }
      else { s.good = 0; s.easy = 0; s.hard++; }
      if (s.easy >= 2 || s.good >= 3) {
        s.good = s.easy = 0;
        if (s.level < P.ph.nivel_max) { s.level++; msgs.push(`Subiste para o nível ${s.level}. Boa!`); }
        else msgs.push(`Estás no nível máximo desta fase (${P.ph.nivel_max}). Mantém a técnica impecável.`);
      } else if (s.hard >= 2) {
        s.hard = 0;
        if (s.level > minL) { s.level--; msgs.push(`Dois treinos difíceis seguidos: o nível desce para ${s.level}.`); }
      } else if (rating !== 'dificil') {
        const faltam = s.easy === 1 ? 1 : 3 - s.good;
        msgs.push(`Nível ${s.level}. Mais ${faltam} treino${faltam > 1 ? 's' : ''} assim e sobes de nível.`);
      } else msgs.push(`Nível ${s.level} mantém-se. Se o próximo também for difícil, desce um nível.`);
    } else if (dor) {
      s.good = s.easy = 0;
      msgs.push('Registei a dor. No próximo treino a app sugere a sessão Leve. Dor articular não é normal: se continuar, para e fala com um profissional de saúde.');
    } else msgs.push(P.isExtra ? `Treino extra de ${P.mins} min contado como sessão leve: conta para a continuidade, sem mexer no nível.` : 'Sessão Leve registada: conta para a continuidade, sem mexer no nível.');
    if (P.key === P.rotKey && !(P.isExtra && leve)) s.rot++;
    s.hist.push({ d: P.today, s: P.key, lvl: P.level, r: rating, dor: !!dor, leve, extra: !!P.extra, xtra: P.isExtra ? P.mins : null, fc: P.fc || null, kcal: P.kcal == null ? null : P.kcal });
    save();
    return msgs;
  }

  // ---------- UI util ----------
  const $ = (sel, root) => (root || document).querySelector(sel);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const app = () => $('#app');
  let figs = [];
  function stopFigs() { figs.forEach((f) => f.stop()); figs = []; }
  function mountFigs(root) {
    root.querySelectorAll('[data-fig]').forEach((n) => figs.push(Figures.create(n, n.dataset.fig, { static: n.dataset.static === '1', dur: figDur(n.dataset.fig) })));
  }
  const exOf = (id) => prof().exercicios[id] || { id, nome: id, descricao: '', pontos_chave: [] };
  const mmss = (s) => `${Math.floor(s / 60)}:${pad(Math.max(0, Math.round(s % 60)))}`;
  const totalS = (items) => items.reduce((a, b) => a + b.s, 0);

  // diálogo próprio (confirm/alert nativos não funcionam em todos os sítios)
  function ask(msg, okTxt, onOk) {
    const d = document.createElement('div');
    d.className = 'modal';
    d.innerHTML = `<div class="card"><p>${esc(msg)}</p><div class="btns">${onOk ? `<button class="btn danger" data-k="ok">${esc(okTxt || 'Sim')}</button>` : ''}<button class="btn ghost" data-k="no">${onOk ? 'Cancelar' : 'OK'}</button></div></div>`;
    document.body.appendChild(d);
    d.onclick = (e) => { const k = e.target.dataset && e.target.dataset.k; if (k || e.target === d) { d.remove(); if (k === 'ok' && onOk) onOk(); } };
  }

  function view(html, after) {
    stopFigs();
    releaseWake();
    const a = app();
    a.innerHTML = html;
    a.scrollTop = 0; window.scrollTo(0, 0);
    mountFigs(a);
    if (after) after(a);
  }

  // ---------- ecrã inicial ----------
  function home() {
    if (!S.ski) return askSki();
    const pf = prof(), s = st(), P = plan('normal'), today = P.today;
    const items = buildItems(P);
    const dSki = diffDays(S.ski, today);
    const strip = [];
    for (let i = 13; i >= 0; i--) {
      const d = addDays(today, -i);
      const hs = s.hist.filter((h) => h.d === d);
      const cls = hs.length ? (hs.some((h) => !h.leve) ? 'on' : 'leve') : '';
      strip.push(`<div class="day ${cls} ${d === today ? 'today' : ''}" title="${d}"><span>${weekday(d)[0]}</span><i></i></div>`);
    }
    const tabs = PERFIS.map((p) => `<button class="chip ${p.perfil.id === S.active ? 'sel' : ''}" data-prof="${p.perfil.id}">${esc(S.p[p.perfil.id].name)}</button>`).join('');
    const done = doneToday(s, today);
    const maxL = Math.max(...Object.keys(pf.niveis).map(Number));
    const lvlBar = Array.from({ length: maxL }, (_, i) => `<i class="${i < s.level ? 'on' : ''} ${i + 1 > P.ph.nivel_max ? 'cap' : ''}"></i>`).join('');
    const leveBtn = `<button class="btn ${P.suggestLeve || P.restDay ? 'primary' : 'ghost'}" id="go-leve">${g('Estou cansado', 'Estou cansada')}: sessão Leve</button>`;
    const mainBtn = `<button class="btn ${P.suggestLeve || P.restDay ? 'ghost' : 'primary'}" id="go">Começar treino (${Math.round(totalS(items) / 60)} min)</button>`;
    view(`
      <header class="top"><div class="tabs">${tabs}</div><button class="icon" id="cfg" aria-label="Definições">⚙︎</button></header>
      <section class="ski">${dSki > 0 ? `<b>${dSki}</b> dias para a neve` : dSki === 0 ? 'Hoje é dia de partir para a neve!' : 'Boa neve! ⛷'}<small>${esc(P.ph.nome)}</small></section>
      <section class="card today">
        <div class="row"><h2>${done ? 'Treino de hoje feito ✓' : 'Treino de hoje'}</h2><span class="pill">Nível ${P.level}</span></div>
        <p class="sess">${esc(P.sess.nome)}</p>
        <ul class="notes">${P.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
        <div class="circ">${P.sess.circuito.map((id) => `<div class="mini"><div data-fig="${id}" data-static="1"></div><span>${esc(exOf(id).nome)}</span></div>`).join('')}</div>
        <div class="btns">${P.suggestLeve || P.restDay ? leveBtn + mainBtn : mainBtn + leveBtn}<button class="btn ghost" id="go-extra">Treino extra</button></div>
        <button class="link" id="preview">Ver o plano completo da sessão</button>
      </section>
      <section class="card">
        <div class="row"><h3>Últimos 14 dias</h3><span class="muted">${s.hist.length} treinos no total</span></div>
        <div class="strip">${strip.join('')}</div>
        <div class="row"><h3>Nível ${s.level}</h3><span class="muted">máx. desta fase: ${P.ph.nivel_max}</span></div>
        <div class="lvl">${lvlBar}</div>
        <p class="muted small">${esc(P.ph.objetivo || '')}</p>
      </section>
      ${evolucao(s)}
      <nav class="bottom"><button class="btn ghost" id="lib">Exercícios</button><button class="btn ghost" id="how">Como funciona</button></nav>
    `, (a) => {
      a.querySelectorAll('[data-prof]').forEach((b) => b.onclick = () => { S.active = b.dataset.prof; save(); home(); });
      $('#go', a).onclick = () => overview('normal');
      $('#go-leve', a).onclick = () => overview('leve');
      $('#go-extra', a).onclick = () => chooseExtra(done);
      $('#preview', a).onclick = () => overview('normal');
      $('#lib', a).onclick = library;
      $('#how', a).onclick = how;
      $('#cfg', a).onclick = settings;
      a.querySelectorAll('.chart').forEach(drawChart);
    });
  }

  function askSki() {
    view(`
      <section class="card center">
        <h2>Quando partes para a neve?</h2>
        <p class="muted">O plano conta as fases a partir desta data. Fica guardada só neste telemóvel.</p>
        <label class="field"><input type="date" id="skid" min="${todayKey()}"></label>
        <div class="btns"><button class="btn primary" id="oks">Guardar</button></div>
      </section>`, (a) => {
      $('#oks', a).onclick = () => { const v = $('#skid', a).value; if (!v) return ask('Escolhe uma data.'); S.ski = v; save(); home(); };
    });
  }

  // ---------- evolução (FC média e calorias) ----------
  function evolucao(s) {
    const pts = s.hist.filter((h) => h.fc || h.kcal != null);
    const fc = s.hist.filter((h) => h.fc).map((h) => ({ d: h.d, v: h.fc, lvl: h.lvl }));
    const kc = s.hist.filter((h) => h.kcal != null).map((h) => ({ d: h.d, v: h.kcal, lvl: h.lvl }));
    const enc = (a) => esc(JSON.stringify(a.slice(-30)));
    if (!pts.length) {
      // sem registos: gráfico de exemplo, marcado como tal no próprio cartão
      const today = todayKey(), fcD = [138, 136, 137, 133, 131, 132, 128, 126], kcD = [82, 85, 84, 88, 90, 92, 95, 97];
      const demo = (arr) => arr.map((v, i) => ({ d: addDays(today, (i - arr.length + 1) * 2), v, lvl: 1 + Math.floor(i / 3) }));
      const dblock = (t, unit, arr) => `<div class="chartbox"><div class="row"><b class="small">${t}</b><span class="badge">Exemplo</span></div>
        <div class="chart demo" data-pts="${esc(JSON.stringify(demo(arr)))}" data-unit="${unit}" role="img" aria-label="${t}: dados de exemplo"></div></div>`;
      return `<section class="card"><div class="row"><h3>Evolução</h3><span class="badge">Dados de exemplo</span></div>
        ${dblock('FC média', 'bpm', fcD)}${dblock('Calorias', 'kcal', kcD)}
        <p class="muted small">Estes valores são só um exemplo. Quando registares a FC média e as calorias no fim de um treino, os gráficos passam a mostrar os teus dados.</p></section>`;
    }
    const block = (t, unit, arr) => arr.length ? `<div class="chartbox"><div class="row"><b class="small">${t}</b><span class="muted small">último: ${arr[arr.length - 1].v} ${unit}</span></div>
      <div class="chart" data-pts="${enc(arr)}" data-unit="${unit}" role="img" aria-label="${t} por treino"></div></div>` : '';
    const rows = pts.slice(-30).reverse().map((h) => `<tr><td>${fmtDate(h.d)}</td><td>${h.lvl}</td><td>${h.fc || '—'}</td><td>${h.kcal != null ? h.kcal : '—'}</td></tr>`).join('');
    return `<section class="card"><h3>Evolução</h3>
      ${block('FC média', 'bpm', fc)}${block('Calorias', 'kcal', kc)}
      <p class="muted small">Ao mesmo nível, uma FC média mais baixa costuma indicar melhor forma. Quando sobes de nível é normal subir um pouco.</p>
      <details class="small"><summary>Ver tabela</summary><table class="tbl"><tr><th>Dia</th><th>Nível</th><th>bpm</th><th>kcal</th></tr>${rows}</table></details></section>`;
  }
  function drawChart(box) {
    const pts = JSON.parse(box.dataset.pts), unit = box.dataset.unit;
    const W = box.clientWidth || 300, H = 120, L = 34, Rm = 10, T = 18, B = 20;
    const vs = pts.map((p) => p.v);
    let lo = Math.min(...vs), hi = Math.max(...vs);
    const pad = Math.max(3, (hi - lo) * 0.15); lo = Math.floor(lo - pad); hi = Math.ceil(hi + pad);
    const x = (i) => pts.length === 1 ? (L + W - Rm) / 2 : L + (i * (W - L - Rm)) / (pts.length - 1);
    const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    const grid = [lo, Math.round((lo + hi) / 2), hi].map((g) => `<line x1="${L}" x2="${W - Rm}" y1="${y(g)}" y2="${y(g)}" class="cg"/><text x="${L - 6}" y="${y(g) + 4}" text-anchor="end" class="ct">${g}</text>`).join('');
    const line = pts.length > 1 ? `<polyline class="cl" points="${pts.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')}"/>` : '';
    const dots = pts.map((p, i) => `<circle class="cd" cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="4"/>`).join('');
    const xl = `<text x="${L}" y="${H - 4}" class="ct">${fmtDate(pts[0].d)}</text>` + (pts.length > 1 ? `<text x="${W - Rm}" y="${H - 4}" text-anchor="end" class="ct">${fmtDate(pts[pts.length - 1].d)}</text>` : '');
    box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${grid}${line}${dots}${xl}<g class="tip" style="display:none"><line class="cx" y1="${T}" y2="${H - B}"/><circle class="cd hot" r="6"/><text class="tt" text-anchor="middle"></text></g><rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/></svg>`;
    const svg = box.firstChild, tip = svg.querySelector('.tip');
    const show = (ev) => {
      const r = svg.getBoundingClientRect(), px = ev.clientX - r.left;
      let i = 0, best = 1e9; pts.forEach((p, k) => { const d = Math.abs(x(k) - px); if (d < best) { best = d; i = k; } });
      const cx = x(i), cy = y(pts[i].v);
      tip.style.display = '';
      tip.querySelector('line').setAttribute('x1', cx); tip.querySelector('line').setAttribute('x2', cx);
      const c = tip.querySelector('circle'); c.setAttribute('cx', cx); c.setAttribute('cy', cy);
      const t = tip.querySelector('text'); t.setAttribute('x', Math.min(W - 60, Math.max(60, cx))); t.setAttribute('y', 12);
      t.textContent = `${fmtDate(pts[i].d)} · ${pts[i].v} ${unit} · nív. ${pts[i].lvl}`;
    };
    svg.addEventListener('pointermove', show); svg.addEventListener('pointerdown', show);
    svg.addEventListener('pointerleave', () => { tip.style.display = 'none'; });
  }

  // ---------- resumo da sessão ----------
  function chooseExtra(done) {
    const d = document.createElement('div');
    d.className = 'modal';
    d.innerHTML = `<div class="card"><h3>Treino extra</h3><p>Quanto tempo tens?</p>
      <div class="seg">${[10, 15, 20].map((m) => `<button class="btn" data-m="${m}">${m} min</button>`).join('')}</div>
      <p class="muted small">${done ? 'Já treinaste hoje: o extra soma ao treino do dia e não mexe no nível. Faz só se te sentires bem.' : 'Ainda não treinaste hoje: 10 min conta como sessão leve; 15 ou 20 min contam como o treino do dia.'}</p>
      <button class="btn ghost" data-m="0">Cancelar</button></div>`;
    document.body.appendChild(d);
    d.onclick = (e) => { const m = e.target.dataset && e.target.dataset.m; if (m != null || e.target === d) { d.remove(); if (+m) overview('extra', +m); } };
  }

  function overview(mode, mins) {
    const P = plan(mode, mins), items = buildItems(P);
    const niv = P.pf.niveis[String(P.level)];
    const blocks = {};
    items.filter((i) => i.id).forEach((i) => { (blocks[i.block] = blocks[i.block] || []); if (!blocks[i.block].some((x) => x.id === i.id)) blocks[i.block].push(i); });
    const note = P.key === 'Leve' ? (P.sess.nota || '') : '';
    view(`
      <header class="top"><button class="icon" id="back" aria-label="Voltar">‹</button><h2>${esc(P.sess.nome)}</h2><span></span></header>
      <section class="card">
        ${P.isExtra ? `<p class="pill2">Treino extra · ${P.mins} min · ${P.extraAfter ? 'soma ao treino de hoje' : P.mins < 15 ? 'conta como sessão leve' : 'conta como o treino do dia'}</p>` : ''}
        <p><b>Nível ${P.level}</b> · ${niv.trabalho_s}s de esforço / ${niv.descanso_s}s de pausa · ${P.voltas || niv.voltas || 2} voltas · ~${Math.round(totalS(items) / 60)} min</p>
        ${note ? `<p class="muted">${esc(note)}</p>` : ''}
        <p class="muted small">${esc(P.pf.sessoes.aquecimento.nota || '')}</p>
      </section>
      ${Object.entries(blocks).map(([b, list]) => `
        <section class="card"><h3>${esc(b)}${b === 'Circuito' ? ` (${P.voltas || niv.voltas || 2} ${(P.voltas || niv.voltas || 2) === 1 ? 'volta' : 'voltas'})` : ''}</h3>
        ${list.map((i) => { const ex = exOf(i.id); const v = b === 'Circuito' ? variantText(P, ex) : null; return `
          <div class="exrow"><div class="thumb" data-fig="${i.id}" data-static="1"></div>
          <div><b>${esc(ex.nome)}</b> <span class="muted">${i.s}s${POR_LADO.has(i.id) ? ' (metade de cada lado)' : ''}</span><div class="small muted">${esc(repsText(i.id, i.s))}</div>
          ${v && v.txt ? `<div class="small"><span class="tag">${esc(v.tag)}</span> ${esc(v.txt)}</div>` : ''}</div></div>`; }).join('')}
        </section>`).join('')}
      <div class="sticky"><button class="btn primary" id="start">Começar</button></div>
    `, (a) => {
      $('#back', a).onclick = home;
      // falar logo no toque em Começar: no Android/Chrome a primeira fala tem de vir de um toque
      $('#start', a).onclick = () => { say('Vamos começar.'); player(P, items); };
    });
  }

  // ---------- som, voz, ecrã ligado ----------
  let actx = null;
  function beep(freq, ms, type, vol, force) {
    if (!S.som && !force) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), gn = actx.createGain();
      o.frequency.value = freq; o.type = type || 'sine';
      gn.gain.setValueAtTime(0.0001, actx.currentTime);
      gn.gain.exponentialRampToValueAtTime(vol || 0.4, actx.currentTime + 0.02);
      gn.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + ms / 1000);
      o.connect(gn); gn.connect(actx.destination); o.start(); o.stop(actx.currentTime + ms / 1000 + 0.05);
    } catch (e) { /* sem som */ }
  }
  // bip curto e grave a marcar cada repetição (diferente dos bips de fim)
  const tickRep = () => { if (S.ritmo && !speaking) beep(520, 70, 'triangle', 0.25, true); };
  // Voz (iPhone e Android). O bip de ritmo espera que o anúncio acabe.
  let speaking = false, speakTimer = 0, lastUtt = null, voiceList = [];
  const VERSAO = 'v16';
  const loadVoices = () => { try { voiceList = speechSynthesis.getVoices() || []; } catch (e) { voiceList = []; } return voiceList; };
  if (window.speechSynthesis) { loadVoices(); try { speechSynthesis.addEventListener('voiceschanged', loadVoices); } catch (e) { speechSynthesis.onvoiceschanged = loadVoices; } }
  function pickVoice() {
    const vs = voiceList.length ? voiceList : loadVoices();
    return vs.find((x) => /^pt[-_]PT/i.test(x.lang)) || vs.find((x) => /^pt/i.test(x.lang)) || null;
  }
  function say(t, onDone) {
    if (!S.voz || !window.speechSynthesis) { if (onDone) onDone({ ok: false, erro: 'sem suporte de voz' }); return; }
    try {
      const busy = speechSynthesis.speaking || speechSynthesis.pending;
      if (busy) speechSynthesis.cancel();
      try { speechSynthesis.resume(); } catch (e) { /* Chrome às vezes fica em pausa */ }
      const u = new SpeechSynthesisUtterance(t);
      const v = pickVoice();
      // só forçar a língua quando há voz portuguesa: no Android, pedir uma língua sem voz instalada pode calar tudo
      if (v) { u.voice = v; u.lang = v.lang; }
      lastUtt = u; // guardar a referência: sem ela a fala pode parar a meio
      speaking = true;
      clearTimeout(speakTimer);
      speakTimer = setTimeout(() => { speaking = false; }, 1200 + t.length * 90);
      let started = false;
      u.onstart = () => { started = true; };
      u.onend = () => { if (lastUtt === u) { speaking = false; clearTimeout(speakTimer); } if (onDone) onDone({ ok: true, comecou: started, voz: v ? `${v.name} (${v.lang})` : 'voz por defeito' }); };
      u.onerror = (e) => { if (lastUtt === u) { speaking = false; clearTimeout(speakTimer); } if (onDone) onDone({ ok: false, erro: e && e.error, voz: v ? `${v.name} (${v.lang})` : 'voz por defeito' }); };
      if (busy) setTimeout(() => speechSynthesis.speak(u), 150); else speechSynthesis.speak(u);
    } catch (e) { speaking = false; if (onDone) onDone({ ok: false, erro: String(e) }); }
  }
  const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* */ } };
  let wake = null;
  async function requestWake() { try { if ('wakeLock' in navigator) wake = await navigator.wakeLock.request('screen'); } catch (e) { wake = null; } }
  function releaseWake() { try { wake && wake.release(); } catch (e) { /* */ } wake = null; }

  // ---------- leitor do treino ----------
  function player(P, items) {
    let i = 0, left = items[0].s, paused = false, last = performance.now(), raf = 0, halfDone = false, lastBeep = null, lastRep = -1, hold = 0; // hold: pausa automática para trocar de lado
    let work = items.filter((x) => x.id), extraAdded = false;
    view(`
      <div class="player">
        <header class="top"><button class="icon" id="x" aria-label="Sair">✕</button><span id="blk" class="muted"></span><span id="cnt" class="remain" aria-label="Tempo até ao fim"></span></header>
        <div class="pbar"><i id="pb"></i></div>
        <div id="stage"></div>
        <div class="ctrl"><button class="icon big" id="prev" aria-label="Anterior">⏮</button><button class="icon big main" id="pause" aria-label="Pausa">⏸</button><button class="icon big" id="next" aria-label="Seguinte">⏭</button></div>
      </div>`, (a) => {
      $('#x', a).onclick = () => ask('Sair do treino? O treino não fica registado.', 'Sair', () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', onVis); home(); });
      $('#pause', a).onclick = () => { paused = !paused; $('#pause').textContent = paused ? '▶' : '⏸'; $('.player').classList.toggle('paused', paused); if (paused) { const y = $('.yt'); if (y) y.scrollIntoView({ block: 'center', behavior: 'smooth' }); } last = performance.now(); if (!paused && actx && actx.state === 'suspended') actx.resume(); };
      $('#next', a).onclick = () => go(i + 1);
      $('#prev', a).onclick = () => go(Math.max(0, i - 1));
      requestWake();
      document.addEventListener('visibilitychange', onVis);
      show();
      raf = requestAnimationFrame(tick);
    });
    function onVis() { if (document.visibilityState === 'visible' && $('.player')) requestWake(); }
    function show() {
      figs.forEach((f) => f.stop()); figs = [];
      const it = items[i];
      $('#blk').textContent = it.block + (it.volta ? ` · volta ${it.volta}/${it.voltas}` : '');
      const wi = it.id ? work.indexOf(it) + 1 : work.indexOf(items.slice(i).find((x) => x.id)) + 1;
      $('#blk').textContent += ` · ${wi}/${work.length}`;
      showRemain();
      const stage = $('#stage');
      halfDone = false; hold = 0; lastRep = -1;
      if (it.ask) {
        const leve = P.key === 'Leve';
        const extraMin = Math.round(totalS(extraItems(P)) / 60);
        stage.className = 'trans';
        stage.innerHTML = extraAdded ? `<p class="restlbl">Reforço adicionado ✓</p><div class="btns"><button class="btn primary" id="cont">Continuar</button></div>` : `
          <p class="restlbl">Circuito feito 💪</p>
          <p>Queres reforçar com mais ${extraMin} min?</p>
          <div class="timer" id="tm">${mmss(left)}</div>
          <p class="muted small">Sem resposta, segue para os alongamentos.</p>
          <p class="muted small">${leve ? 'É mais uma volta leve, só de mobilidade e controlo.' : `É mais uma volta do mesmo circuito, no nível ${P.level}.`} Faz só se te sentires bem: técnica limpa e sem dor. Cansaço a mais aumenta o risco de lesão.</p>
          <div class="btns"><button class="btn primary" id="yes">Sim, mais ${extraMin} min</button><button class="btn ghost" id="no">Não, ir para os alongamentos</button></div>`;
        const y = $('#yes'), n = $('#no'), c = $('#cont');
        if (y) y.onclick = () => { extraAdded = true; P.extra = true; items.splice(i + 1, 0, ...extraItems(P)); work = items.filter((x) => x.id); go(i + 1); };
        if (n) n.onclick = () => go(i + 1);
        if (c) c.onclick = () => go(i + 1);
        say(`Circuito feito. Queres reforçar com mais ${extraMin} minutos?`);
        $('#pb').style.width = `${(100 * totalS(items.slice(0, i)) / totalS(items)).toFixed(1)}%`;
        showRemain();
        return;
      }
      if (it.id) {
        const ex = exOf(it.id);
        const v = (it.block === 'Circuito' || it.block === 'Reforço') ? variantText(P, ex) : null;
        stage.className = 'work';
        stage.innerHTML = `
          <div class="bigfig" data-fig="${it.id}"></div>
          <h2>${esc(ex.nome)}</h2>
          <div class="timer" id="tm">${mmss(left)}</div>
          <div class="reps">${esc(repsText(it.id, it.s))}${RITMO[it.id] ? ' <span class="muted">(segue o ritmo do boneco)</span>' : ''}</div>
          <div id="side" class="side">${POR_LADO.has(it.id) ? 'Primeiro lado' : MUDA_SENTIDO.has(it.id) ? 'Primeiro sentido' : ''}</div>
          ${v && v.txt ? `<p class="small"><span class="tag">${esc(v.tag)}</span> ${esc(v.txt)}</p>` : ''}
          <ul class="keys">${(ex.pontos_chave || []).map((k) => `<li>${esc(k)}</li>`).join('')}</ul>
          <details open><summary>Como fazer</summary><p>${esc(ex.descricao)}</p>${(ex.erros_comuns || []).length ? `<p class="small"><b>Evita:</b> ${esc(ex.erros_comuns.join('; '))}</p>` : ''}${ex.pesquisa_video ? `<a class="btn ghost yt" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(ex.pesquisa_video)}">▶ Ver vídeo no YouTube</a>` : ''}</details>`;
        say(`${ex.nome}. ${it.s} segundos.`);
      } else {
        const nx = exOf(it.next);
        stage.className = it.rest ? 'rest' : 'trans';
        stage.innerHTML = `
          <p class="restlbl">${it.rest ? 'Descanso' : esc(it.label || 'A seguir')}</p>
          <div class="timer" id="tm">${mmss(left)}</div>
          <p class="muted">A seguir: <b>${esc(nx.nome)}</b></p>
          <div class="midfig" data-fig="${it.next}"></div>
          <ul class="keys">${(nx.pontos_chave || []).slice(0, 2).map((k) => `<li>${esc(k)}</li>`).join('')}</ul>
          ${nx.pesquisa_video ? `<a class="btn ghost yt" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(nx.pesquisa_video)}">▶ Ver vídeo de ${esc(nx.nome)} no YouTube</a>` : ''}`;
        if (it.rest) say(`Descansa. A seguir: ${nx.nome}.`);
        else if (it.label) say(it.label);
      }
      mountFigs(stage);
      $('#pb').style.width = `${(100 * totalS(items.slice(0, i)) / totalS(items)).toFixed(1)}%`;
    }
    // tempo até ao fim do treino (a pergunta do reforço só conta enquanto está no ecrã)
    function showRemain() {
      const rest = items.slice(i + 1).filter((x) => !x.ask);
      const c = $('#cnt'); if (c) c.textContent = `faltam ${mmss(Math.max(0, left) + totalS(rest))}`;
    }
    function go(n) {
      if (n >= items.length) return finish();
      i = n; left = items[i].s; lastBeep = null; show();
    }
    function tick(now) {
      if (!$('.player')) return;
      const dt = (now - last) / 1000; last = now;
      if (!paused && hold > 0) {
        // troca de lado: o tempo do exercício fica parado
        hold -= dt;
        const sd = $('#side');
        if (hold > 0) { if (sd) sd.textContent = `Muda de lado · ${Math.ceil(hold)}`; }
        else { hold = 0; beep(990, 200); if (sd) { sd.textContent = 'Segundo lado'; sd.classList.remove('flash'); } say('Já'); }
      } else if (!paused) {
        left -= dt;
        const it = items[i];
        const sec = Math.ceil(left);
        if (sec <= 3 && sec >= 1 && lastBeep !== sec) { lastBeep = sec; beep(660, 120); }
        const rr = it.id && RITMO[it.id];
        if (rr && it.id !== 'marcha_lugar' && left > 3.2) {
          // marca-passo: um bip no início de cada repetição (recomeça no 2.º lado)
          const span = POR_LADO.has(it.id) ? it.s / 2 : it.s;
          const el = (it.s - left) % span;
          const rep = Math.floor(el / rr[0]) + (halfDone && POR_LADO.has(it.id) ? 1000 : 0);
          if (rep !== lastRep) { lastRep = rep; tickRep(); }
        }
        if (it.id && (POR_LADO.has(it.id) || MUDA_SENTIDO.has(it.id)) && !halfDone && left <= it.s / 2) {
          halfDone = true; beep(880, 250); buzz([150, 80, 150]);
          const t = POR_LADO.has(it.id) ? 'Muda de lado' : 'Muda de sentido';
          const sd = $('#side'); if (sd) { sd.textContent = t; sd.classList.add('flash'); }
          say(t);
          if (POR_LADO.has(it.id)) { hold = TROCA_S; left = it.s / 2; lastRep = -1; }
        }
        if (left <= 0) { beep(990, 350); buzz(200); go(i + 1); }
        const tm = $('#tm'); if (tm) tm.textContent = mmss(Math.max(0, left));
        showRemain();
      }
      raf = requestAnimationFrame(tick);
    }
    function finish() {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
      say('Treino terminado. Muito bem!');
      rate(P);
    }
  }

  // ---------- avaliação ----------
  function rate(P) {
    view(`
      <section class="card center">
        <h2>Treino terminado 💪</h2>
        <div class="metrics">
          <label class="field">Calorias (kcal)<input id="kcal" type="number" inputmode="numeric" min="0" max="2000" placeholder="opcional"></label>
          <label class="field">FC média (bpm)<input id="fc" type="number" inputmode="numeric" min="40" max="220" placeholder="opcional"></label>
        </div>
        <label class="check"><input type="checkbox" id="dor"> Senti dor numa articulação (joelho, lombar, ombro)</label>
        <p>Como foi o treino de hoje?</p>
        <div class="rate">
          <button class="btn" data-r="facil">😌 Fácil<small>podia fazer bem mais</small></button>
          <button class="btn" data-r="bom">🙂 Bom<small>esforço certo</small></button>
          <button class="btn" data-r="dificil">😮‍💨 Difícil<small>custou terminar</small></button>
        </div>
        <p class="muted small">Dor muscular e cansaço são normais. Dor aguda numa articulação não é.</p>
      </section>`, (a) => {
      a.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => {
        const num = (id, lo, hi) => { const v = Math.round(Number($(id).value)); return $(id).value !== '' && v >= lo && v <= hi ? v : null; };
        P.fc = num('#fc', 40, 220); P.kcal = num('#kcal', 0, 2000);
        const msgs = applyResult(P, b.dataset.r, $('#dor').checked);
        view(`<section class="card center"><h2>Registado ✓</h2>${msgs.map((m) => `<p>${esc(m)}</p>`).join('')}<button class="btn primary" id="ok">Voltar ao início</button></section>`, (x) => { $('#ok', x).onclick = home; });
      });
    });
  }

  // ---------- biblioteca ----------
  function library() {
    const pf = prof();
    const order = ['aquecimento', 'circuito', 'retorno'];
    const ids = Object.keys(pf.exercicios);
    view(`
      <header class="top"><button class="icon" id="back" aria-label="Voltar">‹</button><h2>Exercícios</h2><span></span></header>
      <p class="muted small pad">Toca num exercício para ver a animação, as instruções e um link para vídeos.</p>
      ${ids.map((id) => { const ex = pf.exercicios[id]; return `
        <details class="card ex" data-id="${id}"><summary><div class="thumb" data-fig="${id}" data-static="1"></div><div><b>${esc(ex.nome)}</b><div class="muted small">${esc(ex.foco)}</div></div></summary>
          <div class="exbody"><div class="midfig" data-anim="${id}"></div>
          <p>${esc(ex.descricao)}</p>
          ${(ex.pontos_chave || []).length ? `<p class="small"><b>Pontos-chave:</b> ${esc(ex.pontos_chave.join('; '))}</p>` : ''}
          ${(ex.erros_comuns || []).length ? `<p class="small"><b>Evita:</b> ${esc(ex.erros_comuns.join('; '))}</p>` : ''}
          <p class="small"><b>Mais fácil:</b> ${esc(ex.regressao)}<br><b>Mais difícil:</b> ${esc(ex.progressao)}</p>
          ${ex.pesquisa_video ? `<a class="btn ghost" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(ex.pesquisa_video)}">▶ Ver vídeos no YouTube</a>` : ''}
          </div></details>`; }).join('')}
    `, (a) => {
      $('#back', a).onclick = home;
      a.querySelectorAll('details.ex').forEach((d) => d.addEventListener('toggle', () => {
        const n = d.querySelector('[data-anim]');
        if (d.open && !n.dataset.on) { n.dataset.on = '1'; figs.push(Figures.create(n, n.dataset.anim)); }
      }));
    });
  }

  // ---------- como funciona ----------
  function how() {
    const pf = prof(), r = pf.regras_adaptativas;
    view(`
      <header class="top"><button class="icon" id="back" aria-label="Voltar">‹</button><h2>Como funciona</h2><span></span></header>
      <section class="card"><h3>Cada treino (~15 min)</h3>
        <p>Aquecimento de 3 min (sempre, sobretudo logo ao acordar), circuito de 5 exercícios em 2 voltas (~10 min) e 2 min de alongamentos.</p></section>
      <section class="card"><h3>Como o treino se adapta</h3><ul>
        <li><b>Subir:</b> ${esc(r.subir.replace('nivel_max', 'nível máximo'))}</li><li><b>Fácil:</b> ${esc(r.facil)}</li><li><b>Difícil:</b> ${esc(r.dificil)}</li>
        <li><b>Pausas:</b> 1 dia de folga não conta. 2 dias sem treinar: −${Math.abs(r.pausa['2_dias'])} nível; 3 a 6 dias: −${Math.abs(r.pausa['3_a_6_dias'])}; 7 ou mais: −${Math.abs(r.pausa['7_ou_mais_dias'])}.</li>
        <li><b>Dia leve:</b> ${esc(r.dia_leve)}</li><li><b>Cansaço:</b> ${esc(r.cansaco)}</li><li><b>Dor:</b> ${esc(r.dor)}</li></ul></section>
      <section class="card"><h3>Fases até à neve</h3><ul>${pf.fases.map((f) => `<li><b>${esc(f.nome)}</b> (${fmtDate(addDays(S.ski, -f.dias_antes_de))} a ${fmtDate(addDays(S.ski, -f.dias_antes_ate))}, nível máx. ${f.nivel_max}): ${esc(f.objetivo)}</li>`).join('')}</ul></section>
      <section class="card"><h3>Suposições deste perfil (a confirmar)</h3><ul>${(pf.perfil.suposicoes || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <p class="muted small">Isto é um guia geral, não substitui aconselhamento médico. Se tiveres dor no peito, tonturas ou falta de ar fora do normal, para.</p></section>
    `, (a) => { $('#back', a).onclick = home; });
  }

  // ---------- definições ----------
  function settings() {
    const pf = prof(), s = st();
    const maxL = Math.max(...Object.keys(pf.niveis).map(Number));
    view(`
      <header class="top"><button class="icon" id="back" aria-label="Voltar">‹</button><h2>Definições</h2><span></span></header>
      <section class="card"><h3>Perfil</h3>
        <label class="field">Nome <input id="nm" value="${esc(s.name)}" maxlength="20"></label>
        <div class="row"><span>Nível atual: <b id="lv">${s.level}</b></span><span><button class="icon" id="dn">−</button><button class="icon" id="up">+</button></span></div>
        <p class="muted small">Só mexe no nível à mão se a app estiver claramente fora do teu ritmo.</p></section>
      <section class="card"><h3>Viagem</h3>
        <label class="field">Data de partida para a neve <input type="date" id="ski" value="${esc(S.ski || '')}"></label>
        <p class="muted small">Fica guardada só neste telemóvel. As fases do plano contam a partir desta data.</p></section>
      <section class="card"><h3>Aspeto</h3>
        <div class="seg" role="radiogroup" aria-label="Tema">${[['sistema', 'Sistema'], ['claro', 'Claro'], ['escuro', 'Escuro']].map(([k, l]) => `<button class="btn ${(S.tema || 'sistema') === k ? 'sel' : ''}" role="radio" aria-checked="${(S.tema || 'sistema') === k}" data-tema="${k}">${l}</button>`).join('')}</div>
        <p class="muted small">"Sistema" segue a definição do telemóvel.</p></section>
      <section class="card"><h3>Durante o treino</h3>
        <label class="check"><input type="checkbox" id="voz" ${S.voz ? 'checked' : ''}> Voz a dizer o exercício</label>
        <button class="btn ghost" id="tvoz">🔊 Testar voz</button>
        <p class="small" id="tvozr" aria-live="polite"></p>
        <label class="check"><input type="checkbox" id="som" ${S.som ? 'checked' : ''}> Bips nos últimos 3 segundos</label>
        <label class="check"><input type="checkbox" id="ritmo" ${S.ritmo ? 'checked' : ''}> Bip curto em cada repetição (marca o ritmo)</label></section>
      <section class="card"><h3>Histórico</h3>
        <ul class="hist">${s.hist.slice(-15).reverse().map((h) => `<li>${fmtDate(h.d)} · ${esc(pf.sessoes[h.s] ? pf.sessoes[h.s].nome : h.s)} · nív. ${h.lvl} · ${({ facil: 'fácil', bom: 'bom', dificil: 'difícil' })[h.r] || ''}${h.extra ? ' · +reforço' : ''}${h.xtra ? ` · extra ${h.xtra} min` : ''}${h.fc ? ` · ${h.fc} bpm` : ''}${h.kcal != null ? ` · ${h.kcal} kcal` : ''}${h.dor ? ' · dor' : ''}</li>`).join('') || '<li class="muted">Ainda sem treinos.</li>'}</ul>
        <div class="btns"><button class="btn ghost" id="undo">Apagar o último treino</button>
        <button class="btn ghost" id="exp">Exportar cópia de segurança</button>
        <label class="btn ghost">Importar cópia<input type="file" id="imp" accept="application/json" hidden></label>
        <button class="btn danger" id="reset">Recomeçar este perfil do zero</button></div>
        <p class="muted small">Os dados ficam só neste telemóvel. Faz uma cópia de segurança de vez em quando.</p></section>
      <p class="muted small pad">Versão da app: ${VERSAO}</p>
    `, (a) => {
      $('#back', a).onclick = home;
      $('#nm', a).onchange = (e) => { s.name = e.target.value.trim() || s.name; save(); };
      $('#up', a).onclick = () => { s.level = Math.min(maxL, s.level + 1); s.good = s.easy = s.hard = 0; save(); $('#lv').textContent = s.level; };
      $('#dn', a).onclick = () => { s.level = Math.max(1, s.level - 1); s.good = s.easy = s.hard = 0; save(); $('#lv').textContent = s.level; };
      $('#ski', a).onchange = (e) => { if (e.target.value) { S.ski = e.target.value; save(); } };
      a.querySelectorAll('[data-tema]').forEach((b) => b.onclick = () => { S.tema = b.dataset.tema; save(); applyTheme(); settings(); });
      $('#ritmo', a).onchange = (e) => { S.ritmo = e.target.checked; save(); };
      $('#tvoz', a).onclick = () => {
        const r = $('#tvozr'), vs = loadVoices(), pt = vs.filter((x) => /^pt/i.test(x.lang));
        const info = `Vozes no telemóvel: ${vs.length} (portuguesas: ${pt.length ? pt.map((x) => `${x.name} ${x.lang}`).slice(0, 3).join(', ') : 'nenhuma'}).`;
        if (!S.voz) { r.textContent = 'A voz está desligada: liga "Voz a dizer o exercício".'; return; }
        if (!window.speechSynthesis) { r.textContent = 'Este navegador não tem voz (speechSynthesis). Experimenta abrir a app no Chrome.'; return; }
        r.textContent = 'A falar… ' + info;
        const t0 = Date.now();
        say('Olá! Este é o teste de voz do treino.', (res) => {
          const ok = res.ok && Date.now() - t0 > 500;
          r.textContent = (ok ? `✓ Funcionou com ${res.voz}. ` : `✗ Não falou${res.erro ? ` (erro: ${res.erro})` : ''}. Voz: ${res.voz || '?'}. `) + info;
        });
        setTimeout(() => { if (/^A falar/.test(r.textContent)) r.textContent = '✗ Sem resposta do motor de voz ao fim de 6 s. ' + info; }, 6000);
      };
      $('#voz', a).onchange = (e) => { S.voz = e.target.checked; save(); };
      $('#som', a).onchange = (e) => { S.som = e.target.checked; save(); };
      $('#undo', a).onclick = () => { if (s.hist.length) ask('Apagar o último treino registado? (o nível não volta atrás automaticamente)', 'Apagar', () => { s.hist.pop(); save(); settings(); }); };
      $('#exp', a).onclick = () => {
        const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
        const u = URL.createObjectURL(blob), l = document.createElement('a');
        l.href = u; l.download = `treino-neve-${todayKey()}.json`; document.body.appendChild(l); l.click(); l.remove();
      };
      $('#imp', a).onchange = (e) => {
        const f = e.target.files[0]; if (!f) return;
        f.text().then((t) => { const d = JSON.parse(t); if (!d.p) throw new Error('x'); storage.set(STORE_KEY, JSON.stringify(d)); S = load(); home(); }).catch(() => ask('Ficheiro inválido.'));
      };
      $('#reset', a).onclick = () => {
        ask(`Apagar todo o histórico de ${s.name} e voltar ao nível inicial?`, 'Apagar tudo', () => {
          S.p[pf.perfil.id] = { level: pf.regras_adaptativas.nivel_inicial || 1, hist: [], rot: 0, good: 0, easy: 0, hard: 0, name: s.name };
          save(); home();
        });
      };
    });
  }

  window.__treino = { plan, buildItems, applyResult, get S() { return S; }, home };
  home();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
