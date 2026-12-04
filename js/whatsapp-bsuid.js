// Eider Sistemas / CRM — Conversas: cliente que usa nome de usuário (@) no WhatsApp pode vir SEM telefone.
// O servidor acha a conversa pelo BSUID; aqui a tela só não pode quebrar: lista, busca e "Criar lead" sem telefone.
(function () {
  if (typeof renderLista !== 'function' || typeof CONVS === 'undefined') return;
  const semTel = c => !String((c && c.telefone) || '').replace(/\D/g, '');
  // telefone vazio: mostra o @ (ou "sem telefone") no lugar do número
  if (typeof telBonito === 'function') {
    const _tb = telBonito;
    telBonito = function (t) {
      if (String(t || '').replace(/\D/g, '')) return _tb.apply(this, arguments);
      const c = (CONVS || []).find(x => x.id === aberta);
      return c && semTel(c) && c.username ? '@' + c.username : 'sem telefone (usa @)';
    };
  }
  const _rl = renderLista;
  renderLista = function () {
    (CONVS || []).forEach(c => { if (c.telefone == null) c.telefone = ''; });   // a busca por número usa c.telefone.includes
    return _rl.apply(this, arguments);
  };
  if (typeof criarLead === 'function') {
    const _cl = criarLead;
    criarLead = async function () {
      const c = (CONVS || []).find(x => x.id === aberta);
      if (!c || !semTel(c)) return _cl.apply(this, arguments);
      // sem telefone: cria o lead sem número (o Léo pede o número na conversa; dá para completar na ficha)
      const nome = prompt('Nome do lead (este cliente usa @ no WhatsApp e o telefone não aparece):', c.nome_contato || ''); if (nome === null) return;
      const { data, error } = await sb.from('leads').insert({ nome: nome.trim() || 'Lead WhatsApp ' + (c.username ? '@' + c.username : '(sem telefone)'), telefone: null,
        origem: 'whatsapp', etapa: 'novo', status: 'novo', responsavel_email: perfil.email,
        dados_brutos: c.bsuid ? { whatsapp_bsuid: c.bsuid, whatsapp_username: c.username || null } : null }).select('id').single();
      if (error) { alert('⚠ Não foi possível criar o lead: ' + error.message); return; }
      await sb.from('lead_eventos').insert({ lead_id: data.id, texto: 'Lead criado a partir de uma conversa do WhatsApp (cliente sem telefone visível: usa @).' });
      await ligarLead(data.id);
    };
  }
})();
