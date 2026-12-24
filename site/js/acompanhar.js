(async () => {
  await Loja.pronta; const c = new URLSearchParams(location.search).get('c'), m = $('main');
  const dia = d => new Date(String(d).length === 10 ? d + 'T12:00' : d).toLocaleDateString('pt-BR'), hora = d => new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  if (!c) {
    await Marca.iniciar(LOGO_40W); let l = []; try { l = JSON.parse(localStorage.getItem('40w-pedidos')) || []; } catch (e) { /* nenhum */ }
    m.innerHTML = `<section class="simples"><h1>Meus pedidos</h1>${l.length ? `<p>Pedidos feitos neste aparelho:</p><ul class="pedidos">${l.map(x => `<li><a href="?c=${encodeURIComponent(x.codigo)}"><strong>Pedido nº ${+x.numero}</strong><span>${dia(x.em)}</span></a></li>`).join('')}</ul>` : '<p>Quando você pedir um orçamento, ele aparece aqui. Se já pediu em outro aparelho, abra o link que recebeu da equipe.</p>'}<a class="botao" href="catalogo.html">Escolher brindes</a></section>`; return;
  }
  const PASSOS = [['novo', 'Pedido recebido'], ['atendimento', 'Em atendimento'], ['proposta', 'Proposta enviada'], ['aprovado', 'Aprovado'], ['producao', 'Em produção'], ['entregue', 'Entregue']];
  function desenhar(o) {
    document.title = `Pedido nº ${o.numero} | 40 Watts Brindes`;
    const n = PASSOS.findIndex(p => p[0] === o.situacao), aberta = o.situacao === 'proposta' && !o.vencida, valores = o.itens.some(i => i.preco > 0) && o.total !== null, D = Loja.dinheiro;
    const w = `https://wa.me/${Loja.dados.loja.whatsapp}?text=${encodeURIComponent(`Olá! Sobre o pedido nº ${o.numero}: `)}`;
    m.innerHTML = `<section class="pedido"><header><div><h1>Pedido nº ${o.numero}</h1><p>${esc(o.empresa || o.nome || '')}. Enviado em ${dia(o.criado_em)}.</p></div><a class="botao vazado" href="${w}" target="_blank" rel="noopener">Falar com a equipe</a></header>
      ${o.situacao === 'perdido' ? '<p class="faixa">Este pedido foi encerrado. Fale com a equipe se quiser retomar.</p>' : `<ol class="passos-pedido">${PASSOS.map((p, i) => `<li class="${i < n ? 'feito' : i === n ? 'agora' : ''}" ${i === n ? 'aria-current="step"' : ''}>${p[1]}</li>`).join('')}</ol>`}
      ${o.vencida ? '<p class="faixa">A validade desta proposta terminou. Peça a atualização dos valores à equipe.</p>' : ''}
      ${o.mensagem && valores ? `<p class="recado">${esc(o.mensagem).replace(/\n/g, '<br>')}</p>` : ''}
      <ul class="pedido-itens">${o.itens.map(i => { const p = Loja.prod(i.produto), cor = p && p.cores.find(x => x.k === i.cor); return `<li><div class="pedido-foto">${cor ? peca(p, cor, { preguica: false }) : ''}</div><div><strong>${esc(i.nome)}</strong><small>Cód. ${esc(i.cod)}, ${esc(String(i.cor_nome).toLowerCase())}${i.kit ? `. ${esc(i.kit)}${i.caixa ? `, caixa ${esc(i.caixa)}` : ''}` : ''}</small>${i.nota ? `<small>${esc(i.nota)}</small>` : ''}</div><div class="pedido-valor"><span>${i.qtd.toLocaleString('pt-BR')} un.</span>${i.preco ? `<small>${D(i.preco)} cada</small><strong>${D(i.preco * i.qtd)}</strong>` : ''}</div></li>`; }).join('')}</ul>
      <div class="pedido-fim"><div>${o.observacao ? `<h2>Sua observação</h2><p>${esc(o.observacao).replace(/\n/g, '<br>')}</p>` : ''}<h2>Histórico</h2><ul class="historico">${o.historico.map(h => `<li><span>${hora(h.em)}</span> ${esc(h.texto)}</li>`).join('')}</ul><button type="button" class="botao vazado" id="repetir">Pedir de novo</button></div>
      ${valores ? `<div class="proposta"><h2>${o.situacao === 'proposta' ? 'Sua proposta' : 'Valores'}</h2><dl>${o.frete ? `<dt>Frete</dt><dd>${D(o.frete)}</dd>` : ''}${o.desconto > 0 ? `<dt>Desconto</dt><dd>${D(-o.desconto)}</dd>` : ''}<dt class="total">Total</dt><dd class="total">${D(o.total)}</dd>${o.prazo ? `<dt>Prazo</dt><dd>${esc(o.prazo)}</dd>` : ''}${o.pagamento ? `<dt>Pagamento</dt><dd>${esc(o.pagamento)}</dd>` : ''}${o.valida_ate ? `<dt>Válida até</dt><dd>${dia(o.valida_ate)}</dd>` : ''}</dl>
        ${aberta ? `<form id="aprovar"><label>Seu nome completo<input name="nome" autocomplete="name" maxlength="80" required></label><button class="botao grande">Aprovar proposta</button><p>A arte final ainda passa pela sua aprovação antes da produção.</p></form><details><summary>Pedir um ajuste</summary><form id="ajuste"><label>O que devemos mudar?<textarea name="texto" rows="4" maxlength="1500" required></textarea></label><button class="botao vazado">Enviar pedido de ajuste</button></form></details>` : ''}${o.aprovado_por && o.aprovado_em ? `<p class="aprovada">Aprovada por ${esc(o.aprovado_por)} em ${hora(o.aprovado_em)}.</p>` : ''}<p role="alert" class="lista-erro"></p></div>` : ''}</div></section>`;
    const responder = async (f, corpo) => { const b = $('button', f); b.disabled = true; try { desenhar(await Loja.api('acompanhar', { codigo: c, ...corpo })); scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { $('.proposta .lista-erro').textContent = e.message; b.disabled = false; } };
    $('#aprovar')?.addEventListener('submit', e => { e.preventDefault(); responder(e.target, { acao: 'aprovar', nome: e.target.nome.value }); });
    $('#ajuste')?.addEventListener('submit', e => { e.preventDefault(); responder(e.target, { acao: 'ajuste', texto: e.target.texto.value }); });
    $('#repetir').addEventListener('click', () => { const l = o.itens.filter(i => Loja.prod(i.produto)); if (!l.length) return; l.forEach(i => Orcamento.adicionar({ id: i.produto, cor: i.cor, qtd: i.qtd, ...(i.kit ? { kit: i.kit, caixa: i.caixa } : {}) })); Orcamento.abrir(); });
  }
  try {
    const o = await Loja.api(`acompanhar?c=${encodeURIComponent(c)}`);
    if (o.marca && o.marca.src) await Marca.mostrar(o.marca); else await Marca.iniciar(LOGO_40W);
    Ajuste.emprestar(Object.fromEntries(o.itens.filter(i => i.ajuste).map(i => [i.produto, i.ajuste]))); desenhar(o);
  } catch (e) { await Marca.iniciar(LOGO_40W); m.innerHTML = `<section class="simples"><h1>Não abrimos este pedido</h1><p>${esc(e.message)}</p><a class="botao" href="${esc(location.href)}">Tentar de novo</a></section>`; }
})();
