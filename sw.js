// Energtech — funcionamento offline (PWA)
// Páginas: tenta a internet primeiro e guarda uma cópia; sem internet usa a cópia.
// Bibliotecas, fontes e fotos: usa a cópia guardada e atualiza em segundo plano.
// Dados do banco (Supabase) nunca passam por aqui, exceto as fotos públicas da proposta.
const VERSAO = 'energtech-20261216a';
const CASCA = ['./', 'index.html', 'crm.html', 'manifest.webmanifest',
  'css/precificador.css?v=20261019a', 'js/comum.js?v=20261125q', 'js/precificador.js?v=20261103a', 'js/logo.js?v=20261019a', 'js/pdf.js?v=20261215a', 'js/proposta.js?v=20261215a', 'js/admin.js?v=20261214i', 'js/app.js?v=20261214d', 'js/kit.js?v=20261028e', 'js/whatsapp-proposta.js?v=20261214e', 'js/fatura.js?v=20261214c', 'js/crm.js?v=20261125q', 'js/fatura-lead.js?v=20261106a', 'js/docs-lead.js?v=20261106a', 'js/comissao-lead.js?v=20261106a', 'js/filtro-ganhos.js?v=20261110a', 'js/menu-conversas.js?v=20261113a', 'js/whatsapp-ficha.js?v=20261117a', 'js/ajustes-crm.js?v=20261117c', 'js/agenda-extra.js?v=20261118a', 'js/equipe-dias.js?v=20261125d', 'js/obra-resumo.js?v=20261118a', 'js/leo-conversas.js?v=20261118a', 'js/conversas-ux.js?v=20261125b', 'js/menu-topo.js?v=20261214g', 'js/obras-dias.js?v=20261125d', 'conversas.html', 'projeto.html', 'equipamentos.html', 'js/projetos.js?v=20261028a', 'js/contrato.js?v=20261019a', 'js/contrato-v2.js?v=20261124a', 'js/weg-kit.js?v=20261126b', 'js/weg-admin.js?v=20261126b', 'js/weg-proposta.js?v=20261126d', 'js/pagamento.js?v=20261125m', 'js/ganho-pagamento.js?v=20261125q', 'js/hibridos.js?v=20261126a', 'logo-energtech.png', 'logo-energtech-escura.png', 'icone-192.png', 'icone-512.png', 'apple-touch-icon.png', 'proposta-capa.jpg',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(VERSAO).then(c => Promise.all(CASCA.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => null)))));
  self.skipWaiting();
});
self.addEventListener('activate', ev => {
  ev.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function guardar(req, resp) {
  if (resp && (resp.ok || resp.type === 'opaque')) { const copia = resp.clone(); caches.open(VERSAO).then(c => c.put(req, copia)); }
  return resp;
}

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('supabase.co')) {
    if (!url.pathname.includes('/storage/v1/object/public/')) return;      // dados: sempre online
    // a foto pode estar guardada "opaca" (veio como fundo da tela de login): ela não serve para o PDF (pedido cors),
    // então nesse caso busca de novo na internet e guarda a versão que serve para os dois
    ev.respondWith(caches.match(req).then(c => (c && (c.type !== 'opaque' || req.mode === 'no-cors')) ? c
      : fetch(req).then(r => guardar(req, r)).catch(e => { if (c && req.mode === 'no-cors') return c; throw e; })));
    return;
  }
  if (url.hostname.includes('nominatim') || url.hostname.includes('wa.me')) return;
  if (req.mode === 'navigate') {
    // página: sempre confere com o servidor se há versão nova (sem isso o navegador usava a cópia de até 10 min)
    ev.respondWith(fetch(req, { cache: 'no-cache' }).then(r => guardar(req, r)).catch(() =>
      caches.match(req, { ignoreSearch: true }).then(c => c || caches.match('index.html')).then(c => c || caches.match('./'))));
    return;
  }
  ev.respondWith(caches.match(req).then(c => {
    const rede = fetch(req).then(r => guardar(req, r)).catch(() => c);
    return c || rede;
  }));
});

// clique na notificação de lead novo: abre (ou foca) o CRM já na ficha do lead
self.addEventListener('notificationclick', ev => {
  ev.notification.close();
  const alvo = new URL((ev.notification.data && ev.notification.data.url) || 'crm.html', self.registration.scope).href;
  ev.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(lista => {
    const aberta = lista.find(c => c.url.includes('crm.html'));
    if (aberta) return aberta.focus().then(c => (c && c.navigate ? c.navigate(alvo) : null)).catch(() => self.clients.openWindow(alvo));
    return self.clients.openWindow(alvo);
  }));
});

// aviso de mensagem nova (js/menu-topo.js): tocar na notificação abre a conversa
self.addEventListener('notificationclick', ev => {
  ev.notification.close();
  const url = new URL((ev.notification.data && ev.notification.data.url) || 'conversas.html', self.registration.scope).href;
  ev.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(x => x.url.startsWith(self.registration.scope));
    if (w) return w.navigate(url).then(x => (x || w).focus()).catch(() => self.clients.openWindow(url));
    return self.clients.openWindow(url);
  }));
});
