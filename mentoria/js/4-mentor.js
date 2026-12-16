// =====================================================================
// Telas do mentor
// =====================================================================
const planoMudou = p => !p.pub || JSON.stringify({ o: p.objetivo, d: p.dias }) !== JSON.stringify({ o: p.pub.objetivo, d: p.pub.dias });
function ultimaInteracao(a) {
  const ds = [a.diag && a.diag.enviadoEm, ...regsDe(a.id).map(r => r.atualizadoEm), ...DB.duvidas.filter(d => d.alunoId === a.id).flatMap(d => d.msgs.map(m => m.em)), ...DB.semanais.filter(s => s.alunoId === a.id).map(s => s.enviadoEm), ...DB.mudancas.filter(m => m.alunoId === a.id).map(m => m.em)].filter(Boolean).sort();
  return ds.pop() || '';
}
function proxRevisao(a) { return a.proxRevisao || '' }
function filaDe(a) {
  const f = [];
  if (a.diag && a.diag.status === 'enviado') f.push(['diag', 'Diagnóstico aguardando análise', 'diagnostico']);
  DB.mudancas.filter(m => m.alunoId === a.id && m.status === 'pendente').forEach(() => f.push(['mud', 'Mudança de rotina informada', 'diagnostico']));
  const e = edital(a); if (e && (!e.conteudo.conferido || e.retPendente)) f.push(['edital', e.retPendente ? 'Retificação do edital para conferir' : 'Conteúdo do edital não conferido', 'edital']);
  planosDe(a.id).forEach(p => { if (p.status === 'rascunho') f.push(['plano', `Semana ${p.semana} em rascunho, aguardando liberação`, 'planos']); else if (p.status === 'liberado' && planoMudou(p)) f.push(['plano', `Semana ${p.semana}: alterações ainda não liberadas`, 'planos']) });
  DB.semanais.filter(s => s.alunoId === a.id && s.status === 'enviado').forEach(s => { const d = devolutivaDe(s.planoId); if (!d || d.status !== 'enviada') { const p = DB.planos.find(x => x.id === s.planoId); f.push(['form', `Formulário da semana ${p ? p.semana : '?'} aguardando devolutiva`, 'acomp']) } });
  DB.duvidas.filter(d => d.alunoId === a.id && aguardaMentor(d)).forEach(d => f.push(['duv', `Dúvida sem resposta: ${d.assunto}`, 'duvidas']));
  const pv = planoVigente(a.id);
  if (pv && pv.liberadoEm && !semanalDe(pv.id)?.enviadoEm && addD(pv.liberadoEm.slice(0, 10), 9) <= hoje()) f.push(['atraso', `Acompanhamento atrasado: semana ${pv.semana} liberada há mais de 9 dias, sem formulário`, 'acomp']);
  const pr = proxRevisao(a); if (pr && pr <= addD(hoje(), 1) && !planosDe(a.id).some(p => p.status === 'rascunho' || (pv && p.semana > pv.semana))) f.push(['rev', `Revisão de planejamento prevista para ${fmtD(pr)}`, 'acomp']);
  return f;
}
const GRUPOS_FILA = [['diag', 'Diagnósticos aguardando análise'], ['mud', 'Mudanças de rotina para analisar'], ['plano', 'Planos aguardando liberação'], ['form', 'Formulários aguardando devolutiva'], ['duv', 'Dúvidas sem resposta'], ['atraso', 'Acompanhamentos atrasados'], ['rev', 'Revisões de planejamento previstas'], ['edital', 'Editais para conferir']];

function renderMentor() {
  $('nav').classList.add('hidden');
  if (R.mAluno) return renderMentorAluno();
  topo('Modo mentor', 'Painel da mentoria', '', `<div class="tabs" style="margin:12px 0 0;padding:0">${[['fila', 'Fila de trabalho'], ['alunos', 'Alunos'], ['materiais', 'Materiais'], ['dados', 'Acesso']].map(([k, l]) => `<button type="button" class="${R.mAba === k ? 'on' : ''}" data-a="mAba" data-k="${k}">${l}</button>`).join('')}</div>`);
  $('conteudo').innerHTML = TM[R.mAba]();
}
const TM = {
  fila() {
    const itens = DB.alunos.flatMap(a => filaDe(a).map(f => ({ a, f })));
    const total = itens.length;
    return `<div class="stats">${stat(DB.alunos.length, 'alunos cadastrados')}${stat(total, 'itens na fila')}${stat(DB.duvidas.filter(aguardaMentor).length, 'dúvidas sem resposta')}</div>
      ${GRUPOS_FILA.map(([k, l]) => { const g = itens.filter(x => x.f[0] === k); return g.length ? `<div class="sec">${l} <span class="tag navy">${g.length}</span></div><div class="card">${g.map(({ a, f }) => `<button type="button" class="li" data-a="abrirAluno" data-id="${a.id}" data-sub="${f[2]}"><div class="grow"><div class="wt" style="font-size:14px">${esc(a.nome)}${pausado(a.id) ? ' ' + tag('acesso pausado', 'bad') : ''}</div><div class="small">${esc(f[1])}</div></div><span aria-hidden="true">›</span></button>`).join('')}</div>` : '' }).join('') || '<div class="card"><div class="wd">Nada pendente. 🎉</div></div>'}`;
  },
  alunos() {
    const F = R.filtro, concs = [...new Set(DB.alunos.map(a => a.diag.concurso).filter(Boolean))], cargos = [...new Set(DB.alunos.map(a => (edital(a) || {}).cargoAluno || a.diag.cargo).filter(Boolean))];
    const lista = DB.alunos.filter(a => (!F.conc || a.diag.concurso === F.conc) && (!F.cargo || ((edital(a) || {}).cargoAluno || a.diag.cargo) === F.cargo) && (!F.pend || filaDe(a).some(f => f[0] === F.pend)));
    return `<div class="card f"><div class="g2">${fld('Concurso', sel('fConc', { '': 'Todos', ...Object.fromEntries(concs.map(c => [c, c])) }, F.conc, 'data-filtro="conc"'))}${fld('Cargo', sel('fCargo', { '': 'Todos', ...Object.fromEntries(cargos.map(c => [c, c])) }, F.cargo, 'data-filtro="cargo"'))}</div>${fld('Pendência', sel('fPend', { '': 'Todas', ...Object.fromEntries(GRUPOS_FILA) }, F.pend, 'data-filtro="pend"'))}</div>
      <div class="row" style="margin:0 0 10px">${btn('+ Cadastrar aluno', 'novoAluno')}</div>
      ${lista.map(a => { const p = planoVigente(a.id), f = filaDe(a), ui = ultimaInteracao(a), pr = proxRevisao(a), at = f.some(x => x[0] === 'atraso'); return `<button type="button" class="card li" style="display:block;border:1px solid var(--line)" data-a="abrirAluno" data-id="${a.id}"><div class="wt">${esc(a.nome)} ${pausado(a.id) ? tag('acesso pausado', 'bad') : ''} ${at ? tag('acompanhamento atrasado', 'bad') : ''}</div>
        <div class="small">${esc(a.diag.concurso || 'Concurso não informado')} · ${esc((edital(a) || {}).cargoAluno || a.diag.cargo || 'cargo a definir')}</div>
        <div class="small">${p ? `Semana ${p.semana} (v${p.pub.versao}) · ${proximoDia(p) ? 'no Dia ' + nDia(p.pub.dias, proximoDia(p)) + ' de ' + p.pub.dias.length : 'todos os dias feitos'}` : 'Sem plano liberado'} · Última interação: ${ui ? fmtDH(ui) : 'nenhuma'} · Próxima revisão: ${pr ? fmtD(pr) : 'não definida'}</div>
        <div class="tags">${f.length ? f.map(x => tag(x[1], x[0] === 'atraso' || x[0] === 'duv' ? 'bad' : 'gold')).join('') : tag('sem pendências', 'ok')}</div></button>` }).join('') || '<div class="card"><div class="wd">Nenhum aluno com esses filtros.</div></div>'}`;
  },
  materiais() {
    return `<div class="alerta info">Cadastro de materiais. Só abre o que tiver endereço ou arquivo cadastrado; o resto aparece como “Material ainda não disponibilizado”.</div><div class="row" style="margin:0 0 10px">${btn('+ Cadastrar material', 'matForm')}</div>
      ${DB.materiais.map(m => `<div class="card"><div class="wt" style="font-size:14px">${esc(m.titulo)}</div><div class="small">${esc(m.disc)}${m.assunto ? ' · ' + esc(m.assunto) : ''} · ${TIPOS_MAT[m.tipo] || m.tipo} · ${esc(m.concurso || '')}${m.cargo ? ' · ' + esc(m.cargo) : ''}</div><div class="small">Versão: ${esc(m.versao || '—')} · Atualizado em: ${m.atualizadoEm ? fmtD(m.atualizadoEm) : '—'} · ${m.url ? 'endereço cadastrado' : m.arqId ? 'arquivo anexado' : 'sem arquivo'}</div>${m.obs ? `<div class="small">${esc(m.obs)}</div>` : ''}<div class="row">${m.url || m.arqId ? btn('Abrir', 'abrirMat', { id: m.id }, 'sm navy') : ''}${btn('Editar', 'matForm', { id: m.id }, 'sm alt')}${btn('Excluir', 'matDel', { id: m.id }, 'sm alt')}</div></div>`).join('')}`;
  },
  dados() { return acessoHtml() }
};

// ---------- um aluno
const SUBS = [['resumo', 'Resumo'], ['diagnostico', 'Diagnóstico'], ['edital', 'Edital'], ['planos', 'Planos'], ['registros', 'Registros'], ['acomp', 'Devolutiva'], ['relatorios', 'Relatórios'], ['duvidas', 'Dúvidas']];
function renderMentorAluno() {
  const a = aluno(R.mAluno); if (!a) { R.mAluno = null; return renderMentor() }
  topo('Modo mentor', a.nome + (pausado(a.id) ? ' (acesso pausado)' : ''), '', `<div class="row" style="margin:0 0 8px"><button type="button" class="out voltar" data-a="voltarPainel">‹ Voltar ao painel</button><button type="button" class="out voltar" data-a="verAluno" data-id="${a.id}">👁 Ver como o aluno</button>${rascunhoDe(a.id) ? `<button type="button" class="out voltar" data-a="verAluno" data-id="${a.id}" data-r="1">👁 Ver com o rascunho</button>` : ''}</div><div class="tabs subs">${SUBS.map(([k, l]) => `<button type="button" class="${R.mSub === k ? 'on' : ''}" data-a="mSub" data-k="${k}">${l}</button>`).join('')}</div>`);
  if (R.planoEd && R.mSub === 'planos') { $('conteudo').innerHTML = editorPlano(a, DB.planos.find(p => p.id === R.planoEd)); return }
  $('conteudo').innerHTML = TMA[R.mSub](a);
}
const TMA = {
  resumo(a) {
    const ps = planosLib(a.id), p = DB.planos.find(x => x.id === R.verPlano && x.alunoId === a.id) || planoVigente(a.id) || ps.slice(-1)[0];
    const per = R.periodo || 'semana';
    const regs = regsDe(a.id).filter(r => per === 'tudo' || !p || r.planoId === p.id);
    const discs = [...new Set(regs.map(r => r.disc).filter(Boolean))];
    const ts = p ? p.pub.dias.flatMap(d => d.tarefas.filter(t => t.estado === 'ativa' && !SEM_REGISTRO.includes(t.tipo))) : [];
    const conc = ts.filter(t => (regDaTarefa(t.id) || {}).status === 'concluida').length, parc = ts.filter(t => (regDaTarefa(t.id) || {}).status === 'parcial').length, semR = ts.filter(t => !regDaTarefa(t.id)).length;
    const prog = progressoTopicos(a);
    return `<div class="card f">${fld('Período', sel('per', { semana: p ? `Semana ${p.semana}` : 'Semana atual', tudo: 'Todo o histórico' }, per, 'data-a2="periodo"'))}${ps.length > 1 && per === 'semana' ? `<div class="tabs" style="margin:10px 0 0;padding:0">${ps.map(x => `<button type="button" class="${p && x.id === p.id ? 'on' : ''}" data-a="verPlano" data-id="${x.id}">Semana ${x.semana}</button>`).join('')}</div>` : ''}</div>
      <div class="sec">1. Cumprimento de tarefas</div><div class="card">${p && per === 'semana' ? `<div class="wt">${conc} de ${ts.length} concluídas · ${plural(parc, 'parcial', 'parciais')} · ${semR} sem registro</div>${barra(conc, ts.length, 'green')}<div class="small" style="margin-top:6px">Sem registro não quer dizer que não estudou: confirme com o aluno.</div>` : '<div class="wd">Escolha uma semana para ver o cumprimento.</div>'}</div>
      <div class="sec">2. Tempo de estudo</div><div class="card"><div class="wt">${minH(regs.reduce((s, r) => s + (+r.tempo || 0), 0))} registrados${p && per === 'semana' ? ` de ${minH(ts.reduce((s, t) => s + (+t.min || 0), 0))} previstos em tarefas` : ''}</div><div class="small">${[...new Set(regs.map(r => r.data))].length} dias com registro.</div></div>
      <div class="sec">3. Desempenho em questões</div><div class="card">${tabCond(regs)}${segTxt(somaQ(regs))}</div>
      ${discs.length ? `<div class="sec">Por disciplina</div>${discs.map(dc => { const q = somaQ(regs.filter(r => r.disc === dc)); return `<details class="card dt"><summary><span>${esc(dc)}</span><span class="small">${q.tot ? plural(q.tot, 'questão', 'questões') : 'sem questões'}</span></summary>${tabCond(regs.filter(r => r.disc === dc))}</details>` }).join('')}` : ''}
      <div class="sec">4. Cobertura do edital</div><div class="card">${prog ? `<div class="wt">${coberturaTxt(prog)}${prog.provisorio ? ' ' + tag('provisória', 'gold') : ''}</div>${barra(prog.teoriaOk, prog.n, 'green')}<div class="small" style="margin-top:6px">${prog.comQ} com questões · ${prog.nunca} não trabalhados · ${prog.revisar} precisam de revisão. Cobertura não é domínio do conteúdo.</div>` : '<div class="wd">Sem edital cadastrado.</div>'}</div>`;
  },
  diagnostico(a) {
    const d = a.diag || {}, mud = DB.mudancas.filter(m => m.alunoId === a.id);
    if (!d.status || d.status === 'pendente' || d.status === 'rascunho') return `<div class="card"><h3>Diagnóstico ${d.status === 'rascunho' ? 'em rascunho' : 'não respondido'}</h3><div class="wd">O aluno ainda não enviou. Ele responde na área dele, em “Mais” › Diagnóstico, ou no formulário em arquivo que você manda pelo WhatsApp.</div><div class="row">${btn('Importar diagnóstico do aluno', 'impDiag', {}, 'sm')}</div></div>${proxRevHtml(a)}`;
    return `<div class="card"><div class="tags" style="margin:0 0 6px">${tag(d.status === 'analisado' ? 'analisado' : 'aguardando análise', d.status === 'analisado' ? 'ok' : 'gold')}${tag('enviado em ' + fmtDH(d.enviadoEm), 'blue')}${d.origem === 'arquivo' ? tag('importado de arquivo') : ''}</div>${diagTabela(d)}<div class="row">${btn('Substituir por arquivo do aluno', 'impDiag', {}, 'sm alt')}</div></div>
      <div class="sec">Avaliação inicial do mentor</div><form class="card f" data-f="aval">${ta('texto', a.aval ? a.aval.texto : '', 'required placeholder="Leitura do perfil, prioridades e o que falta confirmar"')}${a.aval ? `<div class="hint">Salva em ${fmtDH(a.aval.em)}</div>` : ''}<div class="row"><button class="btn">Salvar avaliação${d.status === 'enviado' ? ' e marcar como analisado' : ''}</button></div></form>
      ${mud.length ? `<div class="sec">Mudanças informadas pelo aluno</div>${mud.map(m => `<form class="card f" data-f="mudResp" data-id="${m.id}"><div class="wt" style="font-size:14px">${fmtDH(m.em)} ${m.status === 'pendente' ? tag('pendente', 'gold') : tag('analisada', 'ok')}</div><div class="pre">${esc(m.texto)}</div>${m.disp ? `<div class="small">Nova disponibilidade: ${m.disp.map((v, i) => `${DSEM_C[i]} ${v || 0}`).join(' · ')} min</div>` : ''}<div class="small">O plano liberado não foi alterado. Ajuste o plano e libere uma nova versão, se for o caso.</div>${fld('Resposta ao aluno', ta('resposta', m.resposta))}<label class="chips" style="margin-top:8px"><label><input type="checkbox" name="aplicar" ${m.disp ? '' : 'disabled'}>Atualizar a disponibilidade do diagnóstico</label></label><div class="row"><button class="btn sm">${m.status === 'pendente' ? 'Marcar como analisada' : 'Salvar resposta'}</button></div></form>`).join('')}` : ''}
      ${proxRevHtml(a)}`;
  },
  edital(a) { return editalHtml(a, true) },
  planos(a) {
    const ps = planosDe(a.id);
    return `<div class="row" style="margin:0 0 10px">${btn('+ Criar semana', 'novoPlano')}</div>
      ${ps.map(p => `<div class="card"><div class="tags" style="margin:0 0 6px">${tag({ rascunho: 'Rascunho', liberado: 'Liberado', encerrado: 'Encerrado' }[p.status], p.status === 'liberado' ? 'ok' : p.status === 'rascunho' ? 'gold' : '')}${p.pub ? tag('versão liberada ' + p.pub.versao, 'blue') : ''}${p.status !== 'rascunho' && planoMudou(p) ? tag('alterações não liberadas', 'bad') : ''}</div><h4>Semana ${p.semana} · ${plural(p.dias.length, 'dia', 'dias')}</h4><div class="small">${esc(p.objetivo || 'Sem objetivo registrado')}</div>${p.pub ? `<div class="small">Liberado em ${fmtDH(p.pub.liberadoEm)}</div>` : ''}<div class="row">${btn('Abrir editor', 'editarPlano', { id: p.id }, 'sm navy')}</div></div>`).join('') || '<div class="card"><div class="wd">Nenhum plano ainda.</div></div>'}
      <div class="small" style="margin:4px">O aluno só vê planos liberados. Cada aluno tem os próprios planos: copiar uma semana cria uma cópia independente.</div>`;
  },
  registros(a) { return `<div class="row" style="margin:0 0 10px">${btn('Gerar relatório da semana', 'mSub', { k: 'relatorios' }, 'sm alt')}</div><div class="card">${listaRegs(a, false)}</div><div class="small" style="margin:4px">Só o aluno corrige os próprios registros. Cada correção fica contada.</div>` },
  acomp(a) {
    const ps = planosLib(a.id);
    if (!ps.length) return '<div class="card"><div class="wd">Sem plano liberado ainda.</div></div>';
    const p = ps.find(x => x.id === R.verPlano) || ps.find(x => semanalDe(x.id) && (devolutivaDe(x.id) || {}).status !== 'enviada') || planoVigente(a.id) || ps.slice(-1)[0];
    const sf = semanalDe(p.id), dv = devolutivaDe(p.id), rel = gerarRelatorio(a, p);
    const regs = regsDoPlano(p);
    const prox = DB.planos.find(x => x.alunoId === a.id && x.semana === p.semana + 1);
    const antes = DB.relatorios.filter(r => r.alunoId === a.id).sort((x, y) => (x.ini || '').localeCompare(y.ini || '')).slice(-2);
    return `${ps.length > 1 ? `<div class="tabs">${ps.map(x => `<button type="button" class="${x.id === p.id ? 'on' : ''}" data-a="verPlano" data-id="${x.id}">Semana ${x.semana}</button>`).join('')}</div>` : ''}
      <div class="card"><h4>Situação da semana ${p.semana}</h4><div class="tags">${tag('Formulário: ' + (sf && sf.status === 'enviado' ? 'enviado ' + fmtDH(sf.enviadoEm) : 'não enviado'), sf && sf.status === 'enviado' ? 'ok' : '')}${tag('Devolutiva: ' + (dv ? (dv.status === 'enviada' ? 'enviada ' + fmtDH(dv.enviadaEm) : 'rascunho') : 'não iniciada'), dv && dv.status === 'enviada' ? 'ok' : 'gold')}${tag('Próxima semana: ' + (prox ? { rascunho: 'em rascunho', liberado: 'liberada', encerrado: 'encerrada' }[prox.status] : 'não preparada'), prox && prox.status !== 'rascunho' ? 'ok' : 'gold')}</div><div class="small" style="margin-top:6px">Devolutiva e liberação do próximo plano são etapas separadas.</div></div>
      <div class="sec">Plano previsto × realizado</div><div class="card">${p.pub.dias.map((di, i) => { const ts = di.tarefas.filter(t => t.estado === 'ativa' && !SEM_REGISTRO.includes(t.tipo)); const rr = regs.filter(r => di.tarefas.some(t => t.id === r.tarefaId)); const prevD = ts.reduce((s, t) => s + (+t.min || 0), 0), realD = rr.reduce((s, r) => s + (+r.tempo || 0), 0); return `<div class="pr"><div class="prh"><b>Dia ${i + 1}${di.titulo ? ' · ' + esc(di.titulo) : ''}</b><span class="small">${rr.length ? minH(realD) + ' de ' + minH(prevD) : 'sem registro · ' + minH(prevD) + ' previstos'}</span></div>${ts.map(t => { const r = regDaTarefa(t.id); return `<div class="prt"><span>${TIPOS[t.tipo]}${t.disc ? ' · ' + esc(t.disc) : ''}</span>${stReg(r ? r.status : 'sem')}</div>${r && r.pendente ? `<div class="small" style="margin:0 0 4px">Falta: ${esc(r.pendente)}</div>` : ''}` }).join('')}</div>` }).join('')}      <div class="small" style="margin-top:6px">${rel.conc} concluídas · ${plural(rel.parc, 'parcial', 'parciais')} · ${rel.and + rel.nao} não concluídas · ${rel.sem} sem registro · ${rel.canceladas} canceladas ou substituídas (não contam como não cumpridas).</div></div>
      <div class="sec">Questões e resultados</div><div class="card">${tabCond(regs)}${segTxt(somaQ(regs))}</div>
      <div class="sec">Formulário semanal</div><div class="card">${sf && sf.status === 'enviado' ? semanalTabela(sf, rel) : '<div class="wd">Ainda não enviado.</div>'}</div>
      <div class="sec">Dúvidas</div><div class="card">${DB.duvidas.filter(d => d.alunoId === a.id && (d.status === 'aberta' || d.criadaEm >= (p.pub.liberadoEm || ''))).map(d => `<button type="button" class="li" data-a="duvida" data-id="${d.id}"><div class="grow">${esc(d.assunto)}</div>${d.status === 'resolvida' ? tag('resolvida', 'ok') : aguardaMentor(d) ? tag('sem resposta', 'bad') : tag('respondida', 'blue')}</button>`).join('') || '<div class="wd">Nenhuma dúvida neste período.</div>'}</div>
      ${antes.length ? `<div class="sec">Relatórios recentes</div><div class="card">${antes.map(r => `<div class="small">${relTitulo(r)}: ${r.dados.conc} tarefas concluídas · ${minH(r.dados.realizado)} · ${r.dados.q.tot} questões${r.analise && r.analise.publicada ? ' · análise publicada' : ''}</div>`).join('')}</div>` : ''}
      <div class="sec">Devolutiva</div>
      <form class="card f" data-f="devolutiva" data-p="${p.id}">${dv && dv.status === 'enviada' ? `<div class="alerta ok">Enviada em ${fmtDH(dv.enviadaEm)}. O aluno vê esta versão. Se reenviar, a data muda.</div>` : `<div class="alerta">Rascunho montado por <b>regras fixas</b> a partir dos registros e do formulário. Não é inteligência artificial e não tira conclusões: revise, corrija e decida o que enviar.</div>`}
        ${ta('texto', dv ? dv.texto : rascunhoDevolutiva(a, p), 'style="min-height:320px;font-size:14px" required')}
        <div class="row"><button type="button" class="btn sm alt" data-a="refazerRasc" data-p="${p.id}">Refazer rascunho</button><button class="btn sm alt" name="acao" value="salvar">Salvar rascunho</button><button class="btn sm" name="acao" value="enviar">${dv && dv.status === 'enviada' ? 'Reenviar ao aluno' : 'Enviar ao aluno'}</button></div></form>
      <div class="sec">Ajuste e próxima semana</div><div class="card">${prox ? `<div class="wd">A semana ${prox.semana} já existe (${{ rascunho: 'rascunho', liberado: 'liberada', encerrado: 'encerrada' }[prox.status]}).</div><div class="row">${btn('Abrir semana ' + prox.semana, 'editarPlano', { id: prox.id }, 'sm navy')}</div>` : `<div class="wd">Cria a semana ${p.semana + 1} em rascunho. Tarefas atrasadas não entram sozinhas: você escolhe quais trazer.</div><div class="row">${btn('Preparar a semana ' + (p.semana + 1), 'prepararProx', { p: p.id })}</div>`}${p.status === 'liberado' ? `<div class="row">${btn('Encerrar a semana ' + p.semana, 'encerrar', { p: p.id }, 'sm alt')}</div>` : ''}</div>`;
  },
  relatorios(a) {
    const rels = DB.relatorios.filter(r => r.alunoId === a.id).sort((x, y) => (x.ini || '').localeCompare(y.ini || ''));
    const seg = segunda(hoje()), pIni = R.relIni || addD(seg, -7), pFim = R.relFim || addD(pIni, 6);
    return `<form class="card f" data-f="gerarPeriodo"><h4>Gerar relatório de um período</h4><div class="wd">Usa a data real de cada registro, seja qual for a semana do plano. Padrão: segunda a domingo.</div>
      <div class="g2">${fld('De', `<input type="date" name="ini" value="${pIni}" required>`)}${fld('Até', `<input type="date" name="fim" value="${pFim}" required>`)}</div>
      <div class="row">${btn('Semana passada', 'perRel', { ini: addD(seg, -7) }, 'sm alt')}${btn('Esta semana', 'perRel', { ini: seg }, 'sm alt')}<button class="btn sm">Gerar relatório</button></div>
      <div class="small">A análise é sua e só aparece para o aluno quando publicada. Cada relatório guarda a versão do edital usada na geração.</div></form>
      ${rels.length ? `<div class="sec">Relatórios guardados</div><div class="card">${rels.map(r => `<button type="button" class="li" data-a="verRel" data-id="${r.id}"><div class="grow"><div class="wt" style="font-size:14px">${relTitulo(r)} · revisão ${r.revisao}</div><div class="small">Gerado em ${fmtDH(r.geradoEm)}${r.dados.edital && r.dados.edital.versao ? ' · edital v' + r.dados.edital.versao : ''}${relDesatualizado(r) ? ' · há registros corrigidos depois disso' : ''}</div></div>${r.analise && r.analise.publicada ? tag('análise publicada', 'ok') : tag('sem análise', '')}</button>`).join('')}</div>${comparacao(a, rels.filter(r => r.dados.tipo === 'periodo'))}` : ''}`;
  },
  duvidas(a) {
    const ds = DB.duvidas.filter(d => d.alunoId === a.id).sort((x, y) => (aguardaMentor(y) - aguardaMentor(x)) || (y.criadaEm.localeCompare(x.criadaEm)));
    return `<div class="card">${ds.map(d => `<button type="button" class="li" data-a="duvida" data-id="${d.id}"><div class="grow"><div class="wt" style="font-size:14px">${esc(d.assunto)}</div><div class="small">Aberta em ${fmtDH(d.criadaEm)} · ${plural(d.msgs.length, 'mensagem', 'mensagens')}</div></div>${d.status === 'resolvida' ? tag('resolvida', 'ok') : aguardaMentor(d) ? tag('sem resposta', 'bad') : tag('respondida', 'blue')}</button>`).join('') || '<div class="wd">Nenhuma dúvida.</div>'}</div><div class="small" style="margin:4px">“Sem resposta” = dúvida aberta cuja última mensagem é do aluno.</div>`;
  }
};
function proxRevHtml(a) { return `<div class="sec">Próxima revisão de planejamento</div><form class="card f" data-f="proxRev">${fld('Data', `<input type="date" name="data" value="${esc(a.proxRevisao || '')}">`, 'Sem data, a revisão não aparece na fila de trabalho.')}<div class="row"><button class="btn sm">Salvar data</button></div></form>` }
function diagTabela(d) {
  const L = [['Concurso', d.concurso], ['Cargo', d.cargo], ['Situação', d.situacao === 'depois' ? 'Depois do edital' : 'Antes do edital'], ['Data da prova', d.dataProva ? fmtD(d.dataProva) : 'Não informada'], ['Nível', NIVEIS[d.nivel] || d.nivel], ['Histórico', d.historico], ['Disponibilidade', (d.disp || []).map((v, i) => `${DSEM_C[i]} ${v || 0}`).join(' · ') + ` min · total ${minH((d.disp || []).reduce((s, v) => s + (+v || 0), 0))}/semana`], ['Descanso', d.descanso === '' || d.descanso == null ? '—' : DSEM[d.descanso]], ['Rotina', d.rotina], ['Materiais', d.materiais], ['Disciplinas já estudadas', d.discEst], ['Dificuldades', d.difs], ['Observações', d.obs]];
  if (d.pagamento) L.push(['Pagamento preferido', (d.pagamento === 'cartao' ? 'Cartão de crédito' : 'Pix') + ' · R$ 150/mês, a confirmar']);
  return `<div class="scroll"><table class="t">${L.map(([k, v]) => `<tr><td style="width:36%">${k}</td><td>${esc(v || '—')}</td></tr>`).join('')}</table></div>`;
}
function semanalTabela(s, rel) {
  const L = [['Dias estudados (informado)', s.diasEstudo], ['Dias com registro (sistema)', rel ? rel.diasReg : '—'], ['Tempo total (informado)', s.tempoTotal ? minH(s.tempoTotal) : 'não informado'], ['Tempo registrado (sistema)', rel ? minH(rel.realizado) : '—'], ['Principais atividades', s.principais], ['Dificuldades de conteúdo', [...(s.difCont || []), s.difContTxt].filter(Boolean).join('; ')], ['Dificuldades de rotina', [...(s.difRot || []), s.difRotTxt].filter(Boolean).join('; ')], ['Carga', CARGA[s.carga] || '—'], ['Dúvidas', s.duvidas], ['Mudança de disponibilidade', s.mudDisp], ['Pedido de ajuda', s.ajuda ? 'Sim' + (s.ajudaTxt ? ': ' + s.ajudaTxt : '') : 'Não']];
  return `<div class="scroll"><table class="t">${L.map(([k, v]) => `<tr><td style="width:40%">${k}</td><td>${esc(v === '' || v == null ? '—' : v)}</td></tr>`).join('')}</table></div>`;
}

// rascunho por regras fixas: fatos, pontos a esclarecer, sugestões (sem "pior disciplina")
function rascunhoDevolutiva(a, p) {
  const r = gerarRelatorio(a, p), sf = semanalDe(p.id);
  const fatos = [`Tarefas: ${r.conc} concluídas, ${plural(r.parc, 'parcial', 'parciais')} e ${r.and + r.nao} não concluídas, de ${r.total} previstas. ${r.sem ? `${plural(r.sem, 'tarefa está', 'tarefas estão')} sem registro.` : ''}`.trim(), `Tempo registrado: ${minH(r.realizado)} de ${minH(r.previstoEstudo)} previstos em tarefas, em ${plural(r.diasReg, 'dia', 'dias')} com registro.`];
  if (r.cond.length) r.cond.forEach(c => fatos.push(`Questões ${c.cond.toLowerCase()}: ${c.tot} (${c.ac} acertos, ${c.er} erros, ${c.br} em branco), ${pctTxt(c.ac, c.tot)}.`)); else fatos.push('Nenhuma questão registrada na semana.');
  if (segFrase(r.q)) fatos.push(segFrase(r.q));
  if (sf && sf.status === 'enviado') fatos.push(`Formulário: carga ${(CARGA[sf.carga] || 'não informada').toLowerCase()}; dificuldades de rotina: ${[...(sf.difRot || []), sf.difRotTxt].filter(Boolean).map(x => String(x).trim().replace(/\.+$/, '')).join(', ') || 'nenhuma'}.`);
  const escl = [];
  if (r.semRegistro) escl.push(`${plural(r.semRegistro, 'tarefa ficou', 'tarefas ficaram')} sem registro. Você estudou e não registrou, ou não conseguiu fazer?`);
  r.pendencias.filter(x => x.includes(':')).forEach(x => escl.push('Pendência parcial: ' + x));
  if (r.cond.some(c => c.tot < 10)) escl.push('Algumas condições têm menos de 10 questões: os percentuais ainda dizem pouco.');
  if (r.duvidas.length) escl.push('Dúvidas abertas: ' + r.duvidas.join('; ') + '.');
  if (sf && sf.mudDisp) escl.push('Mudança de disponibilidade informada: ' + sf.mudDisp);
  if (!sf || sf.status !== 'enviado') escl.push('O formulário semanal ainda não foi enviado.');
  const sug = [];
  if ((sf && sf.carga === 'pesada') || (r.previstoEstudo && r.realizado < r.previstoEstudo * 0.8)) sug.push('Avaliar redução de carga ou redistribuição das tarefas (tempo registrado abaixo de 80% do previsto, ou carga informada como pesada).');
  if (r.revisoes.length) sug.push('Incluir revisão dos tópicos com respostas chutadas: ' + r.revisoes.join('; ') + '.');
  if (r.recorrentes.length) sug.push('Tópicos com erros em mais de um registro: ' + r.recorrentes.join('; ') + '. Verificar se o problema é teoria, interpretação ou atenção antes de mudar o plano.');
  const semNovas = r.cond.find(c => c.cond === 'Sem consulta · novas');
  if (!semNovas || semNovas.tot < 10) sug.push('Dados de questões novas sem consulta ainda insuficientes para comparar desempenho entre disciplinas.');
  if (!sug.length) sug.push('Sem sugestão automática. Decida com base na conversa com o aluno.');
  return `FATOS OBSERVADOS\n${fatos.map(x => '• ' + x).join('\n')}\n\nPONTOS QUE PRECISAM DE ESCLARECIMENTO\n${(escl.length ? escl : ['Nenhum ponto identificado pelas regras.']).map(x => '• ' + x).join('\n')}\n\nSUGESTÕES DE AJUSTE (para o mentor decidir)\n${sug.map(x => '• ' + x).join('\n')}`;
}

// ---------- editor de plano
function editorPlano(a, p) {
  if (!p) { R.planoEd = null; return TMA.planos(a) }
  const e = edital(a), mud = planoMudou(p);
  const over = p.dias.filter(di => limiteDia(a, di) && somaDia(di) > limiteDia(a, di));
  return `<button type="button" class="lnk" data-a="fecharEditor">‹ Todos os planos</button>
    <div class="card"><div class="tags" style="margin:0 0 6px">${tag({ rascunho: 'Rascunho', liberado: 'Liberado', encerrado: 'Encerrado' }[p.status], p.status === 'liberado' ? 'ok' : p.status === 'rascunho' ? 'gold' : '')}${p.pub ? tag('liberada: v' + p.pub.versao + ' em ' + fmtDH(p.pub.liberadoEm), 'blue') : tag('nunca liberado')}${p.status !== 'rascunho' && mud ? tag('alterações não liberadas', 'bad') : ''}</div>
      <form class="f" data-f="planoCab" data-id="${p.id}">${fld('Semana nº', num('semana', p.semana, 'min="1" required'))}${fld('Objetivo da semana', ta('objetivo', p.objetivo, 'required'))}<div class="row"><button class="btn sm alt">Salvar cabeçalho</button></div></form>
      ${!e || !e.cargoAluno ? '<div class="alerta" style="margin-top:10px">Cargo não definido: este plano é provisório.</div>' : ''}</div>
    ${p.dias.map((di, i) => { const s = somaDia(di), dp = limiteDia(a, di); return `<div class="dia"><div class="diah" style="cursor:default"><div class="ddot"><small>DIA</small>${i + 1}</div><div class="dinfo"><b>${esc(di.titulo || 'Dia ' + (i + 1))}</b><div class="small">Dia ${i + 1} · limite ${dp ? dp + ' min' : 'não definido'}${di.limite ? '' : ' (do diagnóstico)'}</div></div>${btn('Editar dia', 'diaForm', { p: p.id, d: di.id }, 'sm alt')}</div><div class="diab">
      ${di.tarefas.map((t, j) => `<div class="tar ed ${t.tipo} ${t.estado !== 'ativa' ? 'cancel' : ''}"><div class="tmin"><b>${t.min}</b>min</div>${cardTarefa(t)}<div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">${t.estado !== 'ativa' ? `<span class="st st-${t.estado}">${t.estado === 'cancelada' ? 'Cancelada' : 'Substituída'}</span>` : regDaTarefa(t.id) ? stReg(regDaTarefa(t.id).status) : ''}${tag(PRIO[t.prio], t.prio === 'alta' ? 'bad' : '')}
        <div class="row" style="margin:0;gap:4px">${j > 0 ? `<button type="button" class="btn sm alt" data-a="moverT" data-p="${p.id}" data-d="${di.id}" data-t="${t.id}" data-dir="-1" aria-label="Subir">↑</button>` : ''}${j < di.tarefas.length - 1 ? `<button type="button" class="btn sm alt" data-a="moverT" data-p="${p.id}" data-d="${di.id}" data-t="${t.id}" data-dir="1" aria-label="Descer">↓</button>` : ''}${t.estado === 'ativa' ? `<button type="button" class="btn sm alt" data-a="tarefaForm" data-p="${p.id}" data-d="${di.id}" data-t="${t.id}">Editar</button><button type="button" class="btn sm alt" data-a="removerT" data-p="${p.id}" data-d="${di.id}" data-t="${t.id}">Remover</button>` : ''}</div></div></div>`).join('')}
      <div class="soma ${dp && s > dp ? 'over' : ''}">Soma: ${s} min (inclui pausas e margem)${dp ? ` · limite do dia: ${dp} min${s > dp ? ` · passou ${s - dp} min` : s < dp ? ` · sobram ${dp - s} min` : ' · exato'}` : ' · limite do dia não definido'}</div>
      <div class="row">${btn('+ Tarefa', 'tarefaForm', { p: p.id, d: di.id }, 'sm')}${btn('Remover dia', 'removerDia', { p: p.id, d: di.id }, 'sm alt')}</div></div></div>` }).join('')}
    <div class="row">${btn('+ Adicionar dia', 'diaForm', { p: p.id }, 'alt')}</div>
    <div class="card" style="margin-top:12px"><h4>Liberação</h4>${over.length ? `<div class="alerta erro">${plural(over.length, 'dia passa', 'dias passam')} do limite de tempo: ${over.map(d => 'Dia ' + (p.dias.indexOf(d) + 1)).join(', ')}.</div>` : '<div class="alerta ok">Todos os dias cabem no limite de tempo.</div>'}
      <div class="row">${p.status !== 'encerrado' && mud ? btn(p.pub ? `Liberar versão ${p.versao + 1}` : 'Liberar ao aluno', 'liberar', { p: p.id }) : ''}${p.status === 'liberado' ? btn('Encerrar semana', 'encerrar', { p: p.id }, 'alt') : ''}${btn('Copiar como base para outra semana', 'copiarPlano', { p: p.id }, 'alt')}${!p.pub ? btn('Excluir rascunho', 'excluirPlano', { p: p.id }, 'alt') : ''}</div>
      ${!mud && p.pub ? '<div class="small" style="margin-top:6px">Sem alterações desde a última liberação.</div>' : ''}
      ${p.historico.length ? `<details style="margin-top:8px"><summary class="small">Histórico (${p.historico.length})</summary>${p.historico.map(h => `<div class="small" style="margin-top:6px"><b>v${h.versao}</b> · ${fmtDH(h.em)} · ${esc(h.mudancas)}${h.motivo ? ' · Motivo: ' + esc(h.motivo) : ''}</div>`).join('')}</details>` : ''}</div>`;
}

// ---------- relatórios
const relTitulo = r => r.dados && r.dados.tipo === 'periodo' ? `${fmtD(r.ini)} a ${fmtD(r.fim)}` : `Semana ${r.semana} do plano`;
// só correções de registros pedem nova revisão; mudança no edital NÃO: o relatório antigo mantém a versão usada
function relDesatualizado(r) { return regsDe(r.alunoId).some(x => (r.dados && r.dados.tipo === 'periodo' ? x.data >= r.ini && x.data <= r.fim : x.planoId === r.planoId) && x.atualizadoEm > r.geradoEm) }
function relatorioHtml(r, paraAluno) {
  const d = r.dados, ed = d.edital;
  if (d.tipo === 'periodo') return relPeriodoHtml(r, paraAluno);
  return `<div class="rel"><div class="marca">HAROLDO CONCURSO · MENTORIA</div><h1>Relatório semanal · ${esc(d.aluno)}</h1>
    <div class="small">${esc(d.concurso)} · cargo: ${esc(d.cargo)} · ${esc(d.plano)} (${d.diasPlano} dias) · ${d.ini ? 'registros feitos de ' + fmtD(d.ini) + ' a ' + fmtD(d.fim) : 'sem registros'}<br>Gerado em ${fmtDH(r.geradoEm)} · revisão ${r.revisao}${r.revisoes && r.revisoes.length ? ` (substitui a de ${fmtDH(r.revisoes.slice(-1)[0].geradoEm)})` : ''} · cálculo automático a partir dos registros</div>
    <h2>A. Resumo da semana</h2><table class="t"><tr><td>Datas com estudo registrado</td><td class="n">${d.diasReg} (o plano tem ${d.diasPlano} dias)</td></tr><tr><td>Tempo previsto em tarefas</td><td class="n">${minH(d.previstoEstudo)} (${minH(d.previsto)} com pausas e margem)</td></tr><tr><td>Tempo registrado</td><td class="n">${minH(d.realizado)}</td></tr><tr><td>Tarefas concluídas</td><td class="n">${d.conc} de ${d.total}</td></tr><tr><td>Parciais</td><td class="n">${d.parc}</td></tr><tr><td>Pendentes (não iniciadas ou em andamento)</td><td class="n">${d.and + d.nao}</td></tr><tr><td>Sem registro</td><td class="n">${d.sem}</td></tr><tr><td>Canceladas ou substituídas</td><td class="n">${d.canceladas}</td></tr></table>
    <div class="small">“Sem registro” não quer dizer que o aluno não estudou nem que o resultado foi zero.</div>
    <h2>B. Resultado das questões</h2><div class="small">Total ${d.q.tot}: ${linhaQ(d.q)}. Este total soma condições diferentes e serve só como volume; compare pela tabela.</div>
    ${d.cond.length ? `<table class="t"><tr><th>Condição</th><th>Total</th><th>Acertos</th><th>Erros</th><th>Branco</th><th>%</th></tr>${d.cond.map(c => `<tr><td>${esc(c.cond)}${c.tot < 10 ? ' (amostra pequena)' : ''}</td><td class="n">${c.tot}</td><td class="n">${c.ac}</td><td class="n">${c.er}</td><td class="n">${c.br}</td><td class="n">${c.tot ? String(pct(c.ac, c.tot)).replace('.', ',') + '%' : '—'}</td></tr>`).join('')}</table>` : '<div class="wd">Sem questões registradas.</div>'}
    ${segFrase(d.q) ? `<div class="small">${segFrase(d.q)}${d.q.comSeg ? ' Registro agregado: não permite saber quantos chutes acertaram.' : ''}</div>` : ''}
    <h2>C. Por disciplina e assunto</h2>${d.tabela.length ? `<div class="scroll"><table class="t"><tr><th>Disciplina</th><th>Assunto</th><th>Condição</th><th>Total</th><th>A</th><th>E</th><th>B</th><th>%</th></tr>${d.tabela.map(x => `<tr><td>${esc(x.disc)}</td><td>${esc(x.ass)}</td><td>${esc(x.cond)}</td><td class="n">${x.tot}</td><td class="n">${x.ac}</td><td class="n">${x.er}</td><td class="n">${x.br}</td><td class="n">${String(pct(x.ac, x.tot)).replace('.', ',')}%</td></tr>`).join('')}</table></div>` : '<div class="wd">Sem registro.</div>'}
    <h2>D. Evolução no edital</h2>${ed ? `<table class="t"><tr><td>Tópicos trabalhados na semana</td><td>${ed.semana.length ? esc(ed.semana.join('; ')) : 'sem registro'}</td></tr><tr><td>Revisões feitas na semana</td><td class="n">${ed.revFeitas}</td></tr><tr><td>Teoria concluída (acumulado)</td><td class="n">${ed.teoriaOk} de ${ed.n}</td></tr><tr><td>Tópicos com questões (acumulado)</td><td class="n">${ed.comQ} de ${ed.n}</td></tr><tr><td>Ainda não iniciados</td><td>${ed.naoIniciados.length ? esc(ed.naoIniciados.join('; ')) : 'nenhum'}</td></tr><tr><td>Cobertura acumulada</td><td>${esc(ed.cob)}${ed.provisorio ? ' · provisória: lista do edital não conferida' : ''}</td></tr></table>` : '<div class="wd">Sem edital cadastrado.</div>'}
    <h2>E. Dificuldades e próximas ações (dados para o mentor)</h2><table class="t"><tr><td>Erros em mais de um registro</td><td>${d.recorrentes.length ? esc(d.recorrentes.join('; ')) : 'nenhum'}</td></tr><tr><td>Dúvidas abertas</td><td>${d.duvidas.length ? esc(d.duvidas.join('; ')) : 'nenhuma'}</td></tr><tr><td>Revisões necessárias (respostas chutadas)</td><td>${d.revisoes.length ? esc(d.revisoes.join('; ')) : 'nenhuma'}</td></tr><tr><td>Pendências</td><td>${d.pendencias.length ? d.pendencias.map(esc).join('<br>') : 'nenhuma'}</td></tr></table>
    <h2>Análise do mentor</h2>${r.analise && r.analise.publicada ? `<div class="pre">${esc(r.analise.texto)}</div><div class="small">Publicada em ${fmtDH(r.analise.em)}</div>` : paraAluno ? '<div class="wd">O mentor ainda não publicou a análise desta semana.</div>' : '<div class="wd">Ainda não publicada.</div>'}</div>`;
}
function relPeriodoHtml(r, paraAluno) {
  const d = r.dados, ed = d.edital, eAtual = edital(aluno(r.alunoId));
  return `<div class="rel"><div class="marca">HAROLDO CONCURSO · MENTORIA</div><h1>Relatório · ${esc(d.aluno)}</h1>
    <div class="small">${esc(d.concurso)} · cargo: ${esc(d.cargo)} · período <b>${fmtD(d.ini)} a ${fmtD(d.fim)}</b> (${d.diasPeriodo} dias)<br>Gerado em ${fmtDH(r.geradoEm)} · revisão ${r.revisao}${r.revisoes && r.revisoes.length ? ` (substitui a de ${fmtDH(r.revisoes.slice(-1)[0].geradoEm)})` : ''} · cálculo automático pela data real dos registros</div>
    <h2>A. Resumo do período</h2><table class="t"><tr><td>Dias com estudo registrado</td><td class="n">${d.diasReg} de ${d.diasPeriodo}</td></tr><tr><td>Tempo registrado</td><td class="n">${minH(d.realizado)}</td></tr><tr><td>Registros de tarefas do plano</td><td class="n">${d.nRegs - d.avulsos}</td></tr><tr><td>· concluídas</td><td class="n">${d.conc}</td></tr><tr><td>· parciais</td><td class="n">${d.parc}</td></tr><tr><td>· não feitas ou em andamento</td><td class="n">${d.nao + d.and}</td></tr><tr><td>Questões fora do plano (registros avulsos)</td><td class="n">${d.avulsos}</td></tr>${d.planos.map(p => `<tr><td>Plano: semana ${p.semana}${p.versao ? ' (v' + p.versao + ' em ' + fmtD(d.fim) + ')' : ''}</td><td class="n">${p.conc} de ${p.total} tarefas concluídas até ${fmtD(d.fim)}</td></tr>`).join('')}</table>
    <div class="small">Conta só o que foi registrado com data dentro do período. “Sem registro” não quer dizer que o aluno não estudou nem que o resultado foi zero.</div>
    <h2>B. Resultado das questões</h2><div class="small">Total ${d.q.tot}: ${linhaQ(d.q)}. Este total soma condições diferentes e serve só como volume; compare pela tabela.</div>
    ${d.cond.length ? `<table class="t"><tr><th>Condição</th><th>Total</th><th>Acertos</th><th>Erros</th><th>Branco</th><th>%</th></tr>${d.cond.map(c => `<tr><td>${esc(c.cond)}${c.tot < 10 ? ' (amostra pequena)' : ''}</td><td class="n">${c.tot}</td><td class="n">${c.ac}</td><td class="n">${c.er}</td><td class="n">${c.br}</td><td class="n">${c.tot ? String(pct(c.ac, c.tot)).replace('.', ',') + '%' : '—'}</td></tr>`).join('')}</table>` : '<div class="wd">Sem questões registradas no período.</div>'}
    ${segFrase(d.q) ? `<div class="small">${segFrase(d.q)}${d.q.comSeg ? ' Registro agregado: não permite saber quantos chutes acertaram.' : ''}</div>` : ''}
    <h2>C. Por disciplina e assunto</h2>${d.tabela.length ? `<div class="scroll"><table class="t"><tr><th>Disciplina</th><th>Assunto</th><th>Condição</th><th>Total</th><th>A</th><th>E</th><th>B</th><th>%</th></tr>${d.tabela.map(x => `<tr><td>${esc(x.disc)}</td><td>${esc(x.ass)}</td><td>${esc(x.cond)}</td><td class="n">${x.tot}</td><td class="n">${x.ac}</td><td class="n">${x.er}</td><td class="n">${x.br}</td><td class="n">${String(pct(x.ac, x.tot)).replace('.', ',')}%</td></tr>`).join('')}</table></div>` : '<div class="wd">Sem registro.</div>'}
    <h2>D. Evolução no edital</h2>${ed ? `<div class="small"><b>Lista de tópicos vigente no período: edital v${ed.versao}${ed.lista ? ' · lista nº ' + ed.lista : ''}${ed.desde ? ', em vigor desde ' + fmtD(ed.desde.slice(0, 10)) : ''}</b>${ed.conferido ? ' (conferida)' : ' (não conferida: cobertura provisória)'}. Aulas planejadas e confirmações de teoria contadas como estavam em ${fmtD(d.fim)}.${eAtual && eAtual.versoes && ed.lista && eAtual.versoes.length > ed.lista ? ` A lista mudou depois (hoje: lista nº ${eAtual.versoes.length}, edital v${eAtual.versao}); este relatório não muda por isso.` : ''}</div>
      ${ed.mudouNoPeriodo && ed.mudouNoPeriodo.length ? `<div class="alerta">Atenção: a lista do edital mudou durante o período (${ed.mudouNoPeriodo.map(v => `lista nº ${v.n} em ${fmtD(v.desde.slice(0, 10))}${v.motivo ? ': ' + esc(v.motivo) : ''}`).join('; ')}). Os números abaixo usam a lista vigente no último dia do período.</div>` : ''}
      <table class="t"><tr><td>Tópicos trabalhados no período</td><td>${ed.semana.length ? esc(ed.semana.join('; ')) : 'sem registro'}</td></tr><tr><td>Revisões feitas no período</td><td class="n">${ed.revFeitas}</td></tr><tr><td>Teoria concluída, confirmada (acumulado)</td><td class="n">${ed.teoriaOk} de ${ed.n}</td></tr>${ed.aguardaConf ? `<tr><td>Aulas planejadas feitas, aguardando confirmação</td><td class="n">${ed.aguardaConf}</td></tr>` : ''}<tr><td>Tópicos com questões (acumulado)</td><td class="n">${ed.comQ} de ${ed.n}</td></tr><tr><td>Cobertura acumulada</td><td>${esc(ed.cob)}${ed.provisorio ? ' · provisória' : ''}</td></tr></table>
      <details open><summary class="small">Tópicos dessa versão (${ed.topicos.length})</summary><div class="scroll"><table class="t"><tr><th>Tópico</th><th>Teoria</th><th>Questões</th></tr>${ed.topicos.map(t => `<tr><td>${esc(t.disc)} · ${esc(t.nome)}</td><td>${esc(TEORIA_TXT[t.teoria] || t.teoria)}${t.aulasPrev ? ` (${t.aulasFeitas}/${t.aulasPrev} aulas)` : ''}</td><td class="n">${t.qtot ? `${t.qac}/${t.qtot}` : '—'}${t.rev ? ' · revisar' : ''}</td></tr>`).join('')}</table></div></details>` : (d.semEdital ? '<div class="wd">O edital ainda não estava cadastrado no período.</div>' : '<div class="wd">Sem edital cadastrado.</div>')}
    <h2>E. Dificuldades e próximas ações (dados para o mentor)</h2><table class="t"><tr><td>Erros em mais de um registro</td><td>${d.recorrentes.length ? esc(d.recorrentes.join('; ')) : 'nenhum'}</td></tr><tr><td>Dúvidas do período</td><td>${d.duvidas.length ? esc(d.duvidas.join('; ')) : 'nenhuma'}</td></tr><tr><td>Tópicos com resposta chutada no período</td><td>${d.revisoes.length ? esc(d.revisoes.join('; ')) : 'nenhum'}</td></tr><tr><td>Pendências</td><td>${d.pendencias.length ? d.pendencias.map(esc).join('<br>') : 'nenhuma'}</td></tr></table>
    <h2>Análise do mentor</h2>${r.analise && r.analise.publicada ? `<div class="pre">${esc(r.analise.texto)}</div><div class="small">Publicada em ${fmtDH(r.analise.em)}</div>` : paraAluno ? '<div class="wd">O mentor ainda não publicou a análise deste período.</div>' : '<div class="wd">Ainda não publicada.</div>'}</div>`;
}
function comparacao(a, rels) {
  if (rels.length < 1) return '';
  const linhas = rels.map(r => { const sn = r.dados.cond.find(c => c.cond === 'Sem consulta · novas') || { tot: 0, ac: 0 }; return { r, sn } });
  const maxQ = Math.max(1, ...rels.map(r => r.dados.q.tot)), maxT = Math.max(1, ...rels.map(r => r.dados.realizado));
  return `<div class="sec">Evolução entre períodos</div><div class="card"><div class="scroll"><table class="t"><tr><th>Período</th><th>Questões (todas)</th><th>Sem consulta · novas</th><th>Tempo</th><th>Teoria concluída</th></tr>${linhas.map(({ r, sn }) => `<tr><td>${r.dados.tipo === 'periodo' ? fmtDC(r.ini) + '–' + fmtDC(r.fim) : 'Sem. ' + r.semana}</td><td>${r.dados.q.tot}<div class="bar"><i style="width:${r.dados.q.tot / maxQ * 100}%"></i></div></td><td>${sn.tot ? pctTxt(sn.ac, sn.tot) : 'sem registro'}${sn.tot && sn.tot < 10 ? ' · amostra pequena' : ''}</td><td>${minH(r.dados.realizado)}<div class="bar"><i style="width:${r.dados.realizado / maxT * 100}%"></i></div></td><td>${r.dados.edital ? `${r.dados.edital.teoriaOk}/${r.dados.edital.n}` : '—'}</td></tr>`).join('')}</table></div>
    <div class="small" style="margin-top:6px">Só a coluna “sem consulta · novas” é comparável entre semanas, e ainda assim depende da dificuldade das baterias. Questões repetidas ou com consulta não contam como melhora. Se a lista do edital mudou, a cobertura muda junto.</div></div>`;
}

// ---------- acesso dos alunos à mentoria (só o mentor)
const pausado = id => { const p = Nuvem.part.find(x => x.user_id === id); return !!p && !p.ativo };
function acessoHtml() {
  const ps = Nuvem.part;
  return `<div class="alerta info">Aqui você libera ou pausa o acesso de cada aluno à mentoria. <br><b>Como o aluno entra:</b> ao incluir, você recebe um link de convite para mandar pelo WhatsApp; o aluno abre e cria a própria senha. Quem já é aluno da Turma entra com o mesmo e-mail e senha de lá. Esqueceu a senha? Toque em “Link de senha”.<br>Pausar não apaga nada: os dados continuam guardados.</div>
    <div class="row" style="margin:0 0 10px">${btn('+ Incluir aluno pelo e-mail', 'novoAluno')}</div>
    <div class="card">${ps.length ? ps.map(p => { const a = aluno(p.user_id); return `<div class="li"><div class="grow"><div class="wt" style="font-size:14px">${esc((a && a.nome) || p.nome || 'Aluno')}</div><div class="small">Incluído em ${fmtDH(p.criado_em)} · ${p.ativo ? 'acesso liberado' : 'acesso pausado'}</div></div><div class="tbtns-col">${btn('Link de senha', 'linkSenha', { id: p.user_id }, 'sm alt')}${p.ativo ? btn('Pausar', 'acesso', { id: p.user_id, on: '0' }, 'sm alt') : btn('Reativar', 'acesso', { id: p.user_id, on: '1' }, 'sm')}</div></div>` }).join('') : '<div class="wd">Nenhum aluno incluído ainda.</div>'}</div>
    <div class="small" style="margin:8px 4px">Acesso de mentor = administradores da Turma. Cada aluno só enxerga os próprios dados; isso é conferido pelo servidor, não por esta tela.</div>`;
}

// ---------- importar diagnóstico (arquivo do formulário diagnostico-mentoria.html)
// Formato versionado: { formato: 'mentoria-hc-diagnostico', versao: 1, geradoEm, aluno: { nome, email, whatsapp }, diag: { ... } }
const FORMATO_DIAG = 'mentoria-hc-diagnostico';
function lerPacoteDiag(txt) {
  txt = String(txt || ''); let p = null;
  const i = txt.indexOf('{"formato"') >= 0 ? txt.indexOf('{"formato"') : txt.trim().startsWith('{') ? txt.indexOf('{') : -1;
  if (i >= 0) for (let j = txt.lastIndexOf('}'); j > i && !p; j = txt.lastIndexOf('}', j - 1)) { try { p = JSON.parse(txt.slice(i, j + 1)) } catch (e) { } }
  if (!p) p = textoParaPacote(txt);
  if (!p || p.formato !== FORMATO_DIAG) throw new Error('Este conteúdo não é um diagnóstico da mentoria.');
  if (p.versao !== 1) throw new Error('Versão do formulário desconhecida (' + p.versao + '). Atualize a página.');
  const d = p.diag || {}, disp = Array.isArray(d.disp) ? d.disp.slice(0, 7).map(Number) : [];
  if (disp.length !== 7 || disp.some(x => !Number.isFinite(x) || x < 0 || x > 960)) throw new Error('A disponibilidade por dia está incompleta ou inválida.');
  const txtc = (v, n = 4000) => String(v == null ? '' : v).slice(0, n);
  const diag = { concurso: txtc(d.concurso, 200), cargo: txtc(d.cargo, 200), situacao: d.situacao === 'depois' ? 'depois' : 'antes', dataProva: /^\d{4}-\d{2}-\d{2}$/.test(d.dataProva || '') ? d.dataProva : '', nivel: NIVEIS[d.nivel] ? d.nivel : '', historico: txtc(d.historico), disp, descanso: Number.isInteger(+d.descanso) && +d.descanso >= 0 && +d.descanso <= 6 && d.descanso !== '' ? +d.descanso : '', rotina: txtc(d.rotina), materiais: txtc(d.materiais), discEst: txtc(d.discEst), difs: txtc(d.difs), obs: txtc(d.obs) };
  if (p.pagamento && ['pix', 'cartao'].includes(p.pagamento.preferencia)) diag.pagamento = p.pagamento.preferencia;
  return { aluno: { nome: txtc(p.aluno && p.aluno.nome, 120), email: txtc(p.aluno && p.aluno.email, 200).toLowerCase(), whatsapp: txtc(p.aluno && p.aluno.whatsapp, 30) }, geradoEm: txtc(p.geradoEm, 40), diag };
}
// Lê a mensagem formatada do WhatsApp (linhas "• Rótulo: valor")
function textoParaPacote(txt) {
  const t = String(txt || '').replace(/\r/g, '');
  if (!/diagn[óo]stico/i.test(t) || !/•\s*Concurso\s*:/i.test(t)) throw new Error('Não reconheci a mensagem. Cole a mensagem inteira do diagnóstico, do título até o fim, ou use o arquivo .json.');
  const campos = {};
  for (const ln of t.split('\n')) {
    const m = ln.match(/^\s*[•·\-*]\s*([^:]{2,40}?)\s*:\s*(.*)$/); if (!m) continue;
    const k = m[1].replace(/[*_]/g, '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); campos[k] = m[2].replace(/^\*|\*$/g, '').trim();
  }
  const g = k => campos[k] || '';
  const dias = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
  let descanso = ''; const disp = dias.map((n, i) => { const v = g(n); if (/descanso/i.test(v)) { descanso = i; return 0 } const mm = v.match(/\((\d+)\s*min\)/) || v.match(/^(\d+)\s*min/); return mm ? +mm[1] : 0 });
  if (!dias.some(n => n in campos)) throw new Error('A mensagem não tem os minutos por dia. Cole a mensagem inteira.');
  const niv = { 'iniciante': 'iniciante', 'intermediario': 'intermediario', 'avancado': 'avancado' }[g('nivel').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')] || '';
  const dp = g('data da prova').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const pref = /cart/i.test(g('preferencia')) ? 'cartao' : /pix/i.test(g('preferencia')) ? 'pix' : '';
  const em = t.match(/em (\d{2})\/(\d{2})\/(\d{4}),? (\d{2}):(\d{2}) · v1/); const geradoEm = em ? new Date(+em[3], em[2] - 1, +em[1], +em[4], +em[5]).toISOString() : '';
  const cargo = g('cargo');
  return { formato: FORMATO_DIAG, versao: 1, geradoEm, aluno: { nome: g('nome'), email: g('e-mail') || g('email'), whatsapp: g('whatsapp') },
    diag: { concurso: g('concurso'), cargo: /^n[ãa]o definido$/i.test(cargo) ? '' : cargo, situacao: /publicado/i.test(g('situacao')) ? 'depois' : 'antes', dataProva: dp ? `${dp[3]}-${dp[2]}-${dp[1]}` : '', nivel: niv, historico: g('provas e estudos'), disp, descanso, rotina: g('rotina'), materiais: g('materiais'), discEst: g('ja estudou'), difs: g('dificuldades'), obs: g('observacoes') },
    pagamento: pref ? { preferencia: pref, valorMensal: 150 } : null };
}
let PAC_DIAG = null;
function folhaImpDiag() {
  const a = aluno(R.mAluno); PAC_DIAG = null;
  sheet(`<h2>Importar diagnóstico</h2><div class="small">Para <b>${esc(a.nome)}</b>. Cole a mensagem que o aluno mandou no WhatsApp (inteira, do título até o fim) ou escolha o arquivo .json. Você confere antes de gravar.</div>
    <div class="f"><label>Arquivo do aluno</label><input type="file" id="impArq" accept=".json,application/json,text/plain"><label>Ou cole a mensagem</label><textarea id="impTxt" style="min-height:110px;font-size:12px" placeholder="Cole aqui a mensagem do diagnóstico"></textarea>
    <div class="row end"><button type="button" class="btn" id="impVer">Conferir</button></div></div><div id="impPrev"></div>`);
  $('impVer').onclick = async () => {
    const box = $('impPrev'); let txt = $('impTxt').value; const f = $('impArq').files[0];
    try { if (f) { if (f.size > 200000) throw new Error('Arquivo grande demais para um diagnóstico.'); txt = await f.text() } PAC_DIAG = lerPacoteDiag(txt) } catch (e) { box.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`; return }
    const p = PAC_DIAG, d = p.diag, falta = [!d.concurso && 'concurso', !d.nivel && 'nível', !d.disp.some(x => x > 0) && 'disponibilidade', d.descanso === '' && 'dia de descanso'].filter(Boolean);
    const nomeDif = p.aluno.nome && p.aluno.nome.trim().toLowerCase() !== String(a.nome || '').trim().toLowerCase();
    box.innerHTML = `<div class="sec">Confira</div><div class="card"><div class="small">Preenchido por <b>${esc(p.aluno.nome || '—')}</b> · ${esc(p.aluno.email || 'sem e-mail')}${p.aluno.whatsapp ? ' · ' + esc(p.aluno.whatsapp) : ''}${p.geradoEm ? ' · em ' + fmtDH(p.geradoEm) : ''}</div>
      ${nomeDif ? `<div class="alerta">O nome no arquivo (${esc(p.aluno.nome)}) é diferente do aluno aberto (${esc(a.nome)}). Confira se é a pessoa certa.</div>` : ''}${falta.length ? `<div class="alerta">Faltou no arquivo: ${esc(falta.join(', '))}. Você pode gravar e completar depois com o aluno.</div>` : ''}
      ${diagTabela(d)}${a.diag && (a.diag.status === 'enviado' || a.diag.status === 'analisado') ? '<div class="alerta">Este aluno já tem diagnóstico. O atual fica guardado no histórico e é substituído por este.</div>' : ''}
      <div class="row end"><button type="button" class="btn" id="impGravar">Gravar no perfil de ${esc(a.nome)}</button></div></div>`;
    $('impGravar').onclick = () => {
      const ant = clone(a.diag || {}), antH = clone(a.diagHist || []);
      if (ant.status === 'enviado' || ant.status === 'analisado') a.diagHist = [...antH, { ...ant, substituidoEm: agora() }];
      a.diag = { ...p.diag, status: 'enviado', enviadoEm: p.geradoEm && !isNaN(new Date(p.geradoEm)) ? p.geradoEm : agora(), origem: 'arquivo', importadoEm: agora() };
      if (!salvar()) { a.diag = ant; a.diagHist = antH; return toast('Não foi possível gravar.', true) }
      fechar(); toast('Diagnóstico gravado no perfil. Agora escreva a avaliação inicial.'); render();
    };
  };
}
