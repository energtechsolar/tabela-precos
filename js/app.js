// Energtech — app: offline, modo simples, Supabase, usuário logado
// (arquivo carregado pelo index.html; a ordem dos <script> importa)

// ── APP / OFFLINE ─────────────────────────────────────────────────────────────────────────────
function lerLocal(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
function gravarLocal(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function marcarOffline(off) { const el = document.getElementById('offline-aviso'); if (el) el.style.display = off ? 'block' : 'none'; }
function ehFalhaDeRede(err) { const m = String((err && (err.message || err.details)) || err || ''); return /fetch|network|Failed|Load failed|NetworkError/i.test(m) && !/permission|policy|violates/i.test(m); }
function guardarNaFila(registro, leadId) {
  const fila = lerLocal('etg_fila') || [];
  fila.push({ registro, leadId, quando: new Date().toISOString() });
  gravarLocal('etg_fila', fila);
  ultimoOrcamentoId = null;
  statusProposta('📴 Sem internet: orçamento guardado no aparelho. Ele será enviado sozinho quando a conexão voltar. O PDF e o WhatsApp já podem ser usados.', 'aviso');
  mostrarFila();
}
function mostrarFila() {
  const el = document.getElementById('fila-aviso'); if (!el) return;
  const n = (lerLocal('etg_fila') || []).length;
  el.style.display = n ? 'block' : 'none';
  el.textContent = n ? `⏳ ${n} orçamento(s) guardado(s) no aparelho, aguardando internet para enviar.` : '';
}
let _enviandoFila = false;
async function enviarFila() {
  mostrarFila();
  const fila = lerLocal('etg_fila') || [];
  if (!fila.length || _enviandoFila || !sb || !navigator.onLine || !perfil || !perfil.vendedor) return;
  _enviandoFila = true;
  const resta = [];
  for (const f of fila) {
    if (!f.registro.lead_id) {   // proposta feita sem cliente escolhido: cria (ou acha) o lead antes de enviar
      const idLead = await garantirLeadDoOrcamento(f.registro);
      if (idLead) { f.registro.lead_id = idLead; f.leadId = idLead; }
    }
    const { error } = await sb.from('orcamentos').insert(f.registro);
    if (error) { console.error('Fila:', error); resta.push(f); continue; }
    if (f.leadId) await sb.from('leads').update({ status:'orcamento_criado', atualizado_em: new Date().toISOString() }).eq('id', f.leadId);
  }
  gravarLocal('etg_fila', resta);
  _enviandoFila = false;
  mostrarFila();
  if (fila.length > resta.length) statusProposta(`✅ ${fila.length - resta.length} orçamento(s) guardado(s) no aparelho foram enviados.`, 'ok');
}
window.addEventListener('online', () => { marcarOffline(false); enviarFila(); });
window.addEventListener('offline', () => marcarOffline(true));
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW:', e)));
}

// ── MODO SIMPLES (vendedor de campo) ────────────────────────────────────────
function aplicarModo() {
  const pref = lerLocal('etg_modo');
  const simples = pref ? pref === 'simples' : !!(perfil && perfil.papel === 'campo');
  document.body.classList.toggle('modo-campo', simples);
}
function alternarModo() {
  const simples = !document.body.classList.contains('modo-campo');
  gravarLocal('etg_modo', simples ? 'simples' : 'completo');
  aplicarModo(); renderUsuario();
}
let _sugestao = null;
function sugerirKit() {
  const tipo = abaAtual || 'importado';
  const lista = tipo === 'importado' ? IMPORTADO : NACIONAL;
  const tarifa = +(tipo === 'importado' ? valorCampo('imp-tarifa') : valorCampo('input-tarifa')) || 0.89;
  // parte da conta que não é energia: regra 2027 = só a iluminação pública (o kit cobre todo o consumo); regra antiga = taxa fixa
  const taxa = typeof regraContaAtual === 'function' && regraContaAtual()
    ? (valorCampo('prop-cosip') === '' ? 20 : Math.max(0, +valorCampo('prop-cosip') || 0))
    : (+valorCampo('imp-taxa-conc') || 50);
  const conta = +valorCampo('campo-conta') || 0, meta = +valorCampo('campo-meta') || 0;
  let consumo = +valorCampo('campo-consumo') || 0;
  const base = Math.max(conta, meta);
  // meta maior que a conta de hoje: dimensiona pela meta (com conta e consumo, proporcional; sem a conta, meta − taxa ÷ tarifa)
  if (meta > conta) {
    if (consumo && conta) consumo = consumo * meta / conta;
    else consumo = Math.max(consumo, Math.max(0, meta - taxa) / tarifa);
  }
  if (!consumo && base) consumo = Math.max(0, base - taxa) / tarifa;
  const box = document.getElementById('campo-sug');
  if (!consumo) { box.innerHTML = '<div class="linha">Informe a conta de luz ou o consumo.</div>'; box.classList.add('visivel'); return; }
  const ori = valorCampo('campo-orient') || 'norte';
  const ger = it => Math.round(it.kwp * fatorRegiao() * FATOR_ORIENTACAO[ori]);
  const ordem = lista.map((it, idx) => ({ it, idx })).filter(x => x.it.kwp > 0).sort((a, b) => a.it.kwp - b.it.kwp);
  if (!ordem.length) return;
  let pos = ordem.findIndex(x => ger(x.it) >= consumo);
  const falta = pos < 0;
  if (falta) pos = ordem.length - 1;
  _sugestao = { tipo, ordem, pos, consumo, ori, conta, meta, ger, falta };
  if (meta > conta) { const m = document.getElementById('prop-conta-meta'); if (m) m.value = meta; }
  if (+valorCampo('campo-consumo')) document.getElementById('prop-consumo').value = valorCampo('campo-consumo');
  document.getElementById('prop-orientacao').value = ori;
  mostrarSugestao();
}
function mostrarSugestao() {
  const s = _sugestao; if (!s) return;
  const { it } = s.ordem[s.pos];
  const adicional = +document.getElementById('slider-adicional').value, descPct = +document.getElementById('slider-desconto').value;
  const c = calcLinha(it, adicional, descPct);
  const g = s.ger(it), sobra = g - s.consumo;
  const box = document.getElementById('campo-sug');
  box.innerHTML = `
    <div class="linha">${s.falta && s.pos === s.ordem.length - 1 ? '⚠ Nenhum kit da tabela cobre todo o consumo — este é o maior.' : 'Kit sugerido (' + (s.tipo === 'importado' ? 'importado' : 'nacional') + '):'}</div>
    <div class="nome">${escHtml(it.nome)} · ${String(it.kwp).replace('.', ',')} kWp</div>
    <div class="linha">${it.mod} módulos · inversor ${escHtml(it.inv)}</div>
    <div class="linha">Gera ~${g.toLocaleString('pt-BR')} kWh/mês · cliente precisa ~${Math.round(s.consumo).toLocaleString('pt-BR')} kWh/mês${s.meta > s.conta ? ' (meta de ' + fmt(s.meta) + '/mês)' : ''} ${sobra >= 0 ? '(sobra ' + Math.round(sobra).toLocaleString('pt-BR') + ')' : '(faltam ' + Math.round(-sobra).toLocaleString('pt-BR') + ')'}</div>
    <div class="valor">${fmt(c.valorFinal)}</div>
    <div class="campo-nav">
      <button onclick="trocarSugestao(-1)" ${s.pos === 0 ? 'disabled' : ''}>◀ Menor</button>
      <button class="usar" onclick="usarSugestao()">✅ Usar este kit</button>
      <button onclick="trocarSugestao(1)" ${s.pos === s.ordem.length - 1 ? 'disabled' : ''}>Maior ▶</button>
    </div>`;
  box.classList.add('visivel');
}
function trocarAbaPorNome(aba) {
  const btns = document.querySelectorAll('.tab-btn');
  trocarAba(aba, btns[aba === 'nacional' ? 1 : 0]);
}
function trocarSugestao(d) { if (!_sugestao) return; _sugestao.pos = Math.max(0, Math.min(_sugestao.ordem.length - 1, _sugestao.pos + d)); mostrarSugestao(); }
function usarSugestao() {
  const s = _sugestao; if (!s) return;
  const { it, idx } = s.ordem[s.pos];
  selecionarLinha(s.tipo, idx, it);
  document.getElementById('prop-orientacao').value = s.ori;
  if (s.conta) sincronizarConta(String(s.conta), 'campo-conta');
  calcularProducao();
}

// "Quer gerar para" e consumo aparecem na Proposta rápida e nos dados da proposta: os dois campos andam juntos.
// Se a sugestão de kit já está aberta, ela é refeita com o novo valor.
const PARES_CAMPOS = [['campo-meta', 'prop-conta-meta'], ['campo-consumo', 'prop-consumo']];
let _timerSugestao = null;
PARES_CAMPOS.forEach(par => par.forEach(id => {
  const el = document.getElementById(id); if (!el) return;
  el.addEventListener('input', () => {
    par.forEach(outro => { const o = document.getElementById(outro); if (o && o !== el && o.value !== el.value) o.value = el.value; });
    if (_sugestao) { clearTimeout(_timerSugestao); _timerSugestao = setTimeout(sugerirKit, 400); }
  });
}));

// conta de luz: um valor só para a análise de investimento e para a proposta
function sincronizarConta(v, origem) {
  ['imp-conta-atual', 'prop-conta', 'campo-conta'].forEach(id => { if (id !== origem) { const el = document.getElementById(id); if (el && el.value !== v) el.value = v; } });
  if (origem !== 'imp-conta-atual' && typeof atualizarDashImp === 'function') atualizarDashImp();
}
function podeCompartilharPDF() {
  try {
    return !!(navigator.canShare && navigator.canShare({ files:[new File([''], 'teste.pdf', { type:'application/pdf' })] }));
  } catch (e) { return false; }
}

// ── SUPABASE (dados salvos online) ──────────────────────────────────────────
// A chave abaixo é a "publishable" (pública por natureza). Quem pode gravar é
// controlado no banco: só e-mails cadastrados na tabela "admins".

let adminLogado = false;
let ultimoSalvo = {};   // cópia do que está no banco, para só gravar o que mudou

function clonar(o) { return JSON.parse(JSON.stringify(o)); }
// texto estável (chaves em ordem) para comparar o local com o banco
function chave(o) {
  if (Array.isArray(o)) return '[' + o.map(chave).join(',') + ']';
  if (o && typeof o === 'object') return '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + chave(o[k])).join(',') + '}';
  return JSON.stringify(o);
}

function mostrarInfo(texto, alerta) {
  const el = document.getElementById('info-atualizacao');
  if (!el) return;
  el.textContent = texto;
  el.classList.toggle('alerta', !!alerta);
}

function fmtDataHora(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR') + ' às ' +
         d.toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' });
}

function aplicarDados(linhas) {
  let maisRecente = null;
  linhas.forEach(l => {
    if (l.id === 'crm') return;   // configuração do CRM (etapas do funil) não faz parte da tabela de preços
    if (l.id === 'importado' && Array.isArray(l.dados)) IMPORTADO = clonar(l.dados);
    if (l.id === 'nacional'  && Array.isArray(l.dados)) NACIONAL  = clonar(l.dados);
    if (l.id === 'cfg' && l.dados) {
      const c = l.dados;
      ['desconto_livre','desconto_max','split_adicional','split_desconto_extra']
        .forEach(k => { if (typeof c[k] === 'number') CFG[k] = c[k]; });
      if (Array.isArray(c.regioes) && c.regioes.length) REGIOES = clonar(c.regioes);
      if (c.proposta && typeof c.proposta === 'object') PROPOSTA_CFG = { ...JSON.parse(JSON.stringify(PROPOSTA_PADRAO)), ...c.proposta }; preencherSelectsPagamento();
      { const capa = (PROPOSTA_CFG.imagens || {}).capa; if (capa && /^https:\/\//.test(capa)) gravarLocal('etg_capa_login', capa); }   // fundo da tela de login
      aplicarBoletoCfg(c.boleto);
      if (typeof c.adicional_max === 'number')
        document.getElementById('slider-adicional').max = c.adicional_max;
    }
    ultimoSalvo[l.id] = chave(l.dados);
    if (!maisRecente || l.atualizado_em > maisRecente) maisRecente = l.atualizado_em;
  });
  linhaFoco = null;
  document.getElementById('resumo-bar').style.display = 'none';
  document.getElementById('dash-economia').classList.remove('visivel');
  document.getElementById('dash-importado').classList.remove('visivel');
  renderSeletorRegiao();
  atualizar();
  if (maisRecente) mostrarInfo('Preços atualizados em ' + fmtDataHora(maisRecente));
}

async function carregarDoSupabase() {
  if (!sb) {
    const salvo = lerLocal('etg_config');
    if (salvo && salvo.length) { aplicarDados(salvo); mostrarInfo('📴 Sem internet — usando os preços salvos no aparelho', true); marcarOffline(true); }
    else mostrarInfo('⚠ Sem conexão com o servidor — exibindo tabela de reserva', true);
    return false;
  }
  const { data: ses } = await sb.auth.getSession();
  if (!ses || !ses.session) {
    IMPORTADO = []; NACIONAL = []; atualizar();
    mostrarInfo('🔒 Entre com seu login para ver a tabela de preços', true);
    return false;
  }
  const { data, error } = await sb.from('config').select('id, dados, atualizado_em');
  if (error || !data || !data.length) {
    console.error('Supabase:', error);
    const salvo = lerLocal('etg_config');
    if (salvo && salvo.length) {
      aplicarDados(salvo);
      mostrarInfo('📴 Sem internet — usando os preços salvos no aparelho', true);
      marcarOffline(true);
      return false;
    }
    mostrarInfo('⚠ Sem conexão com o servidor — exibindo tabela de reserva', true);
    return false;
  }
  aplicarDados(data);
  gravarLocal('etg_config', data);
  marcarOffline(false);
  return true;
}

// ── USUÁRIO LOGADO (vendedor/admin) ─────────────────────────────────────────
let perfil = null;          // { email, admin, vendedor, nome } ou null
let modoLogin = 'usuario';  // 'usuario' | 'admin'
let leadsCache = [];
let leadSelecionado = null;
let propostaTipo = null;

async function carregarPerfil() {
  perfil = null;
  if (sb) {
    const { data: s } = await sb.auth.getSession();
    if (s && s.session) {
      const { data, error } = await sb.rpc('meu_perfil');
      const salvo = lerLocal('etg_perfil');
      if (!error && data) { perfil = data; gravarLocal('etg_perfil', data); }
      else if (salvo && salvo.email === s.session.user.email) perfil = salvo;
      else perfil = { email: s.session.user.email, admin:false, vendedor:false, nome: s.session.user.email };
    }
  }
  adminLogado = !!(perfil && perfil.admin);
  document.body.classList.toggle('eh-admin', adminLogado);
  if (adminLogado) await carregarCustos(); else { custos = {}; custosSalvos = {}; }
  aplicarModo();
  renderUsuario();
  atualizarTelaLogin();
  const pedidoPdf = +new URLSearchParams(location.search).get('pdf');
  if (pedidoPdf && perfil && perfil.vendedor && !window._pdfFeito) { window._pdfFeito = true; await _precosCarregados; reimprimirProposta(pedidoPdf); }
  const pedidoRev = +new URLSearchParams(location.search).get('revisar');
  if (pedidoRev && perfil && perfil.vendedor && !window._revFeito) { window._revFeito = true; await _precosCarregados; await carregarRevisao(pedidoRev); }
  if (perfil && perfil.vendedor) carregarLeads(); else limparLeads();
  atualizarBlocoLead();
  enviarFila();
}

// tela de login: cobre a página enquanto ninguém entrou (sem internet e sem sessão, deixa usar a tabela salva)
function atualizarTelaLogin() {
  const bloquear = !!sb && !perfil;
  document.body.classList.toggle('sem-sessao', bloquear);
  if (bloquear) setTimeout(() => { const e = document.getElementById('tl-email'); if (e && !e.value) e.focus(); }, 50);
}
async function entrarTela(ev) {
  if (ev) ev.preventDefault();
  const email = document.getElementById('tl-email').value.trim(), senha = document.getElementById('tl-senha').value;
  const erro = document.getElementById('tl-erro'), btn = document.getElementById('tl-btn');
  erro.textContent = '';
  if (!sb) { erro.textContent = 'Sem conexão com o servidor. Verifique a internet.'; return; }
  if (!email || !senha) { erro.textContent = 'Preencha e-mail e senha.'; return; }
  btn.disabled = true; btn.textContent = 'Entrando…';
  const { error } = await sb.auth.signInWithPassword({ email, password: senha });
  if (error) {
    btn.disabled = false; btn.textContent = 'Entrar';
    erro.textContent = /fetch|network/i.test(error.message || '') ? 'Sem conexão. Verifique a internet e tente de novo.' : 'E-mail ou senha incorretos.';
    document.getElementById('tl-senha').value = ''; document.getElementById('tl-senha').focus();
    return;
  }
  document.getElementById('tl-senha').value = '';
  await carregarPerfil();
  await carregarDoSupabase();
  btn.disabled = false; btn.textContent = 'Entrar';
}

function renderUsuario() {
  const el = document.getElementById('usuario-bar');
  if (!el) return;
  if (perfil) {
    const papel = perfil.papel || (perfil.admin ? 'admin' : (perfil.vendedor ? 'vendedor' : 'sem acesso'));
    const crm = perfil.admin || perfil.papel === 'interno';
    const modoLink = document.body.classList.contains('modo-campo') ? '🖥 Modo completo' : '📱 Modo simples';
    el.innerHTML = `👤 ${escHtml(perfil.nome || perfil.email)} <span class="usuario-papel">(${papel})</span> · <a href="#" onclick="alternarModo();return false">${modoLink}</a> · ${crm ? '<a href="crm.html">📋 CRM</a> · ' : ''}${perfil.vendedor ? '<a href="painel.html">📊 Orçamentos</a> · ' : ''}<a href="#" onclick="abrirTrocarSenha();return false">Trocar senha</a> · <a href="#" onclick="sairAdmin();return false">Sair</a>`;
  } else {
    el.innerHTML = `<a href="#" onclick="abrirLogin();return false">🔑 Entrar (vendedores)</a>`;
  }
}

function escHtml(t) {
  return String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

// telefone: guarda só dígitos com 55; mostra (49) 99999-9999
function telDigitos(t) {
  let d = String(t || '').replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) d = '55' + d;
  return d;
}
function telBonito(t) {
  let d = String(t || '').replace(/\D/g, '');
  if (d.startsWith('55') && d.length >= 12) d = d.slice(2);
  if (d.length === 11) return `(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`;
  return t || '';
}

function limparLeads() {
  leadsCache = []; leadSelecionado = null;
  const sel = document.getElementById('prop-lead');
  if (sel) sel.innerHTML = '<option value="">— Digitar dados manualmente —</option>';
  const chip = document.getElementById('prop-lead-fixo'); if (chip) chip.style.display = 'none';
}

async function carregarLeads(manual) {
  if (!sb || !perfil || !perfil.vendedor) return;
  const sel = document.getElementById('prop-lead');
  const btn = document.getElementById('btn-leads-reload');
  if (btn) { btn.disabled = true; btn.textContent = '⏳'; }
  const { data, error } = await sb.from('leads')
    .select('id, nome, telefone, email, cidade, status, recebido_em, cpf_cnpj, endereco, cep, uc, concessionaria, titular_uc')
    .eq('arquivado', false).order('recebido_em', { ascending:false }).limit(1000);
  if (btn) { btn.disabled = false; btn.textContent = '🔄'; }
  let lista = data;
  if (error) {
    console.error('Supabase leads:', error);
    lista = lerLocal('etg_leads');
    if (!lista) { avisoLead('⚠ Não foi possível carregar a lista de clientes do CRM.', true); return; }
    avisoLead('📴 Sem internet — lista de clientes salva no aparelho.', true);
  } else gravarLocal('etg_leads', data);
  leadsCache = lista || [];
  // cliente pedido pelo CRM (ou da proposta em revisão) que ficou fora da lista (antigo ou arquivado): busca só ele
  const pedido = +new URLSearchParams(location.search).get('lead') || leadSelecionado;
  if (pedido && !leadsCache.some(l => l.id === pedido)) await garantirLead(pedido);
  const atual = leadSelecionado;
  sel.innerHTML = '<option value="">— Digitar dados manualmente —</option>' + leadsCache.map(l => {
    const tel = telBonito(l.telefone);
    const tag = l.status === 'orcamento_criado' ? ' · ✓ já orçado' : '';
    return `<option value="${l.id}">${escHtml(l.nome || 'Sem nome')}${tel ? ' · ' + escHtml(tel) : ''}${tag}</option>`;
  }).join('');
  if (atual && leadsCache.some(l => l.id === atual)) sel.value = atual;
  montarBuscaLead();
  if (manual) avisoLead(`${leadsCache.length} cliente(s) carregado(s).`, false);
  // vindo do CRM (crm.html → "Nova proposta"): o cliente já vem fixo, sem procurar na lista
  const doCrm = +new URLSearchParams(location.search).get('lead');
  if (doCrm && (!leadSelecionado || leadSelecionado === doCrm) && leadsCache.some(l => l.id === doCrm)) {
    sel.value = doCrm; selecionarLead();
    fixarClienteCrm(leadsCache.find(l => l.id === doCrm));
    avisoLead('', false);
    const fx = document.getElementById('aviso-crm');
    if (fx) { fx.textContent = '📋 Proposta para ' + (leadsCache.find(l => l.id === doCrm).nome || 'cliente do CRM') + ' — escolha o kit na tabela abaixo.'; fx.style.display = ''; }
  } else if (leadSelecionado) mostrarClienteEscolhido();
}

// ── Escolha do cliente: campo de busca (digita o nome, telefone ou cidade) no lugar da lista comprida ──
function rotuloLead(l) {
  const tel = telBonito(l.telefone);
  return (l.nome || 'Sem nome') + (tel ? ' · ' + tel : '') + (l.cidade ? ' · ' + l.cidade : '') + ' #' + l.id;
}
function montarBuscaLead() {
  const sel = document.getElementById('prop-lead'); if (!sel) return;
  sel.style.display = 'none';
  let inp = document.getElementById('prop-lead-busca');
  if (!inp) {
    inp = document.createElement('input');
    inp.id = 'prop-lead-busca'; inp.className = 'proposta-input'; inp.setAttribute('list', 'prop-lead-lista');
    inp.placeholder = '🔎 Digite o nome, telefone ou cidade do cliente (ou deixe em branco e preencha abaixo)';
    inp.autocomplete = 'off'; inp.style.flex = '1';
    const dl = document.createElement('datalist'); dl.id = 'prop-lead-lista';
    sel.parentNode.insertBefore(inp, sel); sel.parentNode.appendChild(dl);
    const escolher = () => {
      const m = /#(\d+)\s*$/.exec(inp.value);
      const l = m && leadsCache.find(x => x.id === +m[1]);
      if (!l) return;
      sel.value = l.id; selecionarLead(); mostrarClienteEscolhido();
    };
    inp.addEventListener('change', escolher);
    inp.addEventListener('input', () => { if (/#\d+\s*$/.test(inp.value)) escolher(); });
    // nome digitado que não está no CRM: vira o nome do cliente novo (o lead é criado ao salvar)
    inp.addEventListener('blur', () => {
      const v = inp.value.trim(), nome = document.getElementById('prop-nome');
      if (v && !/#\d+\s*$/.test(v) && nome && !nome.value.trim()) { nome.value = v; if (typeof validarProposta === 'function') validarProposta(); }
    });
    const rot = sel.closest('.proposta-lead') && sel.closest('.proposta-lead').querySelector('label');
    if (rot) rot.textContent = 'Cliente (busca no CRM)';
    const chip = document.createElement('div'); chip.id = 'prop-lead-fixo';
    chip.style.cssText = 'display:none;flex:1;align-items:center;gap:10px;flex-wrap:wrap;background:#1e3a5f;border:1px solid #60a5fa;color:#bfdbfe;border-radius:8px;padding:8px 12px;font-size:14px';
    sel.parentNode.insertBefore(chip, inp);
  }
  const dl = document.getElementById('prop-lead-lista');
  dl.innerHTML = leadsCache.map(l => `<option value="${escHtml(rotuloLead(l))}"></option>`).join('');
}
function mostrarClienteEscolhido(doCrm) {
  const l = leadsCache.find(x => x.id === leadSelecionado);
  const chip = document.getElementById('prop-lead-fixo'), inp = document.getElementById('prop-lead-busca');
  if (!chip || !inp) return;
  if (!l) { chip.style.display = 'none'; inp.style.display = ''; return; }
  const tel = telBonito(l.telefone);
  chip.innerHTML = `<span>👤 <b style="color:#fff">${escHtml(l.nome || 'Sem nome')}</b>${tel ? ' · ' + escHtml(tel) : ''}${l.cidade ? ' · ' + escHtml(l.cidade) : ''}${doCrm ? ' <span style="opacity:.75">(cliente do CRM)</span>' : ''}</span>`
    + `<button type="button" class="btn-loc" style="margin-left:auto" onclick="trocarClienteProposta()">Trocar cliente</button>`;
  chip.style.display = 'flex'; inp.style.display = 'none';
}
function fixarClienteCrm(l) { if (l) mostrarClienteEscolhido(true); }
function trocarClienteProposta() {
  if (!confirm('Trocar o cliente desta proposta? Os dados preenchidos abaixo serão apagados.')) return;
  leadSelecionado = null;
  const sel = document.getElementById('prop-lead'); if (sel) sel.value = '';
  ['prop-nome','prop-email','prop-telefone','prop-cpf','prop-endereco','prop-cep','prop-uc','prop-concessionaria','prop-titular-uc']
    .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const chip = document.getElementById('prop-lead-fixo'), inp = document.getElementById('prop-lead-busca');
  if (chip) chip.style.display = 'none';
  if (inp) { inp.style.display = ''; inp.value = ''; inp.focus(); }
  const fx = document.getElementById('aviso-crm'); if (fx) fx.style.display = 'none';
  if (typeof validarProposta === 'function') validarProposta();
}

function avisoLead(txt, erro) {
  const el = document.getElementById('proposta-lead-aviso');
  if (!el) return;
  el.textContent = txt;
  el.classList.toggle('erro', !!erro);
}

function atualizarBlocoLead() {
  const linha = document.getElementById('proposta-lead-linha');
  if (!linha) return;
  if (perfil && perfil.vendedor) {
    linha.style.display = '';
    avisoLead('Digite o nome do cliente para buscar no CRM, ou preencha os dados abaixo.', false);
  } else {
    linha.style.display = 'none';
    avisoLead(perfil ? 'Seu usuário ainda não está cadastrado como vendedor. Fale com o administrador.'
                     : 'Entre com seu login (no topo da página) para escolher clientes do CRM e salvar o orçamento.', true);
  }
}

// busca um cliente que não veio na lista (lead antigo, arquivado ou de venda importada) e põe no topo
async function garantirLead(id) {
  if (!id || !sb || leadsCache.some(l => l.id === id)) return leadsCache.find(l => l.id === id) || null;
  const { data } = await sb.from('leads').select('id, nome, telefone, email, cidade, status, recebido_em, cpf_cnpj, endereco, cep, uc, concessionaria, titular_uc').eq('id', id).maybeSingle();
  if (!data) return null;
  leadsCache.unshift(data);
  const sel = document.getElementById('prop-lead');
  if (sel && !sel.querySelector('option[value="' + id + '"]')) {
    const op = document.createElement('option'); op.value = id;
    op.textContent = (data.nome || 'Sem nome') + (data.telefone ? ' · ' + telBonito(data.telefone) : '');
    sel.insertBefore(op, sel.options[1] || null);
  }
  return data;
}

function selecionarLead() {
  const id = +document.getElementById('prop-lead').value || null;
  leadSelecionado = id;
  if (!id) return;
  const l = leadsCache.find(x => x.id === id);
  if (!l) return;
  document.getElementById('prop-nome').value     = l.nome || '';
  document.getElementById('prop-email').value    = l.email || '';
  document.getElementById('prop-telefone').value = telBonito(l.telefone);
  if (l.cidade) { document.getElementById('prop-cidade').value = l.cidade; regiaoPelaCidade(); }
  const pre = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
  pre('prop-cpf', l.cpf_cnpj); pre('prop-endereco', l.endereco); pre('prop-cep', l.cep); pre('prop-uc', l.uc); pre('prop-concessionaria', l.concessionaria); pre('prop-titular-uc', l.titular_uc);
  avisoCpf();
  validarProposta();
  calcularProducao();
}

// dados do cliente digitados na proposta (vão para o PDF, para o orçamento salvo e para a ficha no CRM)
function dadosClienteTela() {
  const v = id => (document.getElementById(id) || {}).value ? document.getElementById(id).value.trim() : '';
  return { nome: v('prop-nome'), cpf: v('prop-cpf'), telefone: v('prop-telefone'), email: v('prop-email'), cidade: v('prop-cidade'),
           endereco: v('prop-endereco'), cep: v('prop-cep'), uc: v('prop-uc'), concessionaria: v('prop-concessionaria'), titular_uc: v('prop-titular-uc') };
}
// CPF não bloqueia nada, mas avisa quando a proposta é para financiamento (kit nacional / kit e mão de obra separados)
function avisoCpf() {
  const el = document.getElementById('prop-cpf-aviso'); if (!el) return;
  const financia = propostaTipo === 'nacional' || (typeof modoSeparado === 'function' && modoSeparado());
  const cpf = document.getElementById('prop-cpf');
  el.textContent = financia && cpf && !cpf.value.trim() ? '⚠ Falta o CPF/CNPJ (exigido para financiamento)' : '';
}

function statusProposta(txt, tipo) {
  const el = document.getElementById('proposta-status');
  if (!el) return;
  el.textContent = txt;
  el.className = 'proposta-status' + (tipo ? ' ' + tipo : '');
}

// Proposta feita sem escolher um cliente da lista: o lead é criado sozinho no CRM (etapa "Proposta enviada"),
// para nenhuma proposta ficar fora do funil. Antes, procura um lead com o mesmo telefone para não duplicar.
async function garantirLeadDoOrcamento(registro) {
  if (!sb || !registro) return null;
  const c = (registro.dados && registro.dados.cliente) || {};
  const tel = registro.telefone || null, fim = tel ? String(tel).slice(-8) : '';
  if (fim.length === 8) {
    const { data: achado } = await sb.from('leads').select('id').like('telefone', '%' + fim).order('recebido_em', { ascending:false }).limit(1);
    if (achado && achado.length) return achado[0].id;
  }
  const novo = {
    nome: registro.cliente_nome || 'Cliente', telefone: tel, email: registro.email || null, cidade: registro.cidade || null,
    cpf_cnpj: (registro.dados && registro.dados.cpf_cnpj) || null, endereco: c.endereco || null, cep: c.cep || null,
    uc: c.uc || null, concessionaria: c.concessionaria || null, titular_uc: c.titular_uc || null,
    etapa: 'proposta', status: 'orcamento_criado', origem: 'outro', responsavel_email: registro.vendedor_email || null,
  };
  const { data, error } = await sb.from('leads').insert(novo).select('id').single();
  if (error || !data) { console.error('Lead automático:', error); return null; }
  await sb.from('lead_eventos').insert({ lead_id: data.id, tipo: 'nota', texto: 'Lead criado automaticamente pela proposta feita no precificador (cliente digitado à mão).' });
  return data.id;
}
let _salvandoOrc = false, _ultimoSalvoOrc = null, _leadsAuto = {};   // nome|telefone → lead criado nesta sessão
async function salvarOrcamento() {
  if (!perfil || !perfil.vendedor || !sb) {
    statusProposta('⚠ Orçamento NÃO foi salvo no sistema — entre com seu login de vendedor para salvar.', 'aviso');
    return;
  }
  if (_salvandoOrc) { statusProposta('⏳ Ainda salvando o orçamento anterior… aguarde.', 'aviso'); return; }
  _salvandoOrc = true;
  // nunca falha calado: erro vira mensagem na tela, e salvamento travado (> 20 s) é avisado e liberado
  let travou = false;
  const relogio = setTimeout(() => {
    travou = true; _salvandoOrc = false;
    statusProposta('⚠ O salvamento não respondeu. Recarregue a página (F5) e clique de novo em "Criar Orçamento". Se tiver o CRM aberto em outra aba, feche-a antes.', 'aviso');
  }, 20000);
  try { await salvarOrcamentoAgora(); }
  catch (e) {
    console.error('Salvar orçamento:', e);
    statusProposta('⚠ Orçamento NÃO foi salvo: ' + ((e && e.message) || e) + '. Tire um print desta mensagem e tente de novo.', 'aviso');
  }
  finally { clearTimeout(relogio); if (!travou) _salvandoOrc = false; }
}
async function salvarOrcamentoAgora() {
  const orientacao = document.getElementById('prop-orientacao').value;
  const estrutura  = document.getElementById('prop-estrutura').value;
  const producaoMensal = Math.round(propostaItem.kwp * fatorRegiao() * FATOR_ORIENTACAO[orientacao]);
  const tipo = propostaTipo || (linhaFoco && linhaFoco.startsWith('importado') ? 'importado' : 'nacional');
  const registro = {
    lead_id:      leadSelecionado,
    cliente_nome: document.getElementById('prop-nome').value.trim() || 'Cliente',
    telefone:     telDigitos(document.getElementById('prop-telefone').value) || null,
    email:        document.getElementById('prop-email').value.trim() || null,
    cidade:       document.getElementById('prop-cidade').value.trim() || null,
    tipo,
    sistema:      propostaItem.nome,
    kwp:          propostaItem.kwp,
    valor_final:  Math.round(propostaCalc.valorFinal * 100) / 100,
    vendedor_email: perfil.email,
    dados: {
      orientacao, estrutura, producao_mensal_kwh: producaoMensal,
      itens: document.getElementById('prop-itens').value.split('\n').map(t => t.trim()).filter(Boolean),
      servico_desc: document.getElementById('prop-servico').value.trim(),
      modo_valor: (document.querySelector('input[name="modo-valor"]:checked') || {}).value || 'global',
      fornecedor: (fornecedorSel() || {}).nome || null,
      fornecedor_id: (fornecedorSel() || {}).id || null,
      fornecedor_conta_id: (fornecedorSel() || {}).conta_id || null,
      conta_pagamento: contaSel().rotulo || null,
      conta_id: contaSel().id || null,
      tarifa: +(tipo === 'importado' ? valorCampo('imp-tarifa') : valorCampo('input-tarifa')) || 0.89,
      taxa: +valorCampo('imp-taxa-conc') || 50,
      ligacao: valorCampo('prop-ligacao') || 'bifasico',
      cosip: valorCampo('prop-cosip') === '' ? 20 : +valorCampo('prop-cosip') || 0,
      ...(r => r ? { regra_conta: '2027', regra_param: r } : {})(typeof regraContaAtual === 'function' ? regraContaAtual() : null),
      valor_kit: (document.querySelector('input[name="modo-valor"]:checked') || {}).value === 'separado' ? (+document.getElementById('prop-valor-kit').value || null) : null,
      repasse_pct: +PROPOSTA_CFG.repasse_pct || 0,
      revisao_de: revisaoDe || null,
      desconto_so_avista: true,   // desconto da régua só no à vista; parcelado e financiamento pelo valor cheio
      // condição de pagamento escolhida (o CRM usa para o ganho, o contrato e as parcelas a receber)
      boleto: tipo === 'importado' ? (b => ({ parcelas: b.n, juros_mes: b.juros, modo: b.modo, entrada: b.entrada, parcela: b.parcela, parcela_fixa: b.parcela_fixa,
        total_prazo: b.totalPrazo, texto: textoCondicaoPag(b, propostaCalc.valorFinal) }))(pagamentoEscolhido(propostaItem)) : null,
      conta_atual: +document.getElementById('prop-conta').value || null,
      conta_meta: +document.getElementById('prop-conta-meta').value || null,
      consumo_kwh: +document.getElementById('prop-consumo').value || null,
      cpf_cnpj: document.getElementById('prop-cpf').value.trim() || null,
      cliente: dadosClienteTela(),
      regiao: { id: regiaoSel().id, nome: regiaoSel().nome, uf: regiaoSel().uf, fator: fatorRegiao() },
      adicional: +document.getElementById('slider-adicional').value,
      desconto_pct: +document.getElementById('slider-desconto').value,
      kit: clonar(propostaItem), calculo: clonar(propostaCalc),
      fatura: typeof faturaLida !== 'undefined' && faturaLida && faturaLida.nome_proposta === (document.getElementById('prop-nome').value.trim()) ? clonar(faturaLida) : null,
    }
  };
  // mesma proposta salva de novo em menos de 2 minutos: confirma antes (evita orçamento em dobro)
  const chaveOrc = chave({ ...registro, lead_id: null, dados: { ...registro.dados, revisao_de: null } });
  if (_ultimoSalvoOrc && _ultimoSalvoOrc.chave === chaveOrc && Date.now() - _ultimoSalvoOrc.em < 120000
      && !confirm('Este orçamento já foi salvo agora há pouco (Nº ' + _ultimoSalvoOrc.id + '). Salvar outro igual?')) {
    statusProposta('Orçamento Nº ' + _ultimoSalvoOrc.id + ' já estava salvo — nada foi duplicado.', 'ok');
    return;
  }
  statusProposta('⏳ Salvando orçamento…', '');
  if (!navigator.onLine) { guardarNaFila(registro, leadSelecionado); return; }
  if (!registro.lead_id) {   // cliente digitado à mão: liga ao lead dele (criado agora ou já existente)
    const k = (registro.cliente_nome + '|' + (registro.telefone || '')).toLowerCase();
    const idLead = _leadsAuto[k] || await garantirLeadDoOrcamento(registro);
    if (idLead) { registro.lead_id = idLead; _leadsAuto[k] = idLead; }
  }
  // fatura lida neste aparelho: o arquivo vai para a pasta privada do cliente (documentos do CRM)
  const arqFatura = registro.dados.fatura && registro.lead_id && typeof guardarArquivoFatura === 'function' ? await guardarArquivoFatura(registro.lead_id) : null;
  if (arqFatura) registro.dados.fatura.arquivo = arqFatura.doc.path;
  const { data, error } = await sb.from('orcamentos').insert(registro).select('id').single();
  if (error && ehFalhaDeRede(error)) { guardarNaFila(registro, leadSelecionado); return; }
  if (error) {
    console.error('Supabase orçamento:', error);
    statusProposta('⚠ Erro ao salvar o orçamento: ' + (error.message || 'tente novamente.'), 'aviso');
    return;
  }
  if (registro.lead_id) {
    // devolve à ficha do cliente o que foi preenchido na proposta (só campos com valor; não apaga nada)
    const c = dadosClienteTela(), mud = { status:'orcamento_criado', atualizado_em: new Date().toISOString() };
    [['cpf_cnpj', c.cpf], ['endereco', c.endereco], ['cep', c.cep], ['uc', c.uc], ['concessionaria', c.concessionaria], ['email', c.email], ['titular_uc', c.titular_uc]].forEach(([k, v]) => { if (v) mud[k] = v; });
    if (c.telefone) mud.telefone = telDigitos(c.telefone);
    await sb.from('leads').update(mud).eq('id', registro.lead_id);
    const l = leadsCache.find(x => x.id === registro.lead_id); if (l) l.status = 'orcamento_criado';
    carregarLeads();
  }
  // admin: custo do kit personalizado vai para os custos do orçamento (vendedores não veem)
  let avisoExtra = '';
  if (registro.dados.fatura && registro.lead_id && !(arqFatura && await anexarFaturaAoLead(registro.lead_id, arqFatura))) avisoExtra += ' (⚠ o arquivo da fatura não foi guardado na ficha do cliente)';
  if (adminLogado && propostaItem.personalizado && typeof custoDoKit === 'function' && custoDoKit(propostaItem) != null) {
    const { error: eC } = await sb.rpc('registrar_custo_kit_personalizado', { p_orcamento: data.id, p_custo: custoDoKit(propostaItem) });
    if (eC) { console.error('Custo do kit:', eC); avisoExtra = ' (⚠ custo do kit não foi gravado: ' + eC.message + ')'; }
  }
  ultimoOrcamentoId = data.id;
  _ultimoSalvoOrc = { chave: chaveOrc, em: Date.now(), id: data.id };
  statusProposta(`✅ Orçamento nº ${data.id} salvo — ${fmt(registro.valor_final)}` + avisoExtra, avisoExtra ? 'aviso' : 'ok');
  linkFichaCliente(registro.lead_id);
}
// atalho para a ficha do cliente no CRM (só para quem tem acesso ao CRM: admin e vendas internas)
function linkFichaCliente(leadId) {
  const st = document.getElementById('proposta-status');
  if (!st || !leadId || !perfil || !(perfil.admin || perfil.papel === 'interno')) return;
  const a = document.createElement('a');
  a.href = 'crm.html?lead=' + leadId; a.textContent = '📋 Abrir a ficha do cliente';
  a.style.cssText = 'display:inline-block;margin-left:10px;padding:6px 14px;border-radius:8px;background:#60a5fa;color:#0b0b0b;font-weight:700;text-decoration:none';
  st.appendChild(a);
}

// ── REVISAR UMA PROPOSTA (CRM → index.html?revisar=Nº) ──────────────────────
// Abre a proposta salva com tudo preenchido. Ao salvar vira uma proposta NOVA ("revisão da Nº X");
// a original continua igual no histórico (é o PDF que o cliente recebeu).
let revisaoDe = null;
async function carregarRevisao(id) {
  const aviso = document.getElementById('aviso-crm');
  const msg = (t, erro) => { if (aviso) { aviso.textContent = t; aviso.style.display = 'block'; aviso.style.borderColor = erro ? '#f87171' : '#60a5fa'; } };
  const num = String(id).padStart(5, '0');
  msg('⏳ Abrindo a proposta Nº ' + num + ' para revisão…');
  const { data: o, error } = await sb.from('orcamentos').select('*').eq('id', id).maybeSingle();
  if (error || !o) { msg('⚠ Proposta Nº ' + num + ' não encontrada ou sem permissão para ver.', true); return; }
  const dd = o.dados || {}, snap = dd.kit || {}, c = dd.cliente || {};
  const tipo = o.tipo === 'nacional' ? 'nacional' : 'importado';
  const lista = tipo === 'importado' ? IMPORTADO : NACIONAL;
  let idx = lista.findIndex(k => snap.uid && k.uid === snap.uid);
  if (idx < 0 && !snap.personalizado) idx = lista.findIndex(k => k.nome === snap.nome && +k.kwp === +snap.kwp);
  if (idx < 0 && snap.personalizado && typeof colocarKitNaLista === 'function') { _kitEditando = JSON.parse(JSON.stringify(snap)); idx = colocarKitNaLista(_kitEditando, tipo);
    if (adminLogado) { const { data: cc } = await sb.from('orcamento_custos').select('custo_kit').eq('orcamento_id', id).maybeSingle(); if (cc && cc.custo_kit != null) custos[_kitEditando.uid] = +cc.custo_kit; }
  }
  if (idx < 0) { msg('⚠ O kit da proposta Nº ' + num + ' (' + (snap.nome || '?') + ') não está mais na tabela. Faça uma proposta nova.', true); return; }
  // região, tarifa e régua como estavam na proposta
  if (dd.regiao && dd.regiao.id && REGIOES.some(r => r.id === dd.regiao.id)) mudarRegiao(dd.regiao.id);
  const pre = (el, v) => { const e = document.getElementById(el); if (e && v != null && v !== '') e.value = v; };
  pre(tipo === 'importado' ? 'imp-tarifa' : 'input-tarifa', dd.tarifa); pre('imp-taxa-conc', dd.taxa); pre('prop-ligacao', dd.ligacao); pre('prop-cosip', dd.cosip);
  document.getElementById('slider-adicional').value = +dd.adicional || 0;
  document.getElementById('slider-desconto').value = +dd.desconto_pct || 0;
  trocarAbaPorNome(tipo);
  selecionarLinha(tipo, idx, lista[idx]);
  // cliente
  leadSelecionado = o.lead_id || null;
  const ldr = leadSelecionado ? await garantirLead(leadSelecionado) : null;
  const sl = document.getElementById('prop-lead'); if (sl && leadSelecionado) sl.value = leadSelecionado;
  if (leadSelecionado) { montarBuscaLead(); mostrarClienteEscolhido(); }
  pre('prop-nome', o.cliente_nome !== 'Cliente' ? o.cliente_nome : ''); pre('prop-email', o.email); pre('prop-telefone', telBonito(o.telefone || ''));
  pre('prop-cidade', o.cidade); pre('prop-cpf', dd.cpf_cnpj || c.cpf); pre('prop-endereco', c.endereco); pre('prop-cep', c.cep); pre('prop-uc', c.uc); pre('prop-concessionaria', c.concessionaria); pre('prop-titular-uc', c.titular_uc);
  // proposta antiga sem os dados do cliente (ex.: importada do Luvik): completa o que estiver vazio com a ficha do lead
  if (ldr) { const vazio = (el, v) => { const e = document.getElementById(el); if (e && !e.value && v) e.value = el === 'prop-telefone' ? telBonito(v) : v; };
    vazio('prop-nome', ldr.nome); vazio('prop-email', ldr.email); vazio('prop-telefone', ldr.telefone); vazio('prop-cidade', ldr.cidade); vazio('prop-cpf', ldr.cpf_cnpj);
    vazio('prop-endereco', ldr.endereco); vazio('prop-cep', ldr.cep); vazio('prop-uc', ldr.uc); vazio('prop-concessionaria', ldr.concessionaria); vazio('prop-titular-uc', ldr.titular_uc); }
  if (dd.conta_atual) sincronizarConta(String(dd.conta_atual), null);
  pre('prop-conta-meta', dd.conta_meta); pre('prop-consumo', dd.consumo_kwh);
  pre('prop-orientacao', dd.orientacao); pre('prop-estrutura', dd.estrutura);
  // itens, textos, fornecedor e conta
  if (Array.isArray(dd.itens) && dd.itens.length) pre('prop-itens', dd.itens.join('\n'));
  pre('prop-servico', dd.servico_desc); pre('prop-fornecedor', dd.fornecedor_id); preencherContasFornecedor(false); pre('prop-forn-conta', dd.fornecedor_conta_id); pre('prop-conta-pag', dd.conta_id);
  // valores: total da proposta salva e divisão kit / mão de obra
  document.querySelectorAll('input[name="modo-valor"]').forEach(r => r.checked = r.value === (dd.modo_valor || 'global'));
  const pf = document.getElementById('prop-preco-fechado'); if (pf) pf.checked = !!(dd.calculo && dd.calculo.precoFechado);
  if (o.tipo === 'importado') { definirPagamento(dd.boleto || { parcelas: 10, juros_mes: 0 }); atualizar(); }
  if (Math.abs(+o.valor_final - propostaCalc.valorFinal) > 0.009) definirTotalProposta(+o.valor_final);
  document.getElementById('prop-kit-txt').value = dd.valor_kit ? fmtReais(dd.valor_kit) : '';
  atualizarModoValor();
  calcularProducao(); avisoCpf();
  revisaoDe = id;
  msg('✏ Revisão da proposta Nº ' + num + ' (' + (o.cliente_nome || 'Cliente') + '). Ajuste o que precisar e clique em "Criar Orçamento": ela será salva como uma proposta nova e a Nº ' + num + ' continua no histórico.');
  setTimeout(() => document.getElementById('proposta-card').scrollIntoView({ behavior:'smooth', block:'start' }), 300);
}
