// =====================================================================
// Questões interativas: o aluno escolhe a letra na tela e só depois vê
// a resposta rápida; quem ainda ficou com dúvida abre o comentário completo
// (o mesmo do PDF). As questões de cada aula ficam numa linha própria da
// tabela da mentoria (coleção "materiais", id "qz-<aula>"), que só é
// buscada quando o aluno abre as questões, para não pesar o carregamento.
// =====================================================================

const QZ_PREFIXO = 'qz-';
const LETRAS = 'ABCDE';

const Quiz = {
  cache: new Map(),
  // cada imagem vai numa linha própria (qz-<aula>-iN): o banco limita cada linha a 1 MB
  async get(aulaId, versao) {
    const k = aulaId + '|' + (versao || ''), c = Quiz.cache.get(k); if (c) return c;
    const { data, error } = await sb.from(TABELA).select('obj_id,dados').eq('colecao', 'materiais').eq('so_mentor', false).like('obj_id', QZ_PREFIXO + aulaId + '%');
    if (error) throw new Error('Não foi possível carregar as questões: ' + error.message);
    const main = (data || []).find(r => r.obj_id === QZ_PREFIXO + aulaId);
    if (!main) throw new Error('As questões desta aula ainda não foram enviadas.');
    const d = { ...main.dados, imagens: { ...(main.dados.imagens || {}) } };
    for (const r of data) if (r.obj_id.startsWith(QZ_PREFIXO + aulaId + '-i') && r.dados && r.dados.nome) d.imagens[r.dados.nome] = r.dados.url;
    // questões extras: uma linha por lote (qz-<aula>-xN), com numeração própria a partir de 1001
    d.questoes = [...d.questoes]; d.textos = { ...(d.textos || {}) };
    for (const r of data.filter(r => r.obj_id.startsWith(QZ_PREFIXO + aulaId + '-x')).sort((x, y) => x.obj_id.localeCompare(y.obj_id))) {
      const tem = new Set(d.questoes.map(q => q.numero));
      (r.dados.questoes || []).forEach(q => { if (!tem.has(q.numero)) d.questoes.push({ ...q, extra: true }) });
      Object.assign(d.textos, r.dados.textos || {}); Object.assign(d.imagens, r.dados.imagens || {});
    }
    Quiz.cache.set(k, d); return d;
  },
  async put(aulaId, dados) {
    if (PREVIA) throw new Error('Modo visualização: nada é enviado.');
    const base = QZ_PREFIXO + aulaId, imgs = Object.entries(dados.imagens || {});
    const linha = (obj_id, d) => ({ colecao: 'materiais', obj_id, so_mentor: false, aluno_id: null, dados: d });
    await sb.from(TABELA).delete().eq('colecao', 'materiais').eq('so_mentor', false).or(`obj_id.eq.${base},obj_id.like.${base}-i*`);   // as extras (-x) ficam
    const rows = [linha(base, { ...dados, imagens: {} }), ...imgs.map(([nome, url], i) => linha(base + '-i' + (i + 1), { nome, url }))];
    for (const r of rows) {
      const { error } = await sb.from(TABELA).upsert([r], { onConflict: 'colecao,obj_id,so_mentor', returning: 'minimal' });
      if (error) throw new Error('Não foi possível gravar as questões: ' + error.message);
    }
  },
  async putExtras(aulaId, lote, dados) {
    if (PREVIA) throw new Error('Modo visualização: nada é enviado.');
    const r = { colecao: 'materiais', obj_id: QZ_PREFIXO + aulaId + '-x' + lote, so_mentor: false, aluno_id: null, dados };
    if (JSON.stringify(dados).length > 900000) throw new Error('Este lote passou de 900 KB: divida em dois lotes.');
    const { error } = await sb.from(TABELA).upsert([r], { onConflict: 'colecao,obj_id,so_mentor', returning: 'minimal' });
    if (error) throw new Error('Não foi possível gravar as questões extras: ' + error.message);
  },
  async del(aulaId) { if (!PREVIA) await sb.from(TABELA).delete().eq('colecao', 'materiais').eq('so_mentor', false).like('obj_id', QZ_PREFIXO + aulaId + '%') }
};

// ---------- limpeza do HTML (só o que os comentários usam)
const Q_TAGS = new Set('b strong i em u small sup sub br p div span h4 ul ol li table thead tbody tr th td col colgroup svg g path circle line polyline polygon rect ellipse'.split(' '));
const Q_ATTR = new Set('class style viewbox width height fill stroke stroke-width stroke-linecap stroke-linejoin d cx cy r rx ry x y x1 x2 y1 y2 points colspan rowspan span xmlns'.split(' '));
function limparHtml(html) {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html'), raiz = doc.body.firstChild;
  const passar = el => {
    for (const ch of [...el.children]) {
      const t = ch.tagName.toLowerCase();
      if (!Q_TAGS.has(t)) { if (/^(script|style|iframe|object|embed|link|meta|form|input|button|textarea|select|img|a|foreignobject)$/.test(t)) ch.remove(); else { passar(ch); ch.replaceWith(...ch.childNodes) } continue }
      for (const at of [...ch.attributes]) {
        const n = at.name.toLowerCase();
        if (!Q_ATTR.has(n) || (n === 'style' && /url\s*\(|expression|javascript:|@import/i.test(at.value))) ch.removeAttribute(at.name);
      }
      passar(ch);
    }
  };
  passar(raiz); return raiz.innerHTML;
}
// Texto curto (enunciado, alternativas): só negrito, itálico e sublinhado
const inl = s => esc(s).replace(/&lt;(\/?)(b|i|u|em|strong)&gt;/g, '<$1$2>');

// ---------- mentor: ler os arquivos enviados
function lerQuestoes(txt) {
  let l; try { l = JSON.parse(txt) } catch { throw new Error('O arquivo de questões não é um JSON válido.') }
  if (l && !Array.isArray(l) && Array.isArray(l.questoes)) l = l.questoes;
  if (!Array.isArray(l) || !l.length) throw new Error('O arquivo de questões precisa ter uma lista de questões.');
  const nums = new Set();
  return l.map((q, i) => {
    const numero = +q.numero || i + 1, alts = (q.alternativas || []).map(x => String(x)), gab = String(q.gabarito || '').trim().toUpperCase();
    const en = (Array.isArray(q.enunciado) ? q.enunciado : [q.enunciado]).map(x => String(x || '')).filter(Boolean);
    if (nums.has(numero)) throw new Error(`Questão ${numero} aparece duas vezes.`); nums.add(numero);
    if (!en.length) throw new Error(`Questão ${numero}: falta o enunciado.`);
    if (alts.length < 2 || alts.length > 5) throw new Error(`Questão ${numero}: precisa ter de 2 a 5 alternativas.`);
    if (LETRAS.indexOf(gab) < 0 || LETRAS.indexOf(gab) >= alts.length) throw new Error(`Questão ${numero}: gabarito “${gab}” inválido.`);
    if (!String(q.comentario_breve || '').trim()) throw new Error(`Questão ${numero}: falta o comentário breve.`);
    return {
      numero, modulo: String(q.modulo || ''), topicos: Array.isArray(q.topicos) ? q.topicos.map(String) : [], assunto: String(q.assunto || ''), origem: String(q.origem || ''), real: !!q.real, enunciado: en, alternativas: alts, gabarito: gab,
      breve: String(q.comentario_breve), rever: String(q.rever || ''), completo: q.comentario_completo_html ? limparHtml(String(q.comentario_completo_html)) : '',
      texto: q.texto_apoio == null || q.texto_apoio === 'None' ? null : String(q.texto_apoio), imagem: q.imagem ? String(q.imagem) : null
    };
  });
}
function lerTextos(txt) {
  let o; try { o = JSON.parse(txt) } catch { throw new Error('O arquivo de textos de apoio não é um JSON válido.') }
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('O arquivo de textos de apoio deve ligar cada id ao seu texto.');
  const r = {};
  for (const [id, t] of Object.entries(o)) r[id] = { titulo: String(t.titulo || 'Texto'), paragrafos: (t.paragrafos || []).map(String), fonte: String(t.fonte || '') };
  return r;
}
const lerImagem = f => new Promise((ok, erro) => {
  if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) return erro(new Error(`“${f.name}” não é uma imagem PNG, JPG, WEBP ou GIF.`));
  if (f.size > 700 * 1024) return erro(new Error(`A imagem “${f.name}” passa de 700 KB: diminua antes de enviar.`));
  const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => erro(new Error('Não foi possível ler ' + f.name)); r.readAsDataURL(f);
});
// Monta o pacote; devolve null se nenhum arquivo de questões foi enviado
async function pacoteQuestoes(f) {
  const fq = f.querySelector('[name=quiz]').files[0], ft = f.querySelector('[name=quizTxt]').files[0], fi = [...f.querySelector('[name=quizImg]').files];
  if (!fq) { if (ft || fi.length) throw new Error('Envie o arquivo das questões (.json) junto com os textos ou imagens.'); return null }
  const questoes = lerQuestoes(await fq.text()), textos = ft ? lerTextos(await ft.text()) : {}, imagens = {};
  for (const im of fi) imagens[im.name] = await lerImagem(im);
  const faltaT = [...new Set(questoes.filter(q => q.texto && !textos[q.texto]).map(q => q.texto))];
  if (faltaT.length) throw new Error(`Faltam textos de apoio: ${faltaT.join(', ')}. Envie o arquivo de textos.`);
  const faltaI = [...new Set(questoes.filter(q => q.imagem && !imagens[q.imagem]).map(q => q.imagem))];
  if (faltaI.length) throw new Error(`Faltam imagens: ${faltaI.join(', ')}.`);
  return { questoes, textos, imagens };
}

// ---------- respostas do aluno (perfil.resp[aula][numero] = {r, ok, n, em})
const respDe = (a, aulaId) => ((a.resp || {})[aulaId]) || {};
function placarQuiz(a, m) {
  const rs = Object.values(respDe(a, m.aula.id)), n = (m.quiz && m.quiz.n) || 0;
  return { n, feitas: rs.length, certas: rs.filter(x => x.ok).length };
}

// ---------- tela do aluno
async function iniciarQuiz(a, aulaId, modo = 'todas', nums = null) {
  const au = aulasTodas().find(x => x.id === aulaId), m = au && au.partes.questoes;
  if (!m || !m.quiz) return toast('Esta aula ainda não tem questões interativas.', true);
  toast('Carregando as questões…');
  let d; try { d = await Quiz.get(aulaId, m.quiz.versao) } catch (e) { return toast(e.message, true) }
  const rs = respDe(a, aulaId);
  let lista = d.questoes.map(q => q.numero);
  if (nums && nums.length) { const tem = new Set(lista); lista = nums.filter(n => tem.has(n)) }   // tarefa do dia: só as questões indicadas
  if (modo === 'erradas') { lista = lista.filter(n => rs[n] && !rs[n].ok); if (!lista.length) return toast('Você não tem questões erradas nesta aula.') }
  const i = modo === 'todas' ? Math.max(0, lista.findIndex(n => !rs[n])) : 0;
  R.quiz = { aula: aulaId, titulo: au.titulo, d, lista, nums, i, modo, sel: null, refazer: modo === 'erradas', tentar: null, comp: false, sessao: {} };
  render(); scrollTo(0, 0);
}
function telaQuiz(a) {
  const Q = R.quiz, d = Q.d, rs = Q.mista ? {} : respDe(a, Q.aula), porN = new Map(d.questoes.map(q => [q.numero, q]));
  const feitas = Q.lista.filter(n => rs[n]).length;
  const chips = Q.lista.map((n, k) => { const r = Q.refazer ? Q.sessao[n] : rs[n]; return `<button type="button" class="qchip ${r ? (r.ok ? 'ok' : 'x') : ''} ${k === Q.i ? 'on' : ''}" data-a="quizIr" data-i="${k}">${Q.nums ? k + 1 : n}</button>` }).join('');
  const topo2 = `<div class="row" style="margin:0 0 8px;justify-content:space-between">${lnk('‹ Sair das questões', 'quizSair')}<span class="small">${esc(Q.titulo)}</span></div>${Q.mista ? `<div class="small qmx">${esc(Q.mista)}</div>` : ''}
    <div class="qchips">${chips}</div>`;
  if (Q.i >= Q.lista.length) {
    const base = Q.refazer ? Q.sessao : rs, vals = Q.lista.map(n => base[n]).filter(Boolean), ok = vals.filter(x => x.ok).length, err = Q.lista.filter(n => rs[n] && !rs[n].ok).length;
    return `${topo2}<div class="card fim"><div style="font-size:42px">✍️</div><h3>${Q.sim ? 'Simulado concluído!' : Q.mista ? 'Revisão concluída!' : Q.refazer ? 'Refação concluída!' : 'Questões concluídas!'}</h3>
      <div class="wd">Você acertou <b>${ok}</b> de <b>${vals.length}</b>${vals.length < Q.lista.length ? ` (faltam ${Q.lista.length - vals.length} sem resposta)` : ''}.</div>
      ${err ? `<div class="small" style="margin-top:8px">Refazer as que errou ajuda a fixar o que ainda não entrou.</div>` : ''}
      <div class="row" style="justify-content:center">${btn('Voltar', 'quizSair', {}, 'navy')}${Q.depois === 'flash' ? btn('🃏 Agora os flashcards', 'flashIni', { modo: 'hoje' }) : ''}${vals.some(x => !x.ok) ? btn('📕 Ver meus erros', 'aba', { k: 'erros' }, 'alt') : ''}${err && !Q.mista ? btn(`Refazer as ${err} que errei`, 'quizIni', { aula: Q.aula, modo: 'erradas', ...(Q.nums ? { nums: Q.nums.join(',') } : {}) }, 'alt') : ''}</div></div>`;
  }
  const num = Q.lista[Q.i], q = porN.get(num), r = Q.refazer ? Q.sessao[num] : rs[num];
  const resp = r && Q.tentar !== num ? r : null;       // já respondida (e o aluno não pediu para tentar de novo)
  const anterior = Q.i > 0 ? porN.get(Q.lista[Q.i - 1]) : null, tx = q.texto && d.textos[q.texto];
  const textoHtml = tx ? `<details class="qtx" ${!anterior || anterior.texto !== q.texto ? 'open' : ''}><summary>📄 ${esc(tx.titulo)}${anterior && anterior.texto === q.texto ? ' · o mesmo da questão anterior' : ''}</summary>${tx.paragrafos.map(p => `<p>${inl(p)}</p>`).join('')}${tx.fonte ? `<div class="qtx-f">${esc(tx.fonte)}</div>` : ''}</details>` : '';
  const enun = q.enunciado.map(p => p === 'IMG' && q.imagem ? `<img class="qimg" src="${esc(d.imagens[q.imagem] || '')}" alt="Imagem da questão">` : `<p>${inl(p)}</p>`).join('');
  const marcada = resp ? resp.r : Q.sel, mostrou = !!resp;
  const alts = q.alternativas.map((t, k) => {
    const L = LETRAS[k], cls = mostrou ? (L === q.gabarito ? 'ok' : L === marcada ? 'x' : 'off') : (L === marcada ? 'on' : '');
    return `<button type="button" class="qalt ${cls}" data-a="quizSel" data-l="${L}" ${mostrou ? 'disabled' : ''}><i>${L}</i><span>${inl(t)}</span></button>`;
  }).join('');
  const depois = mostrou ? `<div class="qres ${resp.ok ? 'ok' : 'x'}"><b>${resp.ok ? '✓ Você acertou!' : `✗ Você marcou ${resp.r}. A resposta é ${q.gabarito}.`}</b></div>
      ${!resp.ok ? motivoHtml(a, Q, q, num) : ''}
      <div class="qbrv"><div class="qgab cima"><i>${q.gabarito}</i>Gabarito${q.rever ? `<span>Rever: ${esc(q.rever)}</span>` : ''}</div><div class="qbrv-t">⚡ RESPOSTA RÁPIDA</div><div>${inl(q.breve)}</div></div>
      ${q.completo ? (Q.comp ? `<div class="qcomp"><div class="hccom">${q.completo}</div></div>` : `<button type="button" class="qduv" data-a="quizComp"><span>💡</span><div><b>Ainda ficou com dúvida?</b>Veja o comentário completo: o assunto explicado e cada alternativa.</div></button>`) : ''}
      <div class="row qnav">${Q.i > 0 ? btn('‹ Anterior', 'quizIr', { i: Q.i - 1 }, 'alt') : '<span></span>'}${!Q.refazer && !resp.ok ? btn('Tentar de novo', 'quizDeNovo', {}, 'alt sm') : ''}${btn(Q.i + 1 < Q.lista.length ? 'Próxima ›' : 'Ver resultado', 'quizIr', { i: Q.i + 1 }, 'navy')}</div>`
    : `<button type="button" class="btn full big navy" data-a="quizResp" ${marcada ? '' : 'disabled'} style="margin-top:12px">Responder</button>
      <div class="small" style="text-align:center;margin-top:8px">${marcada ? 'Confira e toque em Responder.' : 'Escolha uma alternativa.'}</div>
      <div class="row qnav">${Q.i > 0 ? btn('‹ Anterior', 'quizIr', { i: Q.i - 1 }, 'alt sm') : '<span></span>'}${btn('Pular ›', 'quizIr', { i: Q.i + 1 }, 'alt sm')}</div>`;
  return `${topo2}${barra(feitas, Q.lista.length, 'gold')}<div class="small" style="margin:4px 2px 10px">${feitas} de ${plural(Q.lista.length, 'questão respondida', 'questões respondidas')}</div>
    ${textoHtml}<div class="card qcard"><div class="qtags"><span class="qn">Questão ${Q.nums ? Q.i + 1 : num}</span>${num >= 1000 ? '<span>extra</span>' : Q.nums ? `<span>nº ${num} da aula</span>` : ''}<span>${q.real ? esc(q.origem) : 'Inédita'}</span>${q.assunto && !Q.mista ? `<span>${esc(q.assunto)}</span>` : ''}</div>
    <div class="qen">${enun}</div><div class="qalts">${alts}</div></div>${depois}`;
}

// ---------- ligações com a aula, a tarefa e o formulário do mentor
function linhaQuestoes(a, au, m) {
  const ok = m.arqId || m.url, pq = m.quiz ? placarQuiz(a, m) : null;
  const sub = pq ? (pq.feitas ? `${pq.feitas} de ${pq.n} respondidas · ${pq.certas} certas` : `${plural(pq.n, 'questão', 'questões')} para resolver aqui`) : (m.versao ? `versão ${esc(m.versao)}` : '');
  return `<div class="aul"><span class="aul-i">✍️</span><div class="grow"><b>Questões comentadas</b>${sub ? `<div class="small">${sub}</div>` : ''}</div>
    ${m.quiz ? btn(pq.feitas && pq.feitas < pq.n ? 'Continuar' : 'Resolver', 'quizIni', { aula: au.id }, 'sm') : ''}${ok ? btn(m.quiz ? 'PDF' : 'Ler', 'abrirMat', { id: m.id }, 'sm navy') + (m.arqId ? btn('⬇', 'baixarMat', { id: m.id }, 'sm alt') : '') : m.quiz ? '' : '<em class="small">em breve</em>'}</div>`;
}
const camposQuiz = au => {
  const m = au && au.partes.questoes, q = m && m.quiz;
  return `<div class="fl"><label>✍️ Questões interativas</label><div class="g2" style="gap:6px">
      <div><div class="hint">Questões (.json)</div><input type="file" name="quiz" accept="application/json,.json"></div>
      <div><div class="hint">Textos de apoio (.json, se houver)</div><input type="file" name="quizTxt" accept="application/json,.json"></div></div>
    <div class="hint" style="margin-top:6px">Imagens das questões (se houver, pode escolher várias)</div><input type="file" name="quizImg" accept="image/png,image/jpeg,image/webp,image/gif" multiple>
    <div class="hint">${q ? `Já tem ${plural(q.n, 'questão interativa', 'questões interativas')}: enviar outro arquivo substitui. As respostas dos alunos ficam guardadas pelo número da questão.` : 'O aluno responde na tela e só depois vê a resposta rápida e, se quiser, o comentário completo.'}</div></div>`;
};

Object.assign(A, {
  quizIni: ds => { const a = aluno(R.alunoId); if (a) iniciarQuiz(a, ds.aula, ds.modo || 'todas', ds.nums ? ds.nums.split(',').map(Number).filter(Boolean) : null) },
  quizSel: ds => { if (R.quiz) { R.quiz.sel = ds.l; render() } },
  quizResp: () => {
    const Q = R.quiz, a = aluno(R.alunoId); if (!Q || !a || !Q.sel) return;
    const num = Q.lista[Q.i], q = Q.d.questoes.find(x => x.numero === num), ok = Q.sel === q.gabarito;
    const au = q._aula || Q.aula, nn = q._n || num;
    const rr = a.resp = a.resp || {}, mapa = rr[au] = rr[au] || {}, ant = mapa[nn] ? { ...mapa[nn] } : null;
    mapa[nn] = { r: Q.sel, ok, n: (ant ? ant.n : 0) + 1, em: agora(), ...(ok ? {} : { motivo: '' }), ...(ok && ant && !ant.ok ? { corrigida: agora(), motivoAnt: ant.motivo || '' } : {}) };
    if (!salvar()) { if (ant) mapa[nn] = ant; else delete mapa[nn]; return }
    Q.sessao[num] = mapa[nn]; Q.sel = null; Q.tentar = null; Q.comp = false; render();
  },
  quizComp: () => { if (R.quiz) { R.quiz.comp = true; render() } },
  quizDeNovo: () => { const Q = R.quiz; if (!Q) return; Q.tentar = Q.lista[Q.i]; Q.sel = null; Q.comp = false; render() },
  quizIr: ds => { const Q = R.quiz; if (!Q) return; Q.i = Math.max(0, Math.min(Q.lista.length, +ds.i)); Q.sel = null; Q.tentar = null; Q.comp = false; render(); scrollTo(0, 0) },
  quizSair: () => { R.quiz = null; render(); scrollTo(0, 0) }
});

// ---------- caderno de erros: o aluno diz por que errou
const MOTIVOS = [['conteudo', '📚', 'Não sabia o conteúdo'], ['esqueci', '🧠', 'Sabia, mas esqueci'], ['confusao', '🔀', 'Confundi conceitos'], ['interpretacao', '🔎', 'Interpretei mal o enunciado'], ['atencao', '👀', 'Falta de atenção'], ['banca', '🎯', 'Caí na pegadinha da banca']];
function motivoHtml(a, Q, q, num) {
  const au = q._aula || Q.aula, nn = q._n || num, r = respDe(a, au)[nn] || {};
  return `<div class="qmot"><b>Por que você errou?</b> <span class="small">Ajuda a revisar do jeito certo. Fica no seu caderno de erros.</span>
    <div class="qmot-o">${MOTIVOS.map(([k, ic, t]) => `<button type="button" class="${r.motivo === k ? 'on' : ''}" data-a="quizMotivo" data-k="${k}">${ic} ${t}</button>`).join('')}</div></div>`;
}
// revisão misturada: questões de aulas já estudadas, sem dizer o assunto; prioriza as erradas e as feitas há mais tempo
async function iniciarMista(a, { qtd = 12, nums = null, titulo = 'Revisão misturada', depois = '' } = {}) {
  const aulas = nums ? aulasTodas().filter(au => nums[au.id]) : aulasDoAluno(a).filter(au => au.partes.questoes && au.partes.questoes.quiz && (PREVIA || progressoAula(a, au).feitas > 0));
  if (!aulas.length) return toast('Estude a primeira teoria para liberar a revisão misturada.');
  toast('Montando a sua revisão…');
  const pool = [];
  for (const au of aulas) {
    let d; try { d = await Quiz.get(au.id, au.partes.questoes.quiz.versao) } catch (e) { return toast(e.message, true) }
    const lib = modulosLiberados(a, au), rs = respDe(a, au.id);
    d.questoes.filter(q => nums ? nums[au.id].includes(q.numero) : (!lib || !q.modulo || lib.has(String(q.modulo)))).forEach(q => {
      const r = rs[q.numero], peso = nums ? (nums[au.id].indexOf(q.numero)) : r ? (r.ok ? 2 + (Date.now() - Date.parse(r.em)) / -864e8 : 0) : 1;
      pool.push({ q, au, d, peso });
    });
  }
  if (!pool.length) return toast('Ainda não há questões para revisar.');
  const h = [...hoje()].reduce((s, c) => s * 31 + c.charCodeAt(0) >>> 0, 11);
  pool.forEach((x, i) => x.r = ((h ^ (i * 2654435761)) >>> 0) % 1000 / 1000);
  const sel = (nums ? pool.sort((x, y) => x.peso - y.peso) : pool.sort((x, y) => (x.peso + x.r * .9) - (y.peso + y.r * .9))).slice(0, qtd);
  if (!nums) sel.sort((x, y) => x.r - y.r);   // embaralha: não dá para adivinhar o assunto pela ordem
  const d = { questoes: [], textos: {}, imagens: {} };
  sel.forEach(({ q, au, d: dd }, k) => {
    const tx = q.texto ? au.id + ':' + q.texto : null;
    if (tx && dd.textos[q.texto]) d.textos[tx] = dd.textos[q.texto];
    if (q.imagem && dd.imagens[q.imagem]) d.imagens[au.id + ':' + q.imagem] = dd.imagens[q.imagem];
    d.questoes.push({ ...q, numero: k + 1, _aula: au.id, _n: q.numero, texto: tx, imagem: q.imagem ? au.id + ':' + q.imagem : null });
  });
  R.quiz = { aula: '', titulo, d, lista: d.questoes.map(q => q.numero), nums: null, i: 0, modo: 'mista', sel: null, refazer: true, tentar: null, comp: false, sessao: {}, mista: nums ? 'Versão curta do dia: mantém a sua sequência, mas o dia continua aberto.' : 'Questões de assuntos que você já estudou, misturadas. O assunto só aparece no comentário.', depois };
  render(); scrollTo(0, 0);
}
Object.assign(A, {
  quizMotivo: ds => {
    const Q = R.quiz, a = aluno(R.alunoId); if (!Q || !a) return;
    const num = Q.lista[Q.i], q = Q.d.questoes.find(x => x.numero === num), au = q._aula || Q.aula, nn = q._n || num, r = respDe(a, au)[nn];
    if (!r) return; const ant = r.motivo; r.motivo = ds.k; if (!salvar()) r.motivo = ant; render();
  },
  mista: () => { const a = aluno(R.alunoId); if (a) iniciarMista(a) },
});
