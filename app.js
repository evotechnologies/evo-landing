(() => {
'use strict';
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const CFG = window.EVO_CONFIG || {};

// Crea un elemento. Todo texto entra como texto, nunca como HTML.
function el(tag, props = {}, ...hijos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined) n.setAttribute(k, v);
  }
  n.append(...hijos.filter(h => h !== null && h !== undefined));
  return n;
}
function sv(tag, attrs, padre) {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (padre) padre.append(n);
  return n;
}

/* ── El reactor de EVO ─────────────────────────────────────────────────── */
const pt = (r, g) => { const a = (g - 90) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; };
const arco = (r, a, b) => {
  const [x, y] = pt(r, a), [X, Y] = pt(r, b);
  return `M${x.toFixed(1)} ${y.toFixed(1)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${X.toFixed(1)} ${Y.toFixed(1)}`;
};
const animados = [];
function reactor(svg) {
  const g = c => sv('g', { class: c }, svg);
  const trazo = (p, d, w) => {
    sv('path', { d, 'stroke-width': w + 16, class: 'halo' }, p);
    sv('path', { d, 'stroke-width': w }, p);
  };
  const circ = (p, r, w, c = '') => sv('circle', { r, 'stroke-width': w, class: c }, p);

  const fuera = g('giro');
  circ(fuera, 400, 7); circ(fuera, 384, 2, 'tenue');
  [[-42, -24], [34, 58], [74, 102], [146, 172], [226, 262]].forEach(([a, b]) => trazo(fuera, arco(404, a, b), 22));

  const gm = g('rayas'), marcas = [];
  for (let i = 0; i < 60; i++) {
    const [x, y] = pt(322, i * 6 + 180), [X, Y] = pt(350, i * 6 + 180);
    marcas.push(sv('path', { d: `M${x} ${y}L${X} ${Y}`, 'stroke-width': 7 }, gm));
  }
  const gb = g('banda'), banda = [];
  for (let i = 0; i < 12; i++) { const a = -92 + i * 19.6; banda.push(sv('path', { d: arco(281, a, a + 18.6), 'stroke-width': 46 }, gb)); }

  const aviso = g('aviso');
  sv('path', { d: arco(247, 262, 318), 'stroke-width': 9 }, aviso);
  sv('path', { d: arco(252, 236, 260), 'stroke-width': 20, 'stroke-linecap': 'round' }, aviso);
  [336, 348, 0, 12, 24].forEach(a => { const [cx, cy] = pt(246, a); sv('circle', { cx, cy, r: 5 }, aviso); });

  const dentro = g('giro');
  circ(dentro, 222, 9);
  [[20, 82], [128, 150], [188, 214], [262, 280], [306, 330]].forEach(([a, b]) => trazo(dentro, arco(222, a, b), 17));

  const giros = quieto.matches ? [] : [[fuera, 90, 1], [dentro, 46, -1]].map(([n, s, d]) =>
    n.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${360 * d}deg)` }], { duration: s * 1000, iterations: Infinity }));
  animados.push({ nodo: svg, giros });
  return {
    nivel(n) { marcas.forEach((m, i) => m.classList.toggle('viva', Math.abs(i - 30) < n)); },
    banda(n) { banda.forEach((b, i) => b.classList.toggle('viva', i < n)); },
    aviso(v) { aviso.classList.toggle('viva', v); },
    ritmo(r) { giros.forEach(a => a.updatePlaybackRate(r)); }
  };
}
const nucleo = reactor($('#reactor')), mini = reactor($('#reactor-pasa'));
nucleo.nivel(5);

/* ── La esfera de partículas: se arrastra y gira ───────────────────────── */
const esfera = (() => {
  const cv = $('#esfera'), cx = cv.getContext('2d'), N = 460, pts = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963;
    pts.push([r * Math.cos(a), y, r * Math.sin(a)]);
  }
  const e = { ry: .4, rx: -.25, v: .004, energia: 0, meta: 0, tono: '98,220,245', visible: true };
  let t = 0, raf = 0, lado = 0;
  function pinta() {
    if (!lado) return;
    cx.clearRect(0, 0, lado, lado);
    const R = lado * .222 * (1 + e.energia * .05 * Math.sin(t * 5)), c = lado / 2, px = lado / 520;
    const sy = Math.sin(e.ry), cy = Math.cos(e.ry), sx = Math.sin(e.rx), cr = Math.cos(e.rx);
    for (const [x, y, z] of pts) {
      const x1 = x * cy + z * sy, z1 = z * cy - x * sy, y2 = y * cr - z1 * sx, z2 = z1 * cr + y * sx;
      const o = 1 + e.energia * .16 * Math.sin(t * 6 + y * 5 + x * 3), p = Math.max(0, (z2 + 1) / 2);
      cx.fillStyle = `rgba(${e.tono},${(.12 + p * .8).toFixed(2)})`;
      cx.beginPath(); cx.arc(c + x1 * R * o, c + y2 * R * o, (1 + p * 2.1) * px, 0, 7); cx.fill();
    }
  }
  function paso() {
    raf = 0;
    if (!e.visible || document.hidden || quieto.matches) return;
    t += .016; e.energia += (e.meta - e.energia) * .06;
    e.ry += e.v; e.v += (.004 + e.energia * .02 - e.v) * .03;
    pinta(); raf = requestAnimationFrame(paso);
  }
  e.sigue = () => { if (quieto.matches) pinta(); else if (!raf) raf = requestAnimationFrame(paso); };
  new ResizeObserver(() => {
    const w = cv.clientWidth; if (!w) return;
    lado = cv.width = cv.height = Math.round(w * Math.min(devicePixelRatio || 1, 2));
    pinta(); e.sigue();
  }).observe(cv);
  document.addEventListener('visibilitychange', e.sigue);
  return e;
})();

// Lo que no se ve, no gasta batería.
const ojo = new IntersectionObserver(es => es.forEach(x => {
  animados.find(k => k.nodo === x.target).giros.forEach(g => x.isIntersecting ? g.play() : g.pause());
  if (x.target.id === 'reactor') { esfera.visible = x.isIntersecting; esfera.sigue(); }
}));
animados.forEach(a => ojo.observe(a.nodo));

/* ── Demostración ──────────────────────────────────────────────────────── */
const stage = $('#stage'), core = $('#core'), voz = $('#voz'), panel = $('#panel');
const FASES = {
  reposo:      ['Te escucho', 1, 0, '98,220,245'],
  escuchando:  ['Escuchando', 1.8, .6, '98,220,245'],
  pensando:    ['Pensando', 7, .8, '98,220,245'],
  trabajando:  ['Trabajando', 3, .5, '98,190,245'],
  verificando: ['Revisando el trabajo', 4, .4, '242,207,74'],
  decide:      ['Tú decides', .6, .15, '255,181,71'],
  listo:       ['Listo', 1, .2, '62,224,161']
};
const ORDEN = ['pauta', 'anuncios', 'competencia', 'informe'];
let corrida = 0, actual = null, pulso = 0;

function fase(f) {
  const [txt, ritmo, energia, tono] = FASES[f];
  stage.dataset.fase = f; $('#core-txt').textContent = txt;
  nucleo.ritmo(ritmo); nucleo.aviso(f === 'verificando' || f === 'decide');
  esfera.meta = energia; esfera.tono = tono; esfera.sigue();
  clearInterval(pulso);
  if (f === 'escuchando' && !quieto.matches) pulso = setInterval(() => nucleo.nivel(4 + Math.random() * 26), 110);
  else nucleo.nivel(f === 'reposo' ? 5 : f === 'listo' ? 31 : 12);
  return txt;
}
function di(f, texto) {
  voz.replaceChildren(el('span', { class: 'etq', text: fase(f) + ' ' }),
    ...texto.split(' ').map((p, i) => el('span', { class: 'pal', style: `animation-delay:${i * 60}ms`, text: p + ' ' })));
}
const espera = (ms, id) => new Promise(r => setTimeout(() => r(id === corrida), quieto.matches ? Math.min(ms, 220) : ms));

function activar() {
  if (stage.classList.contains('activo')) return;
  const a = core.getBoundingClientRect();
  stage.classList.add('activo');
  const b = core.getBoundingClientRect();
  if (!quieto.matches) core.animate([
    { transformOrigin: '0 0', transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})` },
    { transformOrigin: '0 0', transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.3,.8,.3,1)' });
}

// En el celular los botones quedan debajo: el trabajo tiene que verse.
function aLaVista() {
  if (matchMedia('(max-width:959px)').matches) stage.scrollIntoView({ block: 'start', behavior: quieto.matches ? 'auto' : 'smooth' });
}

function anuncioSVG(w, h, fondo, tinta, titulo, pie) {
  const s = sv('svg', { viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true' });
  sv('rect', { width: w, height: h, fill: fondo }, s);
  const k = Math.min(w, h * .8) / 100, cy = h * .64;
  sv('circle', { cx: w / 2, cy, r: 36 * k, fill: tinta, opacity: .14 }, s);
  const t = sv('g', { transform: `translate(${w / 2} ${cy}) scale(${k})`, fill: 'none', stroke: tinta, 'stroke-width': 4, 'stroke-linecap': 'round' }, s);
  sv('path', { d: 'M-20 -8h36v14a16 16 0 0 1-16 16h-4a16 16 0 0 1-16-16z', fill: tinta }, t);
  sv('path', { d: 'M16 -4h5a8 8 0 0 1 0 16h-6M-26 29h48M-10 -17c-4-5 4-7 0-13M4 -17c-4-5 4-7 0-13' }, t);
  titulo.forEach((l, i) => { sv('text', { x: w / 2, y: 21 * k + i * 17 * k, 'text-anchor': 'middle', 'font-family': 'Oswald', 'font-weight': 600, 'font-size': 16 * k, fill: tinta }, s).textContent = l; });
  sv('text', { x: w / 2, y: h - 5 * k, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 600, 'font-size': 8.6 * k, fill: tinta }, s).textContent = pie;
  return s;
}

/* Cada pedido: qué hacen los agentes, qué se ve y qué se aprueba. */
const ESC = {
  pauta: {
    pide: 'Revisa mi pauta y dime qué hago',
    agentes: [['Presupuesto y entrega', 'Compara lo que gasta cada campaña'], ['Anuncios y frecuencia', 'Busca los que ya cansaron'], ['Medición', 'Confirma que las ventas se registren']],
    dice: 'Uno rinde, otro ya cansó.',
    arma(ap) {
      let mueve = 10; const filas = {}, caja = el('div');
      [['mejor', 'Desayuno 2x1', 'Rinde', 'bien', 40], ['medio', 'Café en casa', 'Estable', '', 30], ['cansado', 'Promo vieja', 'Cansado', 'mal', 30]].forEach(([id, n, e, c, usd]) => {
        const i = el('i'), s = el('span');
        filas[id] = { usd, i, s };
        caja.append(el('div', { class: 'fila ' + id }, el('b', { text: n }), el('span', { class: 'est ' + c, text: e }), el('div', { class: 'medida' }, i, s)));
      });
      const menos = el('button', { type: 'button', 'aria-label': 'Mover menos', text: '−', onclick: () => pon(mueve - 5) });
      const mas = el('button', { type: 'button', 'aria-label': 'Mover más', text: '+', onclick: () => pon(mueve + 5) });
      const n = el('b', { 'aria-live': 'polite' });
      function pon(v) {
        mueve = Math.max(5, Math.min(30, v)); n.textContent = mueve + ' USD';
        menos.disabled = mueve === 5; mas.disabled = mueve === 30;
        for (const [id, f] of Object.entries(filas)) {
          const u = f.usd + (id === 'mejor' ? mueve : id === 'cansado' ? -mueve : 0);
          f.i.style.width = u + '%'; f.s.textContent = u + ' USD/día';
        }
      }
      pon(10);
      ap.q.append('Pasar ', el('span', { class: 'pasos' }, menos, n, mas), ' al día de «Promo vieja» a «Desayuno 2x1».');
      ap.si = () => `Hecho. ${mueve} USD al día pasaron al anuncio que rinde.`;
      return caja;
    }
  },
  anuncios: {
    pide: 'Arma tres anuncios para el desayuno',
    agentes: [['Ángulos', 'Busca por qué alguien pararía a verlo'], ['Textos', 'Escribe con el tono de tu marca'], ['Piezas', 'Adapta cada formato']],
    dice: 'Tres listos. Elige cuáles salen.',
    arma(ap) {
      const caja = el('div', { class: 'piezas', role: 'group', 'aria-label': 'Elige los anuncios que se publican' });
      const b = [
        [anuncioSVG(90, 160, '#f3dcb8', '#4a2413', ['TU MAÑANA', 'EMPIEZA AQUÍ'], 'Café Aurora'), 'Historia'],
        [anuncioSVG(130, 130, '#0f4f45', '#fbeed3', ['DESAYUNO 2x1'], 'Hasta las 11'), 'Cuadrado'],
        [anuncioSVG(124, 155, '#b93f25', '#fff3df', ['CAFÉ', 'RECIÉN HECHO'], 'Pide para llevar'), 'Vertical']
      ].map(([s, n]) => {
        const x = el('button', { type: 'button', class: 'pieza', 'aria-pressed': 'true', 'aria-label': 'Anuncio ' + n, onclick: () => { x.setAttribute('aria-pressed', x.getAttribute('aria-pressed') !== 'true'); pon(); } }, s);
        caja.append(x); return x;
      });
      let n = 3;
      function pon() {
        n = b.filter(x => x.getAttribute('aria-pressed') === 'true').length;
        ap.q.textContent = n ? `Publicar ${n === 1 ? '1 anuncio' : n + ' anuncios'} en la campaña de desayunos.` : 'Elige al menos uno para publicar.';
        ap.bSi.disabled = !n;
      }
      pon();
      ap.si = () => n === 1 ? 'Hecho. Tu anuncio sale con el desayuno.' : `Hecho. Tus ${n} anuncios salen con el desayuno.`;
      return caja;
    }
  },
  competencia: {
    pide: '¿Qué está anunciando mi competencia?',
    agentes: [['Rastreo', 'Reúne los anuncios activos de la zona'], ['Precios y ofertas', 'Anota qué prometen y a cuánto'], ['Oportunidad', 'Busca lo que nadie está diciendo']],
    dice: 'Hay un hueco. Toca los puntos.',
    arma(ap) {
      const h = el('p', { class: 'hallazgo', 'aria-live': 'polite' }), radar = el('div', { class: 'radar' });
      const D = [
        [30, 30, 'Cafetería A', 'Repite el 2x1 toda la semana.'],
        [74, 38, 'Panadería B', 'Combo con envío gratis los sábados.'],
        [32, 72, 'Cadena C', 'Solo habla de postres.'],
        [70, 76, 'El hueco', 'Nadie ofrece desayuno para llevar.']
      ];
      const bs = D.map(([x, y, n], i) => {
        const b = el('button', { type: 'button', class: 'blip', style: `left:${x}%;top:${y}%`, 'aria-label': n, 'aria-pressed': 'false', onclick: () => ve(i) }, el('i'));
        radar.append(b); return b;
      });
      function ve(i) { bs.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); h.replaceChildren(el('b', { text: D[i][2] }), D[i][3]); }
      ve(3);
      ap.q.textContent = 'Preparar un anuncio de desayuno para llevar.';
      ap.si = () => 'Hecho. El anuncio se prepara y vuelve a ti antes de salir.';
      return el('div', { class: 'radar-caja' }, radar, h);
    }
  },
  informe: {
    pide: 'Hazme el informe del mes para gerencia',
    agentes: [['Datos', 'Junta lo que pasó en el mes'], ['Lectura', 'Explica por qué pasó'], ['Diseño', 'Lo deja listo para presentar']],
    dice: 'Listo en tres formatos.',
    arma(ap) {
      const hoja = el('div', { class: 'hoja-doc' });
      const V = {
        PDF() {
          const c = el('div', { class: 'cols' });
          [38, 46, 44, 61, 82].forEach((v, i) => c.append(el('i', { style: `height:${v}%;animation-delay:${i * 70}ms` })));
          return ['', el('h4', { text: 'El desayuno empujó el mes' }), el('span', { text: 'Conviene darle más espacio.' }), c];
        },
        Excel() {
          const t = el('table');
          [['Campaña', 'USD', 'Estado'], ['Desayuno 2x1', '1.200', 'Rinde'], ['Café en casa', '900', 'Estable'], ['Promo vieja', '900', 'Cansado']].forEach((f, i) => t.append(el('tr', {}, ...f.map(x => el(i ? 'td' : 'th', { text: x })))));
          return ['', t];
        },
        'Presentación'() { return ['lam', el('h4', { text: 'El próximo mes: más desayuno, menos promo vieja.' }), el('span', { text: 'Café Aurora, lámina 1' })]; }
      };
      const tabs = el('div', { class: 'doc-tabs', role: 'group', 'aria-label': 'Formato del informe' });
      let f = 'PDF';
      const bs = Object.keys(V).map(n => { const b = el('button', { type: 'button', text: n, 'aria-pressed': 'false', onclick: () => ve(n) }); tabs.append(b); return b; });
      function ve(n) {
        f = n; bs.forEach(b => b.setAttribute('aria-pressed', b.textContent === n));
        const [c, ...nodos] = V[n](); hoja.className = 'hoja-doc ' + c; hoja.replaceChildren(...nodos);
        ap.q.textContent = `Enviar el informe a gerencia en ${n}.`;
      }
      ve('PDF');
      ap.si = () => `Hecho. Gerencia recibe el informe en ${f}.`;
      return el('div', {}, tabs, hoja);
    }
  }
};

function marcaChip(k, vista) {
  $$('#chips button').forEach(b => {
    b.removeAttribute('aria-current');
    if (b.dataset.esc === k) { b.setAttribute('aria-current', 'true'); if (vista) b.classList.add('vista'); }
  });
}

async function correr(k, texto) {
  const id = ++corrida, E = ESC[k]; actual = k;
  activar(); marcaChip(k);
  nucleo.banda(0); panel.hidden = true; panel.replaceChildren();
  di('escuchando', '«' + (texto || E.pide) + '»');
  aLaVista();
  if (!await espera(1250, id)) return;
  di('pensando', 'Reparto el trabajo.');
  if (!await espera(750, id)) return;

  di('trabajando', 'Tres agentes en marcha.');
  const filas = E.agentes.map(([n, h]) => el('div', { class: 'agente' }, el('span', { class: 'luz' }), el('b', { text: n }), el('small', { text: h }), el('span', { class: 'pista' }, el('i'))));
  panel.replaceChildren(...filas); panel.hidden = false;
  const T = [1350, 2300, 1850];
  filas.forEach((f, i) => {
    f.classList.add('va');
    const b = $('i', f); b.style.transitionDuration = T[i] + 'ms';
    requestAnimationFrame(() => requestAnimationFrame(() => { b.style.transform = 'scaleX(1)'; }));
    espera(T[i], id).then(ok => { if (ok) f.classList.replace('va', 'ya'); });
  });
  for (let i = 1; i <= 12; i++) { if (!await espera(quieto.matches ? 30 : 195, id)) return; nucleo.banda(i); }

  di('verificando', 'Compruebo antes de mostrártelo.');
  if (!await espera(1000, id)) return;

  di('decide', E.dice);
  const ap = { q: el('p', { class: 'q' }), si: null, bSi: el('button', { type: 'button', class: 'btn si', text: 'Aprobar' }), bNo: el('button', { type: 'button', class: 'btn no', text: 'Rechazar' }) };
  const cuerpo = E.arma(ap);
  ap.bSi.addEventListener('click', () => cerrar(ap.si(), true));
  ap.bNo.addEventListener('click', () => cerrar('No se tocó nada. Todo queda como estaba.', false));
  panel.replaceChildren(
    el('div', { class: 'resumen' }, el('span', { text: 'Ejemplo: Café Aurora' }), el('b', { text: '3 agentes, revisado' })),
    el('div', { class: 'result' }, cuerpo),
    el('div', { class: 'aprob' }, el('p', { class: 't', text: 'EVO pide aprobación' }), ap.q, el('div', { class: 'dos' }, ap.bSi, ap.bNo)));
  marcaChip(k, true);
}

function cerrar(texto, si) {
  corrida++; aLaVista();
  di('listo', si ? 'Aprobado por ti.' : 'Rechazado por ti.');
  const sig = ORDEN[(ORDEN.indexOf(actual) + 1) % 4];
  const otro = el('button', { type: 'button', class: 'btn btn-linea', text: 'Otro pedido', onclick: () => correr(sig) });
  panel.replaceChildren(el('div', { class: 'cierre' }, el('p', { text: texto }),
    el('div', { class: 'dos' }, otro, el('a', { class: 'btn', href: '#planes', text: 'Quiero mi EVO' }))));
  otro.focus({ preventScroll: true });
}

$$('#chips button').forEach(b => b.addEventListener('click', () => correr(b.dataset.esc)));

const CLAVES = [
  ['competencia', /compet|esp[ií]a|rival|mercado|precio/i],
  ['informe', /informe|reporte|gerencia|excel|pdf|presentaci|resumen/i],
  ['anuncios', /anuncio|pieza|creativ|dise[ñn]|texto|post|video|imagen|promo/i],
  ['pauta', /pauta|campa[ñn]|presupuesto|gast|invers|publicidad|ads|venta/i]
];
$('#cmd').addEventListener('submit', e => {
  e.preventDefault();
  const inp = $('#cmd-in'), t = inp.value.trim(); if (!t) { inp.focus(); return; }
  const k = (CLAVES.find(([, r]) => r.test(t)) || [])[0];
  inp.value = ''; inp.blur();
  if (k) { correr(k, t); return; }
  corrida++; activar(); panel.hidden = true; nucleo.banda(0); marcaChip('');
  di('reposo', 'Esta demostración trae cuatro pedidos. Toca uno.'); aLaVista();
});

let arr = null, movio = false;
core.addEventListener('pointerdown', e => { arr = { x: e.clientX, u: e.clientX }; movio = false; });
addEventListener('pointermove', e => {
  if (!arr) return;
  const d = e.clientX - arr.u; arr.u = e.clientX;
  if (Math.abs(e.clientX - arr.x) > 8) movio = true;
  if (movio) { esfera.ry += d * .012; esfera.v = d * .008; esfera.sigue(); }
});
['pointerup', 'pointercancel'].forEach(t => addEventListener(t, () => { arr = null; }));
core.addEventListener('click', () => {
  if (movio) { movio = false; return; }
  correr(actual ? ORDEN[(ORDEN.indexOf(actual) + 1) % 4] : 'pauta');
});

/* ── Pásale el trabajo ─────────────────────────────────────────────────── */
const fichas = $$('.ficha');
function cuentaFichas() {
  const n = fichas.filter(f => f.getAttribute('aria-pressed') === 'true').length;
  mini.banda(n * 2); mini.nivel(n * 5.2); mini.ritmo(1 + n);
  $('#pasa-txt').textContent = n === 0 ? 'Toca lo que hoy te quita horas.' : n === 6 ? 'Te queda lo tuyo: decidir.' : n === 1 ? 'Una menos. ¿Qué más?' : `${n} de 6 ya son de EVO.`;
  $('#pasa-todo').hidden = n === 6; $('#pasa-cta').hidden = n < 6;
}
fichas.forEach(f => f.addEventListener('click', () => { f.setAttribute('aria-pressed', f.getAttribute('aria-pressed') !== 'true'); cuentaFichas(); }));
$('#pasa-todo').addEventListener('click', () => fichas.forEach((f, i) => setTimeout(() => { f.setAttribute('aria-pressed', 'true'); cuentaFichas(); }, quieto.matches ? 0 : i * 130)));

/* ── Un día ────────────────────────────────────────────────────────────── */
const DIA = [
  [480, '¿Cómo amaneció la publicidad?', 'Te digo cuánto se gastó, qué anuncios rinden y cuáles conviene apagar.', '#cfeaf8', '#f7fbfd'],
  [630, 'Arma tres anuncios para la promoción del fin de semana.', 'Textos y piezas listos. Revisa y elige.', '#bfe4f7', '#eef8fd'],
  [780, '¿Qué está anunciando mi competencia?', 'Un resumen con capturas y el enlace a cada anuncio.', '#a9dbf6', '#e6f5fc'],
  [960, 'Sube el presupuesto de la campaña que mejor va.', 'Este es el cambio exacto. Lo hago cuando me digas que sí.', '#a6cbe6', '#f6e6d6'],
  [1140, 'Prepárame el informe del mes para gerencia.', 'Ve a descansar. Te espera en tu Drive, ya revisado.', '#07142b', '#17385f']
];
const hora = $('#hora'), dia = $('#dia'); let tramo = -1, tocado = false;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mezcla = (a, b, k) => `rgb(${hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k))})`;
function ponHora(t) {
  const i = Math.min(3, Math.floor(t)), k = t - i, A = DIA[i], B = DIA[i + 1];
  dia.style.setProperty('--a', mezcla(A[3], B[3], k)); dia.style.setProperty('--b', mezcla(A[4], B[4], k));
  dia.classList.toggle('noche', t > 3.45);
  const min = Math.round((A[0] + (B[0] - A[0]) * k) / 5) * 5;
  const txt = String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
  $('#reloj').textContent = txt; hora.setAttribute('aria-valuetext', txt);
  const u = t / 4, m = 1 - u;
  $('#sol').style.left = (m * m * 90 + 2 * m * u * 500 + u * u * 910) / 10 + '%';
  $('#sol').style.top = (m * m * 215 - 2 * m * u * 160 + u * u * 215) / 3 + '%';
  const n = Math.round(t);
  if (n !== tramo) {
    tramo = n;
    [['#dia-tu', 1], ['#dia-evo', 2]].forEach(([s, c]) => { const p = $(s); p.textContent = DIA[n][c]; p.classList.remove('entra'); void p.offsetWidth; p.classList.add('entra'); });
    $$('#marcas button').forEach((b, j) => j === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  }
}
let viaje = 0;
function irA(meta, ms = 700) {
  cancelAnimationFrame(viaje); const de = +hora.value, t0 = performance.now();
  if (quieto.matches) { hora.value = meta; ponHora(meta); return; }
  (function f(ahora) {
    const p = Math.min(1, Math.max(0, (ahora - t0) / ms)), v = de + (meta - de) * (p * p * (3 - 2 * p));
    hora.value = v; ponHora(v); if (p < 1) viaje = requestAnimationFrame(f);
  })(t0);
}
hora.addEventListener('input', () => { tocado = true; cancelAnimationFrame(viaje); ponHora(+hora.value); });
hora.addEventListener('change', () => irA(Math.round(hora.value), 250));
hora.addEventListener('keydown', e => {
  const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return;
  e.preventDefault(); tocado = true; irA(Math.max(0, Math.min(4, Math.round(hora.value) + d)), 300);
});
hora.addEventListener('pointerdown', () => { tocado = true; });
$$('#marcas button').forEach((b, i) => b.addEventListener('click', () => { tocado = true; irA(i); }));
ponHora(0);
let paseo = 0;
new IntersectionObserver(([x]) => {
  clearInterval(paseo);
  if (x.isIntersecting && !tocado && !quieto.matches) paseo = setInterval(() => {
    const n = Math.round(hora.value); if (tocado || n >= 4) { clearInterval(paseo); return; } irA(n + 1, 1100);
  }, 3600);
}, { threshold: .55 }).observe(dia);

/* ── El interruptor que no se apaga ────────────────────────────────────── */
$('#switch').addEventListener('click', () => {
  const s = $('#switch'); if (s.getAttribute('aria-checked') === 'false') return;
  s.setAttribute('aria-checked', 'false');
  setTimeout(() => {
    s.setAttribute('aria-checked', 'true'); $('#switch-n').textContent = 'Este no se apaga. Siempre te pregunta.';
    const l = $('#llave'); l.classList.remove('no'); void l.offsetWidth; l.classList.add('no');
  }, 600);
});

/* ── Planes ────────────────────────────────────────────────────────────── */
const PLANES = {
  acceso: { n: 'EVO 300', sub: 'Acceso listo', usd: 300, mods: 3, para: 'Para equipos que ya saben de pauta y quieren ir más rápido.',
    msj: '👋 ¡Hola! Quiero empezar con *EVO 300*.\n⚡ Mi equipo ya sabe de pauta y queremos ir más rápido.' },
  supervision: { n: 'EVO 600', sub: 'Acceso + supervisión', usd: 600, mods: 5, para: 'Para tener a nuestro equipo revisando cada semana.',
    msj: '👋 ¡Hola! Quiero empezar con *EVO 600*.\n🔎 Me interesa que su equipo revise mi marketing cada semana.' },
  completa: { n: 'EVO 1500', sub: 'Implementación completa', usd: 1500, mods: 8, para: 'Para tener a EVO dentro de tu operación.',
    msj: '👋 ¡Hola! Quiero empezar con *EVO 1500*.\n🚀 Quiero a EVO dentro de mi empresa, conectado a mis sistemas.' }
};
const MODS = ['Ficha de tu marca armada en EVO', 'Meta, Drive y hojas de cálculo conectadas', 'Soporte si algo se traba', 'Revisión semanal de nuestro equipo', 'Una persona que resuelve lo que salga raro', 'Instalación en tu empresa', 'Conexión con tus sistemas', 'Sesiones de capacitación y estrategia'];
const claves = Object.keys(PLANES), miles = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
let plan = 'supervision', cuenta = 0, precioVisto = 600;

const dial = $('#dial'); sv('circle', { r: 165 }, dial);
const segs = MODS.map((_, i) => sv('path', { d: arco(188, i * 45 + 1.5, i * 45 + 43.5) }, dial));
const mods = MODS.map((m, i) => {
  const b = el('button', { type: 'button', onclick: () => { if (i >= PLANES[plan].mods) elige(claves.find(k => PLANES[k].mods > i)); } }, el('i'), el('span', { text: m }));
  $('#modulos').append(el('li', {}, b)); return b;
});
function elige(k) {
  plan = k; const P = PLANES[k];
  $$('#tabs button, #hoja-tabs button').forEach(b => { const s = b.dataset.plan === k; b.setAttribute('aria-checked', s); b.tabIndex = s ? 0 : -1; });
  segs.forEach((s, i) => { s.style.transitionDelay = (i < P.mods ? i * 45 : 0) + 'ms'; s.classList.toggle('on', i < P.mods); });
  mods.forEach((b, i) => {
    const on = i < P.mods; b.classList.toggle('on', on); b.setAttribute('aria-disabled', on);
    b.setAttribute('aria-label', MODS[i] + (on ? ', incluido' : ', se incluye en ' + PLANES[claves.find(c => PLANES[c].mods > i)].n));
  });
  $('#plan-nom').textContent = P.n + ' · ' + P.sub; $('#plan-para').textContent = P.para;
  $('#contratar').textContent = 'Contratar ' + P.n;
  $('#barra-n').textContent = P.n; $('#barra-p').textContent = miles(P.usd) + ' USD / mes + IGV';
  $('#hoja-plan').textContent = P.n; $('#hoja-precio').textContent = miles(P.usd) + ' USD + IGV';
  cancelAnimationFrame(cuenta); const de = precioVisto, t0 = performance.now();
  if (quieto.matches || de === P.usd) { precioVisto = P.usd; $('#precio').textContent = miles(P.usd); }
  else (function f(t) {
    const p = Math.min(1, Math.max(0, (t - t0) / 450));
    precioVisto = p === 1 ? P.usd : Math.round((de + (P.usd - de) * p) / 10) * 10;
    $('#precio').textContent = miles(precioVisto); if (p < 1) cuenta = requestAnimationFrame(f);
  })(t0);
  preparaHoja();
}

/* ── Contratar ─────────────────────────────────────────────────────────── */
const hoja = $('#hoja');
const wa = String(CFG.whatsapp || '').replace(/\D/g, ''), correo = /^\S+@\S+\.\S+$/.test(CFG.correo || '') ? CFG.correo : '';
function pagoDe(k) { const u = (CFG.pago || {})[k] || ''; return /^https:\/\//.test(u) ? u : ''; }
function via() { return pagoDe(plan) ? 'pago' : wa ? 'whatsapp' : correo ? 'correo' : 'nada'; }
function mensaje() {
  const n = $('#f-nombre').value.trim(), g = $('#f-negocio').value.trim(), P = PLANES[plan];
  return P.msj + (n ? `\n🙋 Soy ${n}` : '') + (g ? `\n🏢 Mi negocio: ${g}` : '') + `\n💳 Plan: ${miles(P.usd)} USD al mes + IGV\n¿Me cotizan la implementación inicial?`;
}
function preparaHoja() {
  const v = via();
  $('#campos').hidden = v === 'pago'; $('#pendiente').hidden = true; $('#solicitud').hidden = true; $('#hoja-form').hidden = false;
  $('#hoja-ok').textContent = { pago: 'Pagar con tarjeta', whatsapp: 'Contratar por WhatsApp', correo: 'Contratar por correo', nada: 'Preparar mi solicitud' }[v];
}
function abre() { preparaHoja(); if (!hoja.open) hoja.showModal(); hoja.scrollTop = 0; }
$('#contratar').addEventListener('click', abre);
if (location.hash === '#solicitud') addEventListener('load', abre);
$$('[data-contratar]').forEach(b => b.addEventListener('click', abre));
['#hoja-x', '#hoja-no'].forEach(s => $(s).addEventListener('click', () => hoja.close()));
hoja.addEventListener('click', e => {
  if (e.target !== hoja) return;
  const r = hoja.getBoundingClientRect();
  if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) hoja.close();
});
$('#hoja-form').addEventListener('submit', e => {
  e.preventDefault(); const v = via(), m = mensaje();
  if (v === 'pago') location.href = pagoDe(plan);
  else if (v === 'whatsapp') location.href = `https://wa.me/${wa}?text=${encodeURIComponent(m)}`;
  else {
    if (v === 'correo') location.href = `mailto:${correo}?subject=${encodeURIComponent('Quiero contratar ' + PLANES[plan].n)}&body=${encodeURIComponent(m)}`;
    $('#pendiente').hidden = false;
    $('#sol-txt').value = m; $('#hoja-form').hidden = true; $('#solicitud').hidden = false;
    $('#sol-compartir').hidden = !navigator.share; $('#sol-copiar').textContent = 'Copiar'; $('#sol-copiar').focus();
  }
});
$('#sol-copiar').addEventListener('click', async () => {
  const t = $('#sol-txt'); let ok = false;
  try { await navigator.clipboard.writeText(t.value); ok = true; }
  catch { t.select(); try { ok = document.execCommand('copy'); } catch { /* queda seleccionado */ } }
  $('#sol-copiar').textContent = ok ? 'Copiada' : 'Selecciona y copia';
});
$('#sol-compartir').addEventListener('click', () => navigator.share({ text: $('#sol-txt').value }).catch(() => {}));

['#tabs', '#hoja-tabs'].forEach(s => {
  $(s).addEventListener('click', e => { const b = e.target.closest('[data-plan]'); if (b) elige(b.dataset.plan); });
  $(s).addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
    e.preventDefault(); elige(claves[(claves.indexOf(plan) + d + 3) % 3]); $(`${s} [data-plan=${plan}]`).focus();
  });
});

const resp = {};
$$('.preg').forEach(p => p.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  resp[p.dataset.q] = b.dataset.v; $$('button', p).forEach(x => x.setAttribute('aria-pressed', x === b));
  const v = $('#veredicto');
  if (!resp.revisa || !resp.instala) { v.textContent = 'Una más y te lo digo.'; return; }
  elige(resp.instala === 'si' ? 'completa' : resp.revisa === 'evo' ? 'supervision' : 'acceso');
  v.replaceChildren(el('span', {}, 'Te conviene ', el('b', { text: PLANES[plan].n }), `, ${miles(PLANES[plan].usd)} USD al mes + IGV.`),
    el('button', { type: 'button', class: 'btn', text: 'Contratar este plan', onclick: abre }));
}));

const pedido = new URLSearchParams(location.search).get('plan');
elige(PLANES[pedido] ? pedido : 'supervision');

/* ── Barra fija del celular ────────────────────────────────────────────── */
const enVista = new Set(), barra = $('#barra');
const vig = new IntersectionObserver(es => {
  es.forEach(x => x.isIntersecting ? enVista.add(x.target.id) : enVista.delete(x.target.id));
  const ve = !enVista.size; barra.classList.toggle('ve', ve); barra.setAttribute('aria-hidden', !ve); $('button', barra).tabIndex = ve ? 0 : -1;
});
['#demo', '#planes', '#fin'].forEach(s => vig.observe($(s)));
})();
