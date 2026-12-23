// =====================================================================
// Tela inicial do aluno com "cara de mentoria": marca, mentor presente,
// contagem para a prova, etapa em trilha, % do edital e o estudo do dia
// em destaque, cada tarefa com o seu botão.
// =====================================================================

const MARCA = 'HAROLDO CONCURSO';
const MENTOR_NOME = 'Haroldo';
const COR_DISC = [['portug', '#1F4E8C'], ['inform', '#1C6B6B'], ['lei', '#8A6A1E'], ['penal', '#7A2E3B'], ['constit', '#5B3A9E'], ['racioc', '#B4591A'], ['matem', '#B4591A']];
const corDe = t => t.tipo === 'flashcards' ? '#5B3A9E' : (COR_DISC.find(([k]) => (t.disc || '').toLowerCase().includes(k)) || [, '#14243F'])[1];
const saudacao = () => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite' };
const primeiroNome = n => String(n || '').trim().split(/\s+/)[0].replace(/^./, c => c.toUpperCase()).replace(/(?<=^.)(.*)$/, s => s.toLowerCase());
function diasAte(iso) { if (!iso) return null; const d = Math.ceil((new Date(iso + 'T12:00:00') - new Date(hoje() + 'T12:00:00')) / 86400000); return d >= 0 ? d : null }
// título curto da tarefa: o nome do módulo quando a instrução traz "(...)"
function tituloTarefa(t) {
  if (t.tipo === 'flashcards') return 'Revisão com flashcards';
  const m = String(t.instr || '').match(/\(([^)]{4,80})\)/);
  if (t.tipo === 'teoria' && m && !/https?:/.test(m[1])) return m[1];
  return (t.assunto || TIPOS[t.tipo] || '').split('·').map(s => s.trim()).filter(Boolean)[0] || TIPOS[t.tipo];
}
function metaTarefa(t) {
  const pg = pagsDe(t), out = [`${t.min} min`];
  const mt = t.pdfDia && t.pdfDia.teoria && material(t.pdfDia.teoria);
  if (t.tipo === 'teoria' && mt) out.push('só a parte do dia');
  else if (t.tipo === 'teoria' && pg.length > 1) out.push(`páginas ${pg[0]} a ${pg[1]}`);
  if ((t.tipo === 'questoes') && (t.numeros || []).length) out.push('no estilo da banca');
  if (t.tipo === 'flashcards') out.push(subTarefa(t));
  return out.join(' · ');
}
const KICK = { teoria: 'TEORIA', questoes: 'QUESTÕES', flashcards: 'REVISÃO', revisao: 'REVISÃO', simulado: 'SIMULADO', correcao: 'CORREÇÃO', diagnostico: 'DIAGNÓSTICO', acompanhamento: 'ACOMPANHAMENTO' };

function tarefaCard(a, p, di, t, i, atual) {
  const feito = blocoFeito(t), r = regDaTarefa(t.id), lei = t.tipo === 'teoria' && !t.matId && urlDe(t);
  const kick = lei ? 'LEITURA DE LEI' : `${KICK[t.tipo] || TIPOS[t.tipo].toUpperCase()}${t.disc && t.tipo !== 'flashcards' ? ' · ' + esc(t.disc.toUpperCase()) : ''}`;
  return `<div class="tk ${feito ? 'ok' : ''} ${atual ? 'at' : ''}" style="--c:${corDe(t)}">
    <div class="tk-i">${feito ? '✓' : lei ? '⚖️' : ICONE[t.tipo] || '•'}</div>
    <div class="tk-b"><div class="tk-k">${kick}</div><div class="tk-t">${esc(lei ? t.assunto : tituloTarefa(t))}</div><div class="tk-m">${esc(metaTarefa(t))}</div>
      ${acaoTarefa(t)}
      <div class="tk-f">${feito ? `<span class="tk-ok">✓ Feito${r && r.tempo ? ' · ' + r.tempo + ' min' : ''}</span>` : ''}${lnk(feito ? 'Ver o passo' : 'Passo a passo e registro ›', 'estudarEm', { p: p.id, d: di.id, i })}</div></div></div>`;
}


// ---------- questões extras: as da aula que não estão nas tarefas do plano (e as que o mentor acrescentar)
function extrasDe(a) {
  const usadas = {}; tarefasLib(a).forEach(t => { const id = aulaIdDe(t); if (id && t.numeros) (usadas[id] = usadas[id] || new Set()); if (id && t.numeros) t.numeros.forEach(n => usadas[id].add(n)) });
  return aulasDoAluno(a).map(au => {
    const q = au.partes.questoes; if (!q || !q.quiz) return null;
    const nums = Array.from({ length: q.quiz.n }, (_, i) => i + 1).filter(n => !(usadas[au.id] && usadas[au.id].has(n)));
    // extras do mentor: só as dos módulos que o aluno já estudou
    const lib = modulosLiberados(a, au), est = PREVIA || progressoAula(a, au).feitas > 0;
    const ex = (q.quiz.extras || []).filter(x => est && (!lib || !x.mod || lib.has(String(x.mod))));
    const todas = [...nums, ...ex.map(x => x.n)], rs = respDe(a, au.id);
    return { au, nums: todas, reais: ex.filter(x => x.real).length, ext: ex.length, feitas: todas.filter(n => rs[n]).length };
  }).filter(x => x && x.nums.length);
}
// sequência de dias seguidos com estudo registrado
function sequencia(a) {
  const ds = new Set(regsDe(a.id).filter(r => r.status !== 'nao').map(r => r.data)); Object.values(a.resp || {}).forEach(o => Object.values(o).forEach(x => x.em && ds.add(x.em.slice(0, 10))));
  let n = 0, d = hoje(); if (!ds.has(d)) d = addD(d, -1); while (ds.has(d)) { n++; d = addD(d, -1) } return n;
}
// desafio do dia: 1 questão extra de uma aula já estudada, a mesma o dia todo
function desafio(a) {
  const ex = extrasDe(a).filter(x => progressoAula(a, x.au).feitas > 0 || PREVIA); if (!ex.length) return null;
  const h = [...hoje()].reduce((s, c) => s * 31 + c.charCodeAt(0) >>> 0, 7), x = ex[h % ex.length], livres = x.nums.filter(n => !respDe(a, x.au.id)[n]);
  return livres.length ? { au: x.au, n: livres[h % livres.length] } : null;
}

function homeMentoria(a, p) {
  const e = edital(a), di = proximoDia(p), n = di ? nDia(p.pub.dias, di) : 0, tot = p.pub.dias.length;
  const pg = progressoTopicos(a), pct = pg && pg.n ? pctVisto(pg) : null, pctN = pg && pg.n ? pctVistoN(pg) : 0;
  const ts = p.pub.dias.flatMap(d => d.tarefas.filter(t => t.estado === 'ativa' && !SEM_REGISTRO.includes(t.tipo)));
  const conc = ts.filter(t => (regDaTarefa(t.id) || {}).status === 'concluida').length;
  const regs = regsDoPlano(p), real = regs.reduce((s, r) => s + (+r.tempo || 0), 0);
  const rs = Object.values(a.resp || {}).flatMap(o => Object.values(o)), ac = rs.filter(x => x.ok).length;
  const dProva = diasAte((e && e.dataProva) || (a.diag || {}).dataProva);
  const banca = e && e.banca, concurso = ((e && e.concurso) || (a.diag || {}).concurso || '').replace(/\s*\(.*$/, '');
  const etapa = `Etapa ${p.semana}`;
  // trilha da etapa
  const sel = (R.diaSel && p.pub.dias.find(d => d.id === R.diaSel)) || di;
  const trilha = p.pub.dias.map((d, k) => { const ok = diaConcluido(d), at = di && d.id === di.id; return `<button type="button" class="tr-d ${ok ? 'ok' : ''} ${at ? 'at' : ''} ${sel && d.id === sel.id ? 'sel' : ''}" data-a="verDia" data-d="${d.id}"><b>${ok ? '✓' : k + 1}</b><span>Dia ${k + 1}</span><small>${esc((d.titulo || '').split('·')[0].trim())}</small></button>` }).join('<i></i>') + '<i class="tr-x"></i><div class="tr-d rest"><b>☕</b><span>Dia 7</span><small>descanso</small></div>';
  const bl = di ? blocosDia(di) : [], at = di ? passoAtual(di) : 0, feitos = bl.filter(blocoFeito).length;
  const recado = p.recado || p.objetivo;
  const rv = revisaoDe(a), nRev = rv.hoje.length + Math.min(rv.novos.length, NOVOS_POR_VEZ);
  const nErr = errosDe(a).filter(x => !x.corrigida).length, est = PREVIA || aulasDoAluno(a).some(au => progressoAula(a, au).feitas > 0);
  const parado = diasParado(a), curto = di && bl.filter(blocoFeito).length < bl.length ? curtoDoDia(di) : null;
  const ex = extrasDe(a), nEx = ex.reduce((s, x) => s + x.nums.length, 0), seq = sequencia(a), dsf = desafio(a);
  return `<section class="hm-hero">
      <div class="hm-brand"><span>${MARCA}</span> · MENTORIA</div>
      <div class="hm-top"><div class="grow"><div class="hm-ola">${saudacao()}, ${esc(primeiroNome(a.nome))}!</div>
        <h1>${etapa}${di ? ` · Dia ${n} <small>de ${tot}</small>` : ' concluída'}</h1>
        <div class="hm-conc">${esc(concurso)}${banca ? ' · banca ' + esc(banca) : ''}</div></div>
        ${pct != null ? `<button type="button" class="hm-ring" data-a="aba" data-k="edital" style="--p:${Math.min(100, pctN).toFixed(1)}"><b>${pct}%</b><span>do edital</span></button>` : ''}</div>
      <div class="hm-kpis">${dProva != null ? `<div><b>${dProva}</b><span>dias para a prova</span></div>` : ''}<div><b>${conc}/${ts.length}</b><span>tarefas da etapa</span></div><div><b>${minH(real)}</b><span>de estudo</span></div><div><b>${rs.length ? Math.round(ac / rs.length * 100) + '%' : '—'}</b><span>${rs.length ? `acerto em ${rs.length} questões` : 'acerto nas questões'}</span></div></div>
    </section>
    ${recado ? `<section class="hm-mentor"><div class="hm-av">${MENTOR_NOME[0]}</div><div class="grow"><div class="hm-mt">${MENTOR_NOME} · seu mentor</div><div class="hm-msg">${esc(recado)}</div></div></section>` : ''}
    ${typeof proximoPasso === 'function' ? proximoPasso(a) : ''}
    ${seq || dsf ? `<section class="hm-mini">${seq ? `<div class="hm-chip">🔥 <b>${plural(seq, 'dia seguido', 'dias seguidos')}</b> estudando. Continue!</div>` : ''}${dsf ? `<div class="hm-chip dsf">⚡ <b>Desafio do dia:</b> 1 questão de ${esc(dsf.au.disc)} ${btn('Responder', 'quizIni', { aula: dsf.au.id, nums: String(dsf.n) }, 'sm')}</div>` : ''}</section>` : ''}
    <section class="hm-trilha"><div class="hm-sec">Sua ${etapa.toLowerCase()} · toque num dia para ver o material</div><div class="tr">${trilha}</div></section>
    ${sel && sel !== di ? secDia(a, p, sel, di) : di ? `<section class="hm-dia"><div class="hm-dh"><div class="grow"><div class="hm-sec">Seu estudo de hoje</div><h2>Dia ${n}${di.titulo ? ' · ' + esc(di.titulo.split('·').slice(1).join('·').trim() || di.titulo) : ''}</h2>
        <div class="small">${plural(bl.filter(t => !SEM_REGISTRO.includes(t.tipo)).length, 'tarefa', 'tarefas')} · ${minH(somaDia(di))} · ${feitos} de ${bl.length} feitas</div></div>
        ${btn(feitos === 0 ? '▶ Começar o estudo guiado' : `▶ Continuar · passo ${at + 1}`, 'estudar', { p: p.id, d: di.id }, 'big')}</div>
        ${barra(feitos, bl.length, 'gold')}
        ${parado >= 2 ? `<div class="alerta info">Você ficou ${plural(parado, 'dia', 'dias')} sem estudar. Nada se acumulou: a etapa segue do Dia ${n}, no seu ritmo.</div>` : ''}
        ${curto ? `<div class="hm-curto"><div class="grow"><b>⏱ Sem tempo hoje?</b> <span class="small">Faça a versão curta: ${plural(curto.n, 'questão', 'questões')} do dia e os flashcards. Mantém a sua sequência; o dia continua aberto para amanhã.</span></div>${btn('Fazer o dia curto', 'diaCurto', { d: di.id }, 'sm alt')}</div>` : ''}
        <div class="tks">${bl.map((t, i) => SEM_REGISTRO.includes(t.tipo) ? '' : tarefaCard(a, p, di, t, i, i === at)).join('')}${cartoesDia(a, di)}</div>
        <div class="small hm-dica">Dica: faça na ordem. Se não der para terminar hoje, o plano espera: amanhã você continua de onde parou.</div></section>`
      : `<section class="hm-dia"><div class="alerta ok">Você fez todos os dias da ${etapa.toLowerCase()}. Agora preencha o formulário semanal na aba Mentor.</div></section>`}
    <section class="hm-grid">
      <div class="hm-box" style="--c:#5B3A9E"><div class="hm-bi">🃏</div><div class="grow"><b>Revisão com flashcards</b><div class="small">${rv.total ? `${nRev ? plural(nRev, 'cartão para hoje', 'cartões para hoje') : 'Tudo revisado por hoje ✓'} · ${rv.dominados} de ${rv.total} firmes` : 'Os cartões entram aqui à medida que você estuda a teoria.'}</div></div>${nRev ? btn('Revisar', 'flashIni', { modo: 'hoje' }, 'sm') : ''}</div>
      <div class="hm-box" style="--c:#C0563B"><div class="hm-bi">📕</div><div class="grow"><b>Caderno de erros</b><div class="small">${nErr ? `${plural(nErr, 'questão para refazer', 'questões para refazer')}` : 'As questões que você errar ficam aqui, com o motivo do erro.'}</div></div>${nErr ? btn('Refazer', 'aba', { k: 'erros' }, 'sm') : ''}</div>
      <div class="hm-box" style="--c:#2E6F9E"><div class="hm-bi">🔀</div><div class="grow"><b>Revisão misturada</b><div class="small">12 questões de assuntos que você já estudou, sem dizer qual. Treina como na prova.</div></div>${est ? btn('Começar', 'mista', {}, 'sm') : ''}</div>
      <div class="hm-box" style="--c:#14243F"><div class="hm-bi">⏱</div><div class="grow"><b>Simulado curto</b><div class="small">10 questões de A a E, com tempo, como na prova. Resultado por matéria.</div></div>${est ? btn('Fazer', 'simulado', {}, 'sm') : ''}</div>
      <div class="hm-box" style="--c:#B4591A"><div class="hm-bi">🎯</div><div class="grow"><b>Questões extras</b><div class="small">${nEx ? `${plural(nEx, 'questão a mais', 'questões a mais')} para treinar, além das do dia` : 'As questões extras aparecem aqui conforme o mentor acrescenta.'}</div></div>${nEx ? btn('Treinar', 'aba', { k: 'extras' }, 'sm') : ''}</div>
      <div class="hm-box" style="--c:#2E6F9E"><div class="hm-bi">📈</div><div class="grow"><b>Sua evolução</b><div class="small">Dias feitos, acertos por disciplina e cartões revisados.</div></div>${btn('Ver', 'aba', { k: 'evolucao' }, 'sm alt')}</div>
      <div class="hm-box" style="--c:#1E7A4F"><div class="hm-bi">📋</div><div class="grow"><b>Seu edital</b><div class="small">${pct != null ? `${pct}% já estudado · ${pg.n} tópicos` : 'Ainda sem edital cadastrado'}</div></div>${pct != null ? btn('Ver', 'aba', { k: 'edital' }, 'sm alt') : ''}</div>
      <div class="hm-box" style="--c:#1F4E8C"><div class="hm-bi">📚</div><div class="grow"><b>Suas aulas</b><div class="small">Teoria, questões, mapas e cartões, para ler ou baixar.</div></div>${btn('Abrir', 'aba', { k: 'aulas' }, 'sm alt')}</div>
      <div class="hm-box" style="--c:#8A6A1E"><div class="hm-bi">💬</div><div class="grow"><b>Fale com o mentor</b><div class="small">Mande dúvidas sobre a matéria ou sobre o plano.</div></div>${btn('Escrever', 'aba', { k: 'mentor' }, 'sm alt')}</div>
    </section>
    ${pendAluno(a)}
    <div class="row hm-links">${lnk('❓ Como estudar aqui', 'guia')}${lnk('📅 Ver a etapa inteira', 'aba', { k: 'semana' })}</div>`;
}

const _hojeAntigo = TA.hoje;
TA.hoje = function (a) {
  const d = a.diag || {}, p = planoVigente(a.id);
  if (!p || !d.status || d.status === 'pendente' || d.status === 'rascunho') return _hojeAntigo(a);
  return homeMentoria(a, p);
};

// ---------- aba "Questões extras" (aberta pela tela inicial)
TA.extras = function (a) {
  const ex = extrasDe(a);
  return `<div class="card"><h3>🎯 Questões extras</h3><div class="wd">Para quem quer treinar mais. Elas não contam como tarefa do dia, mas o seu acerto aparece aqui. As questões das provas reais entram aqui por assunto, conforme o mentor acrescenta.</div></div>
    ${ex.length ? ex.map(x => `<div class="card exc"><div class="small">${esc(x.au.disc)}</div><div class="wt">${esc(x.au.titulo)}</div><div class="small">${x.feitas} de ${plural(x.nums.length, 'questão extra respondida', 'questões extras respondidas')}${x.reais ? ` · ${plural(x.reais, 'questão de prova real', 'questões de provas reais')}` : ''}</div>${barra(x.feitas, x.nums.length, 'gold')}<div class="row">${btn(x.feitas ? 'Continuar' : 'Treinar agora', 'quizIni', { aula: x.au.id, nums: x.nums.join(',') })}</div></div>`).join('') : '<div class="card"><div class="wd">Ainda não há questões extras para as suas aulas.</div></div>'}
    <div class="row">${btn('‹ Voltar ao início', 'aba', { k: 'hoje' }, 'alt')}</div>`;
};

// ---------- cartões ligados a um dia: os dos módulos das teorias do dia
function cartoesDia(a, di) {
  const out = [];
  di.tarefas.filter(t => t.estado === 'ativa' && t.tipo === 'teoria' && t.modulos && t.modulos.length).forEach(t => {
    const aid = aulaIdDe(t), au = aid && aulasTodas().find(x => x.id === aid), fc = au && au.partes.flashcards; if (!fc || !fc.cards) return;
    const mods = new Set(t.modulos.map(String)), cs = fc.cards.filter(c => mods.has(String(c.modulo))); if (!cs.length) return;
    const lib = modulosLiberados(a, au), ok = PREVIA || (cartoesLiberados(a, au) && (!lib || t.modulos.every(x => lib.has(String(x)))));
    out.push(`<div class="tk ${ok ? '' : 'lk'}" style="--c:#5B3A9E"><div class="tk-i">🃏</div><div class="tk-b"><div class="tk-k">FLASHCARDS · ${esc((t.disc || '').toUpperCase())}</div><div class="tk-t">${plural(cs.length, 'cartão', 'cartões')} deste dia</div>
      <div class="tk-m">${ok ? 'Para revisar o que você estudou. Voltam nos dias certos para fixar.' : 'Entram na sua revisão depois que você terminar a teoria.'}</div>
      <div class="acao">${ok ? btn('🃏 Revisar os cartões', 'flashIni', { aula: aid, modo: 'hoje' }, 'sm') : ''}${btn('👀 Ver os cartões', 'verCartoesDia', { aula: aid, mods: t.modulos.join(',') }, 'sm alt')}</div></div></div>`);
  });
  return out.join('');
}
// seção de um dia que não é o de hoje (já feito ou ainda por vir)
function secDia(a, p, d, atual) {
  const k = nDia(p.pub.dias, d), bl = blocosDia(d), feito = diaConcluido(d), feitos = bl.filter(blocoFeito).length;
  const nAt = atual ? nDia(p.pub.dias, atual) : 0, futuro = !feito && atual && k > nAt;
  return `<section class="hm-dia ${futuro ? 'fut' : ''}"><div class="hm-dh"><div class="grow"><div class="hm-sec">${feito ? 'Dia já feito' : futuro ? 'Prévia de um próximo dia' : 'Dia da etapa'}</div><h2>Dia ${k}${d.titulo ? ' · ' + esc(d.titulo.split('·').slice(1).join('·').trim() || d.titulo) : ''}</h2>
      <div class="small">${plural(bl.filter(t => !SEM_REGISTRO.includes(t.tipo)).length, 'tarefa', 'tarefas')} · ${minH(somaDia(d))} · ${feitos} de ${bl.length} feitas</div></div>
      ${btn('‹ Voltar para hoje', 'verDia', { d: '' }, 'alt')}</div>
    ${futuro ? `<div class="alerta info">Você chega neste dia depois do Dia ${nAt}. O material já está aqui para você conhecer, mas siga a ordem: o plano foi montado assim.</div>` : ''}
    <div class="tks">${bl.map((t, i) => SEM_REGISTRO.includes(t.tipo) ? '' : tarefaCard(a, p, d, t, i, false)).join('')}${cartoesDia(a, d)}</div></section>`;
}
Object.assign(A, {
  verDia: ds => { R.diaSel = ds.d || null; render(); const el = document.querySelector('.hm-dia'); if (el && ds.d) el.scrollIntoView({ behavior: 'smooth', block: 'start' }) },
  verCartoesDia: ds => {
    const au = aulasTodas().find(x => x.id === ds.aula), mods = new Set(String(ds.mods || '').split(',')), cs = ((au && au.partes.flashcards && au.partes.flashcards.cards) || []).filter(c => mods.has(String(c.modulo)));
    sheet(`<h2>Cartões deste dia</h2><div class="small">${esc(au ? au.titulo : '')} · ${plural(cs.length, 'cartão', 'cartões')}. Toque num cartão para ver a resposta.</div>${cs.map(c => `<details class="card fcv"><summary><span class="small">${esc(c.tema || '')}</span><div class="wt" style="font-size:14.5px">${esc(c.frente)}</div></summary><div class="wd">${esc(c.verso)}</div></details>`).join('')}`);
  }
});

// ---------- aba "Sua evolução"
TA.evolucao = function (a) {
  const ps = planosLib(a.id), p = planoVigente(a.id), regs = regsDe(a.id), min = regs.reduce((s, r) => s + (+r.tempo || 0), 0);
  const dias = p ? p.pub.dias : [], dOk = dias.filter(diaConcluido).length;
  const ts = ps.flatMap(x => x.pub.dias.flatMap(d => d.tarefas.filter(t => t.estado === 'ativa' && !SEM_REGISTRO.includes(t.tipo)))), tOk = ts.filter(t => (regDaTarefa(t.id) || {}).status === 'concluida').length;
  // questões respondidas na plataforma, por disciplina
  const porD = {}; aulasTodas().forEach(au => { const rs = Object.values(respDe(a, au.id)); if (!rs.length) return; const o = porD[au.disc] = porD[au.disc] || { n: 0, ok: 0 }; o.n += rs.length; o.ok += rs.filter(x => x.ok).length });
  const qn = Object.values(porD).reduce((s, x) => s + x.n, 0), qok = Object.values(porD).reduce((s, x) => s + x.ok, 0);
  const rv = revisaoDe(a), fl = a.flash || {}, rev = Object.keys(fl).length;
  const pg = progressoTopicos(a), discs = pg ? [...new Set(pg.lista.map(x => x.t.disc))] : [];
  const kpi = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`;
  const linha = (nome, v, max, txt, cor) => `<div class="ev-l"><div class="ev-n"><span>${esc(nome)}</span><b>${txt}</b></div><div class="ev-b"><i style="width:${max ? Math.min(100, v / max * 100) : 0}%;background:${cor}"></i></div></div>`;
  return `<section class="hm-hero ev"><div class="hm-brand"><span>${MARCA}</span> · SUA EVOLUÇÃO</div>
      <h1 style="margin-top:10px">${esc(primeiroNome(a.nome))}, veja o caminho que você já fez</h1>
      <div class="hm-kpis">${kpi(`${dOk}/${dias.length}`, 'dias da etapa feitos')}${kpi(`${tOk}/${ts.length}`, 'tarefas concluídas')}${kpi(minH(min), 'de estudo registrado')}${kpi(qn ? Math.round(qok / qn * 100) + '%' : '—', qn ? `acerto em ${qn} questões` : 'acerto nas questões')}</div></section>
    <div class="card"><h3>📅 Dias da etapa</h3><div class="ev-dias">${dias.map((d, k) => { const bl = blocosDia(d), f = bl.filter(blocoFeito).length; return `<div class="ev-d ${diaConcluido(d) ? 'ok' : f ? 'and' : ''}"><b>Dia ${k + 1}</b><span>${f}/${bl.length}</span></div>` }).join('')}</div></div>
    <div class="card"><h3>✍️ Questões por disciplina</h3>${qn ? Object.entries(porD).map(([d, x]) => linha(d, x.ok, x.n, `${x.ok} de ${x.n} certas · ${Math.round(x.ok / x.n * 100)}%`, x.ok / x.n >= .7 ? '#2E9E6B' : x.ok / x.n >= .5 ? '#C9A24A' : '#C0563B')).join('') : '<div class="wd">Assim que você responder questões na plataforma, o acerto de cada disciplina aparece aqui.</div>'}</div>
    <div class="card"><h3>🃏 Flashcards</h3>${rv.total ? `${linha('Cartões firmes (já voltaram várias vezes)', rv.dominados, rv.total, `${rv.dominados} de ${rv.total}`, '#5B3A9E')}<div class="small">${plural(rev, 'cartão já revisado', 'cartões já revisados')} · ${plural(rv.hoje.length, 'para revisar hoje', 'para revisar hoje')}</div>` : '<div class="wd">Os cartões entram depois que você estuda a teoria.</div>'}</div>
    ${p ? (() => { const s = resumoSemana(a, p); return `<div class="card"><h3>🗓 Sua semana</h3><div class="wd">${s.dOk} de ${s.nD} dias feitos · ${minH(s.min)} de estudo · ${plural(s.nq, 'questão', 'questões')}${s.nq ? ` · ${Math.round(s.ok / s.nq * 100)}% de acerto` : ''}.</div><div class="small" style="margin-top:6px">${s.pf.pouco ? 'Ainda há poucas respostas para apontar um ponto fraco.' : s.pf.bem ? 'Nenhum assunto abaixo de 70%. Bom ritmo!' : `Assunto para reforçar: <b>${esc(temaDe(s.pf.t))}</b> (${s.pf.ok} de ${s.pf.rs.length}).`} No fim da etapa, o ${MENTOR_NOME} manda a devolutiva dizendo o que muda na próxima semana e por quê.</div></div>` })() : ''}
    ${(a.sims || []).length ? `<div class="card"><h3>⏱ Seus simulados</h3>${a.sims.slice(-5).reverse().map(s => `<div class="ev-l"><div class="ev-n"><span>${fmtD(s.em.slice(0, 10))} · ${Math.round(s.seg / 60)} min</span><b>${s.ok} de ${s.n}</b></div><div class="ev-b"><i style="width:${s.ok / s.n * 100}%;background:#14243F"></i></div></div>`).join('')}</div>` : ''}
    ${resumoDominio(a)}
    ${pg ? `<div class="card"><h3>📋 Edital por disciplina</h3>${discs.map(dc => { const it = pg.lista.filter(x => x.t.disc === dc), v = pctVistoN({ lista: it, n: it.length }); return linha(dc, v, 100, `${fmtPct(v)}%`, '#1E7A4F') }).join('')}<div class="row">${btn('Ver o edital completo', 'aba', { k: 'edital' }, 'sm alt')}</div></div>` : ''}
    <div class="row">${btn('‹ Voltar ao início', 'aba', { k: 'hoje' }, 'alt')}</div>`;
};

// ---------- mentor: lote de questões extras de uma aula
Object.assign(A, {
  extrasForm: ds => {
    const au = aulasTodas().find(x => x.id === ds.id), ex = (au.partes.questoes.quiz.extras || []), lotes = [...new Set(ex.map(x => x.lote))];
    sheet(`<h2>Questões extras · ${esc(au.titulo)}</h2><div class="small">Opcionais para o aluno treinar mais. Numere a partir de 1001. Cada questão pode trazer "modulo": ela só aparece depois que o aluno estudar esse módulo.${lotes.length ? ` Já enviados: ${lotes.map(l => 'lote ' + l + ' (' + ex.filter(x => x.lote === l).length + ')').join(', ')}.` : ''}</div>
      <form class="f" data-f="extras" data-id="${au.id}"><label>Número do lote</label><input name="lote" type="number" min="1" value="${lotes.length ? Math.max(...lotes) + 1 : 1}" required><div class="hint">Mandar de novo o mesmo número substitui aquele lote.</div>
      <div class="g2"><div><div class="hint">Questões (.json)</div><input type="file" name="quiz" accept="application/json,.json" required></div><div><div class="hint">Textos de apoio (.json, se houver)</div><input type="file" name="quizTxt" accept="application/json,.json"></div></div>
      <div class="hint" style="margin-top:6px">Imagens (se houver)</div><input type="file" name="quizImg" accept="image/png,image/jpeg,image/webp,image/gif" multiple>
      <div class="row end"><button class="btn">Enviar lote</button></div></form>`);
  }
});
Object.assign(FS, {
  async extras(f, v) {
    const au = aulasTodas().find(x => x.id === f.dataset.id), m = au && au.partes.questoes, lote = +v.lote;
    if (!m || !m.quiz || !(lote >= 1)) return erroForm(f, 'Escolha a aula e o número do lote.');
    let pk; try { pk = await pacoteQuestoes(f) } catch (e) { return erroForm(f, e.message) }
    if (!pk) return erroForm(f, 'Envie o arquivo das questões.');
    const ruins = pk.questoes.filter(q => q.numero < 1001).map(q => q.numero); if (ruins.length) return erroForm(f, `Numere as extras a partir de 1001 (veja: ${ruins.slice(0, 5).join(', ')}).`);
    const outros = new Set((m.quiz.extras || []).filter(x => x.lote !== lote).map(x => x.n)), rep = pk.questoes.filter(q => outros.has(q.numero)).map(q => q.numero);
    if (rep.length) return erroForm(f, `Os números ${rep.join(', ')} já estão em outro lote.`);
    const bt = f.querySelector('button.btn'); bt.disabled = true; bt.textContent = 'Enviando…';
    try { await Quiz.putExtras(au.id, lote, pk) } catch (e) { bt.disabled = false; bt.textContent = 'Enviar lote'; return erroForm(f, e.message) }
    const ant = clone(m.quiz);
    m.quiz.extras = [...(m.quiz.extras || []).filter(x => x.lote !== lote), ...pk.questoes.map(q => ({ n: q.numero, mod: q.modulo || '', real: !!q.real, lote }))].sort((x, y) => x.n - y.n);
    m.quiz.versao = agora();
    if (salvar()) { fechar(); toast(`Lote ${lote}: ${plural(pk.questoes.length, 'questão extra enviada', 'questões extras enviadas')}.`); render() } else { m.quiz = ant; erroForm(f, 'Não foi possível gravar.') }
  }
});

// ---------- caderno de erros, dia curto e atraso
function errosDe(a) {
  const out = [];
  for (const [aid, mapa] of Object.entries(a.resp || {})) { const au = aulasTodas().find(x => x.id === aid); if (!au) continue; for (const [n, r] of Object.entries(mapa)) if (!r.ok || r.corrigida) out.push({ au, n: +n, r, corrigida: r.ok && !!r.corrigida }) }
  return out.sort((x, y) => (y.r.em || '').localeCompare(x.r.em || ''));
}
function diasParado(a) {
  const ds = [...new Set([...regsDe(a.id).map(r => r.data), ...Object.values(a.resp || {}).flatMap(o => Object.values(o).map(x => (x.em || '').slice(0, 10)))])].filter(Boolean).sort();
  if (!ds.length) return 0; let n = 0, d = addD(hoje(), -1); while (d > ds[ds.length - 1]) { n++; d = addD(d, -1) } return n;
}
// versão curta: até 10 questões das tarefas de questões do dia, na ordem do PDF, ainda não respondidas
function curtoDoDia(di) {
  const a = aluno(R.alunoId), nums = {}; let n = 0;
  di.tarefas.filter(t => t.estado === 'ativa' && t.tipo === 'questoes' && (t.numeros || []).length).forEach(t => { const aid = aulaIdDe(t), rs = respDe(a, aid); const livres = t.numeros.filter(x => !rs[x]); const k = livres.slice(0, Math.max(0, 10 - n)); if (k.length) { nums[aid] = [...(nums[aid] || []), ...k]; n += k.length } });
  return n ? { n, nums } : null;
}
Object.assign(A, {
  diaCurto: ds => { const a = aluno(R.alunoId), p = planoVigente(R.alunoId), di = p && p.pub.dias.find(d => d.id === ds.d), c = di && curtoDoDia(di); if (a && c) iniciarMista(a, { nums: c.nums, qtd: 10, titulo: 'Dia curto', depois: 'flash' }) },
});
const MOT = k => (MOTIVOS.find(m => m[0] === k) || [k, '❔', 'Sem motivo marcado']);
TA.erros = function (a) {
  const es = errosDe(a), abertos = es.filter(x => !x.corrigida), fechados = es.filter(x => x.corrigida);
  const cont = {}; abertos.forEach(x => cont[x.r.motivo || ''] = (cont[x.r.motivo || ''] || 0) + 1);
  const porAula = new Map(); abertos.forEach(x => { if (!porAula.has(x.au.id)) porAula.set(x.au.id, { au: x.au, l: [] }); porAula.get(x.au.id).l.push(x) });
  const dica = { conteudo: 'Volte à teoria do assunto antes de refazer.', esqueci: 'Revise os flashcards: é memória, não entendimento.', confusao: 'Compare os dois conceitos lado a lado no mapa mental.', interpretacao: 'Leia o comando duas vezes e sublinhe o que ele pede.', atencao: 'Faça mais devagar e confira a alternativa antes de responder.', banca: 'Anote a pegadinha: a banca costuma repetir o jeito de cobrar.' };
  return `<section class="hm-hero ev"><div class="hm-brand"><span>${MARCA}</span> · CADERNO DE ERROS</div><h1 style="margin-top:10px">Errar faz parte. Refazer é o que fixa.</h1>
      <div class="hm-kpis"><div><b>${abertos.length}</b><span>para refazer</span></div><div><b>${fechados.length}</b><span>já corrigidas</span></div></div></section>
    ${abertos.length ? `<div class="card"><h3>Por que você errou</h3>${Object.entries(cont).sort((x, y) => y[1] - x[1]).map(([k, n]) => { const [, ic, t] = MOT(k); return `<div class="ev-l"><div class="ev-n"><span>${ic} ${esc(t)}</span><b>${n}</b></div><div class="ev-b"><i style="width:${n / abertos.length * 100}%;background:#C0563B"></i></div>${k && dica[k] ? `<div class="small">${dica[k]}</div>` : ''}</div>` }).join('')}${cont[''] ? '<div class="small" style="margin-top:6px">Dica: ao errar, toque no motivo. Assim o caderno mostra onde está o problema.</div>' : ''}</div>
      ${[...porAula.values()].map(({ au, l }) => `<div class="card exc"><div class="small">${esc(au.disc)}</div><div class="wt">${esc(au.titulo)}</div><div class="small">${plural(l.length, 'questão para refazer', 'questões para refazer')}</div>
        <div class="errl">${l.map(x => { const [, ic, t] = MOT(x.r.motivo || ''); return `<span>nº ${x.n} · ${ic} ${esc(t)}</span>` }).join('')}</div>
        <div class="row">${btn(`Refazer as ${l.length}`, 'quizIni', { aula: au.id, modo: 'erradas', nums: l.map(x => x.n).join(',') })}</div></div>`).join('')}`
      : `<div class="card"><div class="wd">${fechados.length ? 'Você refez e acertou todas as que tinha errado. 👏' : 'Nenhuma questão errada ainda. Quando errar, ela aparece aqui para você refazer.'}</div></div>`}
    <div class="row">${btn('‹ Voltar ao início', 'aba', { k: 'hoje' }, 'alt')}</div>`;
};
