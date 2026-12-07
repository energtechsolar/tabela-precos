// CRM: barra de rolagem horizontal sempre visível (fica presa no rodapé da tela) + setas ‹ › nos lados
(function () {
  const css = document.createElement('style');
  css.textContent = `
    .kanban::-webkit-scrollbar { height:12px; }
    .kanban::-webkit-scrollbar-track { background:#1a1a1a; border-radius:6px; }
    .kanban::-webkit-scrollbar-thumb { background:#FFC107; border-radius:6px; }
    .kanban { scrollbar-color:#FFC107 #1a1a1a; }
    .kb-barra { position:sticky; bottom:0; z-index:20; display:flex; align-items:center; gap:6px; background:rgba(15,15,15,.95); padding:6px 0; border-top:1px solid #2e2e2e; }
    .kb-trilho { flex:1; position:relative; height:14px; background:#1a1a1a; border:1px solid #2e2e2e; border-radius:7px; cursor:pointer; touch-action:none; }
    .kb-polegar { position:absolute; top:1px; bottom:1px; left:0; min-width:40px; background:#FFC107; border-radius:6px; cursor:grab; }
    .kb-polegar:active { cursor:grabbing; background:#e6ac00; }
    .kb-seta { background:#222; color:#FFC107; border:1px solid #2e2e2e; border-radius:6px; width:30px; height:26px; cursor:pointer; font-size:16px; line-height:1; }
    .kb-seta:hover { border-color:#FFC107; }
    .kb-barra.oculta { display:none; }`;
  document.head.appendChild(css);

  function ligar(kb) {
    if (!kb || kb._barra) return;
    const barra = document.createElement('div'); barra.className = 'kb-barra';
    barra.innerHTML = '<button type="button" class="kb-seta" title="Voltar">‹</button><div class="kb-trilho"><div class="kb-polegar"></div></div><button type="button" class="kb-seta" title="Avançar">›</button>';
    kb.after(barra); kb._barra = barra;
    const trilho = barra.querySelector('.kb-trilho'), pol = trilho.firstChild, [esq, dir] = barra.querySelectorAll('.kb-seta');
    const geo = () => { const tw = trilho.clientWidth, pw = Math.max(40, tw * kb.clientWidth / kb.scrollWidth); return { tw, pw, max: kb.scrollWidth - kb.clientWidth }; };
    const medir = () => {
      const g = geo();
      pol.style.width = g.pw + 'px';
      pol.style.left = (g.max > 0 ? kb.scrollLeft / g.max * (g.tw - g.pw) : 0) + 'px';
      barra.classList.toggle('oculta', g.max <= 2 || !kb.offsetParent);
    };
    kb.addEventListener('scroll', medir, { passive: true });
    // arrastar o polegar ou clicar no trilho
    let arr = null;
    const irPara = (x) => { const g = geo(), r = trilho.getBoundingClientRect(); kb.scrollLeft = Math.min(1, Math.max(0, (x - r.left - g.pw / 2) / (g.tw - g.pw))) * g.max; };
    trilho.addEventListener('pointerdown', ev => {
      ev.preventDefault(); trilho.setPointerCapture(ev.pointerId);
      if (ev.target === pol) arr = { x: ev.clientX, s: kb.scrollLeft }; else { irPara(ev.clientX); arr = { x: ev.clientX, s: kb.scrollLeft }; }
    });
    trilho.addEventListener('pointermove', ev => {
      if (!arr) return; const g = geo();
      kb.scrollLeft = arr.s + (ev.clientX - arr.x) * g.max / Math.max(1, g.tw - g.pw);
    });
    const soltar = () => arr = null;
    trilho.addEventListener('pointerup', soltar); trilho.addEventListener('pointercancel', soltar);
    // roda do mouse em cima da barra rola para os lados
    barra.addEventListener('wheel', ev => { kb.scrollLeft += ev.deltaY || ev.deltaX; ev.preventDefault(); }, { passive: false });
    const passo = () => Math.max(260, kb.clientWidth * 0.8);
    esq.onclick = () => kb.scrollBy({ left: -passo(), behavior: 'smooth' });
    dir.onclick = () => kb.scrollBy({ left: passo(), behavior: 'smooth' });
    kb._medir = medir;
    new ResizeObserver(medir).observe(kb);
    new MutationObserver(medir).observe(kb, { childList: true, subtree: true });
    window.addEventListener('resize', medir);
    medir();
  }
  const iniciarBarras = () => { ligar(document.getElementById('kanban')); ligar(document.getElementById('kanban-proj')); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciarBarras); else iniciarBarras();
  // ao trocar Funil ↔ Projetos, remede
  document.addEventListener('click', () => setTimeout(() => ['kanban', 'kanban-proj'].forEach(id => {
    const kb = document.getElementById(id); if (kb && kb._medir) kb._medir();
  }), 50));
})();
