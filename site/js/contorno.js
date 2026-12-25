/* Logo que contorna produtos redondos: garrafas, copos, canecas, canetas.
   Mede na foto a largura do corpo, enrola a logo num cilindro e gera a imagem já curvada.
   Medidas em % da largura da foto. Eixo: inclinação do corpo do produto, em graus. */
(function () {
  const REDONDO = /garrafa|squeeze|copo|caneca|xicara|cuia|taca|caneta|lapis|lapiseira|termic|coqueteleira|lanterna|cantil|bone\b|chapeu|cilindr/, PLANO = /bolsa|mochila|sacola|lancheira|estojo|suporte|abridor|porta-|cader|bloco|kit/;
  const G = Math.PI / 180, K = 8, imagens = new Map(), mapas = new Map();
  let espera;
  const refazer = () => { clearTimeout(espera); espera = setTimeout(() => { document.querySelectorAll('.peca.contorno,.peca.estilo').forEach(Ajuste.aplicar); document.dispatchEvent(new Event('contorno')); }, 20); };
  /* Devolve a imagem pronta, ou nada enquanto ela carrega (a peça é refeita ao terminar) */
  function imagem(src, fora) {
    const ja = imagens.get(src); if (ja) return ja.pronta ? ja : null;
    const i = new Image(); if (fora) i.crossOrigin = 'anonymous';
    imagens.set(src, i); if (imagens.size > 60) imagens.delete(imagens.keys().next().value);
    i.onload = () => { i.pronta = true; refazer(); }; i.onerror = () => { i.falhou = true; refazer(); }; i.src = src; return null;
  }
  /* Mapa do que é produto e do que é fundo */
  function mapa(el, prop) {
    const foto = el.classList.contains('foto'); let src = el.querySelector('img').getAttribute('src');
    if (foto) src = src.replace(/(\/img\/produtos\/)\d\//, '$11/') + (src.includes('?') ? '' : '?m=1');
    if (mapas.has(src)) return mapas.get(src);
    const i = imagem(src, foto); if (!i) return imagens.get(src)?.falhou ? null : undefined;
    const W = 160, H = Math.round(W * prop), t = document.createElement('canvas'), k = Math.min(W / i.naturalWidth, H / i.naturalHeight); t.width = W; t.height = H;
    const c = t.getContext('2d', { willReadFrequently: true }); c.drawImage(i, (W - i.naturalWidth * k) / 2, (H - i.naturalHeight * k) / 2, i.naturalWidth * k, i.naturalHeight * k);
    let d; try { d = c.getImageData(0, 0, W, H).data; } catch (e) { mapas.set(src, null); return null; }
    const m = new Uint8Array(W * H); for (let n = 0; n < m.length; n++) { const a = d[n * 4 + 3]; m[n] = foto ? +(a > 128 && Math.min(d[n * 4], d[n * 4 + 1], d[n * 4 + 2]) < 236) : +(a > 90); }
    const r = { m, W, H }; mapas.set(src, r); return r;
  }
  /* Distância do ponto até a borda do produto, de fora para dentro */
  function borda({ m, W, H }, x, y, ang) {
    const cx = x * W / 100, cy = y * W / 100, dx = Math.cos(ang * G), dy = Math.sin(ang * G);
    for (let t = W * 1.5, seguidos = 0; t > 0; t -= .5) {
      const X = Math.round(cx + dx * t), Y = Math.round(cy + dy * t);
      if (X < 0 || Y < 0 || X >= W || Y >= H || !m[Y * W + X]) { seguidos = 0; continue; }
      if (++seguidos === 3) return (t + 1) * 100 / W;
    }
    return 0;
  }
  function desenhar(el, a) {
    const S = el.style, v = n => parseFloat(S.getPropertyValue(n)) || 0, prop = v('--h') / v('--w') || 1, q = Marca.atual.razao, D = el.dataset;
    const original = el.classList.contains('original'), logo = a.tec ? Estilo.obter(a.tec, D.hex)?.tela : imagem(original ? Marca.atual.src : Marca.atual.mono || Marca.atual.src), m = mapa(el, prop);
    if (!logo || m === undefined) return false;
    /* Mesmo tamanho e sentido que a logo plana teria */
    const L = v('--lw'), A = v('--lh'), ang = +D.ang || 0, larga = document.documentElement.hasAttribute('data-marca-larga'); let bw = L, bh = A * prop, rot = a.pe === false ? 0 : ang;
    if (a.pe === false && ang) { bw = A; bh = L * prop; } else if ((a.pe === true && !ang) || (a.pe === undefined && D.v === '1' && larga && !ang)) { bw = A * prop; bh = L; rot = -90; }
    const lw = Math.min(bw, bh * q) * a.tam, lh = lw / q;
    let x = Math.min(98, Math.max(2, +D.cx + a.dx)), y = Math.min(98, Math.max(2, +D.cy + a.dy)) * prop;
    /* O corpo acompanha a inclinação da área da logo; peça comprida gira em torno do comprimento */
    let eixo = Math.abs(ang) > 30 ? ang + 90 : ang;
    if (m) { const ao = borda(m, x, y, ang) + borda(m, x, y, ang + 180), tr = borda(m, x, y, ang + 90) + borda(m, x, y, ang - 90); eixo = ao > tr * 1.8 ? ang + 90 : ang; }
    if (eixo > 90) eixo -= 180; if (eixo <= -90) eixo += 180;
    const co = Math.cos(eixo * G), se = Math.sin(eixo * G); let R = 0;
    if (m) { const d = borda(m, x, y, eixo), e = borda(m, x, y, eixo + 180); if (d && e) { if (Math.abs(d - e) < (d + e) * .18) { R = (d + e) / 2; x += co * (d - e) / 2; y += se * (d - e) / 2; } else R = Math.min(d, e); } }
    if (R < 2) R = Math.max(4, Math.min(L, A * prop) * .7);
    const ro = (rot - eixo + a.giro) * G, fw = Math.abs(lw * Math.cos(ro)) + Math.abs(lh * Math.sin(ro)), fh = Math.abs(lw * Math.sin(ro)) + Math.abs(lh * Math.cos(ro));
    const plana = document.createElement('canvas'); plana.width = Math.max(1, Math.ceil(fw * K)); plana.height = Math.max(1, Math.ceil(fh * K));
    let c = plana.getContext('2d'); c.translate(plana.width / 2, plana.height / 2); c.rotate(ro); c.drawImage(logo, -lw * K / 2, -lh * K / 2, lw * K, lh * K);
    const sobe = Math.abs(a.curva) * R, topo = a.curva > 0 ? sobe : 0, t = document.createElement('canvas'); t.width = Math.max(2, Math.round(2 * R * K)); t.height = Math.max(1, Math.ceil((fh + sobe) * K));
    c = t.getContext('2d'); let ini = Infinity, fim = -Infinity; const volta = a.volta * G, inteira = 2 * Math.PI;
    for (let o = 0; o < t.width; o++) {
      const u = ((o + .5) / K - R) / R, f = Math.asin(Math.max(-1, Math.min(1, u))), cf = Math.cos(f); let s = (f - volta) % inteira; if (s > Math.PI) s -= inteira; if (s < -Math.PI) s += inteira;
      const passo = Math.min(14, 1 / Math.max(.05, cf)), sx = (s * R + fw / 2) * K - passo / 2; if (sx + passo <= 0 || sx >= plana.width) continue;
      const x0 = Math.max(0, sx), larg = Math.min(plana.width, sx + passo) - x0; if (larg <= 0) continue;
      c.globalAlpha = Math.min(1, .3 + cf * 1.7) * Math.min(1, larg / passo + .15);
      c.drawImage(plana, x0, 0, larg, plana.height, o, (topo + a.curva * R * (cf - 1)) * K, 1, plana.height); if (o < ini) ini = o; fim = o;
    }
    const desce = (fh + sobe) / 2 - topo - fh / 2, url = `url("${t.toDataURL('image/png')}")`;
    const P = { '--marca': url, '--marca-cor': url, '--vw': 2 * R, '--vh': fh + sobe, '--eixo': eixo + 'deg', '--x': x - se * desce + '%', '--y': (y + co * desce) / prop + '%' };
    for (const k in P) S.setProperty(k, P[k]);
    /* Trecho visível, para a alça: centro e largura a partir do meio do corpo */
    const vis = fim >= ini; D.volta = [eixo, R, vis ? (ini + fim) / 2 / K - R : Math.sign(a.volta) * R, vis ? (fim - ini) / K : 0, fh].map(n => n.toFixed(2)).join();
    return true;
  }
  window.Contorno = {
    desenhar, refazer,
    serve: p => !!p && REDONDO.test(p.nomeBusca) && !PLANO.test(p.nomeBusca),
    limpar(el) { ['--marca', '--marca-cor'].forEach(k => el.style.removeProperty(k)); delete el.dataset.volta; },
    ler: el => { const l = (el.dataset.volta || '').split(',').map(Number); return l.length === 5 ? { eixo: l[0], R: l[1], centro: l[2], largura: l[3], altura: l[4] } : null; }
  };
})();
