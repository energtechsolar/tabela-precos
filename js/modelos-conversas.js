// Eider Sistemas / CRM — Conversas: retomar a conversa com MENSAGEM MODELO depois de 24 h sem resposta do cliente.
// Regra da Meta: passadas 24 h da última mensagem do cliente, só sai mensagem modelo aprovada (template).
// A lista vem da função whatsapp-enviar ({ listar_modelos: true }) e o envio também ({ modelo: { nome, idioma, parametros } }).
// Só modelos com campos no corpo ({{1}}, {{2}}...) são oferecidos; o campo {{1}} já vem com o primeiro nome do cliente.
(function () {
  if (typeof renderChat !== 'function' || typeof CONVS === 'undefined') return;
  let painel = false, MODELOS = null, erro = '', sel = null, vals = [], convDoPainel = null, carregando = false;

  const conv = () => CONVS.find(x => x.id === aberta);
  const canalDe = c => (CANAIS || []).find(x => x.id === c.canal_id) || {};
  const primeiroNome = c => {
    const n = String(nomeConv(c) || '').replace(/[^\p{L}\s'-]/gu, ' ').trim().split(/\s+/)[0] || '';
    return n ? n.charAt(0).toUpperCase() + n.slice(1).toLowerCase() : '';
  };
  const preencher = (t, v) => String(t || '').replace(/\{\{\s*(\d+)\s*\}\}/g, (_, i) => v[+i - 1] || `{{${i}}}`);
  async function erroDe(error, data) {
    let r = data;
    if (error) { try { r = error.context && typeof error.context.json === 'function' ? await error.context.json() : null; } catch (_) { r = null; } }
    return { r, erro: error ? ((r && r.erro) || error.message) : (!data || !data.ok ? ((data && data.erro) || 'falha') : null) };
  }

  function htmlPainel(c) {
    if (erro) return `<div class="muted">⚠ ${esc(erro)}</div>`;
    if (!MODELOS) return '<div class="muted">⏳ carregando os modelos aprovados…</div>';
    if (!MODELOS.length) return '<div class="muted">Nenhum modelo aprovado para este número ainda.</div>';
    if (!sel) return '<div class="muted" style="margin-bottom:6px">Escolha o modelo:</div>' + MODELOS.map((m, i) =>
      `<div class="rapida" onclick="mcEscolher(${i})"><span style="min-width:0"><b>${esc(m.nome.replace(/_/g, ' '))}</b><div class="muted" style="white-space:normal">${esc(m.texto)}</div></span><span class="muted">${m.categoria === 'MARKETING' ? 'marketing' : 'utilidade'}</span></div>`).join('');
    let campos = '';
    for (let k = 1; k <= sel.n_param; k++) campos += `<label class="muted" style="display:block;margin-top:6px">Campo {{${k}}}${k === 1 ? ' (nome do cliente)' : ''}
      <input class="input" id="mc-${k}" value="${esc(vals[k - 1] ?? '')}" oninput="mcDigitou(${k - 1},this.value)" style="margin-top:2px"></label>`;
    return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="color:var(--amarelo)">${esc(sel.nome.replace(/_/g, ' '))}</b>
        <button class="btn btn-sec btn-p" onclick="mcVoltar()">← Outro modelo</button></div>
      ${campos}
      <div class="muted" style="margin-top:8px">Vai assim para o cliente:</div>
      <div id="mc-previa" style="background:#14532d;border-radius:8px;padding:8px 10px;margin-top:4px;white-space:pre-wrap">${esc(preencher(sel.texto, vals))}</div>
      ${sel.categoria === 'MARKETING' ? '<div class="muted" style="margin-top:6px;font-size:12px">Modelo de marketing: a Meta cobra por envio e pode segurar a mensagem se o cliente já recebeu muitas de empresas.</div>' : ''}
      <div style="margin-top:8px;text-align:right"><button class="btn" id="mc-enviar" onclick="mcEnviar()">Enviar mensagem modelo</button></div>`;
  }

  const _chat = renderChat;
  renderChat = function () {
    _chat.apply(this, arguments);
    const c = conv(); if (!c) return;
    if (convDoPainel !== c.id) { painel = false; sel = null; vals = []; convDoPainel = c.id; }
    const aviso = document.querySelector('#chat .aviso-janela');
    if (!aviso || canalDe(c).provedor !== 'meta') return;   // dentro das 24 h a conversa é livre: nada a fazer
    aviso.innerHTML = aviso.innerHTML.replace(' (em breve aqui)', '');
    aviso.insertAdjacentHTML('beforeend', `<div style="margin-top:6px"><button class="btn btn-p" onclick="mcAlternar()">📋 ${painel ? 'Fechar' : 'Retomar conversa (mensagem modelo)'}</button></div>`);
    if (painel) aviso.insertAdjacentHTML('afterend', `<div class="rapidas" id="mc-painel" style="padding:8px 10px">${htmlPainel(c)}</div>`);
  };

  window.mcAlternar = async function () {
    painel = !painel; sel = null; vals = [];
    const c = conv();
    if (painel && !MODELOS && c && !carregando) {
      carregando = true; erro = ''; renderChat(false);
      const { data, error } = await sb.functions.invoke('whatsapp-enviar', { body: { conversa_id: c.id, listar_modelos: true } });
      const { r, erro: e } = await erroDe(error, data);
      if (!e && r) MODELOS = (r.modelos || []).filter(m => m.suportado); else erro = e || 'não foi possível carregar os modelos';
      carregando = false;
    }
    renderChat(false);
  };
  window.mcEscolher = function (i) { const c = conv(); sel = MODELOS[i]; vals = sel.n_param ? [c ? primeiroNome(c) : ''] : []; renderChat(false); };
  window.mcVoltar = function () { sel = null; vals = []; renderChat(false); };
  window.mcDigitou = function (i, v) { vals[i] = v; const p = $('mc-previa'); if (p && sel) p.textContent = preencher(sel.texto, vals); };
  window.mcEnviar = async function () {
    const c = conv(); if (!c || !sel) return;
    const ps = []; for (let k = 0; k < sel.n_param; k++) ps.push(String(vals[k] || '').trim());
    if (ps.some(x => !x)) { alert('Preencha todos os campos do modelo.'); return; }
    if (!confirm(`Enviar a mensagem modelo "${sel.nome.replace(/_/g, ' ')}" para ${nomeConv(c)}?\n\n${preencher(sel.texto, ps)}`)) return;
    const btn = $('mc-enviar'); if (btn) btn.disabled = true;
    const { data, error } = await sb.functions.invoke('whatsapp-enviar', { body: { conversa_id: c.id, modelo: { nome: sel.nome, idioma: sel.idioma, parametros: ps } } });
    const { r, erro: e } = await erroDe(error, data);
    if (r && r.mensagem && !MSGS.some(x => x.id === r.mensagem.id)) MSGS.push(r.mensagem);
    if (e) { alert('⚠ Mensagem modelo não enviada: ' + e); renderChat(true); return; }
    painel = false; sel = null; vals = []; renderChat(true);
    if (typeof toastProp === 'function') toastProp('✅ Mensagem modelo enviada. Quando o cliente responder, a conversa livre abre de novo.');
  };
})();
