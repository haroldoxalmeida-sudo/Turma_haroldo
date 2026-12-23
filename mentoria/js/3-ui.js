// =====================================================================
// Interface: componentes, navegação e telas do aluno
// =====================================================================
const R = { papel: null, alunoId: null, aba: 'hoje', mAba: 'fila', mAluno: null, mSub: 'resumo', planoEd: null, verPlano: null, filtro: { conc: '', cargo: '', pend: '' }, abertos: {} };

// ---------- pequenos componentes
const tag = (t, c) => `<span class="tag ${c || ''}">${esc(t)}</span>`;
const stat = (v, l) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`;
const btn = (txt, a, data = {}, cls = '') => `<button type="button" class="btn ${cls}" data-a="${a}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}>${txt}</button>`;
const lnk = (txt, a, data = {}) => `<button type="button" class="lnk" data-a="${a}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}>${txt}</button>`;
const fld = (rot, campo, dica) => `<div class="fl"><label>${rot}</label>${campo}${dica ? `<div class="hint">${dica}</div>` : ''}</div>`;
const inp = (n, v, at = '') => `<input name="${n}" id="f_${n}" value="${esc(v ?? '')}" ${at}>`;
const num = (n, v, at = '') => `<input name="${n}" id="f_${n}" type="number" inputmode="numeric" min="0" step="1" value="${v ?? ''}" ${at}>`;
const sel = (n, ops, v, at = '') => `<select name="${n}" id="f_${n}" ${at}>${Object.entries(ops).map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(v ?? '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const ta = (n, v, at = '') => `<textarea name="${n}" id="f_${n}" ${at}>${esc(v ?? '')}</textarea>`;
const chks = (n, ops, vals = []) => `<div class="chips">${ops.map(o => `<label><input type="checkbox" name="${n}" value="${esc(o)}" ${vals.includes(o) ? 'checked' : ''}>${esc(o)}</label>`).join('')}</div>`;
const stReg = s => `<span class="st st-${s}">${STATUS_REG[s] || 'Sem registro'}</span>`;
const barra = (v, t, cls = '') => `<div class="bar ${cls}"><i style="width:${t > 0 ? Math.min(100, Math.round(v / t * 100)) : 0}%"></i></div>`;
const hbarQ = q => q.tot ? `<div class="hbar" aria-hidden="true"><i class="a" style="width:${q.ac / q.tot * 100}%"></i><i class="e" style="width:${q.er / q.tot * 100}%"></i><i class="b" style="width:${q.br / q.tot * 100}%"></i></div>` : '';
const linhaQ = q => q.tot ? `${q.ac} acertos · ${q.er} erros · ${q.br} em branco · <b>${pctTxt(q.ac, q.tot)}</b>` : 'sem questões registradas';

// tabela de questões por condição: nunca soma condições diferentes num só percentual
function tabCond(regs, vazio) {
  const c = porCondicao(regs);
  if (!c.length) return `<div class="wd">${vazio || 'Sem questões registradas.'}</div>`;
  return `<div class="qc">${c.map(x => { const pp = pct(x.ac, x.tot); return `<div class="qrow"><div class="qh"><span class="qn">${esc(x.cond)}${x.tot < 10 ? ' ' + tag('amostra pequena', 'gold') : ''}</span><b class="qp">${pp === null ? '—' : String(pp).replace('.', ',') + '%'}</b></div>${hbarQ(x)}<div class="small">${x.ac} certas de ${x.tot} · ${plural(x.er, 'erro')} · ${x.br} em branco</div></div>` }).join('')}</div>
    <div class="small nota">Cada condição é medida à parte; não compare uma linha com a outra. % = acertos ÷ total.</div>`;
}
function segTxt(q) {
  const f = segFrase(q); if (!f) return '';
  return `<div class="small nota">${f}${q.chute ? ' O chute não muda o resultado; o tópico entra para revisão.' : ''}</div>`;
}

// ---------- material: abre só o que está cadastrado
function matLinha(id, podeAbrir = true, t = null) {
  if (!id) return '';
  const m = material(id);
  if (!m) return `<div class="mat"><span>Material ainda não disponibilizado</span></div>`;
  const ok = m.url || m.arqId || m.cards || m.quiz;
  return `<div class="mat ${ok ? '' : 'off'}"><span>${m.cards ? '🃏' : '📄'} ${esc(m.titulo)}</span>${ok && podeAbrir ? `${m.quiz && m.aula && R.papel !== 'mentor' ? `<button type="button" class="btn sm" data-a="quizIni" data-aula="${esc(m.aula.id)}"${t && t.numeros && t.numeros.length ? ` data-nums="${t.numeros.join(',')}"` : ''}>Resolver${t && t.numeros && t.numeros.length ? ` as ${t.numeros.length}` : ''}</button>` : ''}${m.url || m.arqId || m.cards ? `<button type="button" class="btn sm navy" data-a="abrirMat" data-id="${m.id}">${m.cards ? 'Revisar' : m.quiz ? 'PDF' : 'Abrir'}</button>` : ''}${m.arqId && R.papel !== 'mentor' ? `<button type="button" class="btn sm alt" data-a="baixarMat" data-id="${m.id}" aria-label="Baixar">⬇</button>` : ''}` : `<em>Material ainda não disponibilizado</em>`}</div>`;
}

// ---------- janela
function sheet(html, montar) {
  $('sheet').innerHTML = `<button class="x" type="button" data-a="fechar" aria-label="Fechar">×</button>` + html;
  $('modal').classList.remove('hidden'); document.body.style.overflow = 'hidden';
  $('sheet').scrollTop = 0; if (montar) montar($('sheet'));
  const f = $('sheet').querySelector('input,select,textarea'); if (f && innerWidth > 780) f.focus();
}
function fechar() { $('modal').classList.add('hidden'); document.body.style.overflow = ''; document.body.classList.remove('imprimindo') }
function confirmar(msg, ok = 'Confirmar', perigo = true) {
  return new Promise(res => { sheet(`<h2>Confirme</h2><p class="pre">${esc(msg)}</p><div class="row end"><button type="button" class="btn alt" id="cNao">Cancelar</button><button type="button" class="btn ${perigo ? 'red' : 'navy'}" id="cSim">${esc(ok)}</button></div>`); $('cNao').onclick = () => { fechar(); res(false) }; $('cSim').onclick = () => { fechar(); res(true) } });
}

// ---------- casca
function render() {
  const app = $('app');
  if (!R.papel) { if (!Nuvem.eu) telaAuth(); return }
  $('auth').classList.add('hidden'); app.classList.remove('hidden');
  R.papel === 'mentor' ? renderMentor() : renderAluno();
}
function topo(hello, titulo, chips = '', extra = '') {
  $('hello').textContent = hello; $('ttl').textContent = titulo;
  $('tExtra').innerHTML = extra + (chips ? `<div class="tchips">${chips}</div>` : '');
  $('bTroca').textContent = PREVIA ? 'Voltar ao painel' : 'Ver como o aluno';
  $('bTroca').classList.toggle('hidden', !Nuvem.mentor || (R.papel === 'mentor' && !R.mAluno));
  $('quem').textContent = Nuvem.mentor ? (PREVIA ? 'Visualização' : 'Mentor') : 'Aluno';
  document.querySelectorAll('.demo-bar [data-a=sair]').forEach(b => b.classList.toggle('hidden', !!PREVIA));
}

// ---------- estudo guiado: o dia em passos, na ordem
const INSTR_PADRAO = {
  teoria: 'Leia o material com atenção, faça marcações e anote 3 pontos principais.',
  questoes: 'Resolva as questões, corrija pelo gabarito e anote o motivo de cada erro.',
  revisao: 'Releia suas anotações e refaça as questões que você errou.',
  diagnostico: 'Resolva sem consulta. Em cada questão, anote se sabia, ficou em dúvida ou chutou.',
  simulado: 'Resolva sem consulta, de uma vez, como se fosse a prova.',
  correcao: 'Corrija o simulado e anote o motivo de cada erro.',
  flashcards: 'Revise os cartões: tente lembrar a resposta antes de virar e marque se acertou ou errou. Os que você errar voltam amanhã.',
  acompanhamento: 'Preencha o formulário semanal na aba Mentor.',
  pausa: 'Levante, beba água e fique longe do celular.',
  margem: 'Tempo de folga para imprevistos. Se não precisar, encerre o dia mais cedo.'
};
const ICONE = { flashcards: '🃏', teoria: '📖', questoes: '✍️', revisao: '🔁', diagnostico: '🎯', simulado: '📝', correcao: '✔️', acompanhamento: '💬', pausa: '☕', margem: '⏳' };
const blocosDia = di => di.tarefas.filter(t => t.estado === 'ativa');
const blocoFeito = t => SEM_REGISTRO.includes(t.tipo) ? !!(DB.vistos && DB.vistos[t.id]) : !!regDaTarefa(t.id);
const passoAtual = di => { const bl = blocosDia(di), i = bl.findIndex(t => !blocoFeito(t)); return i < 0 ? bl.length : i };
function cartaoDia(a, p, di) {
  const n = nDia(p.pub.dias, di), bl = blocosDia(di), at = passoAtual(di), feitos = bl.filter(blocoFeito).length;
  const nomeB = t => `${TIPOS[t.tipo]}${t.disc && !SEM_REGISTRO.includes(t.tipo) ? ' · ' + esc(t.disc) : ''}`;
  return `<div class="card next dayc"><div class="lbl">SEMANA ${p.semana} · DIA ${n} DE ${p.pub.dias.length}</div><h3 style="color:#fff;margin-top:4px">${esc(di.titulo || 'Dia ' + n)}</h3>
    <div class="small" style="color:#C8D1E3">${feitos} de ${bl.length} passos feitos · ${minH(somaDia(di))} no total</div>${barra(feitos, bl.length, 'gold')}
    <ol class="passos">${bl.map((t, i) => { const ac = SEM_REGISTRO.includes(t.tipo) ? '' : acaoTarefa(t), sub = SEM_REGISTRO.includes(t.tipo) ? '' : subTarefa(t); return `<li class="${blocoFeito(t) ? 'ok' : i === at ? 'at' : ''}"><span class="pn">${blocoFeito(t) ? '✓' : i + 1}</span><div class="pt"><button type="button" class="ptb" data-a="estudarEm" data-p="${p.id}" data-d="${di.id}" data-i="${i}">${ICONE[t.tipo] || ''} ${nomeB(t)}</button>${sub ? `<div class="ps">${esc(sub)}</div>` : ''}${ac}</div><span class="pm">${t.min} min</span></li>` }).join('')}</ol>
    <button type="button" class="btn full big" data-a="estudar" data-p="${p.id}" data-d="${di.id}">${feitos === 0 ? `▶ Começar o Dia ${n}` : `▶ Continuar o Dia ${n} · passo ${at + 1}`}</button></div>`;
}
function telaEstudo(a) {
  const E = R.estudo, p = plano(E.p), di = p && p.pub.dias.find(x => x.id === E.d);
  if (!di) { R.estudo = null; return TA.hoje(a) }
  const bl = blocosDia(di), n = nDia(p.pub.dias, di), i = Math.min(E.i, bl.length);
  const pontos = `<div class="rota">${bl.map((t, k) => `<button type="button" class="${blocoFeito(t) ? 'ok' : ''} ${k === i ? 'at' : ''}" data-a="estPasso" data-i="${k}"><b>${blocoFeito(t) ? '✓' : k + 1}</b>${ICONE[t.tipo] || ''} ${TIPOS[t.tipo]}${t.disc && !SEM_REGISTRO.includes(t.tipo) ? `<small>${esc(t.disc)}</small>` : ''}</button>`).join('')}</div>`;
  const topo2 = `<div class="row" style="margin:0 0 8px;justify-content:space-between">${lnk('‹ Sair do estudo', 'sairEstudo')}<span class="small">Dia ${n} · passo ${Math.min(i + 1, bl.length)} de ${bl.length}</span></div>${pontos}`;
  if (i >= bl.length) {
    const px = proximoDia(p), pend = bl.filter(t => !SEM_REGISTRO.includes(t.tipo) && (regDaTarefa(t.id) || {}).status !== 'concluida');
    return `${topo2}<div class="card fim"><div style="font-size:42px">🎉</div><h3>Dia ${n} ${pend.length ? 'terminado' : 'concluído'}!</h3><div class="wd">${pend.length ? `${plural(pend.length, 'passo ficou', 'passos ficaram')} sem concluir. Tudo bem: ${plural(pend.length, 'ele aparece', 'eles aparecem')} nas suas pendências.` : 'Todos os passos foram registrados.'}</div>
      ${px && px.id !== di.id ? `<div class="alerta info" style="margin-top:12px">Próximo: <b>Dia ${nDia(p.pub.dias, px)}</b>${px.titulo ? ' · ' + esc(px.titulo) : ''}. Pode ser amanhã ou quando você puder: o plano espera.</div>` : !px ? `<div class="alerta ok" style="margin-top:12px">Semana ${p.semana} completa. Preencha o formulário semanal na aba Mentor.</div>` : ''}
      <div class="row" style="justify-content:center">${btn('Voltar ao início', 'sairEstudo', {}, 'navy')}${!px ? btn('Formulário semanal', 'semanal', { p: p.id }) : ''}</div></div>`;
  }
  const t = bl[i], r = regDaTarefa(t.id), semReg = SEM_REGISTRO.includes(t.tipo), tp = topico(a, t.topicoId);
  const tm = R.timer && R.timer.tid === t.id ? R.timer : null;
  const crono = `<div class="crono"><span id="tmr" class="tmr">${tm ? fmtCrono(tm.fim - Date.now()) : String(t.min).padStart(2, '0') + ':00'}</span>${btn(tm ? 'Parar' : '⏱ Iniciar cronômetro', 'timer', { t: t.id, m: t.min }, 'sm alt')}</div>`;
  const nav = `<div class="row" style="justify-content:space-between">${i > 0 ? btn('‹ Passo anterior', 'estPasso', { i: i - 1 }, 'alt sm') : '<span></span>'}${!semReg && !r ? lnk('Pular por enquanto ›', 'estPasso', { i: i + 1 }) : ''}</div>`;
  if (semReg) return `${topo2}<div class="card passo"><div class="tags" style="margin:0"><span class="tp tp-${t.tipo}">${TIPOS[t.tipo]}</span></div><h2>${ICONE[t.tipo]} ${t.tipo === 'pausa' ? 'Hora da pausa' : 'Margem para imprevistos'} · ${t.min} min</h2><div class="wd">${esc(t.instr || INSTR_PADRAO[t.tipo])}</div>${crono}
    <button type="button" class="btn full big" data-a="estVisto" data-t="${t.id}">${i + 1 < bl.length ? 'Próximo passo ›' : 'Terminar o dia ›'}</button></div>${nav}`;
  return `${topo2}<div class="card passo"><div class="tags" style="margin:0"><span class="tp tp-${t.tipo}">${TIPOS[t.tipo]}</span>${t.prio === 'alta' ? tag('prioridade alta', 'bad') : ''}${r ? stReg(r.status) : ''}</div>
    <h2>${ICONE[t.tipo] || ''} ${esc(t.disc)} · ${t.min} min</h2>${t.assunto ? `<div class="wt">${esc(t.assunto)}</div>` : ''}${tp ? `<div class="small">📋 Edital: ${esc(nomeTop(tp))}</div>` : ''}
    <div class="etapa"><b>1</b><div><div class="et">${t.tipo === 'flashcards' ? 'Abra os cartões' : t.tipo === 'questoes' ? 'Resolva aqui na plataforma' : 'Abra o material de hoje'}</div>${acaoTarefa(t, true) || '<div class="small">Este passo não tem material indicado. Use o seu material ou pergunte ao mentor.</div>'}</div></div>
    <div class="etapa"><b>2</b><div><div class="et">O que fazer</div><div class="wd">${esc(t.instr || INSTR_PADRAO[t.tipo] || '')}${t.qtdQ && !String(t.instr || '').includes(String(t.qtdQ)) ? ` <b>${t.qtdQ} questões.</b>` : ''}</div></div></div>
    <div class="etapa"><b>3</b><div><div class="et">Estude (${t.min} min)</div>${crono}</div></div>
    <div class="etapa"><b>4</b><div><div class="et">Ao terminar, registre</div><div class="small">Quanto tempo estudou${COM_QUESTOES.includes(t.tipo) ? ' e quantas questões acertou, errou ou deixou em branco' : ''}. Leva um minuto.</div></div></div>
    ${bl[i + 1] ? `<div class="depois">Depois deste passo: <b>${ICONE[bl[i + 1].tipo] || ''} ${TIPOS[bl[i + 1].tipo]}${bl[i + 1].disc && !SEM_REGISTRO.includes(bl[i + 1].tipo) ? ' · ' + esc(bl[i + 1].disc) : ''}</b>${subTarefa(bl[i + 1]) ? ` · ${esc(subTarefa(bl[i + 1]))}` : ''}</div>` : ''}
    ${r ? `<button type="button" class="btn full big" data-a="estPasso" data-i="${i + 1}">${i + 1 < bl.length ? 'Próximo passo ›' : 'Terminar o dia ›'}</button><div class="row" style="justify-content:center">${btn('Corrigir o registro', 'registrar', { t: t.id, p: p.id }, 'alt sm')}</div>` : `<button type="button" class="btn full big" data-a="registrar" data-t="${t.id}" data-p="${p.id}">✓ Terminei: registrar</button>`}</div>${nav}`;
}
const fmtCrono = ms => { const s = Math.max(0, Math.round(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') };
function guiaHtml(primeira) {
  return `<h2>Como estudar aqui</h2><div class="guia">
    <div class="etapa"><b>1</b><div><div class="et">Seu plano é por semanas e dias</div><div class="small">Semana 1 → Dia 1, Dia 2, Dia 3… Os dias não têm data: faça na ordem, no seu ritmo.</div></div></div>
    <div class="etapa"><b>2</b><div><div class="et">Cada dia tem passos</div><div class="small">Teoria, pausa, questões, revisão… Na tela <b>Hoje</b>, toque em <b>▶ Começar o Dia</b>.</div></div></div>
    <div class="etapa"><b>3</b><div><div class="et">Em cada passo</div><div class="small">Abra o material, siga o “o que fazer”, use o cronômetro se quiser e toque em <b>Terminei: registrar</b>.</div></div></div>
    <div class="etapa"><b>4</b><div><div class="et">Registrar leva um minuto</div><div class="small">Tempo estudado e, nas questões, quantas acertou, errou ou deixou em branco. É isso que o mentor usa para ajustar seu plano.</div></div></div>
    <div class="etapa"><b>5</b><div><div class="et">Pulou um dia?</div><div class="small">Sem problema: continue do próximo dia pendente. Nada se acumula sozinho.</div></div></div>
    <div class="etapa"><b>6</b><div><div class="et">No fim da semana</div><div class="small">Preencha o formulário semanal (aba Mentor). O mentor envia a devolutiva e libera a próxima semana.</div></div></div></div>
    <div class="row end">${btn(primeira ? 'Entendi, vamos começar' : 'Fechar', primeira ? 'guiaOk' : 'fechar')}</div>`;
}

// ---------- ALUNO
const ABAS_AL = [['hoje', '🏠', 'Hoje'], ['semana', '📅', 'Semana'], ['aulas', '📚', 'Aulas'], ['edital', '📋', 'Edital'], ['mentor', '💬', 'Mentor'], ['mais', '👤', 'Mais']];
function renderAluno() {
  const a = aluno(R.alunoId); if (!a) { R.papel = null; return render() }
  const e = edital(a), p = planoVigente(a.id);
  const conc = ((e && e.concurso) || a.diag.concurso || 'Concurso a definir').replace(/\s*\(.*$/, '');
  const ctx = `<div class="ctx">${esc(conc)} · cargo ${esc((e && e.cargoAluno) || (a.diag.cargo && !/defini/i.test(a.diag.cargo) ? a.diag.cargo : '') || 'a definir')}${p ? ` · semana ${p.semana}` : ''}</div>`;
  topo('Olá, ' + a.nome, { hoje: R.estudo ? (R.quiz ? 'Questões da tarefa' : 'Estudando agora') : 'Seu dia de estudos', semana: 'Seu plano da semana', aulas: R.quiz ? 'Questões comentadas' : R.flash ? 'Revisão com flashcards' : 'Suas aulas', edital: 'Seu edital', mentor: 'Fale com o mentor', mais: 'Sua conta', extras: 'Questões extras', evolucao: 'Sua evolução', erros: 'Caderno de erros' }[R.aba], '', ctx);
  document.body.classList.toggle('home', (R.aba === 'hoje' || R.aba === 'evolucao' || R.aba === 'erros') && !R.estudo && !R.quiz && !R.flash && !!p);
  $('nav').classList.remove('hidden');
  $('nav').style.gridTemplateColumns = `repeat(${ABAS_AL.length},1fr)`;
  $('nav').innerHTML = ABAS_AL.map(([k, i, l]) => `<button type="button" class="navb ${R.aba === k ? 'on' : ''}" data-a="aba" data-k="${k}"><span>${i}</span>${l}</button>`).join('');
  $('conteudo').innerHTML = faixaPrevia(a) + (R.quiz ? telaQuiz(a) : R.flash ? telaFlash(a) : R.aba === 'hoje' && R.estudo ? telaEstudo(a) : TA[R.aba](a));
}

function proximaTarefa(p) {
  const pd = proximoDia(p); if (!pd) return null;
  for (const di of [pd]) for (const t of di.tarefas) { if (t.estado !== 'ativa' || SEM_REGISTRO.includes(t.tipo)) continue; const r = regDaTarefa(t.id); if (!r || r.status !== 'concluida') return { t, di, r } }
  return null;
}
function cardTarefa(t, di, r, aluno_ = true) {
  const tp = topico(aluno(R.alunoId), t.topicoId);
  return `<div class="tbody"><span class="tp tp-${t.tipo}">${TIPOS[t.tipo]}</span>${t.prio === 'alta' ? ' ' + tag('prioridade alta', 'bad') : ''}
    <div class="ttx"><b>${esc(t.disc)}</b>${t.assunto ? ' · ' + esc(t.assunto) : ''}${t.qtdQ ? ` · ${t.qtdQ} questões` : ''}</div>
    ${tp && !(t.assunto && nomeTop(tp).toLowerCase().includes(t.assunto.toLowerCase())) ? `<div class="small ed">📋 ${esc(nomeTop(tp))}</div>` : ''}${t.instr ? `<div class="small">${esc(t.instr)}</div>` : ''}${matLinha(t.matId)}</div>`;
}

const TA = {
  hoje(a) {
    const d = a.diag || {};
    if (!d.status || d.status === 'pendente' || d.status === 'rascunho') return `<div class="card next"><div class="lbl">PRÓXIMA AÇÃO</div><h3>Responda o diagnóstico inicial</h3><div class="wd">É com ele que o mentor monta o seu plano. ${d.status === 'rascunho' ? 'Você tem um rascunho salvo.' : 'Leva uns 10 minutos.'}</div><div class="row">${btn(d.status === 'rascunho' ? 'Continuar o diagnóstico' : 'Começar o diagnóstico', 'diag')}</div></div>`;
    const p = planoVigente(a.id);
    if (!p) return `<div class="card next"><div class="lbl">AGUARDANDO O MENTOR</div><h3>Seu plano está sendo preparado</h3><div class="wd">Diagnóstico enviado em ${fmtDH(d.enviadoEm)}. O plano aparece aqui quando o mentor liberar.</div></div>${pendAluno(a)}`;
    const nx = proximaTarefa(p);
    const ts = p.pub.dias.flatMap(di => di.tarefas.filter(t => t.estado === 'ativa' && !SEM_REGISTRO.includes(t.tipo)));
    const rs = ts.map(t => regDaTarefa(t.id)).filter(Boolean);
    const conc = rs.filter(r => r.status === 'concluida').length, parc = rs.filter(r => r.status === 'parcial').length;
    const regsSem = regsDoPlano(p), prev = ts.reduce((s, t) => s + (+t.min || 0), 0), real = regsSem.reduce((s, r) => s + (+r.tempo || 0), 0);
    const q = somaQ(regsSem), revF = rs.filter(r => r.tipo === 'revisao' && r.status === 'concluida').length, revP = ts.filter(t => t.tipo === 'revisao').length;
    const dv = devolutivaDe(p.id);
    const hojeDia = proximoDia(p), nHoje = hojeDia ? nDia(p.pub.dias, hojeDia) : 0;
    return `${hojeDia ? cartaoDia(a, p, hojeDia) : `<div class="alerta ok">Você fez todos os dias da semana ${p.semana}. Agora preencha o formulário semanal na aba Mentor.</div>`}
      <div class="row" style="margin:-2px 0 6px">${lnk('❓ Como estudar aqui', 'guia')}${lnk('📅 Ver a semana inteira', 'aba', { k: 'semana' })}</div>
      ${cartaoRevisao(a, true)}${cartaoEdital(a)}
      ${pendAluno(a)}
      <div class="sec">Sua semana ${p.semana}</div>
      <div class="stats s4">${stat(`${conc}/${ts.length}`, 'tarefas concluídas')}${stat(minH(real), 'de ' + minH(prev) + ' previstos')}${stat(q.tot ? q.tot : '—', q.tot ? 'questões' : 'sem questões')}${stat(dv && dv.status === 'enviada' ? 'Recebida' : 'Aguardando', 'devolutiva')}</div>
      <div class="small" style="margin:-2px 4px 10px">${plural(parc, 'tarefa parcial', 'tarefas parciais')} · revisões feitas: ${revF} de ${revP}</div>
      <details class="card dt"><summary><span>Resultado das questões da semana</span><span class="small">${q.tot ? plural(q.tot, 'questão', 'questões') + ' · ver por condição' : 'sem registros'}</span></summary>${tabCond(regsSem)}${segTxt(q)}<div class="small nota">Tarefa concluída mostra que você cumpriu o plano, não que domina o assunto.</div></details>`;
  },
  semana(a) {
    const ps = planosLib(a.id);
    if (!ps.length) return `<div class="alerta info">Nenhum plano liberado para você ainda. ${a.diag.status === 'enviado' ? 'O mentor está analisando seu diagnóstico.' : ''}</div>`;
    const p = ps.find(x => x.id === R.verPlano) || planoVigente(a.id) || ps[ps.length - 1];
    const tot = p.pub.dias.reduce((s, d) => s + somaDia(d), 0);
    return `${ps.length > 1 ? `<div class="tabs">${ps.map(x => `<button type="button" class="${x.id === p.id ? 'on' : ''}" data-a="verPlano" data-id="${x.id}">Semana ${x.semana}${x.status === 'encerrado' ? ' ✓' : ''}</button>`).join('')}</div>` : ''}
      <div class="card"><div class="tags" style="margin:0 0 6px">${tag(p.status === 'encerrado' ? 'Encerrado' : 'Liberado', p.status === 'encerrado' ? '' : 'ok')}${tag('versão ' + p.pub.versao, 'blue')}${!edital(a) || !edital(a).cargoAluno ? tag('plano provisório: cargo não definido', 'gold') : ''}</div>
      <h3>Semana ${p.semana} · ${plural(p.pub.dias.length, 'dia', 'dias')} de estudo</h3><div class="wd"><b>Objetivo:</b> ${esc(p.pub.objetivo || '—')}</div><div class="small" style="margin-top:6px">Liberado em ${fmtDH(p.pub.liberadoEm)} · ${minH(tot)} planejados no total</div>
      ${p.historico.length > 1 ? `<details style="margin-top:8px"><summary class="small">Histórico de versões</summary>${p.historico.map(h => `<div class="small" style="margin-top:6px"><b>v${h.versao}</b> · ${fmtDH(h.em)}: ${esc(h.mudancas)}${h.motivo ? ' Motivo: ' + esc(h.motivo) : ''}</div>`).join('')}</details>` : ''}</div>
      ${p.pub.dias.map(di => diaHtml(a, p, di, true)).join('')}
      ${descansoHtml(a)}
      <div class="row">${btn('Registrar questões fora do plano', 'regAvulso', {}, 'alt')}</div>`;
  },
  edital(a) { return editalHtml(a, false) },
  mentor(a) {
    const p = planoVigente(a.id) || planosLib(a.id).slice(-1)[0];
    const sf = p && semanalDe(p.id), devs = DB.devolutivas.filter(d => d.alunoId === a.id && d.status === 'enviada').sort((x, y) => y.enviadaEm.localeCompare(x.enviadaEm));
    const duvs = DB.duvidas.filter(d => d.alunoId === a.id).sort((x, y) => (y.msgs.slice(-1)[0]?.em || '').localeCompare(x.msgs.slice(-1)[0]?.em || ''));
    const rels = DB.relatorios.filter(r => r.alunoId === a.id);
    return `
      <div class="sec">Formulário semanal</div><div class="card">${!p ? '<div class="wd">Disponível quando houver um plano liberado.</div>' : sf && sf.status === 'enviado' ? `<div class="wt">Semana ${p.semana}: enviado ✓</div><div class="wd">Em ${fmtDH(sf.enviadoEm)}. O mentor analisa e devolve a devolutiva.</div><div class="row">${btn('Ver respostas', 'semanal', { p: p.id }, 'alt sm')}</div>` : `<div class="wt">Semana ${p.semana}</div><div class="wd">${sf ? 'Rascunho salvo. ' : ''}Os números da semana já vêm dos seus registros.</div><div class="row">${btn(sf ? 'Continuar o formulário' : 'Preencher o formulário', 'semanal', { p: p.id })}</div>`}</div>
      <div class="sec">Devolutivas</div>${devs.length ? devs.map(d => { const pl = DB.planos.find(x => x.id === d.planoId); return `<div class="card"><div class="tags" style="margin:0 0 6px">${tag('Semana ' + (pl ? pl.semana : '?'), 'navy')}${tag('enviada em ' + fmtDH(d.enviadaEm), 'ok')}</div><div class="pre">${esc(d.texto)}</div></div>` }).join('') : '<div class="card"><div class="wd">Nenhuma devolutiva recebida ainda.</div></div>'}
      <div class="sec">Dúvidas ${duvs.filter(aguardaMentor).length ? tag(duvs.filter(aguardaMentor).length + ' aguardando o mentor', 'gold') : ''}</div>
      <div class="card">${duvs.length ? duvs.map(d => `<button type="button" class="li" data-a="duvida" data-id="${d.id}"><div class="grow"><div class="wt" style="font-size:14px">${esc(d.assunto)}</div><div class="small">${plural(d.msgs.length, 'mensagem', 'mensagens')} · ${fmtDH(d.msgs.slice(-1)[0]?.em)}</div></div>${d.status === 'resolvida' ? tag('resolvida', 'ok') : aguardaMentor(d) ? tag('aguardando mentor', 'gold') : tag('respondida', 'blue')}</button>`).join('') : '<div class="wd">Nenhuma dúvida enviada.</div>'}<div class="row">${btn('Nova dúvida', 'novaDuvida')}</div></div>
      <div class="sec">Relatórios semanais</div><div class="card">${rels.length ? rels.map(r => `<button type="button" class="li" data-a="verRel" data-id="${r.id}"><div class="grow"><div class="wt" style="font-size:14px">${relTitulo(r)}</div><div class="small">Gerado em ${fmtDH(r.geradoEm)} · revisão ${r.revisao}</div></div>${r.analise && r.analise.publicada ? tag('com análise do mentor', 'ok') : tag('só dados', '')}</button>`).join('') : '<div class="wd">O mentor gera o relatório no fim de cada semana.</div>'}</div>`;
  },
  mais(a) {
    const d = a.diag || {}, mud = DB.mudancas.filter(m => m.alunoId === a.id);
    return `<div class="sec">Diagnóstico</div><div class="card"><div class="wt">${{ analisado: 'Analisado pelo mentor ✓', enviado: 'Enviado, aguardando análise', rascunho: 'Rascunho salvo', pendente: 'Não respondido' }[d.status || 'pendente']}</div>${d.enviadoEm ? `<div class="small">Enviado em ${fmtDH(d.enviadoEm)}</div>` : ''}
      <div class="row">${btn(d.status === 'enviado' || d.status === 'analisado' ? 'Ver respostas' : 'Responder', 'diag', {}, 'alt sm')}${d.status === 'enviado' || d.status === 'analisado' ? btn('Informar mudança na rotina', 'mudanca', {}, 'sm') : ''}</div>
      ${mud.length ? `<div style="margin-top:8px">${mud.map(m => `<div class="small" style="margin-top:4px">${fmtDH(m.em)} · ${esc(m.texto)} ${m.status === 'pendente' ? tag('aguardando mentor', 'gold') : tag('analisada', 'ok')}${m.resposta ? `<br>Mentor: ${esc(m.resposta)}` : ''}</div>`).join('')}</div><div class="small" style="margin-top:6px">Uma mudança informada não altera o plano já liberado. O mentor analisa e ajusta, se for o caso.</div>` : ''}</div>
      <div class="row">${btn('❓ Como estudar aqui', 'guia', {}, 'alt sm')}</div>
      <div class="sec">Meus registros</div><div class="card">${listaRegs(a, true, 5)}</div>
      <details class="card dt"><summary><span>Materiais das suas tarefas</span><span class="small">abrir lista</span></summary>${matsDoAluno(a)}</details>
      ${contaHtml()}`;
  }
};

function pendAluno(a) {
  const l = [];
  const p = planoVigente(a.id);
  if (p && !(semanalDe(p.id) || {}).enviadoEm && !proximoDia(p)) l.push('Enviar o formulário semanal (aba Mentor).');
  DB.duvidas.filter(d => d.alunoId === a.id && d.status === 'aberta' && !aguardaMentor(d)).forEach(d => l.push(`O mentor respondeu sua dúvida “${d.assunto}”.`));
  if (p) { const px = proximoDia(p), np = px ? nDia(p.pub.dias, px) : p.pub.dias.length + 1; const ant = p.pub.dias.slice(0, np - 1).map((di, i) => [i + 1, ativasDia(di).filter(t => (regDaTarefa(t.id) || {}).status !== 'concluida').length]).filter(x => x[1]); ant.forEach(([n, q]) => l.push(`Dia ${n}: ${plural(q, 'tarefa ficou', 'tarefas ficaram')} sem concluir. Registre o que fez ou avise o mentor.`)) }
  return l.length ? `<div class="sec">Pendências</div><div class="card">${l.map(x => `<div class="li"><span>📌</span><div class="grow wd">${esc(x)}</div></div>`).join('')}</div>` : '';
}
function descansoTxt(a) { const dd = a.diag && a.diag.descanso; return dd === '' || dd == null ? '' : 'Seu dia de descanso é ' + DSEM[dd].toLowerCase() + '.' }
function descansoHtml(a) { const dd = a.diag && a.diag.descanso; return `<div class="dia descanso"><div class="diah"><div class="ddot" style="background:#8A93A3"><small>PAUSA</small>😴</div><div class="dinfo"><b>Dias sem data marcada</b><div class="small">Faça na ordem: Dia 1, Dia 2, Dia 3… Se pular um dia, continue do próximo dia pendente.${dd === '' || dd == null ? '' : ` Seu descanso informado: ${DSEM[dd].toLowerCase()}.`} O descanso não é usado para recuperar atraso.</div></div></div></div>` }

function diaHtml(a, p, di, modoAluno, sempreAberto) {
  const lista = p.pub && p.pub.dias.some(x => x.id === di.id) && modoAluno !== 'editor' ? p.pub.dias : p.dias, n = nDia(lista, di), px = proximoDia(p), eProx = !!px && px.id === di.id;
  const k = 'dia' + di.id, ab = sempreAberto || (R.abertos[k] ?? eProx);
  const ts = di.tarefas.filter(t => t.estado === 'ativa' && !SEM_REGISTRO.includes(t.tipo));
  const ok = ts.length && ts.every(t => (regDaTarefa(t.id) || {}).status === 'concluida');
  const soma = somaDia(di), disp = limiteDia(a, di);
  return `<div class="dia ${ok ? 'ok' : eProx ? 'hoje' : ''}">${sempreAberto ? '' : `<button type="button" class="diah" data-a="tg" data-k="${k}" data-def="${eProx ? 1 : 0}" aria-expanded="${ab}">`}${sempreAberto ? '<div class="diah">' : ''}<div class="ddot"><small>DIA</small>${n}</div><div class="dinfo"><b>${esc(di.titulo || 'Dia ' + n)}</b><div class="small">Dia ${n} · ${minH(soma)}${eProx ? ' · próximo a fazer' : ''}</div></div>${ok ? tag('✓ concluído', 'ok') : `<span class="small">${ts.filter(t => (regDaTarefa(t.id) || {}).status === 'concluida').length}/${ts.length}</span>`}${sempreAberto ? '</div>' : `<span class="small">${ab ? '▴' : '▾'}</span></button>`}
    ${ab ? `<div class="diab">${di.tarefas.map(t => tarefaLinha(a, p, t, modoAluno)).join('')}<div class="soma ${disp && soma > disp ? 'over' : ''}">Soma do dia: ${soma} min${disp ? ` · limite do dia: ${disp} min${soma > disp ? ` · passou ${soma - disp} min` : ''}` : ''}</div></div>` : ''}</div>`;
}
function tarefaLinha(a, p, t, modoAluno) {
  const r = regDaTarefa(t.id), semReg = SEM_REGISTRO.includes(t.tipo);
  const est = t.estado !== 'ativa' ? `<span class="st st-${t.estado}">${t.estado === 'cancelada' ? 'Cancelada' : 'Substituída'}</span>` : semReg ? '' : stReg(r ? r.status : 'sem');
  return `<div class="tar ${t.tipo} ${t.estado !== 'ativa' ? 'cancel' : ''}"><div class="tmin"><b>${t.min}</b>min</div>${cardTarefa(t, null, r)}<div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">${est}
    ${t.estado !== 'ativa' && t.motivo ? `<span class="small" style="max-width:120px;text-align:right">${esc(t.motivo)}</span>` : ''}
    ${modoAluno && !semReg && t.estado === 'ativa' ? `<button type="button" class="btn sm ${r ? 'alt' : ''}" data-a="registrar" data-t="${t.id}" data-p="${p.id}">${r ? 'Corrigir' : 'Registrar'}</button>` : ''}
    ${r && r.q && r.q.tot ? `<span class="small">${r.q.ac}/${r.q.tot} · ${r.q.consulta === 'sem' ? 'sem' : 'com'} consulta</span>` : ''}</div></div>`;
}
function listaRegs(a, editavel, lim) {
  const rs = regsDe(a.id).sort((x, y) => y.atualizadoEm.localeCompare(x.atualizadoEm));
  if (!rs.length) return '<div class="wd">Nenhum registro ainda.</div>';
  if (lim && rs.length > lim) { const k = 'regs' + a.id; if (!R.abertos[k]) return linhasReg(a, rs.slice(0, lim), editavel) + `<div class="row">${lnk('Ver todos os ' + rs.length + ' registros', 'tg', { k, def: 0 })}</div>` }
  return linhasReg(a, rs, editavel);
}
function linhasReg(a, rs, editavel) {
  return rs.map(r => { const tp = topico(a, r.topicoId); return `<div class="li"><div class="grow"><div class="wt" style="font-size:13.5px">${(() => { const pl = plano(r.planoId), n = pl && r.tarefaId ? diaDaTarefa(pl, r.tarefaId) : 0; return pl ? `Semana ${pl.semana}${n ? ' · Dia ' + n : ''} · ` : '' })()}${TIPOS[r.tipo] || 'Questões avulsas'} · ${esc(r.disc || '')}</div><div class="small">feito em ${fmtDC(r.data)} · ${stReg(r.status)} · ${r.tempo || 0} min${r.q && r.q.tot ? ` · ${r.q.ac}/${r.q.tot} (${r.q.consulta === 'sem' ? 'sem' : 'com'} consulta, ${r.q.origem})` : ''}${tp ? ' · ' + esc(nomeTop(tp)) : ''}${r.correcoes ? ` · corrigido ${plural(r.correcoes, 'vez', 'vezes')}` : ''}</div>${r.pendente ? `<div class="small">Pendente: ${esc(r.pendente)}</div>` : ''}</div>${editavel ? `<button type="button" class="btn sm alt" data-a="editarReg" data-id="${r.id}">Corrigir</button>` : ''}</div>` }).join('');
}
function matsDoAluno(a) {
  const ids = new Set(planosLib(a.id).flatMap(p => p.pub.dias.flatMap(d => d.tarefas.map(t => t.matId))).filter(Boolean));
  if (!ids.size) return '<div class="wd">Nenhum material vinculado às suas tarefas.</div>';
  return [...ids].map(id => matLinha(id)).join('') + '<div class="small" style="margin-top:8px">Materiais ligados às tarefas do seu plano.</div>';
}

// ---------- edital (aluno e mentor)
function editalHtml(a, mentor) {
  const e = edital(a);
  if (!e) return `<div class="card"><h3>Nenhum edital cadastrado</h3><div class="wd">${a.diag.situacao === 'antes' ? 'Você informou que estuda antes do edital. ' : ''}${mentor ? 'Cadastre o edital e anexe o PDF quando houver. Depois, confira e transforme o conteúdo numa lista acompanhável.</div><div class="row">' + btn('Cadastrar e anexar edital', 'editalForm') + '</div></div>' : 'O mentor cadastra o seu edital e transforma o conteúdo numa lista acompanhável. Se saiu edital novo, mande o link em “Fale com o mentor”.</div></div>'}`;
  const pg = progressoTopicos(a);
  const discs = [...new Set(pg.lista.map(x => x.t.disc))];
  // marcação discreta de andamento em cada tópico
  const ic = x => x.teoria === 'concluida' ? '<b class="tpi ok" title="Teoria concluída">✓</b>' : x.teoria === 'nao' ? '<b class="tpi" title="Teoria não iniciada">○</b>' : '<b class="tpi and" title="Teoria em andamento">◐</b>';
  const dm = (typeof dominioPorTopico === 'function' && dominioPorTopico(a)) || {};
  const marca = x => `${chipDom(dm[x.t.id])}${x.q.tot ? `<span class="tpq">${x.q.tot} q · ${pctTxt(x.q.ac, x.q.tot)}</span>` : ''}${x.precisaRev ? '<span class="tpr" title="Precisa de revisão">revisar</span>' : ''}${x.duv.length ? `<span class="tpq" title="Dúvidas">💬${x.duv.length}</span>` : ''}`;
  const conf = x => mentor ? `<div>${lnk(x.t.teoriaConfirmada ? 'desfazer confirmação' : x.teoria === 'aulasFeitas' ? '✓ confirmar teoria' : 'confirmar teoria', 'confTeoria', { id: x.t.id })}</div>` : '';
  const linha = (x, txt, sub) => `<div class="tpl${sub ? ' sub' : ''}">${ic(x)}<div class="grow"><div>${esc(txt)}</div>${conf(x)}</div><div class="tpm">${marca(x)}</div></div>`;
  const lista = it => { let ult = null; return it.map(x => { let h = ''; if (x.t.sub) { if (x.t.top !== ult) h = `<div class="tpg">${esc(x.t.top)}</div>`; ult = x.t.top; return h + linha(x, x.t.sub, true) } ult = null; return linha(x, x.t.top, false) }).join('') };
  const kv = (k, v) => `<tr><td>${k}</td><td>${v}</td></tr>`;
  const sobre = `<details class="card dt" data-k="sobreEd" ${R.abertos.sobreEd ? 'open' : ''}><summary><span>Sobre este edital</span><span class="small">fonte, versão e avisos</span></summary>
    <div class="small" style="margin-top:8px">${e.conteudo.conferido ? `Lista conferida pelo mentor em ${fmtDH(e.conteudo.conferidoEm)}.` : '<b class="txt-bad">Lista ainda não conferida pelo mentor: provisória.</b>'} ${esc(e.conteudo.origem || '')}</div>
    <table class="t kv" style="margin-top:8px">
      ${kv('Concurso', esc(e.concurso))}${kv('Órgão', esc(e.orgao || '—'))}${kv('Edital de referência', esc(e.ref || '—'))}${kv('Cargo', esc(e.cargoAluno || 'Não definido: plano provisório'))}${kv('Banca', esc(e.banca || 'Não informada'))}${kv('Data da prova', e.dataProva ? fmtD(e.dataProva) : 'Não confirmada')}
      ${kv('Situação', esc(e.situacao || '—') + (e.conferidoSituacaoEm ? `<div class="small">Última conferência: ${fmtD(e.conferidoSituacaoEm)}</div>` : ''))}
      ${e.link ? kv('Link oficial', `<a href="${esc(e.link)}" target="_blank" rel="noopener">${esc(e.linkDesc || e.link)}</a>`) : ''}
      ${kv('Arquivo', e.arq ? `${btn('Abrir PDF do edital', 'abrirArq', { id: e.arq.id, n: e.arq.nome }, 'sm navy')}` : 'Edital não anexado')}
      ${e.retificacoes.length ? kv('Retificações', e.retificacoes.map(r => `<div style="margin-bottom:4px">${esc(r.desc)}${r.arq ? ' ' + btn('Abrir', 'abrirArq', { id: r.arq.id, n: r.arq.nome }, 'sm alt') : ''}</div>`).join('')) : ''}
      ${kv('Versão', 'versão ' + e.versao)}
    </table>
    <div class="small" style="margin-top:6px">A porcentagem soma as aulas de teoria do plano que você já concluiu em cada tópico (um tópico com 3 aulas e 1 feita conta 1/3); um tópico confirmado pelo mentor conta inteiro. Mede quanto da lista já foi estudada, não aprendizagem nem chance de aprovação. “Revisar” aparece quando houve chute, menos de 60% de acertos com 5 ou mais questões, ou dúvida aberta.</div>
    ${mentor ? `<div class="row">${btn(e.arq ? 'Substituir PDF' : 'Anexar PDF do edital', 'anexarEdital', {}, 'sm')}${btn('Editar dados', 'editalForm', {}, 'sm alt')}${btn('Incluir retificação', 'retificacao', {}, 'sm alt')}</div>
      ${e.historico.length ? `<details style="margin-top:8px"><summary class="small">Histórico do edital</summary>${e.historico.map(h => `<div class="small" style="margin-top:6px">${fmtDH(h.em)} · ${esc(h.txt)}</div>`).join('')}</details>` : ''}` : '<div class="small" style="margin-top:6px">Se saiu edital novo ou retificação, mande o link em “Fale com o mentor”.</div>'}
  </details>`;
  return `${mentor && !e.conteudo.conferido ? `<div class="alerta">Lista de tópicos ainda não conferida: o aluno vê como provisória.<div class="row">${btn('Conferir a lista', 'topicos', {}, 'sm')}${e.arq ? '' : btn('Anexar PDF', 'anexarEdital', {}, 'sm alt')}</div></div>` : ''}
    <div class="card"><div class="wt" style="font-size:15px">Você já viu ${pctVisto(pg)}% do edital</div>${barra(pctVistoN(pg), 100, 'green')}
      <div class="small" style="margin-top:6px">${pg.teoriaOk} de ${pg.n} tópicos confirmados pelo mentor · ${pg.comQ} com questões${pg.revisar ? ` · <b class="txt-bad">${pg.revisar} para revisar</b>` : ''}${e.conteudo.conferido ? '' : ' · lista provisória'}</div>
      <div class="small tpleg">✓ teoria concluída · ◐ em andamento · ○ não iniciada</div></div>
    ${discs.map(dc => { const it = pg.lista.filter(x => x.t.disc === dc), ok = it.filter(x => x.teoria === 'concluida').length, rv = it.filter(x => x.precisaRev).length; const k = 'disc' + dc; return `<details class="card dt" data-k="${esc(k)}" ${R.abertos[k] ? 'open' : ''}><summary><span>${esc(dc)}</span><span class="small"><b>${fmtPct(pctVistoN({ lista: it, n: it.length }))}%</b> · ${ok}/${it.length}${rv ? ` · <b class="txt-bad">${rv} revisar</b>` : ''}</span></summary><div class="tplist">${lista(it)}</div></details>` }).join('')}
    ${sobre}
    ${mentor && e.conteudo.conferido ? `<div class="row">${btn('Editar a lista de tópicos', 'topicos', {}, 'sm alt')}</div>` : ''}`;
}

function contaHtml() {
  if (PREVIA) return `<div class="sec">Conta do aluno</div><div class="card"><div class="wd">Aqui o aluno troca a senha e sai da conta. Na visualização essas opções ficam desligadas.</div></div>`;
  return `<div class="sec">Sua conta</div><div class="card"><div class="wd">Conectado como <b>${esc(Nuvem.eu ? Nuvem.eu.email : '')}</b>. Os seus dados ficam guardados no servidor da mentoria e aparecem em qualquer aparelho em que você entrar. Só você e o mentor veem.</div>
    <form class="f" data-f="senha" style="margin-top:8px">${fld('Nova senha', '<input type="password" name="senha" minlength="6" autocomplete="new-password" required>')}<div class="row end"><button class="btn alt sm">Trocar senha</button></div></form>
    <div class="row">${btn('Sair', 'sair', {}, 'sm red')}</div></div>`;
}
