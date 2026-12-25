/* Base do painel: sessão, chamadas ao servidor, navegação e peças de tela.
   Cada seção se registra em Painel.telas (vendas.js, catalogo.js e ajustes.js). */
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const reais = v => v === null || v === undefined ? '' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num = v => Number(v || 0).toLocaleString('pt-BR');
const dia = d => d ? new Date(String(d).length === 10 ? d + 'T12:00' : d).toLocaleDateString('pt-BR') : '';
const hora = d => d ? new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '';
const plural = (n, um, varios) => `${num(n)} ${n === 1 ? um : varios}`;
const zap = (tel, texto = '') => `https://wa.me/${String(tel || '').replace(/\D/g, '')}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;
const fone = t => { const n = String(t || '').replace(/^55(?=\d{10,11}$)/, ''); return /^\d{10,11}$/.test(n) ? `(${n.slice(0, 2)}) ${n.slice(2, -4)}-${n.slice(-4)}` : t || ''; };
/* Lê "1.234,56" ou "1234.56" */
const numero = v => { const t = String(v ?? '').trim(); if (!t) return null; const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t); return Number.isFinite(n) ? n : NaN; };
const virgula = v => v === null || v === undefined || v === '' ? '' : String(v).replace('.', ',');
const valor2 = v => v === null || v === undefined || v === '' ? '' : Number(v).toFixed(2).replace('.', ',');
const miniatura = u => u ? String(u).replace(/(cdn\.xbzbrindes\.com\.br\/img\/produtos\/)\d\//, '$11/') : '';

const Painel = (() => {
  const CHAVE = '40w-painel', telas = {};
  let eu = null, vez = 0, sujo = false;
  const token = () => { try { return localStorage.getItem(CHAVE); } catch (e) { return null; } };
  async function chamar(rota, corpo, publico) {
    let r;
    try { r = await fetch(`${CONFIG.api}/${publico ? '' : 'painel/'}${rota}`, { method: corpo ? 'POST' : 'GET', headers: { ...(corpo ? { 'content-type': 'application/json' } : {}), ...(token() ? { authorization: `Bearer ${token()}` } : {}) }, body: corpo && JSON.stringify(corpo) }); }
    catch (e) { throw new Error('Sem conexão com o servidor. Confira a internet e tente de novo.'); }
    const d = await r.json().catch(() => ({}));
    if (r.status === 401 && !publico) { localStorage.removeItem(CHAVE); eu = null; entrada('Sua sessão terminou. Entre de novo.'); throw new Error('Sua sessão terminou.'); }
    if (!r.ok) throw new Error(d.erro || 'O servidor não respondeu como esperado. Tente de novo.');
    return d;
  }
  const ler = rota => chamar(rota), mudar = (rota, corpo) => chamar(rota, corpo || {});

  function avisar(texto, erro) {
    const a = document.createElement('p'); a.className = erro ? 'aviso erro' : 'aviso'; a.textContent = texto; $('#avisos').append(a);
    setTimeout(() => a.remove(), erro ? 9000 : 4000);
  }
  /* Trava o botão enquanto trabalha e mostra o erro, se houver */
  async function fazer(botao, acao, ok) {
    if (botao) { if (botao.disabled) return; botao.disabled = true; botao.classList.add('ocupado'); }
    try { const r = await acao(); if (ok) avisar(ok); return r === undefined ? true : r; } catch (e) { avisar(e.message, true); return null; }
    finally { if (botao) { botao.disabled = false; botao.classList.remove('ocupado'); } }
  }
  function janela(html, classe = '') { const j = $('#janela'); if (j.open) j.close(); j.className = classe; j.innerHTML = html; j.showModal(); return j; }
  const confirmar = (pergunta, texto, botao) => new Promise(r => {
    const j = janela(`<form method="dialog"><h2>${esc(pergunta)}</h2><p>${esc(texto)}</p><div class="acoes"><button value="nao" class="claro">Cancelar</button><button value="sim" class="perigo">${esc(botao)}</button></div></form>`, 'pequena');
    j.addEventListener('close', () => r(j.returnValue === 'sim'), { once: true }); j.returnValue = 'nao';
  });
  $('#janela').addEventListener('click', e => { if (e.target.closest('[data-fechar]')) $('#janela').close(); });

  /* ---------- Entrada e primeiro acesso ---------- */
  function entrada(recado = '') {
    const codigo = /^#\/convite\/([\w-]+)/.exec(location.hash)?.[1], troca = /^#\/senha\/([\w-]+)/.exec(location.hash)?.[1];
    if (troca || recado === 'esqueci') return senha(troca);
    document.body.className = 'fora';
    $('#app').innerHTML = `<main class="entrada"><img src="../img/logo-40watts.png" width="150" height="66" alt="40 Watts Brindes">
      ${codigo !== undefined || recado === 'codigo' ? `<h1>Primeiro acesso</h1><p>Crie sua senha para entrar no painel. Se você já tem cadastro, este código troca a senha.</p><form id="f-convite">
        <label>Código de acesso<input name="codigo" required autocomplete="off" value="${esc(codigo || '')}"></label><label>Seu nome<input name="nome" required autocomplete="name" maxlength="80"></label>
        <label>E-mail<input name="email" type="email" required autocomplete="username"></label><label>Crie uma senha<small>Pelo menos 10 caracteres</small><input name="senha" type="password" required minlength="10" autocomplete="new-password"></label>
        <button>Criar acesso</button><p class="erro" role="alert"></p></form><button type="button" class="link" id="trocar">Já tenho senha</button>`
      : `<h1>Painel da loja</h1>${recado ? `<p>${esc(recado)}</p>` : ''}<form id="f-entrar"><label>E-mail<input name="email" type="email" required autocomplete="username"></label><label>Senha<input name="senha" type="password" required autocomplete="current-password"></label><button>Entrar</button><p class="erro" role="alert"></p></form><button type="button" class="link" id="esqueci">Esqueci a senha</button><button type="button" class="link" id="trocar">Tenho um código de acesso</button>`}</main>`;
    const f = $('form', $('#app')), convite = f.id === 'f-convite';
    $('#trocar').addEventListener('click', () => { history.replaceState(null, '', location.pathname); entrada(convite ? '' : 'codigo'); });
    $('#esqueci')?.addEventListener('click', () => entrada('esqueci'));
    f.addEventListener('submit', async e => {
      e.preventDefault(); const b = $('button', f); b.disabled = true; $('.erro', f).textContent = '';
      try { const d = Object.fromEntries(new FormData(f)); if (d.codigo) d.codigo = d.codigo.trim().replace(/^.*convite\//, ''); const r = await chamar(convite ? 'convite' : 'entrar', d, true); localStorage.setItem(CHAVE, r.token); if (convite) location.hash = '#/guia'; await abrir(); }
      catch (x) { $('.erro', f).textContent = x.message; b.disabled = false; }
    });
    $('input:not([value]),input[value=""]', f).focus();
  }

  /* Pede o link de troca (sem código) ou cria a senha nova (com código) */
  function senha(codigo) {
    $('#app').innerHTML = `<main class="entrada"><img src="../img/logo-40watts.png" width="150" height="66" alt="40 Watts Brindes"><h1>${codigo ? 'Crie uma senha nova' : 'Esqueci a senha'}</h1>
      <p>${codigo ? 'Depois de salvar, os outros aparelhos com a sua conta saem do painel.' : 'Informe o e-mail que você usa para entrar.'}</p><form>${codigo ? '<label>Senha nova<small>Pelo menos 10 caracteres</small><input name="senha" type="password" required minlength="10" autocomplete="new-password"></label><button>Salvar senha</button>' : '<label>E-mail<input name="email" type="email" required autocomplete="username"></label><button>Pedir troca de senha</button>'}<p class="erro" role="alert"></p></form><button type="button" class="link" id="voltar">Voltar para a entrada</button></main>`;
    const f = $('form', $('#app')), b = $('button', f);
    $('#voltar').addEventListener('click', () => { history.replaceState(null, '', location.pathname); entrada(); });
    f.addEventListener('submit', async e => {
      e.preventDefault(); b.disabled = true; $('.erro', f).textContent = '';
      try {
        if (codigo) { const r = await chamar('convite', { codigo, senha: f.senha.value }, true); localStorage.setItem(CHAVE, r.token); history.replaceState(null, '', location.pathname); return void await abrir(); }
        await chamar('esqueci', { email: f.email.value }, true);
        f.outerHTML = '<p role="status"><strong>Pedido enviado.</strong> Se este e-mail tiver cadastro, o link chega em alguns minutos. Se não chegar, peça a um dono da conta: em Equipe, ele gera um link de troca.</p>';
      } catch (x) { $('.erro', f).textContent = x.message; b.disabled = false; }
    });
    $('input', f).focus();
  }

  /* ---------- Navegação ---------- */
  const MENU = [['inicio', 'Início'], ['orcamentos', 'Orçamentos'], ['tarefas', 'Tarefas'], ['clientes', 'Clientes'], ['produtos', 'Produtos'], ['kits', 'Kits'], ['departamentos', 'Departamentos'], ['textos', 'Textos e contato'], ['vendas', 'Preços e proposta'], ['fornecedores', 'Estoque e fornecedores'], ['automacoes', 'Automações'], ['equipe', 'Equipe'], ['guia', 'Guia de uso']];
  const SO_DONO = ['kits', 'departamentos', 'textos', 'vendas', 'fornecedores', 'equipe'];
  const podeVer = id => eu.papel === 'dono' || !SO_DONO.includes(id);
  function moldura() {
    document.body.className = '';
    $('#app').innerHTML = `<a class="pular" href="#conteudo">Pular para o conteúdo</a><header class="lado"><a class="marca" href="#/inicio"><img src="../img/logo-40watts.png" width="118" height="52" alt="40 Watts, início do painel"></a>
      <button type="button" class="menu" aria-expanded="false" aria-controls="menu">Menu</button>
      <nav id="menu" aria-label="Painel">${MENU.filter(m => podeVer(m[0])).map(([id, n]) => `<a href="#/${id}" data-m="${id}">${n}<b></b></a>`).join('')}<div class="eu"><a href="../index.html" target="_blank" rel="noopener">Ver o site</a><button type="button" id="sair">Sair (${esc(eu.nome.split(' ')[0])})</button></div></nav></header>
      <main id="conteudo" tabindex="-1"></main>`;
    const b = $('.menu'), fechar = () => { b.setAttribute('aria-expanded', 'false'); $('.lado').classList.remove('aberto'); };
    b.addEventListener('click', () => { const a = $('.lado').classList.toggle('aberto'); b.setAttribute('aria-expanded', a); });
    $('#menu').addEventListener('click', e => { if (e.target.closest('a')) fechar(); });
    $('#sair').addEventListener('click', async () => { await chamar('sair', {}, true).catch(() => {}); localStorage.removeItem(CHAVE); eu = null; location.hash = ''; entrada(); });
  }
  let ultima = '', titulo = 'Painel 40 Watts', esperando = 0, visto = null;
  const intitular = () => { document.title = (esperando ? `(${esperando}) ` : '') + titulo; };
  async function navegar() {
    if (!eu) return;
    if ($('#janela').open) $('#janela').close();
    if (/^#\/(convite|senha)\//.test(location.hash)) return entrada();
    if (sujo && location.hash !== ultima) {
      const alvo = location.hash; history.replaceState(null, '', ultima);
      if (!await confirmar('Sair sem salvar?', 'As mudanças feitas nesta tela serão perdidas.', 'Sair sem salvar')) return;
      sujo = false; location.hash = alvo; return;
    }
    ultima = location.hash;
    const [id = 'inicio', ...partes] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent).filter(Boolean), n = ++vez;
    const chave = telas[id] && podeVer(id) ? id : 'inicio', c = $('#conteudo');
    $$('[data-m]').forEach(a => a.toggleAttribute('aria-current', a.dataset.m === chave));
    titulo = `${MENU.find(m => m[0] === chave)[1]} | Painel 40 Watts`; intitular();
    /* Cada tela recebe um elemento novo, para nenhum clique antigo sobrar */
    const e = document.createElement('div'); e.className = `tela tela-${chave}`; c.setAttribute('aria-busy', 'true');
    try { await telas[chave](e, partes); } catch (x) { if (!eu) return; e.innerHTML = `<h1>Não deu para abrir</h1><p>${esc(x.message)}</p><button type="button" class="botao">Tentar de novo</button>`; $('button', e).addEventListener('click', navegar); }
    if (n !== vez) return; c.replaceChildren(e); c.removeAttribute('aria-busy'); scrollTo(0, 0); c.focus({ preventScroll: true });
    e.dispatchEvent(new Event('pronta'));
  }
  async function contar() { try { const i = await ler('inicio'); chegou(i); marcar('orcamentos', i.novos); marcar('tarefas', i.tarefas); return i; } catch (e) { return null; } }
  /* Pedido novo: número na aba, som, aviso na tela e, se a pessoa permitiu, notificação do aparelho */
  function chegou(i) {
    const novo = i.recentes.find(o => o.situacao === 'novo'), id = novo ? Number(novo.id) : 0; esperando = i.novos; intitular();
    if (visto !== null && id > visto) {
      const texto = `${novo.empresa || novo.nome || 'Um cliente'} pediu o orçamento nº ${novo.numero}`; avisar('Pedido novo. ' + texto + '.');
      try { const a = new AudioContext(), g = a.createGain(); g.connect(a.destination); g.gain.setValueAtTime(.12, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .7); [660, 880].forEach((f, n) => { const s = a.createOscillator(); s.frequency.value = f; s.connect(g); s.start(a.currentTime + n * .16); s.stop(a.currentTime + .7); }); setTimeout(() => a.close(), 1200); } catch (e) { /* sem som neste aparelho */ }
      try { if (window.Notification && Notification.permission === 'granted') { const n = new Notification('Pedido novo no site', { body: texto, icon: '../img/logo-40watts.png', tag: 'pedido-' + id }); n.onclick = () => { focus(); location.hash = '#/orcamentos/ver/' + id; n.close(); }; } } catch (e) { /* alguns celulares não permitem */ }
    }
    visto = Math.max(visto || 0, id);
  }
  function marcar(id, n) { const b = $(`[data-m="${id}"] b`); if (b) { b.textContent = n || ''; b.title = n ? `${n} esperando` : ''; } }
  /* Alterações não salvas: avisa antes de sair da tela */
  const vigiar = f => { sujo = false; f.addEventListener('input', () => { sujo = true; }); };
  const limpo = () => { sujo = false; };
  addEventListener('beforeunload', e => { if (sujo) e.preventDefault(); });
  addEventListener('hashchange', navegar);
  async function abrir() {
    if (/^#\/(convite|senha)\//.test(location.hash) || !token()) return entrada();
    try { eu = await chamar('eu', null, true); } catch (e) { if (/conex/.test(e.message)) return void ($('#app').innerHTML = `<main class="entrada"><h1>Sem conexão</h1><p>${esc(e.message)}</p><button type="button">Tentar de novo</button></main>`, $('#app button').addEventListener('click', () => location.reload())); localStorage.removeItem(CHAVE); return entrada(); }
    moldura(); await navegar(); contar(); clearInterval(abrir.t); abrir.t = setInterval(() => { if (eu) contar(); }, 120000);
  }
  return { telas, ler, mudar, avisar, fazer, janela, confirmar, abrir, navegar, contar, marcar, vigiar, limpo, get eu() { return eu; }, get dono() { return eu && eu.papel === 'dono'; } };
})();

/* ---------- Peças de formulário ---------- */
const campo = (rotulo, nome, valor = '', { tipo = 'text', dica = '', extra = '', linhas = 0 } = {}) => `<label class="campo">${rotulo}${dica ? `<small>${dica}</small>` : ''}${linhas ? `<textarea name="${nome}" rows="${linhas}" ${extra}>${esc(valor)}</textarea>` : `<input name="${nome}" type="${tipo}" value="${esc(valor)}" ${extra}>`}</label>`;
const chave = (rotulo, nome, ligado, dica = '') => `<label class="chave"><input type="checkbox" role="switch" name="${nome}" ${ligado ? 'checked' : ''}><i></i><span>${rotulo}${dica ? `<small>${dica}</small>` : ''}</span></label>`;
const escolha = (rotulo, nome, opcoes, atual) => `<label class="campo">${rotulo}<select name="${nome}">${opcoes.map(([v, n]) => `<option value="${esc(v)}" ${String(v) === String(atual ?? '') ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
const vazio = (titulo, texto) => `<div class="vazio"><h2>${titulo}</h2><p>${texto}</p></div>`;
/* Listas que mudam de ordem: botões subir, descer e tirar */
const ordenar = n => `<span class="ordem"><button type="button" data-mover="-1" aria-label="Subir ${esc(n)}">&uarr;</button><button type="button" data-mover="1" aria-label="Descer ${esc(n)}">&darr;</button><button type="button" data-tirar aria-label="Tirar ${esc(n)}">&times;</button></span>`;
function ligarOrdem(lista, aoMudar = () => {}) {
  lista.addEventListener('click', e => {
    const b = e.target.closest('[data-mover],[data-tirar]'), li = b && b.closest('li'); if (!li || li.parentNode !== lista) return;
    if (b.dataset.mover) { const v = +b.dataset.mover < 0 ? li.previousElementSibling : li.nextElementSibling; if (v) +b.dataset.mover < 0 ? v.before(li) : v.after(li); b.focus(); } else li.remove();
    lista.dispatchEvent(new Event('input', { bubbles: true })); aoMudar();
  });
}
/* Campos de linhas repetidas (endereços, perguntas, faixas) são lidos linha a linha, não junto do formulário */
const lerCampos = f => { const d = {}; $$('input,select,textarea', f).forEach(i => { const li = i.closest('.editaveis>li'); if (li && li !== f) return; if (i.name && !(i.type === 'radio' && !i.checked)) d[i.name] = i.type === 'checkbox' ? i.checked : i.value; }); return d; };
async function copiar(t, b) { try { await navigator.clipboard.writeText(t); Painel.avisar('Copiado.'); } catch (e) { Painel.janela(`<h2>Copie o texto</h2><textarea rows="6" readonly>${esc(t)}</textarea><div class="acoes"><button type="button" data-fechar>Fechar</button></div>`, 'pequena'); $('#janela textarea').select(); } }
