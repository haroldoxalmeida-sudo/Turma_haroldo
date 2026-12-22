'use strict';
// =====================================================================
// Mentoria Haroldo Concurso · versão com login (site da Turma)
// Dados no Supabase da Turma; permissões de aluno e mentor no servidor.
// =====================================================================

// ---------- utilidades
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseD = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d) };
const addD = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return iso(d) };
const hoje = () => iso(new Date());
const agora = () => new Date().toISOString();
const fmtD = s => s ? parseD(s).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';
const fmtDC = s => s ? parseD(s).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }) : '—';
const fmtDH = s => s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const DSEM = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const DSEM_C = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const wd = s => parseD(s).getDay();
const minH = m => { m = Math.round(m || 0); const h = Math.floor(m / 60), r = m % 60; return h ? `${h}h${r ? String(r).padStart(2, '0') : ''}` : `${r} min` };
const pct = (a, t) => t > 0 ? Math.round(a / t * 1000) / 10 : null;          // nunca divide por zero
const pctTxt = (a, t) => t > 0 ? `${String(pct(a, t)).replace('.', ',')}% (${a} de ${t})` : 'sem questões';
const plural = (n, s, p) => `${n} ${n === 1 ? s : (p || s + 's')}`;
const segunda = s => { const d = parseD(s), k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return iso(d) };
function toast(t, erro) { if (typeof PREVIA !== 'undefined' && PREVIA && !/^Visualização/.test(t)) t = 'Visualização (nada foi gravado): ' + t; document.querySelectorAll('.toast').forEach(e => e.remove()); const e = document.createElement('div'); e.className = 'toast' + (erro ? ' erro' : ''); e.setAttribute('role', 'status'); e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), erro ? 5000 : 2800) }

// ---------- catálogos
const TIPOS = {
  teoria: 'Teoria', questoes: 'Questões', revisao: 'Revisão', diagnostico: 'Diagnóstico', simulado: 'Simulado',
  correcao: 'Correção', flashcards: 'Flashcards (revisão)', acompanhamento: 'Acompanhamento semanal', pausa: 'Pausa', margem: 'Margem para imprevistos'
};
const SEM_REGISTRO = ['pausa', 'margem'];                         // não recebem registro de estudo
const COM_QUESTOES = ['questoes', 'diagnostico', 'simulado', 'correcao', 'revisao'];
const STATUS_REG = { nao: 'Não iniciada', andamento: 'Em andamento', parcial: 'Parcialmente concluída', concluida: 'Concluída' };
const PRIO = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };
const TIPOS_MAT = { aula: 'Teoria (aula/PDF)', questoes: 'Questões comentadas', flashcards: 'Flashcards', mapa: 'Mapa mental', lei: 'Lei seca', simulado: 'Simulado', outro: 'Outro' };
const NIVEIS = { iniciante: 'Iniciante', intermediario: 'Intermediário', avancado: 'Avançado' };
const DIF_CONT = ['Entender a teoria', 'Fazer as questões', 'Memorizar', 'Lei seca', 'Interpretação de texto', 'Cálculos'];
const DIF_ROT = ['Trabalho', 'Família', 'Cansaço', 'Saúde', 'Imprevistos', 'Falta de concentração'];
const CARGA = { leve: 'Leve, sobrou tempo', adequada: 'Adequada', pesada: 'Pesada, não coube' };

// ---------- armazenamento: ver 0-nuvem.js (Supabase da Turma)
let DB = null;              // estado completo (vem do servidor)
