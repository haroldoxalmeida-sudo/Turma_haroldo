'use strict';
// =====================================================================
// Mentoria Haroldo Concurso · ligação com o Supabase da Turma
// Mesmo login da Turma. Só a chave PUBLICÁVEL fica aqui; quem pode ler
// ou gravar cada coisa é decidido no servidor (regras RLS em banco.sql).
// O navegador guarda só a sessão do login: os dados ficam no banco.
// =====================================================================
const SUPABASE_URL = 'https://ewwuryyxuclzbrmeofhe.supabase.co';
const SUPABASE_KEY = 'sb_publishable_thljmXVSK9bkqDysfUmNgA_DF3orVZS';
const sb = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
const BUCKET = 'mentoria';
const TABELA = 'mentoria_docs';
// coleções guardadas como itens (cada item vira uma linha)
const COLS = ['editais', 'materiais', 'planos', 'registros', 'semanais', 'devolutivas', 'duvidas', 'mudancas', 'relatorios'];
// o que o aluno pode gravar (o servidor confere a mesma lista)
const COL_ALUNO = ['perfil', 'registros', 'semanais', 'duvidas', 'mudancas'];
// partes do cadastro do aluno que ficam com ele (o resto é do mentor)
const CAMPOS_PERFIL = ['nome', 'diag', 'guiaVisto', 'flash', 'resp', 'sims'];
const SEP = '\u0001';

const Nuvem = {
  eu: null,          // usuário logado (auth)
  mentor: false,     // é administrador da Turma (conferido pelo servidor)
  part: [],          // participantes (mentor vê todos; aluno vê só a própria linha)
  snap: new Map(),   // o que já está no servidor: chave -> conteúdo
  vistosPor: {},     // passos "vi o material" de cada aluno
  fila: Promise.resolve(), pendentes: 0
};

const chave = r => r.colecao + SEP + r.obj_id + SEP + (r.so_mentor ? 1 : 0);
const assinatura = r => (r.aluno_id || '') + SEP + JSON.stringify(r.dados);
const podeGravar = r => Nuvem.mentor || (!r.so_mentor && r.aluno_id === Nuvem.eu.id && COL_ALUNO.includes(r.colecao));

// Separa o que só o mentor vê (rascunhos e análises não publicadas)
function separar(c, o) {
  if (c === 'planos' && !o.pub) return [null, o];
  if (c === 'devolutivas') {
    if (o.status !== 'enviada') return [null, o];
    if ('pendente' in o) { const { pendente, ...r } = o; return [r, { pendente }] }
  }
  if (c === 'relatorios' && o.analise && !o.analise.publicada) { const { analise, ...r } = o; return [r, { analise }] }
  return [o, null];
}

// Estado em memória -> linhas do banco
function linhas() {
  const out = [], put = (colecao, obj_id, aluno_id, dados, so_mentor = false) => out.push({ colecao, obj_id: String(obj_id), so_mentor, aluno_id, dados });
  for (const a of DB.alunos) {
    const perfil = { id: a.id }, resto = {};
    for (const [k, v] of Object.entries(a)) (CAMPOS_PERFIL.includes(k) ? perfil : resto)[k] = v;
    resto.id = a.id;
    perfil.vistos = (!Nuvem.mentor && a.id === Nuvem.eu.id) ? (DB.vistos || {}) : (Nuvem.vistosPor[a.id] || {});
    put('alunos', a.id, a.id, resto);
    put('perfil', a.id, a.id, perfil);
  }
  for (const c of COLS) for (const o of DB[c] || []) {
    const aid = c === 'materiais' ? null : o.alunoId, [pub, priv] = separar(c, o);
    if (pub) put(c, o.id, aid, pub);
    if (priv) put(c, o.id, aid, { ...priv, id: o.id, ...(aid ? { alunoId: aid } : {}) }, true);
  }
  return out;
}

// Linhas do banco -> estado em memória
function montarDB(rows) {
  const d = seedVazio(), pub = {}, priv = {}, perfis = {}, cads = {};
  for (const r of rows) {
    const o = r.dados && typeof r.dados === 'object' && !Array.isArray(r.dados) ? r.dados : null; if (!o) continue;
    if (r.colecao === 'alunos' || r.colecao === 'perfil') { if (r.obj_id !== r.aluno_id) continue; (r.colecao === 'alunos' ? cads : perfis)[r.aluno_id] = o; continue }
    if (!COLS.includes(r.colecao)) continue;
    // o dono do item é sempre o que está na coluna aluno_id (o servidor garante quem gravou)
    const item = { ...o, id: r.obj_id }; if (r.colecao !== 'materiais') item.alunoId = r.aluno_id;
    const alvo = r.so_mentor ? priv : pub; (alvo[r.colecao] = alvo[r.colecao] || new Map()).set(r.obj_id, item);
  }
  for (const c of COLS) {
    const ids = [...new Set([...(pub[c] ? pub[c].keys() : []), ...(priv[c] ? priv[c].keys() : [])])].sort();
    for (const id of ids) { const p = pub[c] && pub[c].get(id), q = priv[c] && priv[c].get(id); d[c].push(p && q ? { ...p, ...q } : (p || q)) }
  }
  Nuvem.vistosPor = {};
  for (const id of Object.keys(cads).sort((x, y) => String(cads[x].criadoEm || '').localeCompare(String(cads[y].criadoEm || '')))) {
    const { vistos, ...pf } = perfis[id] || {};
    Nuvem.vistosPor[id] = vistos && typeof vistos === 'object' ? vistos : {};
    d.alunos.push({ editalId: '', proxRevisao: '', aval: null, ...cads[id], ...pf, id, diag: pf.diag || cads[id].diag || diagVazio() });
  }
  d.vistos = Object.assign({}, ...Object.values(Nuvem.vistosPor));
  return d;
}
const diagVazio = () => ({ status: 'pendente', concurso: '', cargo: '', situacao: 'antes', disp: [0, 0, 0, 0, 0, 0, 0], descanso: '' });

async function baixarDocs() {
  const todas = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await sb.from(TABELA).select('colecao,obj_id,so_mentor,aluno_id,dados').not('obj_id', 'like', 'qz-%').order('colecao').order('obj_id').order('so_mentor').range(de, de + 999);
    if (error) throw error;
    todas.push(...data); if (data.length < 1000) break;
  }
  return todas;
}

// Busca tudo de novo no servidor e refaz a "foto" do que já está gravado
async function recarregar() {
  const [rows, pa] = await Promise.all([baixarDocs(), sb.from('mentoria_alunos').select('user_id,nome,ativo,criado_em').order('criado_em')]);
  if (pa.error) throw pa.error;
  Nuvem.part = pa.data || [];
  DB = montarDB(rows);
  Nuvem.snap = new Map(linhas().filter(podeGravar).map(r => [chave(r), assinatura(r)]));
}

// Grava no servidor só o que mudou. Devolve true na hora; se o servidor
// recusar, avisa e recarrega os dados do servidor (nada fica pela metade).
function salvar() {
  if (PREVIA) { avisoPrevia(); return true }   // visualização: muda só a cópia local, nada vai ao servidor
  if (!DB || !Nuvem.eu) return false;
  let rows;
  try { rows = linhas().filter(podeGravar) } catch (e) { console.error(e); toast('Erro ao preparar os dados para salvar.', true); return false }
  const atual = new Map(rows.map(r => [chave(r), r])), up = [], del = [];
  for (const [k, r] of atual) { const s = assinatura(r); if (Nuvem.snap.get(k) !== s) { up.push(r); Nuvem.snap.set(k, s) } }
  for (const k of [...Nuvem.snap.keys()]) if (!atual.has(k)) { del.push(k); Nuvem.snap.delete(k) }
  if (up.length || del.length) enviar(up, del);
  return true;
}
function enviar(up, del) {
  Nuvem.pendentes++; marcaSync();
  Nuvem.fila = Nuvem.fila.then(async () => {
    for (let i = 0; i < up.length; i += 100) {
      const { error } = await sb.from(TABELA).upsert(up.slice(i, i + 100), { onConflict: 'colecao,obj_id,so_mentor', returning: 'minimal' });
      if (error) throw error;
    }
    for (const k of del) {
      const [c, id, m] = k.split(SEP);
      const { error } = await sb.from(TABELA).delete().eq('colecao', c).eq('obj_id', id).eq('so_mentor', m === '1');
      if (error) throw error;
    }
  }).catch(async e => {
    console.error(e);
    toast('Não foi possível salvar no servidor (' + (e.message || 'sem conexão') + '). Recarreguei os seus dados: confira e refaça a última ação.', true);
    try { await recarregar(); render() } catch (e2) { console.error(e2) }
  }).finally(() => { Nuvem.pendentes--; marcaSync() });
}
function marcaSync() { const el = $('sync'); if (el) { el.textContent = Nuvem.pendentes ? 'Salvando…' : 'Salvo'; el.classList.toggle('on', !!Nuvem.pendentes) } }
window.addEventListener('beforeunload', e => { if (Nuvem.pendentes) { e.preventDefault(); e.returnValue = '' } });

// Ao voltar para a aba, busca as novidades (respostas do mentor, registros do aluno)
let ultimaBusca = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || PREVIA || !Nuvem.eu || !R.papel || Nuvem.pendentes || Date.now() - ultimaBusca < 30000) return;
  if (!$('modal').classList.contains('hidden')) return;          // não atrapalha um formulário aberto
  ultimaBusca = Date.now();
  try { await recarregar(); if ($('modal').classList.contains('hidden')) render() } catch (e) { console.error(e) }
});

// ---------- PDFs no armazenamento protegido do Supabase
const Arq = {
  async get(path) { const { data, error } = await sb.storage.from(BUCKET).download(path); if (error) throw new Error('Não foi possível baixar o arquivo: ' + error.message); return data },
  async del(path) { if (path) await sb.storage.from(BUCKET).remove([path]) }
};
// pasta: 'materiais' ou o id do aluno (edital dele)
async function guardarPdf(file, pasta) {
  if (PREVIA) throw new Error('Modo visualização: nada é enviado.');
  if (!file || !file.size) return null;
  if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') throw new Error('Envie um arquivo PDF.');
  if (file.size > 25 * 1048576) throw new Error('O PDF passa de 25 MB.');
  if (!pasta) throw new Error('Escolha o aluno antes de anexar.');
  const id = pasta + '/' + uid('arq') + '.pdf';
  const { error } = await sb.storage.from(BUCKET).upload(id, file, { contentType: 'application/pdf', upsert: false });
  if (error) throw new Error('Não foi possível enviar o PDF: ' + error.message);
  return { id, nome: file.name, tamanho: file.size, em: agora() };
}

// ---------- login (o mesmo da Turma)
let modoAuth = 'entrar';
function telaAuth(msg, erro) {
  R.papel = null; $('app').classList.add('hidden'); $('auth').classList.remove('hidden');
  $('authCorpo').innerHTML = `
    <div class="tabs auth-tabs"><button type="button" class="${modoAuth === 'entrar' ? 'on' : ''}" data-a="modoAuth" data-k="entrar">Entrar</button><button type="button" class="${modoAuth === 'criar' ? 'on' : ''}" data-a="modoAuth" data-k="criar">Criar conta</button></div>
    <form id="fAuth" class="f" autocomplete="on">
      ${modoAuth === 'criar' ? `<label for="aNome">Nome completo</label><input id="aNome" autocomplete="name" required><label for="aWhats">WhatsApp</label><input id="aWhats" inputmode="tel" placeholder="(65) 99999-9999">` : ''}
      <label for="aEmail">E-mail</label><input id="aEmail" type="email" autocomplete="email" required>
      <label for="aSenha">Senha</label><input id="aSenha" type="password" autocomplete="${modoAuth === 'criar' ? 'new-password' : 'current-password'}" minlength="6" required>
      <button class="btn" type="submit">${modoAuth === 'criar' ? 'Criar conta' : 'Entrar'}</button>
      <div class="amsg ${erro ? 'err' : ''}" id="mAuth" role="status">${esc(msg || '')}</div>
    </form>
    <button type="button" class="link" data-a="esqueci">Esqueci minha senha</button>
    <div class="alerta" style="margin-top:14px;text-align:left"><b>Primeira vez?</b> Abra o link de convite que o mentor mandou no seu WhatsApp: nele você cria a sua senha. Já é aluno da Turma? Entre com o mesmo e-mail e senha de lá.</div>`;
  $('fAuth').onsubmit = enviarAuth;
}
async function enviarAuth(e) {
  e.preventDefault();
  const email = $('aEmail').value.trim(), senha = $('aSenha').value, m = $('mAuth'), b = e.target.querySelector('button');
  b.disabled = true; m.className = 'amsg'; m.textContent = 'Aguarde…';
  try {
    if (modoAuth === 'criar') {
      const nome = $('aNome').value.trim(), whatsapp = $('aWhats').value.trim();
      const { data, error } = await sb.auth.signUp({ email, password: senha, options: { data: { nome, whatsapp }, emailRedirectTo: location.origin + location.pathname } });
      if (error) throw error;
      if (!data.session) { m.textContent = 'Conta criada! Confirme pelo link que enviamos ao seu e-mail e depois entre aqui.'; b.disabled = false; return }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password: senha });
      if (error) throw error;
    }
  } catch (er) {
    m.className = 'amsg err';
    m.textContent = /Invalid login/i.test(er.message) ? 'E-mail ou senha incorretos.' : /registered/i.test(er.message) ? 'Este e-mail já tem conta. Use “Entrar”.' : 'Erro: ' + er.message;
    b.disabled = false;
  }
}
async function esqueci() {
  const email = ($('aEmail') && $('aEmail').value.trim()) || '';
  if (!email) { const m = $('mAuth'); m.className = 'amsg err'; m.textContent = 'Digite o seu e-mail acima e toque de novo em “Esqueci minha senha”.'; return }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  const m = $('mAuth'); m.className = 'amsg' + (error ? ' err' : ''); m.textContent = error ? 'Erro: ' + error.message : 'Enviamos um link para criar uma nova senha. Veja o seu e-mail.';
}
function telaAviso(titulo, texto, comSair = true) {
  R.papel = null; $('app').classList.add('hidden'); $('auth').classList.remove('hidden');
  $('authCorpo').innerHTML = `<div class="alerta" style="text-align:left"><b>${esc(titulo)}</b><br>${texto}</div>${comSair ? '<button type="button" class="btn alt" data-a="sair">Sair</button>' : ''}`;
}

// ---------- criar senha (link de convite ou de nova senha)
const PARAMS = new URLSearchParams(location.search);
const CONVITE = PARAMS.get('convite') ? { token: PARAMS.get('convite'), tipo: PARAMS.get('t') === 'r' ? 'recovery' : 'invite' } : null;
let definindoSenha = !!CONVITE;
function limparUrl() { try { history.replaceState(null, '', location.pathname) } catch (e) { } }
function telaSenha(titulo) {
  definindoSenha = true; R.papel = null; $('app').classList.add('hidden'); $('auth').classList.remove('hidden');
  $('authCorpo').innerHTML = `<div class="alerta" style="text-align:left"><b>${esc(titulo)}</b><br>Conta: <b>${esc(Nuvem.eu ? Nuvem.eu.email : '')}</b>. Escolha uma senha com pelo menos 6 caracteres. É com ela e com este e-mail que você vai entrar daqui para frente.</div>
    <form id="fSenha" class="f"><label for="nSenha">Nova senha</label><input id="nSenha" type="password" autocomplete="new-password" minlength="6" required>
    <label for="nSenha2">Repita a senha</label><input id="nSenha2" type="password" autocomplete="new-password" minlength="6" required>
    <button class="btn" type="submit">Salvar senha e entrar</button><div class="amsg" id="mAuth" role="status"></div></form>`;
  $('fSenha').onsubmit = async e => {
    e.preventDefault(); const a = $('nSenha').value, b2 = $('nSenha2').value, m = $('mAuth'), bt = e.target.querySelector('button');
    if (a.length < 6) { m.className = 'amsg err'; m.textContent = 'A senha precisa ter pelo menos 6 caracteres.'; return }
    if (a !== b2) { m.className = 'amsg err'; m.textContent = 'As duas senhas não são iguais.'; return }
    bt.disabled = true; m.className = 'amsg'; m.textContent = 'Salvando…';
    const { error } = await sb.auth.updateUser({ password: a });
    if (error) { bt.disabled = false; m.className = 'amsg err'; m.textContent = 'Erro: ' + error.message; return }
    definindoSenha = false; limparUrl(); toast('Senha criada!'); entrar(Nuvem.eu);
  };
}
async function abrirConvite() {
  telaAviso('Abrindo o seu convite…', 'Um instante.', false);
  const { data, error } = await sb.auth.verifyOtp({ token_hash: CONVITE.token, type: CONVITE.tipo });
  limparUrl();
  if (error || !data || !data.user) {
    definindoSenha = false;
    const { data: s } = await sb.auth.getSession();
    if (s && s.session) return entrar(s.session.user);
    modoAuth = 'entrar'; telaAuth('Este link já foi usado ou venceu. Se você já criou a senha, entre abaixo. Se não, peça um link novo ao mentor.', true); return;
  }
  Nuvem.eu = data.user;
  telaSenha(CONVITE.tipo === 'recovery' ? 'Crie a sua nova senha' : 'Bem-vindo à mentoria! Crie a sua senha');
}

// ---------- mentor: convite e link de nova senha (função no servidor; nenhum e-mail é enviado)
async function chamarConvite(corpo) {
  const { data, error } = await sb.functions.invoke('mentoria-convite', { body: corpo });
  if (error) { let msg = error.message; try { const j = await error.context.json(); if (j && j.erro) msg = j.erro } catch (e) { } throw new Error(msg) }
  return data;
}
const linkConvite = (token, tipo) => location.origin + location.pathname + '?convite=' + encodeURIComponent(token) + (tipo === 'recovery' ? '&t=r' : '');
function folhaLink(nome, whats, link, tipo) {
  const inicio = location.origin + location.pathname;
  const txt = tipo === 'recovery'
    ? `Olá, ${nome}! Para criar uma nova senha na Mentoria Haroldo Concurso, abra este link: ${link}\n\nO link vale por pouco tempo e só uma vez. Depois, entre sempre por ${inicio}`
    : `Olá, ${nome}! Seu acesso à Mentoria Haroldo Concurso foi liberado. Abra este link para criar a sua senha: ${link}\n\nO link vale por pouco tempo e só uma vez. Depois, entre sempre por ${inicio} com o seu e-mail e a senha que você criou.`;
  const num = String(whats || '').replace(/\D/g, ''), fone = num ? (num.length <= 11 ? '55' + num : num) : '';
  const wa = 'https://wa.me/' + fone + '?text=' + encodeURIComponent(txt);
  sheet(`<h2>${tipo === 'recovery' ? 'Link de nova senha' : 'Convite criado'}</h2>
    <div class="alerta ok">${tipo === 'recovery' ? `Mande este link para <b>${esc(nome)}</b>. Ao abrir, ele cria uma senha nova e já entra.` : `Pronto! Agora mande o link para <b>${esc(nome)}</b>. Ao abrir, ele cria a própria senha e já entra na mentoria.`}</div>
    <div class="small">Nenhum e-mail é enviado: você manda pelo WhatsApp. O link funciona uma vez só e vence em pouco tempo (normalmente 1 hora). Se vencer, gere outro na aba “Acesso”.</div>
    <div class="row"><a class="btn" href="${esc(wa)}" target="_blank" rel="noopener">Enviar pelo WhatsApp</a><button type="button" class="btn alt" id="bCopLink">Copiar mensagem</button></div>
    <textarea id="txtLink" readonly style="width:100%;min-height:120px;font-size:12px;margin-top:8px">${esc(txt)}</textarea>`);
  $('bCopLink').onclick = async () => { try { await navigator.clipboard.writeText(txt); toast('Mensagem copiada.') } catch (e) { $('txtLink').select(); toast('Selecionei o texto: copie manualmente.', true) } };
}
async function gerarLinkSenha(id) {
  const a = aluno(id), p = Nuvem.part.find(x => x.user_id === id);
  const email = (a && a.email) || (p && p.email);
  try {
    let em = email;
    if (!em) { const { data } = await sb.from('alunos').select('email,whatsapp').eq('user_id', id).maybeSingle(); em = data && data.email }
    if (!em) return toast('Não achei o e-mail deste aluno.', true);
    const r = await chamarConvite({ acao: 'senha', email: em });
    const { data: c } = await sb.from('alunos').select('whatsapp').eq('user_id', id).maybeSingle();
    folhaLink((a && a.nome) || 'aluno', c && c.whatsapp, linkConvite(r.token, 'recovery'), 'recovery');
  } catch (e) { toast('Não foi possível gerar o link: ' + (e.message || e), true) }
}

let entrando = null;
async function entrar(user) {
  if (definindoSenha) return;
  if (entrando === user.id) return; entrando = user.id;
  Nuvem.eu = user;
  telaAviso('Carregando…', 'Buscando os seus dados da mentoria.', false);
  try {
    const [ad, pa] = await Promise.all([
      sb.from('admins').select('user_id').eq('user_id', user.id).maybeSingle(),
      sb.from('mentoria_alunos').select('user_id,ativo').eq('user_id', user.id).maybeSingle()
    ]);
    if (pa.error) throw pa.error;
    Nuvem.mentor = !!(ad.data && !ad.error);
    if (!Nuvem.mentor && !(pa.data && pa.data.ativo)) {
      entrando = null;
      return telaAviso(pa.data ? 'Acesso pausado' : 'Conta ainda não liberada na mentoria',
        `${pa.data ? 'O seu acesso à mentoria está pausado.' : 'Você entrou com <b>' + esc(user.email) + '</b>, mas esta conta ainda não foi incluída na mentoria.'} Fale com o Haroldo no WhatsApp (65) 99681-8656 informando este e-mail.`);
    }
    await recarregar();
  } catch (e) {
    console.error(e); entrando = null;
    return telaAviso('Não foi possível abrir a mentoria', esc(/mentoria_|does not exist|schema cache/i.test(e.message || '') ? 'A mentoria ainda não foi ativada no servidor.' : 'Verifique a internet e tente de novo. (' + (e.message || 'erro') + ')'));
  }
  entrando = null;
  if (Nuvem.mentor) { R.papel = 'mentor'; R.mAluno = null; R.mAba = 'fila' }
  else {
    const a = aluno(user.id);
    if (!a) return telaAviso('Quase lá', 'Sua conta já está na mentoria, mas o mentor ainda está preparando o seu cadastro. Tente de novo mais tarde.');
    R.papel = 'aluno'; R.alunoId = a.id; R.aba = 'hoje'; R.estudo = null;
  }
  render(); scrollTo(0, 0);
  if (!Nuvem.mentor) { const a = aluno(R.alunoId); if (a && !a.guiaVisto && planoVigente(a.id)) sheet(guiaHtml(true)) }
}
function sairConta() { PREVIA = null; DB = seedVazio(); Nuvem.eu = null; Nuvem.mentor = false; Nuvem.snap = new Map(); R.papel = null; R.mAluno = null; R.alunoId = null; sb.auth.signOut() }

async function iniciarNuvem() {
  if (!sb) return telaAviso('Sem conexão', 'Não foi possível carregar o sistema. Verifique a internet e atualize a página.', false);
  sb.auth.onAuthStateChange((ev, s) => {
    if (ev === 'PASSWORD_RECOVERY' && s && s.user) { Nuvem.eu = s.user; definindoSenha = true; setTimeout(() => telaSenha('Crie a sua nova senha'), 0); return }
    if (definindoSenha) return;
    if (ev === 'SIGNED_OUT') { Nuvem.eu = null; modoAuth = 'entrar'; telaAuth(); return }
    if ((ev === 'SIGNED_IN' || ev === 'INITIAL_SESSION') && s && s.user && (!Nuvem.eu || Nuvem.eu.id !== s.user.id)) setTimeout(() => entrar(s.user), 0);
    if (ev === 'INITIAL_SESSION' && !s) telaAuth();
  });
  if (CONVITE) abrirConvite();
}

// ---------- início
DB = seedVazio();
iniciarNuvem();
