/* Estilos de personalização: simula laser, bordado, relevo e gravação metalizada.
   Cada estilo gera uma imagem da logo; a impressão usa a logo como veio (marca.js). */
(function () {
  const NOMES = { laser: 'Laser', bordado: 'Bordado', relevo: 'Baixo relevo', dourado: 'Dourado', prateado: 'Prateado' };
  const TECIDO = /mochila|bolsa|sacola|sacochila|bone\b|camiseta|necessaire|toalha|avental|pochete|lancheira|estojo|manta|colete|jaqueta|chapeu|cooler|mala\b/, COURO = /couro|caderno|caderneta|agenda|planner|carteira|\bpu\b|porta-cartao|porta-documento|pasta/, DURO = /inox|metal|aluminio|bambu|madeira|cortica|garrafa|copo|caneca|cuia|chaveiro|squeeze|caneta|lanterna|abridor|churrasco|canivete|power bank|pen drive/;
  let marca = null, prontos = new Map(); const imagens = new Map();
  const imagem = src => { let i = imagens.get(src); if (i) return i.pronta ? i : null; i = new Image(); if (imagens.size > 8) imagens.clear(); imagens.set(src, i); i.onload = () => { i.pronta = true; Contorno.refazer(); }; i.src = src; return null; };
  const tela = (w, h) => { const t = document.createElement('canvas'); t.width = w; t.height = h; return t; };
  const pintar = (img, w, h, tinta, dx = 0, dy = 0) => { const t = tela(w, h), c = t.getContext('2d'); c.drawImage(img, w * .015 + dx, h * .015 + dy, w * .97, h * .97); if (tinta) { c.globalCompositeOperation = 'source-in'; c.fillStyle = tinta(c); c.fillRect(0, 0, w, h); } return t; };
  /* O que sobra de A depois de tirar B: dá as bordas de luz e de sombra */
  const menos = (a, b) => { const t = tela(a.width, a.height), c = t.getContext('2d'); c.drawImage(a, 0, 0); c.globalCompositeOperation = 'destination-out'; c.drawImage(b, 0, 0); return t; };
  const cor = v => () => v, metal = (w, h, cores) => c => { const g = c.createLinearGradient(0, 0, w, h); cores.forEach((v, i) => g.addColorStop(i / (cores.length - 1), v)); return g; };
  function gerar(tipo, colorida, mono, claro) {
    const k = Math.min(1, 640 / Math.max(colorida.naturalWidth, colorida.naturalHeight)), w = Math.max(8, Math.round(colorida.naturalWidth * k)), h = Math.max(8, Math.round(colorida.naturalHeight * k)), d = Math.max(1.5, w / 170), t = tela(w, h), c = t.getContext('2d');
    const forma = v => pintar(mono, w, h, cor(v)), desloca = (v, s) => pintar(mono, w, h, cor(v), s * d, s * d);
    if (tipo === 'bordado') {
      c.drawImage(pintar(colorida, w, h), 0, 0); c.globalCompositeOperation = 'source-atop';
      const p = Math.max(5, w / 72); c.lineWidth = p * .42; c.lineCap = 'round';
      for (let x = -h; x < w + h; x += p) { c.strokeStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h * .55, h); c.stroke(); c.strokeStyle = 'rgba(0,0,0,.26)'; c.beginPath(); c.moveTo(x + p * .5, 0); c.lineTo(x + p * .5 + h * .55, h); c.stroke(); }
      c.drawImage(menos(forma('rgba(255,255,255,.6)'), desloca('#000', 1)), 0, 0); c.drawImage(menos(forma('rgba(0,0,0,.5)'), desloca('#000', -1)), 0, 0);
      c.globalCompositeOperation = 'destination-over'; c.globalAlpha = .35; c.drawImage(pintar(colorida, w, h, cor('#000'), d * 1.4, d * 1.8), 0, 0);
    } else if (tipo === 'relevo') {
      c.drawImage(forma(claro ? 'rgba(40,24,18,.3)' : 'rgba(0,0,0,.42)'), 0, 0); c.drawImage(menos(forma('rgba(0,0,0,.6)'), desloca('#000', 1.6)), 0, 0); c.drawImage(menos(desloca('rgba(255,255,255,.55)', 1.2), forma('#000')), 0, 0);
    } else {
      const L = { laser: claro ? ['#77736d', '#8f8b84', '#6d6963'] : ['#d4d2cc', '#f1efea', '#c6c3bc', '#e6e4de'], dourado: ['#8f6418', '#e9c766', '#fff0b3', '#c9952f', '#f0d27a', '#94681b'], prateado: ['#7f858b', '#e3e7ea', '#ffffff', '#a4abb1', '#e8ebee', '#848a90'] }[tipo];
      c.drawImage(pintar(mono, w, h, metal(w, h, L)), 0, 0); c.drawImage(menos(forma('rgba(0,0,0,.38)'), desloca('#000', .7)), 0, 0); c.drawImage(menos(desloca('rgba(255,255,255,.4)', .6), forma('#000')), 0, 0);
    }
    return { tela: t, url: t.toDataURL('image/png') };
  }
  window.Estilo = {
    NOMES,
    /* Sugestão pelo tipo de produto; a equipe confirma na proposta */
    para(p) { if (!p) return []; const t = p.nomeBusca; return TECIDO.test(t) ? ['bordado'] : COURO.test(t) ? ['relevo', 'dourado', 'prateado', 'laser'] : DURO.test(t) ? ['laser', 'dourado', 'prateado'] : []; },
    obter(tipo, hex) {
      const m = Marca.atual; if (marca !== m) { marca = m; prontos = new Map(); }
      const claro = Marca.claridade(hex) > 62, chave = tipo + claro; if (prontos.has(chave)) return prontos.get(chave);
      const a = imagem(m.src), b = imagem(m.mono || m.src); if (!a || !b) return null;
      const r = gerar(tipo, a, b, claro); prontos.set(chave, r); return r;
    }
  };
})();
