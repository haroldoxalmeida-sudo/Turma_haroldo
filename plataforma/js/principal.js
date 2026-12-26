import { sb, E, $, $$, esc, guarda, erroDe, rpc, ir, ic, avisar, vazio, data } from './base.js';
import { paginaArea, paginaAreas, paginaConta, paginaTexto } from './publica.js';
import * as A from './aluno.js';
import * as P from './painel.js';
const ROTAS = { hoje: P.hoje, estudo: P.estudo, dia: A.dia, ler: A.ler, questoes: P.questoes, sessao: A.sessao, simulados: A.simulados, cards: A.cards, revisar: A.revisar, biblioteca: A.biblioteca, desempenho: A.desempenho, conta: A.conta, mais: P.mais, mapas: P.mapas };
const MENU = [['hoje', 'Início', 'inicio'], ['estudo', 'Meu estudo', 'estudo'], ['questoes', 'Questões', 'questoes'], ['cards', 'Flashcards', 'cards'], ['mais', 'Mais', 'mais']];
const LARGO = [['hoje', 'Início'], ['estudo', 'Meu estudo'], ['questoes', 'Questões'], ['cards', 'Flashcards'], ['mapas', 'Mapas'], ['simulados', 'Simulados'], ['biblioteca', 'Biblioteca'], ['desempenho', 'Desempenho']];
const GRUPO = { dia: 'estudo', ler: 'estudo', sessao: 'questoes', revisar: 'cards', simulados: 'mais', mapas: 'mais', biblioteca: 'mais', desempenho: 'mais', conta: 'mais' };
export const temAcesso = () => ['ativa', 'cancelada_vigente', 'teste'].includes(E.sit?.estado);

export async function situacao() { E.sit = E.usuario && E.slug ? await rpc('minha_situacao', { p_slug: E.slug }).catch(e => { if (/não encontrada/.test(e.message)) return null; throw e }) : null; return E.sit }
export async function escolherArea(slug) { E.slug = slug; guarda.por('area', slug); E.area = await rpc('publico', { p_slug: slug }); if (!E.area) { E.slug = null; return } if (E.area.publico?.area) guarda.por('grupo', E.area.publico.area); const c = E.area.publico?.cor; if (/^#[0-9a-f]{6}$/i.test(c || '')) document.documentElement.style.setProperty('--area', c); }

function moldura(r) {
  const dentro = E.usuario && temAcesso(), at = GRUPO[r] || r;
  $('#topo').innerHTML = `<a class="marca" href="#/${dentro ? 'hoje' : ''}"><b>Haroldo Concurso</b>${E.area ? `<span>${esc(E.area.nome)}</span>` : ''}</a>` + (dentro ? `<nav class="largo" aria-label="Seções">${LARGO.map(([k, t]) => `<a href="#/${k}"${r === k ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav><a class="bt mini claro so-largo" href="#/conta">Minha conta</a>` : '') + (E.sit?.admin ? '<a class="bt mini claro" href="#/admin">Painel</a>' : '') + (E.usuario ? (dentro ? '' : '<button class="bt mini claro" id="sair">Sair</button>') : r === 'entrar' ? '' : '<a class="bt mini claro" href="#/entrar">Entrar</a>');
  $('#sair')?.addEventListener('click', sair);
  const m = $('#menu'); m.hidden = !dentro || r === 'admin' || r === ''; document.body.classList.toggle('com-menu', !m.hidden);
  m.innerHTML = MENU.map(([k, t, i]) => `<a href="#/${k}"${at === k ? ' aria-current="page"' : ''}>${ic(i)}<span>${t}</span></a>`).join('');
  const f = $('#faixa'); f.className = ''; f.innerHTML = '';
  if (E.sit?.previa) { f.className = 'previa'; f.innerHTML = `Prévia como ${E.sit.previa === 'teste' ? 'aluno em teste' : 'assinante'}. <button id="fimprevia">Sair da prévia</button>`; $('#fimprevia').onclick = async () => { await rpc('adm_previa', { p_modo: null }); await situacao(); ir('admin') } }
  else if (E.sit?.estado === 'teste') { f.className = 'teste'; f.innerHTML = `Seu teste termina em ${data(E.sit.teste.fim, 1)}. <a href="#/conta">Ver assinatura</a>` }
}
export async function sair() { await sb.auth.signOut(); E.usuario = E.sit = null; ir('') }

let vez = 0;
export async function rotear() {
  const n = ++vez, [r = '', ...p] = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/'), t = $('#tela');
  dispatchEvent(new Event('hc:sair'));
  $$('dialog').forEach(d => d.close('nao'));
  t.className = 't-' + (r || 'inicio'); t.innerHTML = '<p class="carrega">Carregando…</p>'; t.setAttribute('aria-busy', 'true');
  try {
    if (r === 'area' && p[0]) await escolherArea(p[0]);
    if (E.usuario && E.slug) await situacao();
    if (n !== vez) return;
    moldura(r);
    if (r === '' || r === 'area') await (E.area ? paginaArea(t, r === 'area' ? p[1] : 0) : paginaAreas(t));
    else if (['entrar', 'criar', 'senha', 'nova-senha'].includes(r)) paginaConta(t, r);
    else if (['termos', 'privacidade'].includes(r)) paginaTexto(t, r);
    else if (!E.usuario) { guarda.por('volta', r + '/' + p.join('/')); return ir('entrar') }
    else if (r === 'admin') { if (!E.sit?.admin && !(await sb.rpc('hc_adm_alunos', { p_slug: E.slug || 'x' })).data) return void (t.innerHTML = vazio('Página restrita', 'Esta área é do administrador.')); await (await import('./admin.js')).admin(t, p) }
    else if (!E.area) return ir('');
    else if (r === 'conta') await A.conta(t);
    else if (!temAcesso()) A.semAcesso(t);
    else if (ROTAS[r]) await ROTAS[r](t, ...p);
    else t.innerHTML = vazio('Página não encontrada', 'O endereço pode ter mudado.', '<a class="bt" href="#/hoje">Ir para o início</a>');
  } catch (e) { console.error(e); if (n === vez) { t.innerHTML = vazio('Não foi possível abrir esta tela', esc(erroDe(e)), '<button class="bt" id="tentar">Tentar de novo</button>'); $('#tentar').onclick = rotear } }
  finally { if (n === vez) { t.removeAttribute('aria-busy'); if (r !== 'area' || !p[1]) scrollTo(0, 0); const h = $('h1', t); document.title = (h ? h.textContent.trim() + ' | ' : '') + 'Haroldo Concurso'; if (document.activeElement === document.body && r) t.focus({ preventScroll: true }) } }
}
addEventListener('hashchange', rotear);
addEventListener('offline', () => avisar('Você está sem internet. O que já foi respondido está salvo.', 1));
sb.auth.onAuthStateChange((ev, s) => {
  const antes = E.usuario?.id; E.usuario = s?.user || null;
  if (ev === 'PASSWORD_RECOVERY') setTimeout(() => ir('nova-senha'));
  else if (ev === 'SIGNED_OUT' && antes) { E.sit = null; setTimeout(rotear) }
});
(async () => {
  try {
    const { data: d } = await sb.auth.getSession(); E.usuario = d.session?.user || null;
    const s = new URLSearchParams(location.search).get('area') || guarda.ler('area'); if (s) await escolherArea(s);
  } catch (e) { console.error(e) }
  if (E.usuario && !location.hash.startsWith('#/') && E.slug) { await situacao().catch(() => { }); if (temAcesso()) return ir('hoje') }
  rotear();
})();
