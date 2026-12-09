// CRM: botão "📐 Projeto" na ficha do negócio ganho → abre projeto.html (diagrama unifilar + memorial descritivo)
// já preenchido com cliente, endereço, localização, padrão (fatura), kit vendido e foto do padrão.
(function () {
  function colocar() {
    document.querySelectorAll('button[onclick^="enviarEmailEngenharia("]').forEach(b => {
      const box = b.parentNode;
      if (!box || box.querySelector('.btn-projeto-gd')) return;
      const m = (b.getAttribute('onclick') || '').match(/enviarEmailEngenharia\((\d+)/);
      if (!m) return;
      const a = document.createElement('a');
      a.className = 'btn btn-sec btn-projeto-gd'; a.href = 'projeto.html?lead=' + m[1]; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = '📐 Projeto (unifilar + memorial)';
      a.title = 'Gera o diagrama unifilar e o memorial descritivo com os dados desta venda';
      box.appendChild(a);
    });
  }
  const alvo = document.getElementById('ov-ficha') || document.body;
  new MutationObserver(colocar).observe(alvo, { childList: true, subtree: true });
  colocar();
})();
