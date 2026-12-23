// =====================================================================
// Regras de cálculo
// =====================================================================
function novaTarefa(tipo, min, o = {}) { return { id: uid('t'), tipo, min, disc: o.disc || '', assunto: o.assunto || '', topicoId: o.top || '', matId: o.mat || '', instr: o.instr || '', qtdQ: o.q || 0, prio: o.prio || 'media', estado: 'ativa', motivo: '', substituidaPor: '' } }
const PZ = () => novaTarefa('pausa', 10, { instr: 'Levante, beba água, longe do celular.', prio: 'baixa' });
const MG = m => novaTarefa('margem', m || 25, { instr: 'Folga para imprevistos. Se não usar, encerre mais cedo.', prio: 'baixa' });

// (os alunos e dados de exemplo do protótipo não existem nesta versão: tudo vem do servidor)

// ---------- consultas
const aluno = id => DB.alunos.find(a => a.id === id);
const edital = a => a && DB.editais.find(e => e.id === a.editalId);
const material = id => DB.materiais.find(m => m.id === id);
const planosDe = id => DB.planos.filter(p => p.alunoId === id).sort((a, b) => a.semana - b.semana);
const planosLib = id => planosDe(id).filter(p => p.status !== 'rascunho' && p.pub);
function planoVigente(id) { return planosLib(id).filter(p => p.status === 'liberado').pop() || null }
const regsDe = id => DB.registros.filter(r => r.alunoId === id);
const regDaTarefa = tid => DB.registros.find(r => r.tarefaId === tid);
const topico = (a, tid) => { const e = edital(a); return e && e.topicos.find(t => t.id === tid) };
const nomeTop = t => t ? t.top + (t.sub ? ' › ' + t.sub : '') : '';
const somaDia = dia => dia.tarefas.filter(t => t.estado === 'ativa').reduce((s, t) => s + (+t.min || 0), 0);
// tempo por dia: o mentor define em cada dia; sem valor, usa a disponibilidade mais comum do diagnóstico
const padraoDia = a => { const v = ((a && a.diag && a.diag.disp) || []).filter(x => +x > 0); if (!v.length) return 0; const c = {}; v.forEach(x => c[x] = (c[x] || 0) + 1); return +Object.entries(c).sort((x, y) => y[1] - x[1] || y[0] - x[0])[0][0] };
const limiteDia = (a, di) => +(di && di.limite) || padraoDia(a);
const regsDoPlano = p => DB.registros.filter(r => r.planoId === p.id);
const ativasDia = di => di.tarefas.filter(t => t.estado === 'ativa' && !SEM_REGISTRO.includes(t.tipo));
const diaConcluido = di => { const ts = ativasDia(di); return ts.length > 0 && ts.every(t => (regDaTarefa(t.id) || {}).status === 'concluida') };
// próximo dia a fazer (não depende da data de hoje): o último dia mexido, se ainda tem tarefa aberta;
// senão, o primeiro dia pendente depois dele; senão, o primeiro dia pendente da semana
function proximoDia(p) {
  if (!p || !p.pub) return null;
  const ds = p.pub.dias, pend = di => ativasDia(di).some(t => (regDaTarefa(t.id) || {}).status !== 'concluida');
  let ult = -1; ds.forEach((di, i) => { if (ativasDia(di).some(t => regDaTarefa(t.id))) ult = i });
  return (ult >= 0 && pend(ds[ult]) ? ds[ult] : null) || ds.slice(ult + 1).find(pend) || ds.find(pend) || null;
}
const nDia = (lista, di) => lista.findIndex(x => x.id === di.id) + 1;
const diaDaTarefa = (p, tid) => { const l = p ? (p.pub ? p.pub.dias : p.dias) : []; const i = l.findIndex(d => d.tarefas.some(t => t.id === tid)); return i < 0 ? 0 : i + 1 };
const semanalDe = pid => DB.semanais.find(s => s.planoId === pid);
const devolutivaDe = pid => DB.devolutivas.find(d => d.planoId === pid);
const duvAbertas = id => DB.duvidas.filter(d => d.alunoId === id && d.status === 'aberta');
const aguardaMentor = d => d.status === 'aberta' && d.msgs.length && d.msgs[d.msgs.length - 1].autor === 'aluno';
function tarefaPub(p, tid) { for (const di of (p.pub || p).dias) { const t = di.tarefas.find(x => x.id === tid); if (t) return { t, dia: di } } return null }

// ---------- validação de questões (regra única para aluno e mentor)
function validarQ(q) {
  const n = k => q[k] === '' || q[k] == null ? 0 : Number(q[k]);
  const tot = n('tot'), ac = n('ac'), er = n('er'), br = n('br');
  for (const [k, v] of [['total', tot], ['acertos', ac], ['erros', er], ['em branco', br]]) if (!Number.isInteger(v) || v < 0) return `O campo ${k} precisa ser um número inteiro, sem valor negativo.`;
  if (tot === 0 && (ac || er || br)) return 'Informe o total de questões.';
  if (ac > tot) return 'Os acertos não podem ser maiores que o total.';
  if (ac + er + br !== tot) return `Acertos + erros + em branco = ${ac + er + br}, mas o total informado é ${tot}. Confira os números.`;
  if (q.seg) { const s = q.seg, sb = n2(s.sabia), du = n2(s.duvida), ch = n2(s.chute); if ([sb, du, ch].some(v => !Number.isInteger(v) || v < 0)) return 'A segurança das respostas aceita só números inteiros, sem negativos.'; if (sb + du + ch > ac + er) return `Você marcou a segurança de ${sb + du + ch} respostas, mas respondeu ${ac + er} (questões em branco não entram).`; }
  return '';
}
const n2 = v => v === '' || v == null ? 0 : Number(v);

// soma de questões por condição. Nunca mistura condições sem dizer.
// segurança das respostas: soma só as respostas classificadas (sabia + dúvida + chute); o resto fica como "não classificadas"
function somaQ(regs) { const s = { tot: 0, ac: 0, er: 0, br: 0, n: 0, sabia: 0, duvida: 0, chute: 0, comSeg: 0, respondidas: 0, naoClass: 0 }; regs.forEach(r => { if (!r.q || !r.q.tot) return; s.tot += r.q.tot; s.ac += r.q.ac; s.er += r.q.er; s.br += r.q.br; s.n++; s.respondidas += r.q.ac + r.q.er; if (r.q.seg) { s.sabia += n2(r.q.seg.sabia) || 0; s.duvida += n2(r.q.seg.duvida) || 0; s.chute += n2(r.q.seg.chute) || 0 } }); s.comSeg = s.sabia + s.duvida + s.chute; s.naoClass = Math.max(0, s.respondidas - s.comSeg); return s }
const segFrase = q => q.comSeg ? `Segurança informada em ${plural(q.comSeg, 'resposta', 'respostas')}: sabia ${q.sabia} · dúvida ${q.duvida} · chute ${q.chute}${q.naoClass ? `. Sem classificação: ${plural(q.naoClass, 'resposta', 'respostas')} (não entram nessa conta)` : ''}.` : (q.respondidas ? `Segurança das respostas não informada (${plural(q.respondidas, 'resposta', 'respostas')} sem classificação).` : '');
const condicao = r => r.tipo === 'diagnostico' ? 'Diagnóstico' : r.tipo === 'simulado' ? 'Simulado' : (r.q.consulta === 'sem' ? 'Sem consulta' : 'Com consulta') + ' · ' + (r.q.origem === 'repetidas' ? 'repetidas' : 'novas');
const ORDEM_COND = ['Sem consulta · novas', 'Com consulta · novas', 'Sem consulta · repetidas', 'Com consulta · repetidas', 'Diagnóstico', 'Simulado'];
function porCondicao(regs) { const g = {}; regs.filter(r => r.q && r.q.tot).forEach(r => (g[condicao(r)] = g[condicao(r)] || []).push(r)); return ORDEM_COND.filter(k => g[k]).map(k => ({ cond: k, ...somaQ(g[k]) })) }

// ---------- versões com data de vigência (relatórios de períodos antigos usam o que valia na época)
const semConf = ts => clone(ts.filter(t => t.ativo)).map(({ teoriaConfirmada, ...t }) => t);
function versoesLista(e) {
  if (!e.versoes || !e.versoes.length) e.versoes = [{ n: 1, versaoEdital: e.versao, desde: e.incluidoEm || (e.historico[0] || {}).em || agora(), conferido: !!e.conteudo.conferido, motivo: 'Lista inicial', topicos: semConf(e.topicos) }];
  return e.versoes;
}
function novaVersaoLista(e, motivo) { const vs = versoesLista(e); vs.push({ n: vs.length + 1, versaoEdital: e.versao, desde: agora(), conferido: !!e.conteudo.conferido, motivo, topicos: semConf(e.topicos) }) }
const listaVigente = (e, data) => versoesLista(e).filter(v => v.desde.slice(0, 10) <= data).pop() || null;
// versão do plano que o aluno via numa data (cada liberação guarda um retrato)
function versoesPub(p) { return p.versoesPub && p.versoesPub.length ? p.versoesPub : p.pub ? [{ versao: p.pub.versao, em: p.pub.liberadoEm, dias: p.pub.dias }] : [] }
const pubEm = (p, data) => versoesPub(p).filter(v => (v.em || '').slice(0, 10) <= data).pop() || null;

// ---------- evolução no edital (cobertura dos tópicos cadastrados, não aprendizagem)
function progressoTopicos(a, ateData) {
  const e = edital(a); if (!e) return null;
  // com data: lista de tópicos e planos como estavam naquela data; sem data: situação atual
  const lv = ateData ? listaVigente(e, ateData) : null; if (ateData && !lv) return null;
  const topicosBase = lv ? lv.topicos.map(t => ({ ...t, ativo: true })) : e.topicos.filter(t => t.ativo);
  const diasDe = p => { if (!ateData) return p.pub.dias; const v = pubEm(p, ateData); return v ? v.dias : [] };
  const confDe = t => { const cur = e.topicos.find(x => x.id === t.id), c = cur && cur.teoriaConfirmada; return c && (!ateData || c.em.slice(0, 10) <= ateData) };
  const regs = regsDe(a.id).filter(r => !ateData || r.data <= ateData);
  const previstasRev = {};
  planosLib(a.id).forEach(p => diasDe(p).forEach(di => di.tarefas.forEach(t => { if (t.tipo === 'revisao' && t.estado === 'ativa' && t.topicoId && !(regDaTarefa(t.id) || {}).status?.match(/concluida/)) previstasRev[t.topicoId] = (previstasRev[t.topicoId] || 0) + 1 })));
  // aulas de teoria planejadas por tópico (planos já liberados)
  const aulasTeoria = {}; planosLib(a.id).forEach(p => diasDe(p).forEach(di => di.tarefas.forEach(t => { if (t.tipo === 'teoria' && t.estado === 'ativa') [t.topicoId, ...(t.topicosExtra || [])].filter(Boolean).forEach(tp => (aulasTeoria[tp] = aulasTeoria[tp] || []).push(t.id)) })));
  const lista = topicosBase.map(t => {
    const rs = regs.filter(r => r.topicoId === t.id);
    const teo = rs.filter(r => r.tipo === 'teoria');
    const aulas = aulasTeoria[t.id] || [], aulasPrev = aulas.length, aulasFeitas = aulas.filter(id => regs.some(r => r.tarefaId === id && r.status === 'concluida')).length;   // a aula pode valer para mais de um tópico (topicosExtra)
    const conf = confDe(t);
    const teoria = conf ? 'concluida' : aulasPrev && aulasFeitas === aulasPrev ? 'aulasFeitas' : teo.some(r => r.status !== 'nao') || aulasFeitas ? 'andamento' : 'nao';
    const q = somaQ(rs), qSemNovas = somaQ(rs.filter(r => r.q && r.q.consulta === 'sem' && r.q.origem === 'novas' && r.tipo !== 'diagnostico'));
    const revFeitas = rs.filter(r => r.tipo === 'revisao' && r.status === 'concluida').length;
    const duv = DB.duvidas.filter(d => d.alunoId === a.id && d.topicoId === t.id);
    const iniciado = rs.some(r => r.status !== 'nao');
    const precisaRev = q.chute > 0 || (q.tot >= 5 && q.ac / q.tot < 0.6) || duv.some(d => d.status === 'aberta');
    return { t, teoria, aulasPrev, aulasFeitas, q, qSemNovas, revFeitas, revPrev: previstasRev[t.id] || 0, duv, iniciado, precisaRev };
  });
  const n = lista.length, c = k => lista.filter(k).length;
  return { e, lista, n, iniciados: c(x => x.iniciado), teoriaOk: c(x => x.teoria === 'concluida'), aguardaConf: c(x => x.teoria === 'aulasFeitas'), comQ: c(x => x.q.tot > 0), nunca: c(x => !x.iniciado), revisar: c(x => x.precisaRev), provisorio: lv ? !lv.conferido : !e.conteudo.conferido, lista_: lv };
}
// parte do edital já vista: aulas de teoria do plano concluídas por tópico (fração); confirmado pelo mentor conta 1
const pctVistoN = pg => pg && pg.n ? (pg.lista.reduce((s, x) => s + (x.teoria === 'concluida' ? 1 : x.aulasPrev ? Math.min(1, x.aulasFeitas / x.aulasPrev) : 0), 0) / pg.n * 100) : 0;
const pctVisto = pg => fmtPct(pctVistoN(pg));
const fmtPct = v => (v > 0 && v < 10 ? Math.round(v * 10) / 10 : Math.round(v)).toString().replace('.', ',');
const TEORIA_TXT = { nao: 'não iniciada', andamento: 'em andamento', aulasFeitas: 'aulas planejadas feitas · falta o mentor confirmar', concluida: 'concluída (confirmada pelo mentor)' };
const teoriaTag = x => 'Teoria: ' + TEORIA_TXT[x.teoria] + (x.aulasPrev ? ` · ${x.aulasFeitas} de ${plural(x.aulasPrev, 'aula', 'aulas')}` : '');
const coberturaTxt = p => p && p.n ? `${p.teoriaOk} de ${p.n} tópicos com teoria concluída: ${String(pct(p.teoriaOk, p.n)).replace('.', ',')}%` : 'Sem tópicos cadastrados';

// ---------- relatório por período de datas reais (padrão: segunda a domingo), com retrato do edital
function gerarRelPeriodo(a, ini, fim) {
  const e = edital(a), regs = regsDe(a.id).filter(r => r.data >= ini && r.data <= fim);
  const ate = id => { const r = regDaTarefa(id); return r && r.data <= fim ? r : null };
  const planos = planosLib(a.id).filter(p => pubEm(p, fim) && (regs.some(r => r.planoId === p.id) || p.status === 'liberado'));
  const planosRes = planos.map(p => { const v = pubEm(p, fim), at = v.dias.flatMap(ativasDia); return { semana: p.semana, versao: v.versao, total: at.length, conc: at.filter(t => (ate(t.id) || {}).status === 'concluida').length } });
  const comTarefa = regs.filter(r => r.tarefaId), stc = s => comTarefa.filter(r => r.status === s).length;
  const diasReg = [...new Set(regs.map(r => r.data))].sort();
  const g = {}; regs.filter(r => r.q && r.q.tot).forEach(r => { const t = topico(a, r.topicoId); const k = (r.disc || '—') + '|' + (t ? nomeTop(t) : 'sem tópico') + '|' + condicao(r); (g[k] = g[k] || []).push(r) });
  const tabela = Object.entries(g).map(([k, rs]) => { const [disc, ass, cond] = k.split('|'); return { disc, ass, cond, ...somaQ(rs) } }).sort((x, y) => x.disc.localeCompare(y.disc) || x.ass.localeCompare(y.ass));
  const prog = progressoTopicos(a, fim);
  const naPer = new Set(regs.map(r => r.topicoId).filter(Boolean));
  const recorrentes = prog ? prog.lista.filter(x => regs.filter(r => r.topicoId === x.t.id && r.q && r.q.er > 0).length >= 2).map(x => nomeTop(x.t)) : [];
  const qPer = somaQ(regs), lv = prog && prog.lista_, nomeId = id => { const t = (lv ? lv.topicos : []).find(x => x.id === id) || topico(a, id); return t ? nomeTop(t) : '' };
  const mudou = e ? versoesLista(e).filter(v => v.desde.slice(0, 10) > ini && v.desde.slice(0, 10) <= fim) : [];
  const pend = planos.flatMap(p => pubEm(p, fim).dias.flatMap((di, i) => ativasDia(di).filter(t => ['parcial', 'nao', 'andamento'].includes((ate(t.id) || {}).status)).map(t => `Semana ${p.semana} · Dia ${i + 1} · ${TIPOS[t.tipo]} · ${t.disc || ''}${t.assunto ? ' (' + t.assunto + ')' : ''}${ate(t.id).pendente ? ': ' + ate(t.id).pendente : ''}`)));
  return {
    tipo: 'periodo', semEdital: !!e && !prog, aluno: a.nome, concurso: (e && e.concurso) || a.diag.concurso, cargo: (e && e.cargoAluno) || a.diag.cargo || 'não definido',
    ini, fim, diasPeriodo: Math.round((parseD(fim) - parseD(ini)) / 864e5) + 1, diasReg: diasReg.length, realizado: regs.reduce((s, r) => s + (+r.tempo || 0), 0),
    nRegs: regs.length, conc: stc('concluida'), parc: stc('parcial'), and: stc('andamento'), nao: stc('nao'), avulsos: regs.filter(r => !r.tarefaId).length, planos: planosRes,
    q: qPer, cond: porCondicao(regs), tabela,
    edital: prog ? { versao: lv.versaoEdital, lista: lv.n, desde: lv.desde, mudouNoPeriodo: mudou.map(v => ({ n: v.n, versao: v.versaoEdital, desde: v.desde, motivo: v.motivo || '' })), conferido: !!lv.conferido, em: agora(), n: prog.n, teoriaOk: prog.teoriaOk, aguardaConf: prog.aguardaConf, comQ: prog.comQ, nunca: prog.nunca, iniciados: prog.iniciados, revisar: prog.revisar, provisorio: prog.provisorio, cob: coberturaTxt(prog),
      semana: [...naPer].map(nomeId).filter(Boolean), revFeitas: regs.filter(r => r.tipo === 'revisao' && r.status === 'concluida').length, naoIniciados: prog.lista.filter(x => !x.iniciado).map(x => nomeTop(x.t)),
      topicos: prog.lista.map(x => ({ disc: x.t.disc, nome: nomeTop(x.t), teoria: x.teoria, aulasPrev: x.aulasPrev, aulasFeitas: x.aulasFeitas, qtot: x.q.tot, qac: x.q.ac, rev: x.precisaRev })) } : null,
    recorrentes, duvidas: DB.duvidas.filter(d => d.alunoId === a.id && d.criadaEm.slice(0, 10) <= fim && (d.status === 'aberta' || d.msgs.slice(-1)[0].em.slice(0, 10) >= ini)).map(d => d.assunto + (d.status === 'resolvida' ? ' (resolvida)' : '')),
    revisoes: prog ? prog.lista.filter(x => regs.some(r => r.topicoId === x.t.id && r.q && r.q.seg && n2(r.q.seg.chute) > 0)).map(x => nomeTop(x.t)) : [],
    pendencias: pend
  };
}

// ---------- relatório semanal (cálculo automático, sem interpretação)
function gerarRelatorio(a, p) {
  const e = edital(a), regs = regsDoPlano(p);
  const datas = regs.map(r => r.data).sort(), ini = datas[0] || '', fim = datas[datas.length - 1] || '';
  const tarefas = p.pub.dias.flatMap((di, i) => di.tarefas.map(t => ({ ...t, n: i + 1 })));
  const ativas = tarefas.filter(t => t.estado === 'ativa' && !SEM_REGISTRO.includes(t.tipo));
  const st = t => { const r = regDaTarefa(t.id); return r ? r.status : 'sem' };
  const conc = ativas.filter(t => st(t) === 'concluida').length, parc = ativas.filter(t => st(t) === 'parcial').length, and = ativas.filter(t => st(t) === 'andamento').length, nao = ativas.filter(t => st(t) === 'nao').length, sem = ativas.filter(t => st(t) === 'sem').length;
  const previsto = p.pub.dias.reduce((s, di) => s + somaDia(di), 0), previstoEstudo = ativas.reduce((s, t) => s + (+t.min || 0), 0);
  const realizado = regs.reduce((s, r) => s + (+r.tempo || 0), 0);
  const diasReg = [...new Set(regs.map(r => r.data))].sort();
  // por disciplina e assunto
  const g = {}; regs.filter(r => r.q && r.q.tot).forEach(r => { const t = topico(a, r.topicoId); const k = (r.disc || '—') + '|' + (t ? nomeTop(t) : 'sem tópico') + '|' + condicao(r); (g[k] = g[k] || []).push(r) });
  const tabela = Object.entries(g).map(([k, rs]) => { const [disc, ass, cond] = k.split('|'); return { disc, ass, cond, ...somaQ(rs) } }).sort((x, y) => x.disc.localeCompare(y.disc) || x.ass.localeCompare(y.ass));
  const prog = progressoTopicos(a, fim || undefined);
  const naSemana = new Set(regs.map(r => r.topicoId).filter(Boolean));
  const recorrentes = prog ? prog.lista.filter(x => regs.filter(r => r.topicoId === x.t.id && r.q && r.q.er > 0).length >= 2).map(x => nomeTop(x.t)) : [];
  const dados = {
    aluno: a.nome, concurso: (e && e.concurso) || a.diag.concurso, cargo: (e && e.cargoAluno) || a.diag.cargo || 'não definido',
    plano: `Semana ${p.semana} · versão ${p.pub.versao}`, ini, fim, objetivo: p.pub.objetivo,
    diasReg: diasReg.length, diasPlano: p.pub.dias.length, previsto, previstoEstudo, realizado, conc, parc, and, nao, sem, total: ativas.length,
    canceladas: tarefas.filter(t => t.estado !== 'ativa').length,
    q: somaQ(regs), cond: porCondicao(regs), tabela,
    edital: prog ? { n: prog.n, teoriaOk: prog.teoriaOk, comQ: prog.comQ, nunca: prog.nunca, iniciados: prog.iniciados, revisar: prog.revisar, provisorio: prog.provisorio, semana: [...naSemana].map(id => nomeTop(topico(a, id))).filter(Boolean), revFeitas: regs.filter(r => r.tipo === 'revisao' && r.status === 'concluida').length, naoIniciados: prog.lista.filter(x => !x.iniciado).map(x => nomeTop(x.t)), cob: coberturaTxt(prog) } : null,
    recorrentes, duvidas: duvAbertas(a.id).map(d => d.assunto),
    revisoes: prog ? prog.lista.filter(x => x.q.chute > 0).map(x => `${nomeTop(x.t)} (${plural(x.q.chute, 'resposta chutada', 'respostas chutadas')})`) : [],
    pendencias: ativas.filter(t => ['parcial', 'nao', 'andamento'].includes(st(t))).map(t => `Dia ${t.n} · ${TIPOS[t.tipo]} · ${t.disc || ''} ${t.assunto ? '(' + t.assunto + ')' : ''}${regDaTarefa(t.id)?.pendente ? ': ' + regDaTarefa(t.id).pendente : ''}`),
    semRegistro: sem
  };
  return dados;
}
