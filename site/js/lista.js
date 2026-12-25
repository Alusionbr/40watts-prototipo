/* Lista de orçamento: guarda os itens, envia para o painel e, se o servidor falhar, manda pelo WhatsApp.
   Item: {id, cor, qtd}   Item de kit: também {kit, caixa} */
(function () {
  const CHAVE = '40w-orcamento'; let itens = [];
  try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (Array.isArray(g)) itens = g.filter(i => i && typeof i.id === 'string' && i.qtd > 0); } catch (e) { itens = []; }
  let eu = {}; try { eu = JSON.parse(localStorage.getItem('40w-eu')) || {}; } catch (e) { /* começa vazio */ }
  const v = k => esc(eu[k] || '');
  const g = document.createElement('dialog'); g.className = 'lista'; g.setAttribute('aria-labelledby', 'lista-titulo');
  g.innerHTML = `<form novalidate><header><h2 id="lista-titulo">Seu orçamento</h2><button type="button" class="fechar" aria-label="Fechar orçamento">${ICONE_X}</button></header>
    <div class="lista-vazia"><p>Nenhum brinde na lista ainda.</p><a class="botao" href="catalogo.html">Escolher brindes</a></div>
    <ul class="lista-itens"></ul><p class="lista-soma" hidden></p>
    <div class="lista-form"><h3>Para onde enviamos a proposta?</h3><div class="lista-campos">
      <label>Seu nome<input name="nome" autocomplete="name" maxlength="80" value="${v('nome')}" required></label>
      <label>Empresa<input name="empresa" autocomplete="organization" maxlength="100" value="${v('empresa')}"></label>
      <label>WhatsApp com DDD<input name="telefone" type="tel" autocomplete="tel-national" inputmode="tel" maxlength="20" value="${v('telefone')}"></label>
      <label>E-mail<input name="email" type="email" autocomplete="email" maxlength="160" value="${v('email')}"></label>
      <label class="toda">Para quando você precisa?<input name="data" type="date"></label>
      <label class="toda">Algo mais que devemos saber?<textarea name="obs" rows="3" maxlength="2000" placeholder="Cidade de entrega, número de cores da logo, embalagem"></textarea></label>
      <label class="armadilha" aria-hidden="true">Site<input name="endereco_site" tabindex="-1" autocomplete="off"></label></div>
      <label class="marcar"><input type="checkbox" name="ciente"><span>Li a <a href="privacidade.html" target="_blank">política de privacidade</a> e concordo em receber o contato sobre este orçamento.</span></label>
      <label class="marcar"><input type="checkbox" name="novidades"><span>Quero receber novidades da 40 Watts.</span></label>
      <p class="lista-erro" role="alert"></p><button class="lista-enviar" type="submit">Pedir orçamento</button><button class="lista-pdf" type="button">Salvar apresentação em PDF</button>
      <p class="lista-nota">O PDF mostra os brindes com a sua marca, para aprovar com a equipe.</p></div></form><div class="lista-pronta" hidden></div>`;
  document.body.append(g);
  const folha = document.createElement('section'); folha.className = 'folha'; folha.setAttribute('aria-hidden', 'true'); document.body.append(folha);
  const q = s => g.querySelector(s), form = q('form');
  /* A data mínima é hoje no fuso de quem está vendo */
  form.data.min = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch (e) { /* segue na memória */ } $$('[data-contador]').forEach(e => { e.textContent = itens.length; e.hidden = !itens.length; }); };
  const detalhe = i => { const p = Loja.prod(i.id), c = Loja.corDe(p, i.cor); return `Cód. ${p.cod}, ${c.nome.toLowerCase()}${i.kit ? `. ${i.kit}, caixa ${i.caixa}` : ''}`; }, logo = i => descreverLogo(Ajuste.obter(i.id));
  function somar() {
    const l = itens.map(i => [i, Loja.precoPara(Loja.prod(i.id), i.qtd)]), com = l.filter(x => x[1]), e = q('.lista-soma');
    e.hidden = !com.length; if (com.length) e.innerHTML = `<span>Estimativa${com.length < l.length ? ` (${com.length} de ${l.length} itens)` : ''}</span><strong>${Loja.dinheiro(com.reduce((s, [i, v]) => s + v * i.qtd, 0))}</strong><small>Sem gravação e frete. O valor final vem na proposta.</small>`;
  }
  function desenhar() {
    itens = itens.filter(i => Loja.prod(i.id));
    q('.lista-itens').innerHTML = itens.map((i, n) => { const p = Loja.prod(i.id), baixo = i.qtd < p.min; return `<li><div class="lista-foto">${peca(p, Loja.corDe(p, i.cor))}</div><div><a href="produto.html?id=${encodeURIComponent(p.id)}&cor=${encodeURIComponent(i.cor)}"><strong>${esc(p.nome)}</strong></a><small>${esc(detalhe(i))}</small>${baixo ? `<small class="lista-min">Mínimo de ${p.min} unidades</small>` : ''}</div>
      <div><input type="number" min="1" step="1" inputmode="numeric" value="${i.qtd}" data-n="${n}" aria-label="Quantidade de ${esc(p.nome)}"><button type="button" class="tirar" data-tirar="${n}" aria-label="Remover ${esc(p.nome)}">Remover</button></div></li>`; }).join('');
    q('.lista-vazia').hidden = !!itens.length; q('.lista-form').hidden = !itens.length; q('.lista-itens').hidden = !itens.length; form.hidden = false; q('.lista-pronta').hidden = true;
    somar(); salvar();
  }
  const mensagem = () => ['Olá! Quero um orçamento de brindes personalizados.', '', ...itens.map(i => `*${i.qtd} × ${Loja.prod(i.id).nome}*\n${detalhe(i)}${logo(i) ? `\nLogo: ${logo(i)}` : ''}\n`), form.nome.value && `Nome: ${form.nome.value}`, form.empresa.value && `Empresa: ${form.empresa.value}`, form.data.value && `Preciso até: ${form.data.value.split('-').reverse().join('/')}`, form.obs.value, 'Vou enviar o arquivo da logo nesta conversa.'].filter(x => x !== '' || true).filter(x => x !== false && x !== undefined).join('\n').replace(/\n{3,}/g, '\n\n');
  const zap = t => `https://wa.me/${Loja.dados.loja.whatsapp}?text=${encodeURIComponent(t)}`;
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (!itens.length) return;
    const erro = (t, campo) => { q('.lista-erro').innerHTML = t; if (campo) form[campo].focus(); }, fone = form.telefone.value.replace(/\D/g, '');
    if (!form.nome.value.trim()) return erro('Preencha seu nome.', 'nome');
    if (!fone && !form.email.value.trim()) return erro('Deixe um WhatsApp ou e-mail para receber a proposta.', 'telefone');
    if (fone && (fone.length < 10 || fone.length > 13)) return erro('Confira o WhatsApp com DDD.', 'telefone');
    if (form.email.value && !form.email.checkValidity()) return erro('Confira o e-mail.', 'email');
    if (!form.ciente.checked) return erro('Marque que leu a política de privacidade.', 'ciente');
    const b = q('.lista-enviar'); b.disabled = true; b.textContent = 'Enviando...'; erro('');
    try {
      const r = await Loja.api('orcamento', { cliente: { nome: form.nome.value, empresa: form.empresa.value, telefone: form.telefone.value, email: form.email.value, novidades: form.novidades.checked }, ciente: true, data: form.data.value, observacao: form.obs.value, endereco_site: form.endereco_site.value, marca: await Marca.paraEnvio(),
        itens: itens.map(i => ({ produto: i.id, cor: i.cor, qtd: i.qtd, kit: i.kit, caixa: i.caixa, ajuste: Ajuste.obter(i.id) })) });
      try { localStorage.setItem('40w-eu', JSON.stringify({ nome: form.nome.value, empresa: form.empresa.value, telefone: form.telefone.value, email: form.email.value })); const m = JSON.parse(localStorage.getItem('40w-pedidos') || '[]'); m.unshift({ numero: r.numero, codigo: r.codigo, em: Date.now() }); localStorage.setItem('40w-pedidos', JSON.stringify(m.slice(0, 20))); } catch (x) { /* o link abaixo basta */ }
      const u = new URL(`acompanhar.html?c=${r.codigo}`, location.href).href;
      itens = []; salvar(); form.hidden = true; const p = q('.lista-pronta'); p.hidden = false;
      p.innerHTML = `<h2 tabindex="-1">Pedido nº ${r.numero} recebido</h2><p>A equipe vai preparar sua proposta. Você acompanha e aprova por este link:</p><a class="botao" href="${u}">Acompanhar meu pedido</a><a class="botao vazado" href="${zap(`Olá! Acabei de enviar o pedido de orçamento nº ${r.numero} pelo site. Vou mandar o arquivo da logo por aqui.`)}" target="_blank" rel="noopener">Enviar a logo pelo WhatsApp</a><button type="button" class="fechar-lista">Continuar no site</button>`;
      $('h2', p).focus();
    } catch (x) {
      erro(esc(x.message) + (x.rede ? ` Sua lista está guardada. <a href="${zap(mensagem())}" target="_blank" rel="noopener">Enviar pelo WhatsApp</a>` : ''));
    } finally { b.disabled = false; b.textContent = 'Pedir orçamento'; }
  });
  q('.lista-pdf').addEventListener('click', async () => {
    const m = Marca.atual, emp = form.empresa.value.trim();
    folha.innerHTML = `<header><h1>Brindes ${esc(emp || (m && !m.padrao && !m.arquivo ? m.nome : 'personalizados'))}</h1><img src="img/logo-40watts.png" alt="40 Watts Brindes"></header><ul>` + itens.map(i => { const p = Loja.prod(i.id), c = Loja.corDe(p, i.cor); return `<li><div class="quadro">${peca(p, c, { alt: p.nome, preguica: false, grande: true })}</div><strong>${esc(p.nome)}</strong><br>${i.qtd} un., ${esc(c.nome.toLowerCase())}<br>Cód. ${esc(p.cod)}${i.kit ? `<br>${esc(i.kit)}` : ''}${logo(i) ? `<br>Logo: ${esc(logo(i))}` : ''}</li>`; }).join('') + `</ul><footer>Simulação ilustrativa da aplicação da marca. ${esc(Loja.dados.loja.nome)}, ${esc(Loja.dados.loja.telefone)}.</footer>`;
    await Promise.all($$('img', folha).map(i => i.decode().catch(() => {}))); window.print();
  });
  g.addEventListener('click', e => {
    if (e.target === g || e.target.closest('.fechar,.fechar-lista')) return g.close();
    const t = e.target.closest('[data-tirar]'); if (t) { itens.splice(+t.dataset.tirar, 1); desenhar(); q('.fechar').focus(); }
  });
  g.addEventListener('change', e => { if (e.target.dataset.n) { const i = itens[+e.target.dataset.n]; i.qtd = Math.min(1000000, Math.max(1, Math.round(+e.target.value) || 1)); desenhar(); } });
  let relogio;
  const avisar = t => { $('.aviso')?.remove(); const a = document.createElement('div'); a.className = 'aviso'; a.setAttribute('role', 'status'); a.innerHTML = `<span>${esc(t)}</span><button type="button" data-abrir-lista>Ver orçamento</button>`; document.body.append(a); clearTimeout(relogio); relogio = setTimeout(() => a.remove(), 5000); };
  window.Orcamento = {
    adicionar(...novos) {
      for (const i of novos) { const ja = !i.kit && itens.find(x => !x.kit && x.id === i.id && x.cor === i.cor); if (ja) ja.qtd = i.qtd; else if (itens.length < 60) itens.push(i); Loja.medir('lista', i.id); }
      salvar(); avisar(novos.length > 1 ? `${novos[0].kit}: ${novos[0].qtd} kits no orçamento` : `${Loja.prod(novos[0].id).nome}: ${novos[0].qtd} un. no orçamento`);
    },
    async abrir() { await Loja.pronta; $('.aviso')?.remove(); desenhar(); if (!g.open) g.showModal(); }
  };
  document.addEventListener('click', e => { if (e.target.closest('[data-abrir-lista]')) Orcamento.abrir(); });
  salvar();
})();
