// Eider Sistemas / CRM — tela Equipe: em "💰 A receber por pessoa" mostra também quantos dias (e instalações) estão em aberto,
// isto é, os mesmos lançamentos que formam o valor de "Diárias / instalações" (meses ainda não pagos no Financeiro).
(function () {
  if (typeof renderAReceber !== 'function' || typeof aReceberDe !== 'function') return;
  const num = v => String(Math.round(v * 10) / 10).replace('.', ',');
  const _r = renderAReceber;
  renderAReceber = function () {
    const out = _r.apply(this, arguments);
    const tab = document.querySelector('#a-receber table');
    if (!tab) return out;
    // mesma lista e ordem da tela
    const linhas = PES.map(x => ({ p: x, r: aReceberDe(x.id) })).filter(o => o.r.total > 0.004 || o.r.semValor).sort((a, b) => b.r.total - a.r.total);
    const th = tab.querySelector('thead tr th');
    if (th) th.insertAdjacentHTML('afterend', '<th class="num" title="Dias e instalações lançados e ainda não pagos">Dias em aberto</th>');
    let tDias = 0, tInst = 0;
    [...tab.querySelectorAll('tbody tr')].forEach((tr, i) => {
      const o = linhas[i];
      let cel = '';
      if (o) {
        const dias = o.r.lans.filter(x => x.tipo === 'dia').reduce((a, x) => a + (+x.quantidade || 0), 0);
        const inst = o.r.lans.filter(x => x.tipo === 'instalacao').reduce((a, x) => a + (+x.quantidade || 1), 0);
        tDias += dias; tInst += inst;
        cel = [dias ? num(dias) + (dias === 1 ? ' dia' : ' dias') : '', inst ? inst + (inst === 1 ? ' instalação' : ' instalações') : ''].filter(Boolean).join(' · ') || '—';
      } else cel = [tDias ? num(tDias) + ' dias' : '', tInst ? tInst + ' inst.' : ''].filter(Boolean).join(' · ');   // linha do total
      tr.firstElementChild.insertAdjacentHTML('afterend', `<td class="num">${cel}</td>`);
    });
    return out;
  };
  if (typeof render === 'function' && typeof PES !== 'undefined' && PES.length) try { render(); } catch (_) { /* tela ainda carregando */ }
})();
