/* Partes iguais em todas as páginas: topo, rodapé, provador de marca e cartão de produto */
(function () {
  const pg = document.body.dataset.pagina, X = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg>';
  window.$ = (s, e = document) => e.querySelector(s); window.$$ = (s, e = document) => [...e.querySelectorAll(s)];
  window.ICONE_X = X;
  const link = (h, t, id) => `<a href="${h}" ${pg === id ? 'aria-current="page"' : ''}>${t}</a>`;
  const topo = document.createElement('header'); topo.className = 'topo';
  topo.innerHTML = `<a class="topo-logo" href="index.html"><img src="img/logo-40watts.png" width="996" height="456" alt="40 Watts Brindes, página inicial"></a>
    <form class="busca" role="search" action="catalogo.html"><label class="so-leitor" for="busca">Buscar brindes</label>
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="M13.5 13.5L18 18"/></svg>
      <input id="busca" name="busca" type="search" placeholder="Busque por garrafa, mochila ou código" autocomplete="off"></form>
    <nav aria-label="Principal">${link('catalogo.html', 'Catálogo', 'catalogo')}${link('kits.html', 'Kits', 'kits')}${link('acompanhar.html', 'Meus pedidos', 'acompanhar')}</nav>
    <button type="button" class="topo-marca" data-provador><i></i><span>Sua marca</span></button>
    <button type="button" class="topo-lista" data-abrir-lista>Orçamento <span data-contador hidden>0</span></button>`;
  document.body.prepend(topo);
  const pular = document.createElement('a'); pular.className = 'pular'; pular.href = '#conteudo'; pular.textContent = 'Ir para o conteúdo'; document.body.prepend(pular);

  /* ---------- Provador ---------- */
  window.montarProvador = (caixa, aoAplicar) => {
    const n = 'p' + Math.random().toString(36).slice(2, 7);
    caixa.classList.add('provador');
    caixa.innerHTML = `<form><label for="${n}">Digite o nome da sua empresa</label><div class="provador-linha"><input id="${n}" maxlength="28" autocomplete="organization" placeholder="Nome da empresa" required><button type="submit">Aplicar</button></div></form>
      <div class="provador-extra"><label class="enviar"><input class="so-leitor" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml"><span>Enviar minha logo</span></label>
      <label class="cor"><input type="color" value="#732039"><span>Cor da marca</span></label><button type="button" class="limpar" hidden>Voltar ao início</button></div><p role="status"></p>`;
    const nome = $('input', caixa), status = (t, erro) => { const s = $('[role=status]', caixa); s.textContent = t; s.classList.toggle('erro', !!erro); };
    $('form', caixa).addEventListener('submit', async e => { e.preventDefault(); if (!nome.value.trim()) return; await Marca.usarNome(nome.value); status('Marca aplicada em todos os brindes. Ajuste a cor se precisar.'); nome.blur(); Loja.medir('marca'); if (aoAplicar) aoAplicar(); });
    $('[type=file]', caixa).addEventListener('change', async e => {
      const a = e.target.files[0]; if (!a) return; status('Aplicando sua logo...');
      try { await Marca.usarArquivo(a); nome.value = ''; status('Logo aplicada nas cores originais. Onde ela sumiria no produto, usamos branco ou preto.'); Loja.medir('marca'); if (aoAplicar) aoAplicar(); } catch (x) { status(x.message, true); }
      e.target.value = '';
    });
    let espera; $('[type=color]', caixa).addEventListener('input', e => { clearTimeout(espera); espera = setTimeout(() => Marca.usarCor(e.target.value), 180); });
    $('.limpar', caixa).addEventListener('click', async () => { nome.value = ''; status(''); await Marca.restaurar(LOGO_40W); nome.focus(); });
    Marca.aoMudar(m => { $('[type=color]', caixa).value = m.cor; $('.limpar', caixa).hidden = !!m.padrao; if (m.texto && !nome.value) nome.value = m.nome; });
  };
  const janela = document.createElement('dialog'); janela.className = 'janela-marca'; janela.setAttribute('aria-labelledby', 'marca-titulo');
  janela.innerHTML = `<header><h2 id="marca-titulo">Prove sua marca</h2><button type="button" class="fechar" aria-label="Fechar">${X}</button></header><div></div><button type="button" class="botao">Ver nos brindes</button>`;
  document.body.append(janela); let montado = false;
  document.addEventListener('click', e => {
    if (e.target.closest('[data-provador]')) { const inline = $('#provador'); if (inline) { inline.scrollIntoView({ block: 'center' }); return $('input', inline).focus({ preventScroll: true }); } if (!montado) { montarProvador($('div', janela)); montado = true; } janela.showModal(); }
  });
  janela.addEventListener('click', e => { if (e.target === janela || e.target.closest('.fechar,.botao')) janela.close(); });
  Marca.aoMudar(m => { $('.topo-marca').classList.toggle('com', !m.padrao); $('.topo-marca span').textContent = m.padrao ? 'Provar minha marca' : 'Trocar marca'; });

  /* ---------- Cartão ---------- */
  const NOMES_OCASIAO = { 'boas-vindas': 'boas-vindas ao time', eventos: 'feiras e eventos', clientes: 'presentear clientes', 'fim-de-ano': 'o fim de ano', time: 'o dia a dia da equipe' };
  window.OCASIOES = NOMES_OCASIAO;
  window.cartao = (p, { cor, i = 9, grande = false } = {}) => {
    const c = cor || Marca.corDo(p), n = p.cores.length, u = `produto.html?id=${encodeURIComponent(p.id)}&cor=${encodeURIComponent(c.k)}`, fora = Loja.esgotado(p);
    return `<li class="item ${grande ? 'grande' : ''}"><a href="${u}" class="item-link"><div class="item-foto ${c.recorte ? '' : 'da-foto'}">${peca(p, c, { preguica: i > 7, grande })}${fora ? '<b class="selo">Esgotado</b>' : p.novo ? '<b class="selo novo">Novo</b>' : ''}</div><h3>${esc(p.nome)}</h3></a>
      <div class="item-linha"><span>${p.preco ? `${Loja.dinheiro(Loja.precoPara(p, 1e9))} a ${Loja.dinheiro(p.preco)}`.replace(/^(.+) a \1$/, '$1') : n > 1 ? `${n} cores` : esc(c.nome)}</span><button type="button" data-somar="${esc(p.id)}" data-cor="${esc(c.k)}" aria-label="Adicionar ${esc(p.nome)} ao orçamento">Adicionar</button></div></li>`;
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-somar]'); if (b) { const p = Loja.prod(b.dataset.somar); Orcamento.adicionar({ id: p.id, cor: b.dataset.cor, qtd: Math.max(100, p.min) }); } });
  /* Foto que sumiu do fornecedor não deixa buraco na página */
  document.addEventListener('error', e => { const i = e.target; if (i.tagName !== 'IMG' || i.dataset.falhou) return; i.dataset.falhou = 1; i.removeAttribute('srcset'); i.src = 'img/logo-40watts.png'; i.classList.add('sem-foto'); const f = i.closest('.peca'); if (f) f.classList.add('sem-marca'); }, true);

  /* ---------- Rodapé e dados da loja ---------- */
  Loja.pronta.then(({ loja, textos }) => {
    const w = `https://wa.me/${loja.whatsapp}`, fone = loja.whatsapp.replace(/^55(\d\d)(\d{4,5})(\d{4})$/, '($1) $2-$3');
    if (textos.aviso) { const a = document.createElement('p'); a.className = 'aviso-topo'; a.textContent = textos.aviso; topo.before(a); }
    const r = document.createElement('footer'); r.className = 'rodape';
    r.innerHTML = `<div><h2>Fale com a 40 Watts</h2><a class="rodape-whats" href="${w}" target="_blank" rel="noopener">WhatsApp ${esc(fone)}</a><p>${esc(loja.horario)}</p>${loja.telefone ? `<p>Telefone <a href="tel:+55${loja.telefone.replace(/\D/g, '')}">${esc(loja.telefone)}</a></p>` : ''}</div>
      ${loja.enderecos.map(e => `<address><strong>${esc(e.titulo)}</strong><br>${esc(e.texto).replace(/\n/g, '<br>')}</address>`).join('')}
      <nav aria-label="Rodapé"><a href="catalogo.html">Catálogo</a><a href="kits.html">Monte seu kit</a><a href="acompanhar.html">Meus pedidos</a><a href="privacidade.html">Privacidade</a>${loja.instagram ? `<a href="${esc(loja.instagram)}" target="_blank" rel="noopener">Instagram</a>` : ''}</nav>
      <p class="rodape-nota">As imagens com a sua marca são simulações. Cores e medidas podem variar conforme o fabricante.</p>`;
    $('main').after(r);
    $$('[data-whats]').forEach(a => { a.href = w; });
  });
  const barra = document.createElement('div'); barra.className = 'barra';
  barra.innerHTML = '<a href="catalogo.html">Catálogo</a><a href="kits.html">Kits</a><button type="button" data-provador>Marca</button><button type="button" class="forte" data-abrir-lista>Orçamento <span data-contador hidden>0</span></button>';
  document.body.append(barra);
  try { if (!sessionStorage.getItem('40w-visita')) { sessionStorage.setItem('40w-visita', '1'); Loja.medir('visita'); } } catch (e) { /* navegação privada */ }
})();
