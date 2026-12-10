// Eider Sistemas / CRM — cadastro de equipamentos (módulos e inversores) com leitura automática do datasheet.
// Usado na tela Equipamentos e no Projeto GD. Precisa de: sb e SUPABASE_URL (js/comum.js).
// Tabela public.equipamentos · PDFs na pasta privada "datasheets" · leitura pela função ler-datasheet (IA).
(function () {
  const $e = id => document.getElementById(id);
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = x => { const v = +String(x ?? '').replace(',', '.'); return isFinite(v) && String(x ?? '').trim() !== '' ? v : null; };

  const CAMPOS = {
    modulo: [
      ['pmax_w', 'Potência (Wp)'], ['vmp_v', 'Vmp (V)'], ['imp_a', 'Imp (A)'], ['voc_v', 'Voc (V)'], ['isc_a', 'Isc (A)'], ['eficiencia_pct', 'Eficiência (%)'],
      ['celulas', 'Células'], ['comprimento_mm', 'Comprimento (mm)'], ['largura_mm', 'Largura (mm)'], ['espessura_mm', 'Espessura (mm)'], ['peso_kg', 'Peso (kg)'],
      ['coef_pmax', 'Coef. temp. Pmax (%/°C)'], ['coef_voc', 'Coef. temp. Voc (%/°C)'], ['coef_isc', 'Coef. temp. Isc (%/°C)'],
      ['tensao_max_sistema_v', 'Tensão máx. do sistema (V)'], ['fusivel_serie_a', 'Fusível série máx. (A)'], ['tecnologia', 'Tecnologia', 'txt'],
    ],
    inversor: [
      ['potencia_ca_w', 'Potência CA (W)'], ['pot_cc_max_w', 'Potência CC máx. (W)'], ['tensao_cc_max_v', 'Tensão CC máx. (V)'],
      ['mppt_min_v', 'MPPT mín. (V)'], ['mppt_max_v', 'MPPT máx. (V)'], ['tensao_partida_v', 'Tensão de partida (V)'], ['n_mppt', 'Nº de MPPTs'],
      ['strings_por_mppt', 'Strings por MPPT', 'txt'], ['corrente_max_mppt_a', 'Corrente máx. por MPPT (A)', 'txt'], ['isc_max_mppt_a', 'Isc máx. por MPPT (A)', 'txt'],
      ['tensao_ca', 'Tensão CA', 'txt'], ['fases', 'Fases (mono/bi/tri)', 'txt'], ['corrente_ca_max_a', 'Corrente CA máx. (A)'],
      ['eficiencia_max_pct', 'Eficiência máx. (%)'], ['eficiencia_eu_pct', 'Eficiência europeia (%)'], ['tipo_inversor', 'Tipo (on-grid/hibrido...)', 'txt'],
    ],
  };
  // campos essenciais para o projeto (ficam amarelos se vazios)
  const ESSENCIAIS = {
    modulo: ['pmax_w', 'vmp_v', 'imp_a', 'voc_v', 'isc_a', 'comprimento_mm', 'largura_mm', 'coef_voc', 'coef_isc'],
    inversor: ['potencia_ca_w', 'tensao_cc_max_v', 'mppt_min_v', 'mppt_max_v', 'n_mppt', 'corrente_max_mppt_a', 'corrente_ca_max_a'],
  };

  async function listar(tipo, todos) {
    let q = sb.from('equipamentos').select('*').order('fabricante').order('modelo');
    if (tipo) q = q.eq('tipo', tipo);
    if (!todos) q = q.eq('ativo', true);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }
  const rotulo = e => `${e.fabricante} ${e.modelo}` + (e.tipo === 'modulo' && e.dados?.pmax_w ? ` · ${e.dados.pmax_w} Wp` : e.tipo === 'inversor' && e.dados?.potencia_ca_w ? ` · ${(e.dados.potencia_ca_w / 1000).toLocaleString('pt-BR')} kW` : '');

  function estilos() {
    if ($e('eq-css')) return;
    const st = document.createElement('style'); st.id = 'eq-css';
    st.textContent = `
      #eq-ov { position:fixed; inset:0; background:rgba(0,0,0,.75); z-index:120; display:flex; align-items:flex-start; justify-content:center; padding:20px 10px; overflow:auto; }
      #eq-ov .eq-box { background:#1a1a1a; color:#e0e0e0; border:1px solid #2e2e2e; border-radius:12px; padding:16px; width:min(760px,100%); font-family:Arial, sans-serif; }
      #eq-ov h3 { color:#FFC107; margin:0 0 10px; font-size:17px; }
      #eq-ov label { display:block; font-size:11px; color:#8a8a8a; margin:6px 0 2px; }
      #eq-ov input, #eq-ov select { width:100%; background:#222; color:#e0e0e0; border:1px solid #2e2e2e; border-radius:6px; padding:6px 8px; font-size:13px; box-sizing:border-box; }
      #eq-ov input.falta { border-color:#a16207; background:#2a2108; }
      #eq-ov .g3 { display:grid; grid-template-columns:repeat(3,1fr); gap:6px 10px; }
      #eq-ov .g2 { display:grid; grid-template-columns:1fr 1fr; gap:6px 10px; }
      #eq-ov .bt { background:#222; color:#e0e0e0; border:1px solid #2e2e2e; border-radius:8px; padding:8px 12px; cursor:pointer; font-size:13px; }
      #eq-ov .bt.p { background:#FFC107; color:#111; border-color:#FFC107; font-weight:700; }
      #eq-ov .bt.v { background:#166534; color:#fff; border-color:#166534; font-weight:700; }
      #eq-ov .msg { font-size:12px; margin:8px 0; min-height:16px; }
      #eq-ov .drop { border:2px dashed #555; border-radius:10px; padding:14px; text-align:center; cursor:pointer; margin-bottom:8px; }
      #eq-ov .drop:hover { border-color:#FFC107; }
      @media (max-width:600px) { #eq-ov .g3 { grid-template-columns:1fr 1fr; } }`;
    document.head.appendChild(st);
  }

  // abre o cadastro (novo ou edição). aoSalvar(registro) é chamado depois de gravar.
  function abrirCadastro(tipo, existente, aoSalvar) {
    estilos();
    tipo = existente ? existente.tipo : (tipo === 'inversor' ? 'inversor' : 'modulo');
    let pdfPath = existente ? existente.datasheet_path : null, variantes = [];
    const ov = $e('eq-ov') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'eq-ov' }));
    const d = (existente && existente.dados) || {};
    ov.innerHTML = `<div class="eq-box">
      <h3>${existente ? '✏️ Editar' : '+ Novo'} ${tipo === 'modulo' ? 'módulo fotovoltaico' : 'inversor'}</h3>
      <div class="drop" id="eq-drop">📄 <b>Enviar datasheet (PDF)</b> — a IA lê e preenche os campos<br><span style="font-size:12px;color:#8a8a8a">${pdfPath ? 'Já tem datasheet guardado. Envie outro para substituir.' : 'Clique ou arraste o PDF aqui'}</span>
        <input type="file" id="eq-pdf" accept="application/pdf,.pdf" style="display:none"></div>
      <div class="msg" id="eq-msg"></div>
      <div id="eq-var" style="display:none"><label>O datasheet tem vários modelos — escolha o que vocês usam</label><select id="eq-var-sel"></select></div>
      <div class="g2"><div><label>Fabricante *</label><input id="eq-fab" value="${esc(existente?.fabricante || '')}"></div><div><label>Modelo *</label><input id="eq-mod" value="${esc(existente?.modelo || '')}"></div></div>
      <div class="g3" id="eq-campos">${CAMPOS[tipo].map(([k, r]) => `<div><label>${r}</label><input data-k="${k}" value="${esc(d[k] ?? '')}"></div>`).join('')}</div>
      <p style="font-size:12px;color:#8a8a8a;margin:10px 0 0">Campos em amarelo são necessários para o projeto e não foram encontrados: confira no datasheet. A IA não inventa valores.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="button" class="bt v" id="eq-salvar">💾 Salvar equipamento</button>
        ${pdfPath ? '<button type="button" class="bt" id="eq-ver">📄 Ver datasheet</button>' : ''}
        <button type="button" class="bt" id="eq-fechar">Cancelar</button>
      </div></div>`;
    ov.style.display = 'flex';
    const msg = (t, cor) => { const m = $e('eq-msg'); m.textContent = t; m.style.color = cor || '#e0e0e0'; };
    const marcarFaltas = () => ov.querySelectorAll('#eq-campos input').forEach(i => i.classList.toggle('falta', ESSENCIAIS[tipo].includes(i.dataset.k) && !i.value.trim()));
    const preencher = dv => { ov.querySelectorAll('#eq-campos input').forEach(i => { const x = dv[i.dataset.k]; i.value = x === null || x === undefined ? '' : x; }); if (dv.modelo) $e('eq-mod').value = dv.modelo; marcarFaltas(); };
    marcarFaltas();
    ov.querySelectorAll('#eq-campos input').forEach(i => i.addEventListener('input', marcarFaltas));
    $e('eq-fechar').onclick = () => { ov.style.display = 'none'; };
    if ($e('eq-ver')) $e('eq-ver').onclick = () => verDatasheet(pdfPath);
    $e('eq-var-sel').onchange = e => preencher(variantes[+e.target.value]);
    const drop = $e('eq-drop');
    drop.onclick = () => $e('eq-pdf').click();
    drop.ondragover = e => { e.preventDefault(); drop.style.borderColor = '#FFC107'; };
    drop.ondragleave = () => { drop.style.borderColor = ''; };
    drop.ondrop = e => { e.preventDefault(); drop.style.borderColor = ''; if (e.dataTransfer.files[0]) enviar(e.dataTransfer.files[0]); };
    $e('eq-pdf').onchange = e => { if (e.target.files[0]) enviar(e.target.files[0]); };

    async function enviar(f) {
      if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) { msg('⚠ Envie o datasheet em PDF.', '#f87171'); return; }
      if (f.size > 9 * 1024 * 1024) { msg('⚠ PDF maior que 9 MB.', '#f87171'); return; }
      msg('⏳ Enviando o PDF…');
      const nome = f.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9._-]+/g, '-').slice(-80);
      const path = `${tipo}/${Date.now()}-${nome}`;
      const up = await sb.storage.from('datasheets').upload(path, f, { contentType: 'application/pdf' });
      if (up.error) { msg('⚠ Não consegui guardar o PDF: ' + up.error.message, '#f87171'); return; }
      pdfPath = path;
      msg('🤖 Lendo o datasheet (uns 20 a 40 segundos)…');
      const { data: ses } = await sb.auth.getSession();
      let r;
      try {
        r = await fetch(`${SUPABASE_URL}/functions/v1/ler-datasheet`, { method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (ses?.session?.access_token || '') },
          body: JSON.stringify({ path, tipo }) }).then(x => x.json());
      } catch (e) { msg('⚠ Sem conexão com a leitura. O PDF ficou guardado; preencha à mão.', '#f87171'); return; }
      if (!r || !r.ok) { msg('⚠ ' + ((r && r.erro) || 'Falha na leitura.') + ' O PDF ficou guardado; preencha à mão.', '#f87171'); return; }
      const dd = r.dados; variantes = dd.variantes || [];
      if (dd.fabricante && !$e('eq-fab').value.trim()) $e('eq-fab').value = dd.fabricante;
      $e('eq-var').style.display = variantes.length > 1 ? '' : 'none';
      $e('eq-var-sel').innerHTML = variantes.map((x, i) => `<option value="${i}">${esc(x.modelo)}${x.pmax_w ? ' · ' + x.pmax_w + ' W' : x.potencia_ca_w ? ' · ' + x.potencia_ca_w + ' W' : ''}</option>`).join('');
      if (variantes.length) preencher(variantes[0]);
      msg(`✓ Datasheet lido${variantes.length > 1 ? ` (${variantes.length} modelos — escolha acima)` : ''}. Confira os valores antes de salvar.${dd.observacoes ? ' Obs.: ' + dd.observacoes : ''}`, '#4ade80');
    }

    $e('eq-salvar').onclick = async () => {
      const fab = $e('eq-fab').value.trim(), mod = $e('eq-mod').value.trim();
      if (!fab || !mod) { msg('⚠ Preencha fabricante e modelo.', '#f87171'); return; }
      const dados = {};
      CAMPOS[tipo].forEach(([k, , t]) => { const v = ov.querySelector(`#eq-campos input[data-k="${k}"]`).value.trim(); dados[k] = t === 'txt' ? (v || null) : num(v); });
      const reg = { tipo, fabricante: fab, modelo: mod, dados, datasheet_path: pdfPath, atualizado_em: new Date().toISOString() };
      msg('⏳ Salvando…');
      const q = existente ? sb.from('equipamentos').update(reg).eq('id', existente.id).select().single()
                          : sb.from('equipamentos').insert(reg).select().single();
      const { data, error } = await q;
      if (error) { msg('⚠ ' + (/duplicate|unique/i.test(error.message) ? 'Esse fabricante + modelo já está cadastrado.' : /row-level|permission/i.test(error.message) ? 'Só engenharia e administrador podem cadastrar.' : error.message), '#f87171'); return; }
      ov.style.display = 'none';
      if (aoSalvar) aoSalvar(data);
    };
  }
  async function verDatasheet(path) {
    if (!path) return;
    const { data, error } = await sb.storage.from('datasheets').createSignedUrl(path, 600);
    if (error || !data) { alert('Não foi possível abrir o datasheet.'); return; }
    window.open(data.signedUrl, '_blank', 'noopener');
  }
  window.Equip = { listar, rotulo, abrirCadastro, verDatasheet, CAMPOS };
})();
