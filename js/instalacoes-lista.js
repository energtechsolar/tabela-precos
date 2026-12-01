// Eider Sistemas / CRM — tela Instalações: modo de visualização (📅 Calendário / 📋 Lista), busca por nome e regra do sábado.
// • Lista: todas as programações com a data, de qualquer semana (padrão: instalações a partir de hoje), com filtros
//   de tipo e situação. Clicar abre a programação na semana dela.
// • Busca: digita o nome do cliente/obra (ou cidade) e a lista mostra tudo o que bate, de qualquer data.
// • Sábado: a programação automática (repetir nos próximos dias úteis, empurrar por chuva, data sugerida para continuar
//   uma obra não concluída) pula sábado e domingo. No sábado só entra o que for agendado à mão (com confirmação).
(function () {
  if (typeof carregar !== 'function' || typeof render !== 'function' || typeof obraDe !== 'function' || !document.getElementById('semana')) return;

  // ── sábado fora da programação automática ──
  // As contas de "dia útil" da tela usam a lista FERIADOS: os sábados entram nela marcados (sabado: true).
  function marcarSabados() {
    if (!Array.isArray(FERIADOS) || FERIADOS.some(f => f.sabado)) return;
    let d = somaDias(hojeISO(), -120);
    while (deIso(d).getDay() !== 6) d = somaDias(d, 1);
    for (let i = 0; i < 110; i++, d = somaDias(d, 7)) FERIADOS.push({ data: d, nome: 'Sábado', abrangencia: 'sabado', sabado: true });
  }
  // "repetir nos próximos dias úteis" (formulário): pula sábado, domingo e feriado
  proximoUtil = function (iso) { let d = somaDias(iso, 1); while ([0, 6].includes(deIso(d).getDay()) || (FERIADOS || []).some(f => f.data === d)) d = somaDias(d, 1); return d; };
  // avisos ao agendar à mão num sábado: a pergunta fala de sábado (não de "domingo ou feriado")
  const _confirm = window.confirm.bind(window);
  window.confirm = function (t) {
    const m = String(t || '').match(/^Sáb (\d{2}\/\d{2}\/\d{4}) é domingo ou feriado\. (.*)$/);
    if (m && !(FERIADOS || []).some(f => !f.sabado && f.data === m[1].split('/').reverse().join('-'))) t = 'Sábado ' + m[1] + ': a programação automática não usa sábado. ' + m[2];
    return _confirm(t);
  };
  if (typeof planejarReag === 'function') {
    const _plan = planejarReag;
    planejarReag = async function () {
      const r = await _plan.apply(this, arguments);
      if (REAG && REAG.para && deIso(REAG.para).getDay() === 6) {
        const av = [...document.querySelectorAll('#reag-corpo .status-msg.erro')].find(e => /domingo ou feriado/.test(e.textContent));
        if (av) av.textContent = '⚠ O novo dia é sábado (só se for combinado). As atividades empurradas pulam o sábado.';
      }
      return r;
    };
  }

  // ── modo de visualização e busca ──
  const L = { modo: 'calendario', tipo: 'instalacao', sit: 'proximas', busca: '', dados: null, carregando: false };
  try { const g = JSON.parse(localStorage.getItem('inst_vista') || 'null'); if (g) { L.modo = g.modo || L.modo; L.tipo = g.tipo ?? L.tipo; L.sit = g.sit || L.sit; } } catch (_) { /* sem armazenamento */ }
  const guardar = () => { try { localStorage.setItem('inst_vista', JSON.stringify({ modo: L.modo, tipo: L.tipo, sit: L.sit })); } catch (_) { /* sem armazenamento */ } };
  const sem = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  const st = document.createElement('style');
  st.textContent = `
    .vista-sel { display:inline-flex; border:1px solid var(--borda); border-radius:8px; overflow:hidden; }
    .vista-sel button { background:var(--card2); color:var(--texto); border:none; padding:8px 12px; font-family:'Barlow',sans-serif; font-weight:700; font-size:13px; cursor:pointer; }
    .vista-sel button.ativo { background:var(--amarelo); color:#111; }
    #inst-busca { width:220px; }
    #lista-inst .filtros { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px; }
    #lista-inst .filtros .input { width:auto; }
    #lista-inst table { width:100%; border-collapse:collapse; font-size:13px; }
    #lista-inst th { text-align:left; font-size:11px; letter-spacing:.05em; text-transform:uppercase; color:var(--muted); font-weight:600; padding:7px 8px; border-bottom:1px solid var(--borda); white-space:nowrap; }
    #lista-inst td { padding:8px; border-bottom:1px solid #242424; vertical-align:middle; }
    #lista-inst tr.clic { cursor:pointer; } #lista-inst tr.clic:hover td { background:#202020; }
    #lista-inst tr.mes td { background:#151515; color:var(--amarelo); font-weight:700; font-size:12px; text-transform:uppercase; letter-spacing:.05em; }
    #lista-inst .sab { color:var(--laranja); font-weight:700; }
    @media (max-width:560px) { #inst-busca { width:100%; } }
    html.inst-admin #card-dias-equipe { display:none !important; }`;
  document.head.appendChild(st);

  const barra = document.querySelector('#conteudo > .abas');
  const nav = [...barra.querySelectorAll('button')].filter(b => /mudarSemana|irHoje/.test(b.getAttribute('onclick') || ''));
  const titulo = document.getElementById('titulo-semana');
  const sel = document.createElement('span'); sel.className = 'vista-sel';
  sel.innerHTML = '<button type="button" data-m="calendario">📅 Calendário</button><button type="button" data-m="lista">📋 Lista</button>';
  sel.onclick = e => { const b = e.target.closest('button'); if (b) trocarModo(b.dataset.m); };
  const busca = document.createElement('input');
  busca.className = 'input'; busca.id = 'inst-busca'; busca.placeholder = '🔎 Buscar cliente ou cidade'; busca.autocomplete = 'off';
  busca.oninput = () => { L.busca = busca.value; if (L.busca.trim() && L.modo !== 'lista') trocarModo('lista', true); else desenharLista(); };
  barra.prepend(sel, busca);
  const lista = document.createElement('div');
  lista.id = 'lista-inst'; lista.className = 'card'; lista.style.display = 'none';
  document.getElementById('semana').after(lista);

  function aplicarModo() {
    const emLista = L.modo === 'lista';
    sel.querySelectorAll('button').forEach(b => b.classList.toggle('ativo', b.dataset.m === L.modo));
    document.getElementById('semana').style.display = emLista ? 'none' : '';
    nav.forEach(b => { b.style.display = emLista ? 'none' : ''; });
    if (titulo) titulo.style.display = emLista ? 'none' : '';
    lista.style.display = emLista ? '' : 'none';
  }
  function trocarModo(m, semGuardar) {
    L.modo = m; if (!semGuardar) guardar();
    aplicarModo();
    if (m === 'lista') buscarLista();
  }

  // todas as programações (fora "não trabalhado"), com nome da obra
  async function buscarLista() {
    if (L.carregando) return;
    L.carregando = true;
    lista.innerHTML = '<div class="muted">⏳ Carregando…</div>';
    const out = [];
    for (let de = 0; ; de += 1000) {
      const { data, error } = await sb.from('programacao').select('*').neq('tipo', 'nao_trabalhado').order('data').order('id').range(de, de + 999);
      if (error) { lista.innerHTML = '<div class="status-msg erro">⚠ ' + esc(error.message) + '</div>'; L.carregando = false; return; }
      out.push(...data);
      if (data.length < 1000) break;
    }
    // nomes dos clientes que a semana aberta ainda não carregou
    const falta = [...new Set(out.map(x => x.lead_id || ((PROJ.find(p => p.id === x.projeto_id) || {}).lead_id)).filter(id => id && !LEADS[id]))];
    for (let i = 0; i < falta.length; i += 300) {
      const { data } = await sb.from('leads').select('id, nome, telefone, cidade, endereco, forma_pagamento, pagamento_tipo').in('id', falta.slice(i, i + 300));
      (data || []).forEach(l => { LEADS[l.id] = l; });
    }
    L.dados = out; L.carregando = false;
    desenharLista();
  }

  const SIT = { proximas: 'A partir de hoje (em aberto)', atrasadas: 'Passadas sem confirmar', realizadas: 'Realizadas', todas: 'Todas' };
  function desenharLista() {
    if (L.modo !== 'lista') return;
    if (!L.dados) { buscarLista(); return; }
    const hoje = hojeISO(), q = sem(L.busca).trim();
    const itens = L.dados.filter(x => {
      if (L.tipo && x.tipo !== L.tipo) return false;
      if (!q) {   // sem busca vale o filtro de situação; com busca, procura em tudo
        if (L.sit === 'proximas' && !(ABERTA(x.status) && x.data >= hoje)) return false;
        if (L.sit === 'atrasadas' && !(ABERTA(x.status) && x.data < hoje)) return false;
        if (L.sit === 'realizadas' && x.status !== 'realizada') return false;
      } else {
        const o = obraDe(x);
        if (!sem(o.nome + ' ' + o.cidade + ' ' + (x.obra_nome || '')).includes(q)) return false;
      }
      return true;
    });
    if (L.sit === 'realizadas' && !q) itens.reverse();   // realizadas: mais recentes primeiro
    let mesAtual = null, linhas = '';
    const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    itens.forEach(x => {
      const m = x.data.slice(0, 7);
      if (m !== mesAtual) { mesAtual = m; linhas += `<tr class="mes"><td colspan="6">${MES[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}</td></tr>`; }
      const o = obraDe(x), t = TIPOS[x.tipo] || TIPOS.outro, w = deIso(x.data).getDay();
      const sit = x.status === 'realizada' ? '<span class="tag ok">✅ realizada</span>' : x.status === 'cancelada' ? '<span class="tag">cancelada</span>'
        : x.status === 'nao_concluida' ? '<span class="tag lar">não concluída</span>' : x.status === 'prevista' ? '<span class="tag azul">🕓 prevista</span>'
        : x.data < hoje ? '<span class="tag lar">⏳ confirmar</span>' : '<span class="tag">programada</span>';
      linhas += `<tr class="clic" onclick="irParaProg(${x.id}, '${x.data}')">
        <td style="white-space:nowrap"><span class="${w === 6 || w === 0 ? 'sab' : ''}">${DIAS[w]}</span> ${dBR(x.data)}${x.periodo !== 'dia' ? '<br><span class="muted">' + esc(PERIODOS[x.periodo] || x.periodo) + '</span>' : ''}</td>
        <td>${t[0]} ${esc(t[1])}</td><td><b>${esc(o.nome)}</b></td><td class="muted">${esc(o.cidade)}</td>
        <td>${esc((x.equipe_ids || []).map(nomeP).map(primeiro).join(', ')) || '<span class="muted">—</span>'}</td><td>${sit}</td></tr>`;
    });
    const optT = Object.entries(TIPOS).map(([k, v]) => `<option value="${k}"${L.tipo === k ? ' selected' : ''}>${v[0]} ${v[1]}</option>`).join('');
    const optS = Object.entries(SIT).map(([k, v]) => `<option value="${k}"${L.sit === k ? ' selected' : ''}>${v}</option>`).join('');
    lista.innerHTML = `
      <div class="filtros">
        <select class="input" onchange="instLista('tipo', this.value)"><option value=""${!L.tipo ? ' selected' : ''}>Todos os tipos</option>${optT}</select>
        <select class="input" onchange="instLista('sit', this.value)" ${q ? 'disabled title="Com a busca, mostra todas as datas"' : ''}>${optS}</select>
        <span class="muted" style="align-self:center">${itens.length} programação(ões)${q ? ' com "' + esc(L.busca.trim()) + '" (todas as datas)' : ''}</span>
      </div>
      <div style="overflow-x:auto"><table><thead><tr><th>Data</th><th>Tipo</th><th>Cliente / obra</th><th>Cidade</th><th>Equipe</th><th>Situação</th></tr></thead>
        <tbody>${linhas || '<tr><td colspan="6" class="muted" style="text-align:center;padding:16px">Nada encontrado.</td></tr>'}</tbody></table></div>
      <p class="muted" style="margin-top:8px;font-size:12px">Clique numa linha para abrir a programação na semana dela.</p>`;
  }
  window.instLista = (campo, v) => { L[campo] = v; guardar(); desenharLista(); };

  // depois de cada carga da semana: sábados marcados e a lista atualizada (se estiver aberta)
  const _carregar = carregar;
  carregar = async function () {
    const r = await _carregar.apply(this, arguments);
    marcarSabados();
    // "Dias trabalhados da equipe": o admin vê na tela Equipe (com valores); aqui fica para quem cuida das obras
    document.documentElement.classList.toggle('inst-admin', !!(typeof perfil !== 'undefined' && perfil && perfil.admin));
    if (L.modo === 'lista') { L.dados = null; buscarLista(); }
    return r;
  };
  // abrir uma programação pela lista: volta para o calendário, na semana dela
  if (typeof window.irParaProg === 'function') {
    const _ir = window.irParaProg;
    window.irParaProg = function () { if (L.modo === 'lista') { L.modo = 'calendario'; aplicarModo(); } return _ir.apply(this, arguments); };
  }
  marcarSabados();
  aplicarModo();
})();
