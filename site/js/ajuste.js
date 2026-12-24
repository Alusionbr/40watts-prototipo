/* Ajuste da marca em cada produto: posição (arrastar ou setas), tamanho, giro e cores.
   Vale para todas as fotos do mesmo produto na página, na lista e no PDF. */
(function () {
  const CHAVE = '40w-ajustes';
  let dados = {};
  try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (g && typeof g === 'object' && !Array.isArray(g)) dados = g; } catch (e) { dados = {}; }
  const num = (v, p) => Number.isFinite(+v) ? +v : p;
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  const de = id => { const a = dados[id] || {}; return { dx: num(a.dx, 0), dy: num(a.dy, 0), tam: limitar(num(a.tam, 1), .4, 1.8), pe: a.pe, cor: a.cor === 'original' || /^#[0-9a-f]{6}$/i.test(a.cor) ? a.cor : 'auto' }; };
  const propria = c => c[0] === '#' && c !== '#ffffff' && c !== '#1d1a1c';
  const vertical = (id, f) => { const a = de(id); return typeof a.pe === 'boolean' ? a.pe : !!+f.dataset.ang || f.dataset.v === '1' && document.documentElement.hasAttribute('data-marca-larga'); };

  function aplicar(el) {
    const a = de(el.dataset.id), i = el.querySelector('i');
    el.style.setProperty('--x', limitar(+el.dataset.cx + a.dx, 2, 98) + '%');
    el.style.setProperty('--y', limitar(+el.dataset.cy + a.dy, 2, 98) + '%');
    el.style.setProperty('--tam', a.tam);
    /* Automática: cores originais quando aparecem bem no produto; senão, branco ou preto */
    const original = a.cor === 'original' || (a.cor === 'auto' && Marca.contrasta(el.dataset.hex));
    el.classList.toggle('original', original);
    el.style.setProperty('--tinta', a.cor[0] === '#' ? a.cor : el.dataset.tinta === 'clara' ? '#fff' : '#1d1a1c');
    /* Foto com a peça inclinada: a logo segue o ângulo dela, ou fica deitada quando a pessoa gira */
    const ang = +el.dataset.ang || 0;
    i.style.setProperty('--ang', (a.pe === false ? 0 : ang) + 'deg');
    i.classList.toggle('pe', a.pe === true && !ang); i.classList.toggle('deitada', a.pe === false && !!ang);
    i.classList.toggle('v', a.pe === undefined && el.dataset.v === '1');
  }
  let emprestado = false;
  function mudar(id, novo) {
    dados[id] = { ...dados[id], ...novo };
    if (!emprestado) try { localStorage.setItem(CHAVE, JSON.stringify(dados)); } catch (e) { /* vale só nesta visita */ }
    document.querySelectorAll(`.peca[data-id="${id}"]`).forEach(aplicar);
  }
  function restaurar(id) { dados[id] = {}; mudar(id, {}); delete dados[id]; try { localStorage.setItem(CHAVE, JSON.stringify(dados)); } catch (e) { /* idem */ } }

  let reguaLigada = false;
  try { reguaLigada = localStorage.getItem('40w-regua') === '1'; } catch (e) { /* começa desligada */ }
  const fmt = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  /* Régua: usa a medida real do cadastro (escala). Sem medida confiável, mostra % da foto.
     O zero fica no canto superior esquerdo do produto. */
  function desenharRegua(tela, palco, f, l, noCentro) {
    const p = palco.getBoundingClientRect(), W = p.width, H = p.height, T = 26, dpr = window.devicePixelRatio || 1;
    tela.width = W * dpr; tela.height = H * dpr;
    const c = tela.getContext('2d'); c.scale(dpr, dpr);
    const r = f.getBoundingClientRect(), x0 = r.left - p.left, y0 = r.top - p.top;
    const e = f.dataset.cm ? { eixo: f.dataset.eixo, cm: +f.dataset.cm } : null, un = e ? 'cm' : '%';
    const px = e ? (e.eixo === 'h' ? r.height : r.width) / e.cm : null, ux = px || r.width / 100, uy = px || r.height / 100;
    const lx = l.x - p.left, ly = l.y - p.top;
    c.fillStyle = 'rgba(255,255,255,.95)'; c.fillRect(0, 0, W, T); c.fillRect(0, 0, T, H);
    c.fillStyle = '#ffc940'; c.fillRect(lx - l.w / 2, 0, l.w, T); c.fillRect(0, ly - l.h / 2, T, l.h);
    c.strokeStyle = c.fillStyle = '#35121f'; c.lineWidth = 1; c.font = '600 11px Archivo, Arial, sans-serif';
    const eixo = (ini, fim, u, deitado) => {
      const passo = [.5, 1, 5, 10, 20].find(v => v * u >= 6) || 50, rotulo = [1, 2, 5, 10, 20, 50].find(v => v * u >= 30 && Math.abs(v / passo - Math.round(v / passo)) < 1e-6) || passo * 5;
      const total = Math.round((fim - ini) / u / passo + .001);
      for (let k = 0; k <= total; k++) {
        const v = k * passo, q = Math.round(ini + v * u) + .5, grande = Math.abs(v / rotulo - Math.round(v / rotulo)) < 1e-6, t = grande ? 9 : 5;
        if (q < T) continue;
        c.beginPath(); if (deitado) { c.moveTo(q, T); c.lineTo(q, T - t); } else { c.moveTo(T, q); c.lineTo(T - t, q); } c.stroke();
        if (grande) { if (deitado) { c.textAlign = 'center'; c.fillText(v, q, 12); } else { c.textAlign = 'left'; c.fillText(v, 2, q + 4); } }
      }
    };
    eixo(x0, x0 + r.width, ux, true); eixo(y0, y0 + r.height, uy, false);
    c.fillStyle = '#fff'; c.fillRect(0, 0, T, T); c.fillStyle = '#35121f'; c.textAlign = 'center'; c.fillText(un, T / 2, 17);
    /* Guias pelo centro da logo: tracejadas; contínuas em amarelo quando alinham ao centro */
    const guia = (x1, y1, x2, y2, alinhada) => {
      c.setLineDash(alinhada ? [] : [5, 5]); c.lineWidth = 3; c.strokeStyle = 'rgba(53,18,31,.55)'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      c.lineWidth = 1.5; c.strokeStyle = alinhada ? '#ffc940' : '#fff'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    };
    guia(lx, T, lx, H, noCentro.x); guia(T, ly, W, ly, noCentro.y); c.setLineDash([]);
    return e ? `Logo: ${fmt(l.w / px)} × ${fmt(l.h / px)} cm (aproximado).${f.classList.contains('foto') ? '' : ` Centro a ${fmt((ly - y0) / px)} cm do topo.`}`
      : `Logo: ${Math.round(l.w / ux)}% da largura. Este produto não tem medida cadastrada para a régua em centímetros.`;
  }

  const controles = id => { const a = de(id); return `<div class="ajuste">
    <p class="ajuste-dica">Arraste a logo na foto para mudar de lugar.</p><p class="ajuste-medida" hidden></p>
    <div class="ajuste-linha"><label>Tamanho <input type="range" data-ajuste="tam" min=".4" max="1.8" step=".05" value="${a.tam}"></label>
      <button type="button" role="switch" class="interruptor" data-ajuste="regua" aria-checked="${reguaLigada}">Régua</button>
      <button type="button" data-ajuste="girar">Girar logo</button><button type="button" data-ajuste="restaurar">Voltar ao padrão</button></div>
    <p class="ajuste-dica" id="cor-logo">Cor da logo</p><div class="cor-logo" role="radiogroup" aria-labelledby="cor-logo">${[['auto', 'Automática'], ['original', 'Original'], ['#ffffff', 'Branca'], ['#1d1a1c', 'Preta']].map(([v, n]) => `<label><input type="radio" name="modo" value="${v}" ${a.cor === v ? 'checked' : ''}>${n}</label>`).join('')}<label><input type="radio" name="modo" value="outra" ${propria(a.cor) ? 'checked' : ''}>Outra <input type="color" data-ajuste="cor" aria-label="Escolher outra cor" value="${propria(a.cor) ? a.cor : Marca.atual.cor}"></label></div>
    <p class="ajuste-alerta" role="status" hidden>Esta cor aparece pouco neste produto. Escolha outra ou use a automática.</p></div>`; };

  /* Liga a alça de arrastar no palco (elemento com a foto grande) e os controles no painel */
  function ligar(palco, painel, id) {
    const alca = document.createElement('button');
    alca.type = 'button'; alca.className = 'alca';
    alca.setAttribute('aria-label', 'Posição da logo. Arraste ou use as setas do teclado');
    const foto = () => palco.querySelector('.peca');
    const tela = document.createElement('canvas'); tela.className = 'regua'; tela.setAttribute('aria-hidden', 'true');
    const medida = painel.querySelector('.ajuste-medida');
    /* Tamanho visível da logo: ela ocupa a área sem distorcer */
    function logo(f) {
      const i = f.querySelector('i'), r = i.getBoundingClientRect(), q = Marca.atual.razao, w = Math.min(i.offsetWidth, i.offsetHeight * q), h = w / q;
      const m = new DOMMatrix(getComputedStyle(i).transform), c = Math.abs(m.a), s = Math.abs(m.b);
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: w * c + h * s, h: w * s + h * c };
    }
    const noCentro = f => { const a = de(id); return { x: Math.abs(a.dx) < .05, y: Math.abs(+f.dataset.cy + a.dy - 50) < .05 }; };
    function posicionar() {
      const f = foto(); if (!f) return;
      const l = logo(f), p = palco.getBoundingClientRect(), r = { left: l.x - l.w / 2, top: l.y - l.h / 2, width: l.w, height: l.h };
      const w = Math.max(48, r.width + 14), h = Math.max(48, r.height + 14);
      const cor = de(id).cor, hex = f.dataset.hex;
      painel.querySelector('.ajuste-alerta').hidden = cor === 'auto' || (cor === 'original' ? Marca.contrasta(hex) : Marca.distingue(cor, hex));
      tela.hidden = medida.hidden = !reguaLigada;
      if (reguaLigada && p.width) medida.textContent = desenharRegua(tela, palco, f, l, noCentro(f));
      Object.assign(alca.style, { width: w + 'px', height: h + 'px', left: r.left + r.width / 2 - p.left + 'px', top: r.top + r.height / 2 - p.top + 'px' });
    }
    /* Com a régua ligada, a logo gruda no centro do produto ao passar perto */
    const mover = (x, y, ima) => { const f = foto(); if (ima && reguaLigada) { if (Math.abs(x) < 1.6) x = 0; if (Math.abs(+f.dataset.cy + y - 50) < 1.2) y = 50 - f.dataset.cy; } mudar(id, { dx: limitar(+f.dataset.cx + x, 2, 98) - f.dataset.cx, dy: limitar(+f.dataset.cy + y, 2, 98) - f.dataset.cy }); posicionar(); };
    let ini = null;
    alca.addEventListener('pointerdown', e => { if (e.button) return; const a = de(id), r = foto().getBoundingClientRect(); ini = { x: e.clientX, y: e.clientY, a, r }; alca.setPointerCapture(e.pointerId); alca.classList.add('movendo'); });
    alca.addEventListener('pointermove', e => { if (ini) mover(ini.a.dx + (e.clientX - ini.x) / ini.r.width * 100, ini.a.dy + (e.clientY - ini.y) / ini.r.height * 100, true); });
    ['pointerup', 'pointercancel'].forEach(t => alca.addEventListener(t, () => { ini = null; alca.classList.remove('movendo'); }));
    alca.addEventListener('keydown', e => {
      const p = e.shiftKey ? 5 : 1, d = { ArrowLeft: [-p, 0], ArrowRight: [p, 0], ArrowUp: [0, -p], ArrowDown: [0, p] }[e.key];
      if (d) { e.preventDefault(); const a = de(id); mover(a.dx + d[0], a.dy + d[1]); }
    });
    const caixa = painel.querySelector('.ajuste');
    caixa.addEventListener('input', e => {
      if (e.target.dataset.ajuste === 'tam') mudar(id, { tam: +e.target.value });
      if (e.target.name === 'modo') mudar(id, { cor: e.target.value === 'outra' ? caixa.querySelector('[data-ajuste=cor]').value : e.target.value });
      if (e.target.dataset.ajuste === 'cor') { caixa.querySelector('[value=outra]').checked = true; mudar(id, { cor: e.target.value }); }
      posicionar();
    });
    caixa.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ajuste === 'regua') { reguaLigada = !reguaLigada; b.setAttribute('aria-checked', reguaLigada); try { localStorage.setItem('40w-regua', reguaLigada ? '1' : '0'); } catch (x) { /* vale só nesta visita */ } }
      if (b.dataset.ajuste === 'girar') mudar(id, { pe: !vertical(id, foto()) });
      if (b.dataset.ajuste === 'restaurar') { restaurar(id); caixa.querySelector('[data-ajuste=tam]').value = 1; caixa.querySelector('[value=auto]').checked = true; }
      posicionar();
    });
    const obs = new ResizeObserver(posicionar); obs.observe(palco);
    return { mostrar() { palco.append(tela, alca); posicionar(); requestAnimationFrame(posicionar); }, soltar() { obs.disconnect(); } };
  }

  window.Ajuste = {
    aplicar, controles, ligar,
    /* Mostra os ajustes gravados num orçamento, sem mexer nos do visitante */
    emprestar(mapa) { emprestado = true; dados = mapa; },
    obter: id => dados[id] && Object.keys(dados[id]).length ? dados[id] : undefined,
    alterado: id => !!dados[id] && Object.keys(dados[id]).length > 0,
    limpar() { dados = {}; try { localStorage.removeItem(CHAVE); } catch (e) { /* idem */ } }
  };
})();
