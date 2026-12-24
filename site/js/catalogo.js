(async () => {
  const V = await Loja.pronta; await Marca.iniciar(LOGO_40W);
  const TONS = [['', 'Todas'], ['#0c0d0f', 'Preto'], ['#ffffff', 'Branco'], ['#7e7f81', 'Cinza'], ['#0066cb', 'Azul'], ['#133666', 'Azul escuro'], ['#fe0000', 'Vermelho'], ['#670001', 'Vinho'], ['#fd7f04', 'Laranja'], ['#ffdd00', 'Amarelo'], ['#01cc34', 'Verde'], ['#006734', 'Verde escuro'], ['#ff5cc0', 'Rosa'], ['#9900cc', 'Roxo'], ['#d6b28a', 'Bege'], ['#53321f', 'Marrom']];
  const f = Object.assign({ busca: '', dep: '', cat: '', ocasiao: '', tom: '', disponivel: '', ordem: '' }, Object.fromEntries(new URLSearchParams(location.search))); let mostrar = 24, lista = [];
  const temEstoque = V.produtos.some(p => p.cores.some(c => c.estoque !== null)), temPreco = V.vitrine.mostrar_preco;
  $('#busca').value = f.busca;
  $('#f-dep').innerHTML = `<option value="">Todos os departamentos</option>` + V.departamentos.map(d => `<option value="${d.id}">${esc(d.nome)}</option>`).join('');
  $('#f-ocasiao').innerHTML = '<option value="">Qualquer ocasião</option>' + Object.entries(OCASIOES).map(([k, n]) => `<option value="${k}">Para ${n}</option>`).join('');
  $('#f-tons').innerHTML = TONS.map(([h, n]) => `<label title="${n}"><input type="radio" name="tom" value="${h}"><span style="--c:${h || 'conic-gradient(#e33,#fc3,#3b5,#36c,#b3c,#e33)'}"><b class="so-leitor">${n}</b></span></label>`).join('');
  $('#f-disponivel').closest('label').hidden = !temEstoque; $$('.so-preco').forEach(o => { o.hidden = o.disabled = !temPreco; });
  const minhaCor = () => { $('#minha-cor').hidden = !!Marca.atual.padrao; };
  function sincronizar() {
    $('#f-dep').value = f.dep; $('#f-ocasiao').value = f.ocasiao; $('#f-ordem').value = f.ordem; $('#f-disponivel').checked = !!f.disponivel;
    $$('[name=tom]').forEach(r => { r.checked = r.value === f.tom; });
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v)); history.replaceState(null, '', q.size ? `?${q}` : location.pathname);
  }
  function desenhar(manter) {
    if (!manter) mostrar = 24;
    lista = Loja.filtrar({ ...f, disponivel: !!f.disponivel });
    const dep = V.departamentos.find(d => d.id === f.dep);
    $('h1').textContent = f.busca ? `Resultados para “${f.busca}”` : f.cat || (dep ? dep.nome : 'Catálogo de brindes');
    document.title = `${$('h1').textContent} | 40 Watts Brindes`;
    $('#total').textContent = `${lista.length.toLocaleString('pt-BR')} ${lista.length === 1 ? 'brinde' : 'brindes'}`;
    const tomDe = p => f.tom ? Marca.maisProxima(p, f.tom) : undefined;
    $('#grade').innerHTML = lista.slice(0, mostrar).map((p, i) => cartao(p, { i, cor: tomDe(p) })).join('');
    $('#mais').hidden = lista.length <= mostrar; $('#mais').textContent = `Mostrar mais ${Math.min(24, lista.length - mostrar)}`;
    /* Refinos que existem de verdade no resultado atual */
    const base = f.cat ? Loja.filtrar({ ...f, cat: '', disponivel: !!f.disponivel }) : lista, n = {}; base.forEach(p => p.cats.forEach(c => { n[c] = (n[c] || 0) + 1; }));
    const cs = Object.entries(n).filter(([c, x]) => c === f.cat || (x > 2 && x < base.length * .9)).sort((a, b) => b[1] - a[1]).slice(0, 14);
    $('#f-cats').innerHTML = cs.map(([c, x]) => `<button type="button" data-cat="${esc(c)}" aria-pressed="${c === f.cat}">${esc(c)} <small>${x}</small></button>`).join(''); $('#refinar').hidden = !cs.length;
    const vazio = !lista.length; $('#vazio').hidden = !vazio;
    if (vazio) { $('#sugestoes').innerHTML = V.produtos.filter(p => p.destaque).slice(0, 4).map((p, i) => cartao(p, { i })).join(''); $('#vazio-whats').href = `https://wa.me/${V.loja.whatsapp}?text=${encodeURIComponent(`Olá! Procuro este brinde e não achei no site: ${f.busca || 'pode me ajudar?'}`)}`; }
    $('#limpar').hidden = !Object.entries(f).some(([k, v]) => v && k !== 'ordem');
    const ativos = Object.entries(f).filter(([k, v]) => v && !['ordem', 'busca'].includes(k)).length; $('#abrir-filtros').textContent = ativos ? `Filtros (${ativos})` : 'Filtros';
    sincronizar();
  }
  const trocar = novo => { Object.assign(f, novo); desenhar(); };
  $('#filtros').addEventListener('change', e => { const t = e.target; if (t.id === 'f-dep') trocar({ dep: t.value, cat: '' }); if (t.id === 'f-ocasiao') trocar({ ocasiao: t.value }); if (t.name === 'tom') trocar({ tom: t.value }); if (t.id === 'f-disponivel') trocar({ disponivel: t.checked ? '1' : '' }); });
  $('#f-ordem').addEventListener('change', e => trocar({ ordem: e.target.value }));
  $('#f-cats').addEventListener('click', e => { const b = e.target.closest('button'); if (b) trocar({ cat: b.dataset.cat === f.cat ? '' : b.dataset.cat }); });
  $('#minha-cor').addEventListener('click', () => trocar({ tom: Marca.atual.cor }));
  $('#limpar').addEventListener('click', () => { $('#busca').value = ''; trocar({ busca: '', dep: '', cat: '', ocasiao: '', tom: '', disponivel: '' }); });
  $('#mais').addEventListener('click', () => { const n = mostrar; mostrar += 24; desenhar(true); $$('#grade .item-link')[n]?.focus({ preventScroll: true }); });
  let espera, vazia; $('#busca').addEventListener('input', e => { clearTimeout(espera); espera = setTimeout(() => { trocar({ busca: e.target.value.trim() }); clearTimeout(vazia); if (!lista.length && f.busca.length > 2) vazia = setTimeout(() => Loja.medir('busca-vazia', f.busca), 1800); }, 160); });
  $('.busca').addEventListener('submit', e => { e.preventDefault(); $('#busca').blur(); });
  $('#abrir-filtros').addEventListener('click', () => { const a = $('#filtros').classList.toggle('aberto'); $('#abrir-filtros').setAttribute('aria-expanded', a); });
  Marca.aoMudar(() => { minhaCor(); desenhar(true); });
  if (!lista.length && f.busca.length > 2) Loja.medir('busca-vazia', f.busca);
})();
