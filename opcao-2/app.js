(function () {
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const PB = 'power-bank-10-000mah-com-lanterna-e-multissaidas-7';
  const BONE = 'bone-poliester-aba-curva-com-tela';

  /* Cada caixa tem cinco vãos. "opcoes" é o que cabe em cada um. */
  const VAOS = [
    { nome: 'garrafa', tom: 'marca', opcoes: ['garrafa-termica-500ml-3', 'garrafa-inox-750ml-13', 'garrafa-termica-750ml-9', 'squeeze-inox-520ml', 'caneca-termica-12l-9', 'copo-inox-parede-dupla-470ml'] },
    { nome: 'peça principal', tom: 'preto', opcoes: ['caderneta-pu-11', 'caderneta-couro-sintetico-18', 'caderno-couche-com-pauta', 'bolsa-termica-7l-6', 'sacola-de-lona-e-cortica', 'mochila-saco-algodao-3'] },
    { nome: 'caneta', tom: 'marca', opcoes: ['caneta-metal-211', 'caneta-metal-143', 'caneta-bambu-com-lanterna'] },
    { nome: 'caneca ou boné', tom: 'marca', opcoes: ['caneca-parede-dupla-450ml', 'caneca-plastica-280ml', BONE, 'cuia-termica-inox-250ml', 'copo-inox-parede-dupla-470ml', 'copo-termico-520ml-3'] },
    { nome: 'extra', tom: 'preto', opcoes: [PB, 'chaveiro-plastico-6', 'kit-churrasco-5-pecas-13', 'cuia-termica-inox-250ml', BONE] }
  ];
  const KITS = {
    'boas-vindas': { nome: 'Kit boas-vindas', itens: ['garrafa-termica-500ml-3', 'caderneta-pu-11', 'caneta-metal-211', 'caneca-parede-dupla-450ml', PB] },
    clientes: { nome: 'Kit clientes', itens: ['garrafa-inox-750ml-13', 'caderneta-couro-sintetico-18', 'caneta-metal-143', 'cuia-termica-inox-250ml', PB] },
    eventos: { nome: 'Kit eventos', itens: ['squeeze-inox-520ml', 'caderno-couche-com-pauta', 'caneta-bambu-com-lanterna', BONE, 'chaveiro-plastico-6'] },
    'fim-de-ano': { nome: 'Kit fim de ano', itens: ['garrafa-termica-500ml-3', 'bolsa-termica-7l-6', 'caneta-metal-211', 'copo-inox-parede-dupla-470ml', 'kit-churrasco-5-pecas-13'] }
  };
  const CAIXAS = { 'na cor da marca': 'var(--cor)', kraft: '#c69a6b', preta: '#232022', branca: '#fbf9f8' };
  let ocasiao = 'boas-vindas', itens = [...KITS[ocasiao].itens], vao = 0, vez = 0;
  const pausa = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : ms));
  const corNoVao = (p, i) => Marca.corDo(p, VAOS[i].tom === 'preto' ? '#0c0d0f' : null);

  function desenharCaixa(novo) {
    $('#caixa').innerHTML = itens.map((id, i) => {
      const p = id && Orcamento.prod(id);
      return `<button type="button" class="vao ${novo === i ? 'novo' : ''}" data-vao="${i}" aria-pressed="${i === vao}" aria-label="${p ? `${esc(p.nome)}. Trocar` : `Vão vazio. Escolher ${VAOS[i].nome}`}">${p ? peca(p, corNoVao(p, i), { preguica: false }) : '<b>Escolher</b>'}</button>`;
    }).join('');
    desenharTroca(); somar();
  }
  function desenharTroca() {
    const v = VAOS[vao], p = itens[vao] && Orcamento.prod(itens[vao]);
    $('#troca-titulo').textContent = p ? `Trocar ${p.nome[0].toLowerCase() + p.nome.slice(1)} por` : `Escolha para este vão`;
    $('#ajustar').hidden = !p;
    $('#troca-lista').innerHTML = v.opcoes.map(id => { const x = Orcamento.prod(id); return `<li><button type="button" data-troca="${id}" aria-pressed="${id === itens[vao]}" aria-label="${esc(x.nome)}" title="${esc(x.nome)}">${peca(x, corNoVao(x, vao))}</button></li>`; }).join('') +
      `<li><button type="button" data-troca="" aria-pressed="${!itens[vao]}">Deixar vazio</button></li>`;
  }
  const qtd = () => Math.max(1, Math.round(+$('#qtd').value) || 1);
  function somar() {
    const n = itens.filter(Boolean).length, q = qtd();
    $('#soma').textContent = `${n} ${n === 1 ? 'item' : 'itens'} por kit, ${(n * q).toLocaleString('pt-BR')} peças`;
    $('#barra-soma').textContent = `${q} kits, ${n} itens`;
    $('.somar').disabled = $('#barra-somar').disabled = !n;
  }
  function pintarCaixa() {
    const v = new FormData($('#painel')).get('caixa'), r = document.documentElement;
    r.style.setProperty('--caixa', CAIXAS[v]);
    const hex = CAIXAS[v].startsWith('#') ? CAIXAS[v] : Marca.atual.cor;
    $('.tampa').classList.toggle('original', Marca.contrasta(hex));
    r.style.setProperty('--tampa-tinta', Marca.claridade(hex) > 64 ? (Marca.claridade(Marca.atual.cor) < 60 && v !== 'na cor da marca' ? Marca.atual.cor : '#35121f') : '#fff');
  }
  /* Fecha a tampa, troca o conteúdo e abre de novo */
  async function reabrir(mudar) {
    const eu = ++vez, c = $('#conjunto');
    rotuloTampa(false);
    if (!c.classList.contains('fechada')) { c.classList.add('fechada'); await pausa(600); }
    if (eu !== vez) return;
    mudar();
    await Promise.all([...$$('#caixa img')].map(i => i.decode().catch(() => {})));
    await pausa(420);
    if (eu === vez) c.classList.remove('fechada');
  }

  function rotuloTampa(f) { $('#ver-tampa').textContent = f ? 'Abrir a caixa' : 'Ver caixa fechada'; $('#ver-tampa').setAttribute('aria-pressed', f); }
  $('#ver-tampa').addEventListener('click', () => { vez++; rotuloTampa($('#conjunto').classList.toggle('fechada')); });
  $('#caixa').addEventListener('click', e => { const b = e.target.closest('[data-vao]'); if (b) { vao = +b.dataset.vao; $$('.vao').forEach((x, i) => x.setAttribute('aria-pressed', i === vao)); desenharTroca(); } });
  $('#troca-lista').addEventListener('click', e => { const b = e.target.closest('[data-troca]'); if (!b) return; const rol = $('#troca-lista').scrollLeft; itens[vao] = b.dataset.troca || null; desenharCaixa(vao); $('#troca-lista').scrollLeft = rol; $(`#troca-lista [data-troca="${b.dataset.troca}"]`).focus({ preventScroll: true }); });
  $('#painel').addEventListener('change', e => {
    if (e.target.name === 'ocasiao') { ocasiao = e.target.value; if (innerWidth <= 1000) scrollTo({ top: 0 }); reabrir(() => { itens = [...KITS[ocasiao].itens]; vao = 0; desenharCaixa(); }); }
    if (e.target.name === 'caixa') pintarCaixa();
    if (e.target.id === 'qtd') { e.target.value = qtd(); somar(); }
  });
  $('#qtd').addEventListener('input', somar);
  $$('[data-soma]').forEach(b => b.addEventListener('click', () => { $('#qtd').value = Math.max(1, qtd() + +b.dataset.soma); somar(); }));
  function adicionar() {
    const x = itens.map((id, i) => id && { id, cor: corNoVao(Orcamento.prod(id), i).k }).filter(Boolean); if (!x.length) return;
    Orcamento.adicionar({ tipo: 'kit', nome: KITS[ocasiao].nome, caixa: new FormData($('#painel')).get('caixa'), itens: x, qtd: qtd() });
  }
  const status = (t, erro) => { $('#status').textContent = t; $('#status').classList.toggle('erro', !!erro); };
  const aplicarNome = async () => { const n = $('#nome').value.trim(); if (!n) return $('#nome').focus(); await Marca.usarNome(n); status(''); if (innerWidth <= 1000) scrollTo({ top: 0 }); };
  $('#painel').addEventListener('submit', e => { e.preventDefault(); if (document.activeElement === $('#nome')) aplicarNome(); else adicionar(); });
  $('#barra-somar').addEventListener('click', adicionar);
  $('#aplicar').addEventListener('click', aplicarNome);
  $('#arquivo').addEventListener('change', async e => { const a = e.target.files[0]; if (!a) return; status('Aplicando sua logo...'); try { await Marca.usarArquivo(a); $('#nome').value = ''; status('Logo aplicada na caixa e nas peças.'); } catch (x) { status(x.message, true); } e.target.value = ''; });
  let espera; $('#cor').addEventListener('input', e => { clearTimeout(espera); espera = setTimeout(() => Marca.usarCor(e.target.value), 200); });
  $('#limpar').addEventListener('click', async () => { $('#nome').value = ''; status(''); await Marca.restaurar(LOGO_40W); });

  /* ---------- Prateleiras ---------- */
  /* Prateleiras curtas dividem a mesma linha no computador */
  const ORDEM = ['Garrafas e squeezes', 'Bolsas térmicas', 'Copos e canecas', 'Escrita e cadernos', 'Mochilas e sacolas', 'Churrasco e tecnologia', 'Guarda-chuvas e bonés'];
  function prateleiras() {
    const t = semAcento($('#busca').value.trim()).split(/\s+/).filter(Boolean).map(x => x.replace(/(.{3,})s$/, '$1'));
    const l = CATALOGO.filter(p => t.every(x => semAcento(`${p.nome} ${p.cat} ${p.cod}`).includes(x)));
    $('#prateleiras').innerHTML = [...new Set(l.map(p => p.cat))].sort((a, b) => ORDEM.indexOf(a) - ORDEM.indexOf(b)).map(cat => {
      const ps = l.filter(p => p.cat === cat), max = Math.max(...ps.map(p => p.alt));
      return `<div class="prateleira"><h3>${esc(cat)}</h3><ul>${ps.map(p => { const c = Marca.corDo(p), a = Math.max(.38, Math.sqrt(p.alt / max)) * (c.w > c.h * 1.4 ? .62 : 1); return `<li><div class="pe">${peca(p, c, { alt: '' }).replace('style="', `style="--alt:${a.toFixed(2)};`)}</div><strong>${esc(p.nome)}</strong><div class="acoes"><button type="button" data-somar="${p.id}" data-cor="${c.k}" aria-label="Adicionar ${esc(p.nome)} ao orçamento">Adicionar</button><button type="button" data-ajustar="${p.id}" data-cor="${c.k}" aria-label="Ajustar a logo em ${esc(p.nome)}">Ajustar logo</button></div></li>`; }).join('')}</ul></div>`;
    }).join('');
    $('#nada').hidden = !!l.length;
  }
  /* ---------- Ajuste da logo ---------- */
  const editor = $('#editor'); let alca = null;
  function abrirEditor(p, c) {
    if (alca) alca.soltar();
    editor.innerHTML = `<div class="editor-corpo"><div class="editor-palco">${peca(p, c, { alt: `${p.nome} com a sua marca`, preguica: false })}</div>
      <div class="editor-dados"><h2 id="editor-nome">${esc(p.nome)}</h2>${Ajuste.controles(p.id)}<p>Área de gravação do produto: ${esc(p.grav)}</p><button type="button" class="somar">Pronto</button></div></div>`;
    alca = Ajuste.ligar(editor.querySelector('.editor-palco'), editor, p.id);
    editor.showModal(); alca.mostrar();
  }
  editor.addEventListener('click', e => { if (e.target === editor || e.target.closest('.somar')) editor.close(); });
  $('#ajustar').addEventListener('click', () => { const p = Orcamento.prod(itens[vao]); abrirEditor(p, corNoVao(p, vao)); });
  $('#prateleiras').addEventListener('click', e => { const b = e.target.closest('[data-ajustar]'); if (b) { const p = Orcamento.prod(b.dataset.ajustar); abrirEditor(p, Orcamento.corDe(p, b.dataset.cor)); } });

  $('#busca').addEventListener('input', prateleiras);
  $('#prateleiras').addEventListener('click', e => { const b = e.target.closest('[data-somar]'); if (b) Orcamento.adicionar({ tipo: 'item', id: b.dataset.somar, cor: b.dataset.cor, qtd: qtd() }); });

  $('#conjunto').classList.add('fechada');
  Marca.aoMudar(m => { $('#cor').value = m.cor; $('#limpar').hidden = !!m.padrao; if (m.texto && !$('#nome').value) $('#nome').value = m.nome; prateleiras(); reabrir(() => { pintarCaixa(); desenharCaixa(); }); if (!$('#caixa').children.length) { pintarCaixa(); desenharCaixa(); } });
  Marca.iniciar(LOGO_40W);
})();
