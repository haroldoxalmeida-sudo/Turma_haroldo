'use strict';
// =====================================================================
// Aulas da mentoria: cada aula junta Teoria, Questões comentadas e Mapas
// mentais (PDFs para ler ou baixar) e Flashcards (usados aqui dentro como
// REVISÃO, com repetição espaçada). O aluno vê as aulas ligadas às tarefas
// dos planos já liberados para ele.
// Os materiais ficam em DB.materiais com m.aula = { id, titulo, disc, ordem };
// os flashcards ficam no próprio material (m.cards). O avanço do aluno nos
// cartões fica no perfil dele (a.flash), que ele mesmo pode gravar.
// =====================================================================
const PARTES = [['aula', '📖', 'Teoria'], ['questoes', '✍️', 'Questões comentadas'], ['mapa', '🧠', 'Mapas mentais'], ['flashcards', '🃏', 'Flashcards']];
const CAIXA_DIAS = [0, 1, 3, 7, 15, 30];   // caixa 1..5: daqui a quantos dias o cartão volta
const NOVOS_POR_VEZ = 12;                  // cartões novos apresentados por sessão de revisão

function aulasTodas() {
  const g = new Map();
  DB.materiais.filter(m => m.aula && m.aula.id).forEach(m => {
    if (!g.has(m.aula.id)) g.set(m.aula.id, { ...m.aula, concurso: m.concurso || '', banca: m.banca || '', partes: {} });
    g.get(m.aula.id).partes[m.tipo] = m;
  });
  return [...g.values()].sort((x, y) => (x.disc || '').localeCompare(y.disc || '') || (+x.ordem || 0) - (+y.ordem || 0) || x.titulo.localeCompare(y.titulo));
}
const aulaDe = m => m && m.aula && aulasTodas().find(x => x.id === m.aula.id);
// tarefas ativas dos planos liberados do aluno
const tarefasLib = a => planosLib(a.id).flatMap(p => p.pub.dias.flatMap(d => d.tarefas.filter(t => t.estado === 'ativa')));
function aulasDoAluno(a) {
  const ids = new Set(tarefasLib(a).map(t => t.matId).filter(Boolean)), aulas = new Set();
  ids.forEach(id => { const m = material(id); if (m && m.aula) aulas.add(m.aula.id) });
  return aulasTodas().filter(x => aulas.has(x.id));
}
function progressoAula(a, au) {
  const ids = new Set(Object.values(au.partes).map(m => m.id));
  const ts = tarefasLib(a).filter(t => ids.has(t.matId) && !SEM_REGISTRO.includes(t.tipo));
  return { n: ts.length, feitas: ts.filter(t => (regDaTarefa(t.id) || {}).status === 'concluida').length };
}

// ---------- flashcards como revisão
// os cartões de uma aula só entram na revisão depois que o aluno concluir alguma tarefa dela (a teoria vem antes)
// se a tarefa concluída indica os módulos (t.modulos), entram só os cartões desses módulos; sem indicação, a aula toda
function modulosLiberados(a, au) {
  if (PREVIA) return null;
  const ids = new Set(Object.values(au.partes).map(m => m.id)), mods = new Set();
  for (const t of tarefasLib(a)) {
    if (!ids.has(t.matId) || SEM_REGISTRO.includes(t.tipo) || (regDaTarefa(t.id) || {}).status !== 'concluida') continue;
    if (!t.modulos || !t.modulos.length) return null;          // null = todos os módulos
    t.modulos.forEach(x => mods.add(String(x)));
  }
  return mods;
}
const cartoesLiberados = (a, au) => !!PREVIA || progressoAula(a, au).feitas > 0;   // na visualização o mentor vê todos
function cartasDoAluno(a, aulaId) {
  return aulasDoAluno(a).filter(au => (!aulaId || au.id === aulaId) && cartoesLiberados(a, au)).flatMap(au => {
    const m = au.partes.flashcards; if (!m || !Array.isArray(m.cards)) return [];
    const mods = modulosLiberados(a, au);
    return m.cards.filter(c => !mods || mods.has(String(c.modulo))).map(c => ({ ...c, aulaId: au.id, aulaTit: au.titulo }));
  });
}
function revisaoDe(a, aulaId) {
  const cs = cartasDoAluno(a, aulaId), fl = a.flash || {}, h = hoje();
  return {
    total: cs.length,
    hoje: cs.filter(c => fl[c.id] && fl[c.id].prox <= h),
    novos: cs.filter(c => !fl[c.id]),
    dominados: cs.filter(c => fl[c.id] && fl[c.id].cx >= 4).length,
    vistos: cs.filter(c => fl[c.id]).length
  };
}
function iniciarFlash(a, { aula = '', modo = 'hoje' } = {}) {
  const rv = revisaoDe(a, aula), cs = cartasDoAluno(a, aula), fl = a.flash || {};
  let ids;
  if (modo === 'todos') ids = cs.map(c => c.id);
  else if (modo === 'erros') ids = cs.filter(c => fl[c.id] && fl[c.id].cx <= 1).map(c => c.id);
  else ids = [...rv.hoje.map(c => c.id), ...rv.novos.slice(0, NOVOS_POR_VEZ).map(c => c.id)];
  if (!ids.length) return toast(modo === 'erros' ? 'Nenhum cartão errado para refazer.' : 'Nada para revisar agora. Volte amanhã!');
  R.flash = { aula, modo, ids, i: 0, virado: false, ok: 0, erro: 0, voltou: {} };
  render(); scrollTo(0, 0);
}
function telaFlash(a) {
  const F = R.flash, cs = new Map(cartasDoAluno(a).map(c => [c.id, c]));
  F.ids = F.ids.filter(id => cs.has(id));
  const topo2 = `<div class="row" style="margin:0 0 8px;justify-content:space-between">${lnk('‹ Sair da revisão', 'flashSair')}<span class="small">${Math.min(F.i + 1, F.ids.length)} de ${F.ids.length}</span></div>${barra(F.i, F.ids.length, 'gold')}`;
  if (F.i >= F.ids.length) {
    const rv = revisaoDe(a, F.aula);
    return `${topo2}<div class="card fim"><div style="font-size:42px">🧠</div><h3>Revisão feita!</h3><div class="wd">Você acertou <b>${F.ok}</b> e errou <b>${F.erro}</b>. Os cartões que você errou voltam amanhã; os que você acertou voltam mais para frente.</div>
      <div class="small" style="margin-top:8px">${rv.dominados} de ${rv.total} cartões já firmes na memória.</div>
      <div class="row" style="justify-content:center">${btn('Voltar', 'flashSair', {}, 'navy')}${rv.novos.length ? btn('Mais cartões novos', 'flashIni', { aula: F.aula, modo: 'hoje' }, 'alt') : ''}</div></div>`;
  }
  const c = cs.get(F.ids[F.i]), st = (a.flash || {})[c.id];
  return `${topo2}<div class="fc ${F.virado ? 'virado' : ''}">
      <div class="fc-tags"><span>${esc(c.aulaTit)}</span>${c.tema ? `<span>${esc(c.tema)}</span>` : ''}${st ? '' : '<span class="nv">novo</span>'}</div>
      <div class="fc-q">${esc(c.frente)}</div>
      ${F.virado ? `<div class="fc-a"><div class="small">Resposta</div>${esc(c.verso)}</div>` : ''}
    </div>
    ${F.virado ? `<div class="small" style="text-align:center;margin:10px 0 6px">Você lembrou?</div><div class="fc-bt"><button type="button" class="btn red big" data-a="flashResp" data-ok="0">✗ Errei</button><button type="button" class="btn big" data-a="flashResp" data-ok="1">✓ Acertei</button></div>`
      : `<button type="button" class="btn full big navy" data-a="flashVirar" style="margin-top:12px">Mostrar a resposta</button><div class="small" style="text-align:center;margin-top:8px">Tente lembrar antes de virar o cartão.</div>`}`;
}
function cartaoRevisao(a, compacto) {
  const rv = revisaoDe(a); if (!rv.total) return '';
  const n = rv.hoje.length + Math.min(rv.novos.length, NOVOS_POR_VEZ);
  return `<div class="card revc"><div class="revc-i">🃏</div><div class="grow"><div class="wt">Revisão com flashcards</div>
    <div class="small">${n ? [rv.hoje.length ? plural(rv.hoje.length, 'cartão para revisar hoje', 'cartões para revisar hoje') : '', rv.novos.length ? plural(rv.novos.length, 'cartão novo', 'cartões novos') + ' do que você já estudou' : ''].filter(Boolean).join(' · ') : 'Tudo revisado por hoje ✓'}${compacto ? '' : ` · ${rv.dominados} de ${rv.total} firmes`}</div></div>
    ${n ? btn('Revisar', 'flashIni', { modo: 'hoje' }, 'sm') : ''}</div>`;
}
function cartaoEdital(a) {
  const pg = progressoTopicos(a); if (!pg || !pg.n) return '';
  const p = pctVisto(pg), pn = pctVistoN(pg);
  return `<button type="button" class="card edc" data-a="aba" data-k="edital"><div class="edc-n">${p}%</div><div class="grow"><div class="wt">do edital já estudado</div>${barra(pn, 100, 'green')}<div class="small">${pg.n} tópicos · toque para ver o edital</div></div></button>`;
}

// ---------- aba Aulas do aluno
TA.aulas = function (a) {
  const aulas = aulasDoAluno(a);
  if (!aulas.length) return `${cartaoEdital(a)}<div class="card"><h3>Suas aulas aparecem aqui</h3><div class="wd">Quando o mentor liberar o seu plano, cada aula vem com a teoria, as questões comentadas, os mapas mentais e os flashcards para revisar.</div></div>`;
  const discs = [...new Set(aulas.map(x => x.disc))];
  return `${cartaoEdital(a)}${cartaoRevisao(a)}
    ${discs.map(dc => `<div class="sec">${esc(dc)}</div>${aulas.filter(x => x.disc === dc).map(au => aulaCard(a, au)).join('')}`).join('')}
    <div class="small" style="margin:10px 4px">Os PDFs também podem ser baixados para estudar sem internet. Os flashcards ficam aqui dentro, porque é aqui que a revisão é contada.</div>`;
};
function aulaCard(a, au) {
  const pa = progressoAula(a, au), rv = au.partes.flashcards ? revisaoDe(a, au.id) : null;
  const linha = ([tipo, ic, nome]) => {
    const m = au.partes[tipo]; if (!m) return '';
    if (tipo === 'flashcards') return cartoesLiberados(a, au) ? `<div class="aul"><span class="aul-i">${ic}</span><div class="grow"><b>${nome}</b><div class="small">${rv.total} cartões · ${rv.dominados} firmes</div></div>${btn('Revisar', 'flashIni', { aula: au.id, modo: rv.hoje.length || rv.novos.length ? 'hoje' : 'todos' }, 'sm')}</div>`
      : `<div class="aul"><span class="aul-i">${ic}</span><div class="grow"><b>${nome}</b><div class="small">${plural((m.cards || []).length, 'cartão', 'cartões')} para revisar depois que você estudar a teoria desta aula</div></div></div>`;
    if (tipo === 'questoes') return linhaQuestoes(a, au, m);
    const ok = m.arqId || m.url;
    return `<div class="aul"><span class="aul-i">${ic}</span><div class="grow"><b>${nome}</b>${m.versao ? `<div class="small">versão ${esc(m.versao)}</div>` : ''}</div>${ok ? btn('Ler', 'abrirMat', { id: m.id }, 'sm navy') + (m.arqId ? btn('⬇', 'baixarMat', { id: m.id }, 'sm alt') : '') : '<em class="small">em breve</em>'}</div>`;
  };
  const rt = roteiroAula(a, au), q = au.partes.questoes, fc = au.partes.flashcards;
  const stats = [q && q.quiz ? `<span><b>${q.quiz.n}</b> questões</span>` : '', fc ? `<span><b>${(fc.cards || []).length}</b> flashcards</span>` : '', rt.length ? `<span><b>${rt.length}</b> ${rt.length === 1 ? 'dia' : 'partes'} de teoria</span>` : ''].filter(Boolean).join('');
  const rot = rt.length ? `<div class="aulr"><div class="aulr-t">Roteiro desta aula</div>${rt.map(({ t, n, p, di }) => { const ok = (regDaTarefa(t.id) || {}).status === 'concluida', pg = pagsDe(t); return `<div class="aulr-i ${ok ? 'ok' : ''}"><span class="aulr-n">${ok ? '✓' : 'Dia ' + n}</span><div class="grow"><b>${esc((t.assunto || '').split('·')[0].trim() || 'Teoria')}</b><div class="small">${pg.length > 1 ? `páginas ${pg[0]} a ${pg[1]} · ` : ''}${t.min} min</div></div>${acaoTarefa(t)}</div>` }).join('')}</div>` : '';
  return `<div class="card aulc"><div class="aulc-h"><div class="small">${esc(au.disc)}${au.banca ? ' · ' + esc(au.banca) : ''}</div><h3>${esc(au.titulo)}</h3>${stats ? `<div class="aulc-s">${stats}</div>` : ''}${pa.n ? `<div class="small">${pa.feitas} de ${plural(pa.n, 'tarefa', 'tarefas')} desta aula feitas</div>${barra(pa.feitas, pa.n, 'gold')}` : ''}</div>${rot}<div class="aulr-t" style="padding:10px 16px 0">Materiais completos</div>${PARTES.map(linha).join('')}</div>`;
}

// ---------- baixar PDF
async function baixarMat(id) {
  const m = material(id); if (!m || !m.arqId) return toast('Arquivo ainda não disponível.', true);
  toast('Preparando o download…');
  try {
    const blob = await Arq.get(m.arqId), u = URL.createObjectURL(blob), el = document.createElement('a');
    el.href = u; el.download = (m.titulo || 'material').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() + '.pdf';
    document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000);
  } catch (e) { toast(e.message || 'Não foi possível baixar.', true) }
}

// ---------- mentor: cadastrar aula (PDFs + flashcards)
function lerCartoes(txt) {
  let l; try { l = JSON.parse(txt) } catch { throw new Error('O arquivo de flashcards não é um JSON válido.') }
  if (l && !Array.isArray(l) && Array.isArray(l.cards)) l = l.cards;
  if (!Array.isArray(l) || !l.length) throw new Error('O arquivo de flashcards precisa ter uma lista de cartões.');
  const ids = new Set();
  return l.map((c, i) => {
    const frente = String(c.frente || c.pergunta || '').trim(), verso = String(c.verso || c.resposta || '').trim();
    if (!frente || !verso) throw new Error(`Cartão ${i + 1}: falta a frente ou o verso.`);
    let id = String(c.id || '').trim() || 'fc-' + (i + 1); while (ids.has(id)) id += '-b'; ids.add(id);
    return { id, modulo: String(c.modulo || ''), tema: String(c.tema || ''), frente, verso };
  });
}
function aulaForm(ds) {
  const au = ds.id ? aulasTodas().find(x => x.id === ds.id) : null, p = au ? au.partes : {};
  const arq = (n, tipo, rot, acc) => fld(rot, `<input type="file" name="${n}" accept="${acc}">`, p[tipo] ? (tipo === 'flashcards' ? `Já tem ${plural((p[tipo].cards || []).length, 'cartão', 'cartões')}: enviar outro substitui.` : 'Já tem arquivo: enviar outro substitui.') : '');
  sheet(`<h2>${au ? 'Editar aula' : 'Nova aula'}</h2><div class="small">Uma aula junta a teoria, as questões comentadas e os mapas mentais (PDF), os flashcards e as questões interativas (arquivos .json). O aluno vê a aula quando uma tarefa do plano liberado usa alguma parte dela.</div>
    <form class="f" data-f="aula" data-id="${au ? au.id : ''}">${fld('Título *', inp('titulo', au ? au.titulo : '', 'required placeholder="Ex.: Aula 00 · Língua Portuguesa"'))}
      <div class="g2">${fld('Disciplina *', inp('disc', au ? au.disc : '', 'required'))}${fld('Ordem', `<input name="ordem" type="number" min="0" value="${au ? +au.ordem || 0 : 0}">`)}</div>
      <div class="g2">${fld('Concurso', inp('concurso', au ? au.concurso : ''))}${fld('Banca', inp('banca', au ? au.banca : ''))}</div>
      ${arq('teoria', 'aula', '📖 Teoria (PDF)', 'application/pdf,.pdf')}${arq('questoes', 'questoes', '✍️ Questões comentadas (PDF)', 'application/pdf,.pdf')}${arq('mapa', 'mapa', '🧠 Mapas mentais (PDF)', 'application/pdf,.pdf')}${arq('flash', 'flashcards', '🃏 Flashcards (.json)', 'application/json,.json')}${camposQuiz(au)}
      <div class="row end"><button class="btn">Salvar aula</button></div></form>`);
}
async function salvarAula(f, v) {
  if (!v.titulo.trim() || !v.disc.trim()) return erroForm(f, 'Título e disciplina são obrigatórios.');
  const bt = f.querySelector('button.btn'); bt.disabled = true; bt.textContent = 'Enviando…';
  const falha = msg => { bt.disabled = false; bt.textContent = 'Salvar aula'; erroForm(f, msg) };
  const antigos = f.dataset.id ? DB.materiais.filter(m => m.aula && m.aula.id === f.dataset.id) : [];
  const info = { id: f.dataset.id || uid('aula'), titulo: v.titulo.trim(), disc: v.disc.trim(), ordem: +v.ordem || 0 };
  const file = n => f.querySelector(`[name=${n}]`).files[0];
  let cards = null; const fj = file('flash');
  let quiz = null;
  try { if (fj) cards = lerCartoes(await fj.text()); quiz = await pacoteQuestoes(f) } catch (e) { return falha(e.message) }
  const novos = [];
  try {
    for (const [n, tipo] of [['teoria', 'aula'], ['questoes', 'questoes'], ['mapa', 'mapa']]) { const fl = file(n); if (fl) novos.push([tipo, await guardarPdf(fl, 'materiais')]) }
  } catch (e) { novos.forEach(([, x]) => Arq.del(x.id)); return falha(e.message || 'Não foi possível enviar o PDF.') }
  if (quiz) { try { await Quiz.put(info.id, quiz) } catch (e) { novos.forEach(([, x]) => Arq.del(x.id)); return falha(e.message) } }
  const ant = clone(DB.materiais), trocados = [], criados = {};
  const parte = (tipo, nome) => {
    let m = antigos.find(x => x.tipo === tipo) || criados[tipo];
    if (!m) { m = criados[tipo] = { id: uid('m'), tipo, arqId: '', arqNome: '', url: '', assunto: '', cargo: '', obs: '' }; DB.materiais.push(m) }
    Object.assign(m, { titulo: `${info.titulo} · ${nome}`, disc: info.disc, concurso: v.concurso.trim(), banca: v.banca.trim(), aula: { ...info }, atualizadoEm: hoje() });
    return m;
  };
  novos.forEach(([tipo, arq]) => { const m = parte(tipo, PARTES.find(x => x[0] === tipo)[2]); if (m.arqId) trocados.push(m.arqId); m.arqId = arq.id; m.arqNome = arq.nome; m.versao = hoje() });
  if (cards) { const m = parte('flashcards', 'Flashcards'); m.cards = cards; m.versao = hoje() }
  if (quiz) { const m = parte('questoes', 'Questões comentadas'); m.quiz = { n: quiz.questoes.length, versao: agora(), textos: Object.keys(quiz.textos).length, imagens: Object.keys(quiz.imagens).length, extras: (m.quiz && m.quiz.extras) || [] } }
  antigos.forEach(m => { if (!novos.some(([t]) => t === m.tipo) && !(cards && m.tipo === 'flashcards') && !(quiz && m.tipo === 'questoes')) parte(m.tipo, PARTES.find(x => x[0] === m.tipo)[2]) });
  if (!DB.materiais.some(m => m.aula && m.aula.id === info.id)) { bt.disabled = false; bt.textContent = 'Salvar aula'; return erroForm(f, 'Envie pelo menos um arquivo.') }
  if (salvar()) { trocados.forEach(id => Arq.del(id)); fechar(); toast('Aula salva.'); render() }
  else { DB.materiais = ant; novos.forEach(([, x]) => Arq.del(x.id)); falha('Não foi possível gravar.') }
}
function aulasMentorHtml() {
  const aulas = aulasTodas();
  return `<div class="row" style="margin:0 0 10px">${btn('+ Nova aula', 'aulaForm')}${btn('+ Material avulso', 'matForm', {}, 'alt')}</div>
    ${aulas.length ? `<div class="sec">Aulas</div>${aulas.map(au => { const usos = DB.planos.flatMap(p => p.dias.flatMap(d => d.tarefas)).filter(t => Object.values(au.partes).some(m => m.id === t.matId)).length; return `<div class="card"><div class="small">${esc(au.disc)}${au.banca ? ' · ' + esc(au.banca) : ''}${au.concurso ? ' · ' + esc(au.concurso) : ''}</div><div class="wt">${esc(au.titulo)}</div>
      <div class="small" style="margin-top:4px">${PARTES.map(([t, ic, nome]) => au.partes[t] ? `${ic} ${nome}${t === 'flashcards' ? ` (${(au.partes[t].cards || []).length})` : (au.partes[t].arqId ? '' : ' (sem PDF)') + (au.partes[t].quiz ? ` (${au.partes[t].quiz.n} interativas)` : '')}` : '').filter(Boolean).join(' · ')}</div>
      <div class="small">${usos ? `Usada em ${plural(usos, 'tarefa', 'tarefas')}` : 'Ainda não usada em nenhuma tarefa: nenhum aluno vê'}</div>
      <div class="row">${au.partes.flashcards ? btn('Ver cartões', 'verCartoes', { id: au.id }, 'sm navy') : ''}${au.partes.questoes && au.partes.questoes.quiz ? btn(`+ Questões extras${(au.partes.questoes.quiz.extras || []).length ? ' (' + au.partes.questoes.quiz.extras.length + ')' : ''}`, 'extrasForm', { id: au.id }, 'sm alt') : ''}${btn('Editar', 'aulaForm', { id: au.id }, 'sm alt')}${btn('Excluir', 'aulaDel', { id: au.id }, 'sm alt')}</div></div>` }).join('')}` : ''}`;
}
function verCartoes(id) {
  const au = aulasTodas().find(x => x.id === id), cs = (au && au.partes.flashcards && au.partes.flashcards.cards) || [];
  sheet(`<h2>${esc(au.titulo)} · Flashcards</h2><div class="small">${plural(cs.length, 'cartão', 'cartões')}. Para ver como o aluno usa, abra o aluno e toque em “Ver como o aluno”.</div>${cs.map((c, i) => `<div class="card" style="margin-top:8px"><div class="small">${i + 1}${c.tema ? ' · ' + esc(c.tema) : ''}</div><div class="wt" style="font-size:14px">${esc(c.frente)}</div><div class="wd" style="margin-top:4px">${esc(c.verso)}</div></div>`).join('')}`);
}

Object.assign(A, {
  flashIni: ds => { const a = aluno(R.alunoId); if (a) iniciarFlash(a, { aula: ds.aula || '', modo: ds.modo || 'hoje' }) },
  flashVirar: () => { if (R.flash) { R.flash.virado = true; render() } },
  flashResp: ds => {
    const F = R.flash, a = aluno(R.alunoId); if (!F || !a) return;
    const id = F.ids[F.i], ok = ds.ok === '1', fl = a.flash = a.flash || {}, ant = fl[id] ? { ...fl[id] } : null;
    const cx = ok ? Math.min(5, (ant ? ant.cx : 0) + 1) : 1;
    fl[id] = { cx, prox: addD(hoje(), CAIXA_DIAS[cx]), n: (ant ? ant.n : 0) + 1, err: (ant ? ant.err : 0) + (ok ? 0 : 1), em: agora() };
    if (!salvar()) { if (ant) fl[id] = ant; else delete fl[id]; return }
    if (ok) F.ok++; else { F.erro++; if (!F.voltou[id]) { F.voltou[id] = 1; F.ids.push(id) } }   // errou: volta uma vez no fim desta sessão
    F.i++; F.virado = false; render(); scrollTo(0, 0);
  },
  flashSair: () => { R.flash = null; render(); scrollTo(0, 0) },
  baixarMat: ds => baixarMat(ds.id),
  aulaForm: ds => aulaForm(ds),
  verCartoes: ds => verCartoes(ds.id),
  aulaDel: async ds => {
    const au = aulasTodas().find(x => x.id === ds.id); if (!au) return;
    const ms = Object.values(au.partes), usos = DB.planos.flatMap(p => p.dias.flatMap(d => d.tarefas)).filter(t => ms.some(m => m.id === t.matId)).length;
    if (!(await confirmar(`Excluir a aula “${au.titulo}” e os arquivos dela?${usos ? ` Ela está ligada a ${plural(usos, 'tarefa', 'tarefas')}: elas vão mostrar “Material ainda não disponibilizado”.` : ''}`, 'Excluir'))) return;
    const ant = clone(DB.materiais); DB.materiais = DB.materiais.filter(m => !ms.includes(m));
    if (gravar('Aula excluída.')) { ms.forEach(m => m.arqId && Arq.del(m.arqId)); if (au.partes.questoes && au.partes.questoes.quiz) Quiz.del(au.id) } else DB.materiais = ant;
  }
});
Object.assign(FS, { aula: (f, v) => salvarAula(f, v) });

// ---------- ação principal de cada tarefa (dia e estudo guiado): o aluno vê na hora o que fazer
const pagsDe = t => (t.paginas && t.paginas.length ? t.paginas : ((String(t.assunto || '').match(/p[áa]ginas?\s+(\d+)\s*a\s*(\d+)/i) || []).slice(1).map(Number))).filter(Boolean);
const aulaIdDe = t => { const m = material(t.matId); return (m && (m.aula ? m.aula.id : m.parteDe)) || t.aulaId || '' };
const urlDe = t => ((String(t.instr || '').match(/https?:\/\/[^\s)]+/) || [])[0] || '').replace(/[.,;]+$/, '');
const parteDaAula = (aulaId, tipo) => { const au = aulaId && aulasTodas().find(x => x.id === aulaId); return au && au.partes[tipo] };
function acaoTarefa(t, grande) {
  const m = material(t.matId), aid = aulaIdDe(t), cls = grande ? 'big' : 'sm', b = (txt, a, d, c = '') => btn(txt, a, d, `${cls} ${c}`);
  const extra = [], pd = t.pdfDia || {}, md = k => pd[k] && material(pd[k]);
  let prin = '';
  if (t.tipo === 'flashcards') prin = b('🃏 Revisar os cartões', 'flashIni', { aula: (m && m.cards && aid) || '', modo: 'hoje' });
  else if (t.tipo === 'questoes' || t.tipo === 'simulado') {
    const q = parteDaAula(aid, 'questoes'), n = (t.numeros || []).length || (q && q.quiz && q.quiz.n) || t.qtdQ;
    if (q && q.quiz) prin = b(`✍️ Resolver ${n ? plural(n, 'questão', 'questões') : 'as questões'}`, 'quizIni', { aula: aid, ...(t.numeros && t.numeros.length ? { nums: t.numeros.join(',') } : {}) });
    const mq = md('questoes') || m;
    if (mq && (mq.arqId || mq.url)) extra.push(btn(prin ? (mq.dia ? '📄 PDF do dia' : '📄 PDF') : '📄 Abrir as questões', 'abrirMat', { id: mq.id }, prin ? 'sm alt' : `${cls} navy`));
  } else if (md('teoria')) {
    const mt = md('teoria'), mp = md('mapas');
    prin = b('📖 Estudar a teoria do dia', 'abrirMat', { id: mt.id });
    if (mp && mp.arqId) extra.push(btn('🧠 Mapas mentais do dia', 'abrirMat', { id: mp.id }, 'sm alt'));
  } else if (m && m.arqId) {
    const pg = pagsDe(t);
    prin = m.dia || pg.length < 2 ? b(m.dia ? '📖 Ler o material do dia' : '📖 Abrir a teoria', 'abrirMat', { id: m.id }) : b(`📖 Ler as páginas ${pg[0]} a ${pg[1]}`, 'lerPag', { id: m.arqId, n: m.titulo, de: pg[0], ate: pg[1] });
    const mp = parteDaAula(aid, 'mapa'); if (t.tipo === 'teoria' && mp && mp.arqId) extra.push(btn('🧠 Mapas mentais', 'abrirMat', { id: mp.id }, 'sm alt'));
  } else if (!m && urlDe(t)) prin = `<a class="btn ${cls}" href="${esc(urlDe(t))}" target="_blank" rel="noopener">⚖️ Abrir a lei atualizada</a>`;
  else if (m) return matLinha(t.matId, true, t);
  else return '';
  return `<div class="acao ${grande ? 'g' : ''}">${prin}${extra.join('')}</div>`;
}
// subtítulo curto da tarefa (o que é, de onde)
function subTarefa(t) {
  if (t.tipo === 'flashcards') { const a = aluno(R.alunoId), rv = a && revisaoDe(a); return rv && rv.total ? `${rv.hoje.length + Math.min(rv.novos.length, NOVOS_POR_VEZ)} cartões para hoje` : 'Cartões do que você já estudou' }
  return t.assunto || '';
}
// roteiro da aula: as tarefas de teoria do plano, na ordem dos dias
function roteiroAula(a, au) {
  const ids = new Set(Object.values(au.partes).map(m => m.id)), out = [];
  planosLib(a.id).forEach(p => p.pub.dias.forEach(di => di.tarefas.forEach(t => { if (t.estado === 'ativa' && ids.has(t.matId) && t.tipo === 'teoria') out.push({ t, n: nDia(p.pub.dias, di), p, di }) })));
  return out;
}
