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
  if (t.tipo === 'teoria' && pg.length > 1) out.push(`páginas ${pg[0]} a ${pg[1]}`);
  if (t.modulos && t.modulos.length) out.push((t.modulos.length > 1 ? 'módulos ' : 'módulo ') + t.modulos.join(' e '));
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
  return aulasDoAluno(a).map(au => { const q = au.partes.questoes; if (!q || !q.quiz) return null; const nums = Array.from({ length: q.quiz.n }, (_, i) => i + 1).filter(n => !(usadas[au.id] && usadas[au.id].has(n))); const rs = respDe(a, au.id); return { au, nums, feitas: nums.filter(n => rs[n]).length } }).filter(x => x && x.nums.length);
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
  const trilha = p.pub.dias.map((d, k) => { const ok = diaConcluido(d), at = di && d.id === di.id; return `<div class="tr-d ${ok ? 'ok' : ''} ${at ? 'at' : ''}"><b>${ok ? '✓' : k + 1}</b><span>Dia ${k + 1}</span><small>${esc((d.titulo || '').split('·')[0].trim())}</small></div>` }).join('<i></i>') + '<i class="tr-x"></i><div class="tr-d rest"><b>☕</b><span>Dia 7</span><small>descanso</small></div>';
  const bl = di ? blocosDia(di) : [], at = di ? passoAtual(di) : 0, feitos = bl.filter(blocoFeito).length;
  const recado = p.recado || p.objetivo;
  const rv = revisaoDe(a), nRev = rv.hoje.length + Math.min(rv.novos.length, NOVOS_POR_VEZ);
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
    ${seq || dsf ? `<section class="hm-mini">${seq ? `<div class="hm-chip">🔥 <b>${plural(seq, 'dia seguido', 'dias seguidos')}</b> estudando. Continue!</div>` : ''}${dsf ? `<div class="hm-chip dsf">⚡ <b>Desafio do dia:</b> 1 questão de ${esc(dsf.au.disc)} ${btn('Responder', 'quizIni', { aula: dsf.au.id, nums: String(dsf.n) }, 'sm')}</div>` : ''}</section>` : ''}
    <section class="hm-trilha"><div class="hm-sec">Sua ${etapa.toLowerCase()}</div><div class="tr">${trilha}</div></section>
    ${di ? `<section class="hm-dia"><div class="hm-dh"><div class="grow"><div class="hm-sec">Seu estudo de hoje</div><h2>Dia ${n}${di.titulo ? ' · ' + esc(di.titulo.split('·').slice(1).join('·').trim() || di.titulo) : ''}</h2>
        <div class="small">${plural(bl.filter(t => !SEM_REGISTRO.includes(t.tipo)).length, 'tarefa', 'tarefas')} · ${minH(somaDia(di))} · ${feitos} de ${bl.length} feitas</div></div>
        ${btn(feitos === 0 ? '▶ Começar o estudo guiado' : `▶ Continuar · passo ${at + 1}`, 'estudar', { p: p.id, d: di.id }, 'big')}</div>
        ${barra(feitos, bl.length, 'gold')}
        <div class="tks">${bl.map((t, i) => SEM_REGISTRO.includes(t.tipo) ? '' : tarefaCard(a, p, di, t, i, i === at)).join('')}</div>
        <div class="small hm-dica">Dica: faça na ordem. Se não der para terminar hoje, o plano espera: amanhã você continua de onde parou.</div></section>`
      : `<section class="hm-dia"><div class="alerta ok">Você fez todos os dias da ${etapa.toLowerCase()}. Agora preencha o formulário semanal na aba Mentor.</div></section>`}
    <section class="hm-grid">
      <div class="hm-box" style="--c:#5B3A9E"><div class="hm-bi">🃏</div><div class="grow"><b>Revisão com flashcards</b><div class="small">${rv.total ? `${nRev ? plural(nRev, 'cartão para hoje', 'cartões para hoje') : 'Tudo revisado por hoje ✓'} · ${rv.dominados} de ${rv.total} firmes` : 'Os cartões entram aqui à medida que você estuda a teoria.'}</div></div>${nRev ? btn('Revisar', 'flashIni', { modo: 'hoje' }, 'sm') : ''}</div>
      <div class="hm-box" style="--c:#B4591A"><div class="hm-bi">🎯</div><div class="grow"><b>Questões extras</b><div class="small">${nEx ? `${plural(nEx, 'questão a mais', 'questões a mais')} para treinar, além das do dia` : 'As questões extras aparecem aqui conforme o mentor acrescenta.'}</div></div>${nEx ? btn('Treinar', 'aba', { k: 'extras' }, 'sm') : ''}</div>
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
    ${ex.length ? ex.map(x => `<div class="card exc"><div class="small">${esc(x.au.disc)}</div><div class="wt">${esc(x.au.titulo)}</div><div class="small">${x.feitas} de ${plural(x.nums.length, 'questão extra respondida', 'questões extras respondidas')}</div>${barra(x.feitas, x.nums.length, 'gold')}<div class="row">${btn(x.feitas ? 'Continuar' : 'Treinar agora', 'quizIni', { aula: x.au.id, nums: x.nums.join(',') })}</div></div>`).join('') : '<div class="card"><div class="wd">Ainda não há questões extras para as suas aulas.</div></div>'}
    <div class="row">${btn('‹ Voltar ao início', 'aba', { k: 'hoje' }, 'alt')}</div>`;
};
