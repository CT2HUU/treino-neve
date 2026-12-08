"""Gera as capturas de ecrã da tour do README (tour/*.png).
Usa datas fictícias (hoje e data da viagem inventados) para não revelar a data real da viagem."""
import sys
from playwright.sync_api import sync_playwright

OUT = sys.argv[1]
APP = 'file://' + __import__('os').path.abspath('docs/index.html')
FAKE_TODAY = '2026-01-14'
FAKE_SKI = '2026-03-07'
INIT = "window.__TODAY__ = '%s';" % FAKE_TODAY
SEED = r"""
(ski) => {
  const T = window.__treino, S = T.S; S.ski = ski;
  const days = [-20, -19, -18, -16, -15, -13, -12, -11, -9, -8, -6, -5, -4, -2, -1];
  const fc = [139, 137, 138, 135, 134, 133, 134, 131, 130, 131, 128, 129, 127, 126, 125];
  const r = ['bom', 'bom', 'bom', 'bom', 'facil', 'bom', 'bom', 'bom', 'bom', 'dificil', 'bom', 'bom', 'bom', 'facil', 'bom'];
  const add = (k, n) => { const d = new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) + n * 864e5); return d.toISOString().slice(0, 10); };
  S.p.bruno.hist = days.map((n, i) => ({ d: add(window.__TODAY__, n), s: i % 2 ? 'B' : 'A', lvl: 1 + Math.floor(i / 6), r: r[i], fc: fc[i], kcal: 78 + i * 2, leve: false, extra: i === 12 }));
  S.p.bruno.level = 3; S.p.bruno.rot = days.length; S.p.bruno.good = 1;
  localStorage.setItem('treino-neve.v1', JSON.stringify(S)); T.home();
}
"""


def shot(pg, name, full=False):
    pg.wait_for_timeout(350)
    pg.screenshot(path=f'{OUT}/{name}.png', full_page=full)
    print('ok', name)


def to_stage(pg, test):
    for _ in range(120):
        if pg.evaluate(test):
            return
        pg.click('#next'); pg.wait_for_timeout(40)
    raise SystemExit('não encontrei o ecrã: ' + test)


with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, color_scheme='light')
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script(INIT)
    pg.goto(APP); pg.wait_for_timeout(400)
    shot(pg, '01-data-da-viagem')
    pg.fill('#skid', FAKE_SKI); pg.click('#oks')
    pg.evaluate(SEED, FAKE_SKI)
    shot(pg, '02-inicio')
    pg.evaluate("document.querySelector('h3') && [...document.querySelectorAll('h3')].find(h => h.textContent.startsWith('Evolução')).scrollIntoView({block: 'start'})")
    shot(pg, '03-evolucao')
    pg.evaluate('window.scrollTo(0, 0)')
    pg.click('#go-extra'); shot(pg, '04-treino-extra')
    pg.click('[data-m="0"]')
    pg.click('#go'); shot(pg, '05-plano-da-sessao')
    pg.click('#start'); pg.wait_for_timeout(1200); shot(pg, '06-aquecimento')
    pg.click('#next'); shot(pg, '07-a-seguir')
    to_stage(pg, "document.querySelector('#stage h2') && document.querySelector('#stage h2').textContent.includes('Rotação')")
    pg.wait_for_timeout(15400); shot(pg, '08-muda-de-lado')
    to_stage(pg, "document.querySelector('#blk').textContent.startsWith('Circuito') && !!document.querySelector('#stage h2')")
    pg.wait_for_timeout(1500); shot(pg, '09-circuito')
    to_stage(pg, "document.querySelector('#stage').className === 'rest'")
    pg.click('#pause'); pg.wait_for_timeout(900); shot(pg, '10-descanso-em-pausa')
    pg.click('#pause')
    to_stage(pg, "!!document.querySelector('#yes')")
    pg.wait_for_timeout(1500); shot(pg, '11-reforco')
    pg.click('#no')
    to_stage(pg, "!!document.querySelector('[data-r]')")
    pg.fill('#kcal', '104'); pg.fill('#fc', '124'); pg.click('body', position={'x': 5, 'y': 5})
    shot(pg, '12-fim-do-treino')
    pg.click('[data-r=bom]'); shot(pg, '13-registado')
    pg.click('#ok'); pg.click('#lib'); pg.click('details.ex >> nth=7')
    pg.evaluate("document.querySelectorAll('details.ex')[7].scrollIntoView({block: 'start'})")
    pg.wait_for_timeout(1200); shot(pg, '14-exercicios')
    pg.click('#back'); pg.click('#how'); shot(pg, '15-como-funciona')
    pg.click('#back'); pg.click('#cfg'); shot(pg, '16-definicoes')
    pg.evaluate("document.querySelector('#exp').scrollIntoView({block: 'center'})"); shot(pg, '17-copia-de-seguranca')
    pg.evaluate('window.scrollTo(0, 0)')
    pg.click('[data-tema=escuro]'); pg.click('#back'); shot(pg, '18-modo-escuro')
    print('errors:', errs)
    b.close()
