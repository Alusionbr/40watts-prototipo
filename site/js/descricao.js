/* Descreve em palavras o que o cliente escolheu para a logo. Usado no site e no painel. */
window.descreverLogo = a => {
  if (!a) return '';
  const ESTILO = { laser: 'gravação a laser', bordado: 'bordado', relevo: 'baixo relevo', dourado: 'gravação dourada', prateado: 'gravação prateada' };
  const giro = Math.round(a.giro || 0), volta = Math.round(a.volta || 0), l = [];
  if (ESTILO[a.tec]) l.push(ESTILO[a.tec]);
  if (a.pe === true) l.push('logo em pé'); if (a.pe === false) l.push('logo deitada');
  if (giro) l.push(`girada ${Math.abs(giro)}° para a ${giro > 0 ? 'direita' : 'esquerda'}`);
  if (typeof a.volta === 'number') l.push(Math.abs(volta) > 150 ? 'no verso do produto' : volta ? `contornando o produto, ${Math.abs(volta)}° para a ${volta > 0 ? 'direita' : 'esquerda'}` : 'contornando o produto');
  if (a.tam && Math.abs(a.tam - 1) > .02) l.push(`tamanho ${Math.round(a.tam * 100)}%`);
  if (Math.abs(a.dx || 0) > 1 || Math.abs(a.dy || 0) > 1) l.push('posição ajustada');
  if (!a.tec && a.cor) l.push(a.cor === 'original' ? 'cores originais' : `cor ${a.cor}`);
  return l.length ? l.join(', ').replace(/^./, c => c.toUpperCase()) : '';
};
