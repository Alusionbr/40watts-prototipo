(function () {
  const $ = s => document.querySelector(s);
  const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const filtro = { cat: '', ocasiao: '', tom: 'marca', busca: '' };
  const escolhas = {}; /* cor escolhida à mão em cada produto */

  /* Quem busca nem sempre usa o nome do catálogo */
  const SINONIMOS = { garrafinha: 'garrafa', squeeze: 'squeeze', termica: 'termica', caderno: 'cader', agenda: 'cader', bloco: 'cader', bolsa: 'bolsa', bag: 'sacola', ecobag: 'sacola', cooler: 'bolsa termica', xicara: 'caneca', cafe: 'caneca', stanley: 'termica', chimarrao: 'cuia', tumbler: 'copo', bateria: 'power bank', powerbank: 'power bank', carregador: 'power bank', bone: 'bone', chapeu: 'bone', lapis: 'caneta', churras: 'churrasco', sombrinha: 'guarda-chuva', onboarding: 'boas-vindas', natal: 'fim-de-ano', feira: 'eventos', evento: 'eventos' };

  /* ---------- Palco ---------- */
  const FILA = [['bone-poliester-aba-curva-com-tela', .42, 'marca'], ['mochila-poliester-21l', 1, 'marca'], ['copo-inox-parede-dupla-470ml', .56, 'marca'], ['garrafa-termica-500ml-3', .84, 'marca'], ['caderneta-pu-11', .68, 'preto'], ['caneca-termica-12l-9', .86, 'branco'], ['caneca-parede-dupla-450ml', .42, 'marca'], ['sacola-de-lona-e-cortica', .92, 'marca']];
  const FILA_CEL = [['garrafa-termica-500ml-3', .86, 'marca'], ['mochila-poliester-21l', 1, 'marca'], ['copo-inox-parede-dupla-470ml', .56, 'marca'], ['caderneta-pu-11', .66, 'preto']];
  const TOM = { preto: '#0c0d0f', branco: '#eeeeee' };
  const celular = matchMedia('(max-width:760px)');
  const colocar = ([id, alt, tom]) => { const p = Orcamento.prod(id); return peca(p, Marca.corDo(p, TOM[tom]), { preguica: false }).replace('style="', `style="--alt:${alt};`); };
  async function desenharPalco(m) {
    const fila = $('#fila'), novo = (celular.matches ? FILA_CEL : FILA).map(colocar).join('');
    const pre = document.createElement('div'); pre.innerHTML = novo;
    await Promise.all([...pre.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
    if (Marca.atual !== m) return;
    fila.replaceChildren(...pre.childNodes);
    const palco = $('.palco'); palco.classList.remove('acende'); void palco.offsetWidth; palco.classList.add('acende');
    $('#conjunto').innerHTML = [['caderneta-pu-11', .72, 'marca'], ['garrafa-inox-750ml-13', 1, 'marca'], ['caneca-parede-dupla-450ml', .5, 'preto'], ['power-bank-10-000mah-com-lanterna-e-multissaidas-7', .4, 'preto']].map(colocar).join('');
  }
  celular.addEventListener('change', () => desenharPalco(Marca.atual));

  /* ---------- Catálogo ---------- */
  const corVista = p => escolhas[p.id] ? Orcamento.corDe(p, escolhas[p.id]) : Marca.corDo(p, filtro.tom === 'marca' ? null : filtro.tom);
  function lista() {
    const termos = semAcento(filtro.busca).split(/\s+/).filter(t => t.length > 1).map(t => SINONIMOS[t] || SINONIMOS[t.replace(/s$/, '')] || t.replace(/(.{3,})s$/, '$1'));
    return CATALOGO.filter(p => (!filtro.cat || p.cat === filtro.cat) && (!filtro.ocasiao || p.ocasioes.includes(filtro.ocasiao)) &&
      (!termos.length || termos.every(t => t.split(' ').every(x => semAcento([p.nome, p.cat, p.cod, p.ocasioes.join(' '), p.cores.map(c => c.nome).join(' ')].join(' ')).includes(x)))) &&
      (filtro.tom === 'marca' || Marca.distancia(filtro.tom, Marca.corDo(p, filtro.tom).ref || Marca.corDo(p, filtro.tom).hex) < 46));
  }
  function desenharGrade() {
    const l = lista(), livre = !filtro.cat && !filtro.busca;
    /* Dois destaques abrem respiro na grade completa */
    if (livre && l.length > 12) { const d = l.findIndex(p => p.id === 'mochila-poliester-21l'); if (d > 0) l.splice(9, 0, l.splice(d, 1)[0]); }
    $('#grade').innerHTML = l.map((p, i) => {
      const c = corVista(p), n = p.cores.length;
      return `<li class="item ${livre && l.length > 12 && (i === 0 || i === 9) ? 'grande' : ''}"><button class="item-foto" data-ver="${p.id}" aria-label="Personalizar ${esc(p.nome)}">${peca(p, c, { preguica: i > 5 })}</button>
        <h3>${esc(p.nome)}</h3><div class="item-linha"><span>${n > 1 ? `${n} cores` : esc(c.nome)}</span><button data-ver="${p.id}">Personalizar</button></div></li>`;
    }).join('');
    $('#vazio').hidden = !!l.length;
    $('#total').textContent = l.length === CATALOGO.length ? `Amostra com ${l.length} dos mais de 10.000 produtos` : `${l.length} ${l.length === 1 ? 'brinde' : 'brindes'}`;
    document.querySelectorAll('#categorias button').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === filtro.cat));
  }
  $('#categorias').innerHTML = ['', ...new Set(CATALOGO.map(p => p.cat))].map(c => `<button type="button" data-cat="${esc(c)}">${esc(c || 'Todos')}</button>`).join('');
  $('#categorias').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { filtro.cat = b.dataset.cat; desenharGrade(); } });
  $('#ocasiao').addEventListener('change', e => { filtro.ocasiao = e.target.value; desenharGrade(); });
  $('#tom').addEventListener('change', e => { filtro.tom = e.target.value; for (const k in escolhas) delete escolhas[k]; desenharGrade(); });
  $('#busca').addEventListener('input', e => { filtro.busca = e.target.value; filtro.cat = ''; desenharGrade(); if (filtro.busca && $('#catalogo').getBoundingClientRect().top > 200) $('#catalogo').scrollIntoView(); });
  $('.busca').addEventListener('submit', e => { e.preventDefault(); $('#catalogo').scrollIntoView(); $('#busca').blur(); });
  $('#limpar-filtros').addEventListener('click', () => { Object.assign(filtro, { cat: '', ocasiao: '', tom: 'marca', busca: '' }); $('#busca').value = ''; $('#ocasiao').value = ''; $('#tom').value = 'marca'; desenharGrade(); });

  /* ---------- Provador ---------- */
  const status = (t, erro) => { const s = $('#provador-status'); s.textContent = t; s.classList.toggle('erro', !!erro); };
  $('#form-nome').addEventListener('submit', async e => { e.preventDefault(); const n = $('#nome').value; if (!n.trim()) return; await Marca.usarNome(n); status('Marca aplicada em todos os brindes. Ajuste a cor se precisar.'); if (celular.matches) { $('#nome').blur(); $('#fila').scrollIntoView({ block: 'end' }); } });
  $('#arquivo').addEventListener('change', async e => {
    const a = e.target.files[0]; if (!a) return;
    status('Aplicando sua logo...');
    try { await Marca.usarArquivo(a); $('#nome').value = ''; status('Logo aplicada em todos os brindes, na cor mais próxima da sua marca.'); if (celular.matches) $('#fila').scrollIntoView({ block: 'end' }); } catch (x) { status(x.message, true); }
    e.target.value = '';
  });
  let espera; $('#cor').addEventListener('input', e => { clearTimeout(espera); espera = setTimeout(() => Marca.usarCor(e.target.value), 180); });
  $('#limpar').addEventListener('click', async () => { $('#nome').value = ''; status(''); await Marca.restaurar(LOGO_40W); $('#nome').focus(); });

  /* ---------- Ficha do produto ---------- */
  const ficha = $('#ficha'); let aberto = null;
  function verFicha(id) {
    const p = Orcamento.prod(id); aberto = { p, c: corVista(p), tam: 1, original: false, qtd: aberto ? aberto.qtd : 100 };
    const junto = CATALOGO.filter(x => x.cat !== p.cat && x.ocasioes.some(o => p.ocasioes.includes(o))).sort((a, b) => b.ocasioes.filter(o => p.ocasioes.includes(o)).length - a.ocasioes.filter(o => p.ocasioes.includes(o)).length);
    const cats = new Set(), tres = junto.filter(x => !cats.has(x.cat) && cats.add(x.cat)).slice(0, 3);
    ficha.innerHTML = `<div class="ficha-corpo"><div class="ficha-palco"></div><div class="ficha-dados">
      <div class="ficha-topo"><div><h2 id="ficha-nome">${esc(p.nome)}</h2><p>Código ${esc(p.cod)}</p></div><button class="fechar" aria-label="Fechar"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l12 12M16 4L4 16"/></svg></button></div>
      <fieldset><legend>Cor: <span id="cor-nome"></span></legend><div class="cores">${p.cores.map(c => `<button type="button" data-k="${c.k}" style="--c:${c.ref || c.hex}" aria-label="${esc(c.nome)}"></button>`).join('')}</div></fieldset>
      <fieldset><legend>Sua marca</legend><div class="marca-ajuste"><label><input type="radio" name="modo" value="1" checked>Gravação em uma cor</label><label><input type="radio" name="modo" value="2">Cores originais</label><label>Tamanho <input type="range" id="tam" min=".5" max="1.4" step=".05" value="1"></label></div></fieldset>
      <fieldset><legend>Quantidade</legend><div class="qtd"><input type="number" id="qtd" min="1" inputmode="numeric" value="${aberto.qtd}" aria-label="Quantidade">${[50, 100, 300, 500].map(n => `<button type="button" data-q="${n}">${n}</button>`).join('')}</div></fieldset>
      <button type="button" class="ficha-somar">Adicionar ao orçamento</button>
      <p class="ficha-desc">${esc(p.desc)}</p>
      <dl><dt>Área de gravação</dt><dd>${esc(p.grav)}</dd>${p.medidas[0] ? `<dt>Altura</dt><dd>${esc(p.medidas[0])}</dd>` : ''}${p.medidas[1] && p.medidas[0] ? `<dt>Largura</dt><dd>${esc(p.medidas[1])}</dd>` : ''}</dl>
      <fieldset><legend>Combina com</legend><div class="junto">${tres.map(x => `<button type="button" data-ver="${x.id}" aria-label="Ver ${esc(x.nome)}">${peca(x, corVista(x))}</button>`).join('')}</div></fieldset>
    </div></div>`;
    mostrar(); if (!ficha.open) ficha.showModal();
  }
  function mostrar() {
    const { p, c, tam, original } = aberto;
    ficha.querySelector('.ficha-palco').innerHTML = peca(p, c, { alt: `${p.nome} ${c.nome} com a sua marca`, preguica: false, classe: original ? 'original' : '' });
    ficha.querySelector('.ficha-palco .peca').style.setProperty('--tam', tam);
    ficha.querySelector('#cor-nome').textContent = c.nome.toLowerCase();
    ficha.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === c.k));
  }
  ficha.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (e.target === ficha || (b && b.classList.contains('fechar'))) return ficha.close();
    if (!b) return;
    if (b.dataset.k) { aberto.c = Orcamento.corDe(aberto.p, b.dataset.k); escolhas[aberto.p.id] = b.dataset.k; mostrar(); }
    if (b.dataset.q) { aberto.qtd = +b.dataset.q; ficha.querySelector('#qtd').value = aberto.qtd; }
    if (b.classList.contains('ficha-somar')) { aberto.qtd = Math.max(1, Math.round(+ficha.querySelector('#qtd').value) || 1); ficha.close(); Orcamento.adicionar({ tipo: 'item', id: aberto.p.id, cor: aberto.c.k, qtd: aberto.qtd }); }
  });
  ficha.addEventListener('input', e => { if (e.target.id === 'tam') { aberto.tam = e.target.value; ficha.querySelector('.ficha-palco .peca').style.setProperty('--tam', aberto.tam); } if (e.target.name === 'modo') { aberto.original = e.target.value === '2'; mostrar(); } });
  ficha.addEventListener('close', desenharGrade);
  document.addEventListener('click', e => { const b = e.target.closest('[data-ver]'); if (b) verFicha(b.dataset.ver); });

  Marca.aoMudar(m => { for (const k in escolhas) delete escolhas[k]; $('#cor').value = m.cor; $('#limpar').hidden = !!m.padrao; if (m.texto && !$('#nome').value) $('#nome').value = m.nome; desenharPalco(m); desenharGrade(); });
  Marca.iniciar(LOGO_40W);
})();
