/* Ajuste da marca em cada produto: posição (arrastar ou setas), tamanho, rotação livre,
   volta em torno de produtos redondos (contorno.js) e cores.
   Vale para todas as fotos do mesmo produto na página, na lista e no PDF. */
(function () {
  const CHAVE = '40w-ajustes';
  let dados = {};
  try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (g && typeof g === 'object' && !Array.isArray(g)) dados = g; } catch (e) { dados = {}; }
  const num = (v, p) => Number.isFinite(+v) ? +v : p;
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  const de = id => { const a = dados[id] || {}; return { dx: num(a.dx, 0), dy: num(a.dy, 0), tam: limitar(num(a.tam, 1), .4, 1.8), pe: a.pe, giro: limitar(num(a.giro, 0), -180, 180), volta: a.volta === undefined ? undefined : limitar(num(a.volta, 0), -180, 180), tec: Estilo.NOMES[a.tec] ? a.tec : '', curva: limitar(num(a.curva, .08), -.3, .3), cor: a.cor === 'original' || /^#[0-9a-f]{6}$/i.test(a.cor) ? a.cor : 'auto' }; };
  const propria = c => c[0] === '#' && c !== '#ffffff' && c !== '#1d1a1c';
  const vertical = (id, f) => { const a = de(id); return typeof a.pe === 'boolean' ? a.pe : !!+f.dataset.ang || f.dataset.v === '1' && document.documentElement.hasAttribute('data-marca-larga'); };

  function aplicar(el) {
    const a = de(el.dataset.id), i = el.querySelector('i');
    el.style.setProperty('--x', limitar(+el.dataset.cx + a.dx, 2, 98) + '%');
    el.style.setProperty('--y', limitar(+el.dataset.cy + a.dy, 2, 98) + '%');
    el.style.setProperty('--tam', a.tam);
    /* Automática: cores originais quando aparecem bem no produto; senão, branco ou preto */
    const original = !!a.tec || a.cor === 'original' || (a.cor === 'auto' && Marca.contrasta(el.dataset.hex));
    el.classList.toggle('original', original);
    el.style.setProperty('--tinta', a.cor[0] === '#' ? a.cor : el.dataset.tinta === 'clara' ? '#fff' : '#1d1a1c');
    /* Foto com a peça inclinada: a logo segue o ângulo dela, ou fica deitada quando a pessoa gira */
    const ang = +el.dataset.ang || 0;
    i.style.setProperty('--ang', (a.pe === false ? 0 : ang) + 'deg');
    i.classList.toggle('pe', a.pe === true && !ang); i.classList.toggle('deitada', a.pe === false && !!ang);
    i.classList.toggle('v', a.pe === undefined && el.dataset.v === '1');
    i.style.setProperty('--giro', a.giro + 'deg');
    /* Em volta do produto: a logo vira uma imagem já curvada. Enquanto as fotos carregam, fica plana */
    const contorno = a.volta !== undefined; el.classList.toggle('contorno', contorno);
    if (contorno && Contorno.desenhar(el, a)) { i.className = ''; el.classList.add('curva'); } else {
      el.classList.remove('curva'); Contorno.limpar(el); const e = a.tec && Estilo.obter(a.tec, el.dataset.hex);
      if (e) el.style.setProperty('--marca-cor', `url("${e.url}")`);
    }
    el.classList.toggle('estilo', !!a.tec);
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
    <p class="ajuste-dica">Arraste a logo para mudar de lugar. Segure a bolinha amarela e gire para qualquer ângulo.<span class="so-toque"> Com dois dedos sobre a logo, você gira e muda o tamanho.</span></p><p class="ajuste-medida" hidden></p>
    <div class="ajuste-linha"><label>Tamanho <input type="range" data-ajuste="tam" min=".4" max="1.8" step=".05" value="${a.tam}"></label>
      <button type="button" role="switch" class="interruptor" data-ajuste="regua" aria-checked="${reguaLigada}">Régua</button>
      <button type="button" data-ajuste="girar">Virar 90°</button><button type="button" data-ajuste="restaurar">Voltar ao padrão</button></div>
    <div class="ajuste-linha"><label>Rotação <input type="range" data-ajuste="giro" min="-180" max="180" step="1" value="${a.giro}"><output>${a.giro}°</output></label>
      ${Contorno.serve(Loja.prod(id)) ? `<button type="button" role="switch" class="interruptor" data-ajuste="contorno" aria-checked="${a.volta !== undefined}">Contornar o produto</button>` : ''}</div>
    <div class="ajuste-linha ajuste-volta" ${a.volta === undefined ? 'hidden' : ''}><label>Volta <input type="range" data-ajuste="volta" min="-180" max="180" step="1" value="${a.volta || 0}"><output>${Math.round(a.volta || 0)}°</output></label>
      <label>Curva <input type="range" data-ajuste="curva" min="-.3" max=".3" step=".01" value="${a.curva}"></label><p class="ajuste-atras" role="status" hidden>A logo está na parte de trás. Mova a volta para vê-la.</p></div>
    <div class="ajuste-posicoes" role="group" aria-label="Posições prontas">${[['alto', 'Alto'], ['centro', 'Centro'], ['baixo', 'Baixo'], ['esquerda', 'Esquerda'], ['direita', 'Direita'], ...(Contorno.serve(Loja.prod(id)) ? [['verso', 'Verso']] : [])].map(([v, n]) => `<button type="button" data-posicao="${v}">${n}</button>`).join('')}</div>
    ${(l => l.length ? `<p class="ajuste-dica" id="estilo-logo">Estilo de personalização</p><div class="cor-logo" role="radiogroup" aria-labelledby="estilo-logo">${['', ...l].map(v => `<label><input type="radio" name="estilo" value="${v}" ${a.tec === v ? 'checked' : ''}>${v ? Estilo.NOMES[v] : 'Impressão'}</label>`).join('')}</div><p class="ajuste-nota">Simulação. A equipe confirma na proposta o que este produto aceita.</p>` : '')(Estilo.para(Loja.prod(id)))}
    <p class="ajuste-dica" id="cor-logo">Cor da logo</p><div class="cor-logo" role="radiogroup" aria-labelledby="cor-logo" data-cores>${[['auto', 'Automática'], ['original', 'Original'], ['#ffffff', 'Branca'], ['#1d1a1c', 'Preta']].map(([v, n]) => `<label><input type="radio" name="modo" value="${v}" ${a.cor === v ? 'checked' : ''}>${n}</label>`).join('')}<label><input type="radio" name="modo" value="outra" ${propria(a.cor) ? 'checked' : ''}>Outra <input type="color" data-ajuste="cor" aria-label="Escolher outra cor" value="${propria(a.cor) ? a.cor : Marca.atual.cor}"></label></div>
    <p class="ajuste-alerta" role="status" hidden>Esta cor aparece pouco neste produto. Escolha outra ou use a automática.</p></div>`; };

  /* Liga a alça de arrastar no palco (elemento com a foto grande) e os controles no painel */
  function ligar(palco, painel, id) {
    const alca = document.createElement('button');
    alca.type = 'button'; alca.className = 'alca';
    alca.setAttribute('aria-label', 'Posição da logo. Arraste ou use as setas do teclado');
    const foto = () => palco.querySelector('.peca');
    const pino = document.createElement('button'); pino.type = 'button'; pino.className = 'alca-giro'; pino.tabIndex = -1; pino.setAttribute('aria-hidden', 'true');
    const tela = document.createElement('canvas'); tela.className = 'regua'; tela.setAttribute('aria-hidden', 'true');
    const medida = painel.querySelector('.ajuste-medida');
    /* Tamanho visível da logo: ela ocupa a área sem distorcer */
    function logo(f) {
      const v = Contorno.ler(f);
      if (v) { const r = f.getBoundingClientRect(), b = f.querySelector('i').getBoundingClientRect(), u = r.width / 100, g = v.eixo * Math.PI / 180, c = Math.abs(Math.cos(g)), s = Math.abs(Math.sin(g)); return { x: b.left + b.width / 2 + v.centro * u * Math.cos(g), y: b.top + b.height / 2 + v.centro * u * Math.sin(g), w: (v.largura * c + v.altura * s) * u, h: (v.largura * s + v.altura * c) * u, atras: !v.largura }; }
      const i = f.querySelector('i'), r = i.getBoundingClientRect(), q = Marca.atual.razao, w = Math.min(i.offsetWidth, i.offsetHeight * q), h = w / q;
      const m = new DOMMatrix(getComputedStyle(i).transform), c = Math.abs(m.a), s = Math.abs(m.b);
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: w * c + h * s, h: w * s + h * c, reta: { w, h, ang: Math.atan2(m.b, m.a) * 180 / Math.PI } };
    }
    const noCentro = f => { const a = de(id); return { x: Math.abs(a.dx) < .05, y: Math.abs(+f.dataset.cy + a.dy - 50) < .05 }; };
    function posicionar() {
      const f = foto(); if (!f) return;
      /* A foto ainda está chegando: a moldura aparece quando houver onde encaixar */
      const falta = f.getBoundingClientRect().width < 20; alca.style.visibility = pino.style.visibility = falta ? 'hidden' : ''; if (falta) return;
      const l = logo(f), p = palco.getBoundingClientRect(), r = { left: l.x - l.w / 2, top: l.y - l.h / 2, width: l.w, height: l.h };
      const q = l.reta || { w: l.w, h: l.h, ang: 0 }, w = Math.max(44, q.w + 14), h = Math.max(44, q.h + 14);
      const cor = de(id).cor, hex = f.dataset.hex;
      painel.querySelector('.ajuste-alerta').hidden = !!de(id).tec || cor === 'auto' || (cor === 'original' ? Marca.contrasta(hex) : Marca.distingue(cor, hex));
      tela.hidden = medida.hidden = !reguaLigada;
      if (reguaLigada && p.width) medida.textContent = desenharRegua(tela, palco, f, l, noCentro(f));
      const a = de(id), por = (n, valor, texto) => { const e = painel.querySelector(`[data-ajuste=${n}]`); if (!e) return; if (document.activeElement !== e || +e.value !== Math.round(valor)) e.value = valor; if (texto) e.nextElementSibling.textContent = texto; };
      por('giro', a.giro, Math.round(a.giro) + '°'); por('volta', a.volta || 0, Math.round(a.volta || 0) + '°'); por('curva', a.curva);
      painel.querySelector('[data-cores]').hidden = painel.querySelector('#cor-logo').hidden = !!a.tec;
      painel.querySelector('.ajuste-volta').hidden = a.volta === undefined; painel.querySelector('.ajuste-atras').hidden = !l.atras; painel.querySelector('[data-ajuste=contorno]')?.setAttribute('aria-checked', a.volta !== undefined);
      /* A moldura gira junto com a logo e a bolinha acompanha o alto dela */
      const cx = l.x - p.left, cy = l.y - p.top, sobe = (a.giro - 90) * Math.PI / 180, dif = sobe - q.ang * Math.PI / 180, longe = Math.min(w / 2 / Math.max(.001, Math.abs(Math.cos(dif))), h / 2 / Math.max(.001, Math.abs(Math.sin(dif)))) + 22;
      pino.hidden = !!l.atras;
      Object.assign(pino.style, { left: limitar(cx + Math.cos(sobe) * longe, 22, Math.max(22, p.width - 22)) + 'px', top: limitar(cy + Math.sin(sobe) * longe, 22, Math.max(22, p.height - 22)) + 'px' });
      Object.assign(alca.style, { transform: `translate(-50%,-50%) rotate(${q.ang}deg)`, width: w + 'px', height: h + 'px', left: r.left + r.width / 2 - p.left + 'px', top: r.top + r.height / 2 - p.top + 'px' });
    }
    /* Com a régua ligada, a logo gruda no centro do produto ao passar perto */
    const mover = (x, y, ima) => { const f = foto(); if (ima && reguaLigada) { if (Math.abs(x) < 1.6) x = 0; if (Math.abs(+f.dataset.cy + y - 50) < 1.2) y = 50 - f.dataset.cy; } mudar(id, { dx: limitar(+f.dataset.cx + x, 2, 98) - f.dataset.cx, dy: limitar(+f.dataset.cy + y, 2, 98) - f.dataset.cy }); posicionar(); };
    /* Em volta do produto, ir para o lado faz a logo correr pela superfície; ao longo do corpo ela sobe e desce */
    function deslizar(a, mx, my) {
      const f = foto(), v = Contorno.ler(f), r = f.getBoundingClientRect(), u = 100 / r.width, g = v.eixo * Math.PI / 180, c = Math.cos(g), s = Math.sin(g), lado = (mx * c + my * s) * u, ao = (my * c - mx * s) * u;
      let volta = (a.volta + lado / v.R * 180 / Math.PI) % 360; if (volta > 180) volta -= 360; if (volta < -180) volta += 360;
      mudar(id, { volta, dx: limitar(+f.dataset.cx + a.dx - ao * s, 2, 98) - f.dataset.cx, dy: limitar(+f.dataset.cy + a.dy + ao * c * r.width / r.height, 2, 98) - f.dataset.cy }); posicionar();
    }
    const emVolta = () => foto().classList.contains('curva') && !!Contorno.ler(foto());
    let ini = null, giro = null;
    alca.addEventListener('pointerdown', e => { if (e.button) return; const a = de(id), r = foto().getBoundingClientRect(); ini = { x: e.clientX, y: e.clientY, a, r }; alca.setPointerCapture(e.pointerId); alca.classList.add('movendo'); });
    /* Dois dedos na tela: torcer gira e abrir ou fechar muda o tamanho */
    const dedos = new Map(); let par = null;
    const abertura = () => { const [a, b] = [...dedos.values()]; return { g: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI, d: Math.hypot(b.x - a.x, b.y - a.y) || 1 }; };
    const toque = e => { if (e.pointerType === 'touch') dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
    const doisDedos = {
      pointerdown: e => { if (!palco.contains(alca)) return; if (e.isPrimary) dedos.clear(); toque(e); if (dedos.size === 2 && (ini || giro)) { ini = giro = null; par = { ...abertura(), a: de(id) }; } },
      pointermove: e => { if (!dedos.has(e.pointerId)) return; toque(e); if (!par || dedos.size !== 2) return; const n = abertura(), tam = limitar(par.a.tam * n.d / par.d, .4, 1.8); mudar(id, { giro: normal(par.a.giro + n.g - par.g), tam }); painel.querySelector('[data-ajuste=tam]').value = tam; posicionar(); }
    };
    const largar = e => { dedos.delete(e.pointerId); par = null; };
    for (const t in doisDedos) palco.addEventListener(t, doisDedos[t]);
    ['pointerup', 'pointercancel'].forEach(t => palco.addEventListener(t, largar));
    alca.addEventListener('pointermove', e => { if (!ini) return; if (emVolta() && ini.a.volta !== undefined) return deslizar(ini.a, e.clientX - ini.x, e.clientY - ini.y); mover(ini.a.dx + (e.clientX - ini.x) / ini.r.width * 100, ini.a.dy + (e.clientY - ini.y) / ini.r.height * 100, true); });
    ['pointerup', 'pointercancel'].forEach(t => alca.addEventListener(t, () => { ini = null; alca.classList.remove('movendo'); }));
    /* Bolinha de rotação: gira livre, sem travar em nenhum ângulo. Com Shift, anda de 15 em 15 graus */
    const angulo = e => { const l = logo(foto()); return Math.atan2(e.clientY - l.y, e.clientX - l.x) * 180 / Math.PI; };
    const normal = (g, passo) => { g = ((g + 180) % 360 + 360) % 360 - 180; return passo ? Math.round(g / 15) * 15 : Math.round(g * 10) / 10; };
    pino.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); giro = { a: angulo(e), g: de(id).giro }; pino.setPointerCapture(e.pointerId); });
    pino.addEventListener('pointermove', e => { if (giro) { mudar(id, { giro: normal(giro.g + angulo(e) - giro.a, e.shiftKey) }); posicionar(); } });
    ['pointerup', 'pointercancel'].forEach(t => pino.addEventListener(t, () => { giro = null; }));
    alca.addEventListener('keydown', e => {
      const p = e.shiftKey ? 5 : 1, d = { ArrowLeft: [-p, 0], ArrowRight: [p, 0], ArrowUp: [0, -p], ArrowDown: [0, p] }[e.key];
      if (d) { e.preventDefault(); const a = de(id); if (emVolta()) { const u = foto().getBoundingClientRect().width / 100; return deslizar(a, d[0] * u, d[1] * u); } mover(a.dx + d[0], a.dy + d[1]); }
    });
    /* Posições prontas. Em produto redondo, os lados e o verso usam a volta do corpo */
    function posicaoPronta(v) {
      const f = foto(), a = de(id), livre = +f.dataset.cy, redondo = Contorno.serve(Loja.prod(id)), dy = { alto: Math.max(12 - livre, -22), baixo: Math.min(88 - livre, 22) }[v], lado = { esquerda: -1, direita: 1 }[v];
      if (v === 'centro') mudar(id, { dx: 0, dy: 0, ...(a.volta === undefined ? {} : { volta: 0 }) });
      else if (dy !== undefined) mudar(id, { dy });
      else if (v === 'verso') mudar(id, { dx: 0, volta: 180 });
      else if (redondo) mudar(id, { dx: 0, volta: lado * 55 });
      else mudar(id, { dx: lado * 20 });
    }
    const caixa = painel.querySelector('.ajuste');
    caixa.addEventListener('input', e => {
      if (e.target.dataset.ajuste === 'tam') mudar(id, { tam: +e.target.value });
      if (['giro', 'volta', 'curva'].includes(e.target.dataset.ajuste)) mudar(id, { [e.target.dataset.ajuste]: +e.target.value });
      if (e.target.name === 'estilo') mudar(id, { tec: e.target.value });
      if (e.target.name === 'modo') mudar(id, { cor: e.target.value === 'outra' ? caixa.querySelector('[data-ajuste=cor]').value : e.target.value });
      if (e.target.dataset.ajuste === 'cor') { caixa.querySelector('[value=outra]').checked = true; mudar(id, { cor: e.target.value }); }
      posicionar();
    });
    caixa.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ajuste === 'regua') { reguaLigada = !reguaLigada; b.setAttribute('aria-checked', reguaLigada); try { localStorage.setItem('40w-regua', reguaLigada ? '1' : '0'); } catch (x) { /* vale só nesta visita */ } }
      if (b.dataset.ajuste === 'girar') mudar(id, { pe: !vertical(id, foto()) });
      if (b.dataset.posicao) posicaoPronta(b.dataset.posicao);
      if (b.dataset.ajuste === 'contorno') mudar(id, de(id).volta === undefined ? { volta: 0, dx: 0 } : { volta: undefined });
      if (b.dataset.ajuste === 'restaurar') { restaurar(id); caixa.querySelector('[data-ajuste=tam]').value = 1; caixa.querySelector('[value=auto]').checked = true; const e = caixa.querySelector('[name=estilo][value=""]'); if (e) e.checked = true; }
      posicionar();
    });
    const obs = new ResizeObserver(posicionar); obs.observe(palco); palco.addEventListener('load', posicionar, true); document.addEventListener('contorno', posicionar);
    return { mostrar() { palco.append(tela, alca, pino); posicionar(); requestAnimationFrame(posicionar); }, soltar() { obs.disconnect(); palco.removeEventListener('load', posicionar, true); document.removeEventListener('contorno', posicionar); for (const t in doisDedos) palco.removeEventListener(t, doisDedos[t]); ['pointerup', 'pointercancel'].forEach(t => palco.removeEventListener(t, largar)); } };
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
