// Eider Sistemas / CRM — proposta "amarrada" aos itens do kit.
// Se o vendedor muda a quantidade (ou a potência) dos módulos na lista "Itens do kit" — ex.: kit da tabela com 6 módulos e ele
// escreve "7 X MÓDULO FOTOVOLTAICO 620W" —, a proposta inteira passa a usar o que está escrito: kWp, geração, economia,
// cards da página 3, título do kit e o que é salvo no orçamento. O preço NÃO muda sozinho (continua o do kit escolhido):
// aparece um aviso embaixo da lista para conferir o valor.
(function () {
  if (typeof calcularDadosProposta !== 'function' || !document.getElementById('prop-itens')) return;
  const kwBR = v => (Math.round(v * 100) / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

  // "7 X MÓDULO FOTOVOLTAICO 620W ..." → { n: 7, w: 620 }
  function modulosDosItens(itens) {
    const linhas = Array.isArray(itens) ? itens : String(itens || '').split('\n');
    for (const l of linhas) {
      const m = String(l).match(/^\s*(\d+)\s*[xX×]\s*M[ÓOóo]DULOS?\b[^\n]*?(\d{3,4})\s*W/i);
      if (m) return { n: +m[1], w: +m[2] };
    }
    return null;
  }
  // kit com a quantidade/potência dos itens (ou o próprio kit, se não mudou nada)
  function ajustar(item, itens) {
    if (!item || item.simples) return item;
    const md = modulosDosItens(itens);
    if (!md || !(md.n > 0) || !(md.w > 0)) return item;
    const wKit = Math.round(+item.kwp * 1000 / (+item.mod || 1));
    if (md.n === +item.mod && Math.abs(md.w - wKit) <= 2) return item;
    return { ...item, mod: md.n, kwp: Math.round(md.n * md.w / 10) / 100, _ajustadoDe: { mod: +item.mod, kwp: +item.kwp } };
  }
  window.kitAjustadoPelosItens = ajustar;

  // 1) PDF (proposta nova e reimpressão): todos os números saem do kit ajustado
  const _calc = calcularDadosProposta;
  calcularDadosProposta = function (e) {
    if (e && e.item && e.itens) e = { ...e, item: ajustar(e.item, e.itens) };
    return _calc.call(this, e);
  };

  // 2) orçamento salvo: kWp e geração do kit ajustado
  if (typeof salvarOrcamentoAgora === 'function') {
    const _salvar = salvarOrcamentoAgora;
    salvarOrcamentoAgora = async function () {
      const orig = propostaItem, aj = ajustar(orig, document.getElementById('prop-itens').value);
      if (aj === orig) return _salvar.apply(this, arguments);
      propostaItem = aj;
      try { return await _salvar.apply(this, arguments); } finally { if (propostaItem === aj) propostaItem = orig; }
    };
  }

  // 3) aviso embaixo da lista de itens
  const ta = document.getElementById('prop-itens');
  const aviso = document.createElement('div');
  aviso.className = 'regiao-aviso'; aviso.style.cssText = 'display:none;margin:6px 0 10px';
  ta.after(aviso);
  function atualizarAviso() {
    const it = typeof propostaItem !== 'undefined' ? propostaItem : null;
    const aj = it ? ajustar(it, ta.value) : null;
    if (!aj || aj === it) { aviso.style.display = 'none'; return; }
    aviso.style.display = '';
    aviso.innerHTML = `⚠ Os itens têm <b>${aj.mod} módulos</b> (${kwBR(aj.kwp)} kWp) e o kit escolhido tem ${it.mod} (${kwBR(it.kwp)} kWp). `
      + `A proposta inteira vai usar <b>${aj.mod} módulos · ${kwBR(aj.kwp)} kWp</b> (geração, economia e equipamentos). `
      + `<b>O valor não muda sozinho:</b> confira o preço ou use o Kit personalizado.`;
  }
  ta.addEventListener('input', atualizarAviso);
  // a lista é preenchida pela tela ao escolher o kit: confere de novo
  new MutationObserver(atualizarAviso).observe(document.getElementById('bloco-itens-proposta') || ta.parentNode, { attributes: true, subtree: true });
  setInterval(() => { if (document.visibilityState === 'visible' && ta.offsetParent) atualizarAviso(); }, 1500);
})();
