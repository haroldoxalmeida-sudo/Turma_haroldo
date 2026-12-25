// Base: conexão, utilidades e leitura das aulas
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
export const sb = window.supabase.createClient(LOCAL ? location.origin : 'https://ewwuryyxuclzbrmeofhe.supabase.co', 'sb_publishable_thljmXVSK9bkqDysfUmNgA_DF3orVZS');
export const E = { slug: null, area: null, usuario: null, sit: null };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const rt = s => esc(s).replace(/&lt;(\/?)(b|i|u|p)&gt;/g, '<$1$2>').replace(/&lt;br\s*\/?&gt;/g, '<br>');
export const guarda = { ler(k) { try { return localStorage.getItem('hc_' + k) } catch { return null } }, por(k, v) { try { localStorage.setItem('hc_' + k, v) } catch { } } };
export const tempo = m => { m = Math.round(m || 0); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` };
export const relogio = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600); return (h ? h + ':' : '') + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') };
export const data = (d, h) => d ? new Date(/^\d{4}-\d\d-\d\d$/.test(d) ? d + 'T12:00' : d).toLocaleString('pt-BR', h ? { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
export const reais = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
export const pl = (n, um, mais) => `${n} ${n === 1 ? um : mais}`;
export function avisar(t, erro) { const d = document.createElement('div'); d.className = 'torrada' + (erro ? ' erro' : ''); d.textContent = t; $('#avisos').append(d); setTimeout(() => d.remove(), erro ? 6000 : 3000) }
const TRAD = [[/fetch|network|load failed/i, 'Sem conexão. Verifique a internet e tente de novo.'], [/invalid login/i, 'E-mail ou senha não conferem.'], [/not confirmed/i, 'Confirme seu e-mail pelo link que enviamos e tente de novo.'], [/already registered/i, 'Este e-mail já tem conta. Entre com sua senha.'], [/password should|weak/i, 'A senha precisa ter pelo menos 6 caracteres.'], [/rate limit|too many/i, 'Muitas tentativas seguidas. Aguarde alguns minutos.'], [/duplicate key/i, 'Já existe um item com esse número ou nome.'], [/foreign key/i, 'Este item está em uso. Arquive em vez de excluir.'], [/row-level|permission denied/i, 'Você não tem permissão para fazer isto.'], [/jwt/i, 'Sua sessão terminou. Entre de novo.']];
export const erroDe = e => { const m = e?.message || String(e); return (TRAD.find(([r]) => r.test(m)) || [0, m])[1] };
export async function rpc(nome, args = {}) { const { data, error } = await sb.rpc('hc_' + nome, args); if (error) throw error; return data }
export async function db(q) { const { data, error } = await q; if (error) throw error; return data }
// botão com estado de espera: evita clique duplo e mostra o erro
export async function ocupar(b, f) { if (b?.disabled) return; const t = b?.innerHTML; if (b) { b.disabled = true; b.setAttribute('aria-busy', 'true') } try { return await f() } catch (e) { avisar(erroDe(e), 1) } finally { if (b?.isConnected) { b.disabled = false; b.removeAttribute('aria-busy') } } }
export const ir = h => { location.hash = '#/' + h };
export const vazio = (t, s = '', a = '') => `<div class="vazio"><h2>${t}</h2><p>${s}</p>${a}</div>`;
export function dialogo(titulo, corpo, { ok = 'Salvar', larga } = {}) {
  return new Promise(res => {
    const d = document.createElement('dialog'); d.className = larga ? 'larga' : ''; d.innerHTML = `<form method="dialog"><h2>${titulo}</h2><div class="dc">${corpo}</div><div class="linha fim"><button class="bt claro" value="nao" formnovalidate>Cancelar</button>${ok ? `<button class="bt" value="sim">${ok}</button>` : ''}</div></form>`;
    document.body.append(d); d.addEventListener('close', () => { const f = $('form', d), v = {}; if (d.returnValue === 'sim') { new FormData(f).forEach((x, k) => { v[k] = k in v ? [].concat(v[k], x) : x }); $$('input[type=checkbox][data-b]', f).forEach(x => { v[x.name] = x.checked }) } d.remove(); res(d.returnValue === 'sim' ? v : null) }); d.showModal();
  });
}
export const confirmar = (t, s, ok = 'Confirmar') => dialogo(t, `<p>${s}</p>`, { ok });

// ---------- aulas e mapas ----------
const Mapa = {
  PAL: ['#B4431F', '#1F6E93', '#23804F', '#7A3A96', '#9A6207', '#A93226', '#117864', '#A04000'],
  wrap(t, w) { const o = []; let l = ''; String(t).split(/\s+/).forEach(p => { if (!l) l = p; else if ((l + ' ' + p).length <= w) l += ' ' + p; else { o.push(l); l = p } }); if (l) o.push(l); return o },
  html(s) { return (s.m || []).map((m, i) => `<section class="mapa"><h3>${esc(m.t)}</h3>${m.s ? `<p class="mapa-s">${esc(m.s)}</p>` : ''}<div class="ramos">${(m.r || []).map(([l, it], k) => `<div class="ramo" style="--r:${this.PAL[k % 8]}"><h4>${esc(l)}</h4><ul>${it.map(x => `<li>${esc(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')}</li>`).join('')}</ul></div>`).join('')}</div>${m.f ? `<p class="mapa-f">${esc(m.f)}</p>` : ''}</section>`).join('') }
};
export async function abrirHtml(h) {
  if (!h) return '';
  if (h.startsWith('gz:')) h = await new Response(new Blob([Uint8Array.from(atob(h.slice(3)), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  if (h.startsWith('json:')) { try { h = Mapa.html(JSON.parse(h.slice(5))) } catch { h = '<p>Não foi possível montar o mapa.</p>' } }
  return h;
}
export async function esquema(c) {
  if (!c?.esquema) return '';
  try { const s = await abrirHtml(c.esquema); if (s.startsWith('<!--rich-->')) return `<div class="aula qrich">${s.replace(/<p>[^<]*(?:Instagram @haroldo|@haroldoconcurseiro)[^<]*<\/p>/g, '').replace(/\s*HAROLDO CONCURS\w* · Instagram @\w+ · WhatsApp \(65\) 99681-8656/g, '')}</div>`; if (s.trim().startsWith('<svg')) return `<figure class="esq"><figcaption><b>Esquema</b> ${esc(c.esquema_titulo || '')}</figcaption>${s}</figure>` } catch { } return '';
}
let pdfjs;
export async function pdfLib() { if (!pdfjs) { await new Promise((ok, nao) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'; s.onload = ok; s.onerror = nao; document.head.append(s) }); pdfjs = window.pdfjsLib; pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js' } return pdfjs }
export const linkPdf = async p => { const { data, error } = await sb.storage.from('materiais').createSignedUrl(p, 120); if (error) throw error; return data.signedUrl };
const I = { volta: 'M15 5l-7 7 7 7', vai: 'M9 5l7 7-7 7', baixo: 'M5 9l7 7 7-7', filtro: 'M4 6h16M7 12h10M10 18h4', busca: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5', banca: 'M4 10 12 4l8 6M5 10h14M7 10v8M12 10v8M17 10v8M4 20h16', assunto: 'M4 5h7v7H4zM13 12h7v7h-7zM11 8.500h5.500V12', desempenho: 'M5 20V11M12 20V5M19 20v-6', conta: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-5 4-7 8-7s8 2 8 7', x: 'M6 6l12 12M18 6 6 18', inicio: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', estudo: 'M5 4h14v16H5zM5 9h14M9 4v16', questoes: 'M4 6h2M4 12h2M4 18h2M10 6h10M10 12h10M10 18h10', cards: 'M8 4h12v12H8zM4 8v12h12', mais: 'M5 12h.01M12 12h.01M19 12h.01', teoria: 'M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z', legislacao: 'M12 4v16M6 20h12M5 8h14M5 8l-2 6h5zM19 8l-3 6h5z', mapa: 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M9 10 5 6M15 10l4-4M9 14l-4 4M15 14l4 4', flashcards: 'M8 4h12v12H8zM4 8v12h12', erros: 'M4 12a8 8 0 1 0 3-6M4 4v4h4', simulado: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16M12 9v4l3 2M10 2h4', leitura_erros: 'M9 12l2 2 4-4M5 4h14v16H5z', cadeado: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3', ok: 'M5 12l5 5 9-10', estrela: 'M12 4l2.500 5 5.500.8-4 3.900 1 5.500-5-2.700-5 2.700 1-5.500-4-3.900 5.500-.8z' };
export const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n] || I.teoria}"/></svg>`;
export const TIPO = { teoria: 'Teoria', legislacao: 'Legislação', questoes: 'Questões', mapa: 'Mapa mental', flashcards: 'Flashcards', erros: 'Revisão de erros', simulado: 'Simulado', leitura_erros: 'Correção' };
export const BLOCO = { basica: 'Formação básica', especifica: 'Formação específica', revisao: 'Revisão', simulado: 'Simulado' };
export const ORIGEM = { real: 'Prova real', inedita: 'Inédita', nao_informada: 'Origem não informada' };
// régua do dia: cada fatia é uma atividade, na proporção do tempo
// a parte específica do cargo vem sempre primeiro no dia
export const BLOCOS = ['especifica', 'basica', 'simulado', 'revisao'];
export const emOrdem = at => BLOCOS.flatMap(b => at.filter(a => a.bloco === b));
export const regua = at => { const f = emOrdem(at).filter(a => !a.opcional && a.minutos), t = f.reduce((s, a) => s + a.minutos, 0); return `<div class="regua" role="img" aria-label="${esc(f.map(a => (a.disciplina || TIPO[a.tipo]) + ' ' + tempo(a.minutos)).join(', '))}">${f.map(a => `<i class="b-${a.bloco}${a.estado === 'concluida' ? ' feito' : ''}" style="flex:${a.minutos}"></i>`).join('')}</div><div class="legenda">${BLOCOS.map(b => [b, f.filter(a => a.bloco === b).reduce((s, a) => s + a.minutos, 0)]).filter(x => x[1]).map(([b, m]) => `<span class="b-${b}"><i></i>${BLOCO[b]} <b>${tempo(m)}</b></span>`).join('')}</div>` };
