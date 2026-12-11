(function () {
// ══ Projeto GD — unifilar + memorial (inversores monofásicos, 1 QDCA com 1 disjuntor por inversor) ══
const $ = id => document.getElementById(id);
const v = id => ($(id).value || '').trim();
const n = id => +String($(id).value).replace(',', '.') || 0;
const num = x => +String(x ?? '').replace(',', '.') || 0;
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fmt = (x, d = 2) => (+x || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

// ── Regras Energtech ─────────────────────────────────────────────────
// cabo CA do inversor: até 3,3 kW 4 mm² · 5–6 kW 6 mm² · 7,5–8 kW 10 mm² · 10 kW 16 mm²
const caboCA = kw => kw <= 3.6 ? 4 : kw <= 6 ? 6 : kw < 10 ? 10 : 16;
// terra: 6 mm² até 6 kW; acima acompanha a fase (NBR 5410: até 16 mm² PE = fase; 16 < S ≤ 35 → 16)
const terraDe = s => s <= 6 ? 6 : s <= 16 ? s : 16;
const DISJ = [10, 16, 20, 25, 32, 40, 50, 63, 70, 80, 100, 125];
const disjCA = i => DISJ.find(d => d >= i * 1.25 - 0.01) || 125;   // próximo comercial ≥ 1,25 × Imáx
const SECOES = [4, 6, 10, 16, 25, 35, 50];
// cabo 0,6/1 kV HEPR 90 °C, eletroduto aparente (NBR 5410, método B1): 2 e 3 condutores carregados
const IZ2 = { 4: 42, 6: 54, 10: 75, 16: 100, 25: 133, 35: 164, 50: 198 };
const IZ3 = { 4: 37, 6: 48, 10: 66, 16: 88, 25: 117, 35: 144, 50: 175 };

const PAD = {
  mono220: { nome: 'monofásico 220 V (F+N)', fases: ['F'], vfn: 220, txt: 'F', P: dg => dg * 220 },
  bi220:   { nome: 'bifásico 220/127 V (2F+N)', fases: ['R', 'S'], vfn: 127, txt: '2F', P: dg => 2 * 127 * dg },
  bi380:   { nome: 'bifásico 380/220 V (2F+N)', fases: ['R', 'S'], vfn: 220, txt: '2F', P: dg => 2 * 220 * dg },
  tri380:  { nome: 'trifásico 380/220 V (3F+N)', fases: ['R', 'S', 'T'], vfn: 220, txt: '3F', P: dg => Math.sqrt(3) * 380 * dg },
  tri220:  { nome: 'trifásico 220/127 V (3F+N)', fases: ['R', 'S', 'T'], vfn: 127, txt: '3F', P: dg => Math.sqrt(3) * 220 * dg },
};
// opções de ligação de um inversor monofásico 220 V: F+N (rede 220 V fase-neutro) ou entre 2 fases (rede 127 V)
function opcoesFase(pad) {
  const p = PAD[pad];
  if (p.vfn === 220) return p.fases.map(f => f === 'F' ? 'F+N' : f + '+N');
  return p.fases.length === 2 ? ['R+S'] : ['R+S', 'S+T', 'T+R'];
}
const fasesDe = lig => lig.replace('+N', '').split('+').filter(f => f !== 'N');

// ── Inversores (lista editável) ──────────────────────────────────────
let INV = [
  { fab: 'PHB', mod: 'PHB5000D-NS', kw: 5, imax: '', impp: '80–550', ipart: '100', iin: '16/16', ef: '97,6%', s1: 6, s2: 6, fase: 'auto' },
  { fab: 'PHB', mod: 'PHB5000D-NS', kw: 5, imax: '', impp: '80–550', ipart: '100', iin: '16/16', ef: '97,6%', s1: 6, s2: 6, fase: 'auto' },
];
function addInv() { INV.push({ ...INV[INV.length - 1] || {}, fase: 'auto' }); renderInvs(); desenhar(); }
function delInv(i) { if (INV.length > 1) { INV.splice(i, 1); renderInvs(); desenhar(); } }
function renderInvs() {
  const ops = opcoesFase(v('pad'));
  INV.forEach(x => { if (x.fase !== 'auto' && !ops.includes(x.fase)) x.fase = 'auto'; });
  const campo = (i, k, rot, t = 'text', ex = '') => `<div><label>${rot}</label><input data-i="${i}" data-k="${k}" type="${t}" value="${esc(INV[i][k])}" ${ex}></div>`;
  $('invs').innerHTML = INV.map((x, i) => `<div class="inv">
    <div class="inv-topo"><span>Inversor ${i + 1}</span>${INV.length > 1 ? `<button type="button" onclick="delInv(${i})">remover</button>` : ''}</div>
    <label>Inversor do cadastro</label><div style="display:flex;gap:6px"><select data-i="${i}" data-k="eq" style="flex:1"><option value="">— escolher do cadastro —</option>${EQ.inversor.map(e => `<option value="${e.id}"${String(x.eq) === String(e.id) ? ' selected' : ''}>${esc(Equip.rotulo(e))}</option>`).join('')}</select><button type="button" title="Cadastrar inversor pelo datasheet" onclick="novoEquip('inversor', ${i})" style="width:auto;background:var(--card2);color:var(--amarelo);border:1px solid var(--amarelo);border-radius:6px;cursor:pointer">+ Novo</button></div>
    <div class="g2">${campo(i, 'fab', 'Fabricante')}${campo(i, 'mod', 'Modelo')}</div>
    <div class="g2">${campo(i, 'kw', 'Potência CA (kW)', 'number', 'step="0.1"')}${campo(i, 'imax', 'Corrente máx. saída (A)', 'number', 'step="0.1" placeholder="auto"')}</div>
    <div class="g2">${campo(i, 's1', 'Módulos MPPT 1', 'number')}${campo(i, 's2', 'Módulos MPPT 2 (0 = não usa)', 'number')}</div>
    <div class="g2">${campo(i, 'impp', 'Faixa MPPT (V)')}${campo(i, 'ipart', 'Tensão de partida (V)')}</div>
    <div class="g2">${campo(i, 'iin', 'Corrente máx. entrada (A)')}${campo(i, 'ef', 'Eficiência máx.')}</div>
    <label>Ligação (fase)</label><select data-i="${i}" data-k="fase"><option value="auto">Automática (equilibra as fases)</option>${ops.map(o => `<option${x.fase === o ? ' selected' : ''}>${o}</option>`).join('')}</select>
  </div>`).join('');
}
$('invs').addEventListener('input', ev => { const t = ev.target; if (t.dataset.k) { INV[+t.dataset.i][t.dataset.k] = t.value; desenhar(); } });
$('invs').addEventListener('change', ev => { const t = ev.target; if (!t.dataset.k) return; if (t.dataset.k === 'eq') { aplicarInversor(+t.dataset.i, t.value); return; } INV[+t.dataset.i][t.dataset.k] = t.value; desenhar(); });
$('pad').addEventListener('change', () => { renderInvs(); desenhar(); });
document.querySelectorAll('#form > input, #form > select, #form > textarea, #form .g2 input, #form .g2 select, #sbcc, #dpsn, #data, #estr, #conc').forEach(el => {
  if (!el.closest('#invs')) el.addEventListener('input', desenhar);
});

// ── Cadastro de equipamentos (js/equip-cat.js): escolher módulo e inversor preenche os dados do datasheet ──
let EQ = { modulo: [], inversor: [] };
const fmtBr = (x, d = 2) => (x === null || x === undefined) ? '' : String(+(+x).toFixed(d)).replace('.', ',');
async function carregarCatalogo() {
  if (typeof Equip === 'undefined' || typeof sb === 'undefined' || !sb) return;
  try { const { data } = await sb.auth.getSession(); if (!data || !data.session) return;
    EQ.modulo = await Equip.listar('modulo'); EQ.inversor = await Equip.listar('inversor'); } catch (e) { return; }
  const sel = $('mequip'), atual = sel.value;
  sel.innerHTML = '<option value="">— escolher do cadastro —</option>' + EQ.modulo.map(e => `<option value="${e.id}">${esc(Equip.rotulo(e))}</option>`).join('');
  sel.value = atual; renderInvs();
}
function aplicarModulo(id) {
  const e = EQ.modulo.find(x => String(x.id) === String(id)); if (!e) return;
  const d = e.dados || {}, put = (k, val) => { if (val !== null && val !== undefined && val !== '') $(k).value = val; };
  $('mequip').value = e.id; put('mfab', e.fabricante); put('mmod', e.modelo); put('mwp', d.pmax_w); put('mcel', d.celulas);
  put('mvmp', d.vmp_v); put('mimp', d.imp_a); put('mvoc', d.voc_v); put('misc', d.isc_a);
  if (d.comprimento_mm && d.largura_mm) $('mdim').value = `${d.comprimento_mm}x${d.largura_mm}${d.espessura_mm ? 'x' + d.espessura_mm : ''} mm`;
  if (d.eficiencia_pct) $('mef').value = fmtBr(d.eficiencia_pct, 2) + '%';
  put('mbv', d.coef_voc); put('mai', d.coef_isc);
  sujo = true; desenhar();
}
function aplicarInversor(i, id) {
  const e = EQ.inversor.find(x => String(x.id) === String(id)), x = INV[i]; if (!x) return;
  x.eq = id || '';
  if (e) {
    const d = e.dados || {};
    x.fab = e.fabricante; x.mod = e.modelo;
    if (d.potencia_ca_w) x.kw = +(d.potencia_ca_w / 1000).toFixed(2);
    if (d.corrente_ca_max_a) x.imax = d.corrente_ca_max_a;
    if (d.mppt_min_v && d.mppt_max_v) x.impp = `${d.mppt_min_v}–${d.mppt_max_v}`;
    if (d.tensao_partida_v) x.ipart = String(d.tensao_partida_v);
    if (d.corrente_max_mppt_a) x.iin = String(d.corrente_max_mppt_a);
    if (d.eficiencia_max_pct) x.ef = fmtBr(d.eficiencia_max_pct, 1) + '%';
    x.vcc = d.tensao_cc_max_v || ''; x.nmppt = d.n_mppt || ''; x.fases = d.fases || '';
  }
  sujo = true; renderInvs(); desenhar();
}
async function novoEquip(tipo, i) {
  Equip.abrirCadastro(tipo, null, async reg => {
    await carregarCatalogo();
    if (tipo === 'modulo') aplicarModulo(reg.id); else aplicarInversor(i, reg.id);
  });
}
// venda do CRM: tenta achar no cadastro o módulo (mesma potência e marca) e o inversor (mesma potência e marca)
function casarCatalogo(wp, marcaMod, kwInv, marcaInv) {
  const tem = (a, b) => a && b && String(a).toLowerCase().split(/[\s,]+/).some(p => p.length > 2 && String(b).toLowerCase().includes(p));
  if (wp && !$('mequip').value) {
    const c = EQ.modulo.filter(e => +e.dados?.pmax_w === +wp), m = c.filter(e => tem(marcaMod, e.fabricante));
    const esc1 = m.length === 1 ? m[0] : c.length === 1 ? c[0] : null; if (esc1) aplicarModulo(esc1.id);
  }
  if (kwInv) INV.forEach((x, i) => {
    if (x.eq) return;
    const c = EQ.inversor.filter(e => Math.abs((e.dados?.potencia_ca_w || 0) / 1000 - kwInv) < 0.05), m = c.filter(e => tem(marcaInv, e.fabricante));
    const esc1 = m.length === 1 ? m[0] : c.length === 1 ? c[0] : null; if (esc1) aplicarInversor(i, esc1.id);
  });
}

// ── Cálculo do sistema ───────────────────────────────────────────────
function calcular() {
  const pad = v('pad'), P = PAD[pad], wp = n('mwp'), dg = n('dg'), cp = n('cp') || '?';
  const ops = opcoesFase(pad);
  const carga = Object.fromEntries(P.fases.map(f => [f, 0]));
  const invs = INV.map((x, k) => {
    const kw = num(x.kw), iOut = num(x.imax) || kw * 1000 / 220, s1 = num(x.s1), s2 = num(x.s2);
    const cabo = caboCA(kw);
    return { ...x, k: k + 1, kw, iOut, s1, s2, nMod: s1 + s2, kwp: (s1 + s2) * wp / 1000, cabo, terra: terraDe(cabo), dj: disjCA(iOut) };
  });
  // ligação: fixas primeiro, depois as automáticas (maior potência primeiro) na fase mais leve
  invs.filter(x => x.fase !== 'auto' && ops.includes(x.fase)).forEach(x => { x.lig = x.fase; fasesDe(x.lig).forEach(f => carga[f] += x.iOut); });
  invs.filter(x => !x.lig).sort((a, b) => b.iOut - a.iOut).forEach(x => {
    // escolhe a ligação que deixa a fase mais carregada o mais baixa possível; empate → fases mais vazias
    let melhor = ops[0], best = [Infinity, Infinity];
    ops.forEach(o => {
      const fs = fasesDe(o), depois = Object.fromEntries(Object.entries(carga).map(([f, q]) => [f, q + (fs.includes(f) ? x.iOut : 0)]));
      const sc = [Math.max(...Object.values(depois)), fs.reduce((a, f) => a + carga[f], 0)];
      if (sc[0] < best[0] - 1e-9 || (Math.abs(sc[0] - best[0]) < 1e-9 && sc[1] < best[1] - 1e-9)) { best = sc; melhor = o; }
    });
    x.lig = melhor; fasesDe(x.lig).forEach(f => carga[f] += x.iOut);
  });
  invs.forEach(x => x.ligTxt = x.lig === 'F+N' ? 'F+N' : x.lig);
  const kwTot = invs.reduce((a, x) => a + x.kw, 0), kwp = invs.reduce((a, x) => a + x.kwp, 0), nMod = invs.reduce((a, x) => a + x.nMod, 0);
  const iFase = Math.max(...Object.values(carga));
  // trecho comum QDCA → quadro: maior corrente por fase
  const IZ = P.fases.length === 1 ? IZ2 : IZ3;
  const minInd = Math.max(...invs.map(x => x.cabo));
  const caboCom = SECOES.find(s => s >= minInd && IZ[s] >= iFase * 1.25) || 50;
  const fasesUsadas = P.fases.filter(f => carga[f] > 0);
  const temNeutro = invs.some(x => x.lig.includes('N'));
  return { pad, P, wp, dg, cp, invs, carga, kwTot, kwp, nMod, iFase, caboCom, terraCom: terraDe(caboCom), fasesUsadas, temNeutro, sbcc: $('sbcc').checked, dpsN: $('dpsn').checked, nDps: fasesUsadas.length + ($('dpsn').checked ? 1 : 0), levaN: temNeutro || $('dpsn').checked };
}

// ── Desenho do unifilar ──────────────────────────────────────────────
function desenhar() {
  atualizarFigs();
  const c = calcular(), { P, invs, wp } = c;
  // avisos
  const av = [];
  invs.forEach(x => {
    if (x.dj > IZ2[x.cabo]) av.push(`Inversor ${x.k}: disjuntor ${x.dj} A acima da capacidade do cabo ${x.cabo} mm² (${IZ2[x.cabo]} A).`);
    if (c.dg && x.dj > c.dg) av.push(`Inversor ${x.k}: disjuntor ${x.dj} A maior que o geral do padrão (${c.dg} A).`);
    if (x.kw && x.kwp / x.kw > 1.5) av.push(`Inversor ${x.k}: ${fmt(x.kwp)} kWp para ${fmt(x.kw, 1)} kW (relação ${fmt(x.kwp / x.kw)}). Confira o limite do fabricante.`);
  });
  if (c.dg && c.kwTot * 1000 > P.P(c.dg)) av.push(`Potência total dos inversores (${fmt(c.kwTot, 1)} kW) acima da disponibilizada pelo padrão (${fmt(P.P(c.dg) / 1000, 1)} kW). Pode exigir aumento de carga.`);
  const cargas = P.fases.map(f => `${f}: ${fmt(c.carga[f], 1)} A`).join(' · ');
  if (P.fases.length > 1) {
    const vals = Object.values(c.carga), dif = Math.max(...vals) - Math.min(...vals);
    if (dif > 0 && invs.length >= P.fases.length) av.push(`Fases desequilibradas (${cargas}). Confira o limite de desequilíbrio da concessionária.`);
  }
  $('avisos').innerHTML = (av.length ? av.map(t => `<div>⚠ ${esc(t)}</div>`).join('') : '') +
    `<div class="ok">✓ ${invs.map(x => `Inv. ${x.k}: ${x.ligTxt} · ${x.cabo} mm² · ${x.dj} A`).join('<br>✓ ')}<br>✓ Trecho comum: ${c.caboCom} mm² · corrente por fase ${cargas}</div>`;

  const W = 1188, H = 840, AZ = '#1d4ed8', CI = '#06b6d4', VD = '#16a34a', VM = '#dc2626', PR = '#111';
  let s = '';
  const L = (x1, y1, x2, y2, cor, tr, w = 2) => s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${cor}" stroke-width="${w}"${tr ? ' stroke-dasharray="7 5"' : ''}/>`;
  const PL = (pts, cor, tr, w = 2) => s += `<polyline points="${pts}" fill="none" stroke="${cor}" stroke-width="${w}"${tr ? ' stroke-dasharray="7 5"' : ''}/>`;
  const R = (x, y, w, h, cor = '#dc2626', tr, f = 'none') => s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${cor}" stroke-width="1.6"${tr ? ' stroke-dasharray="6 4"' : ''}/>`;
  const T = (x, y, t, o = {}) => s += `<text x="${x}" y="${y}" font-size="${o.fs || 9}" fill="${o.c || '#111'}" text-anchor="${o.a || 'start'}" font-weight="${o.b ? 700 : 400}"${o.rot ? ` transform="rotate(${o.rot} ${x} ${y})"` : ''}>${esc(t)}</text>`;
  const dot = (x, y, cor) => s += `<circle cx="${x}" cy="${y}" r="3" fill="${cor}"/>`;
  const terraSym = (x, y) => { L(x, y, x, y + 10, VD); L(x - 10, y + 10, x + 10, y + 10, VD); L(x - 6, y + 14, x + 6, y + 14, VD); L(x - 2, y + 18, x + 2, y + 18, VD); };
  const modulo = (x, y) => { R(x, y, 30, 24, '#111'); PL(`${x + 4},${y + 4} ${x + 26},${y + 12} ${x + 4},${y + 20}`, '#111'); };
  const disj = (x, y, rot) => s += `<g transform="translate(${x} ${y}) rotate(${rot || 0})"><line x1="-14" y1="0" x2="-6" y2="0" stroke="#111" stroke-width="1.6"/><line x1="-6" y1="0" x2="8" y2="-8" stroke="#111" stroke-width="1.6"/><line x1="8" y1="0" x2="14" y2="0" stroke="#111" stroke-width="1.6"/><line x1="5" y1="-4" x2="10" y2="1" stroke="#111" stroke-width="1.6"/></g>`;
  const dps = (x, y) => { R(x - 6, y - 10, 12, 20, '#111'); L(x - 4, y + 6, x + 4, y - 6, '#111', false, 1.4); };

  // moldura
  R(14, 14, W - 28, H - 28, '#111'); R(26, 26, W - 52, H - 52, '#111');
  for (let i = 0; i < 6; i++) { const x = 26 + (W - 52) / 6 * (i + .5); T(x, 23, String(i + 1), { a: 'middle' }); T(x, H - 16, String(i + 1), { a: 'middle' }); }
  ['A', 'B', 'C', 'D'].forEach((l, i) => { const y = 26 + (H - 52) / 4 * (i + .5); T(20, y, l, { a: 'middle' }); T(W - 20, y, l, { a: 'middle' }); });

  // ── blocos dos inversores (empilhados) ──
  const yG = 588, gap = 24;
  const altura = x => x.s2 > 0 ? 140 : 90;
  const tot = invs.reduce((a, x) => a + altura(x), 0) + gap * (invs.length - 1);
  let y0 = Math.max(58, 330 - tot / 2);
  const ix = 300, iw = 200, qx = 548, qw = 160, bus = qx + qw - 24, yC = 392;
  const yACs = [];
  invs.forEach(x => {
    const h = altura(x), yAC = y0 + h / 2;
    yACs.push(yAC);
    T(ix + iw / 2, y0 - 5, `INVERSOR ${x.k} — ${x.fab} ${x.mod} (${fmt(x.kw, 1)} kW)`, { a: 'middle', fs: 8, b: true });
    R(ix, y0, iw, h, '#dc2626', true);
    const strs = x.s2 > 0 ? [[1, x.s1, y0 + 22], [2, x.s2, y0 + 92]] : [[1, x.s1, y0 + 33]];
    R(ix + 14, y0 + 10, 40, h - 20, '#dc2626', true);
    T(ix + 34, y0 + h - 2, 'CHAVE CC', { a: 'middle', fs: 6 });
    strs.forEach(([m, q, sy]) => {
      T(36, sy + 9, `${q} MÓD.`, { fs: 7 }); T(36, sy + 18, `${wp}Wp`, { fs: 7 });
      modulo(84, sy); L(114, sy + 12, 124, sy + 12, '#111'); modulo(126, sy);
      L(156, sy + 5, ix + 26, sy + 5, VM); L(156, sy + 19, ix + 26, sy + 19, PR);
      L(ix + 26, sy + 5, ix + 40, sy - 3, '#111', false, 1.4); L(ix + 26, sy + 19, ix + 40, sy + 11, '#111', false, 1.4);
      L(ix + 42, sy + 5, ix + 96, sy + 5, VM); L(ix + 42, sy + 19, ix + 96, sy + 19, PR);
      R(ix + 96, sy - 6, 28, 36, '#dc2626'); T(ix + 114, sy + 12, `MPPT${m}`, { a: 'middle', fs: 7, b: true, rot: -90 });
      T(168, sy + 2, `2x #4mm²`, { fs: 6 });
      L(99, sy + 24, 99, yG, VD, true, 1.2);
      if (c.sbcc) { dot(244, sy + 5, '#111'); L(244, sy + 5, 244, sy + 30, '#111', false, 1); dps(244, sy + 40); L(244, sy + 50, 244, yG, VD, true, 1.2); }
    });
    if (c.sbcc) { R(226, y0 + 4, 36, h - 8, '#dc2626', true); T(244, y0 + 1, 'STRING BOX CC', { a: 'middle', fs: 6, b: true }); }
    const cx = ix + 124;
    R(cx, y0 + 8, ix + iw - 8 - cx, h - 16, '#dc2626');
    L(cx, y0 + h - 8, ix + iw - 8, y0 + 8, '#dc2626', false, 1.2);
    T(cx + 10, y0 + 26, '=', { fs: 14, c: AZ }); T(ix + iw - 22, y0 + h - 16, '~', { fs: 14, c: AZ });
    T(ix + iw / 2 + 60, y0 + h - 2, 'PE', { fs: 7, b: true });
    L(ix + iw - 30, y0 + h, ix + iw - 30, yG, VD, true, 1.2); dot(ix + iw - 30, yG, VD);
    // saída CA → disjuntor no QDCA → barramento
    L(ix + iw, yAC, qx + 44, yAC, AZ);
    T(ix + iw + 4, yAC - 5, `2x${x.cabo}mm²`, { fs: 7 }); T(ix + iw + 4, yAC + 12, `(${x.ligTxt})`, { fs: 7, b: true });
    disj(qx + 58, yAC); T(qx + 58, yAC - 12, `${x.dj}A curva C`, { a: 'middle', fs: 7, b: true });
    L(qx + 72, yAC, bus, yAC, AZ); dot(bus, yAC, AZ);
    T(qx + 78, yAC + 12, `${x.ligTxt}`, { fs: 7 });
    y0 += h + gap;
  });

  // ── QDCA ──
  const yTop = Math.min(yACs[0], yC) - 34, yBot = Math.max(yACs[yACs.length - 1], yC) + 76;
  R(qx, yTop, qw, yBot - yTop, '#dc2626', true);
  T(qx + qw / 2, yTop - 18, 'QUADRO DE PROTEÇÃO CA', { a: 'middle', fs: 9, b: true }); T(qx + qw / 2, yTop - 6, `QDCA — ${invs.length} disjuntor(es)`, { a: 'middle', fs: 8 });
  const yB1 = Math.min(yACs[0], yC), yB2 = Math.max(yACs[yACs.length - 1], yC);
  L(bus, yB1, bus, yB2 + 22, AZ, false, 3);
  T(bus + 6, yB1 + 4, 'BARRAMENTO', { fs: 6, rot: 90 });
  dps(bus, yB2 + 34); L(bus, yB2 + 22, bus, yB2 + 24, '#111', false, 1);
  T(bus - 10, yB2 + 32, `${c.nDps}x DPS${c.dpsN ? ' (F+N)' : ''}`, { a: 'end', fs: 7 }); T(bus - 10, yB2 + 41, '275Vca 20kA', { a: 'end', fs: 7 });
  L(bus, yB2 + 44, bus, yG, VD, true); terraSym(bus, yG);
  T(bus + 12, yG - 4, 'BARRA DE TERRA', { fs: 6 });

  // ── Quadro de distribuição ──
  const fase = c.fasesUsadas.length === 1 ? (P.fases[0] === 'F' ? 'F' : c.fasesUsadas[0]) : c.fasesUsadas.length + 'F';
  const dx = 750, dy = 160, dw = 180, dh = 70, pN = dx + 30, pF = dx + 90, pPE = dx + 150;
  R(dx, dy, dw, dh, '#dc2626'); T(dx + dw / 2, dy + 28, 'QUADRO DE DISTRIBUIÇÃO', { a: 'middle', fs: 10 });
  T(pN, dy + dh - 6, 'N', { a: 'middle', fs: 9 }); T(pF, dy + dh - 6, P.txt, { a: 'middle', fs: 9 }); T(pPE, dy + dh - 6, 'PE', { a: 'middle', fs: 9 });

  // ── Caixa de medição ──
  const kx = 990, ky = 160, kw2 = 150, kh = 250;
  T(kx + kw2 / 2, ky - 22, 'ENTRADA DE ENERGIA', { a: 'middle', fs: 9 }); T(kx + kw2 / 2, ky - 10, 'CAIXA DE MEDIÇÃO', { a: 'middle', fs: 9 });
  R(kx, ky, kw2, kh, '#dc2626'); R(kx + 22, ky + 20, kw2 - 44, 110, '#dc2626');
  T(kx + kw2 / 2, ky + 60, 'MEDIDOR', { a: 'middle', fs: 9 }); T(kx + kw2 / 2, ky + 72, 'BIDIRECIONAL', { a: 'middle', fs: 9 });
  L(kx, ky + 160, kx + kw2, ky + 160, '#dc2626');
  const mN1 = kx + 38, mF1 = kx + 62, mN2 = kx + 90, mF2 = kx + 114;
  [['N', mN1], [P.txt, mF1], ['N', mN2], [P.txt, mF2]].forEach(([t, x]) => T(x, ky + 124, t, { a: 'middle', fs: 8 }));
  disj(mF1, ky + 195, 90); T(mF1 + 14, ky + 182, 'DISJ.', { fs: 7 }); T(mF1 + 14, ky + 191, 'GERAL', { fs: 7 }); T(mF1 + 14, ky + 200, `${c.dg || '?'}A`, { fs: 7, b: true });
  T(mF1 + 14, ky + 209, P.fases.length === 1 ? '1P' : P.fases.length === 2 ? '2P' : '3P', { fs: 7 });

  // trecho comum: barramento do QDCA → junção → quadro e disjuntor geral
  const J = pF;
  L(bus, yC, mF1, yC, AZ, false, 2.4); dot(J, yC, AZ);
  L(J, yC, J, dy + dh, AZ); L(mF1, yC, mF1, ky + 209, AZ); L(mF1, ky + 181, mF1, ky + 130, AZ);
  const nCond = c.fasesUsadas.length + (c.temNeutro ? 1 : 0);
  T(bus + 22, yC - 6, `CABO 0,6/1KV`, { fs: 7 });
  T(bus + 22, yC + 12, `${c.fasesUsadas.length}x #${c.caboCom}mm² (${c.fasesUsadas.join(',')})${c.levaN ? ` + N #${c.caboCom}mm²` : ''}`, { fs: 7, b: true });
  T(J + 10, yC + 26, `PADRÃO: ${P.fases.length}x #${c.cp}mm² - PR (FASE)`, { fs: 7 });
  const yN = 300;
  PL(`${mN1},${ky + 130} ${mN1},${yN} ${pN},${yN} ${pN},${dy + dh}`, CI, true);
  T(J + 10, yN - 4, `CABO 0,6/1KV 1x # ${c.cp}mm² - AZ (NEUTRO)`, { fs: 7 });
  dot(kx + kw2 - 12, ky + kh - 12, VD); R(kx + kw2 - 18, ky + kh - 18, 12, 12, VD);
  PL(`${pPE},${dy + dh} ${pPE},${yG - 40} ${kx + kw2 - 12},${yG - 40} ${kx + kw2 - 12},${ky + kh - 6}`, VD, true);
  T(pPE + 8, yG - 46, `CABO 0,6/1KV 1x # ${c.cp}mm² - VD (TERRA)`, { fs: 7 });
  PL(`${kx + kw2 - 12},${yG - 40} ${kx + kw2 + 10},${yG - 40} ${kx + kw2 + 10},${yG - 20}`, VD, true); terraSym(kx + kw2 + 10, yG - 20);
  R(kx, ky + kh + 16, 54, 38, '#111', false, '#FFC107'); T(kx + 27, ky + kh + 29, 'CUIDADO', { a: 'middle', fs: 7, b: true }); T(kx + 27, ky + kh + 39, 'RISCO DE CHOQUE', { a: 'middle', fs: 5 }); T(kx + 27, ky + kh + 47, 'GERAÇÃO PRÓPRIA', { a: 'middle', fs: 5 });
  T(kx + 60, ky + kh + 30, 'SINALIZAÇÃO', { fs: 7 }); T(kx + 60, ky + kh + 39, 'OBRIGATÓRIA', { fs: 7 }); T(kx + 60, ky + kh + 48, 'NO PADRÃO', { fs: 7 });

  // ponto de entrada
  const ex = 990, ey = 40, ew = 150, eh = 62;
  R(ex, ey, ew, eh, '#dc2626'); T(ex + ew / 2, ey + 15, 'PONTO DE ENTRADA DA', { a: 'middle', fs: 8 }); T(ex + ew / 2, ey + 27, `CONCESSIONÁRIA ${v('conc') === 'Outra' ? '' : v('conc')}`.trim(), { a: 'middle', fs: 8 }); T(ex + ew / 2, ey + 39, P.nome.replace(/^\w+ /, '').toUpperCase(), { a: 'middle', fs: 7 });
  T(mF2, ey + eh - 5, P.txt, { a: 'middle', fs: 8 }); T(mN2, ey + eh - 5, 'N', { a: 'middle', fs: 8 });
  L(mF2, ey + eh, mF2, ky + 20, AZ); L(mN2, ey + eh, mN2, ky + 20, CI, true);

  // terra geral
  L(99, yG, bus, yG, VD, true);
  T(110, yG + 12, 'CABO SOLAR 1x # 6mm² - VD/AM (TERRA DA ESTRUTURA)', { fs: 7 });

  // simbologia
  const sx = 900, sy = 604;
  R(sx, sy, 262, 116, '#111'); T(sx + 131, sy + 12, 'SIMBOLOGIA', { a: 'middle', fs: 8, b: true, c: AZ });
  disj(sx + 22, sy + 28); T(sx + 45, sy + 31, 'DISJUNTOR', { fs: 7 });
  dps(sx + 22, sy + 50); T(sx + 45, sy + 53, 'DPS (CC / CA)', { fs: 7 });
  modulo(sx + 8, sy + 62); T(sx + 45, sy + 72, 'MÓDULO FV', { fs: 7 }); T(sx + 45, sy + 81, `${v('mfab')} ${wp} Wp`, { fs: 7 });
  terraSym(sx + 22, sy + 90); T(sx + 45, sy + 102, 'ATERRAMENTO', { fs: 7 });
  [['FASE', AZ, 0], ['NEUTRO', CI, 1], ['TERRA', VD, 1], ['CC POSITIVO', VM, 0], ['CC NEGATIVO', PR, 0]].forEach(([t, cor, tr], i) => { L(sx + 150, sy + 28 + i * 14, sx + 180, sy + 28 + i * 14, cor, tr); T(sx + 185, sy + 31 + i * 14, t, { fs: 7 }); });

  // quadro técnico
  const tx = 40, ty = 604;
  const lin = [
    [`PROJETO FOTOVOLTAICO ON-GRID - ${fmt(c.kwp)} kWp · ${invs.length} inversor(es) · ${fmt(c.kwTot, 1)} kW`, 1],
    [`MÓDULOS: ${c.nMod}x ${v('mfab')} ${v('mmod')} ${wp} Wp — Vmp ${v('mvmp')} V · Imp ${v('mimp')} A · Voc ${v('mvoc')} V · Isc ${v('misc')} A · ${v('mdim')}`],
    ['INVERSORES:', 1],
    ...invs.map(x => [`${x.k}) ${x.fab} ${x.mod} · ${fmt(x.kw, 1)} kW · Imáx ${fmt(x.iOut, 1)} A · ligação ${x.ligTxt} · MPPT1 ${x.s1}${x.s2 ? ' + MPPT2 ' + x.s2 : ''} mód. (${fmt(x.kwp)} kWp) · cabo ${x.cabo} mm² · terra ${x.terra} mm² · disj. ${x.dj} A`]),
    [`PADRÃO: ${P.nome} · disjuntor geral ${c.dg || '?'} A · cabo ${c.cp} mm² · corrente injetada por fase: ${P.fases.map(f => `${f} ${fmt(c.carga[f], 1)} A`).join(' · ')}`],
  ];
  lin.forEach(([t, b], i) => T(tx, ty + 12 + i * 12, t, { fs: 7.5, b, c: b ? AZ : '#111' }));
  T(40, 745, 'NOTA: dimensionamento conforme NBR 5410 / NBR 16690 e norma da concessionária. Conferido pelo responsável técnico.', { fs: 7 });

  // carimbo
  const bx = 40, by = 752, bw = W - 80, bh = 62;
  const dataBr = $('data').value ? $('data').value.split('-').reverse().join('/') : '';
  R(bx, by, bw, bh, '#111'); L(bx + 360, by, bx + 360, by + bh, '#111'); L(bx + 720, by, bx + 720, by + bh, '#111');
  T(bx + 8, by + 14, 'OBRA / CLIENTE', { fs: 7, c: '#555' }); T(bx + 8, by + 28, v('cli'), { fs: 10, b: true });
  T(bx + 8, by + 41, `${v('end')} — ${v('bai')}`, { fs: 8 }); T(bx + 8, by + 53, `${v('cid')}/${v('uf')}  CEP ${v('cep')}${v('uc') ? '  ·  UC ' + v('uc') : ''}`, { fs: 8 });
  T(bx + 368, by + 14, 'TÍTULO', { fs: 7, c: '#555' }); T(bx + 368, by + 30, 'DIAGRAMA UNIFILAR', { fs: 11, b: true });
  T(bx + 368, by + 44, `Sistema FV ${fmt(c.kwp)} kWp · ${invs.length} inversor(es) · ${fmt(c.kwTot, 1)} kW`, { fs: 8 });
  T(bx + 368, by + 56, `Folha 01/01 · Escala: s/ escala · Data: ${dataBr}`, { fs: 8 });
  T(bx + 728, by + 14, 'RESPONSÁVEL TÉCNICO', { fs: 7, c: '#555' }); T(bx + 728, by + 28, v('rt'), { fs: 9, b: true });
  T(bx + 728, by + 41, `${v('crea')}   ART: ${v('art') || '________'}`, { fs: 8 }); T(bx + 728, by + 53, 'Energtech Engenharia Solar', { fs: 8 });

  $('folha').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Arial, Helvetica, sans-serif"><rect width="100%" height="100%" fill="#fff"/>${s}</svg>`;
  const mes = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const dd = $('data').value ? $('data').value.split('-') : null;
  c.dataExt = dd ? `${+dd[2]} de ${mes[+dd[1] - 1]} de ${dd[0]}` : '';
  montarMemorial(c);
}

// ── Abas ─────────────────────────────────────────────────────────────
function aba(q) { document.body.className = 'ver-' + q; $('ab-uni').classList.toggle('ativa', q === 'uni'); $('ab-mem').classList.toggle('ativa', q === 'mem'); }

// ── Memorial ─────────────────────────────────────────────────────────
const NORMAS = {
  Celesc: 'Celesc Distribuição — Instrução Normativa I-432.0004: Requisitos para a Conexão de Micro ou Minigeradores de Energia ao Sistema Elétrico da Celesc Distribuição; Norma Técnica N-321.0001: Fornecimento de Energia Elétrica em Baixa Tensão de Distribuição.',
  RGE: 'RGE / Grupo CPFL — Norma Técnica GED 15303: Conexão de Micro e Minigeração Distribuída sob Sistema de Compensação de Energia Elétrica; GED 13: Fornecimento em Tensão Secundária de Distribuição.',
  Copel: 'Copel Distribuição — NTC 905200: Acesso de Micro e Minigeração Distribuída ao Sistema da Copel; NTC 901100: Fornecimento em Tensão Secundária de Distribuição.',
  Creluz: 'Creluz — normas técnicas de conexão de micro e minigeração distribuída e de fornecimento em baixa tensão da cooperativa.',
  Outra: 'Normas técnicas de conexão de micro e minigeração distribuída da distribuidora / cooperativa local.',
};
let normaManual = false;
$('norma').addEventListener('input', () => normaManual = true);
$('conc').addEventListener('change', () => { normaManual = false; if (v('conc') === 'Creluz') $('dpsn').checked = true; desenhar(); });
const IMG = {}, ORIG = {};   // ORIG: de onde veio cada figura (mapa, desenho, ficha, anexada)
const FIGS = {
  imgloc: { tit: 'Figura 2.1 · Localização', vazio: 'Use o mapa ou anexe um print', mapa: ['🛰 Do mapa', "abrirMapa('loc')"] },
  imgpad: { tit: 'Figura 2.2 · Padrão de entrada', vazio: 'Sem foto do padrão na ficha do cliente: anexe aqui ou envie pela ficha' },
  imgarr: { tit: 'Figura 3.1 · Disposição dos módulos', vazio: 'Desenhe os módulos no mapa ou anexe uma imagem', mapa: ['☀️ Desenhar no telhado', "abrirMapa('mod')"] },
};
const NOME_ORIG = { mapa: '🛰 do mapa', desenho: '☀️ desenho no mapa', ficha: '📁 da ficha do cliente', anexada: '📎 anexada', salva: '💾 salva no projeto' };
function atualizarFigs() {
  Object.entries(FIGS).forEach(([id, f]) => {
    const el = $('fc-' + id); if (!el) return;
    const tem = !!IMG[id];
    el.innerHTML = `<div class="mini" style="${tem ? `background-image:url('${IMG[id]}')` : ''}">${tem ? '' : '🖼'}</div>
      <div class="inf"><b>${f.tit}</b><span class="org">${tem ? NOME_ORIG[ORIG[id]] || '✓ imagem pronta' : f.vazio}</span>
      <div class="bts">${f.mapa ? `<button type="button" onclick="${f.mapa[1]}">${f.mapa[0]}</button>` : ''}<button type="button" onclick="document.getElementById('${id}').click()">📎 ${tem ? 'Trocar' : 'Anexar'} imagem</button>${tem ? `<button type="button" onclick="tirarFig('${id}')">✕ Remover</button>` : ''}</div></div>`;
  });
}
window.tirarFig = id => { delete IMG[id]; delete ORIG[id]; if (id === 'imgloc') LOC_IMG = null; if (id === 'imgarr') ARR_IMG = null; if (id === 'imgpad') PAD_IMG = null; sujo = true; desenhar(); };
['imgloc', 'imgpad', 'imgarr'].forEach(id => $(id).addEventListener('change', ev => {
  const f = ev.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = async () => {
    IMG[id] = r.result; ORIG[id] = 'anexada'; sujo = true; desenhar(); ev.target.value = '';
    const p = await guardarImagem(r.result, { imgloc: 'local-anexo', imgpad: 'padrao-anexo', imgarr: 'arranjo-anexo' }[id]);   // fica guardada no projeto
    if (p) { if (id === 'imgloc') LOC_IMG = p; else if (id === 'imgarr') ARR_IMG = p; else PAD_IMG = p; await salvarProjeto(); }
  };
  r.readAsDataURL(f);
}));
const ESTR = {
  fibro: 'Para a fixação dos módulos sobre o telhado de fibrocimento será utilizada estrutura com perfis de alumínio e ganchos/parafusos de fixação em aço inox, com vedação, conforme orientação do fabricante.',
  metal: 'Para a fixação dos módulos sobre o telhado metálico será utilizada estrutura com perfis de alumínio (mini trilhos ou trilhos) fixados diretamente nas ondas da telha com parafusos autobrocantes e vedação em EPDM.',
  ceram: 'Para a fixação dos módulos sobre o telhado cerâmico serão utilizados ganchos em aço inox fixados ao madeiramento, com perfis de alumínio, mantendo a estanqueidade das telhas.',
  solo: 'Os módulos serão instalados em estrutura de solo em alumínio/aço galvanizado, com fundações conforme projeto, respeitando a inclinação e o afastamento entre fileiras para evitar sombreamento.',
  laje: 'Os módulos serão instalados sobre a laje em estrutura de alumínio com inclinação, fixada por lastro ou chumbadores, preservando a impermeabilização.',
};
const extenso = q => ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis'][q] || String(q);

function montarMemorial(c) {
  const { P, invs, wp } = c;
  const conc = v('conc'), concNome = conc === 'RGE' ? 'RGE (Grupo CPFL)' : conc === 'Outra' ? 'distribuidora local' : conc;
  if (!normaManual && document.activeElement !== $('norma')) $('norma').value = NORMAS[conc] || NORMAS.Outra;
  const f1 = (x, d = 1) => fmt(x, d), cli = v('cli') || '—';
  const voc = n('mvoc'), vmp = n('mvmp'), isc = n('misc') || n('mimp') * 1.05, bv = n('mbv') / 100, ai = n('mai') / 100;
  const Tmin = -5, Tmax = 70;
  const arr = [];
  invs.forEach(x => [[1, x.s1], [2, x.s2]].filter(([, q]) => q > 0).forEach(([m, q]) => arr.push({ inv: x.k, m, q,
    vocMax: q * voc * (1 + bv * (Tmin - 25)), vmpMin: q * vmp * (1 + bv * (Tmax - 25)), iscMax: isc * (1 + ai * (Tmax - 25)) })));
  const vMin = Math.min(...arr.map(a => a.vmpMin)), iMax = Math.max(...arr.map(a => a.iscMax)), vocTop = Math.max(...arr.map(a => a.vocMax));
  const Lcc = n('lcc') || 25, Lca = n('lca') || 12;
  const Scc = 200 * 0.0227 * Lcc * iMax / (3 * vMin), Ic = 1.5 * iMax / 0.8;
  const pag = (k, html) => `<div class="pag">${html}<div class="rod">${k}</div></div>`;
  const fig = (id, rot) => IMG[id] ? `<div class="ph tem" style="border:none;padding:0"><img class="foto" src="${IMG[id]}"></div><div class="fig">${rot}</div>` : `<div class="ph">${rot}<br>(anexe a imagem no formulário)</div>`;
  let pg = 0; const Pg = () => ++pg;
  const modelos = [...new Map(invs.map(x => [x.fab + '|' + x.mod, x])).values()];
  const descInv = invs.length === 1 ? `1 (um) inversor da marca ${esc(invs[0].fab)}, modelo ${esc(invs[0].mod)}, de ${f1(invs[0].kw)} kW`
    : `${invs.length} (${extenso(invs.length)}) inversores monofásicos (${invs.map(x => `${esc(x.fab)} ${esc(x.mod)} de ${f1(x.kw)} kW`).join('; ')}), totalizando ${f1(c.kwTot)} kW`;
  const ligDesc = invs.map(x => `inversor ${x.k} ligado em ${x.lig === 'F+N' ? 'fase e neutro' : x.lig.includes('N') ? 'fase ' + x.lig.replace('+N', '') + ' e neutro' : 'fases ' + x.lig.replace('+', ' e ')}`).join('; ');
  const H = [];
  H.push(pag(Pg(), `<div class="capa"><h1 style="font-size:16pt">Memorial Técnico Descritivo</h1>
    <p style="text-indent:0;text-align:center;font-size:14pt;line-height:1.7;margin-top:14mm">PROJETO EXECUTIVO DE MICROGERAÇÃO DE ENERGIA ELÉTRICA – SISTEMA FOTOVOLTAICO CONECTADO À REDE – POTÊNCIA INSTALADA DE ${f1(c.kwp, 2)} kWp</p>
    <p style="text-indent:0;text-align:left;margin-top:40mm">Cliente/Proprietário: <b>${esc(cli)}</b><br>UC: ${esc(v('uc') || '________')} · Concessionária: ${esc(concNome)}</p>
    <p style="text-indent:0;text-align:left;margin-top:30mm">${esc(v('cid'))}/${esc(v('uf'))}, ${esc(c.dataExt)}.</p></div>`));
  H.push(pag(Pg(), `<h1>1 OBJETIVO</h1>
    <p>Este documento descreve as soluções adotadas na elaboração do projeto executivo do sistema fotovoltaico conectado à rede elétrica a ser instalado na propriedade de ${esc(cli)}. O responsável técnico pelo projeto e execução da instalação é ${esc(v('rt'))}, registrado no ${esc(v('crea'))}${v('art') ? ', ART nº ' + esc(v('art')) : ''}.</p>
    <p>Este documento estabelece as condições técnicas que deverão ser obedecidas na execução das instalações elétricas, levando-se em conta as normas da ABNT, as exigências da concessionária de energia elétrica local (${esc(concNome)}) e a regulamentação da ANEEL.</p>
    <p>O projeto tem por finalidade dotar as instalações elétricas de boas condições de utilização e de facilidade de manutenção, apresentando a localização da unidade consumidora, a descrição dos componentes do sistema de microgeração e as especificações técnicas dos módulos fotovoltaicos e dos inversores.</p>
    <p>As partes gráficas dos diagramas, juntamente com este memorial descritivo e as especificações técnicas que compõem o projeto, não deverão ser consideradas separadamente.</p>
    <p>Considera-se similar o produto de outro fabricante que apresente as mesmas características técnicas, fabricado com os mesmos materiais básicos e rigorosamente dentro das prescrições normativas, ficando a critério do responsável técnico aprovar qualquer substituição.</p>
    <p>Somente serão executadas emendas na fiação elétrica em caixas de passagem, devidamente isoladas com fita autofusão e cobertura com fita isolante, no caso dos cabos CA, e através de conectores apropriados (MC4) para os cabos CC.</p>
    <h2>1.1 Normas e regulamentos aplicáveis</h2>
    <ul><li>Lei nº 14.300/2022 – Marco legal da micro e minigeração distribuída;</li><li>Resolução Normativa ANEEL nº 1.000/2021 e PRODIST – Módulo 3;</li><li>${esc(v('norma'))}</li>
    <li>ABNT NBR 5410 – Instalações elétricas de baixa tensão;</li><li>ABNT NBR 16690 – Instalações elétricas de arranjos fotovoltaicos;</li>
    <li>ABNT NBR 16149 e NBR 16150 – Sistemas fotovoltaicos: interface de conexão com a rede;</li><li>ABNT NBR 16612 – Cabos de potência para sistemas fotovoltaicos.</li></ul>`));
  H.push(pag(Pg(), `<h1>2 DESCRIÇÃO GERAL DO CONSUMIDOR</h1>
    <p>O sistema será instalado no imóvel situado em ${esc(v('end'))}, ${esc(v('bai'))}, ${esc(v('cid'))}/${esc(v('uf'))}, CEP ${esc(v('cep'))}, unidade consumidora ${esc(v('uc') || '________')}, com latitude ${esc(v('lat'))} e longitude ${esc(v('lon'))}, como mostrado na Figura 2.1.</p>
    ${fig('imgloc', 'Figura 2.1 – Localização')}
    <p>O atendimento da unidade consumidora é ${P.nome}, com disjuntor geral de ${c.dg || '___'} A e condutores de ${c.cp} mm² no padrão de entrada.</p>
    ${fig('imgpad', 'Figura 2.2 – Padrão de entrada')}`));
  const colInv = arr.map(a => `<th>${invs.length > 1 ? 'Inv. ' + a.inv + ' · ' : ''}MPPT ${a.m}</th>`).join('');
  H.push(pag(Pg(), `<h1>3 DESCRIÇÃO GERAL DA GERAÇÃO DISTRIBUÍDA</h1>
    <p>O sistema proposto é composto de ${descInv}, e ${c.nMod} módulos fotovoltaicos de ${wp} Wp da marca ${esc(v('mfab'))}, divididos em ${arr.length} arranjo(s), totalizando ${f1(c.kwp, 2)} kWp, além do quadro de proteção CA${c.sbcc ? ' e da string box CC' : ''}. ${invs.length > 1 ? `Os inversores são monofásicos 220 V e foram distribuídos entre as fases do padrão ${P.txt === '3F' ? 'trifásico' : 'bifásico'} para equilibrar a injeção de corrente: ${ligDesc}.` : `O inversor é monofásico 220 V, ${ligDesc}.`}</p>
    <h2>3.1 Módulos fotovoltaicos</h2>
    <p>Os módulos escolhidos são da marca ${esc(v('mfab'))}, modelo ${esc(v('mmod'))}, e possuem as seguintes características técnicas (STC: 1000 W/m², AM 1,5 e 25 °C):</p>
    <table><tr><th colspan="2">DADOS TÉCNICOS DO MÓDULO</th></tr>
    <tr><td>Potência máxima</td><td>${wp} W</td></tr><tr><td>Tensão de máxima potência (Vmp)</td><td>${esc(v('mvmp'))} V</td></tr>
    <tr><td>Corrente de máxima potência (Imp)</td><td>${esc(v('mimp'))} A</td></tr><tr><td>Tensão de circuito aberto (Voc)</td><td>${esc(v('mvoc'))} V</td></tr>
    <tr><td>Corrente de curto-circuito (Isc)</td><td>${f1(isc, 2)} A</td></tr><tr><td>Eficiência</td><td>${esc(v('mef'))}</td></tr>
    <tr><td>Nº de células</td><td>${esc(v('mcel'))}</td></tr><tr><td>Dimensões</td><td>${esc(v('mdim'))}</td></tr>
    <tr><td>Coeficiente de temperatura (Voc)</td><td>${esc(v('mbv'))} %/°C</td></tr><tr><td>Coeficiente de temperatura (Isc)</td><td>${esc(v('mai'))} %/°C</td></tr></table>
    <p>Os arranjos foram divididos conforme a tabela a seguir (tensão máxima a ${Tmin} °C; tensão mínima e corrente máxima a ${Tmax} °C de célula):</p>
    <table style="font-size:9pt"><tr><th></th>${colInv}</tr>
    <tr><td>Módulos em série</td>${arr.map(a => `<td>${a.q}</td>`).join('')}</tr>
    <tr><td>Séries em paralelo</td>${arr.map(() => '<td>1</td>').join('')}</tr>
    <tr><td>Voc máx. (${Tmin} °C)</td>${arr.map(a => `<td>${f1(a.vocMax)} V</td>`).join('')}</tr>
    <tr><td>Vmp mín. (${Tmax} °C)</td>${arr.map(a => `<td>${f1(a.vmpMin)} V</td>`).join('')}</tr>
    <tr><td>Isc máx. (${Tmax} °C)</td>${arr.map(a => `<td>${f1(a.iscMax, 2)} A</td>`).join('')}</tr></table>
`));
  if (IMG.imgarr) {
    const grs = (ARR.grupos || []).filter(g => g.mods.length), nD = grs.reduce((a, g) => a + g.mods.length, 0);
    H.push(pag(Pg(), `<h2>3.1.1 Disposição dos módulos</h2>
    <p>Os ${nD || c.nMod} módulos serão instalados ${grs.length > 1 ? 'em ' + grs.length + ' arranjos ' : ''}sobre a cobertura, ${grs.length === 1 ? 'em ' + (grs[0].orient === 'paisagem' ? 'paisagem' : 'retrato') + ', ' : grs.length > 1 ? '(' + grs.map(g => g.mods.length + ' em ' + (g.orient === 'paisagem' ? 'paisagem' : 'retrato')).join(' e ') + '), ' : ''}com inclinação de aproximadamente ${ARR.tilt}°, conforme a Figura 3.1 (imagem de satélite com os módulos em escala).</p>
    <div class="ph tem" style="border:none;padding:0"><img class="foto grande" src="${IMG.imgarr}"></div><div class="fig">Figura 3.1 – Disposição dos módulos</div>`));
  }
  H.push(pag(Pg(), `<h2>3.2 ${invs.length > 1 ? 'Inversores' : 'Inversor'}</h2>
    ${modelos.map(x => { const qtd = invs.filter(y => y.fab === x.fab && y.mod === x.mod).length; return `
    <p>${qtd > 1 ? `Serão utilizados ${qtd} inversores` : 'Será utilizado 1 inversor'} da marca ${esc(x.fab)}, modelo ${esc(x.mod)}, com as seguintes características:</p>
    <table><tr><th colspan="2">${esc(x.fab)} ${esc(x.mod)} — ENTRADA (CC)</th></tr>
    <tr><td>Faixa de tensão de MPPT</td><td>${esc(x.impp)} V</td></tr><tr><td>Tensão de partida</td><td>${esc(x.ipart)} V</td></tr>
    ${x.vcc ? `<tr><td>Tensão CC máxima de entrada</td><td>${esc(x.vcc)} V</td></tr>` : ''}${x.nmppt ? `<tr><td>Número de MPPTs</td><td>${esc(x.nmppt)}</td></tr>` : ''}
    <tr><td>Corrente máxima de entrada por MPPT</td><td>${esc(x.iin)} A</td></tr>
    <tr><th colspan="2">SAÍDA (CA)</th></tr>
    <tr><td>Potência nominal</td><td>${f1(x.kw * 1000, 0)} W</td></tr><tr><td>Corrente máxima de saída</td><td>${f1(x.iOut)} A</td></tr>
    <tr><td>Conexão à rede</td><td>monofásica 220 V, 60 Hz</td></tr><tr><td>Eficiência máxima</td><td>${esc(x.ef)}</td></tr>
    <tr><td>Proteção anti-ilhamento</td><td>Integrada (NBR 16149 / 16150)</td></tr></table>`; }).join('')}
    <p>Verificações: a maior tensão dos arranjos (${f1(vocTop)} V) deve ser inferior à tensão máxima de entrada de cada inversor, e a menor tensão (${f1(vMin)} V) deve permanecer dentro da faixa de MPPT. A instalação respeitará os espaçamentos e a ventilação recomendados pelo fabricante.</p>
    <h2>3.3 Estruturas de fixação</h2><p>${ESTR[v('estr')] || ''}</p>`));
  const linhasCA = invs.map(x => { const S = 200 * 0.0185 * Lca * x.iOut / (4 * 220); return `<tr><td>Inversor ${x.k} (${x.lig})</td><td>${f1(x.iOut)} A</td><td>${f1(S, 2)} mm²</td><td><b>${x.cabo} mm²</b></td><td>${x.terra} mm²</td><td>${x.dj} A</td></tr>`; }).join('');
  H.push(pag(Pg(), `<h2>3.4 Cabos</h2>
    <p>Os <b>cabos CC</b> de cada série deverão suportar a maior corrente do arranjo e manter queda de tensão inferior a 3%. Nas séries será utilizado somente cabo solar conforme ABNT NBR 16612. A seção mínima por queda de tensão é:</p>
    <div class="eq">S = (200 × ρ × L × I<sub>máx</sub>) / (ΔV% × V) = (200 × 0,0227 × ${Lcc} × ${f1(iMax, 2)}) / (3 × ${f1(vMin)}) = ${f1(Scc, 3)} mm²</div>
    <p style="text-indent:0">com L = ${Lcc} m, I<sub>máx</sub> = maior corrente de série, V = menor tensão de série e ρ = 0,0227 Ω·mm²/m (cobre a 90 °C). Pelo critério de corrente, com fator de agrupamento 0,8:</p>
    <div class="eq">I<sub>c</sub> = 1,5 × I<sub>máx</sub> / k<sub>a</sub> = 1,5 × ${f1(iMax, 2)} / 0,8 = ${f1(Ic, 2)} A</div>
    <p>Será utilizado o cabo solar de <b>4 mm²</b> (fornecido com o kit), que atende aos dois critérios.</p>
    <p>Os <b>cabos CA</b> de cada inversor até o QDCA seguem circuito exclusivo (fator de agrupamento 1, temperatura ambiente 30 °C), com queda de tensão máxima de 4% (ρ = 0,0185 Ω·mm²/m, L = ${Lca} m, V = 220 V), conforme a tabela:</p>
    <table style="font-size:9pt"><tr><th>Circuito</th><th>I máx.</th><th>S queda</th><th>Cabo adotado</th><th>Terra</th><th>Disjuntor</th></tr>${linhasCA}
    ${invs.length > 1 ? `<tr><td>QDCA → quadro (${c.fasesUsadas.join(', ')}${c.levaN ? ' + N' : ''})</td><td>${f1(c.iFase)} A/fase</td><td>—</td><td><b>${c.caboCom} mm²</b></td><td>${c.terraCom} mm²</td><td>—</td></tr>` : ''}</table>
    ${invs.length > 1 ? `<p>O trecho comum entre o barramento do QDCA e o quadro de distribuição foi dimensionado pela maior corrente injetada por fase (${P.fases.map(f => `${f}: ${f1(c.carga[f])} A`).join('; ')}), utilizando cabo 0,6/1 kV de <b>${c.caboCom} mm²</b>.</p>` : ''}
    <h2>3.5 Dispositivos de proteção</h2>
    <p>${c.sbcc ? 'A proteção do lado CC será feita por string box externa, contendo DPS 1000 Vcc 20 kA (classe II) por entrada, com isolamento superior à tensão máxima do arranjo.' : 'A proteção do lado CC (chave seccionadora CC e proteções de entrada) é integrada aos inversores, conforme certificação do fabricante, dispensando string box externa.'}</p>
    <p>A proteção do lado CA será feita em um único quadro de proteção CA (QDCA), com um disjuntor curva C para cada inversor (${invs.map(x => `inversor ${x.k}: ${x.dj} A`).join('; ')}), barramento de saída e ${c.nDps} DPS 275 Vca 20 kA (classe II) — ${c.dpsN ? 'um em cada fase e um no neutro' : 'um em cada fase'} —, conectados ao barramento de terra.</p>`));
  H.push(pag(Pg(), `<h2>3.6 Aterramento</h2>
    <p>O aterramento do sistema fotovoltaico será conectado ao aterramento existente do padrão de entrada. Nele serão equipotencializadas a estrutura metálica dos módulos, as carcaças dos inversores e as proteções dos lados CC e CA, utilizando condutor com a seção indicada em projeto em cada trecho, até o barramento de terra. A haste de aterramento será do tipo cobreada, conforme a norma da concessionária.</p>
    <p>A unidade consumidora deverá possuir placa de advertência indicando "CUIDADO – RISCO DE CHOQUE ELÉTRICO – GERAÇÃO PRÓPRIA", fixada junto à caixa de medição, conforme exigência da ${esc(concNome)}.</p>
    <h1 style="margin-top:14mm">4 ANEXOS</h1>
    <ul><li>Formulário de solicitação de acesso;</li><li>Diagrama unifilar;</li><li>ART de projeto e execução;</li><li>Certificado de conformidade do(s) inversor(es) (INMETRO);</li><li>Relação das unidades participantes do sistema de compensação (se houver).</li></ul>
    <div class="assin"><div>${esc(v('rt'))}<br>${esc(v('crea'))}</div><div>Cliente/Proprietário: ${esc(cli)}</div></div>`));
  $('memorial').innerHTML = H.join('');
}


// ══ Integração com o CRM: projeto.html?lead=ID preenche tudo com a ficha do negócio ganho ══
const aviso = (t, erro) => { const el = $('crm-status'); if (el) { el.textContent = t; el.style.color = erro ? '#f87171' : '#bbf7d0'; } };
function mapConc(t) {
  t = String(t || '');
  if (/celesc/i.test(t)) return 'Celesc'; if (/rge|cpfl/i.test(t)) return 'RGE'; if (/copel/i.test(t)) return 'Copel'; if (/creluz/i.test(t)) return 'Creluz';
  return t ? 'Outra' : 'Celesc';
}
const setv = (id, val) => { if (val !== undefined && val !== null && String(val).trim() !== '' && $(id)) $(id).value = val; };
async function baixarImagem(path) {
  try {
    const { data, error } = await sb.storage.from('documentos').download(path);
    if (error || !data || !/^image\//.test(data.type || 'image/jpeg') && !/\.(jpe?g|png|webp)$/i.test(path)) return null;
    return await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(data); });
  } catch (e) { return null; }
}
let LEAD_ID = null, PROJ_ID = null, sujo = false, LOC_IMG = null, ARR_IMG = null, PAD_IMG = null;
const CAMPOS = () => [...document.querySelectorAll('#form input[id], #form select[id], #form textarea[id]')].filter(el => el.type !== 'file');
function estadoAtual() {
  const f = {}; CAMPOS().forEach(el => f[el.id] = el.type === 'checkbox' ? el.checked : el.value);
  return { versao: 1, campos: f, inversores: INV, norma_manual: normaManual, loc_img: LOC_IMG, arranjo: ARR, arr_img: ARR_IMG, pad_img: PAD_IMG };
}
function aplicarEstado(st) {
  if (!st || !st.campos) return;
  Object.entries(st.campos).forEach(([id, val]) => { const el = $(id); if (!el || el.type === 'file') return; if (el.type === 'checkbox') el.checked = !!val; else el.value = val; });
  if (Array.isArray(st.inversores) && st.inversores.length) INV = st.inversores;
  normaManual = !!st.norma_manual;
  if (st.loc_img) LOC_IMG = st.loc_img;
  if (st.arr_img) ARR_IMG = st.arr_img;
  if (st.pad_img) PAD_IMG = st.pad_img;
  if (st.arranjo && Array.isArray(st.arranjo.grupos)) ARR = st.arranjo;
}
async function salvarProjeto() {
  const msg = $('salvar-msg');
  if (!LEAD_ID) { msg.textContent = 'Abra pelo botão "📐 Projeto" na ficha do cliente para salvar no CRM.'; msg.style.color = '#f87171'; return; }
  const { data: ses } = await sb.auth.getSession();
  const st = { ...estadoAtual(), salvo_em: new Date().toISOString(), salvo_por: ses && ses.session ? ses.session.user.email : null };
  msg.textContent = '⏳ Salvando…'; msg.style.color = '#e0e0e0';
  let r;
  if (PROJ_ID) r = await sb.from('projetos').update({ projeto_gd: st }).eq('id', PROJ_ID).select('id');
  else r = await sb.from('projetos').insert({ lead_id: LEAD_ID, projeto_gd: st }).select('id');
  if (r.error || !r.data || !r.data.length) { msg.textContent = '⚠ Não salvou' + (r.error ? ': ' + r.error.message : ' (só engenharia e administrador podem salvar o projeto)'); msg.style.color = '#f87171'; return; }
  PROJ_ID = r.data[0].id; sujo = false;
  msg.textContent = '✓ Projeto salvo no CRM às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); msg.style.color = '#bbf7d0';
}
window.addEventListener('beforeunload', ev => { if (sujo && LEAD_ID) { ev.preventDefault(); ev.returnValue = ''; } });
$('form').addEventListener('input', () => { sujo = true; });
$('form').addEventListener('change', () => { sujo = true; });

async function carregarDoCrm() {
  const id = +new URLSearchParams(location.search).get('lead');
  if (!id) { aviso('Sem cliente do CRM: preencha os dados à mão (ou abra pelo botão "📐 Projeto" na ficha do negócio ganho).'); return; }
  if (typeof sb === 'undefined' || !sb) { aviso('Sem conexão com o CRM.', true); return; }
  const { data: ses } = await sb.auth.getSession();
  if (!ses || !ses.session) { aviso('Entre no CRM primeiro (mesmo login) e abra de novo pelo botão "📐 Projeto".', true); return; }
  aviso('Carregando dados do cliente…');
  const { data: l, error } = await sb.from('leads').select('*').eq('id', id).maybeSingle();
  if (error || !l) { aviso('Não consegui abrir o cliente nº ' + id + (error ? ': ' + error.message : ''), true); return; }
  LEAD_ID = id;
  const pj = ((await sb.from('projetos').select('id, projeto_gd').eq('lead_id', id).order('id').limit(1)).data || [])[0] || null;
  if (pj) PROJ_ID = pj.id;
  let o = null;
  if (l.orcamento_ganho_id) o = (await sb.from('orcamentos').select('*').eq('id', l.orcamento_ganho_id).maybeSingle()).data;
  if (!o) o = ((await sb.from('orcamentos').select('*').eq('lead_id', id).order('criado_em', { ascending: false }).limit(1)).data || [])[0] || null;
  const d = (o && o.dados) || {}, cl = d.cliente || {}, kit = d.kit || {};
  const docs = Array.isArray(l.documentos) ? l.documentos : [];
  // cliente e obra
  setv('cli', l.nome || cl.nome);
  setv('end', l.endereco || cl.endereco);
  setv('cep', l.cep || cl.cep);
  const cid = String(l.cidade || cl.cidade || '');
  const m = cid.match(/^(.*?)\s*[\/\-–]\s*([A-Za-z]{2})$/);
  setv('cid', m ? m[1] : cid); setv('uf', m ? m[2].toUpperCase() : (d.regiao && d.regiao.uf) || '');
  $('bai').value = /rural|interior|linha/i.test(l.endereco || cl.endereco || '') ? 'Interior' : '';
  setv('uc', l.uc || cl.uc);
  $('conc').value = mapConc(l.concessionaria || cl.concessionaria);
  const loc = docs.filter(x => x.tipo === 'localizacao' && x.valor).pop();
  if (loc) { const [la, lo] = String(loc.valor).split(',').map(x => x.trim()); setv('lat', la); setv('lon', lo); } else { $('lat').value = ''; $('lon').value = ''; }
  // padrão de entrada (pela classificação lida na fatura)
  const fat = docs.filter(x => x.tipo === 'fatura' && x.dados && x.dados.classificacao).pop();
  const cls = fat ? fat.dados.classificacao : '';
  if (/trif/i.test(cls)) $('pad').value = 'tri380'; else if (/bif/i.test(cls)) $('pad').value = 'bi380'; else if (/monof/i.test(cls)) $('pad').value = 'mono220';
  // estrutura
  const est = String(d.estrutura || '');
  $('estr').value = /fibro/i.test(est) ? 'fibro' : /met|zinc|trapez/i.test(est) ? 'metal' : /cer|colon/i.test(est) ? 'ceram' : /solo/i.test(est) ? 'solo' : /laje/i.test(est) ? 'laje' : $('estr').value;
  // kit: módulos e inversor
  const itens = Array.isArray(d.itens) ? d.itens.join('\n') : String(kit.itens || '');
  const qMod = +kit.mod || +((itens.match(/(\d+)\s*X\s*M[ÓO]DULO/i) || [])[1]) || 0;
  const wp = +((itens.match(/(\d{3,4})\s*W\b/i) || [])[1]) || 0;
  const marcaMod = (itens.match(/M[ÓO]DULO[^\n(]*\(([^)]*)\)/i) || [])[1] || '';
  if (wp) $('mwp').value = wp;
  const marcaOk = t => t && !/\bou\b|nacion|linha|\(|,/i.test(t);   // "JA Solar ou Ronma", "Módulos nacionais (linha FINAME)": marca ainda não definida
  $('mfab').value = marcaOk(marcaMod) ? marcaMod : ''; $('mmod').value = '';
  const linhaInv = (itens.match(/INVERSOR[^\n]*/i) || [''])[0];
  const kwInv = +String(kit.inv || linhaInv).replace(',', '.').match(/(\d+(?:\.\d+)?)\s*kW/i)?.[1] || 0;
  const qInv = +((linhaInv.match(/^(\d+)\s*X/i) || [])[1]) || 1;
  const marcaInv = (linhaInv.match(/\(([^)]*)\)/) || [])[1] || '';
  const fabInv = marcaOk(marcaInv) ? marcaInv : '';
  if (kwInv) {
    const porInv = Math.round(qMod / qInv);
    INV = Array.from({ length: qInv }, () => {
      const dois = porInv >= 8;
      return { fab: fabInv, mod: `${String(kwInv).replace('.', ',')} kW`, kw: kwInv, imax: '', impp: '', ipart: '', iin: '', ef: '', s1: dois ? Math.ceil(porInv / 2) : porInv, s2: dois ? Math.floor(porInv / 2) : 0, fase: 'auto' };
    });
  }
  casarCatalogo(wp, marcaMod, kwInv, marcaInv);
  // foto do padrão
  const fp = docs.filter(x => x.tipo === 'padrao' && x.path).pop();
  if (fp) { const img = await baixarImagem(fp.path); if (img) { IMG.imgpad = img; ORIG.imgpad = 'ficha'; } }
  normaManual = false;
  const salvo = pj && pj.projeto_gd;
  if (salvo) aplicarEstado(salvo);
  if (LOC_IMG) { const im = await baixarImagem(LOC_IMG); if (im) { IMG.imgloc = im; ORIG.imgloc = /anexo/.test(LOC_IMG) ? 'anexada' : 'mapa'; } }
  if (ARR_IMG) { const im = await baixarImagem(ARR_IMG); if (im) { IMG.imgarr = im; ORIG.imgarr = /anexo/.test(ARR_IMG) ? 'anexada' : 'desenho'; } }
  if (PAD_IMG) { const im = await baixarImagem(PAD_IMG); if (im) { IMG.imgpad = im; ORIG.imgpad = 'anexada'; } }
  renderInvs(); desenhar(); sujo = false;
  const falta = [];
  if (!loc) falta.push('localização');
  if (!IMG.imgloc) falta.push('imagem da localização (🛰 Escolher no mapa)');
  if (!fat || !cls) falta.push('tipo do padrão (confira mono/bi/tri e a tensão)');
  if (!fp) falta.push('foto do padrão');
  if (!$('mequip').value || !INV.every(x => x.eq)) falta.push('escolher módulo e inversor do cadastro (ou dados do datasheet)'); falta.push('disjuntor geral e cabo do padrão');
  if (salvo) { aviso(`✓ ${l.nome}: projeto salvo em ${new Date(salvo.salvo_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}${salvo.salvo_por ? ' por ' + salvo.salvo_por : ''} — figuras: ${['imgloc', 'imgpad', 'imgarr'].filter(k => IMG[k]).length} de 3 prontas.`); return; }
  aviso(`✓ ${l.nome} carregado${o ? ' · proposta Nº ' + String(o.id).padStart(5, '0') + ' · ' + (o.kwp || '') + ' kWp' : ''}. Confira: ${falta.join(', ')}.`);
}

// ══ Mapa de satélite (Esri World Imagery pela função mapa-tile) ══
// Modo "📍 Localização": arrasta o mapa até o alfinete e salva a figura da localização (Figura 2.1).
// Modo "☀️ Módulos": desenha os módulos em escala real sobre o telhado e salva a figura da disposição (Figura 3.1).
const MAPA = { lat: -26.7262, lon: -52.7205, z: 18, cache: new Map(), token: '', modo: 'loc', arrasto: 'placa', sel: null };
let ARR = { tilt: 10, gap: 2, grupos: [] };   // grupos: { id, lat, lon, rot, orient, mods: [{ x, y }] } — x, y em metros (sistema do grupo, y para baixo)
const TS = 256, ZMAX_NATIVO = 20, ZMAX = 22;
const lonX = (lon, z) => (lon + 180) / 360 * TS * 2 ** z;
const latY = (lat, z) => { const s = Math.sin(lat * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TS * 2 ** z; };
const xLon = (x, z) => x / (TS * 2 ** z) * 360 - 180;
const yLat = (y, z) => { const n = Math.PI - 2 * Math.PI * y / (TS * 2 ** z); return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); };
const mpp = () => 156543.03392 * Math.cos(MAPA.lat * Math.PI / 180) / 2 ** MAPA.z;   // metros por pixel
function dimModulo() {   // medida do módulo (mm) no campo Dimensões → metros, já com a inclinação do telhado
  const nums = (v('mdim').match(/\d+(?:[.,]\d+)?/g) || []).map(num);
  let L = (nums[0] || 2278) / 1000, W = (nums[1] || 1134) / 1000; if (W > L) [L, W] = [W, L];
  return { L, W, cos: Math.cos((+ARR.tilt || 0) * Math.PI / 180) };
}
function tamGrupo(gr) {   // largura (através do caimento) e altura (no sentido do caimento, encurtada pela inclinação), em metros
  const d = dimModulo();
  return gr.orient === 'paisagem' ? { w: d.L, h: d.W * d.cos } : { w: d.W, h: d.L * d.cos };
}
function tileImg(z, x, y) {
  const k = z + '/' + x + '/' + y;
  if (MAPA.cache.has(k)) return MAPA.cache.get(k);
  const im = new Image(); im.crossOrigin = 'anonymous';
  im.onload = () => { im.vazio = semDados(im); desenharMapa(); }; im.onerror = () => { im.falhou = true; desenharMapa(); };
  im.src = `${SUPABASE_URL}/functions/v1/mapa-tile?z=${z}&x=${x}&y=${y}&t=${encodeURIComponent(MAPA.token)}`;
  MAPA.cache.set(k, im); return im;
}
const ancoraPx = (gr, x0, y0) => [lonX(gr.lon, MAPA.z) - x0, latY(gr.lat, MAPA.z) - y0];
function totalKit() { return INV.reduce((a, x) => a + num(x.s1) + num(x.s2), 0); }
function totalDesenho() { return ARR.grupos.reduce((a, g) => a + g.mods.length, 0); }

function semDados(im) {   // tile cinza liso com "Map data not yet available"
  try {
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
    g.drawImage(im, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data;
    let n = 0, s = 0, s2 = 0, cinza = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], gg = d[i + 1], b = d[i + 2]; if (r > 232 && gg > 232 && b > 232) continue;   // letras brancas
      n++; s += r; s2 += r * r; if (Math.abs(r - gg) < 5 && Math.abs(gg - b) < 5) cinza++;
    }
    if (n < 600) return false;
    const m = s / n, dp = Math.sqrt(Math.max(0, s2 / n - m * m));
    return cinza / n > 0.97 && dp < 4 && m > 185 && m < 225;
  } catch (e) { return false; }
}
function desenharMapa(final) {
  const cv = $('mapa-cv'); if (!cv) return { faltam: 0, falhas: 0 };
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, z = MAPA.z;
  const zt = Math.min(z, ZMAX_NATIVO), esc = 2 ** (z - zt), T = TS * esc, n = 2 ** zt;
  const cx = lonX(MAPA.lon, z), cy = latY(MAPA.lat, z), x0 = cx - W / 2, y0 = cy - H / 2;
  g.fillStyle = '#222'; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = true;
  let faltam = 0, falhas = 0, ampl = 0;
  for (let tx = Math.floor(x0 / T); tx <= Math.floor((x0 + W) / T); tx++)
    for (let ty = Math.floor(y0 / T); ty <= Math.floor((y0 + H) / T); ty++) {
      if (ty < 0 || ty >= n) continue;
      // onde a Esri não tem imagem nesse zoom ("Map data not yet available"), usa o nível anterior ampliado
      const xx = ((tx % n) + n) % n;
      let im = tileImg(zt, xx, ty), d = 0;
      while (im.vazio && d < 5 && zt - d > 3) { d++; im = tileImg(zt - d, xx >> d, ty >> d); }
      if (d) ampl = Math.max(ampl, d);
      if (im.complete && im.naturalWidth && !im.vazio) {
        const s = TS / 2 ** d;
        g.drawImage(im, (xx % 2 ** d) * s, (ty % 2 ** d) * s, s, s, Math.round(tx * T - x0), Math.round(ty * T - y0), Math.ceil(T), Math.ceil(T));
      } else if (im.falhou) falhas++; else if (!im.vazio) faltam++;
    }
  const m = mpp();
  // módulos
  ARR.grupos.forEach(gr => {
    const [ax, ay] = ancoraPx(gr, x0, y0), t = tamGrupo(gr), w = t.w / m, h = t.h / m;
    g.save(); g.translate(ax, ay); g.rotate(gr.rot * Math.PI / 180);
    gr.mods.forEach(md => {
      const px = md.x / m - w / 2, py = md.y / m - h / 2;
      g.fillStyle = 'rgba(16,32,90,.92)'; g.fillRect(px, py, w, h);
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = Math.max(1, w / 40); g.strokeRect(px, py, w, h);
      if (w > 18) {   // linhas das células (visual)
        g.strokeStyle = 'rgba(160,190,255,.35)'; g.lineWidth = 1; g.beginPath();
        const nc = gr.orient === 'paisagem' ? 12 : 6, nr = gr.orient === 'paisagem' ? 6 : 12;
        for (let i = 1; i < nc; i++) { g.moveTo(px + w * i / nc, py); g.lineTo(px + w * i / nc, py + h); }
        for (let i = 1; i < nr; i++) { g.moveTo(px, py + h * i / nr); g.lineTo(px + w, py + h * i / nr); }
        g.stroke();
      }
    });
    if (!final && MAPA.modo === 'mod' && MAPA.sel === gr.id && gr.mods.length) {   // contorno do arranjo selecionado
      const xs = gr.mods.map(md => md.x / m), ys = gr.mods.map(md => md.y / m);
      g.strokeStyle = '#FFC107'; g.lineWidth = 2; g.setLineDash([6, 4]);
      g.strokeRect(Math.min(...xs) - w / 2 - 4, Math.min(...ys) - h / 2 - 4, Math.max(...xs) - Math.min(...xs) + w + 8, Math.max(...ys) - Math.min(...ys) + h + 8);
      g.setLineDash([]);
    }
    g.restore();
  });
  // alfinete (só no modo localização)
  if (MAPA.modo === 'loc') {
    const px = W / 2, py = H / 2;
    g.fillStyle = '#dc2626'; g.strokeStyle = '#fff'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(px, py); g.bezierCurveTo(px - 14, py - 18, px - 12, py - 34, px, py - 34); g.bezierCurveTo(px + 12, py - 34, px + 14, py - 18, px, py); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py - 24, 4.5, 0, 7); g.fill();
  }
  // área da figura (o que vai para o memorial): fora dela fica escurecido
  const F = quadroFig(W, H);
  if (!final) {
    g.fillStyle = 'rgba(0,0,0,.5)';
    g.fillRect(0, 0, W, F.y); g.fillRect(0, F.y + F.h, W, H - F.y - F.h); g.fillRect(0, F.y, F.x, F.h); g.fillRect(F.x + F.w, F.y, W - F.x - F.w, F.h);
    g.strokeStyle = '#FFC107'; g.lineWidth = 2; g.setLineDash([8, 5]); g.strokeRect(F.x, F.y, F.w, F.h); g.setLineDash([]);
    g.font = 'bold 11px Arial'; g.fillStyle = '#FFC107'; g.textAlign = 'left'; g.fillText('ÁREA DA FIGURA', F.x, F.y - 6);
  }
  // norte
  const R = F.x + F.w, B = F.y + F.h;
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(R - 46, F.y + 10, 36, 46); g.fillStyle = '#111';
  g.beginPath(); g.moveTo(R - 28, F.y + 16); g.lineTo(R - 36, F.y + 38); g.lineTo(R - 28, F.y + 33); g.lineTo(R - 20, F.y + 38); g.closePath(); g.fill();
  g.font = 'bold 12px Arial'; g.textAlign = 'center'; g.fillText('N', R - 28, F.y + 52);
  // escala
  const alvo = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find(x => x / m >= 80) || 5000, bw = alvo / m;
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(R - bw - 30, B - 34, bw + 20, 24);
  g.fillStyle = '#111'; g.fillRect(R - bw - 20, B - 18, bw, 4); g.font = '11px Arial'; g.textAlign = 'center';
  g.fillText(alvo >= 1000 ? alvo / 1000 + ' km' : alvo + ' m', R - bw / 2 - 20, B - 22);
  // legenda
  const nD = totalDesenho(), wp = n_('mwp');
  const leg = MAPA.modo === 'mod'
    ? [`${v('cli') || 'Disposição dos módulos'} — ${nD} módulos · ${fmt(nD * wp / 1000)} kWp`, `${v('mfab')} ${wp} Wp · ${(v('mdim') || '').replace(/\s+/g, ' ')} · inclinação ${ARR.tilt}°`]
    : [v('cli') || 'Local da instalação', (v('uc') ? 'UC ' + v('uc') + ' · ' : '') + `Lat ${MAPA.lat.toFixed(6)} · Lon ${MAPA.lon.toFixed(6)}`];
  g.font = 'bold 12px Arial'; const lw = Math.min(F.w - 70, Math.max(...leg.map(t => g.measureText(t).width)) + 20);
  g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(F.x + 10, F.y + 10, lw, 42); g.fillStyle = '#111'; g.textAlign = 'left';
  g.fillText(leg[0], F.x + 20, F.y + 27, lw - 20); g.font = '11px Arial'; g.fillText(leg[1], F.x + 20, F.y + 44, lw - 20);
  g.font = '9px Arial'; g.fillStyle = 'rgba(255,255,255,.85)'; g.textAlign = 'left'; g.fillText('Imagem: Esri, Maxar, Earthstar Geographics', F.x + 8, B - 8);
  // situação
  const st = $('mapa-st');
  if (st) {
    if (falhas) st.textContent = '⚠ Algumas imagens não carregaram (diminua o zoom ou confira a chave ARCGIS_API_KEY)';
    else if (faltam) st.textContent = '⏳ Carregando imagem…';
    else st.textContent = (MAPA.modo === 'loc' ? `Zoom ${z} · arraste o mapa até o alfinete ficar sobre o local` : `Zoom ${z}`) + (z > ZMAX_NATIVO || ampl ? ` · imagem ampliada (a Esri tem foto até o zoom ${Math.min(z, ZMAX_NATIVO) - ampl} aqui)` : '');
  }
  const ct = $('arr-cont');
  if (ct) { const k = totalKit(); ct.innerHTML = `<b style="color:${nD === k ? '#4ade80' : '#facc15'}">${nD} de ${k} módulos</b> · ${fmt(nD * wp / 1000)} kWp${nD !== k ? ' — o desenho não bate com o kit' : ''}`; }
  const rr = $('arr-rot'), gs = ARR.grupos.find(x => x.id === MAPA.sel);
  if (rr && gs && document.activeElement !== rr) { rr.value = gs.rot; $('arr-rot-v').textContent = gs.rot + '°'; }
  return { faltam, falhas };
}
const n_ = id => num($(id).value);
function quadroFig(W, H) { const w = Math.round(W * 0.74), h = Math.round(w * 0.6); return { x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w, h }; }

// ponto da tela (px do canvas) → módulo atingido
function acharModulo(px, py) {
  const cv = $('mapa-cv'), W = cv.width, H = cv.height, m = mpp();
  const x0 = lonX(MAPA.lon, MAPA.z) - W / 2, y0 = latY(MAPA.lat, MAPA.z) - H / 2;
  for (let gi = ARR.grupos.length - 1; gi >= 0; gi--) {
    const gr = ARR.grupos[gi], [ax, ay] = ancoraPx(gr, x0, y0), r = -gr.rot * Math.PI / 180, t = tamGrupo(gr);
    const dx = px - ax, dy = py - ay, lx = (dx * Math.cos(r) - dy * Math.sin(r)) * m, ly = (dx * Math.sin(r) + dy * Math.cos(r)) * m;
    for (let i = gr.mods.length - 1; i >= 0; i--) { const md = gr.mods[i]; if (Math.abs(lx - md.x) <= t.w / 2 && Math.abs(ly - md.y) <= t.h / 2) return { gr, i }; }
  }
  return null;
}
function novoArranjo() {
  const filas = Math.max(1, Math.min(20, parseInt($('arr-filas').value) || 1)), cols = Math.max(1, Math.min(40, parseInt($('arr-cols').value) || 1));
  const gr = { id: Date.now(), lat: MAPA.lat, lon: MAPA.lon, rot: +$('arr-rot').value || 0, orient: $('arr-or').value, mods: [] };
  const t = tamGrupo(gr), gap = (+ARR.gap || 0) / 100;
  for (let f = 0; f < filas; f++) for (let c = 0; c < cols; c++)
    gr.mods.push({ x: (c - (cols - 1) / 2) * (t.w + gap), y: (f - (filas - 1) / 2) * (t.h + gap) });
  ARR.grupos.push(gr); MAPA.sel = gr.id; sujo = true; desenharMapa();
}
function excluirArranjo() { ARR.grupos = ARR.grupos.filter(g => g.id !== MAPA.sel); MAPA.sel = null; sujo = true; desenharMapa(); }

function modoMapa(md) {
  MAPA.modo = md;
  $('mapa-tit').textContent = md === 'loc' ? '🛰 Localização da instalação' : '☀️ Disposição dos módulos';
  $('mapa-tab-loc').classList.toggle('on', md === 'loc'); $('mapa-tab-mod').classList.toggle('on', md === 'mod');
  $('arr-barra').style.display = md === 'mod' ? 'flex' : 'none';
  $('mapa-ok').textContent = md === 'loc' ? '📸 Usar esta posição e salvar a imagem' : '📸 Salvar a disposição dos módulos';
  if (md === 'mod' && MAPA.z < 19) MAPA.z = 19;
  desenharMapa();
}

async function abrirMapa(modo) {
  const { data } = await sb.auth.getSession();
  if (!data || !data.session) { alert('Entre no CRM primeiro.'); return; }
  MAPA.token = data.session.access_token;
  const la = num(v('lat')), lo = num(v('lon'));
  if (la && lo) { MAPA.lat = la; MAPA.lon = lo; }
  let ov = $('mapa-ov');
  if (!ov) {
    ov = document.createElement('div'); ov.id = 'mapa-ov';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.8);z-index:100;display:flex;align-items:center;justify-content:center;padding:10px';
    const bt = 'height:32px;background:#222;color:#e0e0e0;border:1px solid #2e2e2e;border-radius:6px;cursor:pointer;padding:0 10px;font-size:13px';
    const ip = 'width:56px;height:30px;background:#222;color:#e0e0e0;border:1px solid #2e2e2e;border-radius:6px;padding:0 6px';
    ov.innerHTML = `<style>#mapa-ov .on{background:#FFC107!important;color:#111!important;border-color:#FFC107!important;font-weight:700}#mapa-ov label{display:inline;color:#8a8a8a;font-size:12px;margin:0}</style>
      <div style="background:#1a1a1a;border:1px solid #2e2e2e;border-radius:12px;padding:12px;width:min(1000px,100%);max-height:100vh;overflow:auto">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
        <b style="color:#FFC107" id="mapa-tit"></b><span id="mapa-st" style="font-size:12px;color:#8a8a8a;flex:1"></span>
        <button type="button" id="mapa-tab-loc" style="${bt}">📍 Localização</button><button type="button" id="mapa-tab-mod" style="${bt}">☀️ Módulos</button>
        <button type="button" id="mapa-menos" style="${bt};font-size:18px;width:36px">−</button><button type="button" id="mapa-mais" style="${bt};font-size:18px;width:36px">+</button>
      </div>
      <div id="arr-barra" style="display:none;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-bottom:8px;font-size:12px">
        <span><label>Filas</label> <input id="arr-filas" type="number" min="1" value="2" style="${ip}"></span>
        <span><label>× Colunas</label> <input id="arr-cols" type="number" min="1" value="4" style="${ip}"></span>
        <select id="arr-or" style="${ip};width:auto"><option value="retrato">Retrato</option><option value="paisagem">Paisagem</option></select>
        <button type="button" id="arr-add" style="${bt};background:#166534;color:#fff;border-color:#166534">+ Adicionar arranjo</button>
        <span><label>Giro</label> <input id="arr-rot" type="range" min="-180" max="180" value="0" style="vertical-align:middle;width:130px"> <span id="arr-rot-v" style="color:#e0e0e0">0°</span></span>
        <span><label>Inclinação</label> <input id="arr-tilt" type="number" min="0" max="60" value="10" style="${ip}"><label>°</label></span>
        <span><label>Espaço</label> <input id="arr-gap" type="number" min="0" max="50" value="2" style="${ip}"><label>cm</label></span>
        <span><label>Arrastar:</label> <button type="button" id="arr-dr-placa" style="${bt}">placa</button><button type="button" id="arr-dr-arr" style="${bt}">arranjo</button></span>
        <button type="button" id="arr-enq" style="${bt}" title="Centraliza e aproxima até os módulos encherem a área da figura">🎯 Enquadrar</button>
        <button type="button" id="arr-del" style="${bt};color:#f87171;border-color:#7f1d1d">Excluir arranjo</button>
        <span id="arr-cont" style="color:#e0e0e0"></span>
        <span style="color:#8a8a8a;width:100%">O que está dentro do retângulo amarelo é a figura que vai para o memorial · clique numa placa para selecionar o arranjo · arraste fora das placas para mover o mapa · <b>duplo clique</b> remove a placa · <b>Shift + clique</b> no vazio adiciona uma placa ao arranjo selecionado.</span>
      </div>
      <canvas id="mapa-cv" width="960" height="560" style="width:100%;height:auto;border-radius:8px;cursor:grab;touch-action:none;background:#222"></canvas>
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
        <button type="button" class="btn" id="mapa-ok" style="width:auto;margin:0"></button>
        <button type="button" class="btn" id="mapa-x" style="width:auto;margin:0;background:#222;color:#e0e0e0;border:1px solid #2e2e2e">Fechar</button>
      </div></div>`;
    document.body.appendChild(ov);
    const cv = $('mapa-cv');
    const zoom = (dz, ex, ey) => {
      const nz = Math.min(ZMAX, Math.max(3, MAPA.z + dz)); if (nz === MAPA.z) return;
      const W = cv.width, H = cv.height; ex = ex ?? W / 2; ey = ey ?? H / 2;
      const ax = lonX(MAPA.lon, MAPA.z) - W / 2 + ex, ay = latY(MAPA.lat, MAPA.z) - H / 2 + ey;
      const alon = xLon(ax, MAPA.z), alat = yLat(ay, MAPA.z);
      MAPA.z = nz; MAPA.lon = xLon(lonX(alon, nz) - ex + W / 2, nz); MAPA.lat = yLat(latY(alat, nz) - ey + H / 2, nz); desenharMapa();
    };
    $('mapa-mais').onclick = () => zoom(1); $('mapa-menos').onclick = () => zoom(-1);
    $('mapa-tab-loc').onclick = () => modoMapa('loc'); $('mapa-tab-mod').onclick = () => modoMapa('mod');
    $('arr-add').onclick = novoArranjo; $('arr-enq').onclick = () => { enquadrarArranjo(); desenharMapa(); }; $('arr-del').onclick = excluirArranjo;
    const arrasto = q => { MAPA.arrasto = q; $('arr-dr-placa').classList.toggle('on', q === 'placa'); $('arr-dr-arr').classList.toggle('on', q === 'arranjo'); };
    $('arr-dr-placa').onclick = () => arrasto('placa'); $('arr-dr-arr').onclick = () => arrasto('arranjo'); arrasto('placa');
    $('arr-rot').oninput = e => { $('arr-rot-v').textContent = e.target.value + '°'; const gs = ARR.grupos.find(x => x.id === MAPA.sel); if (gs) { gs.rot = +e.target.value; sujo = true; } desenharMapa(); };
    $('arr-tilt').oninput = e => { ARR.tilt = Math.max(0, Math.min(60, +e.target.value || 0)); sujo = true; desenharMapa(); };
    $('arr-gap').oninput = e => { ARR.gap = Math.max(0, Math.min(50, +e.target.value || 0)); };
    const k = () => cv.width / cv.getBoundingClientRect().width;
    const ponto = e => { const r = cv.getBoundingClientRect(), s = k(); return [(e.clientX - r.left) * s, (e.clientY - r.top) * s]; };
    let arr = null;
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId);
      const [px, py] = ponto(e);
      let alvo = null;
      if (MAPA.modo === 'mod') {
        const hit = acharModulo(px, py);
        if (hit) { MAPA.sel = hit.gr.id; alvo = MAPA.arrasto === 'arranjo' ? { gr: hit.gr } : { gr: hit.gr, i: hit.i }; desenharMapa(); }
        else if (e.shiftKey) {   // Shift + clique no vazio: nova placa no arranjo selecionado
          const gr = ARR.grupos.find(x => x.id === MAPA.sel);
          if (gr) {
            const W = cv.width, H = cv.height, m = mpp(), x0 = lonX(MAPA.lon, MAPA.z) - W / 2, y0 = latY(MAPA.lat, MAPA.z) - H / 2;
            const [ax, ay] = ancoraPx(gr, x0, y0), r = -gr.rot * Math.PI / 180, dx = px - ax, dy = py - ay;
            gr.mods.push({ x: (dx * Math.cos(r) - dy * Math.sin(r)) * m, y: (dx * Math.sin(r) + dy * Math.cos(r)) * m }); sujo = true; desenharMapa(); return;
          }
        }
      }
      arr = { x: e.clientX, y: e.clientY, alvo }; cv.style.cursor = 'grabbing';
    });
    cv.addEventListener('pointermove', e => {
      if (!arr) return;
      const s = k(), dx = (e.clientX - arr.x) * s, dy = (e.clientY - arr.y) * s; arr.x = e.clientX; arr.y = e.clientY;
      const a = arr.alvo;
      if (!a) { MAPA.lon = xLon(lonX(MAPA.lon, MAPA.z) - dx, MAPA.z); MAPA.lat = yLat(latY(MAPA.lat, MAPA.z) - dy, MAPA.z); }
      else if (a.i === undefined) { a.gr.lon = xLon(lonX(a.gr.lon, MAPA.z) + dx, MAPA.z); a.gr.lat = yLat(latY(a.gr.lat, MAPA.z) + dy, MAPA.z); sujo = true; }
      else { const r = -a.gr.rot * Math.PI / 180, m = mpp(), md = a.gr.mods[a.i]; md.x += (dx * Math.cos(r) - dy * Math.sin(r)) * m; md.y += (dx * Math.sin(r) + dy * Math.cos(r)) * m; sujo = true; }
      desenharMapa();
    });
    const soltar = () => { arr = null; cv.style.cursor = 'grab'; };
    cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', soltar);
    cv.addEventListener('dblclick', e => {
      if (MAPA.modo !== 'mod') return;
      const [px, py] = ponto(e), hit = acharModulo(px, py);
      if (hit) { hit.gr.mods.splice(hit.i, 1); if (!hit.gr.mods.length) excluirArranjo(); sujo = true; desenharMapa(); }
    });
    cv.addEventListener('wheel', e => { e.preventDefault(); const [px, py] = ponto(e); zoom(e.deltaY < 0 ? 1 : -1, px, py); }, { passive: false });
    $('mapa-x').onclick = () => ov.style.display = 'none';
    $('mapa-ok').onclick = () => MAPA.modo === 'loc' ? usarMapa() : salvarArranjo();
  }
  $('arr-tilt').value = ARR.tilt; $('arr-gap').value = ARR.gap;
  if (modo === 'mod' && ARR.grupos.length) { const g0 = ARR.grupos[0]; MAPA.lat = g0.lat; MAPA.lon = g0.lon; MAPA.sel = g0.id; }
  if (modo === 'mod' && !ARR.grupos.length) {   // sugestão inicial: o kit em 2 filas
    const k = totalKit(); if (k) { $('arr-filas').value = k >= 8 ? 2 : 1; $('arr-cols').value = Math.ceil(k / (k >= 8 ? 2 : 1)); }
  }
  ov.style.display = 'flex'; modoMapa(modo || 'loc');
}
async function guardarImagem(url, nome) {
  if (!LEAD_ID) return null;
  const blob = await (await fetch(url)).blob(), path = `lead-${LEAD_ID}/${nome}-${Date.now()}.jpg`;
  const up = await sb.storage.from('documentos').upload(path, blob, { contentType: 'image/jpeg' });
  if (up.error) { aviso('⚠ A imagem ficou no projeto, mas não foi guardada no CRM: ' + up.error.message, true); return null; }
  return path;
}
function gerarImagem() {
  const r = desenharMapa(true);
  if ((r.faltam || r.falhas) && !confirm('Parte da imagem ainda não carregou. Salvar assim mesmo?')) { desenharMapa(); return null; }
  try {
    const cv = $('mapa-cv'), F = quadroFig(cv.width, cv.height), out = document.createElement('canvas');
    out.width = F.w; out.height = F.h; out.getContext('2d').drawImage(cv, F.x, F.y, F.w, F.h, 0, 0, F.w, F.h);
    const u = out.toDataURL('image/jpeg', 0.92); desenharMapa(); return u;
  } catch (e) { alert('Não foi possível gerar a imagem do mapa.'); return null; }
}
async function usarMapa() {
  const url = gerarImagem(); if (!url) return;
  $('lat').value = MAPA.lat.toFixed(6); $('lon').value = MAPA.lon.toFixed(6);
  IMG.imgloc = url; ORIG.imgloc = 'mapa'; sujo = true; $('mapa-ov').style.display = 'none'; desenhar();
  const p = await guardarImagem(url, 'mapa'); if (p) { LOC_IMG = p; await salvarProjeto(); }
}
function enquadrarArranjo() {   // centraliza e escolhe o maior zoom em que todos os módulos cabem na figura
  const Z = 22, m21 = 156543.03392 * Math.cos(MAPA.lat * Math.PI / 180) / 2 ** Z;
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  ARR.grupos.forEach(gr => {
    const ax = lonX(gr.lon, Z), ay = latY(gr.lat, Z), r = gr.rot * Math.PI / 180, t = tamGrupo(gr), meia = Math.hypot(t.w, t.h) / 2 / m21;
    gr.mods.forEach(md => {
      const px = ax + (md.x * Math.cos(r) - md.y * Math.sin(r)) / m21, py = ay + (md.x * Math.sin(r) + md.y * Math.cos(r)) / m21;
      x1 = Math.min(x1, px - meia); x2 = Math.max(x2, px + meia); y1 = Math.min(y1, py - meia); y2 = Math.max(y2, py + meia);
    });
  });
  if (!isFinite(x1)) return;
  const cv = $('mapa-cv'), F = quadroFig(cv.width, cv.height), lw = F.w * 0.7, lh = F.h * 0.6;
  let z = ZMAX; while (z > 17 && ((x2 - x1) / 2 ** (Z - z) > lw || (y2 - y1) / 2 ** (Z - z) > lh)) z--;
  MAPA.z = z;
  MAPA.lon = xLon((x1 + x2) / 2, Z); MAPA.lat = yLat((y1 + y2) / 2, Z);
}
async function esperarImagens(ms = 6000) {
  const fim = Date.now() + ms;
  while (Date.now() < fim) { const r = desenharMapa(); if (!r.faltam) return; await new Promise(ok => setTimeout(ok, 250)); }
}
async function salvarArranjo() {
  if (!ARR.grupos.length && !confirm('Nenhum módulo desenhado. Salvar só a imagem ampliada do telhado como Figura 3.1?')) return;
  const nD = totalDesenho(), k = totalKit();
  if (k && nD !== k && !confirm(`O desenho tem ${nD} módulos e o kit tem ${k}. Salvar assim mesmo?`)) return;
  MAPA.sel = null;
  const st = $('mapa-st'); if (st) st.textContent = '⏳ Carregando a imagem…';
  await esperarImagens();
  const url = gerarImagem(); if (!url) return;
  IMG.imgarr = url; ORIG.imgarr = 'desenho'; sujo = true; $('mapa-ov').style.display = 'none'; desenhar();
  const p = await guardarImagem(url, 'arranjo'); if (p) { ARR_IMG = p; await salvarProjeto(); }
}

$('data').valueAsDate = new Date();
renderInvs();
desenhar();
carregarCatalogo().then(carregarDoCrm);
window.novoEquip = novoEquip; window.aplicarModulo = aplicarModulo;
window.abrirMapa = abrirMapa; window.salvarProjeto = salvarProjeto; window.aba = aba; window.addInv = addInv; window.delInv = delInv;
})();
