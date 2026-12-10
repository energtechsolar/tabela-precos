// Eider Sistemas / CRM — Financeiro → aba "⬇ Contas a receber": lista de todas as parcelas a receber (cliente, parcela,
// vencimento e valor), com filtro por mês de vencimento, situação e busca pelo nome do cliente.
// Usa os dados que a tela já carregou (REC = tabela recebimentos) e o mesmo botão "✔ Recebi" da tela.
(function () {
  if (typeof REC === 'undefined' || typeof trocarAba !== 'function' || !document.querySelector('.abas')) return;
  const F = { mes: '', situacao: 'aberto', busca: '', tipo: '', cond: '' };
  // condição de pagamento fechada na venda (leads.pagamento_tipo) → para filtrar boleto, parcelamento direto, financiamento…
  const condDe = x => { const l = (typeof GANHOS !== 'undefined' ? GANHOS : []).find(g => g.id === x.lead_id); return (l && l.pagamento_tipo) || ''; };
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const mesNome = ym => ym && ym !== 'sem' ? MESES[+ym.slice(5, 7) - 1] + '/' + ym.slice(0, 4) : 'Sem data';
  const chave = x => (x.vencimento || '').slice(0, 7) || 'sem';
  const sem = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  // aba e área
  const btn = document.createElement('button');
  btn.className = 'aba'; btn.dataset.aba = 'receber'; btn.textContent = '⬇ Contas a receber';
  btn.onclick = () => trocarAba('receber');
  const abaFluxo = document.querySelector('.aba[data-aba="fluxo"]');
  abaFluxo.after(btn);
  const area = document.createElement('div');
  area.id = 'aba-receber'; area.style.display = 'none';
  document.getElementById('aba-fluxo').after(area);

  // o campo "Mês" do topo não vale nesta aba (ela tem o próprio filtro)
  const campoMes = document.getElementById('f-mes') && document.getElementById('f-mes').closest('label');
  const _trocar = trocarAba;
  trocarAba = function (a) {
    area.style.display = a === 'receber' ? '' : 'none';
    if (campoMes) campoMes.style.visibility = a === 'receber' ? 'hidden' : '';
    if (a !== 'receber') return _trocar.apply(this, arguments);
    aba = a;
    document.querySelectorAll('.aba').forEach(b => b.classList.toggle('ativa', b.dataset.aba === a));
    ['fluxo', 'hist', 'saude', 'caixa', 'obras', 'fixos', 'param'].forEach(k => { const el = document.getElementById('aba-' + k); if (el) el.style.display = 'none'; });
    render();
  };
  const _render = render;
  render = function () { if (aba === 'receber') return renderReceber(); return _render.apply(this, arguments); };

  function renderReceber() {
    const hoje = hojeISO();
    const base = REC.filter(x => (F.situacao === 'todas' ? true : F.situacao === 'recebidas' ? !!x.recebido_em : !x.recebido_em)
      && (!F.tipo || x.tipo === F.tipo) && (!F.cond || condDe(x) === F.cond));
    // meses que existem (para o filtro), com quantidade
    const porMes = {};
    base.forEach(x => { const k = chave(x); porMes[k] = (porMes[k] || 0) + 1; });
    const meses = Object.keys(porMes).sort((a, b) => a < b ? -1 : 1);   // 'sem' fica por último
    if (F.mes && F.mes !== 'atrasadas' && !(F.mes in porMes)) F.mes = '';
    const busca = sem(F.busca).trim();
    const lista = base.filter(x => {
      if (F.mes === 'atrasadas') { if (x.recebido_em || !x.vencimento || x.vencimento >= hoje) return false; }
      else if (F.mes !== '' && chave(x) !== F.mes) return false;
      return !busca || sem(nomeCli(x)).includes(busca) || sem(x.descricao).includes(busca);
    }).sort((a, b) => (a.vencimento || '9') < (b.vencimento || '9') ? -1 : (a.vencimento || '9') > (b.vencimento || '9') ? 1 : sem(nomeCli(a)) < sem(nomeCli(b)) ? -1 : 1);
    const total = lista.reduce((s, x) => s + +(x.recebido_em ? (x.valor_recebido ?? x.valor) : x.valor), 0);
    const atrasado = lista.filter(x => !x.recebido_em && x.vencimento && x.vencimento < hoje).reduce((s, x) => s + +x.valor, 0);
    const clientes = new Set(lista.map(x => x.lead_id || nomeCli(x))).size;
    const nAtras = REC.filter(x => !x.recebido_em && x.vencimento && x.vencimento < hoje).length;
    // linhas agrupadas por mês de vencimento, com subtotal
    let grupoAtual = null, linhas = '';
    const subtotal = k => lista.filter(x => chave(x) === k).reduce((s, x) => s + +(x.recebido_em ? (x.valor_recebido ?? x.valor) : x.valor), 0);
    lista.forEach(x => {
      const k = chave(x);
      if (k !== grupoAtual) { grupoAtual = k; linhas += `<tr class="grp"><td colspan="4">${esc(mesNome(k))}</td><td class="num">${fmtR(subtotal(k))}</td><td></td></tr>`; }
      const atr = !x.recebido_em && x.vencimento && x.vencimento < hoje;
      const sit = x.recebido_em ? `<span class="tag ok">recebido ${dBR(x.recebido_em)}</span>` : atr ? '<span class="tag atraso">atrasado</span>' : (x.vencimento ? '' : '<span class="tag">sem data</span>');
      linhas += `<tr class="${atr ? 'atraso' : ''}"><td>${linkCli(x) || '<span class="muted">—</span>'}</td>
        <td>${esc(TIPOS_REC[x.tipo] || x.tipo || '')}${x.descricao ? '<br><span class="muted">' + esc(x.descricao) + '</span>' : ''}${condDe(x) && typeof PAG_TIPOS !== 'undefined' ? '<br><span class="tag">' + esc(PAG_TIPOS[condDe(x)] || condDe(x)) + '</span>' : ''}</td>
        <td style="white-space:nowrap">${dBR(x.vencimento)}</td><td>${sit}</td>
        <td class="num">${fmtR(x.recebido_em ? (x.valor_recebido ?? x.valor) : x.valor)}</td>
        <td class="num">${x.recebido_em ? '' : `<button class="btn btn-verde btn-p" onclick="receber(${x.id})">✔ Recebi</button>`}</td></tr>`;
    });
    const opt = (v, t) => `<option value="${esc(v)}"${F.mes === v ? ' selected' : ''}>${esc(t)}</option>`;
    area.innerHTML = (typeof avisosReceber === 'function' ? avisosReceber() : '') + `
      <style>#aba-receber tr.grp td { background:#151515; color:var(--amarelo); font-weight:700; font-size:12px; text-transform:uppercase; letter-spacing:.05em; }
        #aba-receber .filtros { display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:12px; }
        #aba-receber .filtros .input { width:auto; }</style>
      <div class="kpis">
        <div class="kpi"><div class="kpi-val">${fmtR(total)}</div><div class="kpi-lbl">${F.situacao === 'recebidas' ? 'recebido' : F.situacao === 'todas' ? 'total' : 'a receber'} na seleção</div></div>
        <div class="kpi"><div class="kpi-val">${lista.length}</div><div class="kpi-lbl">parcelas · ${clientes} cliente(s)</div></div>
        ${F.situacao !== 'recebidas' ? `<div class="kpi ${atrasado > 0 ? 'verm' : ''}"><div class="kpi-val">${fmtR(atrasado)}</div><div class="kpi-lbl">atrasado na seleção</div></div>` : ''}
      </div>
      <div class="card">
        <div class="filtros">
          <input class="input" id="rcb-busca" placeholder="🔎 Buscar cliente" value="${esc(F.busca)}" oninput="rcbFiltro('busca', this.value)" style="min-width:220px">
          <select class="input" onchange="rcbFiltro('mes', this.value)">
            ${opt('', 'Todos os meses')}${F.situacao !== 'recebidas' && nAtras ? opt('atrasadas', '⚠ Só atrasadas (' + nAtras + ')') : ''}
            ${meses.map(k => opt(k, mesNome(k) + ' (' + porMes[k] + ')')).join('')}
          </select>
          <select class="input" onchange="rcbFiltro('tipo', this.value)" title="Tipo da parcela">
            <option value="">Todos os tipos</option>${Object.entries(TIPOS_REC).map(([k, t]) => `<option value="${k}"${F.tipo === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}
          </select>
          <select class="input" onchange="rcbFiltro('cond', this.value)" title="Condição de pagamento fechada na venda">
            <option value="">Todas as condições</option>${Object.entries(typeof PAG_TIPOS !== 'undefined' ? PAG_TIPOS : {}).map(([k, t]) => `<option value="${k}"${F.cond === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}
          </select>
          <select class="input" onchange="rcbFiltro('situacao', this.value)">
            <option value="aberto"${F.situacao === 'aberto' ? ' selected' : ''}>Em aberto</option>
            <option value="recebidas"${F.situacao === 'recebidas' ? ' selected' : ''}>Já recebidas</option>
            <option value="todas"${F.situacao === 'todas' ? ' selected' : ''}>Todas</option>
          </select>
        </div>
        <div class="tabela-wrap"><table><thead><tr><th>Cliente</th><th>Parcela</th><th>Vencimento</th><th></th><th class="num">Valor</th><th></th></tr></thead>
          <tbody>${linhas || '<tr><td colspan="6" class="vazio">Nenhuma conta a receber com esse filtro.</td></tr>'}</tbody></table></div>
        <p class="muted" style="margin-top:8px">As parcelas são lançadas na ficha do cliente (CRM → 💰 Recebimentos). O filtro de mês usa a data de vencimento.</p>
      </div>`;
  }
  window.rcbFiltro = (campo, v) => {
    F[campo] = v;
    renderReceber();
    if (campo === 'busca') { const i = document.getElementById('rcb-busca'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  };
})();
