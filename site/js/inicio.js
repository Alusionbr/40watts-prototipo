(async () => {
  montarProvador($('#provador'), () => { if (celular.matches) $('#fila').scrollIntoView({ block: 'end' }); });
  const celular = matchMedia('(max-width:760px)'), V = await Loja.pronta; await Marca.iniciar(LOGO_40W);
  $('h1').textContent = V.textos.titulo;
  const FILA = [['bone-poliester-aba-curva-com-tela', .42, ''], ['mochila-poliester-21l', 1, ''], ['copo-inox-parede-dupla-470ml', .56, '', 1], ['garrafa-termica-500ml-3', .84, ''], ['caderneta-pu-11', .68, '#0c0d0f'], ['caneca-termica-12l-9', .86, '#eeeeee'], ['caneca-parede-dupla-450ml', .42, '', 1], ['sacola-de-lona-e-cortica', .92, '', 1]];
  const recortada = id => { const p = Loja.prod(id); return p && p.cores.some(c => c.recorte) ? { ...p, cores: p.cores.filter(c => c.recorte) } : null; };
  /* Com logo enviada, algumas peças ficam claras para as cores originais aparecerem */
  const colocar = l => l.map(([id, alt, tom, clara]) => { const p = recortada(id); return p ? peca(p, Marca.corDo(p, clara && Marca.atual.arquivo ? '#eeeeee' : tom || Marca.atual.cor), { preguica: false }).replace('style="', `style="--alt:${alt};`) : ''; }).join('');
  async function palco() {
    const m = Marca.atual, pre = document.createElement('div');
    pre.innerHTML = colocar(celular.matches ? [FILA[3], FILA[1], FILA[2], FILA[4]] : FILA);
    await Promise.all($$('img', pre).map(i => i.decode().catch(() => {}))); if (Marca.atual !== m) return;
    $('#fila').replaceChildren(...pre.childNodes); const p = $('.palco'); p.classList.remove('acende'); void p.offsetWidth; p.classList.add('acende');
    $('#conjunto').innerHTML = colocar([['caderneta-pu-11', .72, ''], ['garrafa-inox-750ml-13', 1, ''], ['caneca-parede-dupla-450ml', .5, '#0c0d0f'], ['power-bank-10-000mah-com-lanterna-e-multissaidas-7', .4, '#0c0d0f']]);
  }
  celular.addEventListener('change', palco);
  const vitrine = Loja.dados.produtos.filter(p => p.destaque), usados = new Set(), escolha = [];
  /* Destaques variados: um por departamento e, se faltar, mais um de cada */
  for (const volta of [1, 2]) { const conta = {}; for (const p of vitrine) if ((conta[p.dep] = (conta[p.dep] || 0) + 1) === volta && escolha.length < 10) { escolha.push(p); usados.add(p.id); } }
  const amostra = Object.fromEntries(V.departamentos.map(d => [d.id, V.produtos.find(p => p.dep === d.id && p.cores.some(c => c.recorte)) || V.produtos.find(p => p.dep === d.id && p.cores.length > 3 && !usados.has(p.id)) || V.produtos.find(p => p.dep === d.id)]));
  const contar = V.produtos.reduce((a, p) => (a[p.dep] = (a[p.dep] || 0) + 1, a), {});
  function listas() {
    $('#destaques').innerHTML = escolha.map((p, i) => cartao(p, { i, grande: i === 0 || i === 5 })).join('');
    $('#departamentos').innerHTML = V.departamentos.filter(d => amostra[d.id]).map(d => { const p = amostra[d.id]; return `<li><a href="catalogo.html?dep=${d.id}"><span class="depto-foto">${peca(p, Marca.corDo(p))}</span><strong>${esc(d.nome)}</strong><small>${contar[d.id]} opções</small></a></li>`; }).join('');
  }
  $('#ocasioes').innerHTML = V.kits.slice(0, 4).map(k => `<li><a href="kits.html?kit=${encodeURIComponent(k.id)}">${esc(k.ocasiao || k.nome)}</a></li>`).join('');
  $('#total-produtos').textContent = `${V.produtos.length.toLocaleString('pt-BR')} brindes para personalizar`;
  $('#sobre-titulo').textContent = V.textos.sobre_titulo; $('#sobre').textContent = V.textos.sobre; $('#servicos').innerHTML = V.textos.servicos.map(s => `<li>${esc(s)}</li>`).join('');
  $('#duvidas').innerHTML = V.duvidas.map(d => `<details><summary>${esc(d.p)}</summary><p>${esc(d.r)}</p></details>`).join(''); $('.duvidas').hidden = !V.duvidas.length;
  Marca.aoMudar(() => { palco(); listas(); });
})();
