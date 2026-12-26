import { emOrdem, sb, E, $, $$, esc, reais, tempo, rpc, ir, ic, ocupar, avisar, regua, TIPO, pl, guarda, vazio, data } from './base.js';
import { situacao, temAcesso, rotear } from './principal.js';
const ZAP = 'https://wa.me/5565996818656?text=';
export const zap = t => ZAP + encodeURIComponent(t);
const oferta = o => o ? `${reais(o.centavos)} ${esc(o.periodicidade)}` : '';

export async function paginaAreas(t) {
  const a = await rpc('areas_publicas');
  const card = x => `<a class="cargo" style="--area:${esc(x.publico.cor || '#14243F')}" href="#/area/${x.slug}">${x.publico.imagem ? `<img src="${esc(x.publico.imagem)}" alt="" loading="lazy" style="object-position:${esc(x.publico.imagem_foco || 'center')}">` : ''}<span>${esc(x.publico.area || '')}</span><b>${esc(x.nome)}</b></a>`;
  const g = [], ant = guarda.ler('grupo');
  for (const x of a) { const n = x.publico.area || 'Outras assinaturas'; let k = g.find(y => y.n === n); if (!k) g.push(k = { n, l: [] }); k.l.push(x) }
  g.sort((p, q) => (q.n === ant) - (p.n === ant));
  t.innerHTML = `<section class="escolha"><h1>O que você vai estudar?</h1><p>Cada assinatura tem a própria trilha de estudo, com os dias já organizados.</p>${g.map(k => `<h2 class="grupo">${esc(k.n)}</h2>${/policia/i.test(k.n.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) ? '<p class="mudo">Escolha a sua carreira.</p>' : ''}<div class="cartoes">${k.l.map(card).join('')}</div>`).join('') || vazio('Nenhuma assinatura aberta agora', 'Volte em breve.')}</section>`;
  $$('.cargo', t).forEach((c, i) => c.addEventListener('click', () => guarda.por('grupo', a.find(x => c.getAttribute('href') === '#/area/' + x.slug)?.publico?.area || '')));
}

const acao = () => {
  const s = E.sit?.estado;
  if (!E.usuario) return `<a class="bt grande" href="#/criar">Conhecer a plataforma por ${E.area.teste_horas / 24} dias</a>`;
  if (temAcesso()) return '<a class="bt grande" href="#/hoje">Continuar meus estudos</a>';
  if (s === 'sem_acesso') return `<button class="bt grande" data-teste>Começar meus ${E.area.teste_horas / 24} dias grátis</button>`;
  return '<a class="bt grande" href="#/conta">Ver como assinar</a>';
};
export async function ativarTeste(b) { await ocupar(b, async () => { E.sit = await rpc('ativar_teste', { p_slug: E.slug }); if (/^#\/hoje/.test(location.hash)) await rotear(); else ir('hoje') }) }

export async function paginaArea(t, ancora) {
  const a = E.area, p = a.publico || {}, d = a.teste_horas / 24, x = a.exemplo, N = a.numeros;
  const itens = [['teoria', 'Aulas de teoria', `${pl(N.materiais, 'material', 'materiais')} para ler no site, com quadros, tabelas e a norma citada.`, N.materiais], ['questoes', 'Questões comentadas', `${N.questoes} questões, ${N.reais} delas de provas reais, com o motivo de cada alternativa.`, N.questoes], ['simulado', 'Simulado por ciclo', 'Cronometrado, com resultado por disciplina e por assunto.', a.ciclos.length], ['flashcards', 'Flashcards', `${N.cartoes} cartões que voltam no dia certo para você não esquecer.`, N.cartoes], ['mapa', 'Mapas mentais', `${N.mapas} mapas para revisar o assunto inteiro em poucos minutos.`, N.mapas], ['erros', 'Seu desempenho', 'Acertos na primeira tentativa, erros que se repetem e tempo estudado.', 1]].filter(i => i[3]);
  t.innerHTML = `
  <section class="capa"><div class="capa-t"><p class="olho">${esc(p.area || '')}</p><h1>${esc(p.titulo || a.nome)}</h1><p class="lide">${esc(p.chamada || '')}</p><div class="linha">${acao()}<button class="bt claro grande" data-ir="ciclos">Ver como funciona</button></div>${!E.usuario ? `<p class="mudo">Sem cartão. O teste não vira cobrança.</p>` : ''}</div>${p.imagem ? `<figure><img src="${esc(p.imagem)}" alt="${esc(p.imagem_alt || '')}" width="1402" height="1122" style="object-position:${esc(p.imagem_foco || 'center')}">${p.credito ? `<figcaption>${esc(p.credito)}</figcaption>` : ''}</figure>` : ''}</section>
  ${x?.atividades ? `<section class="faixa-dia"><h2>Um dia de estudo por dentro</h2><p>Este é o dia ${x.dia} do ciclo ${x.ciclo}, do jeito que aparece para o aluno.</p><div class="dia-ex">${regua(x.atividades)}<ol class="lista-ex">${emOrdem(x.atividades).filter(i => !i.opcional).map(i => `<li class="b-${i.bloco}">${ic(i.tipo)}<div><b>${esc(i.titulo)}</b><span>${esc(i.disciplina || TIPO[i.tipo])}${i.referencia ? ` · ${esc(i.referencia)}` : ''}</span></div><em>${tempo(i.minutos)}</em></li>`).join('')}</ol><p class="mudo">Os tempos são uma estimativa para cerca de 3 horas líquidas. Você pausa e volta quando quiser.</p></div></section>` : ''}
  <section id="ciclos"><h2>Como a trilha é organizada</h2><p class="texto">O conteúdo é dividido em ciclos. Cada ciclo tem dias de estudo e termina com um simulado. ${a.ciclos_iniciais > 1 && a.ciclos.length > 1 ? `Na assinatura, os ${a.ciclos_iniciais} primeiros ciclos já vêm abertos.` : 'Na assinatura, o primeiro ciclo já vem aberto.'} Os próximos são liberados conforme o andamento da turma.</p><ol class="ciclos-pub">${a.ciclos.map(c => `<li><b>Ciclo ${c.numero}</b><h3>${esc(c.titulo)}</h3><p>${esc(c.objetivos || '')}</p><span>${pl(c.dias, 'dia', 'dias')}, com simulado no fim</span></li>`).join('')}</ol></section>
  <section><h2>O que você encontra em cada dia</h2><div class="itens">${itens.map(([i, h, s]) => `<div>${ic(i)}<h3>${h}</h3><p>${s}</p></div>`).join('')}</div></section>
  <section class="teste-pub"><div><h2>${d} dias para conhecer de verdade</h2><p>O prazo começa quando você ativa, dentro da sua conta, e dura ${a.teste_horas} horas. O que você fizer continua salvo se decidir assinar.</p></div><ul class="certo">${a.teste.dias.length ? `<li>${pl(a.teste.dias.length, 'dia completo', 'dias completos')} do Ciclo ${a.teste.dias[0].ciclo}</li>` : ''}${a.teste.questoes ? `<li>${a.teste.questoes} questões comentadas</li>` : ''}${a.teste.cartoes ? `<li>${a.teste.cartoes} flashcards</li>` : ''}${a.teste.avaliacao ? `<li>Uma avaliação demonstrativa com ${a.teste.avaliacao} questões</li>` : ''}</ul><div class="linha">${acao()}</div></section>
  ${a.oferta ? `<section class="preco"><h2>Assinatura ${esc(a.nome)}</h2><p class="valor">${reais(a.oferta.centavos)} <span>${esc(a.oferta.periodicidade)}</span></p><p>Pagamento por Pix, combinado pelo WhatsApp. O acesso é ativado depois da confirmação do pagamento.</p>${a.condicoes?.cancelamento ? `<p>${esc(a.condicoes.cancelamento)}</p>` : ''}<a class="bt" target="_blank" rel="noopener" href="${zap(`Olá! Quero assinar a área de ${a.nome}.`)}">Assinar pelo WhatsApp</a></section>` : ''}
  <section class="duvidas"><h2>Dúvidas comuns</h2>${[['O teste cobra alguma coisa?', `Não. Você não informa cartão e nada é cobrado quando os ${d} dias terminam.`], ['E se eu não conseguir estudar 3 horas por dia?', 'O dia fica guardado do ponto em que você parou. Você pode continuar depois, sem perder o que já fez.'], ['O material serve para qualquer concurso?', `A trilha cobre o que mais aparece nos editais de ${esc(a.nome)} já analisados. Confira sempre o edital do seu concurso, porque cada banca pode cobrar algo a mais.`], ['As questões são de provas reais?', `${N.reais} são de provas reais, com a fonte indicada. As demais são questões de treino, e cada uma mostra de onde veio.`], ['Consigo usar no celular?', 'Sim. Tudo funciona pelo navegador do celular ou do computador, sem instalar nada.'], ...(p.duvidas || [])].map(([q, r]) => `<details><summary>${esc(q)}</summary><p>${r}</p></details>`).join('')}</section>
  <footer class="rodape"><p>Ficou com alguma dúvida? <a target="_blank" rel="noopener" href="${zap('Olá! Tenho uma dúvida sobre a plataforma.')}">Fale no WhatsApp (65) 99681-8656</a> ou no Instagram @haroldoconcurso.</p><p><button class="lk" id="outra">Ver outro cargo</button>${p.termos ? ' · <a href="#/termos">Termos de uso</a>' : ''}${p.privacidade ? ' · <a href="#/privacidade">Privacidade</a>' : ''}</p></footer>`;
  $$('[data-teste]', t).forEach(b => b.onclick = () => ativarTeste(b));
  $$('[data-ir]', t).forEach(b => b.onclick = () => $('#' + b.dataset.ir).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }));
  $('#outra').onclick = () => { E.area = E.slug = E.sit = null; guarda.por('area', ''); paginaAreas(t); scrollTo(0, 0) };
}
export function paginaTexto(t, q) { const x = E.area?.publico?.[q]; t.innerHTML = x ? `<article class="texto-longo"><h1>${q === 'termos' ? 'Termos de uso' : 'Privacidade'}</h1>${esc(x).split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('')}</article>` : vazio('Texto ainda não publicado', 'Fale com a gente pelo WhatsApp se tiver dúvida.') }

export function paginaConta(t, r) {
  if (E.usuario && r !== 'nova-senha') return ir(E.slug ? (temAcesso() ? 'hoje' : '') : '');
  const T = { entrar: 'Entrar', criar: 'Criar sua conta', senha: 'Recuperar a senha', 'nova-senha': 'Criar nova senha' };
  t.innerHTML = `<form class="conta" id="fc"><h1>${T[r]}</h1>${r === 'criar' ? `<p>Depois de criar a conta, você já pode começar os ${E.area ? E.area.teste_horas / 24 : 3} dias grátis. Não pedimos cartão.</p>` : r === 'senha' ? '<p>Enviaremos um link para o seu e-mail.</p>' : ''}
  ${r === 'criar' ? '<label>Nome completo<input name="nome" autocomplete="name" required></label><label>WhatsApp com DDD<input name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" required></label>' : ''}
  ${r !== 'nova-senha' ? '<label>E-mail<input name="email" type="email" autocomplete="username" autocapitalize="none" required></label>' : ''}
  ${r !== 'senha' ? `<label>${r === 'nova-senha' ? 'Nova senha' : 'Senha'}<span class="senha"><input name="senha" type="password" minlength="6" autocomplete="${r === 'entrar' ? 'current-password' : 'new-password'}" required><button type="button" class="lk" id="ver">Mostrar</button></span>${r !== 'entrar' ? '<small>Pelo menos 6 caracteres.</small>' : ''}</label>` : ''}
  <button class="bt grande">${r === 'senha' ? 'Enviar link' : r === 'nova-senha' ? 'Salvar senha' : T[r]}</button><p id="mc" role="alert"></p>
  <p>${r === 'entrar' ? '<a href="#/senha">Esqueci minha senha</a><br>Ainda não tem conta? <a href="#/criar">Criar conta</a>' : 'Já tem conta? <a href="#/entrar">Entrar</a>'}</p></form>`;
  $('#ver')?.addEventListener('click', e => { const i = $('[name=senha]'); i.type = i.type === 'password' ? 'text' : 'password'; e.target.textContent = i.type === 'password' ? 'Mostrar' : 'Ocultar' });
  $('#fc').onsubmit = ev => { ev.preventDefault(); const v = Object.fromEntries(new FormData(ev.target)), volta = location.origin + location.pathname; ocupar($('.bt', ev.target), async () => {
    const m = x => $('#mc').textContent = x; m('');
    if (r === 'senha') { const { error } = await sb.auth.resetPasswordForEmail(v.email.trim(), { redirectTo: volta }); if (error) throw error; return m('Se este e-mail tiver conta, o link chega em alguns minutos. Veja também a caixa de spam.') }
    if (r === 'nova-senha') { const { error } = await sb.auth.updateUser({ password: v.senha }); if (error) throw error; avisar('Senha alterada.'); return ir('') }
    if (r === 'criar') { const { data: d, error } = await sb.auth.signUp({ email: v.email.trim(), password: v.senha, options: { data: { nome: v.nome.trim(), whatsapp: v.whatsapp.trim() }, emailRedirectTo: volta } }); if (error) throw error; if (!d.session) return m('Conta criada. Abra o link que enviamos para o seu e-mail e depois entre aqui.'); E.usuario = d.user; await situacao(); return ir(E.slug ? 'hoje' : '') }
    const { data: d, error } = await sb.auth.signInWithPassword({ email: v.email.trim(), password: v.senha }); if (error) throw error;
    E.usuario = d.user; if (E.slug) await situacao(); const vt = guarda.ler('volta'); guarda.por('volta', ''); ir(vt && !vt.startsWith('entrar') ? vt.replace(/\/$/, '') : E.slug ? 'hoje' : '');
  }) };
}
