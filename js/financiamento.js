// Eider Sistemas / CRM — etapa "Financiamento" = venda fechada aguardando liberação (banco ou aprovação do projeto).
// · Ao entrar na coluna: o mesmo quadro do Ganho (proposta fechada e forma de pagamento); a proposta fica ligada.
// · Ficha: checklist (Projeto Epagri · Documentação entregue ao banco · Recurso liberado · Compra do material),
//   documentos, contrato e projeto, como no Ganho. "✅ Liberado → Ganho" usa a data da liberação.
// · Card: progresso 🏦 n/4. O projeto de engenharia existe também nesta etapa (banco: função projeto_do_ganho).
// · Financeiro: só conta como venda quando vira Ganho (na data da liberação).
(function () {
  if (typeof mudarEtapa !== 'function' || typeof ETAPAS === 'undefined' || typeof abrirGanho !== 'function') return;
  const ehFin = e => ETAPAS.some(([id, nome]) => id === e && /financ/i.test(nome || ''));
  const FIN = {};            // lead → checklist (leads.financiamento)
  let carregando = false, alvoFin = null, paraGanho = false, modoFin = false;
  const R = v => (+v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const dBr = d => d ? d.slice(0, 10).split('-').reverse().join('/') : '';
  const passos = f => [!!(f && f.epagri), !!(f && f.doc_banco_em), !!(f && f.liberado_em), !!(f && f.material_em)].filter(Boolean).length;

  async function carregarFin() {
    if (carregando) return; carregando = true;
    try {
      const ids = leads.filter(l => ehFin(l.etapa) && !(l.id in FIN)).map(l => l.id);
      if (ids.length) {
        const { data } = await sb.from('leads').select('id, financiamento').in('id', ids);
        ids.forEach(id => { FIN[id] = {}; });
        (data || []).forEach(x => { FIN[x.id] = x.financiamento || {}; });
        render();
        if (fichaId && ids.includes(fichaId)) abrirFicha(fichaId, true);
      }
    } finally { carregando = false; }
  }

  // card: progresso do checklist
  const _card = cardLead;
  cardLead = function (l) {
    let h = _card(l);
    if (ehFin(l.etapa)) {
      const f = FIN[l.id], n = passos(f);
      h = h.replace('<div class="lead-tags">', `<div class="lead-tags"><span class="tag ${f && f.liberado_em ? 'resp' : 'hoje'}" title="Projeto Epagri · Documentação no banco · Recurso liberado · Compra do material">🏦 ${f ? n : '…'}/4</span>`);
    }
    return h;
  };
  const _render = render;
  render = function () { const r = _render.apply(this, arguments); if (leads.some(l => ehFin(l.etapa) && !(l.id in FIN))) carregarFin(); return r; };

  // mudar de etapa
  const _mudar = mudarEtapa;
  mudarEtapa = async function (id, etapa, extra) {
    const l = leads.find(x => x.id === id);
    if (!l) return;
    if (ehFin(etapa) && !ehFin(l.etapa) && !(extra && extra.finOk)) { alvoFin = etapa; abrirGanho(id); modalFin(true); return; }
    if (ehFin(etapa) && extra && extra.finOk) {
      delete extra.finOk;
      const prox = new Date(); prox.setDate(prox.getDate() + 10); prox.setHours(9, 0, 0, 0);
      const mud = { etapa, atualizado_em: new Date().toISOString(), proximo_contato: prox.toISOString(), ...extra };
      if (!l.responsavel_email) mud.responsavel_email = perfil.email;
      const ant = { ...l };
      Object.assign(l, mud, { etapa_em: new Date().toISOString() }); render();
      const { error } = await sb.from('leads').update(mud).eq('id', id);
      if (error) { Object.assign(l, ant); render(); alert('Não foi possível mudar a etapa: ' + error.message); return; }
      if (!(id in FIN)) FIN[id] = {};
      if (typeof carregarProjetos === 'function') await carregarProjetos();
      if (fichaId === id) abrirFicha(id, true);
      return;
    }
    // saiu do Financiamento para uma etapa aberta (não Ganho): desfaz a proposta fechada, como no Ganho
    if (ehFin(l.etapa) && etapa !== l.etapa && etapa !== 'ganho' && !ehFin(etapa)) {
      const r = await _mudar.call(this, id, etapa, extra);
      if (l.etapa === etapa && l.orcamento_ganho_id) { await sb.from('leads').update({ orcamento_ganho_id: null }).eq('id', id); l.orcamento_ganho_id = null; }
      if (typeof carregarProjetos === 'function') await carregarProjetos();
      return r;
    }
    if (etapa === 'ganho' && !(extra && extra.ganhoOk)) paraGanho = true;   // arrastou para Ganho: é ganho de verdade
    return _mudar.apply(this, arguments);
  };

  // quadro do Ganho reaproveitado
  const modal = () => document.querySelector('#ov-ganho .modal');
  function modalFin(on) {
    const m = modal(); if (!m) return;
    const h = m.querySelector('h3'), p = m.querySelector('p.muted'), b = m.querySelector('.acoes .btn-verde');
    if (!m.dataset.orig) m.dataset.orig = JSON.stringify([h && h.textContent, p && p.textContent, b && b.textContent]);
    const [th, tp, tb] = JSON.parse(m.dataset.orig);
    if (h) h.textContent = on ? '🏦 Venda fechada — aguardando liberação' : th;
    if (p) p.textContent = on ? 'A venda fica na coluna Financiamento até o recurso ser liberado (ou o projeto aprovado). Só entra no financeiro como venda na data da liberação.' : tp;
    if (b) b.textContent = on ? 'Confirmar e mover para Financiamento' : tb;
  }
  const _abrirGanho = abrirGanho;
  abrirGanho = function (id) { const r = _abrirGanho.apply(this, arguments); const l = leads.find(x => x.id === id); modoFin = !!alvoFin || (!paraGanho && !!l && ehFin(l.etapa)); paraGanho = false; modalFin(modoFin); return r; };
  const _fechar = fecharGanho;
  fecharGanho = function () { alvoFin = null; modoFin = false; modalFin(false); return _fechar.apply(this, arguments); };
  const _confirmar = confirmarGanho;
  confirmarGanho = async function () {
    const id = ganhoId, l = leads.find(x => x.id === id);
    if (!id || !l || !modoFin) { modalFin(false); return _confirmar.apply(this, arguments); }
    modoFin = false;
    const prop = +document.getElementById('ganho-prop').value || null, pag = document.getElementById('ganho-pag').value.trim() || null;
    const tipo = typeof ganhoTipoAtual === 'function' ? ganhoTipoAtual() : null;
    document.getElementById('ov-ganho').classList.remove('visivel'); ganhoId = null;
    const destino = alvoFin; alvoFin = null; modalFin(false);
    const dados = { orcamento_ganho_id: prop, forma_pagamento: pag, pagamento_tipo: tipo };
    if (destino) {
      await mudarEtapa(id, destino, { finOk: true, ...dados });
      const p = orcs.find(o => o.id === prop);
      await sb.from('lead_eventos').insert({ lead_id: id, texto: '🏦 Venda fechada — aguardando liberação' + (p ? ' · proposta Nº ' + String(p.id).padStart(5, '0') + ' · ' + R(p.valor_final) : '') + (pag ? ' · ' + pag : '') });
    } else {   // "alterar" na ficha de quem já está em Financiamento
      const { error } = await sb.from('leads').update({ ...dados, atualizado_em: new Date().toISOString() }).eq('id', id);
      if (error) { alert('Não foi possível salvar: ' + error.message); return; }
      Object.assign(l, dados); render();
    }
    abrirFicha(id, true);
  };

  // ficha: checklist + o mesmo bloco do Ganho (documentos, contrato, projeto)
  const _blocoDocs = blocoDocs;
  blocoDocs = function (l) {
    if (!ehFin(l.etapa)) return _blocoDocs.apply(this, arguments);
    if (!(l.id in FIN)) { carregarFin(); return '<h3>🏦 Aguardando liberação</h3><div class="muted">Carregando…</div>'; }
    const f = FIN[l.id] || {}, sel = v => (f.epagri || '') === v ? ' selected' : '';
    const ok = b => b ? '✅' : '⬜';
    const ganho = blocoGanho(l).replace('<h3>🏆 Negócio ganho</h3>', '');
    return `<h3>🏦 Aguardando liberação <span class="muted" style="font-size:12px;font-weight:400">${passos(f)}/4</span></h3>
      <div style="background:#0f1a2a;border:1px solid #1e3a5f;border-radius:10px;padding:10px 12px">
        <div class="fin-l">${ok(f.epagri)} Projeto Epagri <select class="select" id="fin-epagri" style="width:auto;margin-left:auto"><option value="">—</option><option value="sim"${sel('sim')}>Sim</option><option value="nao"${sel('nao')}>Não</option><option value="na"${sel('na')}>Não se aplica</option></select></div>
        <div class="fin-l">${ok(f.doc_banco_em)} Documentação entregue ao banco <input class="input" type="date" id="fin-doc" value="${f.doc_banco_em || ''}" style="width:auto;margin-left:auto"></div>
        <div class="fin-l">${ok(f.liberado_em)} Recurso liberado <input class="input" type="date" id="fin-lib" value="${f.liberado_em || ''}" style="width:auto;margin-left:auto"><input class="input" id="fin-lib-v" placeholder="Valor R$" value="${f.liberado_valor != null ? String(f.liberado_valor).replace('.', ',') : ''}" style="width:130px"></div>
        <div class="fin-l">${ok(f.material_em)} Compra do material <input class="input" type="date" id="fin-mat" value="${f.material_em || ''}" style="width:auto;margin-left:auto"></div>
        <div class="acoes" style="margin-top:8px"><button class="btn btn-sec" onclick="finSalvar(${l.id})">💾 Salvar checklist</button>
          <button class="btn btn-verde" onclick="finLiberado(${l.id})">✅ Liberado → mover para Ganho</button></div>
        <div id="fin-msg" style="font-size:13px;margin-top:6px"></div>
        <p class="muted" style="font-size:12px;margin-top:4px">A venda só entra no financeiro (kit, comissão, Simples) quando passar para Ganho, com a data da liberação.</p>
      </div>
      <style>.fin-l{display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid #1e3a5f;flex-wrap:wrap}</style>
      ${ganho}`;
  };
  const lerChecklist = () => {
    const v = id => (document.getElementById(id) || {}).value || '';
    const val = v('fin-lib-v').replace(/[R$\s.]/g, '').replace(',', '.');
    return { epagri: v('fin-epagri') || null, doc_banco_em: v('fin-doc') || null, liberado_em: v('fin-lib') || null,
      liberado_valor: val && isFinite(+val) ? +val : null, material_em: v('fin-mat') || null };
  };
  const msgFin = (t, erro) => { const m = document.getElementById('fin-msg'); if (m) { m.textContent = t; m.style.color = erro ? 'var(--vermelho)' : 'var(--verde)'; } };
  window.finSalvar = async function (id, silencioso) {
    const f = lerChecklist();
    const { error } = await sb.from('leads').update({ financiamento: f, atualizado_em: new Date().toISOString() }).eq('id', id);
    if (error) { msgFin('⚠ ' + error.message, true); return false; }
    FIN[id] = f;
    if (!silencioso) { await sb.from('lead_eventos').insert({ lead_id: id, texto: '🏦 Checklist do financiamento: ' + [f.epagri && 'Epagri ' + ({ sim: 'sim', nao: 'não', na: 'não se aplica' }[f.epagri]), f.doc_banco_em && 'documentação no banco ' + dBr(f.doc_banco_em), f.liberado_em && 'liberado ' + dBr(f.liberado_em) + (f.liberado_valor ? ' (' + R(f.liberado_valor) + ')' : ''), f.material_em && 'material comprado ' + dBr(f.material_em)].filter(Boolean).join(' · ') });
      render(); abrirFicha(id, true); setTimeout(() => msgFin('✅ Checklist salvo'), 200); }
    return true;
  };
  window.finLiberado = async function (id) {
    const f = lerChecklist(), l = leads.find(x => x.id === id); if (!l) return;
    if (!f.liberado_em) { msgFin('⚠ Preencha a data em que o recurso foi liberado (é a data da venda no financeiro).', true); return; }
    if (!l.orcamento_ganho_id) { msgFin('⚠ Escolha a proposta fechada (link "alterar" abaixo) antes de mover para Ganho.', true); return; }
    if (!confirm('Mover para Ganho com data da venda ' + dBr(f.liberado_em) + '? Aí entram no financeiro o kit, a comissão e o Simples.')) return;
    if (!(await finSalvar(id, true))) return;
    await _mudar(id, 'ganho', { ganhoOk: true, orcamento_ganho_id: l.orcamento_ganho_id, forma_pagamento: l.forma_pagamento, pagamento_tipo: l.pagamento_tipo });
    const quando = f.liberado_em + 'T12:00:00-03:00';
    const { error } = await sb.from('leads').update({ etapa_em: quando }).eq('id', id);
    if (!error) l.etapa_em = new Date(quando).toISOString();
    await sb.from('lead_eventos').insert({ lead_id: id, texto: '🏆 Recurso liberado em ' + dBr(f.liberado_em) + (f.liberado_valor ? ' (' + R(f.liberado_valor) + ')' : '') + ' — negócio ganho.' });
    render(); abrirFicha(id, true);
  };
  if (Array.isArray(leads) && leads.length) carregarFin();
})();
