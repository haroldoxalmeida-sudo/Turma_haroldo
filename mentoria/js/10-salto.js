'use strict';
// =====================================================================
// Próximo passo, domínio do edital, simulado curto, fechamento da semana
// e recado do mentor. Tudo calculado das respostas do aluno na plataforma.
// =====================================================================

// questão (aula:nº) -> tarefa do plano (tema e tópico do edital)
function mapaQuestoes(a) {
  const m = new Map();
  planosLib(a.id).forEach(p => p.pub.dias.forEach(d => d.tarefas.forEach(t => { if (t.estado !== 'ativa' || !(t.numeros || []).length) return; const aid = aulaIdDe(t); t.numeros.forEach(n => m.set(aid + ':' + n, t)) })));
  return m;
}
// respostas por tema (tarefa de questões), mais recentes por último
function respostasPorTema(a) {
  const mq = mapaQuestoes(a), g = new Map();
  for (const [aid, mapa] of Object.entries(a.resp || {})) for (const [n, r] of Object.entries(mapa)) {
    const t = mq.get(aid + ':' + n); if (!t) continue;
    const k = t.id; if (!g.has(k)) g.set(k, { t, aid, rs: [] }); g.get(k).rs.push({ n: +n, ...r });
  }
  g.forEach(x => x.rs.sort((p, q) => (p.em || '').localeCompare(q.em || '')));
  return [...g.values()];
}
const temaDe = t => String(t.assunto || '').replace(/^\d+\s+quest(ão|ões)\s*·\s*/i, '') || t.disc;

// ---------- 1. próximo passo: o ponto fraco, com pouca resposta não se conclui nada
const MIN_TOTAL = 8, MIN_TEMA = 4;
function pontoFraco(a) {
  const ts = respostasPorTema(a), tot = ts.reduce((s, x) => s + x.rs.length, 0);
  if (tot < MIN_TOTAL) return { pouco: true, tot };
  const c = ts.filter(x => x.rs.length >= MIN_TEMA).map(x => ({ ...x, ok: x.rs.filter(r => r.ok).length, pct: x.rs.filter(r => r.ok).length / x.rs.length })).sort((p, q) => p.pct - q.pct);
  const f = c.find(x => x.pct < 0.7);
  return f ? { ...f, tot } : { bem: true, tot, melhor: c[c.length - 1] };
}
function proximoPasso(a) {
  const pf = pontoFraco(a);
  if (pf.pouco) return `<section class="hm-pp"><div class="hm-sec">Seu próximo passo</div><div class="pp-t">Siga o dia de hoje</div><div class="small">Ainda há poucas respostas (${pf.tot} de ${MIN_TOTAL}) para apontar um ponto fraco com segurança. Conforme você resolve as questões, este quadro passa a mostrar onde focar.</div></section>`;
  if (pf.bem) return `<section class="hm-pp ok"><div class="hm-sec">Seu próximo passo</div><div class="pp-t">Bom ritmo: nenhum assunto abaixo de 70%</div><div class="small">Com ${plural(pf.tot, 'questão respondida', 'questões respondidas')}, siga o plano e faça a revisão misturada para testar a memória.</div><div class="acao">${btn('🔀 Revisão misturada', 'mista', {}, 'sm')}</div></section>`;
  const err = pf.rs.filter(r => !r.ok).map(r => r.n);
  return `<section class="hm-pp"><div class="hm-sec">Seu próximo passo</div><div class="pp-t">Reforce: ${esc(temaDe(pf.t))}</div>
    <div class="small">Você acertou ${pf.ok} de ${pf.rs.length} questões desse assunto (${Math.round(pf.pct * 100)}%). Antes de seguir, refaça as que errou e revise os cartões. Isso costuma render mais do que estudar conteúdo novo.</div>
    <div class="acao">${err.length ? btn(`✍️ Refazer ${plural(err.length, 'questão', 'questões')}`, 'quizIni', { aula: pf.aid, modo: 'erradas', nums: err.join(',') }, 'sm') : ''}${btn('🃏 Revisar os cartões', 'flashIni', { aula: pf.aid, modo: 'hoje' }, 'sm alt')}${pf.t.pdfDia && pf.t.pdfDia.teoria ? btn('📖 Rever a teoria', 'abrirMat', { id: pf.t.pdfDia.teoria }, 'sm alt') : ''}</div></section>`;
}

// ---------- 2. edital por domínio (pode subir e descer)
const DOM = [['nao', 'Não iniciado', '#B9C0CC'], ['estudado', 'Estudado', '#7AA7D9'], ['consol', 'Em consolidação', '#C9A24A'], ['dominado', 'Dominado', '#2E9E6B']];
function dominioPorTopico(a) {
  const pg = progressoTopicos(a); if (!pg) return null;
  const porT = {}; respostasPorTema(a).forEach(x => { const k = x.t.topicoId; if (!k) return; (porT[k] = porT[k] || []).push(...x.rs) });
  const out = {};
  pg.lista.forEach(x => {
    const rs = (porT[x.t.id] || []).sort((p, q) => (p.em || '').localeCompare(q.em || '')), rec = rs.slice(-8), pct = rec.length ? rec.filter(r => r.ok).length / rec.length : 0;
    let n = 'nao';
    if (x.teoria !== 'nao' || rs.length) n = 'estudado';
    if (rs.length >= MIN_TEMA && pct >= 0.6) n = 'consol';
    if (rs.length >= 8 && pct >= 0.8) n = 'dominado';
    const caiu = rs.length >= MIN_TEMA && pct < 0.6;      // errou recentemente: volta a "estudado"
    out[x.t.id] = { n, caiu, tot: rs.length, pct };
  });
  return out;
}
const chipDom = d => { if (!d) return ''; const [k, t, c] = DOM.find(x => x[0] === d.n); return k === 'nao' ? '' : `<span class="dom" style="--c:${c}" title="${d.tot ? Math.round(d.pct * 100) + '% nas últimas ' + Math.min(8, d.tot) + ' questões' : ''}">${t}${d.caiu ? ' · revisar' : ''}</span>` };
function resumoDominio(a) {
  const d = dominioPorTopico(a); if (!d) return '';
  const vs = Object.values(d), n = vs.length, cont = k => vs.filter(x => x.n === k).length;
  return `<div class="card"><h3>🧭 Domínio do edital</h3><div class="domb">${DOM.map(([k, , c]) => `<i style="flex:${cont(k) || 0};background:${c}"></i>`).join('')}</div>
    <div class="doml">${DOM.map(([k, t, c]) => `<span><b style="background:${c}"></b>${t}: ${cont(k)}</span>`).join('')}</div>
    <div class="small" style="margin-top:6px">Estudado = teoria feita. Em consolidação = 60% ou mais nas últimas questões. Dominado = 80% ou mais em pelo menos 8 questões. Se o acerto cair, o tópico volta e aparece “revisar”. Total: ${n} tópicos.</div></div>`;
}

// ---------- 3. simulado curto no formato da banca do aluno, com tempo e resultado por matéria
const SEG_POR_Q = 180;
async function iniciarSimulado(a, qtd = 10) {
  await iniciarMista(a, { qtd, titulo: 'Simulado curto' });
  if (!R.quiz || R.quiz.modo !== 'mista') return;
  const e = edital(a) || {};
  R.quiz.sim = { ini: Date.now(), lim: R.quiz.lista.length * SEG_POR_Q };
  R.quiz.mista = `${plural(R.quiz.lista.length, 'questão', 'questões')} de A a E, como na prova${e.banca ? ' do ' + e.banca : ''}. Tempo sugerido: ${Math.round(R.quiz.sim.lim / 60)} min. ${/PC-TO/i.test(e.concurso || '') ? 'Na PC-TO o erro não desconta: responda todas, mesmo na dúvida.' : 'Confira no seu edital se o erro desconta ponto.'}`;
  render();
}
function fimSimulado(a) {
  const Q = R.quiz; if (!Q || !Q.sim || Q.sim.fim) return;
  const porD = {}; Q.d.questoes.forEach(q => { const au = aulasTodas().find(x => x.id === q._aula), d = (au && au.disc) || '—', r = Q.sessao[q.numero]; const o = porD[d] = porD[d] || { n: 0, ok: 0, br: 0 }; o.n++; if (!r) o.br++; else if (r.ok) o.ok++ });
  Q.sim.fim = Date.now(); Q.sim.porD = porD;
  a.sims = [...(a.sims || []), { em: agora(), n: Q.lista.length, ok: Object.values(porD).reduce((s, x) => s + x.ok, 0), seg: Math.round((Q.sim.fim - Q.sim.ini) / 1000), porD }].slice(-20);
  salvar();
}
function simResultado(Q) {
  const s = Q.sim; if (!s || !s.porD) return '';
  const seg = Math.round((s.fim - s.ini) / 1000), mm = x => `${Math.floor(x / 60)} min ${String(x % 60).padStart(2, '0')} s`;
  return `<div class="card simr"><h3>⏱ Resultado do simulado</h3><div class="small">Tempo: ${mm(seg)} de ${mm(s.lim)} sugeridos${seg > s.lim ? ' · passou do tempo: treine o ritmo' : ''}.</div>
    ${Object.entries(s.porD).map(([d, x]) => `<div class="ev-l"><div class="ev-n"><span>${esc(d)}</span><b>${x.ok} de ${x.n}${x.br ? ` · ${x.br} em branco` : ''}</b></div><div class="ev-b"><i style="width:${x.ok / x.n * 100}%;background:${x.ok / x.n >= .7 ? '#2E9E6B' : x.ok / x.n >= .5 ? '#C9A24A' : '#C0563B'}"></i></div></div>`).join('')}</div>`;
}
let _timer = null;
function tickSim() { const Q = R.quiz, el = document.querySelector('.qtimer'); if (!Q || !Q.sim || Q.sim.fim || !el) { clearInterval(_timer); _timer = null; return } const r = Q.sim.lim - Math.round((Date.now() - Q.sim.ini) / 1000), v = Math.abs(r); el.textContent = `${r < 0 ? '+' : ''}${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; el.classList.toggle('over', r < 0) }
const _telaQuiz = telaQuiz;
telaQuiz = function (a) {
  const Q = R.quiz;
  if (Q && Q.sim && Q.i >= Q.lista.length) fimSimulado(a);
  let h = _telaQuiz(a);
  if (Q && Q.sim) {
    if (!Q.sim.fim) { h = h.replace('<div class="qchips">', '<div class="qtimer-w">⏱ <b class="qtimer">--:--</b> restantes</div><div class="qchips">'); if (!_timer) _timer = setInterval(tickSim, 1000); setTimeout(tickSim, 0) }
    else h = h.replace('<div class="card fim">', simResultado(Q) + '<div class="card fim">');
  }
  return h;
};
Object.assign(A, { simulado: () => { const a = aluno(R.alunoId); if (a) iniciarSimulado(a) } });

// ---------- 4. fechamento da semana (aluno vê o resumo; o mentor recebe o rascunho para assinar)
function resumoSemana(a, p) {
  const dias = p.pub.dias, dOk = dias.filter(diaConcluido).length, regs = regsDoPlano(p), min = regs.reduce((s, r) => s + (+r.tempo || 0), 0);
  const ini = p.liberadoEm ? p.liberadoEm.slice(0, 10) : '';
  const rs = Object.values(a.resp || {}).flatMap(o => Object.values(o)).filter(r => !ini || (r.em || '') >= ini), ok = rs.filter(r => r.ok).length;
  const pf = pontoFraco(a), err = errosDe(a).filter(x => !x.corrigida).length;
  return { dOk, nD: dias.length, min, nq: rs.length, ok, pf, err };
}
function textoFechamento(a, p) {
  const s = resumoSemana(a, p), nome = primeiroNome(a.nome), muda = [];
  if (s.pf.pouco) muda.push('Seguir o plano como está: ainda há poucas questões respondidas para mudar alguma coisa com segurança.');
  else if (s.pf.bem) muda.push('Manter o ritmo e acrescentar uma revisão misturada, porque nenhum assunto ficou abaixo de 70%.');
  else muda.push(`Começar a próxima semana com uma revisão de "${temaDe(s.pf.t)}" (${s.pf.ok} de ${s.pf.rs.length} certas), antes do conteúdo novo, porque foi o assunto com menor acerto.`);
  if (s.dOk < s.nD) muda.push(`Os ${s.nD - s.dOk} dias que faltam continuam valendo: a próxima etapa só começa depois deles, sem acumular.`);
  if (s.err) muda.push(`Refazer ${plural(s.err, 'questão', 'questões')} do caderno de erros.`);
  return `SUGESTÃO PARA REVISAR (o mentor edita e assina)\n\nOi, ${nome}! Fechamento da Etapa ${p.semana}.\n\nO QUE VOCÊ FEZ\n• ${s.dOk} de ${s.nD} dias concluídos, ${minH(s.min)} de estudo registrado.\n• ${plural(s.nq, 'questão respondida', 'questões respondidas')} na plataforma${s.nq ? `, ${Math.round(s.ok / s.nq * 100)}% de acerto` : ''}.\n\nO QUE MUDA NA PRÓXIMA SEMANA E POR QUÊ\n${muda.map(x => '• ' + x).join('\n')}\n\nQualquer dúvida, me chame pela aba Mentor.\n${MENTOR_NOME}`;
}
// no rascunho de devolutiva do mentor, acrescenta a proposta
const _rascDev = rascunhoDevolutiva;
rascunhoDevolutiva = function (a, p) { return _rascDev(a, p) + '\n\n' + textoFechamento(a, p) };

// aviso de quem parou ou caiu, na fila do mentor
const _filaDe = filaDe;
filaDe = function (a) {
  const f = _filaDe(a), pv = planoVigente(a.id); if (!pv) return f;
  const par = diasParado(a); if (par >= 3) f.push(['parou', `Parou de estudar há ${plural(par, 'dia', 'dias')}`, 'resumo']);
  const rs = Object.values(a.resp || {}).flatMap(o => Object.values(o)).sort((x, y) => (x.em || '').localeCompare(y.em || ''));
  if (rs.length >= 16) { const p = l => l.filter(r => r.ok).length / l.length, ant = p(rs.slice(-16, -8)), rec = p(rs.slice(-8)); if (rec < ant - 0.2) f.push(['parou', `Acerto caiu de ${Math.round(ant * 100)}% para ${Math.round(rec * 100)}% nas últimas questões`, 'resumo']) }
  return f;
};
GRUPOS_FILA.splice(0, 0, ['parou', 'Alunos que pararam ou caíram de rendimento']);

// ---------- 5. recado do mentor (o Haroldo escreve; há uma sugestão acolhedora para começar)
const sugestaoRecado = (a, p) => `Oi, ${primeiroNome(a.nome)}! Esta é a sua Etapa ${p.semana}. Comece pelo Dia 1 e vá no seu ritmo: o plano espera por você. Se travar em alguma questão, me mande a dúvida pela aba Mentor. Estou acompanhando o seu estudo. Vamos juntos!`;
Object.assign(A, {
  recadoForm: ds => {
    const a = aluno(ds.id), p = planoVigente(a.id) || planosDe(a.id).slice(-1)[0]; if (!p) return toast('Crie ou libere um plano antes de escrever o recado.', true);
    sheet(`<h2>Recado do mentor</h2><div class="small">Aparece no alto da tela do aluno, com o seu nome. Escreva do seu jeito.</div>
      <form class="f" data-f="recado" data-p="${p.id}"><textarea name="txt" rows="5" placeholder="Escreva aqui o seu recado para ${esc(primeiroNome(a.nome))}">${esc(p.recado || '')}</textarea>
      <div class="sug"><div class="small"><b>Sugestão</b> (só entra se você tocar em “Usar”):</div><div class="wd">${esc(sugestaoRecado(a, p))}</div>${btn('Usar a sugestão', 'usarSugRecado', {}, 'sm alt')}</div>
      <div class="row end"><button class="btn">Salvar recado</button></div></form>`);
    R._sugRec = sugestaoRecado(a, p);
  },
  usarSugRecado: () => { const t = document.querySelector('[data-f=recado] textarea'); if (t) t.value = R._sugRec || '' }
});
Object.assign(FS, {
  recado(f, v) { const p = DB.planos.find(x => x.id === f.dataset.p), ant = p.recado; p.recado = String(v.txt || '').trim(); if (p.pub) p.pub.recado = p.recado; if (salvar()) { fechar(); toast('Recado salvo.'); render() } else { p.recado = ant; erroForm(f, 'Não foi possível gravar.') } }
});
