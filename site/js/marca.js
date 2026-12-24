/* Marca do visitante: nasce de um nome digitado ou de um arquivo de logo.
   Gera duas versões (silhueta para gravação e colorida), descobre a cor principal
   e publica tudo em variáveis CSS. Nada é enviado para servidor: fica no navegador. */
(function () {
  const raiz = document.documentElement;
  const CHAVE = '40w-marca';
  const ouvintes = [];
  const PADRAO = { nome: '40 Watts', cor: '#732039', padrao: true };
  let atual = null;

  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const rgbHex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  function lab(hex) {
    let [r, g, b] = hexRgb(hex).map(v => { v /= 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; });
    const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    const x = f((r * .4124 + g * .3576 + b * .1805) / .95047), y = f(r * .2126 + g * .7152 + b * .0722), z = f((r * .0193 + g * .1192 + b * .9505) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  /* Matiz pesa mais que claridade: um azul claro combina com marinho, não com cinza. */
  function distancia(a, b) {
    const [l1, a1, b1] = lab(a), [l2, a2, b2] = lab(b);
    const c1 = Math.hypot(a1, b1), c2 = Math.hypot(a2, b2);
    let m = 0;
    if (c1 > 12 && c2 > 10) { let d = Math.abs(Math.atan2(b1, a1) - Math.atan2(b2, a2)); if (d > Math.PI) d = 2 * Math.PI - d; m = d * 40; }
    else if (c1 > 12) m = 36;
    else m = c2 * 1.2;
    return m + Math.abs(l1 - l2) * .7 + Math.abs(c1 - c2) * .15;
  }
  function claridade(hex) { return lab(hex)[0]; }
  /* Duas cores se distinguem quando a claridade difere bem ou a diferença total é grande */
  function distingue(a, b) { const p = lab(a), q = lab(b); return Math.abs(p[0] - q[0]) > 26 || Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 62; }
  /* A logo original funciona sobre este fundo? Pelo menos 85% dela precisa aparecer. */
  const contrasta = hex => { const p = (atual && atual.paleta) || [[PADRAO.cor, 1]]; return p.reduce((s, [c, n]) => s + (distingue(c, hex) ? n : 0), 0) >= .85; };

  /* Cores que compõem a logo, com a proporção de cada uma */
  function paletaDe(tela) {
    const d = tela.getContext('2d').getImageData(0, 0, tela.width, tela.height).data, g = {}; let total = 0;
    for (let i = 0; i < d.length; i += 12) { if (d[i + 3] < 200) continue; const k = [d[i] >> 5, d[i + 1] >> 5, d[i + 2] >> 5].join(), x = g[k] || (g[k] = [0, 0, 0, 0]); x[0] += d[i]; x[1] += d[i + 1]; x[2] += d[i + 2]; x[3]++; total++; }
    const l = Object.values(g).filter(x => x[3] / total > .03).sort((a, b) => b[3] - a[3]).slice(0, 8), soma = l.reduce((s, x) => s + x[3], 0);
    return l.map(x => [rgbHex(x.slice(0, 3).map(v => v / x[3])), x[3] / soma]);
  }
  /* Silhueta para gravação em uma cor: partes claras dentro de uma forma escura viram vazado */
  function silhueta(tela) {
    const o = tela.getContext('2d').getImageData(0, 0, tela.width, tela.height).data; let cheios = 0, claros = 0;
    for (let i = 0; i < o.length; i += 4) if (o[i + 3] > 200) { cheios++; if (Math.min(o[i], o[i + 1], o[i + 2]) > 215) claros++; }
    const claro = claros / (cheios || 1);
    if (claro < .004 || claro > .7) return tela;
    const t = document.createElement('canvas'); t.width = tela.width; t.height = tela.height;
    const c = t.getContext('2d'); c.drawImage(tela, 0, 0);
    const q = c.getImageData(0, 0, t.width, t.height), d = q.data;
    for (let i = 0; i < d.length; i += 4) { const m = Math.min(d[i], d[i + 1], d[i + 2]); if (m > 175) d[i + 3] *= Math.max(0, 1 - (m - 175) / 50); }
    c.putImageData(q, 0, 0); return t;
  }

  function recortar(tela) {
    const { width: w, height: h } = tela, d = tela.getContext('2d').getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < x0) return null;
    const t = document.createElement('canvas'); t.width = x1 - x0 + 1; t.height = y1 - y0 + 1;
    t.getContext('2d').drawImage(tela, -x0, -y0);
    return t;
  }
  function deTexto(nome, cor) {
    const ps = nome.trim().split(/\s+/), linhas = [];
    if (nome.length > 11 && ps.length > 1) {
      let melhor = 1, dif = 99;
      for (let i = 1; i < ps.length; i++) { const d = Math.abs(ps.slice(0, i).join(' ').length - ps.slice(i).join(' ').length); if (d < dif) { dif = d; melhor = i; } }
      linhas.push(ps.slice(0, melhor).join(' '), ps.slice(melhor).join(' '));
    } else linhas.push(nome.trim());
    const t = document.createElement('canvas'), c = t.getContext('2d'), fonte = '750 120px Archivo, Arial, sans-serif';
    c.font = fonte;
    t.width = Math.ceil(Math.max(...linhas.map(l => c.measureText(l).width))) + 40; t.height = 124 * linhas.length + 50;
    c.font = fonte; c.fillStyle = cor; c.textBaseline = 'top';
    linhas.forEach((l, i) => c.fillText(l, 20, 20 + i * 118));
    return recortar(t);
  }
  function deImagem(img) {
    const nw = img.naturalWidth || 600, nh = img.naturalHeight || 600, k = 700 / Math.max(nw, nh);
    const t = document.createElement('canvas'); t.width = Math.max(1, Math.round(nw * k)); t.height = Math.max(1, Math.round(nh * k));
    const c = t.getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0, t.width, t.height);
    const q = c.getImageData(0, 0, t.width, t.height), d = q.data, w = t.width, h = t.height;
    /* Fundo chapado (os quatro cantos opacos e iguais) vira transparente. */
    const cantos = [0, w - 1, (h - 1) * w, h * w - 1].map(i => [...d.slice(i * 4, i * 4 + 4)]);
    const borda = [], f = cantos[0], chapado = cantos.every(p => p[3] > 240 && Math.hypot(p[0] - f[0], p[1] - f[1], p[2] - f[2]) < 40);
    if (chapado) for (let i = 0; i < d.length; i += 4) {
      const dist = Math.hypot(d[i] - f[0], d[i + 1] - f[1], d[i + 2] - f[2]);
      d[i + 3] = Math.min(d[i + 3], Math.max(0, Math.min(255, (dist - 26) * 5)));
    }
    /* Tira do contorno o resto da cor do fundo, que apareceria como borda clara */
    if (chapado) {
      const a = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
      const vazio = (x, y) => x < 0 || y < 0 || x >= w || y >= h || a[y * w + x] < 40;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (a[i] < 1) continue;
        if (!(vazio(x - 1, y) || vazio(x + 1, y) || vazio(x, y - 1) || vazio(x, y + 1) || vazio(x - 2, y) || vazio(x + 2, y) || vazio(x, y - 2) || vazio(x, y + 2))) continue;
        let m = null, md = 0; /* cor cheia mais próxima, para dentro da forma */
        for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const X = x + u, Y = y + v; if (vazio(X, Y)) continue; const j = (Y * w + X) * 4, s = Math.hypot(d[j] - f[0], d[j + 1] - f[1], d[j + 2] - f[2]); if (s > md && a[Y * w + X] > 200) { md = s; m = [d[j], d[j + 1], d[j + 2]]; } }
        if (!m) continue;
        const s = Math.hypot(d[i * 4] - f[0], d[i * 4 + 1] - f[1], d[i * 4 + 2] - f[2]);
        borda.push([i * 4, m, Math.min(255, s / md * 255)]);
      }
      borda.forEach(([i, m, al]) => { d[i] = m[0]; d[i + 1] = m[1]; d[i + 2] = m[2]; d[i + 3] = al; });
    }
    c.putImageData(q, 0, 0);
    const grupos = {};
    for (let i = 0; i < d.length; i += 16) {
      if (d[i + 3] < 200) continue;
      const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]), sat = mx ? (mx - mn) / mx : 0;
      const k2 = [d[i] >> 5, d[i + 1] >> 5, d[i + 2] >> 5].join(), g = grupos[k2] || (grupos[k2] = { n: 0, s: [0, 0, 0] });
      const peso = .15 + sat * (mx > 50 ? 1.6 : .2); g.n += peso; g.s[0] += d[i] * peso; g.s[1] += d[i + 1] * peso; g.s[2] += d[i + 2] * peso;
    }
    let g = Object.values(grupos).sort((a, b) => b.n - a.n)[0];
    let cor = g ? rgbHex(g.s.map(v => v / g.n)) : '#333333';
    if (claridade(cor) > 92 && chapado) cor = rgbHex(f.slice(0, 3)); /* logo branca sobre fundo colorido */
    return { tela: recortar(t), cor };
  }
  const carregar = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });

  function publicar(m, guardar) {
    atual = m;
    raiz.style.setProperty('--marca', `url("${m.mono || m.src}")`);
    raiz.style.setProperty('--marca-cor', `url("${m.src}")`);
    raiz.style.setProperty('--cor', m.cor);
    raiz.toggleAttribute('data-marca-larga', m.razao > 1.5);
    raiz.toggleAttribute('data-cor-clara', claridade(m.cor) > 66);
    if (guardar) try { localStorage.setItem(CHAVE, JSON.stringify(m)); } catch (e) { /* logo grande demais ou navegação privada */ }
    ouvintes.forEach(f => f(m));
  }
  const montar = (tela, resto, paleta = paletaDe(tela), mono = silhueta(tela)) => ({ src: tela.toDataURL('image/png'), mono: mono === tela ? undefined : mono.toDataURL('image/png'), paleta, razao: tela.width / tela.height, ...resto });

  window.Marca = {
    get atual() { return atual; },
    aoMudar(f) { ouvintes.push(f); if (atual) f(atual); },
    async iniciar(srcPadrao) {
      try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (g && Array.isArray(g.paleta) && /^data:image\/png/.test(g.src) && (!g.mono || /^data:image\/png/.test(g.mono)) && /^#[0-9a-f]{6}$/i.test(g.cor)) return publicar(g); } catch (e) { /* segue com a padrão */ }
      await this.restaurar(srcPadrao);
    },
    async restaurar(srcPadrao) {
      try { localStorage.removeItem(CHAVE); } catch (e) { /* sem armazenamento */ }
      if (atual) Ajuste.limpar();
      this._padrao = srcPadrao || this._padrao;
      const i = await carregar(this._padrao);
      publicar({ src: this._padrao, razao: i.naturalWidth / i.naturalHeight, paleta: [[PADRAO.cor, 1]], ...PADRAO });
    },
    async usarNome(nome, cor) {
      nome = nome.trim().slice(0, 28); if (!nome) return;
      try { await document.fonts.load('750 120px Archivo'); } catch (e) { /* usa Arial */ }
      cor = cor || (atual && !atual.padrao ? atual.cor : '#1f4fa3');
      const t = deTexto(nome, cor); if (t) publicar(montar(t, { nome, cor, texto: true }), true);
    },
    /* Marca que veio junto de um orçamento: mostra sem trocar a que o visitante guardou */
    async mostrar(m) {
      const src = m && m.src ? m.src : LOGO_40W, i = await carregar(src), t = document.createElement('canvas');
      t.width = i.naturalWidth; t.height = i.naturalHeight; t.getContext('2d').drawImage(i, 0, 0);
      publicar(montar(t, { nome: (m && m.nome) || '', cor: (m && m.cor) || PADRAO.cor, arquivo: true }));
    },
    /* Versão leve da logo para acompanhar o orçamento */
    async paraEnvio() {
      if (!atual || atual.padrao) return null;
      const i = await carregar(atual.src); let k = Math.min(1, 520 / Math.max(i.naturalWidth, i.naturalHeight)), src;
      do { const t = document.createElement('canvas'); t.width = Math.max(1, i.naturalWidth * k); t.height = Math.max(1, i.naturalHeight * k); t.getContext('2d').drawImage(i, 0, 0, t.width, t.height); src = t.toDataURL('image/png'); k *= .7; } while (src.length > 250000);
      return { nome: atual.nome, cor: atual.cor, src };
    },
    async usarArquivo(arq) {
      if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(arq.type)) throw new Error('Envie a logo em PNG, JPG, WEBP ou SVG.');
      if (arq.size > 8e6) throw new Error('O arquivo passa de 8 MB. Envie uma versão menor da logo.');
      const url = URL.createObjectURL(arq);
      try {
        const r = deImagem(await carregar(url));
        if (!r.tela) throw 0;
        publicar(montar(r.tela, { nome: arq.name.replace(/\.[^.]+$/, '').slice(0, 28), cor: r.cor, arquivo: true }), true);
      } catch (e) { throw new Error('Não foi possível ler essa imagem. Tente a logo em PNG com fundo branco ou transparente.'); }
      finally { URL.revokeObjectURL(url); }
    },
    async usarCor(cor) {
      if (!atual) return;
      if (atual.texto) return this.usarNome(atual.nome, cor);
      publicar({ ...atual, cor }, !atual.padrao);
    },
    /* Cor do produto mais próxima da cor da marca. Com logo enviada, se nessa cor a logo
       original sumiria, escolhe a cor mais neutra do produto em que ela aparece bem. */
    corDo(p, cor) {
      const fotos = p.cores.filter(c => !c.semFoto); if (fotos.length && fotos.length < p.cores.length) p = { ...p, cores: fotos };
      const perto = this.maisProxima(p, cor);
      if (cor || !atual || !atual.arquivo || contrasta(perto.hex)) return perto;
      const neutra = c => { const [l, a, b] = lab(c.hex); return Math.hypot(a, b) - l * .3; };
      return p.cores.filter(c => contrasta(c.hex)).sort((x, y) => neutra(x) - neutra(y))[0] || perto;
    },
    maisProxima(p, cor) {
      const alvo = cor || (atual || PADRAO).cor;
      return p.cores.reduce((m, c) => { const d = distancia(alvo, c.ref || c.hex); return d < m.d ? { c, d } : m; }, { c: p.cores[0], d: 1e9 }).c;
    },
    distancia, claridade, distingue, contrasta
  };

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  window.esc = esc;
  /* Duas origens de foto: recorte próprio (fundo transparente) ou foto do fornecedor (fundo branco) */
  window.peca = (p, c, { alt = '', preguica = true, classe = '', grande = false } = {}) => {
    const r = c.recorte, z = (r ? r.zona : p.zona) || { x: 50, y: 52, w: 30, h: 22 }, t = document.createElement('template');
    const hex = r ? r.hex : c.hex, tinta = r ? r.tinta : claridade(c.hex) > 64 ? 'escura' : 'clara', w = r ? r.w : 1, h = r ? r.h : 1;
    const cm = r ? p.escala : z.cm && { eixo: 'w', cm: z.cm };
    const foto = r ? `src="img/pecas/${r.pasta}-${r.k}.webp"` : `src="${Loja.foto(c.img, grande ? 2 : 1)}"${grande ? ` srcset="${Loja.foto(c.img, 2)} 652w, ${Loja.foto(c.img, 3)} 1000w" sizes="(max-width:760px) 96vw, 640px"` : ''}`;
    t.innerHTML = `<span class="peca ${classe} ${r ? '' : 'foto'} ${w > h ? 'larga' : ''}" data-id="${esc(p.id)}" data-cx="${r ? r.cx : z.x}" data-cy="${z.y}" data-v="${z.v || 0}" data-ang="${z.ang || 0}" data-hex="${hex}" data-tinta="${tinta}" ${cm ? `data-eixo="${cm.eixo}" data-cm="${cm.cm}"` : ''} style="--w:${w};--h:${h};--lw:${z.w};--lh:${z.h}">` +
      `<img ${foto} width="${r ? w : 652}" height="${r ? h : 652}" alt="${esc(alt)}" ${preguica ? 'loading="lazy"' : ''} decoding="async"><i></i></span>`;
    Ajuste.aplicar(t.content.firstChild);
    return t.innerHTML;
  };
})();
