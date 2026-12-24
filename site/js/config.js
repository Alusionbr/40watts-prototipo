/* Endereços do servidor. Para trocar de projeto no Supabase, altere só esta linha. */
window.CONFIG = { supabase: 'https://zcwnfrhtlhjfprsjktlx.supabase.co' };
CONFIG.api = CONFIG.supabase + '/functions/v1/brindes';
CONFIG.vitrine = CONFIG.supabase + '/storage/v1/object/public/brindes/vitrine.json';
if (['localhost', '127.0.0.1'].includes(location.hostname) && localStorage.getItem('40w-local')) { CONFIG.api = 'http://127.0.0.1:8100/brindes'; CONFIG.vitrine = 'http://127.0.0.1:8200/storage/v1/object/public/brindes/vitrine.json'; }
