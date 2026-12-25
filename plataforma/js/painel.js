// Telas de entrada do aluno: início, meu estudo (ciclos), questões extras com filtros e menu "Mais"
import { E, $, $$, esc, rpc, ir, ic, tempo, data, pct, pl, avisar, ocupar, vazio, emOrdem, ORIGEM, reais } from './base.js';
import { S, barra } from './aluno.js';
import { zap } from './publica.js';
const pronto = d => !!d.total && d.feitas >= d.total;
const proximo = tr => { const l = tr.ciclos.flatMap(c => c.dias.map(d => ({ ...d, c: c.numero }))).filter(d => d.livre); return l.find(d => d.iniciado && !pronto(d)) || l.find(d => !pronto(d)) };
const atalho = ([href, icone, nome, txt]) => `<a class="atalho" href="#/${href}"><i>${ic(icone)}</i><b>${nome}</b><span>${txt}</span></a>`;

export async function hoje(t) {
  const [tr, ca, ab] = await Promise.all([rpc('trilha', S()), rpc('cartoes_painel', S()), rpc('sessoes_abertas', S())]);
  const prox = proximo(tr), nome = (E.sit.nome || '').split(' ')[0], te = E.sit.estado === 'teste', D = prox && await rpc('dia', { p_dia: prox.id });
  const at = D ? emOrdem(D.atividades).filter(a => !a.opcional) : [], ag = at.find(a => a.estado !== 'concluida');
  t.innerHTML = `<h1>${nome ? `Olá, ${esc(nome)}` : 'Olá'}</h1>${E.sit.avisos.map(a => `<aside class="recado"><b>${esc(a.titulo)}</b><p>${esc(a.texto)}</p></aside>`).join('')}
  ${prox ? `<section class="hoje-c"><p class="hoje-o">Seu estudo de hoje</p><p class="hoje-n">Ciclo ${prox.c} <i></i> Dia ${prox.numero}</p><h2>${esc(prox.titulo)}</h2><ol>${at.map(a => `<li class="${a.estado === 'concluida' ? 'ok' : a === ag ? 'agora' : ''}">${ic(a.estado === 'concluida' ? 'ok' : a.tipo)}<span>${esc(a.titulo)}</span><em>${tempo(a.minutos)}</em></li>`).join('')}</ol><p class="hoje-t">${prox.feitas} de ${prox.total} atividades concluídas · ${tempo(prox.minutos)} no total</p><a class="bt grande" href="#/dia/${prox.id}">${prox.iniciado ? 'Continuar de onde parei' : 'Começar o dia'}</a></section>`
    : tr.ciclos.some(c => c.dias.some(d => d.livre)) ? `<section class="destaque"><h2>Você concluiu tudo o que está liberado</h2><p>${te ? 'Gostou? Na assinatura você continua do ponto em que parou.' : 'Aproveite para rever seus erros e treinar questões até o próximo ciclo ser liberado.'}</p><a class="bt" href="#/${te ? 'conta' : 'questoes'}">${te ? 'Ver a assinatura' : 'Treinar questões'}</a></section>` : vazio('Nenhum dia liberado ainda', 'Assim que houver um dia publicado, ele aparece aqui.')}
  ${tr.ciclos.length ? `<section><div class="tit"><h2>Seus ciclos</h2><a href="#/estudo">Ver todos os dias</a></div><div class="mini-c">${tr.ciclos.map(c => { const f = c.dias.filter(pronto).length, l = c.livre || c.dias.some(d => d.livre); return `<a href="#/estudo/${c.numero}" class="${l ? '' : 'preso'}"><b>Ciclo ${c.numero}</b><span>${l ? `${f} de ${c.dias.length} dias` : te ? 'Na assinatura' : 'Ainda fechado'}</span>${barra(f, c.dias.length)}</a>` }).join('')}</div></section>` : ''}
  ${ab.length ? `<section><h2>Para terminar</h2><ul class="lista">${ab.map(s => `<li><a href="#/sessao/${s.id}">${ic(s.modo === 'simulado' ? 'simulado' : 'questoes')}<div><b>${esc(s.titulo)}</b><span>${s.feitas} de ${s.total} respondidas${s.limite ? `, até ${data(s.limite, 1)}` : ''}</span></div>${ic('vai')}</a></li>`).join('')}</ul></section>` : ''}
  <section><h2>Treinar e revisar</h2><div class="atalhos">${[['mapas', 'mapa', 'Mapas mentais', 'Reveja a aula em uma página'], ['questoes', 'questoes', 'Questões extras', 'Escolha disciplina, banca e assunto'], ['cards', 'cards', 'Flashcards', ca.hoje ? `${pl(ca.hoje, 'cartão', 'cartões')} para hoje` : 'Nada pendente hoje'], ['questoes/erros', 'erros', 'Meus erros', 'Refaça o que errou'], ['simulados', 'simulado', 'Simulados', 'Prova com tempo'], ['biblioteca', 'teoria', 'Biblioteca', 'Aulas e legislação']].map(atalho).join('')}</div></section>`;
}

// ---------- meu estudo: um ciclo por vez ----------
export async function estudo(t, qual) {
  const tr = await rpc('trilha', S()), te = E.sit.estado === 'teste', px = proximo(tr);
  if (!tr.ciclos.length) return void (t.innerHTML = `<h1>Meu estudo</h1>${vazio('Nenhum ciclo publicado', 'Assim que houver um ciclo, ele aparece aqui.')}`);
  let at = tr.ciclos.find(c => c.numero === +qual) || tr.ciclos.find(c => c.numero === px?.c) || tr.ciclos[0];
  const aberto = c => c.livre || c.dias.some(d => d.livre), feitos = c => c.dias.filter(pronto).length;
  const est = c => !aberto(c) ? (te ? 'Na assinatura' : 'Fechado') : c.dias.length && feitos(c) === c.dias.length ? 'Concluído' : c.numero === px?.c ? 'Você está aqui' : c.dias.some(d => d.iniciado) ? 'Em andamento' : 'Liberado';
  // no teste, o convite para assinar aparece logo depois do último dia liberado
  const soltos = tr.ciclos.flatMap(c => c.dias).filter(d => d.livre), ultimo = soltos.at(-1), of = E.area.oferta;
  const convite = () => `<li class="assine"><div><b>Do Dia ${ultimo.numero + 1} em diante, só na assinatura</b><p>Você continua do ponto em que parou, com todos os dias, questões e mapas.</p>${of ? `<p class="valor">${reais(of.centavos)} <span>${esc(of.periodicidade)}</span></p>` : ''}<a class="bt grande" href="#/conta">Quero assinar</a></div></li>`;
  const linha = d => { const ok = pronto(d), ag = d.id === px?.id, sim = d.tipo === 'simulado', dz = d.disciplinas || [], cl = ok ? 'ok' : ag ? 'agora' : d.livre ? '' : 'preso';
    const m = `<span class="d-n"><small>Dia</small><b>${d.numero}</b></span><span class="d-t"><b>${esc(d.titulo)}</b><small>${sim ? 'Simulado que fecha o ciclo' : esc(dz.slice(0, 2).join(' + ')) + (dz.length > 2 ? ` e mais ${dz.length - 2}` : '')}</small>${d.livre && d.feitas && !ok ? barra(d.feitas, d.total) : ''}<small class="d-i">${tempo(d.minutos)}${d.livre ? ` · ${d.feitas} de ${d.total} atividades` : ''}</small></span><span class="tag${ag ? ' cheia' : !ok && !(d.livre && d.feitas) ? ' so' : ''}">${ok ? ic('ok') + 'Feito' : ag ? 'Estudar' : d.livre ? (d.feitas ? 'Continuar' : ic('vai')) : ic('cadeado')}</span>`;
    return `<li class="${cl}${sim ? ' sim-d' : ''}">${d.livre ? `<a href="#/dia/${d.id}">${m}</a>` : te ? `<a href="#/conta" aria-label="Dia ${d.numero}, ${esc(d.titulo)}: disponível na assinatura">${m}</a>` : `<div>${m}</div>`}</li>${te && d.id === ultimo?.id ? convite() : ''}` };
  const pinta = () => { const c = at, f = feitos(c), ab = aberto(c), dz = [...new Set(c.dias.flatMap(d => d.disciplinas || []))];
    t.innerHTML = `<h1>Meu estudo</h1><p class="lide">Escolha o ciclo e siga os dias em ordem. O simulado fecha o ciclo.</p>
    <div class="abas-c" role="tablist" aria-label="Ciclos">${tr.ciclos.map(k => `<button role="tab" id="aba${k.numero}" aria-selected="${k === c}" aria-controls="ciclo" tabindex="${k === c ? 0 : -1}" data-c="${k.numero}" class="${aberto(k) ? '' : 'preso'}"><small>Ciclo</small><b>${k.numero}</b><span>${est(k)}</span></button>`).join('')}</div>
    <section id="ciclo" role="tabpanel" aria-labelledby="aba${c.numero}"><header class="ciclo-c"><p>Ciclo ${c.numero}${c.status !== 'publicado' ? ' (rascunho)' : ''}</p><h2>${esc(c.titulo)}</h2>${ab ? `<div class="ciclo-p"><b>${pct(f, c.dias.length)}%</b><div>${barra(f, c.dias.length)}<span>${f} de ${c.dias.length} dias concluídos</span></div></div>` : `<p class="tranca">${ic('cadeado')} ${te ? 'Disponível na assinatura.' : c.disponivel_em ? `Previsto para ${data(c.disponivel_em)}.` : 'Será liberado conforme o andamento da turma.'}</p>`}${px && px.c === c.numero ? `<a class="bt grande" href="#/dia/${px.id}">${px.iniciado ? 'Continuar' : 'Começar'} o Dia ${px.numero}</a>` : te && !ab ? '<a class="bt grande" href="#/conta">Ver a assinatura</a>' : ''}</header>
    <details class="sobre-c"><summary>O que você estuda neste ciclo</summary><p>${esc(c.objetivos || '')}</p><p class="chips">${dz.map(x => `<span>${esc(x)}</span>`).join('')}</p></details>
    <h3 class="dias-h">Dias do Ciclo ${c.numero}</h3><ol class="dias-l">${c.dias.map(linha).join('')}</ol></section>`;
    const bs = $$('[role=tab]', t); bs.forEach((b, i) => { b.onclick = () => { at = tr.ciclos.find(x => x.numero === +b.dataset.c); history.replaceState(null, '', '#/estudo/' + at.numero); pinta(); $(`#aba${at.numero}`).focus({ preventScroll: true }) }; b.onkeydown = e => { const n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1; if (bs[n]) bs[n].click() } });
    const a = $('[aria-selected=true]', t); a.parentNode.scrollLeft = a.offsetLeft - a.parentNode.offsetLeft - 16;
  };
  pinta();
}

// ---------- questões extras: barra de filtros ----------
const VAZIO = () => ({ disciplinas: [], assuntos: [], bancas: [], situacao: [], origens: [], anos: [], niveis: [] });
const SIT = { nao_respondidas: 'Não respondidas', erradas: 'Que errei', favoritas: 'Favoritas' };
let memoria = null, areaMem = null;
export async function questoes(t, modo) {
  const F = await rpc('filtros', S());
  if (!F.total) return void (t.innerHTML = `<h1>Questões extras</h1>${vazio('Nenhuma questão liberada', 'As questões aparecem conforme os ciclos são liberados.')}`);
  if (areaMem !== E.slug || !memoria) { memoria = { f: VAZIO(), modo: 'estudo', qtd: 10, ordem: 1 }; areaMem = E.slug }
  const M = memoria; if (modo === 'erros') { M.f = VAZIO(); M.f.situacao = ['erradas'] }
  const ass = F.disciplinas.flatMap(d => (d.assuntos || []).flatMap(a => [{ v: a.id, t: a.nome, n: a.n, d: d.id }, ...(a.subs || []).map(s => ({ v: s.id, t: s.nome, n: s.n, d: d.id, pai: a.id }))]));
  // só mantém na memória o que ainda existe para este aluno
  M.f.disciplinas = M.f.disciplinas.filter(x => F.disciplinas.some(d => d.id === x)); M.f.assuntos = M.f.assuntos.filter(x => ass.some(a => a.v === x)); for (const k of ['bancas', 'anos', 'niveis', 'origens']) M.f[k] = M.f[k].filter(x => F[k].some(o => String(o.v) === x));
  const G = {
    disciplinas: { nome: 'Disciplina', todas: 'Todas as disciplinas', um: 'disciplina', mais: 'disciplinas', icone: 'teoria', op: () => F.disciplinas.map(d => ({ v: d.id, t: d.nome, n: d.n })) },
    assuntos: { nome: 'Assunto', todas: 'Todos os assuntos', um: 'assunto', mais: 'assuntos', icone: 'assunto', op: () => ass.filter(a => !M.f.disciplinas.length || M.f.disciplinas.includes(a.d)) },
    bancas: { nome: 'Banca', todas: 'Todas as bancas', um: 'banca', mais: 'bancas', icone: 'banca', op: () => F.bancas.map(x => ({ ...x, v: String(x.v), t: x.v })) },
    origens: { nome: 'Origem', op: () => F.origens.map(x => ({ ...x, t: ORIGEM[x.v] })) }, anos: { nome: 'Ano', op: () => F.anos.map(x => ({ ...x, v: String(x.v), t: String(x.v) })) }, niveis: { nome: 'Nível', op: () => F.niveis.map(x => ({ ...x, t: x.v })) }
  };
  const nomeDe = (k, v) => k === 'situacao' ? SIT[v] : k === 'assuntos' ? ass.find(a => a.v === v)?.t : G[k].op().find(o => o.v === v)?.t;
  // disciplina com assunto marcado vale só pelos assuntos; as demais disciplinas marcadas entram inteiras
  const filtro = (base = M.f) => { const o = { ...base }, com = new Set(o.assuntos.map(v => ass.find(a => a.v === v).d)), inteiras = o.disciplinas.filter(d => !com.has(d)); if (o.assuntos.length) { o.assuntos = [...o.assuntos, ...ass.filter(a => inteiras.includes(a.d)).map(a => a.v)]; o.disciplinas = [] } return o };
  const contar = f => rpc('contar', { ...S(), p_filtros: f });
  t.innerHTML = `<h1>${modo === 'erros' ? 'Rever meus erros' : 'Questões extras'}</h1><p class="lide">Monte seu treino. Você pode marcar mais de uma opção em cada filtro.</p>
  <section class="montar"><div class="campos"></div><button type="button" class="lk mf" aria-expanded="false">${ic('filtro')}<span>Mais filtros</span></button><div class="extras" hidden></div><div class="esc" aria-live="polite"></div></section>
  <section class="montar"><h2>Quais questões?</h2><div class="seg" data-k="situacao">${[['', 'Todas'], ...Object.entries(SIT)].map(([v, n]) => `<button type="button" data-v="${v}">${n}</button>`).join('')}</div>
  <h2>Quantas?</h2><div class="seg" data-k="qtd">${[5, 10, 20, 30, 50].map(n => `<button type="button" data-v="${n}">${n}</button>`).join('')}</div>
  <h2>Como corrigir?</h2><div class="seg dois" data-k="modo"><button type="button" data-v="estudo"><b>Na hora</b><small>Comentário depois de cada resposta</small></button><button type="button" data-v="treino"><b>Só no fim</b><small>Como no dia da prova</small></button></div>
  <label class="opc"><input type="checkbox" id="mist"> <span>Misturar a ordem das questões</span></label></section>
  <div class="comecar"><p id="cont" aria-live="polite"></p><button class="bt grande" id="vai">Começar</button></div>`;
  let n = 0;
  const conta = async () => { const v = ++n; try { const q = await contar(filtro()); if (v !== n || !$('#cont')) return; const m = Math.min(q, M.qtd); $('#cont').innerHTML = q ? `<b>${q}</b> ${q === 1 ? 'questão disponível' : 'questões disponíveis'}` : M.f.situacao.includes('erradas') ? 'Você não tem erros nesta seleção.' : 'Nenhuma questão com essa combinação. Tire algum filtro.'; $('#vai').textContent = q ? `Começar com ${pl(m, 'questão', 'questões')}` : 'Começar'; $('#vai').disabled = !q } catch { avisar('Não foi possível contar as questões.', 1) } };
  const resumo = k => { const l = M.f[k]; return !l.length ? G[k].todas : l.length === 1 ? nomeDe(k, l[0]) : pl(l.length, G[k].um, G[k].mais) };
  function pinta() {
    $('.campos', t).innerHTML = ['disciplinas', 'bancas', 'assuntos'].map(k => `<button type="button" class="campo${M.f[k].length ? ' tem' : ''}" data-g="${k}" aria-haspopup="dialog">${ic(G[k].icone)}<span><small>${G[k].nome}</small><b>${esc(resumo(k))}</b></span>${ic('baixo')}</button>`).join('');
    $('.extras', t).innerHTML = ['origens', 'anos', 'niveis'].map(k => G[k].op().length ? `<h3>${G[k].nome}</h3><div class="fichas">${G[k].op().map(o => `<label class="ficha"><input type="checkbox" data-x="${k}" value="${esc(o.v)}"${M.f[k].includes(o.v) ? ' checked' : ''}><span>${esc(o.t)}</span></label>`).join('')}</div>` : '').join('');
    const mk = ['disciplinas', 'bancas', 'assuntos', 'origens', 'anos', 'niveis'].flatMap(k => M.f[k].map(v => [k, v])), ex = M.f.origens.length + M.f.anos.length + M.f.niveis.length;
    $('.mf span', t).textContent = `Mais filtros: origem, ano e nível${ex ? ` (${ex})` : ''}`;
    $('.esc', t).innerHTML = mk.length ? `${mk.map(([k, v]) => `<button type="button" data-k="${k}" data-v="${esc(v)}" aria-label="Tirar ${esc(nomeDe(k, v))}">${esc(nomeDe(k, v))}${ic('x')}</button>`).join('')}<button type="button" class="lk" data-limpa>Limpar tudo</button>` : '';
    $$('[data-g]', t).forEach(b => b.onclick = () => escolher(b.dataset.g)); $$('[data-x]', t).forEach(i => i.onchange = () => { troca(i.dataset.x, i.value); muda(`[data-x=${i.dataset.x}][value="${CSS.escape(i.value)}"]`) });
    $$('.esc [data-k]', t).forEach(b => b.onclick = () => { troca(b.dataset.k, b.dataset.v); limpaAss(); muda() }); $('[data-limpa]', t)?.addEventListener('click', () => { const s = M.f.situacao; M.f = VAZIO(); M.f.situacao = s; muda() });
    $$('.seg button', t).forEach(b => { const k = b.parentNode.dataset.k, v = b.dataset.v, on = k === 'situacao' ? (v ? M.f.situacao.includes(v) : !M.f.situacao.length) : String(M[k]) === v; b.setAttribute('aria-pressed', on) });
  }
  const troca = (k, v) => { const l = M.f[k]; M.f[k] = l.includes(v) ? l.filter(x => x !== v) : [...l, v] };
  const limpaAss = () => { if (M.f.disciplinas.length) M.f.assuntos = M.f.assuntos.filter(v => M.f.disciplinas.includes(ass.find(a => a.v === v).d)) };
  const muda = foco => { pinta(); conta(); if (foco) $(foco, t)?.focus() };
  // janela de escolha: busca, várias opções e quantidade já considerando os outros filtros
  async function escolher(k) {
    const g = G[k], ops = g.op(), sel = new Set(M.f[k]), dl = document.createElement('dialog'), outros = { ...M.f, [k]: [] }; if (k === 'disciplinas') outros.assuntos = [];
    const temOutro = Object.entries(outros).some(([x, l]) => l.length && !(k === 'assuntos' && x === 'disciplinas')), num = o => `<em data-n="${o.v}">${temOutro ? '' : o.n}</em>`;
    const li = o => `<label class="op${o.pai ? ' filha' : ''}" data-t="${esc(o.t.toLowerCase())}"><input type="checkbox" value="${esc(o.v)}"${sel.has(o.v) ? ' checked' : ''}><span>${esc(o.t)}</span>${num(o)}</label>`;
    dl.className = 'folha'; dl.setAttribute('aria-label', g.nome);
    dl.innerHTML = `<header><h2>${g.nome}</h2><button type="button" class="fx" aria-label="Fechar">${ic('x')}</button></header>${ops.length > 8 ? `<label class="bsc">${ic('busca')}<input type="search" placeholder="Buscar ${g.um}" aria-label="Buscar ${g.um}"></label>` : ''}<div class="ops">${k === 'assuntos' ? '<p class="mudo">Sem assunto marcado, a disciplina entra inteira.</p>' : ''}${k === 'assuntos' ? F.disciplinas.map(d => { const l = ops.filter(o => o.d === d.id); return l.length ? `<section><h3>${esc(d.nome)}</h3>${l.map(li).join('')}</section>` : '' }).join('') : ops.map(li).join('')}<p class="nada mudo" hidden>Nada encontrado com essa palavra.</p></div><footer><button type="button" class="bt claro" data-z>Desmarcar</button><button type="button" class="bt" data-ok></button></footer>`;
    const rot = () => { $('[data-ok]', dl).textContent = sel.size ? `Aplicar ${pl(sel.size, g.um, g.mais)}` : `Usar ${g.todas.toLowerCase()}`; $('[data-z]', dl).disabled = !sel.size };
    document.body.append(dl); rot(); dl.showModal(); dl.onclose = () => dl.remove(); dl.onclick = e => { if (e.target === dl) dl.close() };
    $('.fx', dl).onclick = () => dl.close(); $('.ops', dl).onchange = e => { const v = e.target.value; e.target.checked ? sel.add(v) : sel.delete(v); rot() };
    $('[data-z]', dl).onclick = () => { sel.clear(); $$('input[type=checkbox]', dl).forEach(x => x.checked = false); rot() };
    $('[data-ok]', dl).onclick = () => { M.f[k] = ops.filter(o => sel.has(o.v)).map(o => o.v); limpaAss(); dl.close(); muda(`[data-g=${k}]`) };
    $('.bsc input', dl)?.addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(); let v = 0; $$('.op', dl).forEach(x => { x.hidden = !x.dataset.t.includes(q); v += !x.hidden }); $$('.ops section', dl).forEach(s => s.hidden = !$$('.op', s).some(x => !x.hidden)); $('.nada', dl).hidden = v > 0 });
    if (temOutro && ops.length <= 30) await Promise.all(ops.map(async o => { try { const q = await contar(filtro({ ...outros, ...(k === 'assuntos' ? { disciplinas: [] } : {}), [k]: [o.v] })), e = $(`[data-n="${CSS.escape(o.v)}"]`, dl); if (e) { e.textContent = q; e.closest('.op').classList.toggle('zero', !q) } } catch { } }));
  }
  $('.mf', t).onclick = e => { const b = e.currentTarget, x = $('.extras', t); x.hidden = !x.hidden; b.setAttribute('aria-expanded', !x.hidden) };
  $$('.seg button', t).forEach(b => b.onclick = () => { const k = b.parentNode.dataset.k, v = b.dataset.v; if (k === 'situacao') M.f.situacao = v ? [v] : []; else M[k] = k === 'qtd' ? +v : v; muda() });
  $('#mist').checked = !!M.ordem; $('#mist').onchange = e => { M.ordem = e.target.checked ? 1 : 0 };
  $('#vai').onclick = e => ocupar(e.currentTarget, async () => ir('sessao/' + await rpc('sessao_criar', { ...S(), p_modo: M.modo, p_origem: 'extra', p_filtros: filtro(), p_qtd: M.qtd, p_embaralhar: !!M.ordem })));
  muda();
}

export async function mais(t) { t.innerHTML = `<h1>Mais</h1><div class="atalhos">${[['mapas', 'mapa', 'Mapas mentais', 'Todos os mapas, por disciplina'], ['cards', 'cards', 'Flashcards', 'Cartões para memorizar'], ['simulados', 'simulado', 'Simulados', 'Prova com tempo e resultado'], ['biblioteca', 'teoria', 'Biblioteca', 'Todas as aulas e leis'], ['desempenho', 'desempenho', 'Desempenho', 'Acertos por disciplina'], ['conta', 'conta', 'Minha conta', 'Assinatura e senha']].map(atalho).join('')}</div><p><a class="bt claro" target="_blank" rel="noopener" href="${zap('Olá! Preciso de ajuda na plataforma.')}">Pedir ajuda no WhatsApp</a></p>` }

// ---------- mapas mentais ----------
export async function mapas(t) {
  const l = (await rpc('biblioteca', S())).filter(x => x.tipo === 'mapa'), te = E.sit.estado === 'teste', D = [...new Set(l.map(x => x.disciplina))];
  if (!l.length) return void (t.innerHTML = `<h1>Mapas mentais</h1>${vazio('Nenhum mapa publicado', 'Assim que houver um mapa, ele aparece aqui.')}`);
  t.innerHTML = `<h1>Mapas mentais</h1><p class="lide">Toque no mapa para abrir. Tente lembrar o conteúdo antes de ler.</p>${D.map(d => `<section><h2>${esc(d || 'Outros')}</h2><div class="mapas-l">${l.filter(x => x.disciplina === d).map(x => { const n = +(x.titulo.match(/\((\d+) mapas?\)/) || [])[1], nome = x.titulo.replace(/\s*\(\d+ mapas?\)/, '').replace(/\s*\|\s*Mapas mentais$/, ''), m = `<i>${ic(x.livre ? 'mapa' : 'cadeado')}</i><span><b>${esc(nome)}</b><small>${x.ciclo ? `Ciclo ${x.ciclo}` : ''}${n ? ` · ${n} mapas` : ''}${x.livre ? '' : te ? ' · na assinatura' : ' · ainda não liberado'}</small></span>${ic('vai')}`; return x.livre ? `<a href="#/ler/${x.versao_id}">${m}</a>` : te ? `<a class="preso" href="#/conta">${m}</a>` : `<div class="preso">${m}</div>` }).join('')}</div></section>`).join('')}`;
}
