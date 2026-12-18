// Energtech — proposta: PDF, reimpressão, WhatsApp, itens, imagens
// (arquivo carregado pelo index.html; a ordem dos <script> importa)

// ── PROPOSTA EM PDF (modelo 2026) ───────────────────────────────────────────────────
// Textos editáveis no painel admin → Configurações → Proposta (PDF)
// contas da Viener (o vendedor escolhe em qual banco o cliente paga o kit)
const VIENER_CONTAS = [
  { id:'cresol', rotulo:'Cresol', dados:'Banco Cresol (133) · Agência 1616 · Conta 28391-6' },
  { id:'caixa', rotulo:'Caixa', dados:'Banco Caixa (104) · Agência 0702 · Conta 00577575796-0' },
  { id:'bb', rotulo:'Banco do Brasil', dados:'Banco do Brasil (001) · Agência 4072-X · Conta 5583-2' },
  { id:'sicoob', rotulo:'Sicoob', dados:'Banco Sicoob (756) · Agência 3032 · Conta 148.949-6' },
  { id:'santander', rotulo:'Santander', dados:'Banco Santander (033) · Agência 1238 · Conta 13002431-8' },
  { id:'sicredi', rotulo:'Sicredi', dados:'Banco Sicredi (748) · Agência 0230 · Conta 19291-2' },
  { id:'safra', rotulo:'Safra', dados:'Banco Safra (422) · Agência 0148 · Conta 581568-9' },
  { id:'pix', rotulo:'PIX', dados:'PIX (CNPJ): 33.105.788/0001-50' },
];
const PROPOSTA_PADRAO = {
  modulos_importado:  'JA Solar ou Ronma',
  inversor_importado: 'Sofar, Solis ou Huawei',
  modulos_nacional:   'Módulos nacionais (linha FINAME)',
  inversor_nacional:  'PHB',
  // fabricantes oferecidos no "Kit personalizado" (um por linha; o vendedor também pode digitar outro)
  marcas_modulos:    'DAH\nRonma\nJinko\nJA Solar\nRisen\nGokin\nTsun\nHansun\nTCL\nLongi\nTrina Solar\nBYD\nMinasol\nDMEGC\nAstronergy',
  marcas_inversores: 'Chint\nSolis\nPHB\nSofar\nGoodwe\nWEG\nSungrow\nDeye\nHuawei\nAuxsol\nLivoltek',
  garantia_inversor:  '10 anos contra defeitos de fabricação',
  garantia_modulos:   '12 anos contra defeitos de fabricação, além da garantia de geração do fabricante',
  garantia_servicos:  '1 ano de garantia dos serviços de instalação',
  inclusos: 'Projeto elétrico do sistema\nHomologação junto à Celesc\nART — Anotação de Responsabilidade Técnica\nInstalação completa: estrutura, cabos e proteções\n1 ano de assistência técnica Energtech',
  prazo_entrega: '30 dias após a aprovação',
  validade_dias: 15,
  pagamento: 'ENERGTECH ENERGIA SOLAR LTDA\nCNPJ e PIX: 40.297.488/0001-85\nBanco Sicoob (756) · Agência 3069 · Conta 271.041-2',
  codigo_finame: '3293385',
  servico_desc: 'Execução dos serviços de instalação elétrica, mecânica e civil do sistema fotovoltaico, incluindo elaboração do projeto elétrico, homologação junto à concessionária de energia, emissão da ART (Anotação de Responsabilidade Técnica) e comissionamento do sistema para entrada em operação.',
  fator_kit: 1.30,
  repasse_pct: 4,
  contatos: 'www.energtechsolar.com.br  ·  energtechsolar@gmail.com  ·  (49) 99182-8095  ·  Quilombo/SC e Aratiba/RS',
  concessionaria: 'Celesc',
  telefone_aprovacao: '49991828095',
  telefone_exibir: '(49) 99182-8095',
  avista_itens: 'Pagamento único, sem juros\nMelhor valor final\nLiberação imediata do projeto',
  parcelado_itens: 'Condição facilitada\nSem burocracia\nParcelamento direto com a Energtech',
  finame_itens: 'Linha BNDES para equipamentos nacionais\nParcelas fixas',
  // conta de luz depois do solar — regra 2027 (Lei 15.269/2025: Fio B 75% + ECR, GD II)
  regra_conta: '2027',          // '2027' = Fio B 75% + ECR · 'antiga' = só a taxa mínima
  fiob_kwh: 0.185,              // R$ por kWh compensado (Fio B 75%, com impostos)
  ecr_kwh: 0.186,               // R$ por kWh compensado (ECR 52,4% Celesc 2027; em SC o ICMS já incide na TUSD compensada)
  autoconsumo_pct: 30,          // % do consumo usado na hora em que gera (não paga Fio B nem ECR)
  minimo_mono_kwh: 30, minimo_bi_kwh: 50, minimo_tri_kwh: 100,
  // cores da proposta (régua em Configurações → Proposta)
  cor_escuro: '#111111', cor_escuro2: '#1f1f1f', cor_destaque: '#ffc107',
  fin_ativo: true,
  fin_banco: 'Caixa',
  fin_taxa_mes: 0.99,
  fin_prazos: '36, 48, 60, 72',
  fin_obs: 'Programa Reforma Casa Brasil\nSomente imóvel urbano\nSujeito às regras e limites do programa',
  faq: 'E em dias nublados ou de chuva? | O sistema continua gerando, em menor quantidade. A estimativa desta proposta já considera a média de sol de cada mês do ano.\nPreciso de baterias? | Não. O sistema fica ligado à rede da concessionária: a energia que sobra durante o dia vira crédito e é usada à noite e nos meses de menor geração.\nQuanto tempo dura o sistema? | Os módulos são feitos para gerar energia por mais de 25 anos. As garantias de cada equipamento estão nesta página.\nPrecisa de manutenção? | Pouca: limpeza dos módulos quando acumular sujeira e acompanhamento da geração pelo aplicativo do inversor.',
  rodape_legal: 'Energtech Engenharia Solar · CNPJ 40.297.488/0001-85 · Responsável técnico: Eng. Eletricista Eider Balena – CREA-SC 171497-7',
  imagens: { capa:'', pag2:'', pag3:'', pag4:'' },
  // fornecedores do kit (dados bancários + FINAME) — editáveis em Configurações
  fornecedores: [
    { id:'viener', nome:'Viener Tecnologia e Inovação LTDA', finame:'',
      dados:'CNPJ: 33.105.788/0001-50\nIE: 260017736\nRua A, Loteamento Mumbach 2, nº 457 · CEP 89891-000\nfaturamento@viener.com.br',
      conta_padrao:'cresol', contas: VIENER_CONTAS },
    { id:'maxsul', nome:'Maxsul Distribuidora de Combustíveis LTDA', finame:'Livoltek 750W~75kWp: 04340203',
      dados:'CNPJ: 00.326.969/0001-57\nBanco Itaú (341) · Agência 1312 · C/C 0099634-9' },
  ],
  fornecedor_padrao: '',
  // contas da Energtech para receber (a padrão já vem marcada na proposta)
  contas: [
    { id:'sicoob', rotulo:'Sicoob', dados:'ENERGTECH ENERGIA SOLAR LTDA\nCNPJ: 40.297.488/0001-85\nPIX: 40297488000185\nBanco Sicoob (756) · Agência 3069 · C/C 271.041-2' },
    { id:'caixa', rotulo:'Caixa', dados:'ENERGTECH ENERGIA SOLAR LTDA\nCNPJ: 40.297.488/0001-85\nPIX: 49991825362\nBanco Caixa (104) · Agência 4626 · C/C 000566314883-0' },
  ],
  conta_padrao: 'sicoob',
};
let PROPOSTA_CFG = JSON.parse(JSON.stringify(PROPOSTA_PADRAO));
// fornecedor escolhido já com a conta escolhida: os dados no PDF = cadastro + a conta (ex.: Viener → Caixa)
const contasForn = f => (f && Array.isArray(f.contas) ? f.contas.filter(c => c && c.dados) : []);
function contaFornDe(f, id) { const cs = contasForn(f); return cs.find(c => c.id === id) || cs.find(c => c.id === f.conta_padrao) || cs[0] || null; }
function comConta(f, c) { return f ? { ...f, conta_id: c ? c.id : null, conta_rotulo: c ? c.rotulo : null, dados: [f.dados, c ? c.dados : ''].filter(Boolean).join('\n') } : null; }
function fornecedorSel() {
  const id = (document.getElementById('prop-fornecedor') || {}).value;
  const f = (PROPOSTA_CFG.fornecedores || []).find(x => x.id === id) || null;
  return comConta(f, contaFornDe(f, (document.getElementById('prop-forn-conta') || {}).value));
}
function preencherContasFornecedor(manter) {
  const sel = document.getElementById('prop-forn-conta'), box = document.getElementById('box-forn-conta');
  if (!sel) return;
  const id = (document.getElementById('prop-fornecedor') || {}).value;
  const f = (PROPOSTA_CFG.fornecedores || []).find(x => x.id === id) || null, cs = contasForn(f);
  const atual = manter ? sel.value : '';
  sel.innerHTML = cs.map(c => `<option value="${escHtml(c.id)}">${escHtml(c.rotulo || c.dados)}${c.id === f.conta_padrao ? ' (padrão)' : ''}</option>`).join('');
  sel.value = cs.some(c => c.id === atual) ? atual : ((contaFornDe(f) || {}).id || '');
  if (box) box.style.display = cs.length > 1 ? '' : 'none';
}
function contaSel() {
  const cs = PROPOSTA_CFG.contas || [];
  const id = (document.getElementById('prop-conta-pag') || {}).value || PROPOSTA_CFG.conta_padrao;
  return cs.find(c => c.id === id) || cs[0] || { rotulo:'', dados: PROPOSTA_CFG.pagamento || '' };
}
function preencherSelectsPagamento(reiniciar) {
  const sf = document.getElementById('prop-fornecedor'), sc = document.getElementById('prop-conta-pag');
  if (!sf || !sc) return;
  const fAtual = reiniciar ? '' : sf.value, cAtual = reiniciar ? '' : sc.value;
  sf.innerHTML = '<option value="">— Não mostrar fornecedor —</option>' + (PROPOSTA_CFG.fornecedores || []).map(f => `<option value="${escHtml(f.id)}">${escHtml(f.nome)}</option>`).join('');
  sc.innerHTML = (PROPOSTA_CFG.contas || []).map(c => `<option value="${escHtml(c.id)}">${escHtml(c.rotulo)}${c.id === PROPOSTA_CFG.conta_padrao ? ' (padrão)' : ''}</option>`).join('');
  sf.value = [...sf.options].some(o => o.value === fAtual) && fAtual ? fAtual : (PROPOSTA_CFG.fornecedor_padrao || '');
  sc.value = [...sc.options].some(o => o.value === cAtual) && cAtual ? cAtual : (PROPOSTA_CFG.conta_padrao || '');
  preencherContasFornecedor(!reiniciar);
}

// variação típica da geração ao longo do ano no Sul (média = 1)
const PERFIL_MENSAL = [1.15, 1.10, 1.06, 0.96, 0.85, 0.78, 0.83, 0.93, 0.95, 1.06, 1.15, 1.18];
const MESES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
// imagens padrão (arquivos do site). O admin pode trocar cada uma pelo painel → Configurações → Imagens da proposta
const FOTOS_PROPOSTA = { capa:'proposta-capa.jpg', pag2:'', pag3:'', pag4:'' };
const SLOTS_IMAGEM = [
  ['capa', 'Capa (página 1)', 168, 95],
  ['pag2', 'Página 2 — rodapé (opcional)', 184, 52],
  ['pag3', 'Página 3 — rodapé (opcional)', 184, 52],
  ['pag4', 'Página 4 — rodapé (opcional)', 184, 52],
];
// logo da empresa: "clara" (texto branco, para fundo escuro: proposta) e "escura" (texto escuro, para fundo branco: contrato)
const LOGOS_PADRAO = { clara: 'logo-energtech.png', escura: 'logo-energtech-escura.png' };
const SLOTS_LOGO = [['clara', 'Logo para fundo escuro — proposta (PNG sem fundo, texto claro)'], ['escura', 'Logo para fundo claro — contrato (PNG sem fundo, texto escuro)']];
function urlLogo(t) { return ((PROPOSTA_CFG.logos || {})[t]) || LOGOS_PADRAO[t]; }
const _cacheLogo = {};
async function carregarLogoPng(url) {   // { src: dataURL PNG, w, h } — mantém a transparência
  if (!url) return null;
  if (_cacheLogo[url]) return _cacheLogo[url];
  try {
    const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const blob = await r.blob();
    const src = await new Promise((ok, erro) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = erro; fr.readAsDataURL(blob); });
    const dim = await new Promise((ok, erro) => { const im = new Image(); im.onload = () => ok({ w: im.naturalWidth, h: im.naturalHeight }); im.onerror = erro; im.src = src; });
    // o PDF aceita PNG: se veio outro formato, converte
    let png = src;
    if (!/^data:image\/png/.test(src)) { const im = new Image(); im.src = src; await im.decode(); const cv = document.createElement('canvas'); cv.width = dim.w; cv.height = dim.h; cv.getContext('2d').drawImage(im, 0, 0); png = cv.toDataURL('image/png'); }
    return (_cacheLogo[url] = { src: png, ...dim });
  } catch (e) { console.warn('Logo não carregou:', url, e); return null; }
}
let capaDaProposta = null; // foto escolhida pelo vendedor só para esta proposta
function urlImagem(slot) { const im = PROPOSTA_CFG.imagens || {}; return im[slot] || FOTOS_PROPOSTA[slot] || ''; }
let ultimoOrcamentoId = null;
const _cacheImg = {};

// carrega uma foto do site e recorta no formato pedido (como "cobrir").
// Falha não fica guardada: tenta de novo (e uma segunda vez sem cópia guardada) na próxima proposta.
async function fotoRecortada(url, wmm, hmm, larguraPx) {
  const chave = url + '|' + wmm + 'x' + hmm;
  if (_cacheImg[chave]) return _cacheImg[chave];
  try {
    let src = url;
    if (!/^data:/.test(url)) {
      let r = null;
      try { r = await fetch(url, { cache:'no-cache' }); } catch (e) { r = null; }
      if (!r || !r.ok) r = await fetch(url + (url.includes('?') ? '&' : '?') + 'r=' + Date.now(), { cache:'reload' });
      if (!r.ok) throw new Error('sem foto');
      src = URL.createObjectURL(await r.blob());
    }
    const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
    const W = larguraPx || 1400, H = Math.round(W * hmm / wmm);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const esc = Math.max(W / img.width, H / img.height);
    const dw = img.width * esc, dh = img.height * esc;
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    return (_cacheImg[chave] = cv.toDataURL('image/jpeg', 0.82));
  } catch (e) { console.warn('Foto da proposta não carregou:', url, e); return null; }
}
// fotos de todas as páginas (capa: a escolhida para esta proposta, a da empresa ou a padrão do site)
async function fotosDaProposta(capaEscolhida) {
  const fotos = {};
  fotos.logo = await carregarLogoPng(urlLogo('clara')) || (urlLogo('clara') !== LOGOS_PADRAO.clara ? await carregarLogoPng(LOGOS_PADRAO.clara) : null);
  await Promise.all(SLOTS_IMAGEM.map(async ([slot, , w, h]) => {
    const url = slot === 'capa' && capaEscolhida ? capaEscolhida : urlImagem(slot);
    let img = url ? await fotoRecortada(url, w, h, 1400) : null;
    if (!img && slot === 'capa' && url !== urlImagem('capa')) img = await fotoRecortada(urlImagem('capa'), w, h, 1400);
    if (!img && slot === 'capa' && urlImagem('capa') !== FOTOS_PROPOSTA.capa) img = await fotoRecortada(FOTOS_PROPOSTA.capa, w, h, 1400);
    fotos[slot] = img;
  }));
  return fotos;
}

function itensPadraoKit(item, tipo) {
  const imp = tipo === 'importado';
  const W = Math.round(item.kwp * 1000 / (item.mod || 1));
  const marcaMod = imp ? PROPOSTA_CFG.modulos_importado : PROPOSTA_CFG.modulos_nacional;
  const marcaInv = imp ? PROPOSTA_CFG.inversor_importado : PROPOSTA_CFG.inversor_nacional;
  return [
    item.mod + ' X MÓDULO FOTOVOLTAICO ' + W + 'W' + (marcaMod ? ' (' + marcaMod + ')' : ''),
    'INVERSOR ' + item.inv + (marcaInv ? ' (' + marcaInv + ')' : ''),
    'KIT ESTRUTURA COMPLETO',
    'CABO SOLAR PRETO E VERMELHO',
    'KIT ATERRAMENTO',
    'QUADRO DE PROTEÇÃO CA (DPS E DISJUNTORES)',
  ].join('\n');
}
function itensDoKit(item, tipo) { return (item.itens && String(item.itens).trim()) ? String(item.itens) : itensPadraoKit(item, tipo); }

function valorCampo(id) { const el = document.getElementById(id); return el ? el.value.trim() : ''; }
const brl = v => 'R$ ' + (+v || 0).toLocaleString('pt-BR', { minimumFractionDigits:2, maximumFractionDigits:2 });
const brl0 = v => 'R$ ' + Math.round(+v || 0).toLocaleString('pt-BR');
const kwhTxt = v => Math.round(+v || 0).toLocaleString('pt-BR') + ' kWh';
function anosMeses(m) {
  if (!m || !isFinite(m)) return '—';
  const a = Math.floor(m / 12), r = m % 12;
  return [a ? a + (a === 1 ? ' ano' : ' anos') : '', r ? r + (r === 1 ? ' mês' : ' meses') : ''].filter(Boolean).join(' e ');
}

// kit personalizado importado: a "Condição de pagamento" da proposta é quem decide. Se o kit foi criado "a combinar"
// e o vendedor escolhe outra condição (opções padrão, negociada, à vista), a proposta mostra essa condição.
function sincronizarPagKit() {
  if (typeof propostaItem === 'undefined' || !propostaItem || !propostaItem.personalizado || propostaTipo !== 'importado' || typeof modoPag !== 'function') return;
  const m = modoPag();
  if (m === 'combinar') propostaItem.pagamento = 'combinar';
  else if (propostaItem.pagamento === 'combinar') propostaItem.pagamento = 'parcelado';
}
if (typeof mudouModoPag === 'function') { const _mudou = mudouModoPag; mudouModoPag = function () { sincronizarPagKit(); return _mudou.apply(this, arguments); }; }
if (typeof definirPagamento === 'function') { const _def = definirPagamento; definirPagamento = function () { const r = _def.apply(this, arguments); sincronizarPagKit(); return r; }; }

function coletarDadosProposta() {
  sincronizarPagKit();
  const tipo = propostaTipo || (linhaFoco && linhaFoco.startsWith('importado') ? 'importado' : 'nacional');
  const hoje = new Date();
  return calcularDadosProposta({
    item: propostaItem, calc: propostaCalc, tipo,
    orientacao: valorCampo('prop-orientacao') || 'norte',
    estrutura: valorCampo('prop-estrutura') || 'fibrocimento',
    tarifa: +(tipo === 'importado' ? valorCampo('imp-tarifa') : valorCampo('input-tarifa')) || 0.89,
    taxa: +valorCampo('imp-taxa-conc') || 50,
    ligacao: valorCampo('prop-ligacao') || 'bifasico', regraConta: regraContaAtual(), cosip: valorCampo('prop-cosip') === '' ? 20 : +valorCampo('prop-cosip') || 0,
    conta: +valorCampo('prop-conta') || 0, consumo: +valorCampo('prop-consumo') || 0, meta: +valorCampo('prop-conta-meta') || 0,
    modoValor: (document.querySelector('input[name="modo-valor"]:checked') || {}).value || 'global',
    valorKit: +valorCampo('prop-valor-kit') || 0,
    itens: (valorCampo('prop-itens') || itensDoKit(propostaItem, tipo)).split('\n').map(t => t.trim()).filter(Boolean),
    servicoDesc: valorCampo('prop-servico') || PROPOSTA_CFG.servico_desc,
    nome: valorCampo('prop-nome') || 'Cliente', cpf: valorCampo('prop-cpf'), telefone: valorCampo('prop-telefone'),
    email: valorCampo('prop-email'), cidade: valorCampo('prop-cidade'),
    endereco: valorCampo('prop-endereco'), cep: valorCampo('prop-cep'), uc: valorCampo('prop-uc'), concessionaria: valorCampo('prop-concessionaria'),
    titularUc: valorCampo('prop-titular-uc'),
    regiao: { ...regiaoSel(), fator: fatorRegiao() },
    numero: ultimoOrcamentoId ? String(ultimoOrcamentoId).padStart(5, '0')
      : 'S' + hoje.toISOString().slice(2, 10).replace(/-/g, '') + String(hoje.getHours()).padStart(2, '0') + String(hoje.getMinutes()).padStart(2, '0'),
    emissao: hoje,
    vendedor: perfil && perfil.vendedor ? (perfil.nome || perfil.email) : '',
    fornecedor: fornecedorSel(), contaPag: contaSel(), descontoSoAVista: true,
    boleto: tipo === 'importado' ? pagamentoEscolhido(propostaItem) : null,
  });
}

// ── conta de luz com solar — regra 2027 (Fio B 75% + ECR) ──
// parâmetros atuais da configuração (vão junto no orçamento salvo, para reimprimir igual)
function regraContaAtual() {
  const c = PROPOSTA_CFG;
  if (String(c.regra_conta || '2027') !== '2027') return null;
  return { ano: '2027', fiob_kwh: +c.fiob_kwh || 0.185, ecr_kwh: +c.ecr_kwh || 0.186, autoconsumo_pct: c.autoconsumo_pct != null && c.autoconsumo_pct !== '' ? +c.autoconsumo_pct : 30,
    minimo: { monofasico: +c.minimo_mono_kwh || 30, bifasico: +c.minimo_bi_kwh || 50, trifasico: +c.minimo_tri_kwh || 100 } };
}
// consumo e geração em kWh/mês; tarifa com impostos (R$/kWh)
function contaComSolar2027({ consumo, geracao, tarifa, ligacao, p }) {
  p = p || regraContaAtual() || { fiob_kwh: 0.185, ecr_kwh: 0.186, autoconsumo_pct: 30, minimo: { monofasico: 30, bifasico: 50, trifasico: 100 } };
  const C = Math.max(0, +consumo || 0), G = Math.max(0, +geracao || 0), T = +tarifa || 0.89;
  const s = Math.min(100, Math.max(0, +p.autoconsumo_pct || 0)) / 100;
  const auto = Math.min(C * s, G);                  // usado na hora: não passa pela rede
  const compensado = Math.min(G - auto, C - auto);  // créditos que abatem o consumo
  const falta = Math.max(0, C - auto - compensado); // o que o sistema não cobre (paga a tarifa cheia)
  const minKwh = (p.minimo || {})[ligacao] || (p.minimo || {}).bifasico || 50;
  const minimo = minKwh * T, fioB = compensado * (+p.fiob_kwh || 0), ecr = compensado * (+p.ecr_kwh || 0);
  const base = Math.max(minimo, fioB + falta * T);  // paga o maior entre a taxa mínima e (Fio B + o que faltou)
  return { total: base + ecr, minimo, fioB, ecr, falta: falta * T, compensado, autoconsumo: auto, usaMinimo: minimo >= fioB + falta * T, minKwh };
}

// mesmos cálculos para a proposta nova e para reimprimir uma proposta salva
function calcularDadosProposta(e) {
  const { item, calc, tipo, orientacao, estrutura, tarifa, taxa } = e;
  let conta = e.conta || 0, consumo = e.consumo || 0;
  // regra 2027: a iluminação pública fica fora do kWh e volta inteira na nova conta (igual ao simulador do site)
  const r27 = !!(e.regraConta && e.regraConta.ano === '2027' && !item.simples), cosip = r27 ? Math.max(0, +e.cosip || 0) : 0;
  if (!consumo && conta) consumo = Math.round(Math.max(0, conta - cosip) / tarifa);
  if (!conta && consumo) conta = consumo * tarifa + cosip;
  const contaHoje = conta, consumoHoje = consumo;
  const meta = e.meta || 0;
  const usaMeta = meta > 0 && meta > conta;
  if (usaMeta) { consumo = consumo && conta ? Math.round(consumo * meta / conta) : Math.round(Math.max(0, meta - cosip) / tarifa); conta = meta; }
  const geracao  = item.simples ? 0 : Math.round(item.kwp * (e.regiao.fator || fatorRegiao()) * (FATOR_ORIENTACAO[orientacao] || 1));
  const creditos = geracao * tarifa;
  let economia, novaConta, nc = null;
  if (r27) {
    // regra 2027: taxa mínima (ou Fio B 75%) + ECR sobre a energia compensada; o autoconsumo na hora não paga nada
    nc = contaComSolar2027({ consumo: consumo || geracao, geracao, tarifa, ligacao: e.ligacao, p: e.regraConta });
    nc.cosip = cosip; nc.total += cosip;
    const base = conta || (consumo || geracao) * tarifa + cosip;
    novaConta = conta ? Math.min(conta, nc.total) : null;
    economia = Math.max(0, base - nc.total);
  } else {
    economia = conta ? Math.max(0, Math.min(creditos, conta - taxa)) : Math.max(0, creditos - taxa);
    novaConta = conta ? Math.max(taxa, conta - economia) : null;
  }
  const valor = calc.valorFinal;
  // desconto só no à vista: entrada + parcelas e financiamentos usam o valor cheio (sem o desconto).
  // Propostas salvas antes desta regra (sem a marca desconto_so_avista) reimprimem como foram enviadas.
  const novaRegra = !!e.descontoSoAVista;
  // condição de pagamento (importados): opcoes · negociada · avista · combinar (propostas antigas = opcoes)
  const modoPag = tipo === 'importado' && e.boleto && ['negociada', 'avista', 'combinar'].includes(e.boleto.modo) ? e.boleto.modo : 'opcoes';
  // negociada: o total combinado é o valor do negócio (sem "de / por" e sem desconto só no à vista)
  // FINAME (kits nacionais): o financiamento usa o próprio total da proposta (sem o valor cheio do parcelado)
  const finame = tipo !== 'importado';
  const cheioTabela = novaRegra ? valorCheioDe(item, calc) : valor;
  const valorCheio = modoPag === 'negociada' || finame ? valor : cheioTabela;
  const paybackMeses = economia > 0 ? Math.ceil(valor / economia) : null;
  let eco25 = 0; for (let t = 0; t < 25; t++) eco25 += economia * 12 * Math.pow(0.995, t);
  // importado: entrada + N parcelas (propostas antigas, sem a marca "boleto", seguem 10x sem juros)
  const bol = e.boleto && +e.boleto.n > 0 ? { n: Math.round(+e.boleto.n), juros: +e.boleto.juros || 0 } : { n: 10, juros: 0 };
  const entImp = e.boleto && e.boleto.entrada != null && isFinite(+e.boleto.entrada) ? +e.boleto.entrada : +item.entrada || 0;   // entrada editada na proposta
  const saldoImp = Math.max(0, valorCheio - entImp);
  const parcImp = e.boleto && e.boleto.parcela_fixa && +e.boleto.parcela > 0 ? +e.boleto.parcela : parcelaPrice(saldoImp, bol.n, bol.juros);
  const pag = tipo === 'importado'
    ? { modo: modoPag, entrada: entImp, saldo: saldoImp, n: bol.n, juros: bol.juros, parcela: parcImp, parcela10: parcImp, totalPrazo: entImp + parcImp * bol.n }
    : { p96: calcParcelaMensal(valorCheio, 8), p120: calcParcelaMensal(valorCheio, 10), kit: valorCheio / 1.30, servicos: valorCheio - valorCheio / 1.30 };
  const modoValor = item.simples ? 'global' : (e.modoValor || 'global');   // orçamento simples: valor único
  let valorKit = modoValor === 'separado' ? (e.valorKit || valor / (+PROPOSTA_CFG.fator_kit || 1.30)) : null;
  if (valorKit !== null) valorKit = Math.min(valorKit, valor);
  const valorServico = valorKit !== null ? valor - valorKit : null;
  if (valorKit !== null && tipo !== 'importado') { pag.kit = valorKit; pag.servicos = valorCheio - valorKit; }
  const emissao = e.emissao || new Date();
  const validade = new Date(emissao.getTime() + (+PROPOSTA_CFG.validade_dias || 15) * 86400000);
  return {
    modoValor, valorKit, valorServico, itens: e.itens, servicoDesc: e.servicoDesc,
    valorCheio, descontoAVista: Math.max(0, Math.round((valorCheio - valor) * 100) / 100),
    valorServicoCheio: valorKit !== null ? valorCheio - valorKit : null,   // serviço no parcelado/financiado (o kit não muda)
    // preço riscado ("de ... por ...") quando houve desconto
    valorDe: novaRegra ? (cheioTabela > valor + 0.5 && modoPag !== 'negociada' ? cheioTabela : null) : (+item.inv_r > valor + 0.5 ? +item.inv_r : null),
    contaHoje, consumoHoje, usaMeta,
    tipo, item, valor, orientacao, estrutura, tarifa, taxa, conta, consumo, geracao, economia, novaConta, nc, ligacao: e.ligacao, paybackMeses, eco25, pag,
    nome: e.nome, cpf: e.cpf, telefone: e.telefone, email: e.email, cidade: e.cidade,
    endereco: e.endereco || '', cep: e.cep || '', uc: e.uc || '', concessionaria: e.concessionaria || '', titularUc: e.titularUc || '',
    regiao: e.regiao, numero: e.numero, emissao, data: emissao.toLocaleDateString('pt-BR'), validade: validade.toLocaleDateString('pt-BR'),
    vendedor: e.vendedor, potW: Math.round(item.kwp * 1000 / (item.mod || 1)),
    fornecedor: e.fornecedor, contaPag: e.contaPag,
  };
}

// ── REIMPRIMIR UMA PROPOSTA SALVA (CRM / painel → index.html?pdf=Nº) ──
async function reimprimirProposta(id) {
  const aviso = document.getElementById('aviso-crm');
  const msg = (t, erro) => { if (aviso) { aviso.textContent = t; aviso.style.display = 'block'; aviso.style.borderColor = erro ? '#f87171' : '#60a5fa'; } };
  msg('⏳ Gerando o PDF da proposta Nº ' + String(id).padStart(5, '0') + '…');
  if (!sb) { msg('⚠ Sem conexão com o servidor.', true); return; }
  const { data: o, error } = await sb.from('orcamentos').select('*').eq('id', id).maybeSingle();
  if (error || !o) { msg('⚠ Proposta Nº ' + id + ' não encontrada ou sem permissão para ver.', true); return; }
  const dd = o.dados || {}, kit = dd.kit || {}, calc = dd.calculo || { valorFinal: o.valor_final };
  if (!kit.kwp && !kit.simples) { msg('⚠ Esta proposta foi salva numa versão antiga do sistema e não tem os dados completos para gerar o PDF.', true); return; }
  calc.valorFinal = +o.valor_final;
  let vendedor = '';
  try { const { data: v } = await sb.from('vendedores').select('nome').eq('email', o.vendedor_email).maybeSingle(); vendedor = (v && v.nome) || o.vendedor_email; } catch (e) {}
  const fornB = (PROPOSTA_CFG.fornecedores || []).find(f => f.id === dd.fornecedor_id || (dd.fornecedor && f.nome === dd.fornecedor)) || null;
  const forn = comConta(fornB, contaFornDe(fornB, dd.fornecedor_conta_id));
  const contas = PROPOSTA_CFG.contas || [];
  const contaPag = contas.find(c => c.id === dd.conta_id || (dd.conta_pagamento && c.rotulo === dd.conta_pagamento)) || contas.find(c => c.id === PROPOSTA_CFG.conta_padrao) || contas[0] || { dados: '' };
  const d = calcularDadosProposta({
    item: kit, calc, tipo: o.tipo, orientacao: dd.orientacao || 'norte', estrutura: dd.estrutura || 'fibrocimento',
    tarifa: +dd.tarifa || 0.89, taxa: +dd.taxa || 50,
    ligacao: dd.ligacao || 'bifasico', cosip: dd.cosip != null ? +dd.cosip : 0, regraConta: dd.regra_conta ? { ano: dd.regra_conta, ...(dd.regra_param || {}) } : null,
    conta: +dd.conta_atual || 0, consumo: +dd.consumo_kwh || 0, meta: +dd.conta_meta || 0,
    modoValor: dd.modo_valor, valorKit: +dd.valor_kit || 0,
    itens: Array.isArray(dd.itens) && dd.itens.length ? dd.itens : itensDoKit(kit, o.tipo).split('\n'),
    servicoDesc: dd.servico_desc || PROPOSTA_CFG.servico_desc,
    nome: o.cliente_nome || 'Cliente', cpf: dd.cpf_cnpj || '', telefone: telBonito(o.telefone || ''), email: o.email || '', cidade: o.cidade || '',
    endereco: (dd.cliente || {}).endereco || '', cep: (dd.cliente || {}).cep || '', uc: (dd.cliente || {}).uc || '', concessionaria: (dd.cliente || {}).concessionaria || '',
    titularUc: (dd.cliente || {}).titular_uc || '',
    regiao: dd.regiao && dd.regiao.fator ? dd.regiao : { ...regiaoSel(), fator: fatorRegiao() },
    numero: String(o.id).padStart(5, '0'), emissao: new Date(o.criado_em),
    vendedor, fornecedor: forn, contaPag, descontoSoAVista: !!dd.desconto_so_avista,
    boleto: dd.boleto && +dd.boleto.parcelas > 0 ? { n: +dd.boleto.parcelas, juros: +dd.boleto.juros_mes || 0, modo: dd.boleto.modo, entrada: dd.boleto.entrada, parcela: dd.boleto.parcela, parcela_fixa: !!dd.boleto.parcela_fixa } : null,
  });
  const fotos = await fotosDaProposta(null);
  const { doc, arq } = montarPropostaPDF(d, fotos);
  doc.save(arq);
  msg('✅ PDF da proposta Nº ' + d.numero + ' (' + d.nome + ', emitida em ' + d.data + ') gerado: ' + arq + (fotos.capa ? '' : ' ⚠ A foto de capa não carregou (internet instável?): gere de novo para sair com a foto.'), !fotos.capa);
}

async function gerarPDF(modo) {
  if (!propostaItem || !propostaCalc) return;
  if (!window.jspdf) { alert('Não foi possível carregar o gerador de PDF. Verifique a internet e recarregue a página.'); return; }
  const ver = modo === 'ver';   // 👁 Visualizar: abre numa aba, não salva e não baixa
  const btn = document.getElementById(modo === 'compartilhar' ? 'btn-share' : modo === 'ver' ? 'btn-pdf' : 'btn-orcamento');
  const txtBtn = btn ? btn.textContent : '';
  if (btn && modo !== 'baixar') { btn.disabled = true; btn.textContent = '⏳ Gerando…'; }
  // a aba abre já no clique (senão o navegador bloqueia como pop-up) e recebe o PDF quando ficar pronto
  const aba = ver ? window.open('', '_blank') : null;
  if (aba) aba.document.write('<p style="font:16px sans-serif;padding:24px">⏳ Montando a proposta…</p>');
  try {
    // baixar/compartilhar uma proposta ainda não salva: salva antes no CRM,
    // para o PDF sair com o Nº do sistema e a proposta aparecer na ficha do cliente
    if (!ver && !ultimoOrcamentoId && typeof salvarOrcamento === 'function' && typeof perfil !== 'undefined' && perfil && perfil.vendedor) {
      if (btn && modo !== 'baixar') btn.textContent = '⏳ Salvando no CRM…';
      await salvarOrcamento();
      if (btn && modo !== 'baixar') btn.textContent = '⏳ Gerando…';
    }
    const d = coletarDadosProposta();
    if (ver && !ultimoOrcamentoId) d.numero = 'PRÉVIA';   // ainda não salva: não leva número
    const fotos = await fotosDaProposta(capaDaProposta);
    if (!fotos.capa && !confirm('⚠ A foto de capa não carregou (internet instável?).\n\nOK = gerar o PDF sem a foto · Cancelar = tentar de novo depois')) { if (aba) aba.close(); return; }
    const { doc, arq } = montarPropostaPDF(d, fotos);
    if (ver) {
      const url = URL.createObjectURL(doc.output('blob'));
      if (aba && !aba.closed) aba.location.href = url; else window.open(url, '_blank');
      setTimeout(() => URL.revokeObjectURL(url), 10 * 60 * 1000);
    } else if (modo === 'compartilhar') {
      const arquivo = new File([doc.output('blob')], arq, { type:'application/pdf' });
      try {
        await navigator.share({ files:[arquivo], title:'Proposta Energtech', text: mensagemProposta(d) });
      } catch (e) {
        if (e && e.name !== 'AbortError') { console.error(e); doc.save(arq); }
      }
    } else {
      doc.save(arq);
    }
  } catch (e) {
    console.error(e);
    if (aba && !aba.closed) aba.close();
    alert('Erro ao gerar o PDF: ' + e.message);
  } finally {
    if (btn && modo !== 'baixar') { btn.disabled = false; btn.textContent = txtBtn; }
  }
}

// ── MENSAGEM DE WHATSAPP (resumo da proposta, sempre em reais) ──
function mensagemProposta(d) {
  const primeiro = (d.nome || '').split(' ')[0] || '';
  const imp = d.tipo === 'importado';
  const modoPag = imp && d.pag ? d.pag.modo : 'opcoes';
  const pagamento = d.item.pagamento === 'combinar' || modoPag === 'combinar'
    ? `${brl(d.valor)}, condições de pagamento a combinar`
    : modoPag === 'avista' ? `à vista ${brl(d.valor)}`
    : modoPag === 'negociada' ? `entrada de ${brl(d.pag.entrada)} + ${d.pag.n}x de ${brl(d.pag.parcela)}`
    : imp
    ? `à vista ${brl(d.valor)} ou entrada de ${brl(d.pag.entrada)} + ${d.pag.n}x de ${brl(d.pag.parcela)}`
    : `à vista ${brl(d.valor)}, ou FINAME em 96x de ${brl(d.pag.p96)} sem juros, ou 120x de ${brl(d.pag.p120)}`;
  const avista = d.descontoAVista > 0.5 ? ' à vista' : '';
  const linhasMsg = [
    `Olá${primeiro ? ', ' + primeiro : ''}! ☀`,
    d.vendedor ? `Aqui é ${d.vendedor}, da *Energtech Engenharia Solar*. Segue o resumo da sua proposta:` : `Segue o resumo da sua proposta da *Energtech Engenharia Solar*:`,
    '',
  ];
  if (d.item.simples) {   // orçamento simples (só placas, só inversor, serviço): itens, valor e pagamento
    linhasMsg.push(`🧾 *Orçamento:* ${d.item.nome}`, ...d.itens.slice(0, 12).map(t => '• ' + t));
  } else linhasMsg.push(
    `🔋 *Sistema:* ${d.item.kwp.toLocaleString('pt-BR')} kWp (${d.item.mod} módulos de ${d.potW} W` + (d.item.personalizado && d.item.inv ? ` + inversor ${d.item.inv}` : '') + `)`
      + ({ zerogrid: ' · zero grid', hibrido: ' · híbrido com baterias', offgrid: ' · off-grid' }[d.item.tipo_sistema] || ''),
    `⚡ *Geração estimada:* ${Math.round(d.geracao).toLocaleString('pt-BR')} kWh por mês`,
    `💡 *Economia estimada:* ${brl(d.economia)} por mês`,
  );
  if (d.item.simples) { /* sem conta de luz */ }
  else if (d.conta && d.usaMeta) linhasMsg.push(`📉 *Conta de luz:* considerando o consumo previsto de ${brl(d.conta)} por mês, passa para cerca de ${brl(d.novaConta)}` + (d.nc ? ' (já com as regras de 2027)' : ''));
  else if (d.conta) linhasMsg.push(`📉 *Sua conta de luz:* de ${brl(d.conta)} para cerca de ${brl(d.novaConta)}` + (d.nc ? ' (já com as regras de 2027)' : ''));
  linhasMsg.push(d.valorDe ? `💰 *Investimento:* de ~${brl(d.valorDe)}~ por *${brl(d.valor)}*${avista}` : `💰 *Investimento:* ${brl(d.valor)}`);
  if (d.modoValor === 'separado') linhasMsg.push(`     (kit ${brl(d.valorKit)} + mão de obra ${brl(d.valorServico)})`);
  linhasMsg.push(`💳 *Pagamento:* ${pagamento}`);
  if (d.paybackMeses) linhasMsg.push(`⏱ *Retorno do investimento:* ${anosMeses(d.paybackMeses)}`);
  linhasMsg.push(`📅 Proposta nº ${d.numero}, válida até ${d.validade}.`, '', 'Envio também a proposta completa em PDF. Qualquer dúvida, estou à disposição!');
  return linhasMsg.join('\n');
}

// ── ITENS E VALORES DA PROPOSTA (editáveis pelo vendedor) ───────────────────
function preencherItensProposta() {
  if (!propostaItem) return;
  const tipo = propostaTipo || 'importado';
  document.getElementById('prop-itens').value = itensDoKit(propostaItem, tipo);
  document.getElementById('prop-servico').value = PROPOSTA_CFG.servico_desc || '';
  const modo = tipo === 'nacional' && !propostaItem.simples ? 'separado' : 'global';
  { const pm = document.getElementById('pag-modo'); if (pm) pm.value = tipo === 'importado' && propostaItem.pagamento === 'combinar' ? 'combinar' : 'opcoes'; const pv = document.getElementById('bol-parcela-valor'); if (pv) pv.value = ''; }
  document.querySelectorAll('input[name="modo-valor"]').forEach(r => r.checked = r.value === modo);
  // a tabela é orientativa: o vendedor pode ajustar o total, ou o kit e a mão de obra
  if (propostaCalc.valorTabela === undefined) propostaCalc.valorTabela = propostaCalc.valorFinal;
  const total = propostaCalc.valorFinal;
  // admin: kit pelo preço da tabela do fornecedor (mão de obra = o resto); vendedor: regra dos 30% sobre o total da proposta
  const kitTab = kitDaTabela();
  _regra30 = kitTab == null;
  const kit = kitTab ?? kitPelaRegra(total);
  document.getElementById('prop-total-txt').value = fmtReais(total);
  document.getElementById('prop-kit-txt').value = fmtReais(kit);
  document.getElementById('prop-serv-txt').value = fmtReais(total - kit);
  atualizarModoValor();
}
function restaurarItensPadrao() {
  if (!propostaItem) return;
  document.getElementById('prop-itens').value = itensDoKit(propostaItem, propostaTipo || 'importado');
  document.getElementById('prop-servico').value = PROPOSTA_CFG.servico_desc || '';
}

// valores em reais no formato brasileiro: aceita 15.538,88 · 15538,88 · 15538.88 · R$ 15.538
function lerReais(txt) {
  let s = String(txt || '').replace(/[^\d,.]/g, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(s)) s = s.replace(/\./g, '');
  const v = parseFloat(s);
  return isFinite(v) ? Math.round(v * 100) / 100 : 0;
}
const fmtReais = v => (+v || 0).toLocaleString('pt-BR', { minimumFractionDigits:2, maximumFractionDigits:2 });
function formatarCampoReais(el) { if (el && el.value.trim()) el.value = fmtReais(lerReais(el.value)); }
function modoSeparado() { return (document.querySelector('input[name="modo-valor"]:checked') || {}).value === 'separado'; }

// grava o total escolhido na proposta (é o valor que vai para o PDF, o WhatsApp e o orçamento salvo)
function definirTotalProposta(v) {
  if (!propostaCalc) return;
  const novo = Math.round((+v || 0) * 100) / 100, mudou = Math.abs(novo - propostaCalc.valorFinal) > 0.009;
  propostaCalc.valorFinal = novo;
  document.getElementById('psi-valor').textContent = fmt(propostaCalc.valorFinal);
  if (mudou) recalcularComissao();
}
// a comissão acompanha o valor final da proposta, com as mesmas regras da régua:
// acima da tabela = adicional dividido vendedor/empresa; abaixo = desconto (faixa gratuita + divisão do excedente)
function recalcularComissao() {
  if (!propostaCalc || !propostaItem || !(+propostaItem.inv_r > 0)) return;
  const base = +propostaItem.inv_r, total = propostaCalc.valorFinal;
  const c = calcLinha(propostaItem, Math.max(0, total - base), total < base ? (base - total) / base * 100 : 0);
  ['comissao', 'comBase', 'addVendedor', 'addEmpresa', 'descVendedor', 'descEmpresa'].forEach(k => propostaCalc[k] = c[k]);
  const rf = document.getElementById('res-final'), rc = document.getElementById('res-comissao');
  if (rf) rf.textContent = fmt(total);
  if (rc) rc.textContent = fmt(c.comissao);
  if (typeof atualizarCustoResumo === 'function') atualizarCustoResumo(propostaItem, propostaCalc);
}
function valorEditado(qual) {
  if (!propostaCalc) return;
  const kitEl = document.getElementById('prop-kit-txt'), servEl = document.getElementById('prop-serv-txt'), totEl = document.getElementById('prop-total-txt');
  if (qual === 'total') {   // muda o total: o kit fica e a mão de obra absorve a diferença
    const t = lerReais(totEl.value);
    definirTotalProposta(t);
    if (_regra30 || lerReais(kitEl.value) > t) kitEl.value = fmtReais(kitPelaRegra(t));   // regra dos 30% ligada: o kit acompanha o total
    servEl.value = fmtReais(Math.max(0, t - lerReais(kitEl.value)));
  } else {
    _regra30 = false;   // kit ou mão de obra digitados à mão: a regra deixa de acompanhar
    const k = lerReais(kitEl.value), sv = lerReais(servEl.value);
    definirTotalProposta(k + sv);
    totEl.value = fmtReais(k + sv);
  }
  document.getElementById('prop-valor-kit').value = lerReais(kitEl.value) || '';
  mostrarRefTabela();
}
function atualizarModoValor() {
  const sep = modoSeparado();
  document.querySelectorAll('.campo-separado').forEach(el => el.style.display = sep ? '' : 'none');
  const totEl = document.getElementById('prop-total-txt');
  totEl.title = sep ? 'Digite o total: o valor do kit fica e a mão de obra ajusta a diferença' : '';
  // preço fechado (só admin): o mesmo valor vale no à vista, parcelado e financiamento
  const pf = document.getElementById('prop-preco-fechado'), adm = typeof adminLogado !== 'undefined' && adminLogado;
  if (pf) { const box = document.getElementById('bloco-preco-fechado'); if (box) box.style.display = adm ? '' : 'none'; if (!adm) pf.checked = false; }
  if (!propostaCalc) return;
  propostaCalc.precoFechado = !!(pf && pf.checked);
  if (sep) {   // kit + mão de obra sempre fecham o total
    injetarControlesKit();
    const total = propostaCalc.valorFinal, kitEl = document.getElementById('prop-kit-txt');
    let k = lerReais(kitEl.value);
    if (k && _regra30 && Math.abs(k - kitPelaRegra(total)) > 0.5 && k <= total) _regra30 = false;   // kit de outra divisão (ex.: revisão de proposta salva)
    if (!k || k > total) {   // régua mexeu: refaz pela regra ou pelo preço da tabela (admin)
      const kt = _regra30 ? null : kitDaTabela();
      if (kt == null) _regra30 = true;
      k = kt ?? kitPelaRegra(total);
    }
    if (k > total) k = kitPelaRegra(total);
    kitEl.value = fmtReais(k);
    document.getElementById('prop-serv-txt').value = fmtReais(total - k);
  }
  totEl.value = fmtReais(propostaCalc.valorFinal);
  document.getElementById('prop-valor-kit').value = sep ? lerReais(document.getElementById('prop-kit-txt').value) : '';
  mostrarRefTabela();
  if (typeof avisoCpf === 'function') avisoCpf();
}
function mostrarRefTabela() {
  const el = document.getElementById('prop-total-ref');
  if (!el || !propostaCalc) return;
  const tab = propostaCalc.valorTabela ?? propostaCalc.valorFinal, dif = propostaCalc.valorFinal - tab;
  el.textContent = 'Valor da tabela: ' + fmt(tab) + (Math.abs(dif) < 0.01 ? ' (sem ajuste)' : (dif > 0 ? ' · acima da tabela: ' : ' · abaixo da tabela: ') + fmt(Math.abs(dif)));
  const piso = propostaItem && +propostaItem.inv_r ? +propostaItem.inv_r * (1 - (CFG.desconto_max || 0) / 100) : 0;
  if (piso && propostaCalc.valorFinal < piso - 0.5) el.textContent += ' · ⚠ abaixo do desconto máximo permitido (mínimo ' + fmt(piso) + ')';
  const cheio = valorCheioProposta();
  if (cheio > propostaCalc.valorFinal + 0.5) el.textContent += ' · desconto só no à vista: parcelado e financiamento ficam em ' + fmt(cheio);
  el.style.color = dif < -0.009 ? 'var(--vermelho)' : '';
  avisoLimiteServico();
  atualizarDemonstrativo();
  if (typeof atualizarBlocoBoleto === 'function') atualizarBlocoBoleto();   // entrada + parcelas acompanham o total digitado
}

// valor do parcelado / financiamento da proposta aberta (sem o desconto do à vista)
// FINAME (kits nacionais): o financiamento é sobre o próprio total da proposta
function valorCheioProposta() { return propostaCalc && propostaItem ? (propostaTipo === 'nacional' ? propostaCalc.valorFinal : valorCheioDe(propostaItem, propostaCalc)) : 0; }
// limite de serviços do financiamento: serviço até (fator_kit − 1) × kit. Ex.: 1,30 → até 30% do valor do kit
// (vale para o valor financiado = valor cheio; o kit é o mesmo no à vista e no financiado)
function fatorKit() { return +PROPOSTA_CFG.fator_kit > 1 ? +PROPOSTA_CFG.fator_kit : 1.30; }
function avisoLimiteServico() {
  const el = document.getElementById('prop-limite-aviso');
  if (!el) return;
  if (!propostaCalc || !modoSeparado()) { el.innerHTML = ''; return; }
  const kit = lerReais(document.getElementById('prop-kit-txt').value);
  const serv = lerReais(document.getElementById('prop-serv-txt').value);   // regra sobre o total da proposta
  const limite = kit * (fatorKit() - 1), excesso = serv - limite;
  el.innerHTML = excesso > 0.5
    ? '⚠ A mão de obra passa ' + fmt(excesso) + ' do limite de alguns bancos (' + String(pctRegra()).replace('.', ',') + '% do kit). Se for financiar, clique em "⚖ Aplicar regra dos ' + String(pctRegra()).replace('.', ',') + '%" (o total não muda).'
    : '';
  atualizarControlesKit();
}
// admin: preço do kit na tabela do fornecedor (custo de hoje). Vendedor não vê custo: volta null e vale a regra dos 30%.
function kitDaTabela() {
  if (typeof adminLogado === 'undefined' || !adminLogado || !propostaItem || typeof custoDoKit !== 'function') return null;
  const c = custoDoKit(propostaItem);
  return c != null && +c > 0 && +c <= propostaCalc.valorFinal ? Math.round(+c * 100) / 100 : null;
}
const pctRegra = () => Math.round((fatorKit() - 1) * 1000) / 10;
// regra dos 30% sobre o VALOR TOTAL DA PROPOSTA: kit = total ÷ 1,30 e mão de obra = 30% do kit.
// Ligada, ela acompanha o total (digitado ou pela régua de negociação) até o kit ou a mão de obra serem digitados à mão.
let _regra30 = false;
const kitPelaRegra = total => Math.round((+total || 0) / fatorKit() * 100) / 100;
// botões "Aplicar regra dos 30%" / "Kit pelo preço da tabela" e o campo Nota de repasse (admin), criados uma vez abaixo dos valores
function injetarControlesKit() {
  if (document.getElementById('prop-kit-acoes')) { atualizarControlesKit(); return; }
  const ref = document.getElementById('prop-total-ref'); if (!ref) return;
  const div = document.createElement('div');
  div.id = 'prop-kit-acoes'; div.className = 'campo-separado'; div.style.cssText = 'grid-column:1/-1;display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end';
  div.innerHTML = `<button type="button" class="btn-sec" id="btn-regra30" style="padding:7px 12px;border-radius:8px;cursor:pointer" onclick="ajustarLimiteServico()"></button>
    <button type="button" class="btn-sec" id="btn-kit-tabela" style="padding:7px 12px;border-radius:8px;cursor:pointer;display:none" onclick="usarKitDaTabela()">↺ Kit pelo preço da tabela</button>
    <div class="proposta-field" id="box-repasse" style="display:none;flex:1;min-width:220px;margin:0">
      <label>🔒 Nota de repasse (R$) — o fornecedor devolve à Energtech</label>
      <input type="text" class="proposta-input" id="prop-repasse-txt" readonly style="color:var(--verde)">
      <div class="regiao-aviso" id="prop-repasse-info"></div></div>`;
  ref.parentNode.insertBefore(div, ref);
  atualizarControlesKit();
}
function atualizarControlesKit() {
  const b = document.getElementById('btn-regra30'); if (!b) return;
  b.textContent = _regra30 ? '✅ Regra dos ' + String(pctRegra()).replace('.', ',') + '% aplicada (acompanha o total)' : '⚖ Aplicar regra dos ' + String(pctRegra()).replace('.', ',') + '%';
  b.style.borderColor = _regra30 ? 'var(--verde)' : '';
  b.title = 'Mão de obra até ' + String(pctRegra()).replace('.', ',') + '% do valor do kit (exigência de alguns bancos). O total não muda: o kit sobe e a diferença volta por nota de repasse.';
  const adm = typeof adminLogado !== 'undefined' && adminLogado, custo = adm && propostaItem && typeof custoDoKit === 'function' ? custoDoKit(propostaItem) : null;
  document.getElementById('btn-kit-tabela').style.display = custo != null ? '' : 'none';
  const box = document.getElementById('box-repasse'); box.style.display = custo != null ? '' : 'none';
  if (custo == null || !propostaCalc) return;
  const kit = lerReais(document.getElementById('prop-kit-txt').value), r = calcularRepasse(kit, +custo, +PROPOSTA_CFG.repasse_pct || 0);
  document.getElementById('prop-repasse-txt').value = fmtReais(r.repasse);
  document.getElementById('prop-repasse-info').textContent = r.repasse > 0
    ? 'Kit na proposta ' + fmt(kit) + ' − preço da tabela ' + fmt(custo) + ' · imposto ' + String(+PROPOSTA_CFG.repasse_pct || 0).replace('.', ',') + '% = ' + fmt(r.imposto) + ' · volta ' + fmt(r.volta)
    : 'Sem nota de repasse: o kit está pelo preço da tabela (' + fmt(custo) + ').';
}
function usarKitDaTabela() {
  if (!propostaCalc) return;
  const k = kitDaTabela(); if (k == null) return;
  _regra30 = false;
  const total = propostaCalc.valorFinal;
  document.getElementById('prop-kit-txt').value = fmtReais(k);
  document.getElementById('prop-serv-txt').value = fmtReais(total - k);
  document.getElementById('prop-valor-kit').value = k;
  mostrarRefTabela();
}
function ajustarLimiteServico() {
  if (!propostaCalc) return;
  _regra30 = true;
  const total = propostaCalc.valorFinal, k = kitPelaRegra(total);
  document.getElementById('prop-kit-txt').value = fmtReais(k);
  document.getElementById('prop-serv-txt').value = fmtReais(total - k);
  document.getElementById('prop-valor-kit').value = k;
  mostrarRefTabela();
}

// ── admin: demonstrativo financeiro da proposta (custo do kit, nota de repasse, margem real) ──
// Kit na proposta acima do custo → o fornecedor fatura esse valor e devolve a diferença à Energtech
// por nota de repasse, descontando o imposto (repasse_pct). Esse imposto sai só da margem da empresa.
function calcularRepasse(valorKit, custo, pct) {
  if (valorKit == null || custo == null) return null;
  const repasse = Math.max(0, Math.round((valorKit - custo) * 100) / 100);
  const imposto = Math.round(repasse * (+pct || 0)) / 100;
  return { repasse, imposto, volta: Math.round((repasse - imposto) * 100) / 100 };
}
function atualizarDemonstrativo() {
  const el = document.getElementById('prop-demo');
  if (!el) return;
  if (typeof adminLogado === 'undefined' || !adminLogado || !propostaCalc || !propostaItem) { el.style.display = 'none'; el.innerHTML = ''; return; }
  el.style.display = '';
  const custo = typeof custoDoKit === 'function' ? custoDoKit(propostaItem) : null;
  const tit = '<div style="font-weight:700;color:var(--amarelo);margin-bottom:6px">🔒 Demonstrativo financeiro (só admin)</div>';
  if (custo == null) { el.innerHTML = tit + '<div>Custo deste kit não cadastrado — informe no Painel Admin para ver a margem.</div>'; return; }
  const total = propostaCalc.valorFinal, com = +propostaCalc.comissao || 0, sep = modoSeparado();
  const pct = +PROPOSTA_CFG.repasse_pct || 0;
  const kit = sep ? lerReais(document.getElementById('prop-kit-txt').value) : null;
  const r = sep ? calcularRepasse(kit, custo, pct) : null;
  const imposto = r ? r.imposto : 0, margem = total - custo - com - imposto;
  const pctTxt = pct.toLocaleString('pt-BR', { maximumFractionDigits:2 }) + '%';
  const ln = (rot, v, estilo) => `<div style="display:flex;justify-content:space-between;gap:12px;${estilo || ''}"><span>${rot}</span><span>${v}</span></div>`;
  let h = tit + ln('Total da proposta (à vista)', fmt(total));
  const cheio = valorCheioProposta();
  if (cheio > total + 0.5) h += ln('· No parcelado / financiamento (sem desconto)', fmt(cheio), 'color:var(--muted)');
  if (sep) {
    h += ln('· Kit na proposta (nota do fornecedor)', fmt(kit), 'color:var(--muted)')
       + ln('· Mão de obra (nota da Energtech)', fmt(total - kit), 'color:var(--muted)');
  }
  h += ln('(−) Custo do kit no fornecedor', fmt(custo));
  if (sep) {
    h += ln('Nota de repasse do fornecedor (kit na proposta − custo)', fmt(r.repasse), 'color:var(--muted)')
       + ln('(−) Imposto descontado no repasse (' + pctTxt + ')', fmt(imposto))
       + ln('Volta do fornecedor para a Energtech', fmt(r.volta), 'color:var(--muted)');
    if (kit < custo - 0.5) h += '<div style="color:var(--vermelho)">⚠ Kit na proposta abaixo do custo do fornecedor. Confira se não inverteu os campos: o custo é o que pagamos hoje; o valor do kit é o que vai na proposta.</div>';
    else if (Math.abs(kit - custo) <= 0.5) h += '<div style="color:var(--amarelo)">⚠ O custo do kit está igual ao valor do kit na proposta (sem nota de repasse). Confira se não inverteu os campos: o custo é o que pagamos hoje ao fornecedor.</div>';
  }
  h += ln('(−) Comissão do vendedor', fmt(com))
     + ln('Margem real da Energtech', fmt(margem), 'font-weight:700;border-top:1px solid var(--borda);padding-top:4px;margin-top:4px;color:' + (margem < 0 ? 'var(--vermelho)' : 'var(--verde)'));
  el.innerHTML = h;
}

// admin: itens padrão de cada kit
let _kitItensEditando = null;
function editarItensKit(tipo, idx) {
  const lista = tipo === 'importado' ? IMPORTADO : NACIONAL;
  const item = lista[idx];
  _kitItensEditando = item;
  document.getElementById('itens-kit-titulo').textContent = item.nome + ' — ' + item.kwp + ' kWp (' + (tipo === 'importado' ? 'importado' : 'nacional') + ')';
  document.getElementById('itens-kit-texto').value = itensDoKit(item, tipo);
  document.getElementById('itens-kit-texto').dataset.tipo = tipo;
  document.getElementById('itens-overlay').classList.add('visivel');
}
function fecharItensKit() { document.getElementById('itens-overlay').classList.remove('visivel'); _kitItensEditando = null; }
function aplicarItensKit() {
  if (!_kitItensEditando) return;
  const txt = document.getElementById('itens-kit-texto').value.trim();
  const tipo = document.getElementById('itens-kit-texto').dataset.tipo;
  // se ficou igual ao padrão automático, não grava (continua acompanhando as marcas do admin)
  _kitItensEditando.itens = (txt && txt !== itensPadraoKit(_kitItensEditando, tipo)) ? txt : '';
  fecharItensKit();
  const msg = tipo === 'importado' ? 'admin-msg-imp' : 'admin-msg-nac';
  mostrarMsgAdmin(msg, 'Itens alterados. Clique em "Salvar Alterações" para gravar.', true);
}
function itensKitPadrao() {
  if (!_kitItensEditando) return;
  document.getElementById('itens-kit-texto').value = itensPadraoKit(_kitItensEditando, document.getElementById('itens-kit-texto').dataset.tipo);
}

// ── admin: textos da proposta ──
const CAMPOS_PROPOSTA = [
  ['cor_paleta', 'Cores da proposta — escolha uma combinação ou ajuste as cores abaixo (vale na hora para "Gerar PDF"; clique em Salvar para manter)', 'paleta'],
  ['cor_escuro', 'Cor principal (faixas, títulos e caixas escuras)', 'cor'],
  ['cor_escuro2', 'Cor secundária (fundos escuros e capa)', 'cor'],
  ['cor_destaque', 'Cor de destaque (amarelo da marca)', 'cor'],
  ['modulos_importado', 'Módulos — kits importados (marcas)', 'input'],
  ['inversor_importado', 'Inversores — kits importados (marcas)', 'input'],
  ['modulos_nacional', 'Módulos — kits nacionais (marcas)', 'input'],
  ['inversor_nacional', 'Inversores — kits nacionais (marcas)', 'input'],
  ['marcas_modulos', 'Kit personalizado — fabricantes de módulos (um por linha; para adicionar, escreva numa linha nova)', 'textarea'],
  ['marcas_inversores', 'Kit personalizado — fabricantes de inversores (um por linha; para adicionar, escreva numa linha nova)', 'textarea'],
  ['garantia_inversor', 'Garantia do inversor', 'input'],
  ['garantia_modulos', 'Garantia dos módulos', 'input'],
  ['garantia_servicos', 'Garantia dos serviços', 'input'],
  ['prazo_entrega', 'Prazo de entrega', 'input'],
  ['validade_dias', 'Validade da proposta (dias)', 'number'],
  ['concessionaria', 'Concessionária (aparece nos textos)', 'input'],
  ['codigo_finame', 'Código FINAME padrão (usado quando não há fornecedor escolhido)', 'input'],
  ['fator_kit', 'Divisor do kit ao separar valores — define o limite de serviços do financiamento (1,30 → kit = total ÷ 1,30, serviço até 30% do kit)', 'number'],
  ['repasse_pct', 'Imposto descontado na nota de repasse do fornecedor (%) — aparece só no demonstrativo do admin', 'number'],
  ['telefone_aprovacao', 'WhatsApp do botão "Aprovar proposta" (com DDD, só números)', 'input'],
  ['telefone_exibir', 'Telefone que aparece na página 5', 'input'],
  ['avista_itens', 'Opção à vista — vantagens (uma por linha)', 'textarea'],
  ['parcelado_itens', 'Entrada + parcelas (importados) — vantagens', 'textarea'],
  ['finame_itens', 'FINAME (nacionais) — vantagens', 'textarea'],
  ['regra_conta', 'Nova conta com solar — regra ("2027" = Fio B 75% + ECR; "antiga" = só a taxa mínima)', 'input'],
  ['fiob_kwh', 'Regra 2027 — Fio B por kWh compensado (R$, com impostos)', 'number'],
  ['ecr_kwh', 'Regra 2027 — ECR por kWh compensado (R$, com impostos)', 'number'],
  ['autoconsumo_pct', 'Regra 2027 — autoconsumo na hora da geração (% do consumo, sem Fio B/ECR)', 'number'],
  ['minimo_mono_kwh', 'Taxa mínima monofásico (kWh)', 'number'],
  ['minimo_bi_kwh', 'Taxa mínima bifásico (kWh)', 'number'],
  ['minimo_tri_kwh', 'Taxa mínima trifásico (kWh)', 'number'],
  ['fin_ativo', 'Mostrar opção 3 — financiamento bancário', 'check'],
  ['fin_banco', 'Financiamento — banco', 'input'],
  ['fin_taxa_mes', 'Financiamento — taxa ao mês usada no cálculo (não aparece no PDF)', 'number'],
  ['fin_prazos', 'Financiamento — prazos em meses (separados por vírgula)', 'input'],
  ['fin_obs', 'Financiamento — condições (uma por linha)', 'textarea'],
  ['servico_desc', 'Descrição padrão do serviço', 'textarea'],
  ['inclusos', 'Serviços inclusos (um por linha)', 'textarea'],
  ['contatos', 'Contatos (rodapé)', 'input'],
  ['faq', 'Perguntas frequentes da página 5 (uma por linha: Pergunta | Resposta)', 'textarea'],
  ['rodape_legal', 'Linha legal (página 5)', 'input'],
];

// ── admin: imagens da proposta (Supabase Storage, bucket "proposta") ──
function renderAdminImagens() {
  const box = document.getElementById('admin-proposta-imagens');
  if (!box) return;
  box.innerHTML = SLOTS_IMAGEM.map(([slot, rot]) => {
    const url = urlImagem(slot);
    const propria = !!(PROPOSTA_CFG.imagens || {})[slot];
    return `<div class="admin-cfg-item">
      <div class="admin-cfg-lbl">${rot}</div>
      <div style="aspect-ratio:16/9;background:#1f1f1f;border-radius:6px;overflow:hidden;margin:6px 0;display:flex;align-items:center;justify-content:center;color:#777;font-size:12px">
        ${url ? `<img src="${escHtml(url)}" alt="" style="width:100%;height:100%;object-fit:cover" onerror="this.replaceWith(document.createTextNode('imagem não encontrada'))">` : 'sem imagem'}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <label class="admin-btn-add" style="margin:0;cursor:pointer">📷 Trocar imagem<input type="file" accept="image/*" style="display:none" onchange="enviarImagemProposta('${slot}', this)"></label>
        ${propria ? `<button class="link-mini" onclick="removerImagemProposta('${slot}')">${slot === 'capa' ? '↺ Voltar à padrão' : '✕ Remover'}</button>` : ''}
        <span class="regiao-aviso" id="img-msg-${slot}"></span>
      </div>
    </div>`;
  }).join('') + SLOTS_LOGO.map(([t, rot]) => {
    const url = urlLogo(t), propria = !!(PROPOSTA_CFG.logos || {})[t];
    return `<div class="admin-cfg-item">
      <div class="admin-cfg-lbl">${rot}</div>
      <div style="height:90px;background:${t === 'clara' ? (PROPOSTA_CFG.cor_escuro || '#111') : '#fff'};border-radius:6px;margin:6px 0;display:flex;align-items:center;justify-content:center;padding:10px">
        <img src="${escHtml(url)}" alt="" style="max-width:100%;max-height:100%" onerror="this.replaceWith(document.createTextNode('logo não encontrada'))">
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <label class="admin-btn-add" style="margin:0;cursor:pointer">🖼 Trocar logo<input type="file" accept="image/png,image/webp,image/svg+xml,image/*" style="display:none" onchange="enviarLogo('${t}', this)"></label>
        ${propria ? `<button class="link-mini" onclick="removerLogo('${t}')">↺ Voltar à logo padrão</button>` : ''}
        <span class="regiao-aviso" id="logo-msg-${t}"></span>
      </div>
    </div>`;
  }).join('');
}
// logo: guarda em PNG (mantém o fundo transparente), até 1200 px de largura
async function enviarLogo(t, input) {
  const arq = input.files && input.files[0]; input.value = '';
  const msg = document.getElementById('logo-msg-' + t);
  if (!arq) return;
  if (!sb) { msg.textContent = 'Sem conexão com o banco.'; return; }
  try {
    msg.textContent = '⏳ Enviando…';
    const blob = await new Promise((ok, erro) => {
      const img = new Image();
      img.onload = () => {
        const esc = Math.min(1, 1200 / img.naturalWidth);
        const cv = document.createElement('canvas'); cv.width = Math.round(img.naturalWidth * esc); cv.height = Math.round(img.naturalHeight * esc);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        cv.toBlob(b => b ? ok(b) : erro(new Error('falha ao converter')), 'image/png');
        URL.revokeObjectURL(img.src);
      };
      img.onerror = () => erro(new Error('arquivo de imagem inválido'));
      img.src = URL.createObjectURL(arq);
    });
    const caminho = 'logo-' + t + '-' + Date.now() + '.png';
    const { error } = await sb.storage.from('proposta').upload(caminho, blob, { contentType: 'image/png', upsert: false });
    if (error) throw error;
    PROPOSTA_CFG.logos = { ...(PROPOSTA_CFG.logos || {}), [t]: sb.storage.from('proposta').getPublicUrl(caminho).data.publicUrl };
    await salvarConfig();
    renderAdminImagens();
    document.getElementById('logo-msg-' + t).textContent = '✅ Logo trocada';
  } catch (e) { console.error(e); msg.textContent = '⚠ Não foi possível enviar: ' + (e.message || e); }
}
async function removerLogo(t) {
  if (!confirm('Voltar para a logo padrão da Energtech?')) return;
  const l = { ...(PROPOSTA_CFG.logos || {}) }; delete l[t]; PROPOSTA_CFG.logos = l;
  await salvarConfig(); renderAdminImagens();
}
// reduz a foto no aparelho antes de enviar (máx. 1800 px, JPEG)
function reduzirImagem(arquivo, maxPx) {
  return new Promise((ok, erro) => {
    const img = new Image();
    img.onload = () => {
      const esc = Math.min(1, maxPx / Math.max(img.width, img.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(img.width * esc); cv.height = Math.round(img.height * esc);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob(b => b ? ok(b) : erro(new Error('falha ao converter')), 'image/jpeg', 0.85);
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => erro(new Error('arquivo de imagem inválido'));
    img.src = URL.createObjectURL(arquivo);
  });
}
async function enviarImagemProposta(slot, input) {
  const arq = input.files && input.files[0]; input.value = '';
  const msg = document.getElementById('img-msg-' + slot);
  if (!arq) return;
  if (!sb) { msg.textContent = 'Sem conexão com o banco.'; return; }
  try {
    msg.textContent = '⏳ Enviando…';
    const blob = await reduzirImagem(arq, 1800);
    const caminho = slot + '-' + Date.now() + '.jpg';
    const { error } = await sb.storage.from('proposta').upload(caminho, blob, { contentType:'image/jpeg', upsert:false });
    if (error) throw error;
    const url = sb.storage.from('proposta').getPublicUrl(caminho).data.publicUrl;
    PROPOSTA_CFG.imagens = { ...(PROPOSTA_CFG.imagens || {}), [slot]: url };
    await salvarConfig();
    renderAdminImagens();
    document.getElementById('img-msg-' + slot).textContent = '✅ Imagem trocada';
  } catch (e) {
    console.error(e);
    msg.textContent = '⚠ Não foi possível enviar: ' + (e.message || e);
  }
}
async function removerImagemProposta(slot) {
  PROPOSTA_CFG.imagens = { ...(PROPOSTA_CFG.imagens || {}), [slot]: '' };
  await salvarConfig();
  renderAdminImagens();
}

// ── vendedor: foto de capa só desta proposta (ex.: foto do telhado do cliente) ──
async function escolherCapaProposta(input) {
  const arq = input.files && input.files[0];
  const info = document.getElementById('prop-capa-info');
  if (!arq) return;
  try {
    const blob = await reduzirImagem(arq, 1600);
    capaDaProposta = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(blob); });
    info.textContent = '✅ Capa desta proposta: ' + arq.name;
    document.getElementById('btn-capa-padrao').style.display = '';
  } catch (e) { info.textContent = '⚠ ' + e.message; }
}
function usarCapaPadrao() {
  capaDaProposta = null;
  const inp = document.getElementById('prop-capa'); if (inp) inp.value = '';
  document.getElementById('prop-capa-info').textContent = 'Usando a capa padrão da empresa.';
  document.getElementById('btn-capa-padrao').style.display = 'none';
}
