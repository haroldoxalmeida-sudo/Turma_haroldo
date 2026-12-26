(function () {
  var $ = function (s, r) { return (r || document).querySelector(s) }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)) };
  var CG = ['pc','pp','prf','gm'], cargo = document.body.dataset.cargo, dev = /[?&]dev=1/.test(location.search);
  // botões de cadastro e entrada: levam à plataforma já no cargo escolhido
  var AREA = { pc: 'policia-civil',  pp: 'policia-penal',  prf: 'prf',  gm: 'guarda-municipal' };
  function ligaT() { $$('[data-t]').forEach(function (b) { b.href = '../?area=' + AREA[cargo] + '#/' + b.dataset.t }) }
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
  function pags(a) { return (a.previas || (a.previa ? [a.previa] : [])).map(function (x) { return typeof x === 'string' ? [x] : x }) }
  function daqui(k) { return (window.AMOSTRAS || []).filter(function (x) { return x.chave === k && (x.cargo === cargo || x.cargo === 'todos') && pags(x).length })[0] }
  function folhas(a) {
    var l = pags(a), d = document.createElement('div'); d.className = 'fol';
    var dc = document.createElement('p'); dc.className = 'fol-f'; dc.textContent = l.length + ' páginas de ' + a.titulo + '. Toque na página para ampliar.'; d.append(dc);
    l.forEach(function (s, i) { var g = document.createElement('figure'), m = foto(s[0], a.tipo + ', ' + a.titulo + ': página ' + (i + 1) + ' da amostra'), c = document.createElement('figcaption'); if (s[1]) { m.width = s[1]; m.height = s[2] } m.loading = i < 2 ? 'eager' : 'lazy'; m.onclick = function () { m.classList.toggle('gr') }; c.textContent = 'Página ' + (i + 1) + ' de ' + l.length; g.append(c, m); d.append(g) });
    var f = document.createElement('div'); f.className = 'fol-c'; f.innerHTML = '<p><b>Gostou? Isto é só uma amostra.</b><br>O curso completo está na assinatura de R$ 49,99 por mês.</p>'; var z = document.createElement('a'); z.className = 'bt'; z.href = 'https://wa.me/5565996818656?text=' + encodeURIComponent('Olá! Vi a amostra e quero saber da assinatura de Carreiras Policiais.'); z.target = '_blank'; z.rel = 'noopener'; z.textContent = 'Chamar no WhatsApp'; f.append(z); d.append(f);
    janela(a.tipo, d, 'fl')
  }
  function mapa(b) { janela('Mapa mental', foto(b.dataset.amp, $('img', b).alt), 'mp') }
  $$('[data-amp]').forEach(function (b) { b.onclick = function () { mapa(b) } });
  // flashcards de amostra (cartões da plataforma)
  var FC = [["O Código Penal define “crime”?", "Não. A doutrina apresenta três enfoques que se complementam: formal, material e analítico."], ["Conceito analítico de crime, pela corrente tripartida.", "Crime é fato típico, ilícito e culpável."], ["Direito Penal objetivo x subjetivo.", "Objetivo: o conjunto de normas penais em vigor. Subjetivo: o poder de punir do Estado, que nasce dessas normas e é limitado por elas."], ["O que é a função de garantia do Direito Penal?", "Ao descrever antes o que é crime, o Direito Penal limita o próprio Estado: ninguém é punido por conduta que a lei não previu."]];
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
    var k = b.dataset.r, am = daqui(k); if (am) return folhas(am);
    if (k === 'questoes') { var q = (QM[cargo] || QM.pc).cloneNode(true); janela('Questão comentada', q); ligaQ(q) }
    else if (k === 'mapas') mapa($('.mm[data-c=' + cargo + ']') || $('.mm[data-c=pc]'));
    else if (k === 'flashcards') janela('Flashcards', cartoes());
    else $(TP[k][1]).scrollIntoView();
  } });
  // quantidades confirmadas e amostras do cargo escolhido
  function monta() {
  $$('[data-r] small').forEach(function (x) { x.remove() });
  var qt = (window.QUANTIDADES || {})[cargo] || {}; $$('[data-r]').forEach(function (l) { var v = qt[l.dataset.r]; if (v) { var s = document.createElement('small'); s.textContent = v; $('span', l).append(s) } });
  ['teoria', 'legislacao'].forEach(function (k) { var t = daqui(k); $('[data-r=' + k + '] em').textContent = t ? 'ver amostra' : 'saiba mais' });
  var dl = $('dialog'); dl.onclick = function (e) { if (e.target === dl) dl.close() };
  $$('.ams').forEach(function (c) {
    c.innerHTML = '';
    var l = (window.AMOSTRAS || []).filter(function (a) { return a.local === c.dataset.local && (a.cargo === cargo || a.cargo === 'todos') && a.titulo && (a.arquivo || pags(a).length) });
    $('#amostras').hidden = !l.length && !dev;
    l.forEach(function (a) {
      var x = document.createElement('button'), n = pags(a).length; x.type = 'button'; x.className = 'am'; x.innerHTML = '<span class="lq" aria-hidden="true"></span><span class="tx"><em></em><b></b><span></span><u></u></span>';
      (a.leque || [pags(a)[0][0]]).forEach(function (s) { var i = foto(s, ''); i.loading = 'lazy'; $('.lq', x).append(i) }); $('em', x).textContent = n + ' páginas'; $('b', x).textContent = a.tipo; $('.tx>span', x).textContent = a.texto || ''; $('u', x).textContent = 'Folhear agora'; x.onclick = function () { folhas(a) }; c.append(x)
    });
    if (dev && !l.length) c.innerHTML = (c.dataset.local === 'aula' ? ['Teoria completa', 'Questões comentadas', 'Mapa mental', 'Flashcards'] : ['Legislação']).map(function (t) { return '<article class="am res"><b>Espaço reservado</b><div><em>' + t + '</em><h3>Título da aula</h3><p style="margin:4px 0 0">Preencher em amostras.js</p></div></article>' }).join('')
  });
  }
  // escolha do cargo: vale para a página toda e fica no endereço (?cargo=enfermeiro)
  function escolhe(k, guarda) { cargo = k; document.body.dataset.cargo = k; $$('[data-e]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.e === k) }); ligaT(); monta(); if (guarda) { try { var u = new URL(location.href); u.searchParams.set('cargo', k); history.replaceState(null, '', u) } catch (e) { } } }
  $$('[data-e]').forEach(function (b) { b.onclick = function () { escolhe(b.dataset.e, true) } });
  var ini = new URLSearchParams(location.search).get('cargo'); escolhe(CG.indexOf(ini) >= 0 ? ini : cargo);
  // botão fixo do celular: some na abertura, na oferta e no rodapé
  var ba = $('.bar'), on = new Map(), ob = new IntersectionObserver(function (es) { es.forEach(function (e) { on.set(e.target, e.isIntersecting) }); ba.classList.toggle('on', ![...on.values()].some(Boolean)) });
  [$('.ab .bt'), $('#oferta'), $('footer')].filter(Boolean).forEach(function (e) { ob.observe(e) });
})();
