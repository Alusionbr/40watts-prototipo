(async () => {
  const V = await Loja.pronta; await Marca.iniciar(LOGO_40W);
  const PB = 'power-bank-10-000mah-com-lanterna-e-multissaidas-7', BONE = 'bone-poliester-aba-curva-com-tela';
  /* Cada vão da caixa aceita um tipo de peça */
  const VAOS = [
    { nome: 'garrafa', tom: '', opcoes: ['garrafa-termica-500ml-3', 'garrafa-inox-750ml-13', 'garrafa-termica-750ml-9', 'squeeze-inox-520ml', 'caneca-termica-12l-9', 'copo-inox-parede-dupla-470ml', 'copo-termico-520ml-3'] },
    { nome: 'peça principal', tom: '#0c0d0f', opcoes: ['caderneta-pu-11', 'caderneta-couro-sintetico-18', 'caderno-couche-com-pauta', 'bolsa-termica-7l-6', 'sacola-de-lona-e-cortica', 'mochila-saco-algodao-3'] },
    { nome: 'caneta', tom: '', opcoes: ['caneta-metal-211', 'caneta-metal-143', 'caneta-bambu-com-lanterna'] },
    { nome: 'caneca ou boné', tom: '', opcoes: ['caneca-parede-dupla-450ml', 'caneca-plastica-280ml', BONE, 'cuia-termica-inox-250ml', 'copo-inox-parede-dupla-470ml', 'copo-termico-520ml-3'] },
    { nome: 'extra', tom: '#0c0d0f', opcoes: [PB, 'chaveiro-plastico-6', 'kit-churrasco-5-pecas-13', 'cuia-termica-inox-250ml', BONE] }];
  const kits = V.kits.filter(k => k.itens.some(i => Loja.prod(i)));
  VAOS.forEach((v, i) => { v.opcoes = [...new Set([...v.opcoes, ...kits.map(k => k.itens[i]).filter(Boolean)])].filter(id => Loja.prod(id)); });
  const CAIXAS = { 'na cor da marca': 'var(--cor)', kraft: '#c69a6b', preta: '#232022', branca: '#fbf9f8' };
  let kit = kits.find(k => k.id === new URLSearchParams(location.search).get('kit')) || kits[0] || { id: '', nome: 'Kit personalizado', itens: [] };
  const abrirKit = () => VAOS.map((_, i) => Loja.prod(kit.itens[i]) ? kit.itens[i] : null);
  let itens = abrirKit(), vao = 0, vez = 0;
  const pausa = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : ms));
  /* Na caixa, prefere as cores com a peça recortada, sem o fundo da foto */
  const recortes = p => { const c = p.cores.filter(x => x.recorte); return c.length ? { ...p, cores: c } : p; };
  const corNoVao = (p, i) => Marca.corDo(recortes(p), VAOS[i].tom || null), qtd = () => Math.max(1, Math.round(+$('#qtd').value) || 1);
  $('#ocasioes').innerHTML = kits.map(k => `<label><input type="radio" name="ocasiao" value="${esc(k.id)}" ${k === kit ? 'checked' : ''}><span>${esc(k.ocasiao || k.nome)}</span></label>`).join('');
  function desenharCaixa(novo) {
    $('#caixa').innerHTML = itens.map((id, i) => { const p = id && Loja.prod(id); return `<button type="button" class="vao ${novo === i ? 'novo' : ''}" data-vao="${i}" aria-pressed="${i === vao}" aria-label="${p ? `${esc(p.nome)}. Trocar` : `Vão vazio. Escolher ${VAOS[i].nome}`}">${p ? peca(p, corNoVao(p, i), { preguica: false }) : '<b>Escolher</b>'}</button>`; }).join('');
    desenharTroca(); somar();
  }
  function desenharTroca() {
    const v = VAOS[vao], p = itens[vao] && Loja.prod(itens[vao]);
    $('#troca-titulo').textContent = p ? `Trocar ${p.nome[0].toLowerCase() + p.nome.slice(1)} por` : 'Escolha para este vão'; $('#ajustar').hidden = !p;
    $('#troca-lista').innerHTML = v.opcoes.map(id => { const x = Loja.prod(id); return `<li><button type="button" data-troca="${id}" aria-pressed="${id === itens[vao]}" aria-label="${esc(x.nome)}" title="${esc(x.nome)}">${peca(x, corNoVao(x, vao))}</button></li>`; }).join('') + `<li><button type="button" data-troca="" aria-pressed="${!itens[vao]}">Deixar vazio</button></li>`;
  }
  function somar() {
    const l = itens.filter(Boolean), n = l.length, q = qtd(), precos = l.map(i => Loja.precoPara(Loja.prod(i), q)), min = Math.max(1, ...l.map(i => Loja.prod(i).min));
    $('#soma').textContent = `${n} ${n === 1 ? 'item' : 'itens'} por kit, ${(n * q).toLocaleString('pt-BR')} peças${n && precos.every(Boolean) ? `. Estimativa de ${Loja.dinheiro(precos.reduce((a, b) => a + b, 0))} por kit, sem caixa e gravação` : ''}${q < min ? `. Mínimo de ${min} kits` : ''}`;
    $('.somar').disabled = !n;
  }
  function pintarCaixa() {
    const v = new FormData($('#montar')).get('caixa'), r = document.documentElement, hex = CAIXAS[v].startsWith('#') ? CAIXAS[v] : Marca.atual.cor;
    r.style.setProperty('--caixa', CAIXAS[v]); $('.tampa').classList.toggle('original', Marca.contrasta(hex));
    r.style.setProperty('--tampa-tinta', Marca.claridade(hex) > 64 ? (Marca.claridade(Marca.atual.cor) < 60 && v !== 'na cor da marca' ? Marca.atual.cor : '#35121f') : '#fff');
  }
  /* Fecha a tampa, troca o conteúdo e abre de novo */
  async function reabrir(mudar) {
    const eu = ++vez, c = $('#conjunto'); rotulo(false);
    if (!c.classList.contains('fechada')) { c.classList.add('fechada'); await pausa(600); } if (eu !== vez) return;
    mudar(); await Promise.all($$('#caixa img').map(i => i.decode().catch(() => {}))); await pausa(420); if (eu === vez) c.classList.remove('fechada');
  }
  function rotulo(f) { $('#ver-tampa').textContent = f ? 'Abrir a caixa' : 'Ver caixa fechada'; $('#ver-tampa').setAttribute('aria-pressed', f); }
  $('#ver-tampa').addEventListener('click', () => { vez++; rotulo($('#conjunto').classList.toggle('fechada')); });
  $('#caixa').addEventListener('click', e => { const b = e.target.closest('[data-vao]'); if (b) { vao = +b.dataset.vao; $$('.vao').forEach((x, i) => x.setAttribute('aria-pressed', i === vao)); desenharTroca(); } });
  $('#troca-lista').addEventListener('click', e => { const b = e.target.closest('[data-troca]'); if (!b) return; const rol = $('#troca-lista').scrollLeft; itens[vao] = b.dataset.troca || null; desenharCaixa(vao); $('#troca-lista').scrollLeft = rol; $(`#troca-lista [data-troca="${b.dataset.troca}"]`).focus({ preventScroll: true }); });
  $('#montar').addEventListener('change', e => {
    if (e.target.name === 'ocasiao') { kit = kits.find(k => k.id === e.target.value); if (innerWidth <= 1000) scrollTo({ top: 0 }); reabrir(() => { itens = abrirKit(); vao = 0; desenharCaixa(); }); }
    if (e.target.name === 'caixa') pintarCaixa(); if (e.target.id === 'qtd') { e.target.value = qtd(); somar(); }
  });
  $('#qtd').addEventListener('input', somar);
  $$('[data-soma]').forEach(b => b.addEventListener('click', () => { $('#qtd').value = Math.max(1, qtd() + +b.dataset.soma); somar(); }));
  $('#montar').addEventListener('submit', e => {
    e.preventDefault(); const caixa = new FormData($('#montar')).get('caixa'), l = itens.map((id, i) => id && { id, cor: corNoVao(Loja.prod(id), i).k, qtd: qtd(), kit: kit.nome, caixa }).filter(Boolean); if (!l.length) return;
    Orcamento.adicionar(...l); Loja.medir('kit');
  });
  const editor = $('#editor'); let alca = null;
  $('#ajustar').addEventListener('click', () => {
    const p = Loja.prod(itens[vao]); if (alca) alca.soltar();
    editor.innerHTML = `<div class="editor-corpo"><div class="editor-palco">${peca(p, corNoVao(p, vao), { alt: `${p.nome} com a sua marca`, preguica: false, grande: true })}</div><div class="editor-dados"><h2 id="editor-nome">${esc(p.nome)}</h2>${Ajuste.controles(p.id)}<button type="button" class="botao">Pronto</button></div></div>`;
    alca = Ajuste.ligar($('.editor-palco', editor), editor, p.id); editor.showModal(); alca.mostrar();
  });
  editor.addEventListener('click', e => { if (e.target === editor || e.target.closest('.botao')) editor.close(); });
  $('#conjunto').classList.add('fechada');
  montarProvador($('#provador'), () => { if (innerWidth <= 1000) scrollTo({ top: 0 }); });
  Marca.aoMudar(() => reabrir(() => { pintarCaixa(); desenharCaixa(); }));
})();
