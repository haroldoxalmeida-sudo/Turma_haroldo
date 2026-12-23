// =====================================================================
// Ações, formulários e inicialização
// =====================================================================
const lerForm = f => { const o = {}; new FormData(f).forEach((v, k) => { if (k in o) o[k] = [].concat(o[k], v); else o[k] = v }); return o };
const arr = v => v == null ? [] : [].concat(v);
const plano = id => DB.planos.find(p => p.id === id);
function achaTarefa(p, did, tid) { const di = p.dias.find(d => d.id === did); return { di, t: di && di.tarefas.find(t => t.id === tid) } }
function gravar(msgOk) { const ok = salvar(); if (ok && msgOk) toast(msgOk); render(); return ok }
function erroForm(f, msg) { let e = f.querySelector('.err'); if (!e) { e = document.createElement('div'); e.className = 'err'; e.setAttribute('role', 'alert'); f.appendChild(e) } e.textContent = msg; e.scrollIntoView({ block: 'nearest' }) }
const discsDe = a => { const e = edital(a); return [...new Set([...(e ? e.topicos.filter(t => t.ativo).map(t => t.disc) : []), ...DB.materiais.map(m => m.disc)])].filter(Boolean) };
const opsTopicos = (a, v) => { const e = edital(a); return { '': 'Sem tópico do edital', ...(e ? Object.fromEntries(e.topicos.filter(t => t.ativo || t.id === v).map(t => [t.id, `${t.disc} · ${nomeTop(t)}${t.ativo ? '' : ' (removido)'}`])) : {}) } };

// ---------- PDF (pdf.js do cdnjs, carregado só quando precisa)
async function pdfjs() {
  if (window.pdfjsLib) return window.pdfjsLib;
  await new Promise((ok, erro) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'; s.onload = ok; s.onerror = () => erro(new Error('Não foi possível carregar o leitor de PDF (sem internet?).')); document.head.appendChild(s) });
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  return window.pdfjsLib;
}
async function verPdf(id, nome, de, ate) {
  sheet(`<h2>${esc(nome || 'PDF')}</h2>${de ? `<div class="alerta info" style="margin:6px 0">📖 Parte de hoje: <b>páginas ${de} a ${ate}</b>. ${lnk('Ver a aula inteira', 'lerPag', { id, n: nome })}</div>` : ''}<div class="small" id="pdfSt">Abrindo o arquivo…</div><div id="pdfPg"></div>`);
  try {
    const blob = await Arq.get(id);
    const lib = await pdfjs(), doc = await lib.getDocument({ data: await blob.arrayBuffer() }).promise, box = $('pdfPg'); if (!box) return;
    const i0 = Math.max(1, +de || 1), i1 = Math.min(doc.numPages, +ate || doc.numPages);
    $('pdfSt').textContent = de ? `Mostrando ${i1 - i0 + 1} de ${doc.numPages} páginas` : plural(doc.numPages, 'página', 'páginas');
    const w = Math.min(box.clientWidth || 600, 900);
    for (let i = i0; i <= i1 && $('pdfPg'); i++) { const pg = await doc.getPage(i), v = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: w / v.width * 1.5 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; c.style.width = '100%'; c.style.border = '1px solid #ddd'; c.style.marginTop = '8px'; box.appendChild(c); await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise }
  } catch (e) { const s = $('pdfSt'); if (s) { s.className = 'alerta erro'; s.textContent = e.message || 'Não foi possível abrir o PDF.' } }
}
async function extrairTexto(id) {
  const blob = await Arq.get(id);
  const lib = await pdfjs(), doc = await lib.getDocument({ data: await blob.arrayBuffer() }).promise; let txt = '';
  for (let i = 1; i <= doc.numPages; i++) { const c = await (await doc.getPage(i)).getTextContent(); txt += c.items.map(x => x.str).join(' ').replace(/\s+/g, ' ') + '\n\n' }
  return { txt: txt.trim(), pags: doc.numPages };
}
// guardarPdf(file, pasta): ver 6-nuvem.js

// ---------- formulários (abertura)
const F = {
  diag() {
    const a = aluno(R.alunoId), d = a.diag || {};
    if (d.status === 'enviado' || d.status === 'analisado') return sheet(`<h2>Seu diagnóstico</h2><div class="small">Enviado em ${fmtDH(d.enviadoEm)}. Para mudanças, use “Informar mudança na rotina”: o mentor analisa antes de mexer no plano.</div>${diagTabela(d)}<div class="row">${btn('Informar mudança na rotina', 'mudanca')}</div>`);
    sheet(`<h2>Diagnóstico inicial</h2><div class="small">Campos com * são obrigatórios para enviar. Você pode salvar um rascunho e continuar depois.</div>
      <form class="f" data-f="diag">${fld('Nome *', inp('nome', a.nome, 'required autocomplete="name"'))}${fld('Concurso pretendido *', inp('concurso', d.concurso))}${fld('Cargo pretendido', inp('cargo', d.cargo, 'placeholder="Se ainda não sabe, escreva “indefinido”"'))}
      <div class="g2">${fld('Situação', sel('situacao', { antes: 'Antes do edital', depois: 'Edital publicado' }, d.situacao || 'antes'))}${fld('Data da prova', `<input type="date" name="dataProva" value="${esc(d.dataProva || '')}">`, 'Só se for conhecida.')}</div>
      ${fld('Nível de preparação *', sel('nivel', { '': 'Escolha', ...NIVEIS }, d.nivel))}${fld('Histórico de estudos e provas', ta('historico', d.historico))}
      <label>Minutos disponíveis por dia *</label><div class="g7">${DSEM_C.map((n, i) => `<div><label for="f_disp${i}">${n}</label><input id="f_disp${i}" name="disp${i}" type="number" inputmode="numeric" min="0" max="960" step="5" value="${(d.disp || [])[i] ?? ''}"></div>`).join('')}</div><div class="hint">Inclua pausas. Ex.: 3 horas = 180.</div>
      ${fld('Dia de descanso *', sel('descanso', { '': 'Escolha', ...Object.fromEntries(DSEM.map((n, i) => [i, n])) }, d.descanso))}
      ${fld('Rotina de trabalho e outras obrigações', ta('rotina', d.rotina))}${fld('Materiais disponíveis', ta('materiais', d.materiais))}${fld('Disciplinas já estudadas', ta('discEst', d.discEst))}${fld('Principais dificuldades', ta('difs', d.difs))}${fld('Observações para o mentor', ta('obs', d.obs))}
      <div class="row end"><button class="btn alt" name="acao" value="rascunho">Salvar rascunho</button><button class="btn" name="acao" value="enviar">Enviar ao mentor</button></div></form>`);
  },
  mudanca() {
    const a = aluno(R.alunoId);
    sheet(`<h2>Informar mudança na rotina</h2><div class="small">Isso cria uma pendência para o mentor. O plano já liberado não muda sozinho.</div><form class="f" data-f="mudanca">${fld('O que mudou? *', ta('texto', '', 'required'))}
      <label class="chips" style="margin-top:12px"><label><input type="checkbox" name="temDisp" id="f_temDisp">A minha disponibilidade por dia mudou</label></label>
      <div class="g7">${DSEM_C.map((n, i) => `<div><label for="f_nd${i}">${n}</label><input id="f_nd${i}" name="nd${i}" type="number" min="0" max="960" step="5" value="${a.diag.disp[i] ?? 0}"></div>`).join('')}</div>
      <div class="row end"><button class="btn">Enviar ao mentor</button></div></form>`);
  },
  registrar(ds) {
    const p = plano(ds.p), a = aluno(p.alunoId), x = tarefaPub(p, ds.t); if (!x) return toast('Tarefa não encontrada no plano liberado.', true);
    formRegistro(a, regDaTarefa(ds.t), { p, t: x.t, dia: x.dia });
  },
  editarReg(ds) { const r = DB.registros.find(x => x.id === ds.id), a = aluno(r.alunoId); const p = plano(r.planoId), x = p && tarefaPub(p, r.tarefaId); formRegistro(a, r, x ? { p, t: x.t, dia: x.dia } : null) },
  regAvulso() { formRegistro(aluno(R.alunoId), null, null) },
  semanal(ds) {
    const p = plano(ds.p), a = aluno(p.alunoId), s = semanalDe(p.id), rel = gerarRelatorio(a, p);
    if (s && s.status === 'enviado') return sheet(`<h2>Formulário da semana ${p.semana}</h2><div class="small">Enviado em ${fmtDH(s.enviadoEm)}.</div>${semanalTabela(s, rel)}`);
    const conc = p.pub.dias.flatMap(d => d.tarefas.filter(t => (regDaTarefa(t.id) || {}).status === 'concluida').map(t => `${TIPOS[t.tipo]} ${t.disc ? 'de ' + t.disc : ''}${t.assunto ? ' (' + t.assunto + ')' : ''}`));
    const v = s || { diasEstudo: rel.diasReg, tempoTotal: rel.realizado, principais: conc.slice(0, 6).join('; '), difCont: [], difRot: [], carga: '', ajuda: false };
    sheet(`<h2>Formulário semanal · Semana ${p.semana}</h2><div class="alerta info">Dos seus registros: ${plural(rel.diasReg, 'dia', 'dias')} com estudo, ${minH(rel.realizado)}, ${plural(rel.conc, "tarefa concluída", "tarefas concluídas")}, ${plural(rel.q.tot, "questão", "questões")}. Já preenchemos abaixo; corrija se estudou sem registrar.</div>
      <form class="f" data-f="semanal" data-p="${p.id}"><div class="g2">${fld('Dias efetivamente estudados *', num('diasEstudo', v.diasEstudo, 'max="7" required'))}${fld('Tempo total (min)', num('tempoTotal', v.tempoTotal, 'max="6000"'))}</div>
      ${fld('Principais atividades concluídas', ta('principais', v.principais))}
      <label>Dificuldades de conteúdo</label>${chks('difCont', DIF_CONT, v.difCont)}${fld('Explique, se quiser', inp('difContTxt', v.difContTxt))}
      <label>Dificuldades de rotina</label>${chks('difRot', DIF_ROT, v.difRot)}${fld('Explique, se quiser', inp('difRotTxt', v.difRotTxt))}
      ${fld('A carga da semana foi *', sel('carga', { '': 'Escolha', ...CARGA }, v.carga))}${fld('Dúvidas', ta('duvidas', v.duvidas))}${fld('Mudanças na disponibilidade', ta('mudDisp', v.mudDisp, 'placeholder="Ex.: na próxima semana só terei 2 horas na quarta"'))}
      <label class="chips" style="margin-top:12px"><label><input type="checkbox" name="ajuda" ${v.ajuda ? 'checked' : ''}>Quero ajuda do mentor</label></label>${fld('Sobre o quê?', inp('ajudaTxt', v.ajudaTxt))}
      <div class="row end"><button class="btn alt" name="acao" value="rascunho">Salvar rascunho</button><button class="btn" name="acao" value="enviar">Enviar ao mentor</button></div></form>`);
  },
  novaDuvida(ds) {
    const a = aluno(R.alunoId), p = planoVigente(a.id);
    const ts = p ? p.pub.dias.flatMap((d, i) => d.tarefas.filter(t => t.estado === 'ativa' && !SEM_REGISTRO.includes(t.tipo)).map(t => [t.id, `Dia ${i + 1} · ${TIPOS[t.tipo]} · ${t.disc} ${t.assunto ? '(' + t.assunto + ')' : ''}`])) : [];
    sheet(`<h2>Nova dúvida</h2><form class="f" data-f="novaDuvida">${fld('Assunto *', inp('assunto', '', 'required maxlength="120"'))}${fld('Tarefa relacionada', sel('tarefaId', { '': 'Nenhuma', ...Object.fromEntries(ts) }, ds.t || ''))}${fld('Mensagem *', ta('texto', '', 'required'))}<div class="small">A mensagem vai para o mentor. Você vê a resposta aqui mesmo, em “Fale com o mentor”.</div><div class="row end"><button class="btn">Registrar dúvida</button></div></form>`);
  },
  duvida(ds) {
    const d = DB.duvidas.find(x => x.id === ds.id), a = aluno(d.alunoId), eu = R.papel === 'mentor' ? 'mentor' : 'aluno';
    const t = d.tarefaId && DB.planos.map(p => tarefaPub(p, d.tarefaId)).find(Boolean);
    sheet(`<h2>${esc(d.assunto)}</h2><div class="small">Aluno: ${esc(a.nome)} · aberta em ${fmtDH(d.criadaEm)} · ${d.status === 'aberta' ? 'aberta' : 'resolvida'}${t ? ` · tarefa: ${TIPOS[t.t.tipo]} ${esc(t.t.disc)} (Dia ${diaDaTarefa(DB.planos.find(pl => diaDaTarefa(pl, t.t.id)), t.t.id) || '?'})` : ''}${d.topicoId && topico(a, d.topicoId) ? ' · edital: ' + esc(nomeTop(topico(a, d.topicoId))) : ''}</div>
      ${d.msgs.map(m => `<div class="msg ${m.autor}">${esc(m.texto)}<small>${m.autor === 'mentor' ? 'Mentor' : esc(a.nome)} · ${fmtDH(m.em)}</small></div>`).join('')}
      <form class="f" data-f="msgDuvida" data-id="${d.id}">${fld(eu === 'mentor' ? 'Responder ao aluno' : 'Nova mensagem', ta('texto', '', 'required'))}<div class="row end">${d.status === 'aberta' ? `<button type="button" class="btn alt" data-a="statusDuv" data-id="${d.id}" data-s="resolvida">Marcar como resolvida</button>` : `<button type="button" class="btn alt" data-a="statusDuv" data-id="${d.id}" data-s="aberta">Reabrir</button>`}<button class="btn">Enviar mensagem</button></div></form>`);
  },
  // ----- mentor
  novoAluno() { sheet(`<h2>Incluir aluno na mentoria</h2><div class="small">Se o aluno ainda não tem conta, a página cria um <b>link de convite</b> para você mandar pelo WhatsApp: ele abre o link e cria a própria senha. Se ele já é aluno da Turma, entra com o mesmo e-mail e senha de lá.</div><form class="f" data-f="novoAluno">${fld('Nome do aluno *', inp('nome', '', 'required maxlength="120"'))}${fld('E-mail do aluno *', '<input type="email" name="email" required autocomplete="off">')}${fld('WhatsApp do aluno', '<input name="whats" inputmode="tel" placeholder="(65) 99999-9999">', 'Opcional: abre a conversa dele direto no WhatsApp.')}${fld('Concurso', inp('concurso'))}${fld('Cargo', inp('cargo'))}<div class="row end"><button class="btn">Incluir e gerar convite</button></div></form>`) },
  novoPlano() {
    const a = aluno(R.mAluno), ult = planosDe(a.id).slice(-1)[0];
    const bases = DB.planos.map(p => [p.id, `Semana ${p.semana} de ${aluno(p.alunoId).nome}${p.alunoId === a.id ? '' : ' (outro aluno)'}`]);
    sheet(`<h2>Criar semana</h2><form class="f" data-f="novoPlano"><div class="g2">${fld('Semana nº *', num('semana', ult ? ult.semana + 1 : 1, 'min="1" required'))}${fld('Quantos dias *', num('ndias', 6, 'min="1" max="7" required'))}</div><div class="hint">Os dias ficam numerados (Dia 1, Dia 2…), sem data. Limite de tempo por dia: ${padraoDia(a) ? padraoDia(a) + ' min (do diagnóstico)' : 'não informado'}, ajustável em cada dia.</div>
      ${fld('Objetivo da semana', ta('objetivo'))}${fld('Ponto de partida', sel('base', { '': 'Em branco', ...Object.fromEntries(bases) }, ''), 'Copiar cria tarefas novas e independentes. Registros não são copiados.')}<div class="row end"><button class="btn">Criar rascunho</button></div></form>`);
  },
  diaForm(ds) {
    const p = plano(ds.p), di = ds.d && p.dias.find(d => d.id === ds.d), a = aluno(p.alunoId);
    sheet(`<h2>${di ? 'Editar Dia ' + nDia(p.dias, di) : 'Adicionar Dia ' + (p.dias.length + 1)}</h2><form class="f" data-f="dia" data-p="${p.id}" data-d="${di ? di.id : ''}">${fld('Limite de tempo do dia (min)', num('limite', di && di.limite ? di.limite : '', 'max="960" step="5" placeholder="' + (padraoDia(a) || '') + '"'), 'Vazio = usar a disponibilidade do diagnóstico (' + (padraoDia(a) ? padraoDia(a) + ' min' : 'não informada') + ').')}${fld('Título', inp('titulo', di ? di.titulo : '', 'placeholder="Ex.: Constitucional e Português"'))}<div class="row end"><button class="btn">Salvar dia</button></div></form>`);
  },
  tarefaForm(ds) {
    const p = plano(ds.p), di = p.dias.find(d => d.id === ds.d), t = ds.t ? di.tarefas.find(x => x.id === ds.t) : null, a = aluno(p.alunoId), v = t || { tipo: 'teoria', min: 30, prio: 'media' };
    const r = t && regDaTarefa(t.id);
    sheet(`<h2>${t ? 'Editar tarefa' : 'Nova tarefa'}</h2>${r ? '<div class="alerta">Esta tarefa já tem registro do aluno. O registro continua ligado a ela e guarda a disciplina e o tópico do momento em que foi feito.</div>' : ''}
      <form class="f" data-f="tarefa" data-p="${p.id}" data-d="${di.id}" data-t="${t ? t.id : ''}"><div class="g2">${fld('Tipo *', sel('tipo', TIPOS, v.tipo))}${fld('Duração (min) *', num('min', v.min, 'min="5" max="600" step="5" required'))}</div>
      ${fld('Disciplina', `<input name="disc" list="dlDisc" value="${esc(v.disc || '')}"><datalist id="dlDisc">${discsDe(a).map(d => `<option value="${esc(d)}">`).join('')}</datalist>`)}${fld('Assunto', inp('assunto', v.assunto))}
      ${fld('Tópico do edital', sel('topicoId', opsTopicos(a, v.topicoId), v.topicoId))}${fld('Material', sel('matId', { '': 'Nenhum', ...Object.fromEntries(DB.materiais.map(m => [m.id, m.titulo + (m.url || m.arqId || m.cards ? '' : ' (sem arquivo)')])) }, v.matId))}
      ${fld('Instruções', ta('instr', v.instr))}<div class="g2">${fld('Módulos da aula', inp('modulos', (v.modulos || []).join(', '), 'placeholder="Ex.: 01, 02"'), 'Só os flashcards destes módulos entram na revisão.')}${fld('Questões (números)', inp('numeros', (v.numeros || []).join(', '), 'placeholder="Ex.: 1, 2, 22"'), 'Vazio = todas as questões da aula.')}</div><div class="g2">${fld('Quantidade de questões', num('qtdQ', v.qtdQ || '', 'max="500"'))}${fld('Prioridade', sel('prio', PRIO, v.prio))}</div>
      <div class="row end"><button class="btn">Salvar tarefa</button></div></form>`);
  },
  editalForm() {
    const a = aluno(R.papel === 'mentor' ? R.mAluno : R.alunoId), e = edital(a) || { cargos: [], versao: 1 };
    sheet(`<h2>${edital(a) ? 'Dados do edital' : 'Cadastrar edital'}</h2><div class="small">Não invente datas, bancas ou disciplinas: deixe em branco o que não estiver confirmado.</div><form class="f" data-f="edital">${fld('Órgão *', inp('orgao', e.orgao, 'required'))}${fld('Concurso *', inp('concurso', e.concurso || a.diag.concurso, 'required'))}${fld('Edital de referência', inp('ref', e.ref, 'placeholder="Número e ano do edital"'))}
      ${fld('Cargos que o edital abrange', ta('cargos', e.cargos.join('\n'), 'placeholder="Um por linha"'))}${fld('Cargo do aluno', inp('cargoAluno', e.cargoAluno, 'placeholder="Deve ser um dos cargos acima; vazio = não definido"'))}
      <div class="g2">${fld('Banca', inp('banca', e.banca))}${fld('Data da prova (confirmada)', `<input type="date" name="dataProva" value="${esc(e.dataProva || '')}">`)}</div>
      ${fld('Link oficial', `<input name="link" type="url" value="${esc(e.link || '')}" placeholder="https://">`)}${fld('Descrição do link', inp('linkDesc', e.linkDesc))}${fld('Situação do concurso', ta('situacao', e.situacao))}${fld('Data da última conferência', `<input type="date" name="conf" value="${esc(e.conferidoSituacaoEm || hoje())}">`)}
      ${edital(a) ? '' : fld('PDF do edital', '<input type="file" name="arq" accept="application/pdf,.pdf">', 'Fica no armazenamento protegido da mentoria.')}<div class="row end"><button class="btn">Salvar</button></div></form>`);
  },
  anexarEdital() { sheet(`<h2>Anexar PDF do edital</h2><div class="small">O arquivo fica no armazenamento protegido da mentoria (só o aluno e o mentor abrem). Os registros e a lista de tópicos são preservados.</div><form class="f" data-f="anexo">${fld('Arquivo PDF *', '<input type="file" name="arq" accept="application/pdf,.pdf" required>')}<div class="row end"><button class="btn">Anexar</button></div></form>`) },
  retificacao() { sheet(`<h2>Incluir retificação</h2><div class="small">Os registros anteriores são preservados. A lista de tópicos volta para conferência e a cobertura é recalculada sobre a versão vigente.</div><form class="f" data-f="retificacao">${fld('Descrição *', inp('desc', '', 'required placeholder="Ex.: Retificação nº 2, altera o conteúdo de Informática"'))}${fld('PDF da retificação', '<input type="file" name="arq" accept="application/pdf,.pdf">')}<div class="row end"><button class="btn">Incluir</button></div></form>`) },
  topicos() {
    const a = aluno(R.mAluno), e = edital(a), txt = topicosTexto(e);
    sheet(`<h2>Conteúdo do edital</h2><div class="small">Formato: <b># Disciplina</b>, depois <b>- Tópico</b> e, recuado, <b>  - Subtópico</b>. O código entre chaves {…} mantém o vínculo com tarefas e registros: se você renomear um item mantendo o código, ele conta como “alterado”.</div>
      ${e.arq ? `<div class="row">${btn('Extrair texto do PDF para consulta', 'extrair', { id: e.arq.id }, 'sm alt')}</div><div id="extraido"></div>` : '<div class="alerta info">Sem PDF anexado: cadastre a lista manualmente.</div>'}
      <form class="f" data-f="topicos">${fld('Lista de tópicos', ta('lista', txt, 'style="min-height:300px;font-family:ui-monospace,monospace;font-size:13px"'))}${fld('Origem da lista', inp('origem', e.conteudo.origem))}
      <label class="chips" style="margin-top:12px"><label><input type="checkbox" name="conferido" ${e.conteudo.conferido ? 'checked' : ''}>Conferi a lista com o conteúdo programático oficial</label></label><div class="row end"><button class="btn">Salvar lista</button></div></form>`);
  },
  matForm(ds) {
    const m = ds.id ? material(ds.id) : { tipo: 'aula' };
    sheet(`<h2>${ds.id ? 'Editar material' : 'Cadastrar material'}</h2><div class="small">Informe só o que você tem. Não descreva páginas ou quantidades que não conferiu.</div><form class="f" data-f="material" data-id="${ds.id || ''}">${fld('Título *', inp('titulo', m.titulo, 'required'))}<div class="g2">${fld('Concurso', inp('concurso', m.concurso))}${fld('Cargo', inp('cargo', m.cargo))}</div><div class="g2">${fld('Disciplina *', inp('disc', m.disc, 'required'))}${fld('Assunto', inp('assunto', m.assunto))}</div>
      ${fld('Tipo', sel('tipo', TIPOS_MAT, m.tipo))}${fld('Endereço de acesso', `<input name="url" type="url" value="${esc(m.url || '')}" placeholder="https://">`)}${fld('Ou anexar PDF', '<input type="file" name="arq" accept="application/pdf,.pdf">', m.arqId ? 'Já existe um arquivo: anexar outro substitui.' : 'Fica no armazenamento protegido da mentoria.')}
      <div class="g2">${fld('Versão', inp('versao', m.versao))}${fld('Data de atualização', `<input type="date" name="atualizadoEm" value="${esc(m.atualizadoEm || '')}">`)}</div>${fld('Observações', ta('obs', m.obs))}<div class="row end"><button class="btn">Salvar</button></div></form>`);
  }
};

function formRegistro(a, r, ctx) {
  const t = ctx && ctx.t, temQ = r && r.q && r.q.tot ? true : t ? COM_QUESTOES.includes(t.tipo) : true, q = (r && r.q) || { consulta: 'com', origem: 'novas' }, seg = q.seg || {};
  const avulso = !t;
  sheet(`<h2>${avulso ? 'Registrar questões' : r ? 'Corrigir registro' : 'Registrar estudo'}</h2>${t ? `<div class="small">${TIPOS[t.tipo]} · ${esc(t.disc)}${t.assunto ? ' · ' + esc(t.assunto) : ''} · Semana ${ctx.p.semana} · Dia ${nDia(ctx.p.pub.dias, ctx.dia)} · previsto ${t.min} min${t.qtdQ ? ' · ' + t.qtdQ + ' questões' : ''}</div>` : '<div class="small">Para questões feitas fora das tarefas do plano.</div>'}
    <form class="f" data-f="registro" data-id="${r ? r.id : ''}" data-p="${ctx ? ctx.p.id : ''}" data-t="${t ? t.id : ''}" data-al="${a.id}" novalidate>
    ${avulso ? `<div class="g2">${fld('Data *', `<input type="date" name="data" value="${r ? r.data : hoje()}" max="${hoje()}" required>`)}${fld('Disciplina *', `<input name="disc" list="dlD2" value="${esc(r ? r.disc : '')}" required><datalist id="dlD2">${discsDe(a).map(d => `<option value="${esc(d)}">`).join('')}</datalist>`)}</div>${fld('Tópico do edital', sel('topicoId', opsTopicos(a, r && r.topicoId), r && r.topicoId))}` : ''}
    <div class="g2">${avulso ? '<input type="hidden" name="status" value="concluida">' : fld('Situação *', sel('status', STATUS_REG, r ? r.status : 'concluida'))}${fld('Tempo estudado (min)', num('tempo', r ? r.tempo : (t ? t.min : ''), 'max="600"'))}</div>
    <div id="boxPend" ${r && r.status === 'parcial' ? '' : 'class="hidden"'}>${fld('O que ficou pendente?', inp('pendente', r && r.pendente))}</div>
    <fieldset id="boxQ" ${temQ ? '' : 'class="hidden"'}><label class="flbl" style="font-size:14px;color:var(--navy)">Questões</label>
      <div class="g4">${fld('Total', num('tot', q.tot ?? (t && t.qtdQ ? '' : '')))}${fld('Acertos', num('ac', q.ac))}${fld('Erros', num('er', q.er))}${fld('Em branco', num('br', q.br))}</div><div class="hint">Total = acertos + erros + em branco.</div>
      <div class="g2">${fld('Resolução', sel('consulta', { com: 'Com consulta', sem: 'Sem consulta' }, q.consulta))}${fld('Questões', sel('origem', { novas: 'Novas', repetidas: 'Repetidas' }, q.origem))}</div>
      <div class="g2">${fld('Tempo só das questões (min)', num('tempoQ', q.tempoQ || ''))}${fld('Fonte ou material', inp('fonte', r ? r.fonte : (t && material(t.matId) ? material(t.matId).titulo : '')))}</div>
      <label>Segurança das respostas (opcional)</label><div class="g4" style="grid-template-columns:repeat(3,1fr)">${fld('Sabia', num('sabia', seg.sabia))}${fld('Dúvida', num('duvida', seg.duvida))}${fld('Chutei', num('chute', seg.chute))}</div><div class="hint">É separado do resultado: um acerto por chute continua sendo acerto, mas o tópico entra para revisão.</div></fieldset>
    ${t && !COM_QUESTOES.includes(t.tipo) ? `<label class="chips" style="margin-top:10px"><label><input type="checkbox" id="f_temQ" ${temQ ? 'checked' : ''}>Também fiz questões nesta tarefa</label></label>` : ''}
    ${fld('Dúvidas e observações', ta('obs', r && r.obs))}<label class="chips" style="margin-top:8px"><label><input type="checkbox" name="virarDuvida">Enviar a observação como dúvida ao mentor</label></label>
    <div class="row end">${r ? `<button type="button" class="btn alt" data-a="apagarReg" data-id="${r.id}">Apagar registro</button>` : ''}<button class="btn">${r ? 'Salvar correção' : 'Salvar registro'}</button></div></form>`, s => {
    const st = s.querySelector('[name=status]'); if (st && st.tagName === 'SELECT') st.onchange = () => $('boxPend').classList.toggle('hidden', st.value !== 'parcial');
    const tq = $('f_temQ'); if (tq) tq.onchange = () => $('boxQ').classList.toggle('hidden', !tq.checked);
  });
}

function topicosTexto(e) {
  let out = '', ld = null, lt = null;
  e.topicos.filter(t => t.ativo).forEach(t => { if (t.disc !== ld) { out += (out ? '\n' : '') + '# ' + t.disc + '\n'; ld = t.disc; lt = null } if (t.sub) { if (t.top !== lt) { out += '- ' + t.top + '\n'; lt = t.top } out += '  - ' + t.sub + ' {' + t.id + '}\n' } else { out += '- ' + t.top + ' {' + t.id + '}\n'; lt = t.top } });
  return out;
}
function lerTopicos(txt) {
  const itens = [], erros = []; let disc = '', top = '', pendTop = null;
  const fechaTop = () => { if (pendTop) { itens.push(pendTop); pendTop = null } };
  txt.split('\n').forEach((l, i) => {
    if (!l.trim()) return;
    const id = (l.match(/\{([\w-]+)\}\s*$/) || [])[1] || '', s = l.replace(/\{[\w-]+\}\s*$/, '').trimEnd();
    if (/^#\s*/.test(s)) { fechaTop(); disc = s.replace(/^#\s*/, '').trim(); top = ''; return }
    if (/^\s{2,}-\s*/.test(s)) { if (!top) return erros.push(`Linha ${i + 1}: subtópico sem tópico.`); pendTop = null; itens.push({ id, disc, top, sub: s.replace(/^\s+-\s*/, '').trim() }); return }
    if (/^-\s*/.test(s)) { fechaTop(); if (!disc) return erros.push(`Linha ${i + 1}: tópico sem disciplina (comece com # Disciplina).`); top = s.replace(/^-\s*/, '').trim(); pendTop = { id, disc, top, sub: '' }; return }
    erros.push(`Linha ${i + 1}: não entendi “${s.trim().slice(0, 40)}”. Use #, - ou recuo com -.`);
  });
  fechaTop();
  return { itens: itens.filter(x => x.top), erros };
}

// ---------- envios de formulário
const FS = {
  diag(f, v, acao) {
    const a = aluno(R.alunoId), disp = DSEM.map((_, i) => v['disp' + i] === '' ? 0 : Number(v['disp' + i]));
    if (disp.some(x => !Number.isFinite(x) || x < 0 || x > 960)) return erroForm(f, 'A disponibilidade precisa ficar entre 0 e 960 minutos por dia.');
    const d = { ...a.diag, concurso: v.concurso.trim(), cargo: v.cargo.trim(), situacao: v.situacao, dataProva: v.dataProva, nivel: v.nivel, historico: v.historico, disp, descanso: v.descanso === '' ? '' : Number(v.descanso), rotina: v.rotina, materiais: v.materiais, discEst: v.discEst, difs: v.difs, obs: v.obs };
    if (acao === 'enviar') {
      const falta = [!v.nome.trim() && 'nome', !d.concurso && 'concurso', !d.nivel && 'nível', !disp.some(x => x > 0) && 'disponibilidade', d.descanso === '' && 'dia de descanso'].filter(Boolean);
      if (falta.length) return erroForm(f, 'Para enviar, preencha: ' + falta.join(', ') + '. Ou salve como rascunho.');
      if (d.descanso !== '' && disp[d.descanso] > 0) return erroForm(f, `Você marcou ${DSEM[d.descanso]} como descanso, mas informou ${disp[d.descanso]} minutos nesse dia.`);
      d.status = 'enviado'; d.enviadoEm = agora();
    } else { d.status = 'rascunho'; d.rascunhoEm = agora() }
    const antes = clone(a); a.nome = v.nome.trim() || a.nome; a.diag = d;
    if (!salvar()) { Object.assign(a, antes); return erroForm(f, 'Não foi possível gravar. Nada foi alterado.') }
    fechar(); toast(acao === 'enviar' ? 'Diagnóstico enviado. Fica aguardando a análise do mentor.' : 'Rascunho salvo.'); render();
  },
  mudanca(f, v) {
    const disp = $('f_temDisp').checked ? DSEM.map((_, i) => Number(v['nd' + i] || 0)) : null;
    if (!v.texto.trim()) return erroForm(f, 'Descreva o que mudou.');
    if (disp && disp.some(x => !Number.isFinite(x) || x < 0 || x > 960)) return erroForm(f, 'Minutos entre 0 e 960.');
    DB.mudancas.push({ id: uid('mu'), alunoId: R.alunoId, texto: v.texto.trim(), disp, em: agora(), status: 'pendente', resposta: '' });
    if (salvar()) { fechar(); toast('Mudança registrada. O mentor vai analisar; seu plano atual não foi alterado.'); render() } else { DB.mudancas.pop(); erroForm(f, 'Não foi possível gravar.') }
  },
  registro(f, v) {
    const a = aluno(f.dataset.al), r0 = f.dataset.id && DB.registros.find(x => x.id === f.dataset.id), p = f.dataset.p && plano(f.dataset.p);
    const x = p && tarefaPub(p, f.dataset.t), t = x && x.t;
    const temQ = !$('boxQ').classList.contains('hidden');
    const tempo = v.tempo === '' ? 0 : Number(v.tempo);
    if (!Number.isInteger(tempo) || tempo < 0 || tempo > 600) return erroForm(f, 'O tempo precisa ser um número inteiro de 0 a 600 minutos.');
    let q = null;
    if (temQ && (v.tot !== '' || v.ac !== '' || v.er !== '' || v.br !== '')) {
      q = { tot: n2(v.tot), ac: n2(v.ac), er: n2(v.er), br: n2(v.br), consulta: v.consulta, origem: v.origem, tempoQ: n2(v.tempoQ), seg: (v.sabia !== '' || v.duvida !== '' || v.chute !== '') ? { sabia: n2(v.sabia), duvida: n2(v.duvida), chute: n2(v.chute) } : null };
      const er = validarQ(q); if (er) return erroForm(f, er);
      if (q.tempoQ && q.tempoQ > tempo && tempo) return erroForm(f, 'O tempo das questões não pode ser maior que o tempo total estudado.');
      if (q.tot === 0) q = null;
    }
    if (!t) { if (!v.data || v.data > hoje()) return erroForm(f, 'Informe uma data até hoje.'); if (!v.disc.trim()) return erroForm(f, 'Informe a disciplina.'); if (!q) return erroForm(f, 'Informe as questões (total, acertos, erros e em branco).') }
    if (v.status === 'parcial' && !String(v.pendente || '').trim()) return erroForm(f, 'Conte o que ficou pendente na conclusão parcial.');
    if (v.virarDuvida && !String(v.obs || '').trim()) return erroForm(f, 'Escreva a dúvida no campo de observações.');
    const base = r0 ? clone(r0) : { id: uid('r'), alunoId: a.id, planoId: p ? p.id : ((planoVigente(a.id) || {}).id || ''), tarefaId: t ? t.id : '', tipo: t ? t.tipo : 'questoes', disc: t ? t.disc : '', topicoId: t ? t.topicoId : '', matId: t ? t.matId : '', criadoEm: agora(), correcoes: 0, avulso: !t, data: x ? hoje() : v.data };
    const novo = { ...base, status: v.status || 'concluida', tempo, pendente: v.status === 'parcial' ? v.pendente.trim() : '', q, fonte: v.fonte || '', obs: v.obs || '', atualizadoEm: agora() };
    if (!t) { novo.data = v.data; novo.disc = v.disc.trim(); novo.topicoId = v.topicoId || '' }
    if (r0) novo.correcoes = (r0.correcoes || 0) + 1;
    const idx = r0 ? DB.registros.indexOf(r0) : -1; if (idx >= 0) DB.registros[idx] = novo; else DB.registros.push(novo);
    let dv = null; if (v.virarDuvida) { dv = { id: uid('dv'), alunoId: a.id, assunto: (t ? `${TIPOS[t.tipo]} · ${t.disc}` : novo.disc) + (t && t.assunto ? ' (' + t.assunto + ')' : ''), tarefaId: t ? t.id : '', topicoId: novo.topicoId, status: 'aberta', criadaEm: agora(), msgs: [{ autor: 'aluno', texto: v.obs.trim(), em: agora() }] }; DB.duvidas.push(dv) }
    if (!salvar()) { if (idx >= 0) DB.registros[idx] = r0; else DB.registros.pop(); if (dv) DB.duvidas.pop(); return erroForm(f, 'Não foi possível gravar. O registro não foi salvo.') }
    if (R.estudo && t && !r0) { const di = plano(R.estudo.p)?.pub.dias.find(x => x.id === R.estudo.d), bl = di ? blocosDia(di) : []; if (bl[R.estudo.i] && bl[R.estudo.i].id === t.id) R.estudo.i++; if (R.timer && R.timer.tid === t.id) R.timer = null }
    fechar(); toast(r0 ? 'Registro corrigido.' : 'Registro salvo.' + (dv ? ' Dúvida registrada para o mentor.' : '') + (R.estudo && !r0 ? ' Próximo passo!' : '')); render(); if (R.estudo) scrollTo(0, 0);
  },
  semanal(f, v, acao) {
    const p = plano(f.dataset.p), s0 = semanalDe(p.id);
    const dias = Number(v.diasEstudo), tempo = v.tempoTotal === '' ? 0 : Number(v.tempoTotal);
    if (acao === 'enviar') { if (!Number.isInteger(dias) || dias < 0 || dias > 7) return erroForm(f, 'Dias estudados: de 0 a 7.'); if (!v.carga) return erroForm(f, 'Diga se a carga foi leve, adequada ou pesada.') }
    if (!Number.isInteger(tempo) || tempo < 0) return erroForm(f, 'O tempo total precisa ser um número inteiro, sem negativo.');
    const s = { id: s0 ? s0.id : uid('sf'), alunoId: p.alunoId, planoId: p.id, status: acao === 'enviar' ? 'enviado' : 'rascunho', enviadoEm: acao === 'enviar' ? agora() : '', rascunhoEm: agora(), diasEstudo: v.diasEstudo === '' ? '' : dias, tempoTotal: tempo, principais: v.principais, difCont: arr(v.difCont), difContTxt: v.difContTxt, difRot: arr(v.difRot), difRotTxt: v.difRotTxt, carga: v.carga, duvidas: v.duvidas, mudDisp: v.mudDisp, ajuda: !!v.ajuda, ajudaTxt: v.ajudaTxt };
    const i = s0 ? DB.semanais.indexOf(s0) : -1; if (i >= 0) DB.semanais[i] = s; else DB.semanais.push(s);
    let mu = null; if (acao === 'enviar' && v.mudDisp.trim()) { mu = { id: uid('mu'), alunoId: p.alunoId, texto: 'Pelo formulário semanal: ' + v.mudDisp.trim(), disp: null, em: agora(), status: 'pendente', resposta: '' }; DB.mudancas.push(mu) }
    if (!salvar()) { if (i >= 0) DB.semanais[i] = s0; else DB.semanais.pop(); if (mu) DB.mudancas.pop(); return erroForm(f, 'Não foi possível gravar.') }
    fechar(); toast(acao === 'enviar' ? 'Formulário enviado. O mentor recebeu uma pendência de análise.' : 'Rascunho salvo.'); render();
  },
  novaDuvida(f, v) {
    if (!v.assunto.trim() || !v.texto.trim()) return erroForm(f, 'Preencha o assunto e a mensagem.');
    const a = aluno(R.alunoId), p = planoVigente(a.id), x = v.tarefaId && p && tarefaPub(p, v.tarefaId);
    DB.duvidas.push({ id: uid('dv'), alunoId: a.id, assunto: v.assunto.trim(), tarefaId: v.tarefaId || '', topicoId: x ? x.t.topicoId : '', status: 'aberta', criadaEm: agora(), msgs: [{ autor: 'aluno', texto: v.texto.trim(), em: agora() }] });
    if (salvar()) { fechar(); toast('Dúvida enviada ao mentor.'); render() } else { DB.duvidas.pop(); erroForm(f, 'Não foi possível gravar.') }
  },
  msgDuvida(f, v) {
    const d = DB.duvidas.find(x => x.id === f.dataset.id); if (!v.texto.trim()) return erroForm(f, 'Escreva a mensagem.');
    const m = { autor: R.papel === 'mentor' ? 'mentor' : 'aluno', texto: v.texto.trim(), em: agora() }; d.msgs.push(m); const st = d.status; if (m.autor === 'aluno') d.status = 'aberta';
    if (salvar()) { toast('Mensagem enviada.'); F.duvida({ id: d.id }); render() } else { d.msgs.pop(); d.status = st; erroForm(f, 'Não foi possível gravar.') }
  },
  aval(f, v) { const a = aluno(R.mAluno), ant = [clone(a.aval), a.diag.status]; a.aval = { texto: v.texto.trim(), em: agora() }; if (a.diag.status === 'enviado') a.diag.status = 'analisado'; if (!v.texto.trim()) { [a.aval, a.diag.status] = ant; return erroForm(f, 'Escreva a avaliação.') } if (!gravar('Avaliação salva.')) [a.aval, a.diag.status] = ant },
  mudResp(f, v) { const m = DB.mudancas.find(x => x.id === f.dataset.id), a = aluno(m.alunoId), ant = clone(m), antD = clone(a.diag.disp); m.resposta = v.resposta.trim(); m.status = 'analisada'; if (v.aplicar && m.disp) a.diag.disp = m.disp.slice(); if (!gravar('Mudança analisada.' + (v.aplicar ? ' Disponibilidade atualizada; o plano liberado continua igual.' : ''))) { Object.assign(m, ant); a.diag.disp = antD } },
  proxRev(f, v) { const a = aluno(R.mAluno), ant = a.proxRevisao; a.proxRevisao = v.data; if (!gravar('Data salva.')) a.proxRevisao = ant },
  async novoAluno(f, v) {
    const email = String(v.email || '').trim().toLowerCase(), nome = String(v.nome || '').trim();
    if (!nome) return erroForm(f, 'Informe o nome.'); if (!email) return erroForm(f, 'Informe o e-mail.');
    const bt = f.querySelector('button'); bt.disabled = true; bt.textContent = 'Aguarde…';
    try {
      const r = await chamarConvite({ acao: 'convidar', email, nome, whatsapp: v.whats || '' });
      if (aluno(r.user_id)) { bt.disabled = false; bt.textContent = 'Incluir e gerar convite'; return erroForm(f, 'Este aluno já está na mentoria. Para liberar de novo ou gerar link de senha, use a aba “Acesso”.') }
      const up = await sb.from('mentoria_alunos').upsert({ user_id: r.user_id, nome: r.nome || nome, ativo: true }, { onConflict: 'user_id' });
      if (up.error) throw up.error;
      const pa = await sb.from('mentoria_alunos').select('user_id,nome,ativo,criado_em').order('criado_em'); if (!pa.error) Nuvem.part = pa.data || [];
      const a = { id: r.user_id, nome, criadoEm: agora(), editalId: '', proxRevisao: '', aval: null, diag: { status: 'pendente', concurso: v.concurso.trim(), cargo: v.cargo.trim(), situacao: 'antes', disp: [0, 0, 0, 0, 0, 0, 0], descanso: '' } };
      DB.alunos.push(a); salvar(); R.mAluno = null; R.mAba = 'dados'; render();
      if (r.existe) sheet(`<h2>Aluno incluído</h2><div class="alerta ok"><b>${esc(nome)}</b> já tinha conta na Turma com ${esc(email)}. Ele entra na mentoria com o <b>mesmo e-mail e a mesma senha</b> que já usa.</div><div class="small">Se ele não lembrar a senha, gere um link de nova senha e mande pelo WhatsApp.</div><div class="row">${btn('Gerar link de nova senha', 'linkSenha', { id: r.user_id })}${btn('Fechar', 'fechar', {}, 'alt')}</div>`);
      else folhaLink(nome, v.whats || r.whatsapp, linkConvite(r.token, 'invite'), 'invite');
    } catch (e) { bt.disabled = false; bt.textContent = 'Incluir e gerar convite'; erroForm(f, 'Não foi possível incluir: ' + (e.message || e)) }
  },


  novoPlano(f, v) {
    const a = aluno(R.mAluno), sem = Number(v.semana), nd = Math.min(7, Math.max(1, Number(v.ndias) || 6));
    if (!Number.isInteger(sem) || sem < 1) return erroForm(f, 'Semana inválida.');
    if (planosDe(a.id).some(p => p.semana === sem)) return erroForm(f, `Este aluno já tem a semana ${sem}.`);
    const base = v.base && plano(v.base);
    const mesmoEdital = base && edital(aluno(base.alunoId)) === edital(a);
    const dias = Array.from({ length: nd }, (_, i) => { const bd = base && base.dias[i]; return { id: uid('d'), titulo: bd ? bd.titulo : '', limite: bd && bd.limite ? bd.limite : '', tarefas: bd ? bd.tarefas.filter(t => t.estado === 'ativa').map(t => ({ ...clone(t), id: uid('t'), topicoId: mesmoEdital ? t.topicoId : '' })) : [] } });
    const p = { id: uid('pl'), alunoId: a.id, semana: sem, objetivo: v.objetivo.trim(), status: 'rascunho', versao: 0, liberadoEm: '', historico: [], dias, pub: null, origem: base ? { de: base.id, em: agora(), motivo: 'Copiado da semana ' + base.semana + ' de ' + aluno(base.alunoId).nome } : null };
    DB.planos.push(p);
    if (salvar()) { fechar(); R.planoEd = p.id; toast('Rascunho criado.' + (base && !mesmoEdital ? ' Os vínculos com o edital não foram copiados (outro edital).' : '')); render() } else { DB.planos.pop(); erroForm(f, 'Não foi possível gravar.') }
  },
  planoCab(f, v) {
    const p = plano(f.dataset.id), ant = clone(p), sem = Number(v.semana);
    if (planosDe(p.alunoId).some(x => x.id !== p.id && x.semana === sem)) return erroForm(f, `Já existe a semana ${sem}.`);
    if (!v.objetivo.trim()) return erroForm(f, 'Registre o objetivo da semana.');
    p.semana = sem; p.objetivo = v.objetivo.trim();
    if (!gravar('Cabeçalho salvo.')) Object.assign(p, ant);
  },
  dia(f, v) {
    const p = plano(f.dataset.p), ant = clone(p.dias);
    const lim = v.limite === '' ? '' : Number(v.limite);
    if (lim !== '' && (!Number.isInteger(lim) || lim < 0 || lim > 960)) return erroForm(f, 'O limite precisa ser um número inteiro de 0 a 960 minutos.');
    if (f.dataset.d) { const di = p.dias.find(d => d.id === f.dataset.d); di.titulo = v.titulo.trim(); di.limite = lim }
    else p.dias.push({ id: uid('d'), titulo: v.titulo.trim(), limite: lim, tarefas: [] });
    if (salvar()) { fechar(); toast('Dia salvo.'); render() } else { p.dias = ant; erroForm(f, 'Não foi possível gravar.') }
  },
  tarefa(f, v) {
    const p = plano(f.dataset.p), di = p.dias.find(d => d.id === f.dataset.d), ant = clone(di.tarefas);
    const min = Number(v.min), qtd = v.qtdQ === '' ? 0 : Number(v.qtdQ);
    if (!Number.isInteger(min) || min < 5 || min > 600) return erroForm(f, 'Duração entre 5 e 600 minutos.');
    if (!Number.isInteger(qtd) || qtd < 0) return erroForm(f, 'Quantidade de questões inválida.');
    const lista = s => String(s || '').split(/[\s,;]+/).filter(Boolean);
    const modulos = lista(v.modulos).map(x => /^\d$/.test(x) ? '0' + x : x), numeros = lista(v.numeros).map(Number);
    if (numeros.some(n => !Number.isInteger(n) || n < 1)) return erroForm(f, 'Questões: use só números separados por vírgula.');
    const dados = { tipo: v.tipo, min, disc: v.disc.trim(), assunto: v.assunto.trim(), topicoId: v.topicoId, matId: v.matId, instr: v.instr.trim(), qtdQ: qtd, prio: v.prio, modulos, numeros };
    if (!SEM_REGISTRO.includes(v.tipo) && v.tipo !== 'acompanhamento' && !dados.disc) return erroForm(f, 'Informe a disciplina.');
    if (f.dataset.t) Object.assign(di.tarefas.find(t => t.id === f.dataset.t), dados); else di.tarefas.push({ ...novaTarefa(v.tipo, min), ...dados });
    const s = somaDia(di), dp = limiteDia(aluno(p.alunoId), di);
    if (salvar()) { fechar(); toast(dp && s > dp ? `Tarefa salva. Atenção: o dia soma ${s} min e o limite do dia é ${dp}.` : 'Tarefa salva.', dp && s > dp); render() } else { di.tarefas = ant; erroForm(f, 'Não foi possível gravar.') }
  },
  substituir(f, v) {
    const p = plano(f.dataset.p), { di, t } = achaTarefa(p, f.dataset.d, f.dataset.t), ant = clone(di.tarefas);
    if (!v.motivo.trim()) return erroForm(f, 'Informe o motivo.');
    t.estado = v.modo; t.motivo = v.motivo.trim();
    let nova = null; if (v.modo === 'substituida') { nova = { ...clone(t), id: uid('t'), estado: 'ativa', motivo: '', substituidaPor: '' }; t.substituidaPor = nova.id; di.tarefas.splice(di.tarefas.indexOf(t) + 1, 0, nova) }
    if (!salvar()) { di.tarefas = ant; return erroForm(f, 'Não foi possível gravar.') }
    fechar(); render(); if (nova) F.tarefaForm({ p: p.id, d: di.id, t: nova.id }); toast(nova ? 'Tarefa marcada como substituída. Edite a nova tarefa.' : 'Tarefa cancelada. Não conta como não cumprida.');
  },
  liberar(f, v) {
    const p = plano(f.dataset.p), a = aluno(p.alunoId), over = p.dias.filter(di => limiteDia(a, di) && somaDia(di) > limiteDia(a, di));
    if (!p.dias.length || !p.dias.some(d => d.tarefas.some(t => t.estado === 'ativa'))) return erroForm(f, 'O plano não tem tarefas.');
    if (p.pub && !v.motivo.trim()) return erroForm(f, 'Informe o motivo do ajuste.');
    if (!v.mudancas.trim()) return erroForm(f, 'Descreva as alterações.');
    if (over.length && !v.aceito) return erroForm(f, 'Há dias acima do limite de tempo. Ajuste ou confirme que quer liberar assim.');
    const ant = clone(p); p.versao = (p.pub ? p.pub.versao : 0) + 1; p.status = 'liberado'; p.liberadoEm = agora();
    p.versoesPub = [...versoesPub(p).map(clone), { versao: p.versao, em: p.liberadoEm, dias: clone(p.dias) }];
    p.pub = clone({ objetivo: p.objetivo, dias: p.dias, versao: p.versao, liberadoEm: p.liberadoEm });
    p.historico.push({ versao: p.versao, em: p.liberadoEm, mudancas: v.mudancas.trim(), motivo: v.motivo.trim() });
    if (salvar()) { fechar(); toast(`Versão ${p.versao} liberada ao aluno.`); render() } else { Object.assign(p, ant); erroForm(f, 'Não foi possível gravar. O plano não foi liberado.') }
  },
  proxSemana(f, v) {
    const p = plano(f.dataset.p), a = aluno(p.alunoId);
    if (!v.motivo.trim()) return erroForm(f, 'Registre o motivo do ajuste (fica no histórico).');
    const trazer = arr(v.trazer), copiar = v.base === 'copiar';
    const dias = p.pub.dias.map(di => ({ id: uid('d'), titulo: copiar ? di.titulo : '', limite: di.limite || '', tarefas: copiar ? di.tarefas.filter(t => t.estado === 'ativa').map(t => ({ ...clone(t), id: uid('t') })) : [] }));
    const pend = p.pub.dias.flatMap(di => di.tarefas.filter(t => trazer.includes(t.id)).map(t => { const r = regDaTarefa(t.id); return { ...clone(t), id: uid('t'), estado: 'ativa', instr: `[Trazida da semana ${p.semana}${r && r.pendente ? ': ' + r.pendente : ''}] ${t.instr || ''}`.trim() } }));
    if (pend.length && dias[0]) dias[0].tarefas.push(...pend);
    const np = { id: uid('pl'), alunoId: a.id, semana: p.semana + 1, objetivo: v.objetivo.trim(), status: 'rascunho', versao: 0, liberadoEm: '', historico: [], dias, pub: null, origem: { de: p.id, em: agora(), motivo: v.motivo.trim() } };
    DB.planos.push(np);
    if (salvar()) { fechar(); R.mSub = 'planos'; R.planoEd = np.id; toast(`Semana ${np.semana} criada em rascunho.${pend.length ? ' As tarefas trazidas estão no Dia 1: redistribua.' : ''}`); render() } else { DB.planos.pop(); erroForm(f, 'Não foi possível gravar.') }
  },
  copiar(f, v) {
    const p = plano(f.dataset.p), dest = aluno(v.aluno), sem = Math.max(0, ...planosDe(dest.id).map(x => x.semana)) + 1;
    const mesmo = edital(dest) === edital(aluno(p.alunoId));
    const np = { id: uid('pl'), alunoId: dest.id, semana: sem, objetivo: p.objetivo, status: 'rascunho', versao: 0, liberadoEm: '', historico: [], pub: null, origem: { de: p.id, em: agora(), motivo: `Copiado da semana ${p.semana} de ${aluno(p.alunoId).nome}` }, dias: p.dias.map(di => ({ id: uid('d'), titulo: di.titulo, limite: dest === aluno(p.alunoId) ? di.limite || '' : '', tarefas: di.tarefas.filter(t => t.estado === 'ativa').map(t => ({ ...clone(t), id: uid('t'), topicoId: mesmo ? t.topicoId : '' })) })) };
    DB.planos.push(np);
    if (salvar()) { fechar(); R.mAluno = dest.id; R.mSub = 'planos'; R.planoEd = np.id; toast('Cópia criada em rascunho. É independente do original.' + (mesmo ? '' : ' Vínculos com o edital não copiados.')); render() } else { DB.planos.pop(); erroForm(f, 'Não foi possível gravar.') }
  },
  devolutiva(f, v, acao) {
    const p = plano(f.dataset.p), d0 = devolutivaDe(p.id); if (!v.texto.trim()) return erroForm(f, 'A devolutiva está vazia.');
    const d = { id: d0 ? d0.id : uid('dv'), alunoId: p.alunoId, planoId: p.id, texto: v.texto.trim(), status: acao === 'enviar' ? 'enviada' : (d0 && d0.status === 'enviada' ? 'enviada' : 'rascunho'), enviadaEm: acao === 'enviar' ? agora() : (d0 ? d0.enviadaEm : ''), editadaEm: agora() };
    if (acao !== 'enviar' && d0 && d0.status === 'enviada') d.texto = d0.texto, d.pendente = v.texto.trim();
    const i = d0 ? DB.devolutivas.indexOf(d0) : -1; if (i >= 0) DB.devolutivas[i] = d; else DB.devolutivas.push(d);
    if (!salvar()) { if (i >= 0) DB.devolutivas[i] = d0; else DB.devolutivas.pop(); return erroForm(f, 'Não foi possível gravar.') }
    toast(acao === 'enviar' ? 'Devolutiva enviada (fica visível na área do aluno). O plano da próxima semana é uma etapa separada.' : 'Rascunho salvo.'); render();
  },
  edital(f, v) {
    const a = aluno(R.papel === 'mentor' ? R.mAluno : R.alunoId); let e = edital(a), novo = !e;
    if (v.link && !/^https:\/\//i.test(v.link)) return erroForm(f, 'O link oficial precisa começar com https://');
    const cargos = v.cargos.split('\n').map(s => s.trim()).filter(Boolean);
    if (v.cargoAluno.trim() && cargos.length && !cargos.includes(v.cargoAluno.trim())) return erroForm(f, 'O cargo do aluno precisa ser um dos cargos do edital (ou fique em branco).');
    const ant = e ? clone(e) : null;
    if (!e) { e = { id: uid('ed'), alunoId: a.id, versao: 1, incluidoEm: agora(), arq: null, retificacoes: [], topicos: [], conteudo: { conferido: false, conferidoEm: '', origem: 'Lista ainda não cadastrada.' }, historico: [] }; DB.editais.push(e); a.editalId = e.id }
    Object.assign(e, { orgao: v.orgao.trim(), concurso: v.concurso.trim(), ref: v.ref.trim(), cargos, cargoAluno: v.cargoAluno.trim(), banca: v.banca.trim(), dataProva: v.dataProva, link: v.link.trim(), linkDesc: v.linkDesc.trim(), situacao: v.situacao.trim(), conferidoSituacaoEm: v.conf });
    e.historico.push({ em: agora(), txt: novo ? 'Edital cadastrado.' : 'Dados do edital atualizados.' });
    const file = f.querySelector('[name=arq]') && f.querySelector('[name=arq]').files[0];
    const fim = () => { if (salvar()) { fechar(); toast('Edital salvo.'); render() } else { if (novo) { DB.editais.pop(); a.editalId = '' } else Object.assign(e, ant); erroForm(f, 'Não foi possível gravar.') } };
    if (file) guardarPdf(file, a.id).then(arq => { e.arq = arq; e.historico.push({ em: agora(), txt: 'PDF anexado: ' + arq.nome }); fim() }).catch(er => erroForm(f, er.message || 'Não foi possível guardar o PDF.')); else fim();
  },
  anexo(f) {
    const a = aluno(R.papel === 'mentor' ? R.mAluno : R.alunoId), e = edital(a), file = f.querySelector('[name=arq]').files[0];
    if (!file) return erroForm(f, 'Escolha um arquivo PDF.');
    guardarPdf(file, a.id).then(arq => { const ant = e.arq; e.arq = arq; e.historico.push({ em: agora(), txt: (ant ? 'PDF substituído por ' : 'PDF anexado: ') + arq.nome + (R.papel === 'mentor' ? ' (mentor)' : ' (aluno)') }); if (ant) { e.conteudo.conferido = false; e.retPendente = true } if (salvar()) { fechar(); toast('PDF anexado.' + (ant ? ' A lista de tópicos voltou para conferência.' : '')); render() } else { e.arq = ant; Arq.del(arq.id); erroForm(f, 'Não foi possível gravar.') } }).catch(er => erroForm(f, er.message || 'Falha ao guardar o PDF.'));
  },
  retificacao(f, v) {
    const e = edital(aluno(R.mAluno)), file = f.querySelector('[name=arq]').files[0], pasta = R.mAluno; if (!v.desc.trim()) return erroForm(f, 'Descreva a retificação.');
    const go = arq => { versoesLista(e); e.retificacoes.push({ id: uid('rt'), desc: v.desc.trim(), em: agora(), arq }); e.versao++; e.conteudo.conferido = false; e.retPendente = true; novaVersaoLista(e, 'Retificação: ' + v.desc.trim()); e.historico.push({ em: agora(), txt: `Retificação incluída (versão ${e.versao}): ${v.desc.trim()}. Lista de tópicos aguardando conferência.` }); if (salvar()) { fechar(); toast('Retificação incluída. Confira a lista de tópicos.'); render() } else erroForm(f, 'Não foi possível gravar.') };
    if (file) guardarPdf(file, pasta).then(go).catch(er => erroForm(f, er.message)); else go(null);
  },
  topicos(f, v) {
    const a = aluno(R.mAluno), e = edital(a), { itens, erros } = lerTopicos(v.lista);
    if (erros.length) return erroForm(f, erros.slice(0, 4).join(' '));
    if (!itens.length) return erroForm(f, 'A lista está vazia.');
    versoesLista(e); const ant = clone(e), antes = progressoTopicos(a), k = t => (t.disc + '|' + t.top + '|' + t.sub).toLowerCase();
    const usados = new Set(), inc = [], alt = [];
    const novos = itens.map(it => { let ex = it.id && e.topicos.find(t => t.id === it.id); if (!ex) ex = e.topicos.find(t => !usados.has(t.id) && k(t) === k(it)); if (ex && !usados.has(ex.id)) { usados.add(ex.id); const mud = k(ex) !== k(it) || !ex.ativo; if (k(ex) !== k(it)) alt.push(nomeTop(it)); return { ...ex, disc: it.disc, top: it.top, sub: it.sub, ativo: true, mudanca: mud ? 'alterado' : '' } } inc.push(nomeTop(it)); return { id: uid('tp'), disc: it.disc, top: it.top, sub: it.sub, ativo: true, mudanca: 'incluido' } });
    const rem = e.topicos.filter(t => !usados.has(t.id) && t.ativo).map(t => ({ ...t, ativo: false, mudanca: 'removido' }));
    e.topicos = [...novos, ...rem, ...e.topicos.filter(t => !t.ativo && !usados.has(t.id) && !rem.some(r => r.id === t.id))];
    e.conteudo.origem = v.origem.trim() || e.conteudo.origem; e.conteudo.conferido = !!v.conferido; e.conteudo.conferidoEm = v.conferido ? agora() : ''; if (v.conferido) e.retPendente = false;
    const depois = progressoTopicos(a);
    const expl = `Lista salva${v.conferido ? ' e conferida' : ' (não conferida)'}: ${inc.length} incluídos, ${alt.length} alterados, ${rem.length} removidos. Cobertura passou de ${antes.teoriaOk}/${antes.n} para ${depois.teoriaOk}/${depois.n} tópicos${antes.n !== depois.n ? ' porque mudou o número de tópicos cadastrados' : ''}. Registros antigos foram preservados${rem.length ? '; os de tópicos removidos ficam no histórico' : ''}.`;
    novaVersaoLista(e, `${inc.length} incluídos, ${alt.length} alterados, ${rem.length} removidos`); e.historico.push({ em: agora(), txt: expl + ` Nova lista nº ${e.versoes.length}; relatórios de períodos anteriores continuam com a lista da época.` });
    if (salvar()) { fechar(); toast('Lista salva.'); render(); sheet(`<h2>Lista atualizada</h2><p class="pre">${esc(expl)}</p>${inc.length ? `<div class="small"><b>Incluídos:</b> ${esc(inc.join('; '))}</div>` : ''}${alt.length ? `<div class="small"><b>Alterados:</b> ${esc(alt.join('; '))}</div>` : ''}${rem.length ? `<div class="small"><b>Removidos:</b> ${esc(rem.map(nomeTop).join('; '))}</div>` : ''}`) } else { Object.assign(e, ant); erroForm(f, 'Não foi possível gravar.') }
  },
  material(f, v) {
    if (!v.titulo.trim() || !v.disc.trim()) return erroForm(f, 'Título e disciplina são obrigatórios.');
    if (v.url && !/^https:\/\//i.test(v.url)) return erroForm(f, 'O endereço precisa começar com https://');
    const m0 = f.dataset.id && material(f.dataset.id), file = f.querySelector('[name=arq]').files[0];
    const go = arq => { const m = { ...(m0 || { id: uid('m'), arqId: '', arqNome: '' }), titulo: v.titulo.trim(), concurso: v.concurso.trim(), cargo: v.cargo.trim(), disc: v.disc.trim(), assunto: v.assunto.trim(), tipo: v.tipo, url: v.url.trim(), versao: v.versao.trim(), atualizadoEm: v.atualizadoEm, obs: v.obs.trim() }; if (arq) { m.arqId = arq.id; m.arqNome = arq.nome } const i = m0 ? DB.materiais.indexOf(m0) : -1; if (i >= 0) DB.materiais[i] = m; else DB.materiais.push(m); if (salvar()) { fechar(); toast('Material salvo.'); render() } else { if (i >= 0) DB.materiais[i] = m0; else DB.materiais.pop(); erroForm(f, 'Não foi possível gravar.') } };
    if (file) guardarPdf(file, 'materiais').then(go).catch(er => erroForm(f, er.message)); else go(null);
  },
  gerarPeriodo(f, v) {
    const a = aluno(R.mAluno); if (!v.ini || !v.fim) return erroForm(f, 'Informe as duas datas.'); if (v.fim < v.ini) return erroForm(f, 'A data final é anterior à inicial.');
    if ((parseD(v.fim) - parseD(v.ini)) / 864e5 > 61) return erroForm(f, 'Use períodos de até 2 meses.');
    R.relIni = v.ini; R.relFim = v.fim;
    const r0 = DB.relatorios.find(r => r.alunoId === a.id && r.dados.tipo === 'periodo' && r.ini === v.ini && r.fim === v.fim), dados = gerarRelPeriodo(a, v.ini, v.fim);
    let r; if (r0) { r = r0; r.revisoes = [...(r.revisoes || []), { geradoEm: r.geradoEm, revisao: r.revisao, dados: r.dados }]; r.revisao++; r.dados = dados; r.geradoEm = agora() } else { r = { id: uid('rel'), alunoId: a.id, planoId: '', semana: 0, ini: v.ini, fim: v.fim, geradoEm: agora(), revisao: 1, dados, revisoes: [], analise: null }; DB.relatorios.push(r) }
    if (!salvar()) { if (!r0) DB.relatorios.pop(); return erroForm(f, 'Não foi possível gravar o relatório.') }
    render(); A.verRel({ id: r.id }); toast(r0 ? `Relatório atualizado: revisão ${r.revisao}. A anterior fica guardada.` : 'Relatório gerado.');
  },
  analise(f, v, acao) { const r = DB.relatorios.find(x => x.id === f.dataset.id), ant = clone(r.analise); r.analise = { texto: v.texto.trim(), publicada: acao === 'publicar' ? true : !!(r.analise && r.analise.publicada && acao !== 'despublicar'), em: agora() }; if (acao === 'despublicar') r.analise.publicada = false; if (acao === 'publicar' && !r.analise.texto) { r.analise = ant; return erroForm(f, 'Escreva a análise antes de publicar.') } if (salvar()) { toast(acao === 'publicar' ? 'Análise publicada para o aluno.' : 'Análise salva.'); A.verRel({ id: r.id }); render() } else { r.analise = ant; erroForm(f, 'Não foi possível gravar.') } },
  async senha(f, v) { if (PREVIA) return erroForm(f, 'Modo visualização: a senha do aluno não pode ser trocada aqui.'); if (String(v.senha || '').length < 6) return erroForm(f, 'A senha precisa ter pelo menos 6 caracteres.'); const { error } = await sb.auth.updateUser({ password: v.senha }); if (error) return erroForm(f, 'Erro: ' + error.message); f.reset(); toast('Senha alterada!') }
};
// ---------- visualizar como o aluno (só leitura)
// O mentor já pode ler os dados do aluno (regras no servidor). Aqui só mostramos a área do aluno
// a partir de uma CÓPIA local: nada é gravado e ninguém entra na conta do aluno.
let PREVIA = null, avisoPreviaEm = 0;
function avisoPrevia() { if (Date.now() - avisoPreviaEm > 4000) { avisoPreviaEm = Date.now(); toast('Visualização: nada é gravado.') } }
function rascunhoDe(id) { return planosDe(id).filter(p => p.status === 'rascunho').pop() || null }
function verAluno(ds) {
  if (!Nuvem.mentor || PREVIA) return;
  const id = ds.id || R.mAluno; if (!aluno(id)) return toast('Abra um aluno primeiro.', true);
  const copia = clone(DB), rasc = ds.r === '1' && copia.planos.filter(p => p.alunoId === id && p.status === 'rascunho').pop();
  if (rasc) {  // mostra o rascunho como se estivesse liberado, só nesta cópia
    // igual ao que "Liberar" faz (FS.liberar), mas só na cópia
    rasc.versao = 1; rasc.status = 'liberado'; rasc.liberadoEm = agora();
    rasc.versoesPub = [{ versao: 1, em: rasc.liberadoEm, dias: clone(rasc.dias) }];
    rasc.pub = clone({ objetivo: rasc.objetivo, dias: rasc.dias, versao: 1, liberadoEm: rasc.liberadoEm });
  }
  PREVIA = { alunoId: id, rasc: !!rasc, real: DB, volta: { mAluno: R.mAluno, mSub: R.mSub } };
  DB = copia; R.papel = 'aluno'; R.alunoId = id; R.aba = 'hoje'; R.estudo = null; R.flash = null; R.quiz = null; R.planoEd = null; R.verPlano = null; R.timer = null;
  render(); scrollTo(0, 0);
}
function sairPrevia(semRender) {
  if (!PREVIA) return;
  const v = PREVIA; DB = v.real; PREVIA = null; R.estudo = null; R.flash = null; R.quiz = null; R.timer = null; R.verPlano = null;
  R.papel = 'mentor'; R.mAluno = v.alunoId; R.mSub = v.volta.mAluno === v.alunoId ? v.volta.mSub : 'resumo';
  if (!semRender) { fechar(); render(); scrollTo(0, 0) }
}
function faixaPrevia(a) {
  if (!PREVIA) return '';
  const temRasc = rascunhoDe(a.id);
  return `<div class="previa"><b>👁 Visualizando como ${esc(a.nome)}</b> · só leitura: nada é gravado.${PREVIA.rasc ? '<div class="small">Mostrando o plano em <b>rascunho</b> como se já estivesse liberado.</div>' : ''}
    <div class="row">${btn('‹ Voltar ao painel', 'sairPrevia', {}, 'sm navy')}${PREVIA.rasc ? btn('Ver só o que está liberado', 'previaRasc', { on: '0' }, 'sm alt') : temRasc ? btn('Ver com o plano em rascunho', 'previaRasc', { on: '1' }, 'sm alt') : ''}</div></div>`;
}

function seedVazio() { return { v: 2, vistos: {}, alunos: [], editais: [], materiais: [], planos: [], registros: [], semanais: [], devolutivas: [], duvidas: [], mudancas: [], relatorios: [], log: [] } }
function recalcDatas() { /* plano sem datas: nada a recalcular */ }

// ---------- ações de clique
const A = {
  fechar, aba: ds => { R.aba = ds.k; R.verPlano = null; R.estudo = null; R.flash = null; R.quiz = null; render(); scrollTo(0, 0) },
  estudar: ds => { const p = plano(ds.p), di = p.pub.dias.find(x => x.id === ds.d); R.estudo = { p: p.id, d: di.id, i: passoAtual(di) }; render(); scrollTo(0, 0) },
  sairEstudo: () => { R.estudo = null; fechar(); render(); scrollTo(0, 0) },
  estPasso: ds => { if (!R.estudo) return; R.estudo.i = Math.max(0, Number(ds.i)); render(); scrollTo(0, 0) },
  estVisto: ds => { DB.vistos = DB.vistos || {}; DB.vistos[ds.t] = true; if (!salvar()) { delete DB.vistos[ds.t]; return } if (R.timer && R.timer.tid === ds.t) R.timer = null; R.estudo.i++; render(); scrollTo(0, 0) },
  timer: ds => { if (R.timer && R.timer.tid === ds.t) R.timer = null; else R.timer = { tid: ds.t, fim: Date.now() + Number(ds.m) * 60000, avisado: false }; render() },
  guia: () => sheet(guiaHtml(false)),
  guiaOk: () => { const a = aluno(R.alunoId); a.guiaVisto = true; salvar(); fechar() },
  tg: ds => { const k = ds.k; R.abertos[k] = !(R.abertos[k] ?? ds.def === '1'); render() },
  verPlano: ds => { R.verPlano = ds.id; render() },
  mAba: ds => { R.mAba = ds.k; render(); scrollTo(0, 0) },
  mSub: ds => { R.mSub = ds.k; R.planoEd = null; R.verPlano = null; render(); scrollTo(0, 0) },
  abrirAluno: ds => { R.mAluno = ds.id; R.mSub = ds.sub || 'resumo'; R.planoEd = null; R.verPlano = null; render(); scrollTo(0, 0) },
  voltarPainel: () => { R.mAluno = null; R.planoEd = null; render(); scrollTo(0, 0) },
  editarPlano: ds => { const p = plano(ds.id); R.mAluno = p.alunoId; R.mSub = 'planos'; R.planoEd = ds.id; fechar(); render(); scrollTo(0, 0) },
  fecharEditor: () => { R.planoEd = null; render() },
  abrirMat: ds => { const m = material(ds.id); if (m && m.cards) { if (R.papel === 'mentor') return verCartoes(m.aula.id); fechar(); R.aba = 'aulas'; R.estudo = null; return iniciarFlash(aluno(R.alunoId), { aula: m.aula.id }) } if (!m || (!m.url && !m.arqId)) return sheet('<h2>Material</h2><div class="alerta">Material ainda não disponibilizado.</div>'); if (m.arqId) return verPdf(m.arqId, m.titulo); sheet(`<h2>${esc(m.titulo)}</h2><div class="small">${esc(m.disc)} · ${TIPOS_MAT[m.tipo] || ''}${m.versao ? ' · versão ' + esc(m.versao) : ''}</div><div class="wd" style="margin-top:8px">Endereço cadastrado:<br><code>${esc(m.url)}</code></div><div class="row"><a class="btn" href="${esc(m.url)}" target="_blank" rel="noopener">Abrir o endereço</a></div><div class="small">Abre fora desta página.</div>`) },
  abrirArq: ds => verPdf(ds.id, ds.n),
  lerPag: ds => verPdf(ds.id, ds.n, ds.de ? +ds.de : 0, ds.ate ? +ds.ate : 0),
  estudarEm: ds => { R.estudo = { p: ds.p, d: ds.d, i: +ds.i || 0 }; render(); scrollTo(0, 0) },
  apagarReg: async ds => { if (!(await confirmar('Apagar este registro? Os números saem dos relatórios e indicadores.', 'Apagar'))) return; const i = DB.registros.findIndex(r => r.id === ds.id), r = DB.registros[i]; DB.registros.splice(i, 1); if (!gravar('Registro apagado.')) DB.registros.splice(i, 0, r) },
  statusDuv: ds => { const d = DB.duvidas.find(x => x.id === ds.id), ant = d.status; d.status = ds.s; if (salvar()) { toast(ds.s === 'resolvida' ? 'Dúvida marcada como resolvida.' : 'Dúvida reaberta.'); fechar(); render() } else d.status = ant },
  moverT: ds => { const p = plano(ds.p), di = p.dias.find(d => d.id === ds.d), i = di.tarefas.findIndex(t => t.id === ds.t), j = i + Number(ds.dir); if (j < 0 || j >= di.tarefas.length) return; [di.tarefas[i], di.tarefas[j]] = [di.tarefas[j], di.tarefas[i]]; if (!gravar()) [di.tarefas[i], di.tarefas[j]] = [di.tarefas[j], di.tarefas[i]] },
  removerT: async ds => {
    const p = plano(ds.p), { di, t } = achaTarefa(p, ds.d, ds.t), r = regDaTarefa(t.id), naPub = p.pub && tarefaPub(p, t.id);
    if (!r && !naPub) { if (!(await confirmar('Remover esta tarefa do rascunho?', 'Remover'))) return; const i = di.tarefas.indexOf(t); di.tarefas.splice(i, 1); if (!gravar('Tarefa removida.')) di.tarefas.splice(i, 0, t); return }
    sheet(`<h2>Tirar tarefa do plano</h2><div class="small">${r ? 'A tarefa já tem registro do aluno.' : 'O aluno já recebeu esta tarefa.'} Ela não é apagada: fica marcada como cancelada ou substituída, e não conta como não cumprida.</div><form class="f" data-f="substituir" data-p="${p.id}" data-d="${di.id}" data-t="${t.id}">${fld('O que aconteceu', sel('modo', { cancelada: 'Cancelar a tarefa', substituida: 'Substituir por outra tarefa' }, 'cancelada'))}${fld('Motivo *', inp('motivo', '', 'required'))}<div class="row end"><button class="btn">Confirmar</button></div></form>`);
  },
  removerDia: async ds => { const p = plano(ds.p), di = p.dias.find(d => d.id === ds.d); if (di.tarefas.some(t => regDaTarefa(t.id)) || (p.pub && p.pub.dias.some(d => d.id === di.id))) return toast('Este dia já foi liberado ou tem registros. Cancele as tarefas em vez de remover o dia.', true); if (!(await confirmar('Remover este dia e as tarefas dele do rascunho?', 'Remover'))) return; const i = p.dias.indexOf(di); p.dias.splice(i, 1); recalcDatas(p); if (!gravar('Dia removido.')) { p.dias.splice(i, 0, di); recalcDatas(p) } },
  liberar: ds => {
    const p = plano(ds.p), a = aluno(p.alunoId), over = p.dias.filter(di => limiteDia(a, di) && somaDia(di) > limiteDia(a, di));
    const resumo = p.pub ? (() => { const antes = new Map(p.pub.dias.flatMap(d => d.tarefas.map(t => [t.id, JSON.stringify(t)]))), agoraT = p.dias.flatMap(d => d.tarefas); const add = agoraT.filter(t => !antes.has(t.id)).length, mud = agoraT.filter(t => antes.has(t.id) && antes.get(t.id) !== JSON.stringify(t)).length, rem = [...antes.keys()].filter(id => !agoraT.some(t => t.id === id)).length; return `${add} tarefas novas, ${mud} alteradas, ${rem} retiradas.` })() : 'Primeira versão.';
    sheet(`<h2>${p.pub ? 'Liberar versão ' + (p.pub.versao + 1) : 'Liberar plano ao aluno'}</h2><div class="small">Semana ${p.semana} · ${plural(p.dias.length, 'dia', 'dias')}. O aluno passa a ver esta versão. Registros já feitos continuam ligados às tarefas.</div>
      <form class="f" data-f="liberar" data-p="${p.id}">${fld('Alterações relevantes *', ta('mudancas', resumo, 'required'))}${fld('Motivo do ajuste' + (p.pub ? ' *' : ''), ta('motivo', p.pub ? '' : (p.origem ? p.origem.motivo : 'Plano inicial a partir do diagnóstico.')))}
      ${over.length ? `<div class="alerta erro">Acima do limite de tempo: ${over.map(d => `Dia ${p.dias.indexOf(d) + 1} (${somaDia(d)} de ${limiteDia(a, d)} min)`).join(', ')}.</div><label class="chips"><label><input type="checkbox" name="aceito">Liberar mesmo assim</label></label>` : '<div class="alerta ok">Todos os dias cabem no limite de tempo.</div>'}
      <div class="row end"><button class="btn">Liberar</button></div></form>`);
  },
  encerrar: async ds => { const p = plano(ds.p); if (planoMudou(p)) return toast('Há alterações não liberadas. Libere ou desfaça antes de encerrar.', true); if (!(await confirmar(`Encerrar a semana ${p.semana}? O aluno continua vendo o plano no histórico; os registros ficam guardados.`, 'Encerrar', false))) return; p.status = 'encerrado'; p.historico.push({ versao: p.versao, em: agora(), mudancas: 'Semana encerrada.', motivo: '' }); if (!gravar('Semana encerrada.')) { p.status = 'liberado'; p.historico.pop() } },
  excluirPlano: async ds => { const p = plano(ds.p); if (p.pub) return; if (!(await confirmar('Excluir este rascunho? Ele nunca foi liberado ao aluno.', 'Excluir'))) return; const i = DB.planos.indexOf(p); DB.planos.splice(i, 1); R.planoEd = null; if (!gravar('Rascunho excluído.')) DB.planos.splice(i, 0, p) },
  copiarPlano: ds => { const p = plano(ds.p); sheet(`<h2>Copiar como base</h2><div class="small">Cria um rascunho novo e independente. Registros não são copiados; tarefas canceladas ficam de fora.</div><form class="f" data-f="copiar" data-p="${p.id}">${fld('Para o aluno', sel('aluno', Object.fromEntries(DB.alunos.map(a => [a.id, a.nome])), p.alunoId))}<div class="row end"><button class="btn">Copiar</button></div></form>`) },
  prepararProx: ds => {
    const p = plano(ds.p), pend = p.pub.dias.flatMap(di => di.tarefas.filter(t => t.estado === 'ativa' && !SEM_REGISTRO.includes(t.tipo) && (regDaTarefa(t.id) || {}).status !== 'concluida').map(t => ({ t, di, r: regDaTarefa(t.id) })));
    sheet(`<h2>Preparar a semana ${p.semana + 1}</h2><div class="small">Cria um rascunho. Nada é liberado ao aluno até você conferir e liberar no editor.</div><form class="f" data-f="proxSemana" data-p="${p.id}">
      ${fld('Ponto de partida', sel('base', { copiar: 'Copiar os dias e tarefas da semana ' + p.semana, vazio: 'Só os dias, sem tarefas' }, 'copiar'))}${fld('Objetivo da nova semana', ta('objetivo'))}
      <label>Tarefas não concluídas da semana ${p.semana} (marque só as que quer trazer)</label>${pend.length ? `<div class="chips" style="flex-direction:column;align-items:stretch">${pend.map(({ t, di, r }) => `<label><input type="checkbox" name="trazer" value="${t.id}">Dia ${nDia(p.pub.dias, di)} · ${TIPOS[t.tipo]} · ${esc(t.disc)} ${t.assunto ? '(' + esc(t.assunto) + ')' : ''} · ${r ? STATUS_REG[r.status].toLowerCase() + (r.pendente ? ': ' + esc(r.pendente) : '') : 'sem registro'}</label>`).join('')}</div><div class="hint">Nada vem por padrão: acumular atrasos sobrecarrega a semana.</div>` : '<div class="wd">Nenhuma tarefa pendente.</div>'}
      ${fld('Motivo do ajuste *', ta('motivo', '', 'required placeholder="Ex.: devolutiva da semana 1: reduzir teoria e incluir revisão de Constitucional"'))}<div class="row end"><button class="btn">Criar rascunho</button></div></form>`);
  },
  refazerRasc: ds => { const t = document.querySelector('[data-f=devolutiva] textarea'); if (t) t.value = rascunhoDevolutiva(aluno(plano(ds.p).alunoId), plano(ds.p)) },
  perRel: ds => { R.relIni = ds.ini; R.relFim = addD(ds.ini, 6); render() },
  confTeoria: ds => { const e = edital(aluno(R.mAluno)), t = e.topicos.find(x => x.id === ds.id), ant = t.teoriaConfirmada; if (ant) delete t.teoriaConfirmada; else t.teoriaConfirmada = { em: agora() }; e.historico.push({ em: agora(), txt: `${ant ? 'Confirmação da teoria desfeita' : 'Teoria confirmada como concluída'}: ${nomeTop(t)}.` }); if (!gravar(ant ? 'Confirmação desfeita.' : 'Teoria confirmada como concluída.')) { if (ant) t.teoriaConfirmada = ant; else delete t.teoriaConfirmada; e.historico.pop() } },
  gerarRel: ds => {
    const p = plano(ds.p), a = aluno(p.alunoId), r0 = DB.relatorios.find(r => r.planoId === p.id), dados = gerarRelatorio(a, p);
    let r; if (r0) { r = r0; r.revisoes = [...(r.revisoes || []), { geradoEm: r.geradoEm, revisao: r.revisao, dados: r.dados }]; r.revisao++; r.dados = dados; r.geradoEm = agora() } else { r = { id: uid('rel'), alunoId: a.id, planoId: p.id, semana: p.semana, ini: dados.ini, fim: dados.fim, geradoEm: agora(), revisao: 1, dados, revisoes: [], analise: null }; DB.relatorios.push(r) }
    if (!salvar()) { toast('Não foi possível gravar o relatório.', true); return }
    render(); A.verRel({ id: r.id }); toast(r0 ? `Relatório atualizado: revisão ${r.revisao}.` : 'Relatório gerado.');
  },
  verRel: ds => {
    const r = DB.relatorios.find(x => x.id === ds.id), m = R.papel === 'mentor';
    sheet(`<div class="noprint row" style="margin:0 0 8px">${btn('Imprimir ou salvar em PDF', 'imprimir', {}, 'sm navy')}${m && relDesatualizado(r) ? (r.dados.tipo === 'periodo' ? `<form data-f="gerarPeriodo" style="display:inline"><input type="hidden" name="ini" value="${r.ini}"><input type="hidden" name="fim" value="${r.fim}"><button class="btn sm">Atualizar com os registros corrigidos</button></form>` : btn('Atualizar com os registros corrigidos', 'gerarRel', { p: r.planoId }, 'sm')) : ''}</div>${relDesatualizado(r) ? '<div class="alerta noprint">Houve correção de registros depois desta geração. Atualizar cria uma nova revisão; a atual fica guardada.</div>' : ''}${relatorioHtml(r, !m)}
      ${m ? `<form class="f noprint card" style="margin-top:14px" data-f="analise" data-id="${r.id}"><h4>Análise do mentor</h4><div class="small">Separada do relatório de dados. Só aparece para o aluno quando publicada.</div>${ta('texto', r.analise ? r.analise.texto : '', 'style="min-height:140px" placeholder="O que manter, o que revisar, onde reforçar teoria ou questões, como redistribuir o tempo"')}<div class="row end"><button class="btn alt sm" name="acao" value="salvar">Salvar</button>${r.analise && r.analise.publicada ? '<button class="btn alt sm" name="acao" value="despublicar">Despublicar</button>' : ''}<button class="btn sm" name="acao" value="publicar">Publicar ao aluno</button></div></form>` : ''}
      ${r.revisoes && r.revisoes.length ? `<details class="noprint" style="margin-top:10px"><summary class="small">Revisões anteriores (${r.revisoes.length})</summary>${r.revisoes.map(x => `<div class="small">Revisão ${x.revisao} · ${fmtDH(x.geradoEm)} · ${x.dados.conc} tarefas concluídas · ${x.dados.q.tot} questões${x.dados.edital && x.dados.edital.versao ? ' · edital v' + x.dados.edital.versao : ''}</div>`).join('')}</details>` : ''}`);
  },
  imprimir: () => { document.body.classList.add('imprimindo'); try { window.print() } catch (e) { toast('A impressão foi bloqueada aqui. Abra o arquivo HTML direto no navegador para imprimir ou salvar em PDF.', true) } setTimeout(() => document.body.classList.remove('imprimindo'), 1500) },
  extrair: async ds => { const box = $('extraido'); box.innerHTML = '<div class="small">Lendo o PDF…</div>'; try { const { txt, pags } = await extrairTexto(ds.id); box.innerHTML = txt.length < 50 ? `<div class="alerta erro">Quase nenhum texto encontrado em ${pags} páginas. O PDF pode ser digitalizado (imagem). Cadastre a lista manualmente.</div>` : `<div class="alerta">Texto extraído automaticamente de ${plural(pags, 'página', 'páginas')}. Pode estar incompleto ou fora de ordem. Use só como consulta para montar a lista abaixo; nada vai para o planejamento sem a sua conferência.</div><textarea readonly style="width:100%;min-height:180px;font-size:12px">${esc(txt.slice(0, 60000))}</textarea>` } catch (e) { box.innerHTML = `<div class="alerta erro">${esc(e.message || 'Falha ao ler o PDF.')} Cadastre manualmente.</div>` } },
  matDel: async ds => { const m = material(ds.id), usos = DB.planos.flatMap(p => p.dias.flatMap(d => d.tarefas)).filter(t => t.matId === m.id).length; if (!(await confirmar(`Excluir “${m.titulo}”?${usos ? ` Está ligado a ${plural(usos, 'tarefa', 'tarefas')}: elas vão mostrar “Material ainda não disponibilizado”.` : ''}`, 'Excluir'))) return; const i = DB.materiais.indexOf(m); DB.materiais.splice(i, 1); if (gravar('Material excluído.')) { if (m.arqId) Arq.del(m.arqId) } else DB.materiais.splice(i, 0, m) },
  exportar: () => { const txt = JSON.stringify(DB, null, 1); let url = ''; try { url = URL.createObjectURL(new Blob([txt], { type: 'application/json' })) } catch { } sheet(`<h2>Exportar dados</h2><div class="small">${(txt.length / 1024).toFixed(0)} KB. Os PDFs anexados não entram. Guarde este conteúdo para importar depois.</div><div class="row">${btn('Copiar', 'copiarJson', {}, 'sm')}${url ? `<a class="btn sm alt" href="${url}" download="mentoria-demo-${hoje()}.json">Baixar arquivo .json</a>` : ''}</div><div class="small">Se o download não começar, use Copiar (alguns visualizadores bloqueiam downloads).</div><textarea id="jsonOut" readonly style="width:100%;min-height:200px;font-size:11px;margin-top:8px">${esc(txt)}</textarea>`) },
  copiarJson: async () => { try { await navigator.clipboard.writeText($('jsonOut').value); toast('Copiado.') } catch { $('jsonOut').select(); toast('Não consegui copiar sozinho: o texto está selecionado, copie manualmente.', true) } },
  troca: () => PREVIA ? sairPrevia() : verAluno({}),
  verAluno: ds => verAluno(ds),
  sairPrevia: () => sairPrevia(),
  previaRasc: ds => { const id = PREVIA && PREVIA.alunoId; if (!id) return; sairPrevia(true); verAluno({ id, r: ds.on }) },
  sair: () => { if (PREVIA) return sairPrevia(); if (Nuvem.pendentes) return toast('Aguarde terminar de salvar.', true); sairConta(); scrollTo(0, 0) },
  modoAuth: ds => { modoAuth = ds.k; telaAuth() },
  esqueci: () => esqueci(),
  linkSenha: ds => { fechar(); gerarLinkSenha(ds.id) },
  impDiag: () => folhaImpDiag(),
  acesso: async ds => { const on = ds.on === '1'; if (!on && !(await confirmar('Pausar o acesso deste aluno? Ele não consegue mais entrar na mentoria até você reativar. Nada é apagado.', 'Pausar'))) return; const { error } = await sb.from('mentoria_alunos').update({ ativo: on }).eq('user_id', ds.id); if (error) return toast('Erro: ' + error.message, true); const p = Nuvem.part.find(x => x.user_id === ds.id); if (p) p.ativo = on; toast(on ? 'Acesso reativado.' : 'Acesso pausado.'); render() },

  ...Object.fromEntries(['diag', 'mudanca', 'registrar', 'editarReg', 'regAvulso', 'semanal', 'novaDuvida', 'duvida', 'novoAluno', 'novoPlano', 'diaForm', 'tarefaForm', 'editalForm', 'anexarEdital', 'retificacao', 'topicos', 'matForm'].map(k => [k, ds => F[k](ds)]))
};

// ---------- eventos (delegação única)
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; const fn = A[el.dataset.a]; if (fn) { e.preventDefault(); fn({ ...el.dataset }, el) } });
document.addEventListener('submit', e => { const f = e.target.closest('form[data-f]'); if (!f) return; e.preventDefault(); const fn = FS[f.dataset.f]; if (!fn) return; f.querySelectorAll('.err').forEach(x => x.remove()); try { fn(f, lerForm(f), e.submitter ? e.submitter.value : '') } catch (er) { console.error(er); erroForm(f, 'Erro inesperado: ' + (er.message || er) + '. Nada foi gravado.') } });
document.addEventListener('change', e => { const el = e.target; if (el.dataset.filtro) { R.filtro[el.dataset.filtro] = el.value; render() } if (el.dataset.a2 === 'periodo') { R.periodo = el.value; render() } });
$('modal').addEventListener('click', e => { if (e.target === $('modal')) fechar() });
document.addEventListener('toggle', e => { const d = e.target; if (d.tagName === 'DETAILS' && d.dataset.k) R.abertos[d.dataset.k] = d.open }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('modal').classList.contains('hidden')) fechar() });

// cronômetro do passo (só nesta tela; não é gravado)
setInterval(() => { if (!R.timer) return; const el = $('tmr'), rest = R.timer.fim - Date.now(); if (el) el.textContent = fmtCrono(rest); if (rest <= 0 && !R.timer.avisado) { R.timer.avisado = true; toast('Tempo do passo encerrado. Termine o que está fazendo e registre.') } }, 1000);

// ---------- início: ver 6-nuvem.js
