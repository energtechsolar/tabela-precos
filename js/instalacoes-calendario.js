// Eider Sistemas / CRM — Instalações: mini calendário do mês na ficha de programação.
// Ao programar (ou editar) uma obra, mostra o mês com a ocupação de cada dia: livre, 1 obra, 2 ou mais obras;
// domingo, sábado (só manual) e feriado em cinza. Clicar no dia preenche a data. Os dias em que alguém
// da equipe marcada já está escalado ficam com um aviso.
(function () {
  if (typeof abrirProg !== 'function') return;
  const st = document.createElement('style');
  st.textContent = `
    .mcal{background:var(--card2,#1e1e1e);border:1px solid var(--borda,#2e2e2e);border-radius:12px;padding:10px 12px;margin-top:10px}
    .mcal-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;font-weight:700}
    .mcal-top button{background:none;border:1px solid var(--borda,#2e2e2e);color:var(--texto,#e0e0e0);border-radius:8px;width:34px;height:30px;cursor:pointer}
    .mcal-g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center}
    .mcal-g .sem{font-size:11px;color:var(--cinza,#888);padding-bottom:2px}
    .mcal-d{position:relative;border:1px solid transparent;border-radius:8px;padding:5px 0 7px;cursor:pointer;font-size:13px;background:#151515;color:var(--texto,#e0e0e0)}
    .mcal-d:hover{border-color:var(--amarelo,#FFC107)}
    .mcal-d.fora{visibility:hidden}
    .mcal-d.off{opacity:.38}
    .mcal-d.hoje{border-color:#555}
    .mcal-d.sel{background:var(--amarelo,#FFC107);color:#111;font-weight:700}
    .mcal-d i{position:absolute;left:50%;bottom:2px;transform:translateX(-50%);width:6px;height:6px;border-radius:50%}
    .mcal-d.l1 i{background:#4caf50}.mcal-d.l2 i{background:#ffb300}.mcal-d.l3 i{background:#ef5350}
    .mcal-d.conf::after{content:'!';position:absolute;top:0;right:3px;font-size:10px;color:#ef5350;font-weight:800}
    .mcal-leg{display:flex;flex-wrap:wrap;gap:10px;font-size:11px;color:var(--cinza,#888);margin-top:8px}
    .mcal-leg b{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px;vertical-align:middle}
    .mcal-info{font-size:12px;color:var(--cinza,#888);margin-top:6px;min-height:1.3em}`;
  document.head.appendChild(st);

  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const cache = {};            // 'AAAA-MM' -> programações do mês
  let mesVisto = null, progId = null;

  async function doMes(ym) {
    if (cache[ym]) return cache[ym];
    const [a, m] = ym.split('-').map(Number);
    const ini = ym + '-01', fim = isoLocal(new Date(a, m, 0));
    const { data, error } = await sb.from('programacao').select('id, data, tipo, status, periodo, equipe_ids, projeto_id, lead_id, cliente_id, obra_nome')
      .gte('data', ini).lte('data', fim).in('status', ['prevista', 'programada', 'realizada']).neq('tipo', 'nao_trabalhado').limit(1000);
    if (error) { console.warn('mini calendário:', error.message); return []; }
    return (cache[ym] = data || []);
  }
  const feriado = iso => (typeof FERIADOS !== 'undefined' && FERIADOS || []).find(f => f.data === iso && !f.sabado);

  async function desenhar() {
    const box = document.getElementById('mcal'); if (!box || !$('pg-data')) return;
    const sel = $('pg-data').value || hojeISO();
    if (!mesVisto) mesVisto = sel.slice(0, 7);
    const lista = await doMes(mesVisto);
    if (!document.getElementById('mcal')) return;
    const [a, m] = mesVisto.split('-').map(Number);
    const pessoas = [...document.querySelectorAll('.pg-pes:checked')].map(i => +i.value);
    const primeiro = new Date(a, m - 1, 1).getDay(), dias = new Date(a, m, 0).getDate(), hoje = hojeISO();
    let h = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(d => `<div class="sem">${d}</div>`).join('');
    for (let i = 0; i < primeiro; i++) h += '<div class="mcal-d fora"></div>';
    for (let d = 1; d <= dias; d++) {
      const iso = mesVisto + '-' + String(d).padStart(2, '0'), wd = new Date(a, m - 1, d).getDay();
      const doDia = lista.filter(x => x.data === iso && x.id !== progId);
      const obras = doDia.filter(x => x.tipo === 'instalacao').length, outras = doDia.length - obras;
      const fer = feriado(iso), off = wd === 0 || wd === 6 || !!fer;
      const conf = pessoas.length && doDia.some(x => (x.equipe_ids || []).some(p => pessoas.includes(p)));
      const nivel = !doDia.length ? 'l1' : obras >= 2 ? 'l3' : 'l2';
      const dica = (fer ? fer.nome + '. ' : wd === 6 ? 'Sábado: só programação manual. ' : wd === 0 ? 'Domingo. ' : '')
        + (doDia.length ? `${obras} instalação(ões)${outras ? ' + ' + outras + ' outra(s) atividade(s)' : ''}` : 'Livre')
        + (conf ? ' · alguém da equipe marcada já está escalado' : '');
      h += `<div class="mcal-d ${off ? 'off' : nivel} ${iso === sel ? 'sel' : ''} ${iso === hoje ? 'hoje' : ''} ${conf ? 'conf' : ''}" data-d="${iso}" title="${esc(dica)}">${d}${off && !doDia.length ? '' : '<i></i>'}</div>`;
    }
    box.querySelector('.mcal-g').innerHTML = h;
    box.querySelector('.mcal-mes').textContent = MESES[m - 1] + ' de ' + a;
  }
  function info(iso) {
    const el = document.querySelector('#mcal .mcal-info'); if (!el) return;
    const lista = cache[iso.slice(0, 7)] || [];
    const doDia = lista.filter(x => x.data === iso && x.id !== progId);
    el.textContent = doDia.length ? dBR(iso) + ': ' + doDia.map(x => {
      const o = typeof obraDe === 'function' ? obraDe(x) : { nome: x.obra_nome || 'obra' };
      return (x.tipo === 'instalacao' ? '🔧 ' : '• ') + o.nome + ((x.equipe_ids || []).length ? ' (' + x.equipe_ids.map(p => primeiro(nomeP(p))).join(', ') + ')' : '');
    }).join(' · ') : dBR(iso) + ': livre';
  }

  const _abrir = abrirProg;
  abrirProg = function (id, pre) {
    const r = _abrir.apply(this, arguments);
    try {
      const dt = $('pg-data');
      if (!dt || dt.disabled) return r;
      progId = id || null; mesVisto = (dt.value || hojeISO()).slice(0, 7);
      const grade = dt.closest('.grade');
      grade.insertAdjacentHTML('afterend', `<div class="mcal" id="mcal">
        <div class="mcal-top"><button type="button" data-n="-1" aria-label="Mês anterior">◀</button><span class="mcal-mes"></span><button type="button" data-n="1" aria-label="Próximo mês">▶</button></div>
        <div class="mcal-g"></div>
        <div class="mcal-leg"><span><b style="background:#4caf50"></b>livre</span><span><b style="background:#ffb300"></b>1 obra/atividade</span><span><b style="background:#ef5350"></b>2+ obras</span><span style="color:#ef5350;font-weight:700">!</span><span>equipe marcada ocupada</span><span>cinza: domingo, sábado e feriado</span></div>
        <div class="mcal-info"></div></div>`);
      const box = document.getElementById('mcal');
      box.addEventListener('click', e => {
        const b = e.target.closest('button[data-n]');
        if (b) { const [a, m] = mesVisto.split('-').map(Number); const d = new Date(a, m - 1 + +b.dataset.n, 1); mesVisto = isoLocal(d).slice(0, 7); desenhar(); return; }
        const dia = e.target.closest('.mcal-d[data-d]'); if (!dia) return;
        dt.value = dia.dataset.d; dt.dispatchEvent(new Event('change', { bubbles: true }));
        if (typeof avisoConflito === 'function') avisoConflito();
        info(dia.dataset.d); desenhar();
      });
      dt.addEventListener('change', () => { mesVisto = (dt.value || hojeISO()).slice(0, 7); desenhar(); });
      document.querySelectorAll('.pg-pes').forEach(c => c.addEventListener('change', desenhar));
      desenhar().then(() => info(dt.value || hojeISO()));
    } catch (e) { console.warn('mini calendário:', e); }
    return r;
  };
  // programação salva, cancelada ou excluída: o mês é lido de novo na próxima abertura
  const _carregar = typeof carregar === 'function' ? carregar : null;
  if (_carregar) carregar = function () { for (const k in cache) delete cache[k]; return _carregar.apply(this, arguments); };
})();
