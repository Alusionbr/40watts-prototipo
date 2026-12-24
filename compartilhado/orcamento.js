/* Lista de orçamento: guarda itens e kits, monta a mensagem do WhatsApp e a folha em PDF.
   Item: {tipo:'item', id, cor, qtd}   Kit: {tipo:'kit', nome, caixa, itens:[{id,cor}], qtd} */
(function () {
  const WHATS = '5511976778266', CHAVE = '40w-lista';
  const prod = id => CATALOGO.find(p => p.id === id);
  const corDe = (p, k) => p.cores.find(c => c.k === k) || p.cores[0];
  let itens = [];
  try { itens = (JSON.parse(localStorage.getItem(CHAVE)) || []).filter(i => i && i.qtd > 0 && (i.tipo === 'kit' ? Array.isArray(i.itens) && i.itens.every(x => prod(x.id)) : prod(i.id))); } catch (e) { itens = []; }

  const gaveta = document.createElement('dialog');
  gaveta.className = 'lista'; gaveta.setAttribute('aria-labelledby', 'lista-titulo');
  gaveta.innerHTML = `<form novalidate>
    <header><h2 id="lista-titulo">Seu orçamento</h2><button type="button" class="fechar" aria-label="Fechar orçamento"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l12 12M16 4L4 16"/></svg></button></header>
    <p class="lista-vazia">Nenhum brinde na lista ainda. Adicione produtos e informe a quantidade de cada um. O preço chega na proposta da equipe.</p>
    <ul class="lista-itens"></ul>
    <div class="lista-campos">
      <label>Seu nome<input name="nome" autocomplete="name"></label>
      <label>Empresa<input name="empresa" autocomplete="organization"></label>
      <label class="toda">Para quando você precisa?<input name="data" type="date"></label>
    </div>
    <button class="lista-enviar" type="submit">Enviar pelo WhatsApp</button>
    <button class="lista-pdf" type="button">Salvar apresentação em PDF</button>
    <p class="lista-nota">O PDF mostra os brindes com a sua marca, pronto para aprovar com a equipe. Anexe o PDF e o arquivo da logo na conversa do WhatsApp.</p>
  </form>`;
  document.body.append(gaveta);
  const folha = document.createElement('section'); folha.className = 'folha'; folha.setAttribute('aria-hidden', 'true'); document.body.append(folha);
  const q = s => gaveta.querySelector(s);

  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch (e) { /* segue só na memória */ }
    document.querySelectorAll('[data-contador]').forEach(e => { e.textContent = itens.length; e.hidden = !itens.length; });
  }
  const nomeDe = i => i.tipo === 'kit' ? i.nome : prod(i.id).nome;
  const detalhe = i => i.tipo === 'kit' ? `${i.itens.map(x => prod(x.id).nome).join(', ')}. Caixa ${i.caixa}` : `Cód. ${prod(i.id).cod}, cor ${corDe(prod(i.id), i.cor).nome.toLowerCase()}`;
  function foto(i, preguica) { const x = i.tipo === 'kit' ? i.itens[0] : i, p = prod(x.id); return peca(p, corDe(p, x.cor), { alt: p.nome, preguica }); }

  function desenhar() {
    q('.lista-itens').innerHTML = itens.map((i, n) => `<li><div class="lista-foto">${foto(i)}</div><div><strong>${esc(nomeDe(i))}</strong><small>${esc(detalhe(i))}</small></div>
      <div><input type="number" min="1" step="1" inputmode="numeric" value="${i.qtd}" data-n="${n}" aria-label="Quantidade de ${esc(nomeDe(i))}"><button type="button" class="tirar" data-tirar="${n}" aria-label="Remover ${esc(nomeDe(i))}">Remover</button></div></li>`).join('');
    q('.lista-vazia').hidden = !!itens.length;
    ['.lista-campos', '.lista-enviar', '.lista-pdf', '.lista-nota'].forEach(s => { q(s).hidden = !itens.length; });
  }
  function mensagem() {
    const f = new FormData(q('form')), nome = f.get('nome').trim(), emp = f.get('empresa').trim(), data = f.get('data');
    const l = ['Olá! Quero um orçamento de brindes personalizados.', ''];
    itens.forEach(i => {
      l.push(`*${i.qtd} × ${nomeDe(i)}*`);
      if (i.tipo === 'kit') { i.itens.forEach(x => { const p = prod(x.id); l.push(`- ${p.nome} (cód. ${p.cod}), ${corDe(p, x.cor).nome.toLowerCase()}`); }); l.push(`- Caixa ${i.caixa}`); }
      else l.push(detalhe(i));
      l.push('');
    });
    if (nome) l.push(`Nome: ${nome}`);
    if (emp) l.push(`Empresa: ${emp}`);
    if (data) l.push(`Preciso até: ${data.split('-').reverse().join('/')}`);
    const mexeu = itens.some(i => (i.tipo === 'kit' ? i.itens : [i]).some(x => Ajuste.alterado(x.id)));
    l.push(mexeu ? 'Ajustei a posição da logo: vou enviar o PDF com a aplicação e o arquivo da logo nesta conversa.' : 'Vou enviar o arquivo da logo nesta conversa.');
    return l.join('\n');
  }
  function montarFolha() {
    const m = Marca.atual, emp = new FormData(q('form')).get('empresa').trim();
    const pecas = itens.flatMap(i => (i.tipo === 'kit' ? i.itens : [i]).map(x => ({ p: prod(x.id), c: corDe(prod(x.id), x.cor), qtd: i.qtd, kit: i.tipo === 'kit' ? i.nome : '' })));
    folha.innerHTML = `<header><h1>Brindes ${esc(emp || (m && !m.padrao && !m.arquivo ? m.nome : 'personalizados'))}</h1><img src="../compartilhado/img/logo-40watts.png" alt="40 Watts Brindes"></header><ul>` +
      pecas.map(x => `<li><div class="quadro">${peca(x.p, x.c, { alt: x.p.nome, preguica: false })}</div><strong>${esc(x.p.nome)}</strong><br>${x.qtd} un., ${esc(x.c.nome.toLowerCase())}<br>Cód. ${esc(x.p.cod)}${x.kit ? `<br>${esc(x.kit)}` : ''}</li>`).join('') +
      `</ul><footer>Simulação ilustrativa da aplicação da marca. 40 Watts Brindes, (11) 3589-1957, WhatsApp (11) 97677-8266.</footer>`;
    return Promise.all([...folha.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  }

  gaveta.addEventListener('click', e => {
    if (e.target === gaveta || e.target.closest('.fechar')) return gaveta.close();
    const t = e.target.closest('[data-tirar]');
    if (t) { itens.splice(+t.dataset.tirar, 1); salvar(); desenhar(); q('.fechar').focus(); }
  });
  gaveta.addEventListener('change', e => { if (e.target.dataset.n) { const v = Math.max(1, Math.round(+e.target.value) || 1); e.target.value = v; itens[+e.target.dataset.n].qtd = v; salvar(); } });
  q('form').addEventListener('submit', e => { e.preventDefault(); if (itens.length) window.open(`https://wa.me/${WHATS}?text=${encodeURIComponent(mensagem())}`, '_blank', 'noopener'); });
  q('.lista-pdf').addEventListener('click', async () => { await montarFolha(); window.print(); });

  let relogio;
  function avisar(texto) {
    document.querySelector('.aviso')?.remove();
    const a = document.createElement('div'); a.className = 'aviso'; a.setAttribute('role', 'status');
    a.innerHTML = `<span>${esc(texto)}</span><button type="button">Ver orçamento</button>`;
    a.querySelector('button').onclick = () => { a.remove(); Orcamento.abrir(); };
    document.body.append(a); clearTimeout(relogio); relogio = setTimeout(() => a.remove(), 5000);
  }
  window.Orcamento = {
    adicionar(i) {
      const igual = i.tipo === 'item' && itens.find(x => x.tipo === 'item' && x.id === i.id && x.cor === i.cor);
      if (igual) igual.qtd = i.qtd; else itens.push(i);
      salvar(); avisar(`${nomeDe(i)}: ${i.qtd} un. no orçamento`);
    },
    abrir() { desenhar(); if (!gaveta.open) gaveta.showModal(); },
    mensagem, prod, corDe
  };
  document.addEventListener('click', e => { if (e.target.closest('[data-abrir-lista]')) Orcamento.abrir(); });
  salvar();
})();
