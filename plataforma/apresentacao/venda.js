(function () {
  var $ = function (s, r) { return (r || document).querySelector(s) }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)) };
  var CG = ['tecnico', 'enfermeiro'], cargo = document.body.dataset.cargo, dev = /[?&]dev=1/.test(location.search);
  // ações que dependem da próxima etapa (cadastro e entrada do aluno)
  $$('[data-t]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); var v = $('.av'); if (v) v.remove(); var d = document.createElement('div'); d.className = 'av'; d.setAttribute('role', 'status'); d.textContent = 'O acesso abre em breve. Se quiser, chame no WhatsApp.'; document.body.append(d); setTimeout(function () { d.remove() }, 3500) } });
  // abas
  var tb = $$('[role=tab]'); function abre(t, f) { tb.forEach(function (x) { var s = x === t; x.setAttribute('aria-selected', s); x.tabIndex = s ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !s }); if (f) t.focus() }
  tb.forEach(function (t, i) { t.onclick = function () { abre(t) }; t.onkeydown = function (e) { var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (n) abre(tb[(i + n + tb.length) % tb.length], 1) } });
  // questão
  $$('.exp').forEach(function (ex) { var op = $('.op', ex), re = $('.re', ex); $$('button', op).forEach(function (b) { b.onclick = function () { var g = op.dataset.g, ok = b.dataset.k === g; $$('button', op).forEach(function (x) { x.disabled = true; if (x.dataset.k === g) x.classList.add('ok') }); if (!ok) b.classList.add('no'); var rs = $('.rs', re); rs.textContent = ok ? 'Você acertou. Veja a mini aula:' : 'Não foi dessa vez. Veja a mini aula:'; rs.classList.toggle('e', !ok); re.hidden = false; re.scrollIntoView({ block: 'nearest' }) } }) });
  // mapa mental ampliado
  $$('[data-amp]').forEach(function (b) { b.onclick = function () { var dl = $('dialog'), p = document.createElement('img'), f = document.createElement('button'); dl.innerHTML = ''; p.src = b.dataset.amp; p.alt = $('img', b).alt; f.className = 'bt vz fx'; f.textContent = 'Fechar'; f.onclick = function () { dl.close() }; var z = document.createElement('div'); z.className = 'zm'; z.tabIndex = 0; z.append(p); dl.append(f, z); dl.showModal(); z.scrollTop = 0 } });
  // quantidades confirmadas e amostras do cargo escolhido
  function monta() {
  $$('[data-r] small').forEach(function (x) { x.remove() });
  var qt = (window.QUANTIDADES || {})[cargo] || {}; $$('[data-r]').forEach(function (l) { var v = qt[l.dataset.r]; if (v) { var s = document.createElement('small'); s.textContent = v; $('span', l).append(s) } });
  var dl = $('dialog'); dl.onclick = function (e) { if (e.target === dl) dl.close() };
  $$('.ams').forEach(function (c) {
    c.innerHTML = '';
    var l = (window.AMOSTRAS || []).filter(function (a) { return a.local === c.dataset.local && (a.cargo === cargo || a.cargo === 'todos') && a.titulo && (a.arquivo || a.previa) });
    l.forEach(function (a) {
      var x = document.createElement('article'), i = document.createElement('img'), d = document.createElement('div'), em = document.createElement('em'), h = document.createElement('h3'); x.className = 'am'; i.src = a.capa || a.previa; i.alt = ''; i.loading = 'lazy'; i.onerror = function () { x.remove() }; em.textContent = a.tipo; h.textContent = a.titulo; d.append(em, h);
      var b = document.createElement(a.arquivo ? 'a' : 'button'); b.className = 'bt vz'; b.textContent = a.botao || 'Ver amostra'; if (a.arquivo) { b.href = a.arquivo; b.target = '_blank'; b.rel = 'noopener' } else b.onclick = function () { dl.innerHTML = ''; var p = document.createElement('img'), f = document.createElement('button'); p.src = a.previa; p.alt = 'Prévia: ' + a.titulo; f.className = 'bt vz'; f.textContent = 'Fechar'; f.onclick = function () { dl.close() }; dl.append(p, f); dl.showModal() };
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
