(async () => {
  const V = await Loja.pronta; await Marca.iniciar(LOGO_40W);
  const q = new URLSearchParams(location.search), fixa = document.body.dataset.produto, p = Loja.prod(fixa || q.get('id'));
  if (!p) { $('main').innerHTML = `<section class="simples"><h1>Este brinde saiu do catálogo</h1><p>Ele pode ter sido trocado por um modelo parecido.</p><a class="botao" href="catalogo.html">Ver o catálogo</a></section>`; return; }
  Loja.medir('produto', p.id);
  let c = p.cores.find(x => x.k === q.get('cor')) || Marca.corDo(p), det = null, foto = 0; const escolheu = !!q.get('cor');
  const dep = V.departamentos.find(d => d.id === p.dep), qtds = [...new Set([p.min, 50, 100, 300, 500, 1000])].filter(n => n >= p.min).slice(0, 5);
  document.title = `${p.nome} personalizado | 40 Watts Brindes`;
  $('main').innerHTML = `<nav class="trilha" aria-label="Você está em"><a href="catalogo.html">Catálogo</a>${dep ? `<a href="catalogo.html?dep=${dep.id}">${esc(dep.nome)}</a>` : ''}</nav>
    <article class="produto"><div class="produto-fotos"><div class="produto-palco"></div><ul class="miniaturas"></ul></div><div class="produto-dados">
      <h1>${esc(p.nome)}</h1><p class="produto-cod">Código ${esc(p.cod)}</p><p class="produto-preco" hidden></p>
      <fieldset><legend>Cor: <span id="cor-nome"></span></legend><div class="cores">${p.cores.map(x => `<button type="button" data-k="${esc(x.k)}" class="${x.estoque === 0 ? 'fora' : ''}" style="--c:${x.recorte ? x.recorte.hex : x.hex}" aria-label="${esc(x.nome)}${x.estoque === 0 ? ', esgotada' : ''}"></button>`).join('')}</div><p id="estoque" role="status"></p></fieldset>
      <form id="comprar"><label for="qtd">Quantidade <small>mínimo ${p.min}</small></label><div class="qtd"><input type="number" id="qtd" min="${p.min}" inputmode="numeric" value="${Math.max(100, p.min)}">${qtds.map(n => `<button type="button" data-q="${n}">${n}</button>`).join('')}</div><p id="aviso-qtd" role="status"></p>
        <button class="botao grande">Adicionar ao orçamento</button></form>
      <form id="avise" hidden><p>Esta cor está esgotada. Avisamos no seu WhatsApp quando voltar.</p><div class="avise-linha"><label>Seu nome<input name="nome" autocomplete="name" maxlength="80" required></label><label>WhatsApp com DDD<input name="contato" type="tel" inputmode="tel" autocomplete="tel-national" required></label></div><label class="marcar"><input type="checkbox" name="ciente" required><span>Li a <a href="privacidade.html" target="_blank">política de privacidade</a>.</span></label><button class="botao vazado">Avise-me</button><p role="status"></p></form>
      <details class="produto-marca" open><summary>Ajustar sua marca</summary>${Ajuste.controles(p.id)}<div class="produto-acoes"><button type="button" data-provador>Trocar marca</button><button type="button" id="baixar">Baixar simulação</button><button type="button" id="dividir">Compartilhar</button></div></details>
      <div class="produto-ficha"><p id="desc"></p><dl id="medidas"></dl></div></div></article>
    <section class="produto-mais"><h2>Combina com</h2><ul class="grade" id="combina"></ul></section>`;
  const palco = $('.produto-palco'), alca = Ajuste.ligar(palco, $('.produto-marca'), p.id);
  /* A foto grande mostra a cor com a marca; as demais são detalhes do fabricante */
  function mostrar() {
    palco.classList.toggle('da-foto', !c.recorte || foto > 0);
    dados();
    if (foto) { palco.innerHTML = `<img class="detalhe" src="${Loja.foto(det.galeria[foto - 1], 3)}" alt="Detalhe de ${esc(p.nome)}">`; }
    else { palco.innerHTML = peca(p, c, { alt: `${p.nome} ${c.nome} com a sua marca`, preguica: false, grande: true }); alca.mostrar(); }
  }
  /* No celular, os controles ficam abaixo da foto. Enquanto a pessoa ajusta a logo, a foto acompanha no alto da tela */
  const fotos = $('.produto-fotos'), estreita = matchMedia('(max-width:900px)');
  function acompanhar() {
    const topo = $('.topo').offsetHeight, alto = Math.round(innerHeight * .36), caixa = $('.ajuste').getBoundingClientRect(), preso = palco.classList.contains('acompanha');
    const deve = estreita.matches && fotos.getBoundingClientRect().bottom < topo + alto && caixa.height > 0 && caixa.top < innerHeight - 120 && caixa.bottom > topo + alto + 60;
    if (deve === preso) return;
    fotos.style.minHeight = deve ? fotos.offsetHeight + 'px' : ''; palco.style.setProperty('--topo', topo + 'px'); palco.classList.toggle('acompanha', deve);
  }
  addEventListener('scroll', acompanhar, { passive: true }); addEventListener('resize', acompanhar);
  /* Separado da foto para não interromper quem já está arrastando a logo quando a ficha chega */
  function dados() {
    $('#cor-nome').textContent = c.nome.toLowerCase() + (c.semFoto ? ' (foto de outra cor)' : '');
    $$('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === c.k));
    const est = det && det.estoque ? det.estoque[c.k] : c.estoque, fora = est === 0, prev = det && det.previsao && det.previsao[c.k];
    $('#estoque').textContent = fora ? `Esgotada${prev ? `. Previsão: ${prev.split('-').reverse().join('/')}` : ''}` : est > 0 ? (V.vitrine.mostrar_estoque ? `${est.toLocaleString('pt-BR')} em estoque` : 'Disponível') : '';
    $('#estoque').className = fora ? 'fora' : 'tem'; $('#avise').hidden = !fora; $('#comprar').hidden = fora;
    $('.miniaturas').innerHTML = det && det.galeria.length ? [`<li><button type="button" data-foto="0" aria-label="Foto com a sua marca">${peca(p, c)}</button></li>`, ...det.galeria.slice(0, 6).map((g, i) => `<li><button type="button" data-foto="${i + 1}" aria-label="Detalhe ${i + 1}"><img src="${Loja.foto(g, 1)}" alt="" loading="lazy" width="300" height="300"></button></li>`)].join('') : '';
    $$('[data-foto]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.foto === foto)); preco();
  }
  const qtd = () => Math.max(1, Math.round(+$('#qtd').value) || 1);
  function preco() {
    const n = qtd(), v = Loja.precoPara(p, n), e = $('.produto-preco'), est = det && V.vitrine.mostrar_estoque ? det.estoque[c.k] : null;
    e.hidden = !v; if (v) e.innerHTML = `<strong>${Loja.dinheiro(v)}</strong> por unidade em ${n.toLocaleString('pt-BR')} un.<small>Sem gravação e frete.</small>`;
    $('#aviso-qtd').textContent = n < p.min ? `O pedido mínimo deste brinde é de ${p.min} unidades.` : est && n > est ? 'Acima do estoque atual. A equipe confirma o prazo na proposta.' : '';
  }
  $('.cores').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { c = Loja.corDe(p, b.dataset.k); foto = 0; mostrar(); history.replaceState(null, '', fixa ? `${location.pathname}?cor=${encodeURIComponent(c.k)}` : `?id=${encodeURIComponent(p.id)}&cor=${encodeURIComponent(c.k)}`); } });
  $('.miniaturas').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { foto = +b.dataset.foto; mostrar(); $(`[data-foto="${foto}"]`).focus(); } });
  $('#qtd').addEventListener('input', preco); $('.qtd').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) { $('#qtd').value = b.dataset.q; preco(); } });
  $('#comprar').noValidate = true;
  $('#comprar').addEventListener('submit', e => { e.preventDefault(); if (qtd() < p.min) { $('#qtd').value = p.min; preco(); } Orcamento.adicionar({ id: p.id, cor: c.k, qtd: qtd() }); });
  $('#avise').addEventListener('submit', async e => { e.preventDefault(); const f = e.target, s = $('[role=status]', f); try { await Loja.api('avise', { produto: p.id, cor: c.k, nome: f.nome.value, contato: f.contato.value, ciente: f.ciente.checked }); s.textContent = 'Combinado. Avisamos assim que voltar.'; } catch (x) { s.textContent = x.message; } });
  /* Monta a imagem do produto com a marca, pronta para mandar no WhatsApp */
  async function simulacao() {
    if (foto) { foto = 0; mostrar(); }
    const f = $('.peca', palco), i = $('i', f), L = 1000, cor = f.classList.contains('original'), curva = f.classList.contains('curva'), pronta = f.style.getPropertyValue('--marca-cor');
    const abrir = u => new Promise((ok, erro) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => erro(new Error('imagem não carregou')); i.src = u; });
    /* Se o fornecedor não entregar a foto maior, usa a seguinte */
    const daFoto = c.recorte ? abrir($('img', f).src) : abrir(Loja.foto(c.img, 3)).catch(() => abrir(Loja.foto(c.img, 2))).catch(() => abrir(Loja.foto(c.img, 1)));
    const [img, m] = await Promise.all([daFoto, abrir(pronta ? pronta.replace(/^\s*url\(["']?|["']?\)\s*$/g, '') : cor ? Marca.atual.src : Marca.atual.mono || Marca.atual.src)]);
    const t = document.createElement('canvas'); t.width = t.height = L; const x = t.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, L, L);
    const k = (c.recorte ? 860 : 1000) / Math.max(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k, x0 = (L - w) / 2, y0 = (L - h) / 2; x.drawImage(img, x0, y0, w, h);
    const e = getComputedStyle(i), r = f.getBoundingClientRect(), z = w / r.width, bw = parseFloat(e.width) * z, bh = parseFloat(e.height) * z, a = curva ? bw / bh : Marca.atual.razao, lw = Math.min(bw, bh * a), lh = lw / a;
    const y = document.createElement('canvas'); y.width = Math.max(1, lw * 2); y.height = Math.max(1, lh * 2); const s = y.getContext('2d'); s.drawImage(m, 0, 0, y.width, y.height); if (!cor) { s.globalCompositeOperation = 'source-in'; s.fillStyle = e.backgroundColor; s.fillRect(0, 0, y.width, y.height); }
    x.translate(x0 + parseFloat(e.left) * z, y0 + parseFloat(e.top) * z); const mt = new DOMMatrix(e.transform); x.rotate(Math.atan2(mt.b, mt.a)); x.drawImage(y, -lw / 2, -lh / 2, lw, lh);
    return new Promise(ok => t.toBlob(ok, 'image/png'));
  }
  $('#baixar').addEventListener('click', async e => { const b = e.currentTarget; b.disabled = true; try { const u = URL.createObjectURL(await simulacao()), a = document.createElement('a'); a.href = u; a.download = `${p.id}-${c.k.toLowerCase()}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); } catch (x) { b.textContent = 'Não foi possível baixar'; } b.disabled = false; });
  $('#dividir').addEventListener('click', async e => { const b = e.currentTarget, u = location.href; try { if (navigator.share) return await navigator.share({ title: p.nome, url: u }); await navigator.clipboard.writeText(u); b.textContent = 'Link copiado'; } catch (x) { /* a pessoa desistiu */ } });
  const combina = V.produtos.filter(x => x.dep !== p.dep && x.ocas.some(o => p.ocas.includes(o))).sort((a, b) => b.destaque - a.destaque), cats = new Set(), quatro = combina.filter(x => !cats.has(x.dep) && cats.add(x.dep)).slice(0, 4);
  const parecidos = quatro.length === 4 ? quatro : V.produtos.filter(x => x.dep === p.dep && x.id !== p.id).slice(0, 4);
  Marca.aoMudar(() => { if (!escolheu && !det) c = Marca.corDo(p); mostrar(); $('#combina').innerHTML = parecidos.map(x => cartao(x)).join(''); });
  try { det = await Loja.api(`produto?id=${encodeURIComponent(p.id)}`); }
  catch (e) { try { const d = (await (await fetch('dados/detalhes.json')).json())[p.id]; if (d) det = { descricao: d[0], medidas: d[1], galeria: d[2] }; } catch (x) { /* segue sem a ficha */ } }
  if (!det) return;
  $('#desc').textContent = det.descricao; $('#medidas').innerHTML = Object.entries(det.medidas).map(([k, v]) => `<dt>${esc(k === 'Gravação Total' ? 'Área de gravação' : k)}</dt><dd>${esc(v)}</dd>`).join(''); dados();
})();
