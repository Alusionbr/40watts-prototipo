/* Produtos (com fotos e área da logo), kits e departamentos */
(() => {
  const { telas, ler, mudar, avisar, fazer, janela, confirmar } = Painel;
  const FILTROS = [['', 'Todos'], ['destaque', 'Em destaque'], ['revisar', 'Novos do fornecedor'], ['ocultos', 'Fora do site'], ['esgotados', 'Com cor esgotada'], ['sem-preco', 'Sem preço']];
  const OCASIOES = [['time', 'Boas-vindas ao time'], ['clientes', 'Presente para clientes'], ['eventos', 'Feiras e eventos'], ['fim-de-ano', 'Fim de ano']];
  const estado = p => p.pausado_por ? `<span class="chip s-perdido">${esc(p.pausado_por)}</span>` : p.visivel ? '<span class="chip s-aprovado">No site</span>' : '<span class="chip">Oculto</span>';
  const foto = u => u ? `<img src="${esc(miniatura(u))}" width="64" height="64" alt="" loading="lazy">` : '<span class="sem-img">Sem foto</span>';

  telas.produtos = async (el, [filtro = '', id]) => {
    if (filtro === 'ver') return produto(el, id); if (filtro === 'novo') return produto(el, null); if (filtro === 'todos') filtro = '';
    const cfg = await ler('ajustes'), marcados = new Set(); let l = [], total = 0, pag = 0;
    el.innerHTML = `<div class="topo-tela"><h1>Produtos</h1><div class="acoes"><input type="search" id="busca" placeholder="Nome ou código" aria-label="Buscar produto"><select id="dep" aria-label="Departamento"><option value="">Todos os departamentos</option>${cfg.departamentos.map(d => `<option value="${esc(d.id)}">${esc(d.nome)}</option>`).join('')}</select><a class="botao" href="#/produtos/novo">Novo produto</a></div></div>
      <nav class="abas">${FILTROS.map(([v, n]) => `<a href="#/produtos/${v || 'todos'}" ${v === filtro ? 'aria-current="true"' : ''}>${n}</a>`).join('')}</nav><form class="lote" id="lote" hidden><strong></strong><select name="acao" aria-label="O que fazer"><option value="mostrar">Mostrar no site</option><option value="ocultar">Ocultar do site</option><option value="destacar">Colocar em destaque</option><option value="tirar-destaque">Tirar do destaque</option><option value="departamento">Mudar departamento</option><option value="margem">Definir margem</option></select><span></span><button>Aplicar</button></form><div id="lista"></div>`;
    const lote = $('#lote', el), contar = () => { lote.hidden = !marcados.size; $('strong', lote).textContent = plural(marcados.size, 'marcado', 'marcados'); };
    async function buscar(mais) {
      pag = mais ? pag + 1 : 0; if (!mais) { marcados.clear(); contar(); }
      const r = await ler(`produtos?filtro=${filtro}&departamento=${encodeURIComponent($('#dep', el).value)}&busca=${encodeURIComponent($('#busca', el).value.trim())}&pagina=${pag}`); l = mais ? l.concat(r.produtos) : r.produtos; if (!mais || r.total) total = r.total;
      $('#lista', el).innerHTML = l.length ? `<p class="conta"><label class="marcar"><input type="checkbox" id="todos"> Marcar os ${l.length} desta lista</label> ${plural(total, 'produto', 'produtos')}</p><ul class="linhas grandes prods">${l.map(p => `<li><input type="checkbox" data-id="${esc(p.id)}" ${marcados.has(p.id) ? 'checked' : ''} aria-label="Marcar ${esc(p.nome)}"><a href="#/produtos/ver/${encodeURIComponent(p.id)}">${foto(p.img)}<span><strong>${esc(p.nome)}</strong><small>Cód. ${esc(p.cod)}, ${plural(p.cores, 'cor', 'cores')}${p.estoque !== null ? `, ${num(p.estoque)} em estoque` : ''}${p.destaque ? ', em destaque' : ''}</small></span><b>${reais(p.preco)}</b>${estado(p)}</a></li>`).join('')}</ul>${l.length < total ? '<button type="button" class="claro" id="mais">Mostrar mais</button>' : ''}` : vazio('Nenhum produto aqui', filtro === 'revisar' ? 'Quando o fornecedor lançar um item, ele chega aqui oculto para você conferir.' : 'Mude o filtro ou a busca.');
    }
    let t; $('#busca', el).addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => fazer(null, () => buscar()), 300); }); $('#dep', el).addEventListener('change', () => fazer(null, () => buscar()));
    $('#lista', el).addEventListener('change', e => { const c = e.target; if (c.id === 'todos') { $$('[data-id]', el).forEach(x => { x.checked = c.checked; c.checked ? marcados.add(x.dataset.id) : marcados.delete(x.dataset.id); }); } else c.checked ? marcados.add(c.dataset.id) : marcados.delete(c.dataset.id); contar(); });
    $('#lista', el).addEventListener('click', e => { if (e.target.id === 'mais') fazer(e.target, () => buscar(true)); });
    lote.addEventListener('change', e => { if (e.target.name === 'acao') $('span', lote).innerHTML = e.target.value === 'departamento' ? `<select name="valor" aria-label="Departamento">${cfg.departamentos.map(d => `<option value="${esc(d.id)}">${esc(d.nome)}</option>`).join('')}</select>` : e.target.value === 'margem' ? '<input name="valor" inputmode="decimal" placeholder="Margem em %" aria-label="Margem em %">' : ''; });
    lote.addEventListener('submit', async e => { e.preventDefault(); const v = lote.elements.valor?.value; if (await fazer(e.submitter, () => mudar('produtos-lote', { ids: [...marcados], acao: lote.elements.acao.value, valor: lote.elements.acao.value === 'margem' ? numero(v) : v }), 'Produtos atualizados.')) buscar(); });
    await buscar();
  };

  /* Reduz a foto antes de enviar; o fundo branco evita borda escura na vitrine */
  async function prepararFoto(arquivo) {
    if (!/^image\/(png|jpeg|webp)$/.test(arquivo.type)) throw new Error('Use uma foto PNG, JPG ou WebP.');
    const i = await createImageBitmap(arquivo).catch(() => { throw new Error('Não conseguimos ler essa foto.'); }), lado = Math.max(i.width, i.height), t = document.createElement('canvas'); t.width = t.height = Math.min(1000, lado);
    const c = t.getContext('2d'), f = t.width / lado; c.fillStyle = '#fff'; c.fillRect(0, 0, t.width, t.height); c.imageSmoothingQuality = 'high'; c.drawImage(i, (t.width - i.width * f) / 2, (t.height - i.height * f) / 2, i.width * f, i.height * f);
    return mudar('imagem', { dados: t.toDataURL('image/jpeg', .9) }).then(r => r.url);
  }

  async function produto(el, id) {
    const [cfg, p] = await Promise.all([ler('ajustes'), id ? ler(`produto?id=${encodeURIComponent(id)}`) : { nome: '', cod: '', descricao: '', categorias: [], ocasioes: [], medidas: {}, minimo: 10, visivel: true, cores: [{ nome: 'Preto', hex: '#1d1a1c' }], travados: [], margem: null, preco: null, custo: null }]);
    const z = { x: 50, y: 52, w: 30, h: 22, ang: 0, ...p.zona }; let cores = p.cores.map(c => ({ ...c })), atual = 0, mexeuZona = !!p.zona;
    el.innerHTML = `<a class="voltar" href="#/produtos">Produtos</a><div class="topo-tela"><div><h1>${id ? esc(p.nome) : 'Novo produto'}</h1>${id ? `<p>${estado(p)}</p>` : ''}</div><div class="acoes">${id && p.visivel && !p.pausado_por ? `<a class="link" href="../produto.html?id=${encodeURIComponent(p.id)}" target="_blank" rel="noopener">Ver no site</a>` : ''}</div></div>
    <form id="ficha" class="ficha"><div>
      <section><h2>Descrição</h2>${campo('Nome', 'nome', p.nome, { extra: 'required maxlength="160"' })}<div class="grade2">${campo('Código', 'cod', p.cod, { extra: 'required maxlength="40"' })}${campo('Quantidade mínima', 'minimo', p.minimo, { tipo: 'number', extra: 'min="1"' })}</div>${campo('Texto do produto', 'descricao', p.descricao, { linhas: 5 })}
        ${escolha('Departamento', 'departamento', [['', 'Sem departamento'], ...cfg.departamentos.map(d => [d.id, d.nome])], p.departamento)}<fieldset class="marcas"><legend>Indicado para</legend>${OCASIOES.map(([v, n]) => `<label class="marcar"><input type="checkbox" name="oc-${v}" ${p.ocasioes.includes(v) ? 'checked' : ''}> ${n}</label>`).join('')}</fieldset>
        ${campo('Medidas e materiais', 'medidas', Object.entries(p.medidas || {}).map(([k, v]) => `${k}: ${v}`).join('\n'), { linhas: 4, dica: 'Uma por linha, como Altura: 27 cm' })}${campo('Categorias para filtro', 'categorias', p.categorias.join(', '), { dica: 'Separe por vírgula' })}</section>
      <section><h2>Cores, fotos e estoque</h2><ul class="cores-lista" id="cores"></ul><button type="button" class="claro" id="nova-cor">Adicionar cor</button></section></div>
    <div><section class="zona"><h2>Onde a logo entra</h2><p>Arraste a área sobre a foto. Puxe o canto para mudar o tamanho.</p><div class="zona-palco" id="palco"><img alt=""><div class="zona-area" tabindex="0" role="button" aria-label="Área da logo. Use as setas para mover."><span>Logo</span><i></i></div></div>
        <label class="campo">Inclinação <output id="ang-valor"></output><input type="range" id="ang" min="-90" max="90" step="1" value="${z.ang || (z.v ? -90 : 0)}"></label>${campo('Largura da foto em cm', 'cm', virgula(z.cm || ''), { dica: 'Faz a régua do site mostrar centímetros', extra: 'inputmode="decimal"' })}</section>
      <section><h2>Preço</h2><p>${p.preco_final ? `Preço de venda hoje: <strong>${reais(p.preco_final)}</strong>` : 'Sem preço definido. O cliente pede orçamento normalmente.'}</p><div class="grade2">${campo('Custo', 'custo', valor2(p.custo), { extra: 'inputmode="decimal"' })}${campo('IPI em %', 'ipi', virgula(p.ipi || ''), { extra: 'inputmode="decimal"' })}${campo('Margem em %', 'margem', virgula(p.margem), { dica: 'Vazio usa a do fornecedor', extra: 'inputmode="decimal"' })}${campo('Preço fixo', 'preco', valor2(p.preco), { dica: 'Vale mais que a margem', extra: 'inputmode="decimal"' })}</div>${p.fornecedor ? chave('Manter meu custo', 'travar_custo', (p.travados || []).includes('custo'), 'A leitura do fornecedor não troca este valor') : ''}</section>
      <section><h2>Exibição</h2>${chave('Mostrar no site', 'visivel', p.visivel)}${chave('Produto em destaque', 'destaque', p.destaque, 'Aparece primeiro e pode entrar na página inicial')}${p.pausado_por ? chave('Voltar a exibir', 'liberar', false, `Pausado: ${esc(p.pausado_por)}`) : ''}</section></div>
    <div class="acoes fim barra-salvar">${id && Painel.dono ? '<button type="button" class="link perigo-texto" id="apagar">Apagar produto</button>' : ''}<button>${id ? 'Salvar produto' : 'Criar produto'}</button></div></form>`;
    const f = $('#ficha', el), palco = $('#palco', el), area = $('.zona-area', el);
    function desenharCores() {
      $('#cores', el).innerHTML = cores.map((c, i) => `<li data-i="${i}" class="${i === atual ? 'atual' : ''}"><label class="cor-foto" title="Trocar foto">${foto(c.img)}<input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Foto da cor ${esc(c.nome)}"><span>Trocar foto</span></label><input type="color" value="${esc(c.hex)}" data-c="hex" aria-label="Tom"><input value="${esc(c.nome)}" data-c="nome" aria-label="Nome da cor" placeholder="Nome da cor" required maxlength="40"><input type="number" min="0" value="${c.estoque ?? ''}" data-c="estoque" aria-label="Estoque" placeholder="Estoque"><input value="${esc(c.sku || '')}" data-c="sku" aria-label="Código no fornecedor" placeholder="Código no fornecedor">${ordenar(c.nome)}</li>`).join('');
    }
    function desenharZona() {
      const c = cores[atual] || cores[0]; const i = $('img', palco); if (c && c.img) { i.src = c.img; i.hidden = false; } else i.hidden = true;
      Object.assign(area.style, { left: z.x + '%', top: z.y + '%', width: z.w + '%', height: z.h + '%', transform: `translate(-50%,-50%) rotate(${z.ang || 0}deg)` }); $('#ang-valor', el).textContent = `${z.ang || 0}°`;
    }
    /* Zonas antigas em pé viram área girada, para arrastar do mesmo jeito */
    if (z.v) { [z.w, z.h] = [z.h, z.w]; z.ang = -90; delete z.v; }
    desenharCores(); desenharZona(); Painel.vigiar(f);
    const lim = (v, a, b) => Math.round(Math.min(b, Math.max(a, v)) * 10) / 10, mexer = () => { mexeuZona = true; desenharZona(); f.dispatchEvent(new Event('input')); }; let ini = null;
    area.addEventListener('pointerdown', e => { ini = { x: e.clientX, y: e.clientY, z: { ...z }, canto: e.target.tagName === 'I', r: palco.getBoundingClientRect() }; area.setPointerCapture(e.pointerId); e.preventDefault(); area.focus(); });
    area.addEventListener('pointermove', e => {
      if (!ini) return; const dx = (e.clientX - ini.x) / ini.r.width * 100, dy = (e.clientY - ini.y) / ini.r.height * 100;
      if (ini.canto) { const a = -(z.ang || 0) * Math.PI / 180, u = dx * Math.cos(a) - dy * Math.sin(a), v = dx * Math.sin(a) + dy * Math.cos(a); z.w = lim(ini.z.w + 2 * u, 3, 96); z.h = lim(ini.z.h + 2 * v, 3, 96); } else { z.x = lim(ini.z.x + dx, 2, 98); z.y = lim(ini.z.y + dy, 2, 98); }
      mexer();
    });
    ['pointerup', 'pointercancel'].forEach(t => area.addEventListener(t, () => { ini = null; }));
    area.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); if (e.shiftKey) { z.w = lim(z.w + d[0], 3, 96); z.h = lim(z.h + d[1], 3, 96); } else { z.x = lim(z.x + d[0], 2, 98); z.y = lim(z.y + d[1], 2, 98); } mexer(); });
    $('#ang', el).addEventListener('input', e => { z.ang = +e.target.value; mexer(); });
    const lista = $('#cores', el);
    lista.addEventListener('input', e => { const li = e.target.closest('li'); if (li && e.target.dataset.c) cores[li.dataset.i][e.target.dataset.c] = e.target.value; });
    lista.addEventListener('focusin', e => { const li = e.target.closest('li'); if (li && +li.dataset.i !== atual) { atual = +li.dataset.i; $$('li', lista).forEach(x => x.classList.toggle('atual', x === li)); desenharZona(); } });
    lista.addEventListener('change', async e => { if (e.target.type !== 'file' || !e.target.files[0]) return; const i = +e.target.closest('li').dataset.i, u = await fazer(null, () => prepararFoto(e.target.files[0]), 'Foto enviada. Salve o produto para publicar.'); if (u) { cores[i].img = u; atual = i; desenharCores(); desenharZona(); f.dispatchEvent(new Event('input')); } });
    lista.addEventListener('click', e => {
      const b = e.target.closest('[data-mover],[data-tirar]'); if (!b) return; const i = +b.closest('li').dataset.i, n = i + +(b.dataset.mover || 0);
      if ('tirar' in b.dataset) { if (cores.length === 1) return avisar('O produto precisa de ao menos uma cor.', true); cores.splice(i, 1); } else if (cores[n]) [cores[i], cores[n]] = [cores[n], cores[i]];
      atual = 0; desenharCores(); desenharZona(); f.dispatchEvent(new Event('input'));
    });
    $('#nova-cor', el).addEventListener('click', () => { cores.push({ nome: '', hex: '#b8b8b8' }); atual = cores.length - 1; desenharCores(); desenharZona(); $('li:last-child [data-c=nome]', lista).focus(); });
    f.addEventListener('submit', async e => {
      e.preventDefault(); const d = lerCampos(f), v = k => { const n = numero(d[k]); if (Number.isNaN(n)) throw new Error('Confira os valores: use números, como 12,50.'); return n; };
      const r = await fazer(e.submitter, () => mudar('produto', { ...(id ? { id } : { novo: true }), nome: d.nome, cod: d.cod, minimo: d.minimo, descricao: d.descricao, departamento: d.departamento, fornecedor: p.fornecedor, ocasioes: OCASIOES.filter(([k]) => d[`oc-${k}`]).map(([k]) => k), categorias: d.categorias.split(',').map(x => x.trim()).filter(Boolean),
        medidas: Object.fromEntries(d.medidas.split('\n').map(x => x.split(/:(.*)/s).map(y => (y || '').trim())).filter(x => x[0] && x[1]).map(x => [x[0], x[1]])), custo: v('custo'), ipi: v('ipi'), margem: v('margem'), preco: v('preco'), visivel: d.visivel, destaque: d.destaque, liberar: d.liberar, travar_custo: d.travar_custo, zona: mexeuZona ? { ...z, cm: v('cm') } : null, cores }), id ? 'Produto salvo. O site é atualizado em instantes.' : 'Produto criado.');
      if (r) { Painel.limpo(); if (id) Painel.navegar(); else location.hash = `#/produtos/ver/${encodeURIComponent(r.id)}`; }
    });
    $('#apagar', el)?.addEventListener('click', async e => { if (await confirmar('Apagar este produto?', 'Ele sai do site e do painel. Para tirar só por um tempo, desligue Mostrar no site.', 'Apagar produto')) if (await fazer(e.target, () => mudar('produto-apagar', { id }), 'Produto apagado.')) { Painel.limpo(); location.hash = '#/produtos'; } });
  }

  /* ---------- Kits ---------- */
  telas.kits = async el => {
    const VAOS = ['Garrafa ou copo', 'Peça principal', 'Caneta', 'Caneca ou boné', 'Extra'], cfg = await ler('ajustes'), nomes = {};
    const L = cfg.kits.map(k => ({ ...k, itens: VAOS.map((_, i) => k.itens[i] || '') }));
    await Promise.all([...new Set(L.flatMap(k => k.itens).filter(Boolean))].map(async i => { try { const p = await ler(`produto?id=${encodeURIComponent(i)}`); nomes[i] = { nome: p.nome, img: p.cores.find(c => c.img)?.img }; } catch (e) { nomes[i] = { nome: 'Produto apagado' }; } }));
    el.innerHTML = `<div class="topo-tela"><div><h1>Kits</h1><p>Modelos que o cliente abre em Monte seu kit. Ele ainda pode trocar cada peça.</p></div></div><form id="f"><ul class="editaveis" id="kits"></ul><button type="button" class="claro" id="novo">Novo kit</button><div class="acoes fim barra-salvar"><button>Salvar kits</button></div></form>`;
    const ul = $('#kits', el), vao = (id, i) => `<button type="button" class="vaga" data-vaga="${i}" data-id="${esc(id)}">${id ? foto(nomes[id]?.img) : '<span class="sem-img">Vazio</span>'}<small>${VAOS[i]}</small><span>${id ? esc(nomes[id]?.nome) : 'Escolher'}</span></button>`;
    const linha = k => `<li data-id="${esc(k.id)}"><div class="grade2">${campo('Nome do kit', 'nome', k.nome, { extra: 'required maxlength="60"' })}${campo('Botão da ocasião', 'ocasiao', k.ocasiao, { extra: 'maxlength="60"' })}</div><div class="vagas">${k.itens.map(vao).join('')}</div><div class="acoes">${chave('Mostrar no site', 'visivel', k.visivel !== false)}${ordenar(k.nome || 'kit')}</div></li>`;
    ul.innerHTML = L.map(linha).join(''); ligarOrdem(ul); Painel.vigiar($('#f', el));
    $('#novo', el).addEventListener('click', () => { ul.insertAdjacentHTML('beforeend', linha({ id: '', nome: '', ocasiao: '', itens: VAOS.map(() => '') })); $('li:last-child input', ul).focus(); });
    ul.addEventListener('click', e => {
      const b = e.target.closest('.vaga'); if (!b) return;
      const j = janela(`<h2>${VAOS[b.dataset.vaga]}</h2><input type="search" placeholder="Nome ou código do produto" aria-label="Buscar produto" autofocus><ul class="linhas escolher"></ul><div class="acoes"><button type="button" class="link" data-vazio>Deixar vazio</button><button type="button" class="claro" data-fechar>Cancelar</button></div>`);
      const trocar = (id, d) => { if (id) nomes[id] = d; b.outerHTML = vao(id, +b.dataset.vaga); j.close(); $('#f', el).dispatchEvent(new Event('input')); };
      const buscar = async () => { const r = await ler(`produtos?busca=${encodeURIComponent($('input', j).value.trim())}`); $('ul', j).innerHTML = r.produtos.slice(0, 20).map(p => `<li><button type="button" data-p="${esc(p.id)}" data-img="${esc(p.img || '')}">${foto(p.img)}<span><strong>${esc(p.nome)}</strong><small>Cód. ${esc(p.cod)}</small></span></button></li>`).join('') || '<li class="nada">Nenhum produto encontrado.</li>'; };
      let t; $('input', j).addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => fazer(null, buscar), 300); }); fazer(null, buscar);
      $('ul', j).addEventListener('click', x => { const p = x.target.closest('[data-p]'); if (p) trocar(p.dataset.p, { nome: $('strong', p).textContent, img: p.dataset.img }); }); $('[data-vazio]', j).addEventListener('click', () => trocar('', null));
    });
    $('#f', el).addEventListener('submit', async e => { e.preventDefault(); const l = $$('li', ul).map(li => ({ id: li.dataset.id, ...lerCampos(li), itens: $$('.vaga', li).map(v => v.dataset.id) })); if (await fazer(e.submitter, () => mudar('kits', { lista: l }), 'Kits salvos.')) { Painel.limpo(); Painel.navegar(); } });
  };

  /* ---------- Departamentos ---------- */
  telas.departamentos = async el => {
    const { departamentos } = await ler('ajustes');
    const linha = d => `<li data-id="${esc(d.id || '')}"><input name="nome" value="${esc(d.nome)}" aria-label="Nome do departamento" required maxlength="60"><small>${d.id ? plural(d.produtos, 'produto', 'produtos') : 'Novo'}</small>${chave('No site', 'visivel', d.visivel !== false)}${ordenar(d.nome || 'departamento')}</li>`;
    el.innerHTML = `<h1>Departamentos</h1><p class="guia-linha">A ordem aqui é a ordem na página inicial e no filtro do catálogo.</p><form id="f"><ul class="editaveis simples-lista" id="deps">${departamentos.map(linha).join('')}</ul><button type="button" class="claro" id="novo">Novo departamento</button><div class="acoes fim barra-salvar"><button>Salvar departamentos</button></div></form>`;
    ligarOrdem($('#deps', el)); Painel.vigiar($('#f', el));
    $('#novo', el).addEventListener('click', () => { $('#deps', el).insertAdjacentHTML('beforeend', linha({ nome: '' })); $('#deps li:last-child input', el).focus(); });
    $('#f', el).addEventListener('submit', async e => { e.preventDefault(); if (await fazer(e.submitter, () => mudar('departamentos', { lista: $$('#deps li', el).map(li => ({ id: li.dataset.id, ...lerCampos(li) })) }), 'Departamentos salvos.')) { Painel.limpo(); Painel.navegar(); } });
  };
})();
