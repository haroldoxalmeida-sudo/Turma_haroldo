(function () {
  var $ = function (s, r) { return (r || document).querySelector(s) }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)) };
  var CG = ['tecnico', 'enfermeiro'], cargo = document.body.dataset.cargo, dev = /[?&]dev=1/.test(location.search);
  // ações que dependem da próxima etapa (cadastro e entrada do aluno)
  $$('[data-t]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); var v = $('.av'); if (v) v.remove(); var d = document.createElement('div'); d.className = 'av'; d.setAttribute('role', 'status'); d.textContent = 'O acesso abre em breve. Se quiser, chame no WhatsApp.'; document.body.append(d); setTimeout(function () { d.remove() }, 3500) } });
  // abas
  var tb = $$('[role=tab]'); function abre(t, f) { tb.forEach(function (x) { var s = x === t; x.setAttribute('aria-selected', s); x.tabIndex = s ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !s }); if (f) t.focus() }
  tb.forEach(function (t, i) { t.onclick = function () { abre(t) }; t.onkeydown = function (e) { var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (n) abre(tb[(i + n + tb.length) % tb.length], 1) } });
  // questão
  var QM = {}; $$('.exp').forEach(function (ex) { QM[ex.dataset.c] = $('.q', ex).cloneNode(true) });
  function ligaQ(ex) { var op = $('.op', ex), re = $('.re', ex); $$('button', op).forEach(function (b) { b.onclick = function () { var g = op.dataset.g, ok = b.dataset.k === g; $$('button', op).forEach(function (x) { x.disabled = true; if (x.dataset.k === g) x.classList.add('ok') }); if (!ok) b.classList.add('no'); var rs = $('.rs', re); rs.textContent = ok ? 'Você acertou. Veja a mini aula:' : 'Não foi dessa vez. Veja a mini aula:'; rs.classList.toggle('e', !ok); re.hidden = false; re.scrollIntoView({ block: 'nearest' }) } }) }
  $$('.exp').forEach(ligaQ);
  // janela de amostra
  function janela(tit, no, classe) { var dl = $('dialog'), t = document.createElement('div'), h = document.createElement('h2'), f = document.createElement('button'), z = document.createElement('div'); dl.innerHTML = ''; t.className = 'jt'; h.textContent = tit; f.className = 'bt vz fx'; f.textContent = 'Fechar'; f.onclick = function () { dl.close() }; z.className = 'zm ' + (classe || ''); z.tabIndex = 0; t.append(h, f); z.append(no); dl.append(t, z); dl.setAttribute('aria-label', tit); dl.showModal(); z.scrollTop = 0; z.scrollLeft = 0 }
  function foto(src, alt) { var p = document.createElement('img'); p.src = src; p.alt = alt; return p }
  // amostra com uma ou mais páginas, uma embaixo da outra
  function pags(a) { return a.previas || (a.previa ? [a.previa] : []) }
  function folhas(a) { var l = pags(a), d = document.createElement('div'); d.className = 'fol'; var dc = document.createElement('p'); dc.className = 'fol-f'; dc.textContent = 'Toque na página para ampliar.'; d.append(dc); l.forEach(function (s, i) { var m = foto(s, a.tipo + ', ' + a.titulo + ': página ' + (i + 1) + ' da amostra'); m.loading = i ? 'lazy' : 'eager'; m.onclick = function () { m.classList.toggle('gr') }; d.append(m) }); var p = document.createElement('p'); p.className = 'fol-f'; p.textContent = 'Esta é só uma amostra. O material completo faz parte da assinatura de R$ 49,99 por mês.'; d.append(p); janela(a.tipo + ': ' + a.titulo, d, 'mp') }
  function mapa(b) { janela('Mapa mental', foto(b.dataset.amp, $('img', b).alt), 'mp') }
  $$('[data-amp]').forEach(function (b) { b.onclick = function () { mapa(b) } });
  // flashcards de amostra (cartões da plataforma)
  var FC = [['Quais são os 5 momentos da higiene das mãos?', 'Antes de tocar o paciente; antes de procedimento limpo ou asséptico; após risco de exposição a fluidos; após tocar o paciente; após tocar superfícies próximas a ele.'], ['Lesão por pressão com perda total da pele e gordura visível, sem osso ou músculo expostos: qual estágio?', 'Estágio 3.'], ['Luva de procedimento substitui a higiene das mãos?', 'Não. A higiene das mãos é feita antes de calçar e depois de retirar as luvas.'], ['Quais são os 9 certos do protocolo de 2013?', 'Paciente, medicamento, via, hora, dose, registro, orientação, forma e resposta.']];
  function cartoes() {
    var n = 0, v = false, d = document.createElement('div'); d.className = 'fc';
    d.innerHTML = '<p class="fn1"></p><button type="button" class="ca"><small></small><span></span><u></u></button><div class="fb"><button type="button" class="bt vz">Anterior</button><button type="button" class="bt">Próximo</button></div>';
    var ca = $('.ca', d), bt = $$('.fb button', d);
    function pinta() { $('.fn1', d).textContent = 'Cartão ' + (n + 1) + ' de ' + FC.length; ca.classList.toggle('v', v); $('small', ca).textContent = v ? 'Resposta' : 'Pergunta'; $('span', ca).textContent = FC[n][v ? 1 : 0]; $('u', ca).textContent = v ? 'Toque para ver a pergunta' : 'Toque para ver a resposta'; bt[0].disabled = !n; bt[1].disabled = n === FC.length - 1 }
    ca.onclick = function () { v = !v; pinta() }; bt[0].onclick = function () { n--; v = false; pinta() }; bt[1].onclick = function () { n++; v = false; pinta() }; pinta(); return d
  }
  // recursos embaixo da foto: abrem a amostra na própria tela
  var TP = { teoria: ['Teoria completa', '#aula'], legislacao: ['Legislação', '#legislacao'] };
  $$('[data-r]').forEach(function (b) { b.onclick = function () {
    var k = b.dataset.r;
    if (k === 'questoes') { var q = QM[cargo].cloneNode(true); janela('Questão comentada', q); ligaQ(q) }
    else if (k === 'mapas') mapa($('.mm[data-c=' + cargo + ']'));
    else if (k === 'flashcards') janela('Flashcards', cartoes());
    else { var a = (window.AMOSTRAS || []).filter(function (x) { return x.tipo === TP[k][0] && (x.cargo === cargo || x.cargo === 'todos') && (pags(x).length || x.arquivo) })[0]; if (a && pags(a).length) folhas(a); else if (a) window.open(a.arquivo, '_blank', 'noopener'); else $(TP[k][1]).scrollIntoView() }
  } });
  // quantidades confirmadas e amostras do cargo escolhido
  function monta() {
  $$('[data-r] small').forEach(function (x) { x.remove() });
  var qt = (window.QUANTIDADES || {})[cargo] || {}; $$('[data-r]').forEach(function (l) { var v = qt[l.dataset.r]; if (v) { var s = document.createElement('small'); s.textContent = v; $('span', l).append(s) } });
  ['teoria', 'legislacao'].forEach(function (k) { var t = (window.AMOSTRAS || []).some(function (x) { return x.tipo === TP[k][0] && (x.cargo === cargo || x.cargo === 'todos') && (pags(x).length || x.arquivo) }); $('[data-r=' + k + '] em').textContent = t ? 'ver amostra' : 'saiba mais' });
  var dl = $('dialog'); dl.onclick = function (e) { if (e.target === dl) dl.close() };
  $$('.ams').forEach(function (c) {
    c.innerHTML = '';
    var l = (window.AMOSTRAS || []).filter(function (a) { return a.local === c.dataset.local && (a.cargo === cargo || a.cargo === 'todos') && a.titulo && (a.arquivo || pags(a).length) });
    l.forEach(function (a) {
      var x = document.createElement('article'), i = document.createElement('img'), d = document.createElement('div'), em = document.createElement('em'), h = document.createElement('h3'); x.className = 'am'; i.src = a.capa || pags(a)[0]; i.alt = ''; i.loading = 'lazy'; i.onerror = function () { x.remove() }; em.textContent = a.tipo; h.textContent = a.titulo; d.append(em, h);
      var b = document.createElement(a.arquivo ? 'a' : 'button'); b.className = 'bt vz'; b.textContent = a.botao || 'Ver amostra'; if (a.arquivo) { b.href = a.arquivo; b.target = '_blank'; b.rel = 'noopener' } else b.onclick = function () { folhas(a) };
      d.append(b); x.append(i, d); c.append(x)
    });
    if (dev && !l.length) c.innerHTML = (c.dataset.local === 'aula' ? ['Teoria completa', 'Questões comentadas', 'Mapa mental', 'Flashcards'] : ['Legislação']).map(function (t) { return '<article class="am res"><b>Espaço reservado</b><div><em>' + t + '</em><h3>Título da aula</h3><p style="margin:4px 0 0">Preencher em amostras.js</p></div></article>' }).join('')
  });
  }
  // escolha do cargo: vale para a página toda e fica no endereço (?cargo=enfermeiro)
  function escolhe(k, guarda) { cargo = k; document.body.dataset.cargo = k; $$('[data-e]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.e === k) }); monta(); if (guarda) { try { var u = new URL(location.href); u.searchParams.set('cargo', k); history.replaceState(null, '', u) } catch (e) { } } }
  $$('[data-e]').forEach(function (b) { b.onclick = function () { escolhe(b.dataset.e, true) } });
  var ini = new URLSearchParams(location.search).get('cargo'); escolhe(CG.indexOf(ini) >= 0 ? ini : cargo);
  // botão fixo do celular: some na abertura, na oferta e no rodapé
  var ba = $('.bar'), on = new Map(), ob = new IntersectionObserver(function (es) { es.forEach(function (e) { on.set(e.target, e.isIntersecting) }); ba.classList.toggle('on', ![...on.values()].some(Boolean)) });
  [$('.ab .bt'), $('#oferta'), $('footer')].forEach(function (e) { ob.observe(e) });
})();
