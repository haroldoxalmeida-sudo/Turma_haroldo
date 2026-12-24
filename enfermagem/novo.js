// Turma Área de Enfermagem · formato da mentoria aplicado à ASSINATURA (Técnico e Enfermeiro).
// Carregado só por enfermagem/index.html, depois do app.js. Os cursos por concurso continuam na tela antiga.
{
  const ASSIN = { tecnico: 'enfermagem-tecnico', enfermeiro: 'enfermagem-enfermeiro' };
  const NOVO = () => !!usuario && !ehCurso();
  const el = $('conteudo'), corta = t => { t = String(t || ''); const k = t.indexOf(': '); return k > 0 && k < 75 ? t.slice(k + 2) : t };
  const real = i => /banca|reais|prova real/i.test(i.titulo), sorteia = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const TIPO = i => i.categoria === 'aula' ? ['📖', 'Aula completa', 'Ler aula'] : i.categoria === 'mapa' ? ['🧠', 'Mapa mental', 'Ver mapa'] : i.categoria === 'flashcards' ? ['🃏', 'Flashcards', 'Praticar'] : i.categoria === 'simulado' ? ['🏆', 'Simulado', 'Fazer'] : i.categoria === 'questoes' ? (real(i) ? ['🎯', 'Questões de provas reais', 'Resolver'] : ['✍️', 'Questões inéditas', 'Resolver']) : ['📎', 'Material extra', 'Abrir'];
  const PESO = i => ({ aula: 0, legislacao: 0, mapa: 1, questoes: real(i) ? 2 : 3, flashcards: 4 }[i.categoria] ?? 5);
  const conta = l => l.filter(i => !EXTRAS.includes(i.categoria));
  // o assunto da aula manda na ordem: a parte específica vem antes de Português, Matemática e Informática
  const BASICA = /portugu|matem|racioc|inform/i;
  const arruma = its => { const ds = [...new Set(its.map(i => i.disciplina || 'Geral'))].sort((a, b) => BASICA.test(a) - BASICA.test(b)); return ds.map(d => [d, its.filter(i => (i.disciplina || 'Geral') === d).sort((a, b) => PESO(a) - PESO(b) || a.ordem - b.ordem)]) };
  const abre = i => i.storage_path ? `data-ler="${i.id}" data-t="${esc(i.titulo)}" data-n="${esc(nomeArq(i))}"` : ['questoes', 'flashcards', 'simulado'].includes(i.categoria) ? `data-jogo="${i.categoria}" data-sem="${i.semana_id}" data-mat="${i.id}"` : `data-aula="${i.id}" data-t="${esc(i.titulo)}" data-n="${esc(nomeArq(i))}"`;
  const baixa = i => i.storage_path || i.categoria === 'flashcards' || !usuario ? '' : `<button class="nf-b alt" ${i.categoria === 'questoes' || i.categoria === 'simulado' ? 'data-qpdf' : 'data-apdf'}="${i.id}" data-t="${esc(i.titulo)}" data-n="${esc(nomeArq(i))}">Baixar PDF</button>`;
  const tarefa = (i, feito, atual, marca) => { const [ic, nome, bt] = TIPO(i); return `<div class="nf-tk ${feito ? 'ok' : ''} ${atual ? 'at' : ''}" style="--c:${corDisc(i.disciplina)}"><div class="nf-i">${feito ? '✓' : ic}</div><div class="grow"><div class="nf-k2">${nome}</div><div class="nf-tt">${esc(corta(i.titulo))}</div>
    <div class="nf-bt"><button class="nf-b" ${abre(i)}>${bt}</button>${baixa(i)}<button class="nf-b alt" ${marca}="${i.id}">${feito ? '✓ Feito' : 'Concluir'}</button></div></div></div>` };
  const caixa = (ic, t, d, b, at) => `<div class="nf-bx"><span>${ic}</span><div class="grow"><b>${t}</b><div class="sm">${d}</div></div>${b ? `<button class="nf-b alt" ${at}>${b}</button>` : ''}</div>`;
  const trilhaHtml = (n, sel, est) => '<div class="nf-tr">' + [1, 2, 3, 4, 5, 6].map(d => `<button class="${est(d)} ${d === sel ? 'sel' : ''}" data-nfe="${d}" aria-label="Etapa ${d}${d === 6 ? ', simulado' : ''}"><b>${est(d) === 'ok' ? '✓' : d === 6 ? '🏆' : est(d) === 'lk' ? '🔒' : d}</b><span>Etapa ${d}</span></button>`).join('<i></i>') + '</div>';
  const blocos = (its, feitos, marca) => { let prox = true; return arruma(its).map(([d, l]) => `<div class="nf-d" style="--c:${corDisc(d)}">${esc(d)}</div>` + l.map(i => { const f = feitos.has(i.id), at = !f && prox && !EXTRAS.includes(i.categoria); if (at) prox = false; return tarefa(i, f, at, marca) }).join('')).join('') };

  // ---------- questões avulsas: usa o mesmo leitor de questões e o mesmo modo prova da Turma
  const quiz = (titulo, qs, resp) => { Jogo.abrir(titulo); Quiz.matId = null; Quiz.soErros = false; Quiz.resp = resp || new Map(); Quiz.todas = Quiz.fila = qs; qs.length ? Quiz.mostrar(0) : Quiz.vazio('Ainda não há questões aqui. Estude a primeira etapa e volte.') };
  const provaCurta = (qs, resp) => { Jogo.abrir('Simulado curto'); clearInterval(Prova.tm); Prova.matId = 'curto'; Prova.DUR = 20 * 60000; Prova.qs = qs; Prova.resp = resp || new Map(); Prova.st = null; if (usuario) Aluno.d.feitos.add('curto'); qs.length ? Prova.inicio() : Quiz.vazio('Ainda não há questões para o simulado.') };
  const pAbrir = Prova.abrir, pInicio = Prova.inicio, pDisc = Prova.disc;
  Prova.abrir = function (m) { this.DUR = 150 * 60000; return pAbrir.call(this, m) };
  Prova.disc = function (q) { return q._d || pDisc.call(this, q) };
  Prova.inicio = function () {
    if (this.matId !== 'curto') return pInicio.call(this);
    $('jCorpo').innerHTML = `<div class="qstart"><div class="ring" style="--p:0"><span>${this.qs.length}</span></div><h3>Simulado curto</h3><p class="wd">${this.qs.length} questões, com <b>20 minutos</b> de prova.</p>
      <div class="pv-reg"><p>• Faça sem consulta, como no dia da prova.</p><p>• O gabarito e os comentários aparecem só depois de entregar.</p><p>• No fim, você vê o resultado por matéria.</p></div><button class="btn" id="pIni">Começar</button></div>`;
    $('pIni').onclick = () => { this.st = { ini: Date.now(), marc: {}, i: 0 }; this.salvar(); this.mostrar(0) };
  };
  const cheias = async (ids, disc) => { if (!ids.length) return []; const { data, error } = await sb.from('questoes').select('*').in('id', ids); if (error) { toast('Não foi possível carregar as questões. Tente de novo.'); return [] } const m = new Map((data || []).map(q => [q.id, q])); return ids.map(i => m.get(i)).filter(q => q && !String(q.texto_base || '').startsWith('<svg')).map(q => ({ ...q, _d: disc(q) })) };

  // ---------- dados a mais do aluno: respostas e questões liberadas; extras ficam fora do progresso
  const carregar0 = Aluno.carregar;
  Aluno.carregar = async function () {
    await carregar0.call(this);
    if (!NOVO()) return;
    this.d.extras = [];
    this.d.semanas.forEach(s => {
      const ex = s.itens.filter(i => i.categoria === 'questoes' && (!i.dia || (i.ligado && i.ordem >= 90))); // ligação com ordem 90 ou mais = questão extra
      if (s.aberta) this.d.extras.push(...ex);
      s.itens = s.itens.filter(i => !ex.includes(i)); s.conta = conta(s.itens); s.feitosN = s.conta.filter(i => this.d.feitos.has(i.id)).length;
      s.concluida = s.aberta && s.conta.length > 0 && s.feitosN === s.conta.length;
    });
    const { libIds, libLig } = this.d;
    const [q, r] = await Promise.all([libIds.length ? filtroLib(sb.from('questoes').select('id,material_id'), libIds, libLig) : { data: [] }, sb.from('respostas').select('questao_id,resposta,acertou,tentativas').eq('user_id', usuario.id)]);
    this.d.qs = q.data || []; this.d.resp = new Map((r.data || []).map(x => [x.questao_id, x]));
    this.d.discDe = new Map(this.d.semanas.flatMap(s => s.itens).concat(this.d.extras).map(i => [i.id, i.disciplina || 'Geral']));
  };
  Aluno.nfSemana = function () { const ab = this.d.semanas.filter(s => s.aberta); return ab.find(s => s.id === this.nfS) || ab.find(s => !s.concluida) || ab[ab.length - 1] };
  Aluno.nfSorteio = function (n) {
    // só assuntos já estudados; se o aluno ainda não começou, vale a semana aberta
    const ex = new Set(this.d.extras.map(i => i.id)), base = this.d.qs.filter(q => !ex.has(q.material_id));
    const vistos = new Set(this.d.semanas.flatMap(s => [1, 2, 3, 4, 5].flatMap(d => { const l = s.itens.filter(i => i.dia === d); return [...new Set(l.map(i => i.disciplina))].filter(x => l.some(i => i.disciplina === x && this.d.feitos.has(i.id))).flatMap(x => l.filter(i => i.disciplina === x).map(i => i.id)) })));
    const est = base.filter(q => vistos.has(q.material_id));
    return sorteia(est.length >= n ? est : base).slice(0, n + 4).map(q => q.id);
  };

  // ---------- tela inicial
  const inicio0 = Aluno.tela_inicio, topo0 = Aluno.topo, ligar0 = Aluno.ligar, render0 = Aluno.render, abrirDia0 = Aluno.abrirDia, tour0 = Tour.iniciar;
  Tour.iniciar = function () { if (!NOVO()) return tour0.call(this) };
  Aluno.topo = function () { if (!NOVO()) return topo0.call(this); $('prog').classList.add('hidden') };
  Aluno.render = function () { render0.call(this); if (this.aba === 'evolucao') $('ttl').textContent = 'Sua evolução'; if (this.aba === 'extras') $('ttl').textContent = 'Questões extras' };
  Aluno.tela_inicio = function () {
    if (!NOVO()) return inicio0.call(this);
    const { semanas, avisos, feitos, erros, revisar, novos, resp } = this.d, s = this.nfSemana(), m = this.trilha.mat;
    const venc = m.vence_em && diasAte(m.vence_em) <= 7 ? this.vencimento() : '';
    if (!s) return venc + '<div class="empty card"><h3>Sua primeira semana está sendo preparada</h3></div>';
    const doDia = d => s.itens.filter(i => i.dia === d), ok = d => { const c = conta(doDia(d)); return c.length > 0 && c.every(i => feitos.has(i.id)) };
    const prox = this.proxDia(s), e = this.nfE || prox || 1, its = doDia(e), c = conta(its), n = c.filter(i => feitos.has(i.id)).length;
    const pct = s.conta.length ? Math.round(s.feitosN / s.conta.length * 100) : 0, rs = [...resp.values()], ac = rs.filter(x => x.acertou).length;
    const etapas = [1, 2, 3, 4, 5].filter(d => conta(doDia(d)).length), fut = semanas.find(x => !x.aberta), nRev = revisar + novos;
    const nomes = arruma(its).map(x => x[0]).join(' + ') || (e === 6 ? 'Simulado da semana' : 'Etapa ' + e);
    const vazio = e === 6 ? '<p class="sm" style="margin-top:10px">O simulado completo da semana está em preparação. Enquanto isso, treine com o simulado curto: 10 questões com tempo e resultado por matéria.</p><button class="btn" data-nfsim>Fazer o simulado curto</button>' : '<p class="sm" style="margin-top:10px">Não há material nesta etapa. Aproveite para revisar os flashcards e o caderno de erros.</p>';
    return `<div class="nf">${venc}
      <section class="nf-hero"><div class="nf-top"><div class="grow"><div class="nf-k">${esc(this.trilha.nome)}</div><h1>Semana ${s.numero} · <span style="white-space:nowrap">Etapa ${e}</span> <small>de 6</small></h1><p>${esc(String(s.titulo).split(' · ').slice(1).join(' · ') || s.titulo)}</p></div><div class="nf-ring" style="--p:${pct}"><b>${pct}%</b><span>da semana</span></div></div>
        <div class="nf-kpi"><div><b>${s.feitosN}/${s.conta.length}</b><span>tarefas da semana</span></div><div><b>${etapas.filter(ok).length}/${etapas.length}</b><span>etapas de estudo feitas</span></div><div><b>${rs.length}</b><span>questões respondidas</span></div><div><b>${rs.length ? Math.round(ac / rs.length * 100) + '%' : '0%'}</b><span>de acerto</span></div></div></section>
      ${avisos.length ? `<div class="nf-rec"><div class="nf-av">H</div><div class="grow"><b>Recado do Haroldo · ${esc(avisos[0].titulo)}</b>${avisos[0].texto ? `<p>${esc(avisos[0].texto)}</p>` : ''}${avisos[0].link ? `<a href="${esc(avisos[0].link)}" target="_blank" rel="noopener">Abrir link</a>` : ''}</div></div>` : ''}
      <div class="nf-sems">${semanas.filter(x => x.aberta).map(x => `<button class="${x === s ? 'on' : ''}" data-nfs="${x.id}">${x.concluida ? '✓ ' : ''}Semana ${x.numero}</button>`).join('')}${fut ? `<span>🔒 Semana ${fut.numero} chega em ${fmt(fut.lib)}</span>` : ''}</div>
      <div class="nf-t">Toque numa etapa para ver o material</div>${trilhaHtml(6, e, d => d < 6 && ok(d) ? 'ok' : d === prox ? 'at' : '')}
      <section class="nf-dia" id="nfDia"><div class="nf-t" style="margin:0">${e === prox ? 'Seu estudo de hoje' : 'Etapa ' + e}</div><h2>${esc(nomes)}</h2>${c.length ? `<div class="sm">${n} de ${c.length} tarefas feitas · o mapa mental é extra</div><div class="nf-bar"><i style="width:${n / c.length * 100}%"></i></div>${n < c.length ? `<button class="btn" data-nfgo>${n ? 'Continuar o estudo' : 'Começar o estudo'}</button>` : ''}${blocos(its, feitos, 'data-feito')}<p class="sm">Faça na ordem. Se não der para terminar hoje, amanhã você continua de onde parou.</p>` : vazio}</section>
      <div class="nf-t">Treine e revise</div><div class="nf-g">
      ${caixa('🃏', 'Revisão com flashcards', nRev ? `${nRev} ${nRev > 1 ? 'cartões' : 'cartão'} para hoje` : 'Tudo revisado por hoje', nRev ? 'Revisar' : '', 'data-jogo="flashcards" data-sem="todas"')}
      ${caixa('📕', 'Caderno de erros', erros ? `${erros} ${erros > 1 ? 'questões' : 'questão'} para refazer` : 'As questões que você errar ficam aqui', erros ? 'Refazer' : '', 'data-jogo="erros" data-sem="todas"')}
      ${caixa('➕', 'Questões extras', this.d.extras.length ? 'Para treinar além das questões da etapa' : 'Entram aqui conforme as aulas avançam', this.d.extras.length ? 'Treinar' : '', 'data-ir="extras"')}
      ${caixa('🔀', 'Revisão misturada', '12 questões dos assuntos que você já estudou', 'Começar', 'data-nfmis')}
      ${caixa('⏱', 'Simulado curto', '10 questões com tempo e resultado por matéria', 'Fazer', 'data-nfsim')}
      ${caixa('📈', 'Sua evolução', 'Seu acerto em cada disciplina', 'Ver', 'data-ir="evolucao"')}</div>
      ${this.cardCrono()}<a class="wa" href="https://wa.me/${esc(cfg.whatsapp || '5565996818656')}" target="_blank" rel="noopener">Tirar dúvida com o Haroldo no WhatsApp</a>${cartaoInstalar()}</div>`;
  };
  Aluno.tela_evolucao = function () {
    const por = {}; this.d.qs.forEach(q => { const d = this.d.discDe.get(q.material_id); if (!d) return; const x = por[d] = por[d] || { t: 0, r: 0, a: 0 }, r = this.d.resp.get(q.id); x.t++; if (r) { x.r++; if (r.acertou) x.a++ } });
    return `<div class="nf"><section class="nf-dia"><h2>Acerto por disciplina</h2><p class="sm">Conta a sua última resposta em cada questão liberada.</p>${Object.entries(por).sort((a, b) => b[1].r - a[1].r).map(([d, x]) => `<div class="nf-ev"><div><b>${esc(d)}</b><span>${x.r ? Math.round(x.a / x.r * 100) + '%' : 'sem respostas'}</span></div><div class="nf-bar" style="margin-top:5px"><i style="width:${x.r ? x.a / x.r * 100 : 0}%"></i></div><div class="sm">${x.r} de ${x.t} questões respondidas</div></div>`).join('')}</section><button class="btn sec2" data-ir="inicio">Voltar ao início</button></div>`;
  };
  Aluno.tela_extras = function () {
    return `<div class="nf"><section class="nf-dia"><h2>Escolha o assunto</h2><p class="sm">Não contam no progresso da semana. O que você errar vai para o caderno de erros.</p>${arruma(this.d.extras).map(([d, l]) => `<div class="nf-d" style="--c:${corDisc(d)}">${esc(d)}</div>${l.map(i => `<div class="nf-bx" style="margin-bottom:8px"><span>➕</span><div class="grow"><b>${esc(corta(i.titulo))}</b></div><button class="nf-b" data-nfx="${i.id}">Treinar</button></div>`).join('')}`).join('')}</section><button class="btn sec2" data-ir="inicio">Voltar ao início</button></div>`;
  };
  // extras vieram da base comum da Turma: ficam de fora as questões com tema policial
  const POLICIAL = /pol[ií]ci|delegad|investigador|escriv[ãa]|perícia|vestígio|PJC/i;
  Aluno.nfExtra = async function (id) {
    Jogo.abrir('Questões extras');
    const { data, error } = await sb.from('questoes').select('*').eq('material_id', id).order('ordem');
    if (error) return Quiz.vazio('Não foi possível carregar. Tente de novo.');
    const l = (data || []).filter(q => !POLICIAL.test([q.enunciado, q.texto_base, JSON.stringify(q.alternativas), q.comentario, q.como_cobra, q.armadilha].join(' '))).map(q => ({ ...q, assunto: (q.assunto || '').replace(/\s*\(Mód[^)]*\)/g, '') }));
    const falta = l.filter(q => !this.d.resp.has(q.id)); quiz('Questões extras', falta.length ? falta : l, this.d.resp);
  };
  Aluno.ligar = function (c) {
    ligar0.call(this, c); if (!NOVO()) return;
    const foco = () => setTimeout(() => $('nfDia')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
    c.querySelectorAll('[data-nfs]').forEach(b => b.onclick = () => { this.nfS = b.dataset.nfs; this.nfE = 0; this.render() });
    c.querySelectorAll('[data-nfe]').forEach(b => b.onclick = () => { this.nfE = +b.dataset.nfe; this.nfS = this.nfSemana().id; this.render(); foco() });
    c.querySelectorAll('[data-nfgo]').forEach(b => b.onclick = () => c.querySelector('.nf-tk.at')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    c.querySelectorAll('[data-nfx]').forEach(b => b.onclick = () => this.nfExtra(b.dataset.nfx));
    const disc = q => this.d.discDe.get(q.material_id) || 'Geral';
    c.querySelectorAll('[data-nfsim]').forEach(b => b.onclick = async () => { b.disabled = true; provaCurta((await cheias(this.nfSorteio(10), disc)).slice(0, 10), this.d.resp); b.disabled = false });
    c.querySelectorAll('[data-nfmis]').forEach(b => b.onclick = async () => { b.disabled = true; quiz('Revisão misturada', (await cheias(this.nfSorteio(12), disc)).slice(0, 12), this.d.resp); b.disabled = false });
  };
  Aluno.abrirDia = function (sid, d) { if (!NOVO()) return abrirDia0.call(this, sid, d); this.nfS = sid; this.nfE = +d; this.ir('inicio'); setTimeout(() => $('nfDia')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60) };

  // ---------- TESTE GRÁTIS, sem cadastro: a mesma tela do aluno, com a Etapa 1 aberta
  const cargo0 = Demo.renderCargo, feitosD = new Set();
  Demo.renderCargo = function () {
    const t = (this.trilhas || []).find(x => x.slug === this.cargo);
    if (!t || !Object.values(ASSIN).includes(t.slug)) return cargo0.call(this);
    modoCurso(false);
    if (!history.state?.demoCargo) history.pushState({ demoCargo: t.slug }, '');
    $('ttl').textContent = 'Teste grátis, sem cadastro';
    const its = t.itens || [], c = conta(its), n = c.filter(i => feitosD.has(i.id)).length, pl = t.plano || {}, pct = c.length ? Math.round(n / c.length * 100) : 0;
    const wa = `https://wa.me/5565996818656?text=${encodeURIComponent(`Oi Haroldo! Testei a Turma de Enfermagem (${t.nome}) e quero assinar por ${PRECO} por mês.`)}`;
    const ics = { [ASSIN.tecnico]: '🩺', [ASSIN.enfermeiro]: '🏥' }, [reais, cent] = PRECO.replace('R$ ', '').split(',');
    const valor = `<div class="nd-v"><small>R$</small><b>${reais}</b><span>,${cent}<em>por mês</em></span></div>`;
    const nomeEt = d => d === 6 ? 'Simulado curto' : (pl[d] || []).join(' + ');
    // cada disciplina: a aula em destaque e, embaixo, o que vem junto com ela
    const cartao = i => { const f = feitosD.has(i.id), [ic, nome, bt] = TIPO(i), aula = i.categoria === 'aula'; return `<div class="${aula ? 'nd-au' : 'nd-c'} ${f ? 'ok' : ''}"><button class="nd-ck" data-nfd="${i.id}" aria-label="${f ? 'Desmarcar' : 'Marcar como feito'}: ${esc(nome)}">${f ? '✓' : ''}</button><span class="nd-ic">${ic}</span><div class="grow"><small>${nome}</small>${aula ? `<b>${esc(corta(i.titulo))}</b>` : ''}</div><button class="nf-b" ${abre(i)}>${bt}</button></div>` };
    const estudo = arruma(its).map(([d, l]) => `<div class="nd-d" style="--c:${corDisc(d)}"><h3>${esc(d)}</h3>${l.filter(i => i.categoria === 'aula').map(cartao).join('')}<div class="nd-cs">${l.filter(i => i.categoria !== 'aula').map(cartao).join('')}</div></div>`).join('');
    const inclui = [['📖', 'Aulas completas', 'Para ler na tela ou baixar em PDF'], ['🧠', 'Mapas mentais', 'O resumo visual para revisar'], ['🎯', 'Questões de provas reais', 'Comentadas uma a uma'], ['✍️', 'Questões inéditas e extras', 'Para treinar mais'], ['🃏', 'Flashcards', 'Os difíceis voltam antes'], ['📕', 'Caderno de erros', 'Refaça o que errou']];
    el.innerHTML = `<div class="demo nf nd">
      <section class="nd-h"><svg viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34H96l9-10 9 10h16l7 8 11-38 12 50 9-20h26l10-9 10 9H400"/></svg>
        <div class="nd-tag">Concursos de enfermagem</div><h1>Estude a Etapa 1 de graça, sem cadastro</h1>
        <p>Teste como ${esc(t.nome)}: aula, mapa mental, questões e flashcards. Gostou? Assine e libere o resto.</p>
        <div class="nd-p">${valor}<div class="grow">Assinatura mensal no Pix, com a parte básica e a parte específica.</div></div>
        <div class="nd-bs"><button class="nf-b" data-nfir>Testar grátis</button><a class="nf-b zap" href="${wa}" target="_blank" rel="noopener">Quero assinar</a></div></section>
      <h2 class="nd-t">Qual é o seu cargo?</h2>
      <div class="nd-cg">${Object.values(ASSIN).map(sl => (this.trilhas || []).find(x => x.slug === sl)).filter(Boolean).map(x => `<button class="${x === t ? 'on' : ''}" data-nfc="${x.slug}" aria-pressed="${x === t}"><span>${ics[x.slug]}</span><b>${esc(x.nome)}</b><small>${x === t ? 'Você está testando este' : 'Tocar para testar'}</small></button>`).join('')}</div>
      <section class="nf-dia" id="nfDia"><div class="nd-top"><div class="grow"><span class="nd-gr">Grátis</span><h2>Etapa 1</h2><div class="sm">${n ? `${n} de ${c.length} tarefas feitas` : 'Comece pela aula e siga a ordem'}</div></div><div class="nd-r" style="--p:${pct}"><b>${pct}%</b></div></div>${estudo}
        <div class="nd-sim"><span>⏱</span><div class="grow"><b>Simulado curto</b><div class="sm">10 questões com tempo e resultado por matéria</div></div><button class="nf-b" data-nfsim>Fazer</button></div>
        <p class="sm" style="margin:12px 0 0">No teste, suas respostas e marcações não ficam salvas.</p></section>
      <h2 class="nd-t">O que você libera ao assinar</h2>
      <section class="nd-l">${[2, 3, 4, 5, 6].filter(nomeEt).map(d => `<div><i>${d === 6 ? '🏆' : d}</i><div class="grow"><small>Etapa ${d}</small><b>${esc(nomeEt(d))}</b></div><span aria-label="Só para assinantes">🔒</span></div>`).join('')}<p>Depois vem a Semana 2, com saúde do adulto, da mulher e da criança, urgência e saúde mental.</p>
        <a class="nf-b zap" href="${wa}" target="_blank" rel="noopener">Liberar tudo por ${PRECO} por mês</a></section>
      <h2 class="nd-t">O que você usa para estudar</h2>
      <div class="nd-in">${inclui.map(([ic, a, d]) => `<div><span>${ic}</span><b>${a}</b><small>${d}</small></div>`).join('')}</div>
      <section class="nd-as" id="ndAssina"><h2>Assinatura mensal</h2>${valor}<p>Uma só assinatura: Língua Portuguesa, Matemática, Informática e enfermagem para o seu cargo.</p>
        <ol><li>Chame o Haroldo no WhatsApp</li><li>Crie a sua conta e faça o Pix de ${PRECO}</li><li>Seu acesso é liberado no mesmo dia</li></ol>
        <a class="nf-b zap" href="${wa}" target="_blank" rel="noopener">Quero assinar pelo WhatsApp</a><button class="nf-b nd-ln" data-assinar>Já assinei: criar minha conta</button></section></div>
      <div class="dbarra"><div><b>${PRECO}</b><small>por mês, no Pix</small></div><a class="btn" href="${wa}" target="_blank" rel="noopener">Quero assinar</a></div>`;
    this.ligarItens(el);
    const ver = () => this.renderCargo();
    el.querySelectorAll('[data-nfd]').forEach(b => b.onclick = () => { const i = b.dataset.nfd; feitosD.has(i) ? feitosD.delete(i) : feitosD.add(i); ver() });
    el.querySelectorAll('[data-nfir]').forEach(b => b.onclick = () => $('nfDia').scrollIntoView({ behavior: 'smooth', block: 'start' }));
    el.querySelectorAll('[data-nfc]').forEach(b => b.onclick = () => { this.cargo = b.dataset.nfc; feitosD.clear(); ver() });
    el.querySelectorAll('[data-nfsim]').forEach(b => b.onclick = async () => {
      b.disabled = true; const mats = its.filter(i => i.categoria === 'questoes'), dd = new Map(mats.map(i => [i.id, i.disciplina]));
      const { data } = await sb.from('questoes').select('id,material_id').in('material_id', [...dd.keys()]);
      provaCurta((await cheias(sorteia((data || []).map(q => q.id)).slice(0, 14), q => dd.get(q.material_id))).slice(0, 10)); b.disabled = false;
    });
  };
  // o valor da assinatura de enfermagem aparece igual em toda a área do aluno (renovação, conta e acesso)
  const iniciar0 = Aluno.iniciar;
  Aluno.iniciar = function () { cfg = { ...cfg, valor_mensal: PRECO }; return iniciar0.call(this) };
  // link direto do teste: enfermagem/tecnico/ e enfermagem/enfermeiro/
  const quer = ASSIN[new URLSearchParams(location.search).get('cargo')];
  if (quer) Demo.cargo = quer;
}
