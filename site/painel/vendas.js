/* Início, orçamentos, tarefas e clientes */
(() => {
  const { telas, ler, mudar, avisar, fazer, janela, confirmar } = Painel;
  const SIT = { novo: 'Novo', atendimento: 'Em atendimento', proposta: 'Proposta enviada', aprovado: 'Aprovado', producao: 'Em produção', entregue: 'Entregue', perdido: 'Encerrado' };
  const chip = s => `<span class="chip s-${esc(s)}">${SIT[s] || esc(s)}</span>`, quem = o => esc(o.empresa || o.nome || 'Cliente removido');

  /* ---------- Início ---------- */
  telas.inicio = async el => {
    const d = await ler('inicio'); Painel.marcar('orcamentos', d.novos); Painel.marcar('tarefas', d.tarefas);
    const dias = []; for (let i = 29; i >= 0; i--) { const x = new Date(Date.now() - i * 864e5).toLocaleDateString('en-CA'); dias.push({ dia: x, visitas: 0, marcas: 0, ...d.visitas.find(v => v.dia === x) }); }
    const max = Math.max(4, ...dias.map(x => x.visitas || 0)), total = dias.reduce((a, x) => a + (x.visitas || 0), 0), marcas = dias.reduce((a, x) => a + (x.marcas || 0), 0), xbz = d.fornecedores.find(f => !f.com_acesso && f.id === 'xbz');
    const sinais = [d.novos && [`#/orcamentos/novo`, plural(d.novos, 'pedido novo para atender', 'pedidos novos para atender')], d.tarefas && ['#/tarefas', plural(d.tarefas, 'tarefa pendente', 'tarefas pendentes')], d.estoque.esgotados && ['#/produtos/esgotados', plural(d.estoque.esgotados, 'produto pausado por falta de estoque', 'produtos pausados por falta de estoque')], d.estoque.revisar && ['#/produtos/revisar', plural(d.estoque.revisar, 'produto novo do fornecedor para revisar', 'produtos novos do fornecedor para revisar')], ...d.fornecedores.filter(f => f.ultima_situacao === 'erro').map(f => ['#/fornecedores', `A última leitura de ${f.nome} falhou`]), Painel.dono && xbz && ['#/fornecedores', 'Ligue o estoque da XBZ com CNPJ e token']].filter(Boolean);
    el.innerHTML = `<h1>Olá, ${esc(Painel.eu.nome.split(' ')[0])}</h1>
      ${sinais.length ? `<ul class="sinais">${sinais.map(([u, t]) => `<li><a href="${u}">${esc(t)}</a></li>`).join('')}</ul>` : '<p class="calmo">Nada esperando por você agora.</p>'}
      <section class="numeros"><a href="#/orcamentos/novo"><b>${num(d.novos + d.atendimento)}</b>para responder</a><a href="#/orcamentos/proposta"><b>${num(d.propostas)}</b>${d.valor_aberto ? `com o cliente, ${reais(d.valor_aberto)}` : 'propostas com o cliente'}</a><a href="#/orcamentos/producao"><b>${num(d.producao)}</b>aprovados ou em produção</a><a href="#/orcamentos"><b>${reais(d.valor30)}</b>aprovados em 30 dias</a></section>
      <div class="duas"><section><h2>Últimos pedidos</h2>${d.recentes.length ? `<ul class="linhas">${d.recentes.map(o => `<li><a href="#/orcamentos/ver/${o.id}"><span><strong>${quem(o)}</strong><small>Nº ${o.numero}, ${hora(o.criado_em)}</small></span>${chip(o.situacao)}</a></li>`).join('')}</ul>` : '<p class="nada">Os pedidos feitos no site aparecem aqui.</p>'}</section>
      <section><h2>Visitas ao site em 30 dias</h2><p><strong>${plural(total, 'visita', 'visitas')}</strong>, ${plural(marcas, 'pessoa testou', 'pessoas testaram')} a própria marca e ${plural(d.pedidos30, 'pedido chegou', 'pedidos chegaram')}.</p>
        <div class="grafico" role="img" aria-label="Visitas por dia. Total de ${total} em 30 dias.">${dias.map(x => `<i style="--v:${(x.visitas || 0) / max}" title="${dia(x.dia)}: ${plural(x.visitas || 0, 'visita', 'visitas')}"></i>`).join('')}</div><p class="escala"><span>${dia(dias[0].dia)}</span><span>${dia(dias[29].dia)}</span></p></section>
      <section><h2>Produtos mais procurados</h2>${d.procurados.length ? `<table><thead><tr><th>Produto</th><th>Vistos</th><th>Na lista</th></tr></thead><tbody>${d.procurados.map(p => `<tr><td><a href="#/produtos/ver/${encodeURIComponent(p.id)}">${esc(p.nome)}</a></td><td>${num(p.vistos)}</td><td>${num(p.lista)}</td></tr>`).join('')}</tbody></table>` : '<p class="nada">Assim que o site receber visitas, você vê aqui o que as pessoas procuram.</p>'}</section>
      <section><h2>Buscaram e não acharam</h2>${d.vazias.length ? `<ul class="linhas">${d.vazias.map(v => `<li><span>${esc(v.ref)}</span><small>${plural(v.n, 'vez', 'vezes')}</small></li>`).join('')}</ul>` : '<p class="nada">Buscas sem resultado aparecem aqui. São boas pistas do que incluir no catálogo.</p>'}</section></div>
      ${window.Notification && Notification.permission === 'default' ? '<p class="rodape-tela">Quer saber na hora quando chegar um pedido? Deixe o painel aberto em uma aba. <button type="button" class="link" id="notificar">Avisar neste aparelho</button></p>' : ''}${d.publicacao?.em ? `<p class="rodape-tela">Site atualizado em ${hora(d.publicacao.em)}, com ${num(d.publicacao.produtos)} produtos. <button type="button" class="link" id="publicar">Atualizar agora</button></p>` : ''}`;
    $('#notificar', el)?.addEventListener('click', async e => { const r = await Notification.requestPermission(); avisar(r === 'granted' ? 'Pronto. Pedidos novos avisam neste aparelho.' : 'O navegador não liberou o aviso. Você pode mudar isso nas permissões do site.', r !== 'granted'); if (r !== 'default') e.target.parentNode.remove(); });
    $('#publicar', el)?.addEventListener('click', e => fazer(e.target, () => mudar('publicar'), 'Site atualizado.'));
  };

  /* ---------- Orçamentos ---------- */
  telas.orcamentos = async (el, [filtro = 'abertos', id]) => {
    if (filtro === 'ver') return orcamento(el, id);
    const FILTROS = [['abertos', 'Em andamento'], ...Object.entries(SIT), ['todos', 'Todos']];
    el.innerHTML = `<div class="topo-tela"><h1>Orçamentos</h1><div class="acoes"><input type="search" id="busca" placeholder="Nome, empresa ou número" aria-label="Buscar orçamento"><button type="button" id="novo">Novo orçamento</button></div></div><nav class="abas" aria-label="Situação">${FILTROS.map(([v, n]) => `<a href="#/orcamentos/${v}" ${v === filtro ? 'aria-current="true"' : ''}>${n}</a>`).join('')}</nav><div id="lista"></div>`;
    let pag = 0, l = [];
    const cartao = o => `<a class="cartao" href="#/orcamentos/ver/${o.id}"><strong>${quem(o)}</strong><small>Nº ${o.numero}, ${plural(o.itens, 'item', 'itens')}, ${dia(o.criado_em)}</small>${o.total ? `<b>${reais(o.total)}</b>` : ''}${o.data_evento ? `<small>Precisa até ${dia(o.data_evento)}</small>` : ''}${o.responsavel ? `<small>Com ${esc(o.responsavel)}</small>` : ''}</a>`;
    async function buscar(mais) {
      pag = mais ? pag + 1 : 0; const b = $('#busca', el).value.trim(), r = await ler(`orcamentos?situacao=${filtro === 'todos' ? '' : filtro}&busca=${encodeURIComponent(b)}&pagina=${pag}`);
      l = mais ? l.concat(r) : r; const quadro = filtro === 'abertos' && !b && l.length;
      $('#lista', el).innerHTML = !l.length ? vazio(b ? 'Nada encontrado' : 'Nenhum pedido por aqui', b ? 'Confira o nome ou o número do orçamento.' : 'Quando alguém pedir um orçamento no site, ele aparece aqui.')
        : (quadro ? `<div class="quadro">${['novo', 'atendimento', 'proposta', 'aprovado', 'producao'].map(s => { const g = l.filter(o => o.situacao === s); return `<section><h2>${SIT[s]} <span>${g.length || ''}</span></h2>${g.map(cartao).join('') || '<p class="nada">Nenhum</p>'}</section>`; }).join('')}</div>`
          : `<ul class="linhas grandes">${l.map(o => `<li><a href="#/orcamentos/ver/${o.id}"><span><strong>${quem(o)}</strong><small>Nº ${o.numero}, ${plural(o.itens, 'item', 'itens')}, ${dia(o.criado_em)}</small></span><b>${reais(o.total)}</b>${chip(o.situacao)}</a></li>`).join('')}</ul>`) + (r.length === 60 ? '<button type="button" class="claro" id="mais">Mostrar mais</button>' : '');
      $('#mais', el)?.addEventListener('click', e => fazer(e.target, () => buscar(true)));
    }
    $('#novo', el).addEventListener('click', () => {
      const j = janela(`<form><h2>Novo orçamento</h2><p>Para pedidos que chegaram por telefone, WhatsApp ou balcão. Se o contato já for cliente, o pedido entra na ficha dele.</p><div class="grade2">${campo('Nome', 'nome', '', { extra: 'required maxlength="80"' })}${campo('Empresa', 'empresa', '', { extra: 'maxlength="100"' })}${campo('WhatsApp', 'telefone', '', { tipo: 'tel', extra: 'placeholder="(11) 98888-7777"' })}${campo('E-mail', 'email', '', { tipo: 'email' })}</div><div class="acoes"><button type="button" class="claro" data-fechar>Cancelar</button><button>Abrir orçamento</button></div></form>`);
      $('form', j).addEventListener('submit', async e => { e.preventDefault(); const r = await fazer(e.submitter, () => mudar('orcamento-novo', lerCampos(j))); if (r) { j.close(); location.hash = `#/orcamentos/ver/${r.id}`; } });
    });
    let t; $('#busca', el).addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => fazer(null, () => buscar()), 300); }); await buscar();
  };

  async function orcamento(el, id) {
    let o = await ler(`orcamento?id=${encodeURIComponent(id)}`);
    /* Uma linha da tabela: item do pedido, produto do catálogo recém-incluído ou item avulso */
    const linha = (i, e, marca, aberto) => `<tr data-item ${marca}><td><input name="nome" value="${esc(i.nome)}" aria-label="Nome do item" ${aberto ? '' : 'disabled'}><small>${i.cod ? `Cód. ${esc(i.cod)}, ${esc(i.cor_nome)}` : 'Item avulso'}${i.kit ? `, ${esc(i.kit)}${i.caixa ? ` em caixa ${esc(i.caixa)}` : ''}` : ''}${e && e.estoque !== null ? `. <span class="${e.estoque < i.qtd ? 'falta' : ''}">${num(e.estoque)} no fornecedor em ${hora(e.estoque_em)}</span>` : ''}${e && e.custo ? `. Custo ${reais(e.custo)}` : ''}</small>${descreverLogo(i.ajuste) ? `<small><strong>Logo:</strong> ${esc(descreverLogo(i.ajuste))}</small>` : ''}<input name="nota" value="${esc(i.nota || '')}" placeholder="Observação para o cliente: gravação, prazo, cor" aria-label="Observação do item" ${aberto ? '' : 'disabled'}></td>
          <td data-t="Quantidade"><input name="qtd" type="number" min="1" value="${i.qtd}" aria-label="Quantidade" ${aberto ? '' : 'disabled'}></td><td data-t="Preço unitário"><input name="preco" inputmode="decimal" value="${valor2(i.preco)}" placeholder="${e && e.preco ? valor2(e.preco) : '0,00'}" aria-label="Preço unitário" ${aberto ? '' : 'disabled'}>${aberto && e && e.preco && !i.preco ? `<button type="button" class="link" data-usar="${e.preco}">Usar ${reais(e.preco)}</button>` : ''}</td><td data-t="Total" class="soma"></td><td>${aberto ? `<button type="button" class="x" data-fora aria-label="Tirar ${esc(i.nome)}">&times;</button>` : ''}</td></tr>`;
    const desenhar = () => {
      Painel.limpo(); const aberto = ['novo', 'atendimento', 'proposta'].includes(o.situacao), est = i => o.estoque.find(e => e.produto === i.produto && e.k === i.cor);
      const passos = { novo: ['atendimento', 'Começar atendimento'], aprovado: ['producao', 'Iniciar produção'], producao: ['entregue', 'Marcar como entregue'], perdido: ['atendimento', 'Reabrir'] }[o.situacao];
      el.innerHTML = `<a class="voltar" href="#/orcamentos">Orçamentos</a><div class="topo-tela"><div><h1>Nº ${o.numero}, ${quem(o)}</h1><p>${chip(o.situacao)} Recebido em ${hora(o.criado_em)}${o.data_evento ? `. Precisa até <strong>${dia(o.data_evento)}</strong>` : ''}${o.motivo_perda ? `. Motivo: ${esc(o.motivo_perda)}` : ''}</p></div>
        <div class="acoes">${passos ? `<button type="button" data-sit="${passos[0]}">${passos[1]}</button>` : ''}<label class="mudar">Mudar situação <select id="mudar"><option value="">Escolher</option>${Object.entries(SIT).filter(([s]) => s !== o.situacao).map(([s, n]) => `<option value="${s}">${n}</option>`).join('')}</select></label></div></div>
      ${(l => l.length ? `<ul class="tarefas">${l.map(cartaoTarefa).join('')}</ul>` : '')(o.tarefas.filter(t => !/^Novo orçamento/.test(t.titulo)))}
      <div class="orcamento"><form id="proposta"><h2>Itens e valores</h2>${aberto ? '' : `<p class="nota">${o.aprovado_em ? `Aprovado por ${esc(o.aprovado_por || 'cliente')} em ${hora(o.aprovado_em)}. ` : ''}Para mudar valores, volte a situação para Em atendimento.</p>`}
        <table class="itens"><thead><tr><th>Item</th><th>Quantidade</th><th>Preço unitário</th><th>Total</th><th></th></tr></thead><tbody>${o.itens.map((i, n) => linha(i, est(i), `data-n="${n}"`, aberto)).join('')}</tbody></table>${aberto ? '<p><button type="button" class="claro" id="incluir">Adicionar item</button></p>' : ''}
        <div class="grade2">${campo('Frete', 'frete', valor2(o.frete || ''), { extra: `inputmode="decimal" placeholder="0,00" ${aberto ? '' : 'disabled'}` })}${campo('Desconto em reais', 'desconto', valor2(o.desconto || ''), { extra: `inputmode="decimal" placeholder="0,00" ${aberto ? '' : 'disabled'}` })}</div><p class="total">Total <strong id="total"></strong></p>
        <h2>Condições</h2><div class="grade2">${campo('Prazo de entrega', 'prazo', o.prazo, { extra: 'maxlength="200"' })}${campo('Pagamento', 'pagamento', o.pagamento, { extra: 'maxlength="300"' })}${campo('Válida até', 'valida_ate', o.valida_ate || '', { tipo: 'date' })}</div>${campo('Mensagem na proposta', 'mensagem', o.mensagem, { linhas: 3 })}${campo('Anotações da equipe', 'notas', o.notas, { linhas: 3, dica: 'O cliente não vê' })}
        <div class="acoes fim"><button class="claro">Salvar</button>${aberto ? `<button type="button" id="enviar">${o.situacao === 'proposta' ? 'Salvar e reenviar proposta' : 'Salvar e enviar proposta'}</button>` : ''}</div></form>
      <aside><section><h2>Cliente</h2><p><strong>${esc(o.nome || 'Dados apagados')}</strong>${o.empresa ? `<br>${esc(o.empresa)}` : ''}${o.telefone ? `<br>${esc(fone(o.telefone))}` : ''}${o.email ? `<br><a href="mailto:${esc(o.email)}">${esc(o.email)}</a>` : ''}</p><div class="acoes">${o.telefone ? `<a class="botao" href="${zap(o.telefone)}" target="_blank" rel="noopener">Abrir WhatsApp</a>` : ''}<button type="button" class="claro" id="link">Copiar link do pedido</button></div>${o.observacao ? `<h3>Observação do cliente</h3><p>${esc(o.observacao).replace(/\n/g, '<br>')}</p>` : ''}</section>
        ${o.marca && o.marca.src ? `<section><h2>Marca enviada</h2><div class="logo-cliente"><img src="${esc(o.marca.src)}" alt="Logo enviada pelo cliente"></div><p><i class="amostra" style="background:${esc(o.marca.cor)}"></i> Cor da marca ${esc(o.marca.cor)}</p><div class="acoes"><a class="botao claro" download="logo-pedido-${o.numero}.png" href="${esc(o.marca.src)}">Baixar logo</a><a class="link" href="${esc(o.link || '')}" target="_blank" rel="noopener">Ver a logo aplicada</a></div></section>` : ''}
        <section><h2>Histórico</h2><form id="nota"><textarea name="texto" rows="2" placeholder="Escreva uma anotação" aria-label="Anotação" required></textarea><label class="marcar"><input type="checkbox" name="publico"> Mostrar ao cliente</label><button class="claro">Anotar</button></form><ul class="historico">${passado(o)}</ul></section>
        ${o.outros.length ? `<section><h2>Outros pedidos deste cliente</h2><ul class="linhas">${o.outros.map(x => `<li><a href="#/orcamentos/ver/${x.id}"><span><strong>Nº ${x.numero}</strong><small>${dia(x.criado_em)}</small></span>${chip(x.situacao)}</a></li>`).join('')}</ul></section>` : ''}</aside></div>`;
      somar(); Painel.vigiar($('#proposta', el));
    };
    const passado = x => x.historico.map(h => `<li><p>${esc(h.texto).replace(/\n/g, '<br>')}</p><small>${esc(h.quem || 'Site')}, ${hora(h.em)}${h.publico ? ', visível ao cliente' : ''}</small></li>`).join('');
    /* Atualiza só o histórico, para não perder valores que ainda não foram salvos */
    const historico = x => { $('.historico', el).innerHTML = passado(x); };
    function incluir() {
      const j = janela(`<h2>Adicionar item</h2><label class="campo">Buscar no catálogo<input type="search" id="achar" placeholder="Nome ou código" autocomplete="off"></label><div id="achados"></div><form id="avulso"><h3>Item fora do catálogo</h3><p>Gravação extra, caixa, frete especial ou produto de outro fornecedor.</p>${campo('Nome do item', 'nome', '', { extra: 'required maxlength="160"' })}<div class="acoes"><button type="button" class="claro" data-fechar>Fechar</button><button>Adicionar item avulso</button></div></form>`);
      const por = (i, e, marca) => { $('.itens tbody', el).insertAdjacentHTML('beforeend', linha({ qtd: 1, ...i }, e, marca, true)); j.close(); $('#proposta', el).dispatchEvent(new Event('input', { bubbles: true })); $('.itens tbody tr:last-child [name=qtd]', el).select(); };
      let t, vez = 0;
      $('#achar', j).addEventListener('input', e => { clearTimeout(t); t = setTimeout(async () => {
        const b = e.target.value.trim(), n = ++vez; if (b.length < 2) { $('#achados', j).innerHTML = ''; return; }
        const r = await fazer(null, () => ler(`produtos?busca=${encodeURIComponent(b)}`)); if (!r || n !== vez) return;
        $('#achados', j).innerHTML = r.produtos.length ? `<ul class="linhas achados">${r.produtos.slice(0, 12).map(p => `<li><button type="button" data-p="${esc(p.id)}">${p.img ? `<img src="${esc(miniatura(p.img))}" alt="" width="44" height="44" loading="lazy">` : ''}<span><strong>${esc(p.nome)}</strong><small>Cód. ${esc(p.cod)}</small></span></button></li>`).join('')}</ul>` : '<p class="nada">Nenhum produto com esse nome ou código.</p>'; }, 300); });
      $('#achados', j).addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.p) { const p = await fazer(b, () => ler(`produto?id=${encodeURIComponent(b.dataset.p)}`)); if (!p) return; j.produto = p; $('#achados', j).innerHTML = `<h3>${esc(p.nome)}: escolha a cor</h3><div class="acoes cores-item">${p.cores.map((c, n) => `<button type="button" class="claro" data-c="${n}"><i class="amostra" style="background:${esc(c.hex)}"></i> ${esc(c.nome)}</button>`).join('')}</div>`; }
        if (b.dataset.c) { const p = j.produto, c = p.cores[+b.dataset.c]; por({ nome: p.nome, cod: p.cod, cor_nome: c.nome, qtd: p.minimo || 1 }, { estoque: c.estoque, estoque_em: c.estoque_em, custo: p.custo, preco: p.preco_final }, `data-produto="${esc(p.id)}" data-cor="${esc(c.k)}"`); }
      });
      $('#avulso', j).addEventListener('submit', e => { e.preventDefault(); por({ nome: e.target.nome.value }, null, ''); }); $('#achar', j).focus();
    }
    const somar = () => { let t = 0; $$('tbody tr[data-item]', el).forEach(r => { const s = (numero($('[name=preco]', r).value) || 0) * ($('[name=qtd]', r).value || 0); t += s; $('.soma', r).textContent = s ? reais(s) : ''; }); t += (numero($('[name=frete]', el).value) || 0) - (numero($('[name=desconto]', el).value) || 0); $('#total', el).textContent = reais(Math.max(0, t)); };
    const dados = () => {
      const f = $('#proposta', el), d = { id: o.id, versao: o.atualizado_em }; ['prazo', 'pagamento', 'valida_ate', 'mensagem', 'notas'].forEach(k => { d[k] = f.elements[k].value; });
      if (['novo', 'atendimento', 'proposta'].includes(o.situacao)) { d.itens = $$('tr[data-item]', f).map(r => ({ ...(r.dataset.n ? { n: +r.dataset.n } : r.dataset.produto ? { produto: r.dataset.produto, cor: r.dataset.cor } : {}), nome: $('[name=nome]', r).value, qtd: $('[name=qtd]', r).value, preco: numero($('[name=preco]', r).value), nota: $('[name=nota]', r).value })); d.frete = numero(f.elements.frete.value); d.desconto = numero(f.elements.desconto.value);
        if ([d.frete, d.desconto, ...d.itens.map(i => i.preco)].some(Number.isNaN)) throw new Error('Confira os valores: use números, como 12,50.'); }
      return d;
    };
    async function situacao(s, b) {
      let motivo = '';
      if (s === 'perdido') { const j = janela(`<form method="dialog"><h2>Encerrar o orçamento</h2>${campo('Por que não fechou?', 'motivo', '', { dica: 'Ajuda a entender o que melhorar', extra: 'maxlength="300" autofocus' })}<div class="acoes"><button value="nao" class="claro" formnovalidate>Cancelar</button><button value="sim">Encerrar</button></div></form>`, 'pequena'); j.returnValue = 'nao'; await new Promise(r => j.addEventListener('close', r, { once: true })); if (j.returnValue !== 'sim') return; motivo = $('[name=motivo]', j).value; }
      const antes = o, r = await fazer(b, async () => { if (s === 'proposta') { if (!$('tr[data-item]', el)) throw new Error('Adicione ao menos um item antes de enviar a proposta.'); o = await mudar('orcamento', dados()); } return mudar('situacao', { id: o.id, situacao: s, motivo }); }, s === 'proposta' ? 'Proposta pronta. Envie a mensagem ao cliente pelo WhatsApp.' : 'Situação atualizada.');
      if (r) { o = r; desenhar(); Painel.contar(); scrollTo({ top: 0 }); } else if (o !== antes) desenhar(); else $('#mudar', el).value = '';
    }
    el.addEventListener('input', somar);
    el.addEventListener('change', e => { if (e.target.id === 'mudar' && e.target.value) situacao(e.target.value, null); });
    el.addEventListener('submit', async e => { e.preventDefault(); const b = e.submitter;
      if (e.target.id === 'proposta') { const r = await fazer(b, () => mudar('orcamento', dados()), 'Orçamento salvo.'); if (r) { o = r; desenhar(); } }
      if (e.target.id === 'nota') { const f = e.target; const r = await fazer(b, async () => { await mudar('nota', { id: o.id, texto: f.texto.value, publico: f.publico.checked }); return ler(`orcamento?id=${o.id}`); }, 'Anotado.'); if (r) { f.reset(); historico(r); } } });
    el.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.sit) situacao(b.dataset.sit, b); if (b.id === 'enviar') situacao('proposta', b);
      if (b.dataset.usar) { $('[name=preco]', b.parentNode).value = virgula(Number(b.dataset.usar).toFixed(2)); b.remove(); $('#proposta', el).dispatchEvent(new Event('input', { bubbles: true })); }
      if ('fora' in b.dataset) { b.closest('tr').remove(); $('#proposta', el).dispatchEvent(new Event('input', { bubbles: true })); }
      if (b.id === 'incluir') incluir(); if (b.id === 'link') copiar(o.link || ''); });
    ligarTarefas(el, async li => { li.remove(); historico(await ler(`orcamento?id=${o.id}`)); }); desenhar();
  }

  /* ---------- Tarefas ---------- */
  function cartaoTarefa(t) {
    const w = t.canal === 'whatsapp' && t.para;
    return `<li class="tarefa" data-tarefa="${t.id}"><div><h3>${esc(t.titulo)}</h3>${t.mensagem ? (w ? `<textarea rows="4" aria-label="Mensagem">${esc(t.mensagem)}</textarea>` : `<p>${esc(t.mensagem).replace(/\n/g, '<br>')}</p>`) : ''}${t.erro ? `<p class="falta">${esc(t.erro)}</p>` : ''}<small>${t.criado_em ? hora(t.criado_em) : ''}${t.numero ? ` <a href="#/orcamentos/ver/${t.orcamento}">Ver orçamento nº ${t.numero}</a>` : ''}</small></div>
      <div class="acoes">${w ? `<button type="button" data-zap="${esc(t.para)}">Enviar no WhatsApp</button>` : ''}${t.situacao === 'falhou' ? '<button type="button" data-feito="pendente">Tentar de novo</button>' : ''}<button type="button" class="claro" data-feito="feita">Marcar como feita</button><button type="button" class="link" data-feito="dispensada">Dispensar</button></div></li>`;
  }
  function ligarTarefas(el, depois) {
    el.addEventListener('click', async e => {
      const b = e.target.closest('[data-zap],[data-feito]'), li = b && b.closest('[data-tarefa]'); if (!li) return;
      if (b.dataset.zap) open(zap(b.dataset.zap, $('textarea', li)?.value || ''), '_blank', 'noopener');
      if (await fazer(b, () => mudar('tarefa', { id: li.dataset.tarefa, situacao: b.dataset.feito || 'feita' }), b.dataset.zap ? 'WhatsApp aberto e tarefa concluída.' : 'Tarefa atualizada.')) { Painel.contar(); depois(li); }
    });
  }
  telas.tarefas = async (el, [aba]) => {
    const feitas = aba === 'feitas', l = await ler('tarefas' + (feitas ? '?feitas=1' : ''));
    const FEZ = { feita: 'Feita', enviada: 'Enviada', dispensada: 'Dispensada', enviando: 'Enviando' };
    const tela = () => $$('.tarefa', el).length;
    el.innerHTML = `<h1>Tarefas</h1><p class="guia-linha">As automações preparam as mensagens. Confira o texto, toque em enviar e o WhatsApp abre com tudo pronto.</p><nav class="abas"><a href="#/tarefas" ${feitas ? '' : 'aria-current="true"'}>Para fazer</a><a href="#/tarefas/feitas" ${feitas ? 'aria-current="true"' : ''}>Concluídas</a></nav>
      ${!l.length ? vazio(feitas ? 'Nada concluído ainda' : 'Tudo em dia', feitas ? 'As tarefas concluídas ficam registradas aqui.' : 'Novos pedidos, propostas paradas e avisos de estoque aparecem nesta tela.') : feitas ? `<ul class="linhas grandes">${l.map(t => `<li><span><strong>${esc(t.titulo)}</strong><small>${hora(t.resolvido_em)}</small></span><small>${FEZ[t.situacao] || esc(t.situacao)}</small></li>`).join('')}</ul>` : `<ul class="tarefas">${l.map(cartaoTarefa).join('')}</ul>`}`;
    ligarTarefas(el, li => { li.remove(); if (!tela()) Painel.navegar(); });
  };

  /* ---------- Clientes ---------- */
  telas.clientes = async el => {
    let l = [], pag = 0;
    el.innerHTML = `<div class="topo-tela"><h1>Clientes</h1><div class="acoes"><input type="search" id="busca" placeholder="Nome, empresa, e-mail ou telefone" aria-label="Buscar cliente"><button type="button" class="claro" id="baixar">Baixar planilha</button></div></div><div id="lista"></div>`;
    async function buscar(mais) {
      pag = mais ? pag + 1 : 0; const r = await ler(`clientes?busca=${encodeURIComponent($('#busca', el).value.trim())}&pagina=${pag}`); l = mais ? l.concat(r) : r;
      $('#lista', el).innerHTML = l.length ? `<table class="tabela"><thead><tr><th>Cliente</th><th>Contato</th><th>Pedidos</th><th>Aprovado</th><th>Último pedido</th><th></th></tr></thead><tbody>${l.map(c => `<tr><td><strong>${esc(c.empresa || c.nome)}</strong><small>${c.empresa ? esc(c.nome) : ''}${c.aceita_novidades ? ' Aceita novidades' : ''}</small></td><td data-t="Contato">${esc(fone(c.telefone))}<small>${esc(c.email)}</small></td><td data-t="Pedidos">${c.pedidos}</td><td data-t="Aprovado">${c.comprado ? reais(c.comprado) : ''}</td><td data-t="Último pedido">${dia(c.ultimo)}</td><td><button type="button" class="claro" data-abrir="${c.id}">Editar</button></td></tr>`).join('')}</tbody></table>${r.length === 100 ? '<button type="button" class="claro" id="mais">Mostrar mais</button>' : ''}` : vazio('Nenhum cliente encontrado', 'Quem pede orçamento no site entra aqui sozinho.');
    }
    let t; $('#busca', el).addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => fazer(null, () => buscar()), 300); });
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; if (b.id === 'mais') fazer(b, () => buscar(true));
      /* O apóstrofo impede que a planilha execute um texto como fórmula */
      if (b.id === 'baixar') fazer(b, async () => { const todos = await ler(`clientes?tudo=1&busca=${encodeURIComponent($('#busca', el).value.trim())}`), q = v => `"${String(v ?? '').replace(/^[=+\-@\t]/, "'$&").replace(/"/g, '""')}"`, csv = '\ufeff' + [['Nome', 'Empresa', 'Telefone', 'E-mail', 'Aceita novidades', 'Pedidos', 'Aprovado', 'Último pedido'], ...todos.map(c => [c.nome, c.empresa, c.telefone, c.email, c.aceita_novidades ? 'sim' : 'não', c.pedidos, virgula(c.comprado), dia(c.ultimo)])].map(r => r.map(q).join(';')).join('\r\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'clientes-40watts.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
      if (b.dataset.abrir) { const c = l.find(x => x.id == b.dataset.abrir), j = janela(`<form><h2>${esc(c.empresa || c.nome)}</h2><div class="grade2">${campo('Nome', 'nome', c.nome, { extra: 'required' })}${campo('Empresa', 'empresa', c.empresa)}${campo('WhatsApp', 'telefone', fone(c.telefone))}${campo('E-mail', 'email', c.email, { tipo: 'email' })}</div>${campo('Anotações', 'notas', c.notas, { linhas: 4 })}<div class="acoes">${Painel.dono ? '<button type="button" class="link perigo-texto" data-apagar>Apagar dados do cliente</button>' : ''}<button type="button" class="claro" data-fechar>Cancelar</button><button>Salvar</button></div></form>`);
        $('form', j).addEventListener('submit', async x => { x.preventDefault(); if (await fazer(x.submitter, () => mudar('cliente', { id: c.id, ...lerCampos(j) }), 'Cliente salvo.')) { j.close(); buscar(); } });
        $('[data-apagar]', j)?.addEventListener('click', async () => { if (await confirmar('Apagar os dados deste cliente?', 'Nome, contatos, logo e anotações somem para sempre. Os valores dos pedidos ficam, sem identificação.', 'Apagar dados')) if (await fazer(null, () => mudar('cliente-apagar', { id: c.id }), 'Dados apagados.')) buscar(); }); }
    });
    await buscar();
  };
})();
