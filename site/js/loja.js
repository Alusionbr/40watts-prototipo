/* Catálogo no navegador: carrega a vitrine publicada pelo painel e oferece busca e filtros.
   Se o servidor não responder, usa a cópia que acompanha o site (dados/vitrine.json). */
(function () {
  const semAcento = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let V = null, porId = new Map();
  /* Quem busca nem sempre usa o nome do catálogo */
  const SINONIMOS = { termica: 'termic', termico: 'termic', caderno: 'cader', caderneta: 'cader', cooler: 'bolsa termic', ecobag: 'sacola', bag: 'sacola', xicara: 'caneca', stanley: 'caneca termic', chimarrao: 'cuia', tumbler: 'copo', powerbank: 'power bank', bateria: 'power bank', chapeu: 'chapeu', churras: 'churrasco', sombrinha: 'guarda-chuva', onboarding: 'boas-vindas', natal: 'fim-de-ano', feira: 'eventos', evento: 'eventos', caixinha: 'caixa de som', headphone: 'fone', headset: 'fone', necessaire: 'necessaire', pendrive: 'pen drive', mousepad: 'mouse pad', mug: 'caneca', ecologico: 'ecologic', ecologica: 'ecologic', sustentavel: 'ecologic', garrafinha: 'garrafa' };
  const buscar = async (u, op) => { const r = await fetch(u, op); if (!r.ok) throw new Error(r.status); return r.json(); };
  const inflar = v => {
    V = v; porId = new Map();
    v.produtos = v.produtos.map(([id, cod, nome, dep, cats, ocas, min, zona, preco, marcas, cores]) => {
      const p = { id, cod, nome, dep, cats: cats.map(i => v.categorias[i]), ocas, min, zona: zona || null, preco: preco || null, destaque: !!(marcas & 1), novo: !!(marcas & 2),
        cores: cores.map(([k, t, img, est, recorte]) => ({ k, nome: v.tons[t][0], hex: v.tons[t][1], img: img || null, estoque: est === undefined ? null : est, recorte })) };
      /* Cor sem foto própria mostra a primeira foto disponível */
      const reserva = (p.cores.find(c => c.img) || {}).img; p.cores.forEach(c => { if (!c.img) { c.img = reserva; c.semFoto = true; } });
      p.texto = semAcento([nome, cod, p.cats.join(' '), ocas.join(' '), (v.departamentos.find(d => d.id === dep) || {}).nome].join(' ')); p.nomeBusca = semAcento(nome);
      porId.set(id, p); return p;
    });
    return v;
  };
  const pronta = (async () => {
    try { return inflar(await buscar(CONFIG.vitrine, { signal: AbortSignal.timeout(7000) })); }
    catch (e) { return inflar(await buscar('dados/vitrine.json')); }
  })();

  /* Foto que não abre: tenta os outros tamanhos do fornecedor antes de pôr o símbolo da loja no lugar */
  document.addEventListener('error', e => {
    const i = e.target; if (!i || i.tagName !== 'IMG' || i.dataset.falta === 'fim') return;
    const u = i.currentSrc || i.src, m = /\/img\/produtos\/([123])\//.exec(u), ja = (i.dataset.falta || '').split('');
    if (m && !ja.includes(m[1])) ja.push(m[1]);
    const outro = m && ['2', '1', '3'].find(n => !ja.includes(n)); i.removeAttribute('srcset');
    if (outro) { i.dataset.falta = ja.join(''); i.src = u.replace(/(\/img\/produtos\/)\d\//, `$1${outro}/`); } else { i.dataset.falta = 'fim'; i.src = 'img/logo-40watts.png'; i.classList.add('sem-foto'); const f = i.closest('.peca'); if (f) f.classList.add('sem-marca'); }
  }, true);

  window.Loja = {
    pronta, semAcento,
    get dados() { return V; },
    prod: id => porId.get(id),
    corDe: (p, k) => p.cores.find(c => c.k === k) || p.cores[0],
    /* O fornecedor guarda a mesma foto em 300 (1), 652 (2) e 1000 pixels (3) */
    foto: (img, tam = 3) => !img ? 'img/logo-40watts.png' : /^https:/.test(img) ? (img.startsWith(V.foto) ? V.foto.replace('/3/', `/${tam}/`) + img.slice(V.foto.length) : img) : V.foto.replace('/3/', `/${tam}/`) + img,
    dinheiro: n => Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
    precoPara(p, qtd) { if (!p.preco) return null; const f = [...V.vitrine.faixas].sort((a, b) => b.min - a.min).find(x => qtd >= x.min); return Math.round(p.preco * (1 - (f ? f.desconto : 0) / 100) * 100) / 100; },
    esgotado: p => p.cores.every(c => c.estoque === 0),
    filtrar({ busca = '', dep = '', cat = '', ocasiao = '', tom = '', disponivel = false, ordem = '' }) {
      const termos = semAcento(busca).split(/[^a-z0-9@$-]+/).filter(t => t.length > 1 || /\d/.test(t)).filter(t => !['de', 'do', 'da', 'para', 'com', 'em', 'brinde', 'brindes'].includes(t)).map(t => SINONIMOS[t] || SINONIMOS[t.replace(/s$/, '')] || t.replace(/(.{3,})s$/, '$1'));
      let l = V.produtos.filter(p => (!dep || p.dep === dep) && (!cat || p.cats.includes(cat)) && (!ocasiao || p.ocas.includes(ocasiao)) && (!disponivel || !this.esgotado(p)) &&
        (!termos.length || termos.every(t => t.split(' ').every(x => p.texto.includes(x)))) &&
        (!tom || p.cores.some(c => Marca.distancia(tom, c.recorte ? c.recorte.hex : c.hex) < 38)));
      if (termos.length && !ordem) { const nota = p => termos.reduce((s, t) => s + (p.cod.toLowerCase() === t ? 9 : p.nomeBusca.startsWith(t) ? 3 : p.nomeBusca.includes(t) ? 2 : 0), p.destaque ? .5 : 0); l = l.map(p => [nota(p), p]).sort((a, b) => b[0] - a[0]).map(x => x[1]); }
      if (ordem === 'nome') l = [...l].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      if (ordem === 'menor' || ordem === 'maior') l = [...l].sort((a, b) => (a.preco === null) - (b.preco === null) || (ordem === 'menor' ? a.preco - b.preco : b.preco - a.preco));
      return l;
    },
    async api(rota, corpo) {
      let r;
      try { r = await fetch(`${CONFIG.api}/${rota}`, corpo ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(25000) } : { signal: AbortSignal.timeout(15000) }); }
      catch (e) { throw Object.assign(new Error('Sem conexão com o servidor.'), { rede: true }); }
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error(j.erro || 'Algo falhou. Tente de novo.'), { rede: r.status >= 500, status: r.status });
      return j;
    },
    /* Contagem anônima para o painel: nada que identifique o visitante */
    medir(evento, ref = '') { try { navigator.sendBeacon(`${CONFIG.api}/medir`, JSON.stringify({ evento, ref })); } catch (e) { /* não atrapalha a visita */ } }
  };
})();
