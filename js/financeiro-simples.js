// Eider Sistemas / CRM — Financeiro → "⬆ A pagar": o Simples Nacional vira UMA linha por guia (DAS, por vencimento),
// com o total estimado. "▸ composição" abre as vendas que formam o valor (cliente, serviços e imposto de cada uma).
// "✔ Paguei" pede o valor real da guia (vem do contador) e a data: marca todas as vendas daquela guia como pagas e anota
// o valor real e a diferença para o estimado. No banco nada muda de formato: cada venda continua com o seu imposto
// (a margem por obra segue igual); só a tela agrupa.
(function () {
  if (typeof renderFluxo !== 'function' || typeof PAG === 'undefined') return;
  const abertos = new Set();   // guias com a composição aberta (por vencimento)
  const ehSimples = x => x.tipo === 'imposto' && x.auto && !x.pago_em;
  const st = document.createElement('style');
  st.textContent = `
    tr.das-linha td { background:rgba(255,193,7,.05); }
    tr.das-linha .das-tog { background:none; border:none; color:var(--amarelo); cursor:pointer; font-size:13px; padding:0; }
    tr.das-item td { background:#151515; font-size:12px; }
    tr.das-item td:first-child { padding-left:22px; }`;
  document.head.appendChild(st);

  const _rf = renderFluxo;
  renderFluxo = function () {
    const r = _rf.apply(this, arguments);
    try { agrupar(); } catch (e) { console.warn('Simples agrupado:', e); }
    return r;
  };

  function agrupar() {
    // linhas do Simples que a tela desenhou em "A pagar" (botão Paguei → pagar(id))
    const botoes = [...document.querySelectorAll('#aba-fluxo button[onclick^="pagar("]')];
    const linhas = botoes.map(b => ({ tr: b.closest('tr'), x: PAG.find(p => p.id === +(b.getAttribute('onclick').match(/\d+/) || [])[0]) }))
      .filter(o => o.tr && o.x && ehSimples(o.x));
    if (!linhas.length) return;
    const hoje = hojeISO();
    const grupos = {};
    linhas.forEach(o => { const k = o.x.vencimento || 'sem'; (grupos[k] = grupos[k] || []).push(o); });
    Object.entries(grupos).forEach(([venc, ls]) => {
      const total = ls.reduce((a, o) => a + (+o.x.valor || 0), 0);
      const serv = ls.reduce((a, o) => a + servDe(o.x), 0);
      const vencido = venc !== 'sem' && venc < hoje;
      const aberto = abertos.has(venc);
      const est = ls.filter(o => /estimado/i.test(o.x.obs || '')).length;
      let html = `<tr class="das-linha ${vencido ? 'atraso' : ''}">
        <td>🧾 Simples Nacional <span class="tag auto">DAS</span></td>
        <td><button class="das-tog" onclick="dasAbrir('${venc}')">${aberto ? '▾' : '▸'} ${ls.length} venda(s) · composição</button>
          <br><span class="muted">Estimativa: 11,69% sobre ${fmtR(serv)} de serviços${est ? ' · ' + est + ' com serviço estimado (total − kit)' : ''}. Confira com a guia do contador.</span></td>
        <td>${venc === 'sem' ? '—' : dBR(venc)}${vencido ? ' <span class="tag atraso">vencido</span>' : ''}</td>
        <td class="num"><b>${fmtR(total)}</b></td>
        <td class="num"><button class="btn btn-verde btn-p" onclick="dasPagar('${venc}')">✔ Paguei a guia</button></td></tr>`;
      if (aberto) html += ls.map(o => `<tr class="das-item"><td>${linkCli(o.x) || esc(o.x.descricao || '')}</td>
          <td class="muted">Serviços ${fmtR(servDe(o.x))}${/estimado/i.test(o.x.obs || '') ? ' (estimado: total − custo do kit)' : ''}</td>
          <td></td><td class="num">${fmtR(o.x.valor)}</td><td></td></tr>`).join('');
      ls[0].tr.insertAdjacentHTML('beforebegin', html);
      ls.forEach(o => o.tr.remove());
    });
  }
  // "Serviços: 7.505,77" está na observação da conta automática
  function servDe(x) {
    const m = String(x.obs || '').match(/Servi[çc]os:?\s*R?\$?\s*([\d.]+,\d{2})/i);
    if (m) return numBR(m[1]) || 0;
    return Math.round((+x.valor || 0) / 0.1169 * 100) / 100;
  }
  const itensDa = venc => PAG.filter(x => ehSimples(x) && (x.vencimento || 'sem') === venc);

  window.dasAbrir = venc => { if (abertos.has(venc)) abertos.delete(venc); else abertos.add(venc); render(); };
  window.dasPagar = async function (venc) {
    const ls = itensDa(venc); if (!ls.length) return;
    const est = Math.round(ls.reduce((a, x) => a + (+x.valor || 0), 0) * 100) / 100;
    const v = prompt('Valor da guia do Simples (DAS) que o contador mandou.\nEstimado pelo CRM: ' + fmtR(est), est.toLocaleString('pt-BR', { minimumFractionDigits: 2 }));
    if (v === null) return;
    const real = numBR(v); if (!(real > 0)) { msg('⚠ Valor inválido.', true); return; }
    const d = prompt('Data do pagamento (DD/MM/AAAA):', dBR(hojeISO())); if (!d) return;
    const iso = paraISO(d); if (!iso) { msg('⚠ Data inválida.', true); return; }
    const dif = Math.round((real - est) * 100) / 100;
    const nota = 'DAS pago em ' + dBR(iso) + ': guia ' + fmtR(real) + ' · estimado ' + fmtR(est) + (dif ? ' · diferença ' + (dif > 0 ? '+' : '') + fmtR(dif) : '');
    for (const x of ls) {
      const obs = (x.obs ? x.obs + '\n' : '') + nota;
      const { error } = await sb.from('pagamentos').update({ pago_em: iso, obs }).eq('id', x.id);
      if (error) { msg('⚠ ' + error.message, true); render(); return; }
      x.pago_em = iso; x.obs = obs;
    }
    abertos.delete(venc);
    msg('✅ Guia do Simples registrada: ' + fmtR(real) + (dif ? ' (estimado ' + fmtR(est) + ', diferença ' + (dif > 0 ? '+' : '') + fmtR(dif) + ')' : '') + '.');
    render();
  };
  if (typeof render === 'function' && typeof aba !== 'undefined' && aba === 'fluxo' && PAG.length) try { render(); } catch (_) { /* tela carregando */ }
})();
