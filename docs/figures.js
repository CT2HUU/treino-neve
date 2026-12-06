// Figuras animadas (boneco de palitos) para cada exercício.
// Ângulos em graus, medidos a partir da vertical para baixo; positivo = para a frente (direita).
// 0 = para baixo, 90 = para a frente, 180 = para cima, -90 = para trás.
(function () {
  const SEG = { torso: 50, neck: 13, headR: 9, thigh: 40, shin: 40, foot: 13, ua: 28, fa: 26 };
  const GROUND = 188, W = 240, H = 200;

  const dir = (a) => { const r = a * Math.PI / 180; return [Math.sin(r), Math.cos(r)]; };
  const add = (p, a, len) => { const d = dir(a); return [p[0] + d[0] * len, p[1] + d[1] * len]; };

  const STAND = { t: 180, l1: [0, 0], l2: [0, 0], a1: [8, 15], a2: [-8, -3] };
  const Q = { t: 106, l1: [0, -90, -90], l2: [0, -90, -90], a1: [0, 0], a2: [0, 0], anchor: 'knee1', ax: 80 };
  const LYING = { t: -90, h: -100 };
  const P = (base, over) => Object.assign({}, base, over);

  // Cada animação: frames (sequência em ciclo), dur (ms por ciclo), anchor/ax, props
  const ANIM = {
    marcha_lugar: { dur: 1400, frames: [
      P(STAND, { l1: [70, 5], l2: [0, 0], a1: [-35, -20], a2: [40, 100], anchor: 'pelvis', ax: 120 }),
      P(STAND, { l1: [0, 0], l2: [70, 5], a1: [40, 100], a2: [-35, -20], anchor: 'pelvis', ax: 120 })] },
    circulos_anca: { front: true, dur: 2600, frames: [
      { t: 174, l1: [-4, -4, -90], l2: [16, 16, 90], a1: [-40, 50], a2: [40, -50], anchor: 'ankle1', ax: 106 },
      { t: 180, l1: [-10, -10, -90], l2: [10, 10, 90], a1: [-40, 50], a2: [40, -50], anchor: 'ankle1', ax: 106, lift: 3 },
      { t: 186, l1: [-16, -16, -90], l2: [4, 4, 90], a1: [-40, 50], a2: [40, -50], anchor: 'ankle1', ax: 106 },
      { t: 180, l1: [-10, -10, -90], l2: [10, 10, 90], a1: [-40, 50], a2: [40, -50], anchor: 'ankle1', ax: 106, lift: -3 }] },
    gato_vaca: { mat: true, dur: 4000, frames: [
      P(Q, { arch: 14, h: 30 }), P(Q, { arch: -10, h: 135 })] },
    rotacao_toracica: { mat: true, dur: 3600, frames: [
      P(Q, { a1: [-20, -60], h: 40 }), P(Q, { a1: [170, 178], h: 150 })] },
    bom_dia: { dur: 3200, frames: [
      P(STAND, { a1: [25, 160], a2: [25, 160], anchor: 'ankle1', ax: 125 }),
      P(STAND, { t: 105, l1: [12, 0], l2: [12, 0], a1: [-50, 85], a2: [-50, 85], anchor: 'ankle1', ax: 125 })] },
    agachamento_suave: { dur: 3600, frames: [
      P(STAND, { anchor: 'ankle1', ax: 120 }),
      P(STAND, { t: 160, l1: [45, -18], l2: [45, -18], a1: [75, 85], a2: [75, 85], anchor: 'ankle1', ax: 120 })] },
    agachamento: { dur: 3000, frames: [
      P(STAND, { anchor: 'ankle1', ax: 125 }),
      P(STAND, { t: 140, l1: [82, -28], l2: [82, -28], a1: [90, 90], a2: [88, 88], anchor: 'ankle1', ax: 125 })] },
    ponte_gluteos: { mat: true, dur: 3600, frames: [
      P(LYING, { l1: [135, 45], l2: [135, 45], a1: [90, 90], a2: [90, 90], anchor: 'ankle1', ax: 165 }),
      P(LYING, { t: -62, h: -95, l1: [108, 28], l2: [108, 28], a1: [80, 90], a2: [80, 90], anchor: 'ankle1', ax: 165 })] },
    afundo_tras: { dur: 3400, frames: [
      P(STAND, { anchor: 'ankle1', ax: 140 }),
      P(STAND, { l1: [88, 0], l2: [-22, -88, -77], anchor: 'ankle1', ax: 140 })] },
    afundo_lateral: { front: true, dur: 3400, frames: [
      { t: 180, l1: [-27, -27, -90], l2: [27, 27, 90], a1: [-35, 95], a2: [35, -95], anchor: 'ankle2', ax: 156 },
      { t: 176, l1: [-45, 0, -90], l2: [33, 33, 90], a1: [-35, 95], a2: [35, -95], anchor: 'ankle2', ax: 156 }] },
    cadeira_parede: { wall: 78, dur: 3000, frames: [
      { t: 180, l1: [88, 0], l2: [86, 0], a1: [25, 160], a2: [25, 160], anchor: 'pelvis', ax: 88 },
      { t: 180, l1: [90, 0], l2: [88, 0], a1: [25, 160], a2: [25, 160], anchor: 'pelvis', ax: 88 }] },
    abducao_lateral: { front: true, mat: true, dur: 3200, frames: [
      P(LYING, { h: -95, l1: [90, 90, 180], l2: [80, 100, 180], a1: [30, 5], a2: [-150, 130], anchor: 'pelvis', ax: 115 }),
      P(LYING, { h: -95, l1: [125, 125, 215], l2: [80, 100, 180], a1: [30, 5], a2: [-150, 130], anchor: 'pelvis', ax: 115 })] },
    equilibrio_alcance: { dur: 4800, frames: [
      P(STAND, { l2: [8, -25], a1: [40, 60], a2: [-40, -30], anchor: 'ankle1', ax: 115 }),
      P(STAND, { t: 168, l1: [35, -15], l2: [62, 40], a1: [40, 60], a2: [-40, -30], anchor: 'ankle1', ax: 115 }),
      P(STAND, { l2: [8, -25], a1: [40, 60], a2: [-40, -30], anchor: 'ankle1', ax: 115 }),
      P(STAND, { t: 192, l1: [35, -15], l2: [-35, -40], a1: [40, 60], a2: [-40, -30], anchor: 'ankle1', ax: 115 })] },
    peso_morto_unilateral: { dur: 4000, frames: [
      P(STAND, { l2: [5, -10], a1: [3, 3], a2: [-3, -3], anchor: 'ankle1', ax: 135 }),
      P(STAND, { t: 92, h: 95, l1: [10, 0], l2: [-92, -92, 0], a1: [5, 5], a2: [0, 0], anchor: 'ankle1', ax: 135 })] },
    gemeos: { dur: 2200, frames: [
      P(STAND, { a1: [10, 10], a2: [-5, -5], anchor: 'ankle1', ax: 115 }),
      P(STAND, { l1: [0, 0, 35], l2: [0, 0, 35], a1: [10, 10], a2: [-5, -5], anchor: 'ankle1', ax: 115 })] },
    prancha: { mat: true, dur: 3000, frames: [
      { t: 98, l1: [-82, -82, 35], l2: [-82, -82, 35], a1: [0, 90], a2: [0, 90], anchor: 'hand1', ax: 190 },
      { t: 98, h: 102, l1: [-82, -82, 35], l2: [-82, -82, 35], a1: [0, 90], a2: [0, 90], anchor: 'hand1', ax: 190 }] },
    prancha_lateral: { front: true, mat: true, dur: 3200, frames: [
      { t: 114, l1: [-86, -86, -90], l2: [-84, -84, -90], a1: [0, 90], a2: [178, 178], anchor: 'ankle1', ax: 45 },
      { t: 103, l1: [-77, -77, -90], l2: [-75, -75, -90], a1: [0, 90], a2: [178, 178], anchor: 'ankle1', ax: 45 }] },
    dead_bug: { mat: true, dur: 3400, frames: [
      P(LYING, { l1: [180, 90, 90], l2: [180, 90, 90], a1: [180, 180], a2: [180, 180], anchor: 'pelvis', ax: 130 }),
      P(LYING, { l1: [100, 95, 120], l2: [180, 90, 90], a1: [180, 180], a2: [-100, -100], anchor: 'pelvis', ax: 130 })] },
    bird_dog: { mat: true, dur: 3600, frames: [
      P(Q, {}), P(Q, { a1: [100, 100], l2: [-92, -92, -60], h: 115 })] },
    flexoes: { mat: true, dur: 3000, frames: [
      { t: 127, h: 120, l1: [-53, -120, -120], l2: [-53, -120, -120], a1: [0, 8], a2: [0, 8], anchor: 'knee1', ax: 55 },
      { t: 107, h: 105, l1: [-73, -120, -120], l2: [-73, -120, -120], a1: [-70, 45], a2: [-70, 45], anchor: 'knee1', ax: 55 }] },
    saltos_laterais: { front: true, dur: 2400, frames: [
      { t: 186, l1: [-20, 12, -90], l2: [-30, -62, -90], a1: [35, 45], a2: [55, 65], anchor: 'pelvis', ax: 85 },
      { t: 174, l1: [30, 62, 90], l2: [20, -12, 90], a1: [-55, -65], a2: [-35, -45], anchor: 'pelvis', ax: 155 }] },
    along_flexores: { mat: true, dur: 4200, frames: [
      P(STAND, { l1: [95, 0], l2: [-25, -90, -90], a1: [-20, 60], a2: [-20, 60], anchor: 'ankle1', ax: 150 }),
      P(STAND, { t: 186, l1: [100, 0], l2: [-32, -90, -90], a1: [-20, 60], a2: [-20, 60], anchor: 'ankle1', ax: 150 })] },
    along_posteriores: { mat: true, dur: 4200, frames: [
      P(LYING, { l1: [168, 168, 100], l2: [135, 45], a1: [150, 165], a2: [150, 165], anchor: 'pelvis', ax: 120 }),
      P(LYING, { l1: [178, 178, 110], l2: [135, 45], a1: [158, 175], a2: [158, 175], anchor: 'pelvis', ax: 120 })] },
    along_figura4: { mat: true, dur: 4200, frames: [
      P(LYING, { l2: [140, 45], l1: [118, -60, 90, 0.4], a1: [130, 120], a2: [130, 120], anchor: 'pelvis', ax: 115 }),
      P(LYING, { l2: [165, 80], l1: [140, -40, 90, 0.4], a1: [145, 125], a2: [145, 125], anchor: 'pelvis', ax: 115 })] },
    postura_crianca: { mat: true, dur: 5000, frames: [
      { t: 74, h: 78, l1: [60, -90, -90], l2: [60, -90, -90], a1: [95, 92], a2: [95, 92], anchor: 'pelvis', ax: 80 },
      { t: 77, h: 80, l1: [60, -90, -90], l2: [60, -90, -90], a1: [97, 92], a2: [97, 92], anchor: 'pelvis', ax: 80 }] },
  };

  function fk(p, front) {
    const pts = {};
    const pel = [0, 0];
    pts.pelvis = pel;
    pts.neck = add(pel, p.t, SEG.torso);
    pts.head = add(pts.neck, p.h == null ? p.t : p.h, SEG.neck);
    const sh = add(pel, p.t, SEG.torso - 4);
    pts.sh = sh;
    for (const k of ['1', '2']) {
      const l = p['l' + k] || [0, 0];
      const fscale = front ? 0.5 : 1;
      pts['knee' + k] = add(pel, l[0], SEG.thigh);
      pts['ankle' + k] = add(pts['knee' + k], l[1], SEG.shin * (l[3] || 1));
      pts['toe' + k] = add(pts['ankle' + k], l[2], SEG.foot * fscale);
      const a = p['a' + k] || [0, 0];
      pts['elbow' + k] = add(sh, a[0], SEG.ua);
      pts['hand' + k] = add(pts['elbow' + k], a[1], SEG.fa);
    }
    // chão: ponto mais baixo toca no chão
    let maxY = pts.head[1] + SEG.headR;
    for (const [k, v] of Object.entries(pts)) if (k !== 'head') maxY = Math.max(maxY, v[1] + 3.5);
    const anchor = pts[p.anchor || 'ankle1'];
    const dx = (p.ax == null ? 120 : p.ax) - anchor[0];
    const dy = GROUND - maxY - (p.lift || 0);
    for (const k in pts) pts[k] = [pts[k][0] + dx, pts[k][1] + dy];
    return pts;
  }

  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
  const sa = (x, y) => { let d = ((y - x) % 360 + 540) % 360 - 180; return d; };
  function lerpPose(a, b, u) {
    const out = { anchor: a.anchor };
    for (const k of ['t', 'h']) out[k] = a[k] + sa(a[k], b[k]) * u;
    for (const k of ['ax', 'lift', 'arch']) out[k] = a[k] + (b[k] - a[k]) * u;
    for (const k of ['l1', 'l2', 'a1', 'a2']) out[k] = a[k].map((x, i) => (k[0] === 'l' && i === 3) ? x + (b[k][i] - x) * u : x + sa(x, b[k][i]) * u);
    return out;
  }
  function normalize(anim) {
    if (anim._n) return;
    anim._n = true;
    anim.frames = anim.frames.map((f) => {
      const o = Object.assign({}, f);
      o.h = f.h == null ? f.t : f.h;
      o.ax = f.ax == null ? 120 : f.ax; o.lift = f.lift || 0; o.arch = f.arch || 0;
      o.anchor = f.anchor || 'ankle1';
      for (const k of ['1', '2']) {
        const l = (f['l' + k] || [0, 0]).slice();
        if (l[2] == null) l[2] = anim.front ? (k === '1' ? -90 : 90) : 90;
        if (l[3] == null) l[3] = 1;
        o['l' + k] = l;
        o['a' + k] = (f['a' + k] || [0, 0]).slice();
      }
      return o;
    });
  }

  function poseAt(anim, time) {
    const fr = anim.frames, n = fr.length;
    const segDur = anim.dur / (n === 2 ? 2 : n);
    const seq = n === 2 ? [0, 1, 0] : [...fr.keys(), 0];
    const steps = seq.length - 1;
    const t = ((Math.max(0, time) % (segDur * steps)) / segDur);
    const i = Math.max(0, Math.min(steps - 1, Math.floor(t))), u = Math.min(1, t - i);
    // pequena pausa nos extremos: usa ease
    return lerpPose(fr[seq[i]], fr[seq[i + 1]], ease(Math.min(1, u * 1.15)));
  }

  const NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function create(container, id, opts) {
    opts = opts || {};
    let anim = ANIM[id];
    if (anim) normalize(anim);
    if (anim && opts.dur) anim = Object.assign({}, anim, { dur: opts.dur });
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig', role: 'img', 'aria-label': id });
    container.innerHTML = '';
    container.appendChild(svg);
    if (!anim) { el('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', class: 'fig-missing' }, svg).textContent = '—'; return { stop() {} }; }
    if (anim.mat) el('rect', { x: 20, y: GROUND - 1, width: 200, height: 6, rx: 3, class: 'fig-mat' }, svg);
    el('line', { x1: 0, y1: GROUND + 5, x2: W, y2: GROUND + 5, class: 'fig-ground' }, svg);
    if (anim.wall != null) el('rect', { x: anim.wall - 10, y: 20, width: 10, height: GROUND - 15, class: 'fig-wall' }, svg);
    const g = el('g', {}, svg);
    const far = el('g', { class: 'fig-far' }, g);
    const body = el('g', { class: 'fig-near' }, g);
    const mk = (parent) => el('polyline', { fill: 'none' }, parent);
    const legF = mk(far), armF = mk(far);
    const torso = el('path', { fill: 'none' }, body);
    const head = el('circle', { r: SEG.headR, class: 'fig-head' }, body);
    const legN = mk(body), armN = mk(body);
    const pl = (pts) => pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    function draw(pose) {
      const p = fk(pose, anim.front);
      legF.setAttribute('points', pl([p.pelvis, p.knee2, p.ankle2, p.toe2]));
      armF.setAttribute('points', pl([p.sh, p.elbow2, p.hand2]));
      legN.setAttribute('points', pl([p.pelvis, p.knee1, p.ankle1, p.toe1]));
      armN.setAttribute('points', pl([p.sh, p.elbow1, p.hand1]));
      const mx = (p.pelvis[0] + p.neck[0]) / 2, my = (p.pelvis[1] + p.neck[1]) / 2;
      const d = dir(pose.t), arch = pose.arch || 0;
      const cx = mx + d[1] * arch, cy = my - d[0] * arch;
      torso.setAttribute('d', `M${p.pelvis[0].toFixed(1)},${p.pelvis[1].toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${p.neck[0].toFixed(1)},${p.neck[1].toFixed(1)}`);
      head.setAttribute('cx', p.head[0].toFixed(1));
      head.setAttribute('cy', p.head[1].toFixed(1));
    }
    let raf = 0, start = performance.now(), stopped = false;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function loop(now) {
      if (stopped) return;
      draw(poseAt(anim, now - start + (opts.offset || 0)));
      raf = requestAnimationFrame(loop);
    }
    if (opts.time != null) draw(poseAt(anim, opts.time));
    else if (reduce || opts.static) draw(anim.frames[anim.frames.length > 1 ? 1 : 0]);
    else raf = requestAnimationFrame(loop);
    return { stop() { stopped = true; cancelAnimationFrame(raf); } };
  }

  window.Figures = { __anim: ANIM, create, has: (id) => !!ANIM[id], ids: Object.keys(ANIM) };
})();
