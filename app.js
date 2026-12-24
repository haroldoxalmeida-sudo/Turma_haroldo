const SUPABASE_URL = 'https://ewwuryyxuclzbrmeofhe.supabase.co';
const SUPABASE_KEY = 'sb_publishable_thljmXVSK9bkqDysfUmNgA_DF3orVZS';
const $ = id => document.getElementById(id);

if (!window.supabase) {
  $('mAuth').textContent = 'Não foi possível carregar o sistema. Verifique sua internet e atualize a página.';
  $('mAuth').className = 'msg err';
  throw new Error('supabase-js não carregou');
}
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let modo = 'entrar', usuario = null, ehAdmin = false, cfg = {}, trilhas = [], instalarEvt = null;

// ---------- utilidades ----------
// nome do arquivo que o aluno recebe ao baixar ou salvar em PDF
const nomeArq = i => ['Haroldo Concurso', i.disciplina, String(i.titulo || 'Material').replace(/:\s*/g, ' - ')].filter(Boolean).join(' - ').replace(/[\\/?*"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rt = s => esc(s).replace(/&lt;(\/?)(u|i|b)&gt;/g, '<$1$2>'); // enunciado/alternativa: só sublinhado, itálico e negrito da prova original
const hoje = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d };
const dataLocal = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) };
const addDias = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x };
const fmt = d => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const diasAte = s => Math.round((dataLocal(s) - hoje()) / 864e5);
function toast(t) { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), 2800) }
async function copiar(t) { try { await navigator.clipboard.writeText(t); toast('Copiado!') } catch { prompt('Copie:', t) } }

// ---------- PLATAFORMA: a mesma base atende a Turma Carreiras Policiais e a Turma Prefeituras ----------
const PLAT = ['prefeituras', 'fiscal', 'enfermagem', 'medicina', 'administrativa', 'pedagogia', 'fundamental'].includes(window.PLAT) ? window.PLAT : 'policial';
const MARCA = {
  policial: { turma: 'Turma Carreiras Policiais', kicker: 'TURMA CARREIRAS POLICIAIS', publico: 'Preparação para carreiras policiais: Polícia Civil, Polícia Penal, PRF e outras que vamos acrescentando.', estilo: 'no estilo das bancas de concursos policiais', autor: 'Aprovado na Polícia Penal e na Polícia Civil' },
  prefeituras: { turma: 'Turma Concursos Públicos', kicker: 'TURMA CONCURSOS PÚBLICOS', publico: 'Preparação para concursos públicos nas áreas de saúde, educação, administração e cargos operacionais.',
    cargos: [
      ['🏥', 'Saúde', [['Técnico de Enfermagem', 1, 'tecnico-enfermagem'], ['Enfermeiro', 1, 'enfermeiro'], ['Agente Comunitário de Saúde (ACS)', 0], ['Agente de Combate às Endemias (ACE)', 0]]],
      ['📋', 'Administrativo', [['Auxiliar, Agente e Assistente Administrativo', 1, 'administrativo'], ['Recepcionista e Atendente', 0]]],
      ['🎓', 'Educação', [['Professor de Anos Iniciais', 1, 'professor-anos-iniciais'], ['Professor de Educação Infantil', 1, 'professor-educacao-infantil'], ['Profissional de Apoio à Inclusão Escolar', 0], ['Técnico em Desenvolvimento Infantil e Monitor', 0]]],
      ['🛠️', 'Operacional (nível fundamental)', [['Motorista', 2, 'nivel-fundamental'], ['Vigia', 2, 'nivel-fundamental'], ['Auxiliar de Serviços Gerais', 2, 'nivel-fundamental']]]
    ], estilo: 'no estilo das bancas de concursos públicos', autor: 'Aprovado na Polícia Penal e na Polícia Civil' },
  fiscal: { turma: 'Turma Área Fiscal e Controle', kicker: 'TURMA ÁREA FISCAL E CONTROLE', publico: 'Preparação para concursos da área fiscal, tributária e de controle interno: Auditor, Fiscal de Tributos, Agente Fazendário e cargos afins.',
    cargos: [
      ['🔎', 'Controle Interno', [['Auditor Público Interno · Guiratinga/MT', 1, 'auditor-publico-interno-guiratinga']]],
      ['🧾', 'Fiscal e Tributária', [['Auditor Fiscal de Tributos', 0], ['Fiscal de Tributos', 0], ['Agente Fazendário', 0]]]
    ], estilo: 'no estilo das bancas da área fiscal e de controle', autor: 'Aprovado na Polícia Penal e na Polícia Civil',
    curso: { preco: 'Consulte no WhatsApp', acesso: 'até 14/02/2027, dia da prova' },
    destaques: [{
      slug: 'auditor-publico-interno-guiratinga', ic: '🔎', cargo: 'Auditor Público Interno', orgao: 'Prefeitura de Guiratinga/MT', banca: 'Instituto Selecon', prova: '14/02/2027', salario: 'R$ 9.578,01', selo: 'Inscrições até 20/01/2027', cor: 'a0', titulo: 'Auditor Público Interno · Prefeitura de Guiratinga/MT', sub: 'Concurso Público 01/2026 · Edital nº 002/2026 · Instituto Selecon',
      dados: [['Vagas', '1 + cadastro reserva'], ['Salário', 'R$ 9.578,01'], ['Jornada', '30h semanais'], ['Inscrições', '10/12/2026 a 20/01/2027'], ['Prova objetiva', '14/02/2027 (manhã)'], ['Etapas', 'Objetiva + títulos']],
      provas: [['Língua Portuguesa', 5, '1,0'], ['Raciocínio Lógico e Matemático', 5, '1,0'], ['Conhecimentos Gerais e Legislação Municipal', 5, '1,0'], ['Noções de Informática', 5, '1,0'], ['Conhecimentos Específicos', 20, '1,5']],
      nota: '40 questões de 4 alternativas · mínimo de 25 dos 50 pontos',
      especificos: ['Constituição Federal, arts. 70 a 75', 'Sistema de controle interno', 'Lei Municipal nº 1.938/2026 (CGMG)', 'Lei nº 4.320/1964', 'Lei Complementar nº 101/2000 (LRF)', 'Contabilidade aplicada ao setor público (NBC TSP e MCASP)', 'PPA, LDO e LOA', 'Licitações e contratos (Lei nº 14.133/2021)', 'Lei nº 8.429/1992, com as alterações da Lei nº 14.230/2021', 'Lei nº 12.846/2013', 'Lei nº 12.527/2011', 'Auditoria governamental: planejamento, execução, papéis de trabalho, evidências e relatório', 'Gestão de riscos e controles internos', 'Tomada de contas especial', 'Normas e atuação do TCE-MT']
    }] },
  administrativa: { turma: 'Turma Área Administrativa', kicker: 'TURMA ÁREA ADMINISTRATIVA', publico: 'Preparação para concursos da área administrativa: Técnico, Assistente, Agente e Analista Administrativo, um curso por edital, organizado aula por aula.',
    cargos: [
      ['🏛️', 'IPAM Porto Velho/RO · IBADE', [['Técnico Autárquico · Administrativa', 1, 'ipam-tecnico-administrativa'], ['Analista Autárquico · Administrativo', 1, 'ipam-analista-administrativo']]],
      ['📋', 'Próximos cursos', [['Assistente e Agente Administrativo', 0], ['Analista Administrativo', 0]]]
    ], estilo: 'no estilo da banca do concurso', autor: 'Aprovado na Polícia Penal e na Polícia Civil',
    unidade: 'Aula',
    curso: { preco: 'Consulte no WhatsApp', acesso: 'até o dia da prova' },
    destaques: [{
      slug: 'ipam-tecnico-administrativa', ic: '🏛️', cargo: 'Técnico Autárquico · Administrativa', orgao: 'IPAM · Porto Velho/RO', banca: 'IBADE', prova: '21/02/2027', salario: 'R$ 3.000,00', selo: 'Inscrições até 16/12/2026', cor: 'a0', titulo: 'Técnico Autárquico · Administrativa · IPAM Porto Velho/RO', sub: 'Concurso Público nº 001/2026 · IPAM · Instituto Brasileiro de Apoio e Desenvolvimento Executivo (IBADE)',
      dados: [['Vagas', '10 + 20 cadastro reserva'], ['Salário', 'R$ 3.000,00'], ['Jornada', '40h semanais'], ['Inscrições', '03/11 a 16/12/2026'], ['Prova objetiva', '21/02/2027 (tarde)'], ['Etapas', 'Prova objetiva'], ['Escolaridade', 'Nível médio']],
      provas: [['Língua Portuguesa', 10, '1'], ['Raciocínio Lógico e Matemático', 5, '1'], ['Informática Básica', 5, '1'], ['Noções de Administração Pública, Atendimento e Ética', 5, '1'], ['Noções de Legislação Institucional, Previdenciária e de Assistência à Saúde', 5, '1'], ['Conhecimentos Específicos', 50, '2']],
      nota: '80 questões de 5 alternativas (130 pontos) · elimina com menos de 50% dos pontos ou nota zero em qualquer disciplina',
      especificos: ['Rotinas administrativas e atendimento em entidade previdenciária e de assistência à saúde', 'Atendimento presencial e remoto, comunicação e situações de conflito', 'Cadastro, conferência e validação de dados e documentos', 'Protocolo, autuação, instrução, tramitação e arquivamento de processos físicos e eletrônicos', 'Gestão documental: temporalidade, classificação, preservação, sigilo e acesso', 'Redação oficial: comunicações, declarações, certidões, despachos e relatórios', 'Agendas, reuniões e rotinas de setor', 'Materiais, patrimônio, almoxarifado e inventário', 'Compras e contratos administrativos', 'Previdência do servidor: filiação, dependentes, benefícios, revisão e recursos', 'Certidão de Tempo de Contribuição e compensação previdenciária (Lei nº 9.796/1999)', 'Assistência à Saúde do IPAM: usuários, dependentes, custeio e utilização', 'Proteção de dados pessoais, segurança da informação e sigilo funcional'],
      acesso: 'até 21/02/2027, dia da prova'
    }, {
      slug: 'ipam-analista-administrativo', ic: '📊', cargo: 'Analista Autárquico · Administrativo', orgao: 'IPAM · Porto Velho/RO', banca: 'IBADE', prova: '28/02/2027', salario: 'R$ 5.000,00', selo: 'Inscrições até 16/12/2026', cor: 'a1', titulo: 'Analista Autárquico · Administrativo · IPAM Porto Velho/RO', sub: 'Concurso Público nº 001/2026 · IPAM · Instituto Brasileiro de Apoio e Desenvolvimento Executivo (IBADE)',
      dados: [['Vagas', '2 + 4 cadastro reserva'], ['Salário', 'R$ 5.000,00'], ['Jornada', '40h semanais'], ['Inscrições', '03/11 a 16/12/2026'], ['Provas', '28/02/2027: objetiva (manhã) e discursiva (tarde)'], ['Etapas', 'Objetiva + discursiva + títulos'], ['Escolaridade', 'Superior em qualquer área']],
      provas: [['Língua Portuguesa', 10, '1'], ['Raciocínio Lógico e Matemático', 5, '1'], ['Informática Básica', 5, '1'], ['Administração Pública, Governança e Ética', 5, '1'], ['Noções de Direito Administrativo, Constitucional e Previdenciário', 5, '1'], ['Conhecimentos Específicos', 50, '2']],
      nota: '80 questões de 5 alternativas (130 pontos) · elimina com menos de 50% dos pontos ou nota zero em qualquer disciplina · discursiva: 2 questões de 50 pontos (mínimo de 50) · títulos até 10 pontos',
      especificos: ['RPPS: princípios, organização, filiação, segurados, dependentes e custeio', 'Aposentadorias e pensões após a EC nº 103/2019: regras permanentes e de transição', 'Tempo de contribuição, averbação, contagem recíproca e CTC', 'Compensação previdenciária (Lei nº 9.796/1999)', 'Cadastro previdenciário e prova de vida', 'Concessão, manutenção, revisão, suspensão, cessação e recurso de benefícios', 'Cálculo de proventos, médias contributivas, reajustes e pensões', 'Prescrição, decadência e revisão de atos concessórios', 'Gestão e governança do RPPS, equilíbrio financeiro e atuarial', 'Parcelamento de débitos previdenciários (EC nº 136/2025)', 'Leis nº 9.717/1998 e nº 10.887/2004 e Portaria MTP nº 1.467/2022', 'LC Municipal nº 404/2010 (RPPS/IPAM)', 'Processo administrativo, proteção de dados e sigilo'],
      acesso: 'até 28/02/2027, dia da prova'
    }] },
  fundamental: { turma: 'Turma Nível Fundamental', kicker: 'TURMA NÍVEL FUNDAMENTAL', publico: 'Preparação para concursos de nível fundamental: Motorista, Merendeira, Auxiliar de Serviços Gerais, Vigia e cargos operacionais, um curso por edital, organizado aula por aula, em linguagem simples.',
    cargos: [
      ['🏛️', 'Rio Branco/MT · CEIBTEC', [['Motorista Categoria D', 1, 'rio-branco-motorista'], ['Apoio Educacional · Transporte Escolar', 1, 'rio-branco-transporte-escolar'], ['Apoio Educacional · Nutrição Escolar', 1, 'rio-branco-nutricao-escolar'], ['Apoio Educacional · Manutenção Escolar', 1, 'rio-branco-manutencao-escolar']]],
      ['🥖', 'Lucas do Rio Verde/MT · Instituto Selecon', [['Padeiro', 1, 'lucas-do-rio-verde-padeiro']]],
      ['🛠️', 'Próximos cursos', [['Merendeira e Cozinheira', 0], ['Auxiliar de Serviços Gerais', 0], ['Vigia', 0], ['Gari e Agente de Limpeza', 0]]]
    ], estilo: 'no estilo da banca do concurso', autor: 'Aprovado na Polícia Penal e na Polícia Civil',
    unidade: 'Aula',
    curso: { preco: 'Consulte no WhatsApp', acesso: 'até o dia da prova' },
    destaques: [{
      slug: 'rio-branco-motorista', ic: '🚚', cargo: 'Motorista Categoria D', orgao: 'Prefeitura de Rio Branco/MT', banca: 'CEIBTEC', prova: '24/01/2027', salario: 'R$ 1.881,54', selo: 'Inscrições até 07/01/2027', cor: 'a0', titulo: 'Motorista Categoria D · Rio Branco/MT', sub: 'Concurso Público nº 001/2026 · Prefeitura e Câmara Municipal de Rio Branco/MT · CEIBTEC',
      dados: [['Vagas', '2 + cadastro reserva'], ['Salário', 'R$ 1.881,54'], ['Jornada', '40h semanais'], ['Inscrições', '04/12/2026 a 07/01/2027'], ['Prova objetiva', '24/01/2027 (manhã, 8h às 11h)'], ['Etapas', 'Objetiva + prova prática de direção (07/03/2027)'], ['Escolaridade', 'Ensino fundamental completo · 21 anos · CNH categoria D']],
      provas: [['Conhecimentos Específicos', 15, '2'], ['Língua Portuguesa', 8, '2'], ['Conhecimentos Gerais', 7, '2']],
      nota: '30 questões objetivas (60 pontos) · elimina com menos de 20 pontos no total ou menos de 8 acertos nas 15 de Conhecimentos Específicos · prova prática de direção de até 20 pontos (total 80)',
      especificos: ['Código de Trânsito Brasileiro e atualizações', 'Normas de circulação e conduta', 'Sinalização', 'Infrações e penalidades', 'Habilitação e documentação: categoria D e art. 138 do CTB', 'Direção defensiva', 'Transporte de passageiros e de cargas', 'Condições adversas e prevenção de acidentes', 'Primeiros socorros', 'Mecânica, manutenção preventiva, pneus, freios, sistema elétrico e inspeção diária', 'Operação de caminhão basculante e caminhão-pipa', 'Segurança, ergonomia, meio ambiente e atendimento ao público', 'Lei Municipal nº 668/2015: deveres do servidor e conservação do patrimônio'],
      acesso: 'até 24/01/2027, dia da prova'
    }, {
      slug: 'rio-branco-transporte-escolar', ic: '🚌', cargo: 'Apoio Administrativo Educacional · Transporte Escolar', orgao: 'Prefeitura de Rio Branco/MT', banca: 'CEIBTEC', prova: '24/01/2027', salario: 'R$ 1.670,89', selo: 'Inscrições até 07/01/2027', cor: 'a1', titulo: 'Apoio Administrativo Educacional · Transporte Escolar · Rio Branco/MT', sub: 'Concurso Público nº 001/2026 · Prefeitura e Câmara Municipal de Rio Branco/MT · CEIBTEC',
      dados: [['Vagas', '3'], ['Salário', 'R$ 1.670,89'], ['Jornada', '40h semanais'], ['Inscrições', '04/12/2026 a 07/01/2027'], ['Prova objetiva', '24/01/2027 (manhã, 8h às 11h)'], ['Etapas', 'Objetiva + prova prática de direção (07/03/2027)'], ['Escolaridade', 'Ensino fundamental completo · 21 anos · CNH categoria D']],
      provas: [['Conhecimentos Específicos', 15, '2'], ['Língua Portuguesa', 8, '2'], ['Conhecimentos Gerais', 7, '2']],
      nota: '30 questões objetivas (60 pontos) · elimina com menos de 20 pontos no total ou menos de 8 acertos nas 15 de Conhecimentos Específicos · prova prática de direção de até 20 pontos (total 80)',
      especificos: ['Código de Trânsito Brasileiro: transporte escolar, condutores e veículos', 'Normas do Contran aplicáveis', 'Direção defensiva', 'Embarque, desembarque e segurança de crianças', 'Rotas, listas e ocorrências', 'Inspeção e manutenção preventiva', 'Primeiros socorros', 'ECA: proteção integral e dever de comunicação', 'Relações humanas, ética, inclusão e atendimento à comunidade escolar', 'Lei Municipal nº 666/2015: cargos, perfis e atribuições'],
      acesso: 'até 24/01/2027, dia da prova'
    }, {
      slug: 'rio-branco-nutricao-escolar', ic: '🍲', cargo: 'Apoio Administrativo Educacional · Nutrição Escolar', orgao: 'Prefeitura de Rio Branco/MT', banca: 'CEIBTEC', prova: '24/01/2027', salario: 'R$ 1.670,89', selo: 'Inscrições até 07/01/2027', cor: 'a2', titulo: 'Apoio Administrativo Educacional · Nutrição Escolar · Rio Branco/MT', sub: 'Concurso Público nº 001/2026 · Prefeitura e Câmara Municipal de Rio Branco/MT · CEIBTEC',
      dados: [['Vagas', '1 + cadastro reserva'], ['Salário', 'R$ 1.670,89'], ['Jornada', '30h semanais'], ['Inscrições', '04/12/2026 a 07/01/2027'], ['Prova objetiva', '24/01/2027 (manhã, 8h às 11h)'], ['Etapas', 'Prova objetiva'], ['Escolaridade', 'Ensino fundamental completo']],
      provas: [['Conhecimentos Específicos', 15, '2'], ['Língua Portuguesa', 8, '2'], ['Conhecimentos Gerais', 7, '2']],
      nota: '30 questões objetivas (60 pontos) · elimina com menos de 20 pontos no total ou menos de 8 acertos nas 15 de Conhecimentos Específicos',
      especificos: ['Programa Nacional de Alimentação Escolar (PNAE)', 'Boas práticas para serviços de alimentação', 'Higiene pessoal, ambiental, de utensílios e de alimentos', 'Recebimento, armazenamento, validade, temperatura e controle de estoque', 'Pré-preparo, preparo e distribuição', 'Contaminação cruzada e doenças transmitidas por alimentos', 'Alergias e restrições alimentares', 'Manejo de resíduos', 'Segurança do trabalho', 'Educação alimentar e atendimento aos estudantes', 'Lei Municipal nº 666/2015: cargos, perfis e atribuições'],
      acesso: 'até 24/01/2027, dia da prova'
    }, {
      slug: 'rio-branco-manutencao-escolar', ic: '🧹', cargo: 'Apoio Administrativo Educacional · Manutenção de Infraestrutura Escolar', orgao: 'Prefeitura de Rio Branco/MT', banca: 'CEIBTEC', prova: '24/01/2027', salario: 'R$ 1.670,89', selo: 'Inscrições até 07/01/2027', cor: 'a3', titulo: 'Apoio Administrativo Educacional · Manutenção de Infraestrutura Escolar · Rio Branco/MT', sub: 'Concurso Público nº 001/2026 · Prefeitura e Câmara Municipal de Rio Branco/MT · CEIBTEC',
      dados: [['Vagas', '1 + cadastro reserva'], ['Salário', 'R$ 1.670,89'], ['Jornada', '30h semanais'], ['Inscrições', '04/12/2026 a 07/01/2027'], ['Prova objetiva', '24/01/2027 (manhã, 8h às 11h)'], ['Etapas', 'Prova objetiva'], ['Escolaridade', 'Ensino fundamental completo']],
      provas: [['Conhecimentos Específicos', 15, '2'], ['Língua Portuguesa', 8, '2'], ['Conhecimentos Gerais', 7, '2']],
      nota: '30 questões objetivas (60 pontos) · elimina com menos de 20 pontos no total ou menos de 8 acertos nas 15 de Conhecimentos Específicos',
      especificos: ['Técnicas e rotinas de limpeza, conservação e organização', 'Produtos: uso, diluição, identificação e armazenamento', 'Equipamentos de proteção individual (EPI)', 'Prevenção de acidentes e incêndios', 'Pequenos reparos elétricos, hidráulicos, sanitários e de alvenaria', 'Comunicação de riscos', 'Limpeza de áreas internas, externas e sanitários', 'Jardinagem básica', 'Coleta seletiva e manejo de resíduos', 'Economia de água e energia', 'Acessibilidade, relações humanas e proteção da comunidade escolar', 'Lei Municipal nº 666/2015: cargos, perfis e atribuições'],
      acesso: 'até 24/01/2027, dia da prova'
    }, {
      slug: 'lucas-do-rio-verde-padeiro', ic: '🥖', cargo: 'Padeiro', orgao: 'Prefeitura de Lucas do Rio Verde/MT', banca: 'Instituto Selecon', prova: '14/02/2027', salario: 'R$ 2.995,40', selo: 'Inscrições até 20/01/2027', cor: 'a1', titulo: 'Padeiro · Lucas do Rio Verde/MT', sub: 'Concurso Público · Edital nº 001/2026 · Prefeitura de Lucas do Rio Verde/MT · Instituto Selecon',
      dados: [['Vagas', 'cadastro reserva'], ['Salário', 'R$ 2.995,40'], ['Jornada', '40h semanais'], ['Inscrições', '16/12/2026 a 20/01/2027'], ['Prova objetiva', '14/02/2027 (preferencialmente à tarde)'], ['Etapas', 'Etapa única: prova objetiva'], ['Escolaridade', 'Ensino fundamental completo']],
      provas: [['Língua Portuguesa', 10, '1,0'], ['Noções de Legislação Aplicada à Administração Pública', 10, '1,0'], ['Conhecimentos Específicos', 20, '1,5']],
      nota: '40 questões de 4 alternativas (50 pontos) · aprovado com no mínimo 50% do total de pontos',
      especificos: ['Matérias-primas da panificação e da confeitaria e função de cada ingrediente', 'Etapas do processo de panificação', 'Tipos de massas e produtos', 'Fermentação: tipos, fatores e defeitos', 'Cálculos aplicados à produção', 'Equipamentos e utensílios: uso, limpeza, conservação e segurança', 'Higiene e boas práticas (RDC nº 216/2004), contaminação cruzada e DTA', 'Recebimento, armazenamento e conservação', 'Alimentação escolar, larga escala e combate ao desperdício', 'Segurança do trabalho, EPI e primeiros socorros'],
      acesso: 'até 14/02/2027, dia da prova'
    }] },
  pedagogia: { turma: 'Turma Pedagogia', kicker: 'TURMA PEDAGOGIA', publico: 'Preparação para concursos da educação: Pedagogo, Professor PE-I, Professor de Anos Iniciais e de Educação Infantil e cargos pedagógicos, um curso por edital, organizado aula por aula.',
    cargos: [
      ['🎓', 'Professores', [['Pedagogo · Professor PE-I', 1, 'pedagogia-professor'], ['Professor de Anos Iniciais', 1, 'pedagogia-professor'], ['Professor de Educação Infantil', 1, 'pedagogia-professor']]],
      ['🤝', 'Apoio escolar e nível médio', [['Profissional de Apoio à Educação Infantil', 1, 'pedagogia-apoio'], ['Profissional de Apoio à Inclusão Escolar', 1, 'pedagogia-apoio'], ['Agente Educativo · Monitor', 1, 'pedagogia-apoio'], ['Auxiliar de Secretaria Escolar', 1, 'pedagogia-apoio']]],
      ['📚', 'Em breve', [['Coordenador e Orientador Pedagógico', 0], ['Professor de Educação Especial · AEE', 0]]]
    ], estilo: 'no estilo da banca do concurso', autor: 'Aprovado na Polícia Penal e na Polícia Civil',
    unidade: 'Aula',
    preco: '49,99', assin: true, area: 'educação', abaInicial: 'concurso',
    basica: [['📝', 'Língua Portuguesa', 'interpretação, gramática e redação'], ['🔢', 'Raciocínio Lógico e Matemático', 'porcentagem, razão, lógica e problemas'], ['⚖️', 'Legislação educacional', 'Constituição, LDB, ECA, PNE e LBI']],
    plano: { 1: ['Teoria completa do tema da semana', 'mapa mental'], 2: ['Questões da banca comentadas'], 3: ['Questões inéditas', 'flashcards'], 4: ['Parte básica: Português'], 5: ['Parte básica: Raciocínio Lógico e legislação'] },
    vazio: { t: 'Os cursos entram aqui conforme os editais saem', d: 'Cada concurso da educação ganha um curso próprio, montado pelo edital. Tem um edital em vista? Mande no WhatsApp.',
      base: ['Fundamentos da educação e tendências pedagógicas', 'Piaget, Vygotsky, Wallon e Paulo Freire', 'Didática, planejamento e avaliação', 'Currículo, BNCC e Projeto Político-Pedagógico', 'Educação infantil: DCNEI e BNCC', 'Alfabetização e letramento', 'Educação inclusiva, LBI e AEE', 'Relações étnico-raciais', 'Gestão democrática e família', 'Constituição, LDB, ECA e PNE', 'FUNDEB e financiamento', 'Tecnologias na educação'] },
    concursos: [{ id: 'aparecida-de-goiania-2026', ic: '🏫', nome: 'Aparecida de Goiânia/GO', titulo: 'Concurso da Educação · Edital nº 01/2026', banca: 'Instituto Verbena/UFG', prova: '31/01/2027', selo: 'Inscrições até 15/12/2026', cor: 'a0',
      cargos: ['pe1-pedagogia-aparecida-de-goiania-go', 'pe1-educacao-fisica-aparecida-de-goiania-go', 'pe1-historia-aparecida-de-goiania-go', 'pe1-artes-aparecida-de-goiania-go', 'agente-educativo-aparecida-de-goiania-go', 'auxiliar-secretaria-aparecida-de-goiania-go'] },
      { id: 'barra-do-garcas-2026', ic: '🌊', nome: 'Barra do Garças/MT', titulo: 'Concurso Público nº 01/2026 · Educação', banca: 'Instituto Selecon', prova: '31/01/2027', selo: 'Inscrições até 07/01/2027', cor: 'a1',
      cargos: ['professor-anos-iniciais-barra-do-garcas-mt', 'professor-educacao-infantil-barra-do-garcas-mt', 'apoio-educacao-infantil-barra-do-garcas-mt', 'apoio-inclusao-escolar-barra-do-garcas-mt'] }],
    destaques: [{
      slug: 'professor-anos-iniciais-barra-do-garcas-mt', ic: '📚', cargo: 'Professor de Anos Iniciais', orgao: 'Prefeitura de Barra do Garças/MT', banca: 'Instituto Selecon', prova: '31/01/2027', salario: 'R$ 5.771,96', selo: 'Inscrições até 07/01/2027', cor: 'a1', titulo: 'Professor de Anos Iniciais · Prefeitura de Barra do Garças/MT', sub: 'Concurso Público nº 01/2026 · Instituto Selecon',
      dados: [["Vagas", "170 na sede + 2 nos distritos"], ["Salário", "R$ 5.771,96"], ["Jornada", "30h semanais"], ["Inscrições", "18/11/2026 a 07/01/2027"], ["Prova objetiva e redação", "31/01/2027 (manhã)"], ["Etapas", "Objetiva + redação + títulos"], ["Escolaridade", "Licenciatura em Pedagogia ou Normal Superior"]],
      provas: [["Língua Portuguesa", 10, "1"], ["Raciocínio Lógico e Matemático", 10, "1"], ["História de Barra do Garças/MT", 5, "1"], ["Legislação", 5, "1"], ["Conhecimentos Específicos", 20, "2"]],
      nota: '50 questões de 4 alternativas (70 pontos) · mínimo de 35 pontos, sem zerar básicos nem específicos · redação de 0 a 10 (mínimo 6) · títulos até 15 pontos',
      especificos: ["Fundamentos e concepções pedagógicas", "Piaget, Vygotsky, Wallon e Ausubel", "Didática, planejamento e PPP", "Avaliação da aprendizagem", "LDB: ensino fundamental e art. 62", "DCN do Ensino Fundamental de 9 anos", "BNCC: competências e áreas", "Alfabetização e letramento", "Ensino dos componentes", "Interdisciplinaridade e contextualização", "Tecnologias digitais", "Educação inclusiva e AEE", "Relações étnico-raciais", "ECA", "Convivência e prevenção da violência", "Gestão democrática e família"],
      amostra: 'amostras/amostra-professor-anos-iniciais-barra-do-garcas.pdf', acesso: 'até 31/01/2027, dia da prova'
    }, {
      slug: 'professor-educacao-infantil-barra-do-garcas-mt', ic: '🧸', cargo: 'Professor de Educação Infantil', orgao: 'Prefeitura de Barra do Garças/MT', banca: 'Instituto Selecon', prova: '31/01/2027', salario: 'R$ 5.771,96', selo: 'Inscrições até 07/01/2027', cor: 'a2', titulo: 'Professor de Educação Infantil · Prefeitura de Barra do Garças/MT', sub: 'Concurso Público nº 01/2026 · Instituto Selecon',
      dados: [["Vagas", "80 na sede + 2 nos distritos"], ["Salário", "R$ 5.771,96"], ["Jornada", "30h semanais"], ["Inscrições", "18/11/2026 a 07/01/2027"], ["Prova objetiva e redação", "31/01/2027 (manhã)"], ["Etapas", "Objetiva + redação + títulos"], ["Escolaridade", "Licenciatura em Pedagogia ou Normal Superior"]],
      provas: [["Língua Portuguesa", 10, "1"], ["Raciocínio Lógico e Matemático", 10, "1"], ["História de Barra do Garças/MT", 5, "1"], ["Legislação", 5, "1"], ["Conhecimentos Específicos", 20, "2"]],
      nota: '50 questões de 4 alternativas (70 pontos) · mínimo de 35 pontos, sem zerar básicos nem específicos · redação de 0 a 10 (mínimo 6) · títulos até 15 pontos',
      especificos: ["Concepções de infância e criança", "História da educação infantil no Brasil", "Educar e cuidar", "LDB: educação infantil e art. 62", "DCNEI (Res. CNE/CEB nº 5/2009)", "BNCC da educação infantil", "Interações e brincadeira", "Tempos, espaços e materiais", "Planejamento e documentação", "Avaliação na educação infantil", "Acolhimento e adaptação", "Transição EI → EF", "Escola, família e comunidade", "Piaget, Vygotsky e Wallon (0 a 5 anos)", "Linguagens na educação infantil", "Educação inclusiva e AEE", "Relações étnico-raciais", "ECA: direitos, violência e comunicação", "Saúde, higiene, alimentação e segurança"],
      amostra: 'amostras/amostra-professor-educacao-infantil-barra-do-garcas.pdf', acesso: 'até 31/01/2027, dia da prova'
    }, {
      slug: 'apoio-educacao-infantil-barra-do-garcas-mt', ic: '🍼', cargo: 'Profissional de Apoio à Educação Infantil', orgao: 'Prefeitura de Barra do Garças/MT', banca: 'Instituto Selecon', prova: '31/01/2027', salario: 'R$ 2.100,00', selo: 'Inscrições até 07/01/2027', cor: 'a3', titulo: 'Profissional de Apoio à Educação Infantil · Prefeitura de Barra do Garças/MT', sub: 'Concurso Público nº 01/2026 · Instituto Selecon',
      dados: [["Vagas", "58 + cadastro reserva"], ["Salário", "R$ 2.100,00"], ["Jornada", "30h semanais"], ["Inscrições", "18/11/2026 a 07/01/2027"], ["Prova objetiva", "31/01/2027 (tarde)"], ["Etapas", "Prova objetiva"], ["Escolaridade", "Ensino médio completo"]],
      provas: [["Língua Portuguesa", 10, "1"], ["Raciocínio Lógico e Matemático", 10, "1"], ["História de Barra do Garças/MT", 5, "1"], ["Legislação", 5, "1"], ["Conhecimentos Específicos", 20, "2"]],
      nota: '50 questões de 4 alternativas (70 pontos) · mínimo de 35 pontos, sem zerar básicos nem específicos',
      especificos: ["Infância, criança, cuidar e educar", "LDB: educação infantil (arts. 29 a 31)", "DCNEI (Res. CNE/CEB nº 5/2009)", "Desenvolvimento de 0 a 5 anos", "O brincar e as interações", "Rotinas de cuidado", "Higienização e desinfecção", "Alimentação escolar e boas práticas", "Segurança e prevenção de acidentes", "Primeiros socorros", "Observação e registro", "Relacionamento: professor, equipe e famílias", "Acolhimento e adaptação", "Inclusão de crianças com deficiência", "ECA: direitos e proteção contra violência", "Ética, sigilo e postura", "Atribuições do cargo"],
      amostra: 'amostras/amostra-apoio-educacao-infantil-barra-do-garcas.pdf', acesso: 'até 31/01/2027, dia da prova'
    }, {
      slug: 'apoio-inclusao-escolar-barra-do-garcas-mt', ic: '🤝', cargo: 'Profissional de Apoio à Inclusão Escolar', orgao: 'Prefeitura de Barra do Garças/MT', banca: 'Instituto Selecon', prova: '31/01/2027', salario: 'R$ 2.800,00', selo: 'Inscrições até 07/01/2027', cor: 'a0', titulo: 'Profissional de Apoio à Inclusão Escolar · Prefeitura de Barra do Garças/MT', sub: 'Concurso Público nº 01/2026 · Instituto Selecon',
      dados: [["Vagas", "75 + cadastro reserva"], ["Salário", "R$ 2.800,00"], ["Jornada", "40h semanais"], ["Inscrições", "18/11/2026 a 07/01/2027"], ["Prova objetiva", "31/01/2027 (tarde)"], ["Etapas", "Prova objetiva"], ["Escolaridade", "Ensino médio completo"]],
      provas: [["Língua Portuguesa", 10, "1"], ["Raciocínio Lógico e Matemático", 10, "1"], ["História de Barra do Garças/MT", 5, "1"], ["Legislação", 5, "1"], ["Conhecimentos Específicos", 20, "2"]],
      nota: '50 questões de 4 alternativas (70 pontos) · mínimo de 35 pontos, sem zerar básicos nem específicos',
      especificos: ["Fundamentos e marcos da inclusão", "Convenção da ONU (Decreto 6.949/2009)", "LBI: conceitos, educação e apoio escolar", "PNEEPEI (2008)", "Decreto 7.611/2011 → Decreto 12.686/2025", "Lei 12.764/2012 (TEA)", "LDB: educação especial (arts. 58 a 60)", "Público da educação especial", "Acessibilidade, TA e CAA", "Alimentação, higiene e locomoção", "Prevenção de acidentes e primeiros socorros", "Trabalho colaborativo", "Mediação de interações e participação", "Relacionamento com as famílias", "ECA: direitos e proteção contra violência", "Ética, sigilo e dignidade", "Limites de atuação"],
      amostra: 'amostras/amostra-apoio-inclusao-escolar-barra-do-garcas.pdf', acesso: 'até 31/01/2027, dia da prova'
    }, {
      slug: 'pe1-pedagogia-aparecida-de-goiania-go', ic: '🎓', cargo: 'Profissional da Educação I (PE-I) · Pedagogia', orgao: 'Prefeitura de Aparecida de Goiânia/GO', banca: 'Instituto Verbena/UFG', prova: '31/01/2027', salario: 'R$ 4.508,28', selo: 'Inscrições prorrogadas até 15/12/2026', cor: 'a0', titulo: 'PE-I Pedagogia · Prefeitura de Aparecida de Goiânia/GO', sub: 'Concurso Público da Educação · Edital nº 01/2026 · Instituto Verbena/UFG',
      dados: [['Vagas', '1.056 imediatas + cadastro reserva'], ['Salário', 'R$ 4.508,28'], ['Jornada', '30h semanais'], ['Inscrições', '09/11 a 15/12/2026 (prorrogadas)'], ['Prova objetiva e redação', '31/01/2027 (tarde)'], ['Etapas', 'Objetiva + redação + títulos']],
      provas: [['Língua Portuguesa', 10, '3'], ['Raciocínio Lógico-Matemático', 5, '1'], ['Realidade de Goiás e de Aparecida de Goiânia', 5, '1'], ['Conhecimentos Específicos', 30, '2']],
      nota: '50 questões de 4 alternativas (100 pontos) · mínimo de 50 pontos na objetiva · redação dissertativo-argumentativa de 100 pontos (mínimo de 50) · nota final: 45% objetiva, 45% redação e 10% títulos',
      especificos: ['Constituição Federal de 1988: princípios, fins e garantias do direito à educação', 'LDB (Lei nº 9.394/1996): Títulos IV e V', 'Estatuto da Criança e do Adolescente (Lei nº 8.069/1990)', 'Plano Nacional de Educação (Lei nº 15.388/2026)', 'BNCC: etapas, competências e ensino nas áreas do conhecimento', 'Sociedade, cultura e educação; aprendizagem, desenvolvimento e tendências pedagógicas', 'Currículo, planejamento educacional e Projeto Político-Pedagógico', 'Educação inclusiva, LBI e relações étnico-raciais e indígenas', 'Alfabetização, letramento e avaliação da aprendizagem', 'Prática pedagógica e formação docente', 'Tecnologias educacionais e recursos didáticos', 'Lei Orgânica de Aparecida de Goiânia: Educação e Servidores Públicos'],
      amostra: 'amostras/amostra-pe1-pedagogia-aparecida.pdf', acesso: 'até 31/01/2027, dia da prova'
    }, {
      slug: 'auxiliar-secretaria-aparecida-de-goiania-go', ic: '🗂️', cargo: 'Auxiliar de Secretaria', orgao: 'Prefeitura de Aparecida de Goiânia/GO', banca: 'Instituto Verbena/UFG', prova: '31/01/2027', salario: 'R$ 2.825,11', selo: 'Inscrições prorrogadas até 15/12/2026', cor: 'a1', titulo: 'Auxiliar de Secretaria · Prefeitura de Aparecida de Goiânia/GO', sub: 'Concurso Público da Educação · Edital nº 01/2026 · Instituto Verbena/UFG',
      dados: [['Vagas', '121 imediatas + cadastro reserva'], ['Salário', 'R$ 2.825,11'], ['Jornada', '30h semanais'], ['Inscrições', '09/11 a 15/12/2026 (prorrogadas)'], ['Prova objetiva', '31/01/2027 (manhã)'], ['Etapas', 'Prova objetiva'], ['Escolaridade', 'Nível médio + curso de informática básica']],
      provas: [['Língua Portuguesa', 10, '4'], ['Raciocínio Lógico-Matemático', 3, '2'], ['Realidade de Goiás e de Aparecida de Goiânia', 2, '2'], ['Conhecimentos Específicos', 25, '2']],
      nota: '40 questões de 4 alternativas (100 pontos) · mínimo de 50 pontos na objetiva',
      especificos: ['Ética no serviço público', 'Constituição Federal de 1988', 'LDB (Lei nº 9.394/1996)', 'ECA: direito à educação', 'Atendimento em escolas', 'Comunicação e relações interpessoais', 'Rotinas de secretaria escolar', 'Protocolo e arquivologia', 'Documentos escolares', 'Lei de Acesso à Informação (Lei nº 12.527/2011)', 'Lei Geral de Proteção de Dados (Lei nº 13.709/2018)', 'Redação oficial', 'Informática na rotina administrativa'],
      amostra: 'amostras/amostra-auxiliar-secretaria-aparecida.pdf', acesso: 'até 31/01/2027, dia da prova'
    }, {
      slug: 'agente-educativo-aparecida-de-goiania-go', ic: '🧸', cargo: 'Agente Educativo', orgao: 'Prefeitura de Aparecida de Goiânia/GO', banca: 'Instituto Verbena/UFG', prova: '31/01/2027', salario: 'R$ 3.070,76', selo: 'Inscrições prorrogadas até 15/12/2026', cor: 'a2', titulo: 'Agente Educativo · Prefeitura de Aparecida de Goiânia/GO', sub: 'Concurso Público da Educação · Edital nº 01/2026 · Instituto Verbena/UFG',
      dados: [['Vagas', '1.663 imediatas + cadastro reserva'], ['Salário', 'R$ 3.070,76'], ['Jornada', '30h semanais'], ['Inscrições', '09/11 a 15/12/2026 (prorrogadas)'], ['Prova objetiva', '31/01/2027 (manhã)'], ['Etapas', 'Prova objetiva'], ['Escolaridade', 'Ensino médio completo (requisito alterado pelo Edital Complementar nº 02/2026)']],
      provas: [['Língua Portuguesa', 10, '4'], ['Raciocínio Lógico-Matemático', 3, '2'], ['Realidade de Goiás e de Aparecida de Goiânia', 2, '2'], ['Conhecimentos Específicos', 25, '2']],
      nota: '40 questões de 4 alternativas (100 pontos) · mínimo de 50 pontos na objetiva',
      especificos: ['Ética, sigilo e Administração Pública', 'LDB e ECA', 'Desenvolvimento infantil e rotinas', 'Primeiros socorros e segurança', 'LBI e inclusão', 'Lei Orgânica de Aparecida de Goiânia'],
      amostra: 'amostras/amostra-agente-educativo-aparecida.pdf', acesso: 'até 31/01/2027, dia da prova'
    }, {
      slug: 'pe1-educacao-fisica-aparecida-de-goiania-go', ic: '⚽', cargo: 'Profissional da Educação I (PE-I) · Educação Física', orgao: 'Prefeitura de Aparecida de Goiânia/GO', banca: 'Instituto Verbena/UFG', prova: '31/01/2027', salario: 'R$ 4.508,28', selo: 'Inscrições prorrogadas até 15/12/2026', cor: 'a3', titulo: 'PE-I Educação Física · Prefeitura de Aparecida de Goiânia/GO', sub: 'Concurso Público da Educação · Edital nº 01/2026 · Instituto Verbena/UFG',
      dados: [['Vagas', '55 imediatas + cadastro reserva'], ['Salário', 'R$ 4.508,28'], ['Jornada', '30h semanais'], ['Inscrições', '09/11 a 15/12/2026 (prorrogadas)'], ['Prova objetiva e redação', '31/01/2027 (tarde)'], ['Etapas', 'Objetiva + redação + títulos'], ['Escolaridade', 'Licenciatura em Educação Física']],
      provas: [['Língua Portuguesa', 10, '3'], ['Raciocínio Lógico-Matemático', 5, '1'], ['Realidade de Goiás e de Aparecida de Goiânia', 5, '1'], ['Conhecimentos Específicos', 30, '2']],
      nota: '50 questões de 4 alternativas (100 pontos) · mínimo de 50 pontos na objetiva · redação dissertativo-argumentativa de 100 pontos (mínimo de 50) · nota final: 45% objetiva, 45% redação e 10% títulos',
      especificos: ['Conhecimentos na Área de Atuação · Educação Física (200 questões comentadas)'],
      amostra: 'amostras/amostra-pe1-educacao-fisica-aparecida.pdf', acesso: 'até 31/01/2027, dia da prova'
    }, {
      slug: 'pe1-historia-aparecida-de-goiania-go', ic: '🏺', cargo: 'Profissional da Educação I (PE-I) · História', orgao: 'Prefeitura de Aparecida de Goiânia/GO', banca: 'Instituto Verbena/UFG', prova: '31/01/2027', salario: 'R$ 4.508,28', selo: 'Inscrições prorrogadas até 15/12/2026', cor: 'a0', titulo: 'PE-I História · Prefeitura de Aparecida de Goiânia/GO', sub: 'Concurso Público da Educação · Edital nº 01/2026 · Instituto Verbena/UFG',
      dados: [['Vagas', '9 imediatas + cadastro reserva'], ['Salário', 'R$ 4.508,28'], ['Jornada', '30h semanais'], ['Inscrições', '09/11 a 15/12/2026 (prorrogadas)'], ['Prova objetiva e redação', '31/01/2027 (tarde)'], ['Etapas', 'Objetiva + redação + títulos'], ['Escolaridade', 'Licenciatura em História']],
      provas: [['Língua Portuguesa', 10, '3'], ['Raciocínio Lógico-Matemático', 5, '1'], ['Realidade de Goiás e de Aparecida de Goiânia', 5, '1'], ['Conhecimentos Específicos', 30, '2']],
      nota: '50 questões de 4 alternativas (100 pontos) · mínimo de 50 pontos na objetiva · redação dissertativo-argumentativa de 100 pontos (mínimo de 50) · nota final: 45% objetiva, 45% redação e 10% títulos',
      especificos: ['Conhecimentos na Área de Atuação · História (itens 1 a 7 do Anexo IV)'],
      amostra: 'amostras/amostra-pe1-historia-aparecida.pdf', acesso: 'até 31/01/2027, dia da prova'
    }, {
      slug: 'pe1-artes-aparecida-de-goiania-go', ic: '🎨', cargo: 'Profissional da Educação I (PE-I) · Artes', orgao: 'Prefeitura de Aparecida de Goiânia/GO', banca: 'Instituto Verbena/UFG', prova: '31/01/2027', salario: 'R$ 4.508,28', selo: 'Inscrições prorrogadas até 15/12/2026', cor: 'a1', titulo: 'PE-I Artes · Prefeitura de Aparecida de Goiânia/GO', sub: 'Concurso Público da Educação · Edital nº 01/2026 · Instituto Verbena/UFG',
      dados: [['Vagas', '6 imediatas + cadastro reserva'], ['Salário', 'R$ 4.508,28'], ['Jornada', '30h semanais'], ['Inscrições', '09/11 a 15/12/2026 (prorrogadas)'], ['Prova objetiva e redação', '31/01/2027 (tarde)'], ['Etapas', 'Objetiva + redação + títulos'], ['Escolaridade', 'Licenciatura em Artes Cênicas ou Visuais']],
      provas: [['Língua Portuguesa', 10, '3'], ['Raciocínio Lógico-Matemático', 5, '1'], ['Realidade de Goiás e de Aparecida de Goiânia', 5, '1'], ['Conhecimentos Específicos', 30, '2']],
      nota: '50 questões de 4 alternativas (100 pontos) · mínimo de 50 pontos na objetiva · redação dissertativo-argumentativa de 100 pontos (mínimo de 50) · nota final: 45% objetiva, 45% redação e 10% títulos',
      especificos: ['Legislação e políticas', 'História da arte e linguagens', 'Diversidade e patrimônio', 'Arte e tecnologia', 'Criação e projetos', 'Educação inclusiva'],
      amostra: 'amostras/amostra-pe1-artes-aparecida.pdf', acesso: 'até 31/01/2027, dia da prova'
    }] },
  enfermagem: { turma: 'Turma Área de Enfermagem', kicker: 'TURMA ÁREA DE ENFERMAGEM', publico: 'Preparação para concursos e seletivos da área de enfermagem: Técnico de Enfermagem, Auxiliar de Enfermagem, Enfermeiro e especialidades.',
    cargos: [
      ['🩺', 'Nível técnico', [['Técnico de Enfermagem', 1, 'enfermagem-tecnico'], ['Auxiliar de Enfermagem', 1, 'enfermagem-tecnico', 'Categoria auxiliar']]],
      ['🏥', 'Nível superior', [['Enfermeiro', 1, 'enfermagem-enfermeiro'], ['Enfermeiro da Estratégia Saúde da Família', 0], ['Enfermeiro Plantonista', 0]]]
    ], estilo: 'no estilo das bancas de concursos da área de saúde', autor: 'Aprovado na Polícia Penal e na Polícia Civil',
    preco: '49,99', assin: true, area: 'enfermagem',
    basica: [['📝', 'Língua Portuguesa', 'interpretação, gramática e redação oficial'], ['🔢', 'Matemática e Raciocínio Lógico', 'razão, porcentagem, regra de três e lógica'], ['💻', 'Informática', 'hardware, Windows, Word, Excel, internet e segurança']],
    vazio: { t: 'Os cursos entram aqui conforme os editais saem', d: 'Cada concurso ou seletivo da enfermagem ganha um curso próprio, montado pelo edital: aula completa de enfermagem com a lei no texto, questões reais e inéditas comentadas no estilo da banca, flashcards e simulado. Tem um edital em vista? Mande no WhatsApp que o curso dele entra na fila.',
      base: ['Fundamentos e técnicas de enfermagem', 'Processo de enfermagem e SAE', 'Biossegurança, NR 32 e controle de infecção', 'Cálculo de medicação e gotejamento', 'Imunização e calendário vacinal', 'Saúde da mulher, da criança e do idoso', 'Urgência e emergência', 'Saúde mental', 'Atenção básica e Estratégia Saúde da Família', 'Vigilância epidemiológica e doenças de notificação', 'SUS: CF/88 e Leis 8.080 e 8.142', 'Lei do exercício profissional e Código de Ética de Enfermagem'] },
    destaques: [{
      slug: 'tecnico-enfermagem-rio-branco-mt', trilha: 'enfermagem-tecnico', ic: '🩺', cargo: 'Técnico de Enfermagem', orgao: 'Prefeitura de Rio Branco/MT', banca: 'CEIBTEC', prova: '14/02/2027', salario: 'R$ 1.841,62', selo: 'Inscrições até 20/01/2027', cor: 'a0', titulo: 'Técnico de Enfermagem · Prefeitura de Rio Branco/MT', sub: 'Concurso Público nº 001/2026 · Prefeitura e Câmara de Rio Branco/MT · CEIBTEC · edital publicado em 26/11/2026, dados do texto consolidado após a 2ª retificação (07/12/2026)',
      dados: [['Vagas', '5 + cadastro reserva'], ['Salário', 'R$ 1.841,62'], ['Jornada', '40h semanais'], ['Inscrições', '16/12/2026 a 20/01/2027'], ['Prova objetiva', '14/02/2027, 8h às 11h (MT)'], ['Etapas', 'Prova objetiva']],
      provas: [['Conhecimentos Específicos', 15, '2,0'], ['Língua Portuguesa', 8, '2,0'], ['Conhecimentos Gerais', 7, '2,0']],
      nota: '30 questões de 5 alternativas (60 pontos) · elimina com menos de 20 pontos, menos de 50% em Específicos ou menos de 8 acertos em Específicos',
      especificos: ['Lei nº 7.498/1986, Decreto nº 94.406/1987 e Código de Ética dos Profissionais de Enfermagem', 'SUS e atenção primária à saúde', 'Processo de trabalho e registros de enfermagem', 'Procedimentos básicos: sinais vitais, curativos e administração de medicamentos', 'Imunização e rede de frio', 'Saúde da criança, da mulher, do adulto e do idoso', 'Doenças transmissíveis e crônicas', 'Urgência, emergência e primeiros socorros', 'Biossegurança e segurança do paciente'], preco: 'Consulte no WhatsApp', acesso: 'até o dia da prova'
    }, {
      slug: 'enfermeiro-rio-branco-mt', trilha: 'enfermagem-enfermeiro', ic: '🏥', cargo: 'Enfermeiro', orgao: 'Prefeitura de Rio Branco/MT', banca: 'CEIBTEC', prova: '14/02/2027', salario: 'R$ 4.822,32', selo: 'Inscrições até 20/01/2027', cor: 'a1', titulo: 'Enfermeiro · Prefeitura de Rio Branco/MT', sub: 'Concurso Público nº 001/2026 · Prefeitura e Câmara de Rio Branco/MT · CEIBTEC · edital publicado em 26/11/2026, dados do texto consolidado após a 2ª retificação (07/12/2026)',
      dados: [['Vagas', '2 + cadastro reserva'], ['Salário', 'R$ 4.822,32'], ['Jornada', '40h semanais'], ['Inscrições', '16/12/2026 a 20/01/2027'], ['Prova objetiva e redação', '14/02/2027, 13h30 às 18h (MT)'], ['Etapas', 'Objetiva + redação + títulos']],
      provas: [['Conhecimentos Específicos', 30, '1,2'], ['Língua Portuguesa', 10, '1,2'], ['Conhecimentos Gerais', 10, '1,2']],
      nota: '50 questões de 5 alternativas (60 pontos) + redação dissertativo-argumentativa (20 pontos, mínimo de 10) + títulos (até 10 pontos) · elimina com menos de 20 pontos na objetiva, menos de 50% em Específicos ou menos de 15 acertos em Específicos',
      especificos: ['Legislação e ética de enfermagem', 'SUS, atenção primária e redes de atenção', 'Processo de enfermagem e registros', 'Gestão de equipe e educação permanente', 'Saúde nos ciclos de vida', 'Imunização e vigilância epidemiológica', 'Condições crônicas', 'Urgência e emergência', 'Medicamentos e feridas', 'Prevenção e controle de infecções'], preco: 'Consulte no WhatsApp', acesso: 'até o dia da prova'
    }] },
  medicina: { turma: 'Turma Área Médica', kicker: 'TURMA ÁREA MÉDICA', publico: 'Preparação para concursos e seletivos da área médica: Médico de Atenção Básica e Saúde da Família, Clínico Geral, Plantonista e especialidades.',
    cargos: [
      ['🩺', 'Atenção Primária', [['Médico de Atenção Básica · ESF', 1, 'medicina-atencao-basica'], ['Médico Clínico Geral', 1, 'medicina-clinico-geral']]],
      ['🏥', 'Hospital e especialidades', [['Médico Plantonista', 0], ['Médico Pediatra', 0], ['Médico Ginecologista e Obstetra', 0], ['Médico Psiquiatra', 0]]]
    ], estilo: 'no estilo das bancas de concursos da área médica', autor: 'Aprovado na Polícia Penal e na Polícia Civil',
    preco: '49,99', assin: true, area: 'medicina',
    basica: [['📝', 'Língua Portuguesa', 'interpretação, gramática e redação oficial'], ['🔢', 'Matemática e Raciocínio Lógico', 'razão, porcentagem, regra de três e lógica'], ['💻', 'Informática', 'hardware, Windows, Word, Excel, internet e segurança']],
    vazio: { t: 'Os cursos entram aqui conforme os editais saem', d: 'Cada concurso ou seletivo da área médica ganha um curso próprio, montado pelo edital: aula completa com a lei no texto, questões reais e inéditas comentadas no estilo da banca, flashcards e simulado. Tem um edital em vista? Mande no WhatsApp que o curso dele entra na fila.',
      base: ['SUS: CF/88, Leis 8.080 e 8.142 e Decreto 7.508', 'Política Nacional de Atenção Básica e ESF', 'Vigilância em saúde e doenças de notificação', 'Epidemiologia e indicadores de saúde', 'Hipertensão, diabetes e risco cardiovascular', 'Doenças respiratórias: asma, DPOC e tuberculose', 'Doenças infecciosas: hanseníase, arboviroses e IST', 'Saúde da mulher, pré-natal e rastreamentos', 'Saúde da criança e imunização', 'Saúde mental na atenção primária', 'Urgência e emergência', 'Código de Ética Médica'] },
    concursos: [{ id: 'lucas-do-rio-verde-2026', ic: '🌾', nome: 'Lucas do Rio Verde/MT', titulo: 'Concurso Público · Edital nº 01/2026', banca: 'Instituto Selecon', prova: '14/02/2027', selo: 'Inscrições de 16/12/2026 a 20/01/2027', cor: 'a0', cargos: ['medico-familia-lucas-do-rio-verde-mt'] },
      { id: 'barra-do-garcas-2026', ic: '🏞️', nome: 'Barra do Garças/MT', titulo: 'Concurso da Saúde · Edital nº 002/2026', banca: 'Instituto Selecon', prova: '31/01/2027', selo: 'Inscrições até 07/01/2027', cor: 'a1', cargos: ['medico-esf-barra-do-garcas-mt'] }],
    destaques: [{
      slug: 'medico-familia-lucas-do-rio-verde-mt', trilha: 'medicina-mfc-lucas-do-rio-verde-mt', ic: '🩺', cargo: 'Médico Especialista em Medicina de Família e Comunidade', orgao: 'Prefeitura de Lucas do Rio Verde/MT', banca: 'Instituto Selecon', prova: '14/02/2027', salario: 'R$ 22.671,56', selo: 'Inscrições de 16/12/2026 a 20/01/2027', cor: 'a0', titulo: 'Médico de Família e Comunidade · Prefeitura de Lucas do Rio Verde/MT', sub: 'Concurso Público · Edital nº 01/2026 · Prefeitura de Lucas do Rio Verde/MT · Instituto Selecon',
      dados: [['Vagas', 'Cadastro reserva'], ['Salário', 'R$ 22.671,56'], ['Jornada', '40h semanais'], ['Inscrições', '16/12/2026 a 20/01/2027'], ['Prova objetiva', '14/02/2027'], ['Etapas', 'Prova objetiva + títulos'], ['Requisito', 'Residência em MFC e CRM']],
      provas: [['Conhecimentos Específicos', 25, '2,0'], ['Língua Portuguesa', 10, '2,0'], ['Noções de Legislação Aplicada à Administração Pública', 5, '2,0']],
      nota: '40 questões de 4 alternativas (80 pontos) · habilitado com no mínimo 50% do total de pontos · depois, avaliação de títulos',
      especificos: ['Atributos da APS, método clínico centrado na pessoa e abordagem familiar', 'PNAB (Portaria nº 2.436/2017), ESF, territorialização e coordenação do cuidado', 'Prevenção clínica, rastreamentos e prevenção quaternária', 'Saúde da criança e do adolescente: puericultura, desenvolvimento e imunizações', 'Saúde da mulher: pré-natal, puerpério, planejamento reprodutivo e rastreamento oncológico', 'Saúde do adulto: HAS, DM, dislipidemia, obesidade, tabagismo e multimorbidade', 'Saúde da pessoa idosa: avaliação funcional, fragilidade e polifarmácia', 'Saúde mental: depressão, ansiedade, álcool e outras drogas', 'TB, hanseníase, IST, HIV, sífilis, hepatites virais, arboviroses e leishmanioses', 'Queixas comuns na APS e urgências; suporte básico e avançado de vida', 'Uso racional de medicamentos e antibioticoterapia', 'Vigilância, notificação compulsória, atestados e documentos médicos', 'Visita domiciliar e cuidados paliativos', 'SUS: princípios, financiamento e Redes de Atenção (Leis 8.080 e 8.142)', 'Código de Ética Médica'], preco: 'R$ 49,99', acesso: 'até 14/02/2027, dia da prova'
    }, {
      slug: 'medico-esf-barra-do-garcas-mt', trilha: 'medicina-esf-barra-do-garcas-mt', ic: '🏥', cargo: 'Médico Clínico Geral · Estratégia Saúde da Família (ESF)', orgao: 'Prefeitura de Barra do Garças/MT', banca: 'Instituto Selecon', prova: '31/01/2027', salario: 'R$ 13.800,00', selo: 'Inscrições até 07/01/2027', cor: 'a1', titulo: 'Médico da ESF · Prefeitura de Barra do Garças/MT', sub: 'Concurso Público da Saúde · Edital nº 002/2026 · Prefeitura de Barra do Garças/MT · Instituto Selecon',
      dados: [['Vagas', '6 imediatas + cadastro reserva'], ['Salário', 'R$ 13.800,00'], ['Jornada', '40h semanais'], ['Inscrições', '18/11/2026 a 07/01/2027'], ['Prova objetiva e redação', '31/01/2027 (manhã)'], ['Etapas', 'Objetiva + redação'], ['Requisito', 'Graduação em Medicina e CRM']],
      provas: [['Conhecimentos Específicos', 10, '2,0'], ['Língua Portuguesa', 10, '1,0'], ['Raciocínio Lógico e Matemático', 10, '1,0'], ['História de Barra do Garças/MT', 5, '1,0'], ['Legislação', 5, '1,0']],
      nota: '40 questões de 4 alternativas (50 pontos) · mínimo de 50% do total, sem zerar básicos nem específicos · redação dissertativo-argumentativa de 15 a 30 linhas (0 a 10, mínimo 6)',
      especificos: ['Processo de trabalho na Atenção Básica: acolhimento, vínculo, clínica ampliada e Política Nacional de Humanização', 'PNAB (Portaria nº 2.436/2017) e sistema de informação da atenção básica', 'Epidemiologia, vigilância, indicadores e doenças de notificação compulsória', 'Doenças por agentes biológicos, ambientais, físicos e químicos', 'Psiquiatria, geriatria, pediatria e hemoterapia', 'Emergências médicas, trauma, queimaduras e intoxicações exógenas', 'Atenção domiciliar: visitas, feridas, controle da dor e internação domiciliar', 'Propedêutica, nutrição, antibióticos, quimioterápicos e corticoides', 'Clínica: digestivo, cardiovascular, hematologia, renal e respiratório', 'Trabalho em equipe, humanização e Código de Ética Médica', 'Legislação: CF/88 (arts. 37, 39 a 41 e 196 a 200), LC 03/1991, LC 350/2023, LC 428/2026 e Leis 8.080 e 8.142', 'História de Barra do Garças: povoamento, Bororo e Xavante, Araguaia e Garças, garimpo e Grande Barra'], preco: 'R$ 49,99', acesso: 'até 31/01/2027, dia da prova'
    }] }
}[PLAT];
let CURSO = MARCA.curso || null;
// plataformas de assinatura que também vendem curso por concurso (ex.: Área Médica): a aba "Material por concurso" vira a vitrine de cursos, igual à Turma Pedagogia
// assinatura fora da vitrine pública: só abre pelo link direto (?aba=assinatura), enviado ao assinante
const LINK_ASSIN = new URLSearchParams(location.search).get('aba') === 'assinatura';
const CURSO_ASSIN = MARCA.assin && ((MARCA.concursos || []).length || (MARCA.destaques || []).length) ? { preco: 'R$ ' + (MARCA.preco || '49,99'), acesso: 'até o dia da prova' } : null;
const modoCurso = on => { if (CURSO_ASSIN) CURSO = on ? CURSO_ASSIN : null };
// aluno logado em curso de concurso (trilha com acesso_ate) dentro de plataforma de assinatura
const ehCurso = () => { try { return !!(CURSO || (Aluno.trilha && Aluno.trilha.acesso_ate)) } catch (e) { return !!CURSO } };
// Plataformas organizadas por aula (ex.: Área Administrativa): troca "Semana" por "Aula" só no texto exibido
let trocaAtiva = false;
function ativaTroca() {
  if (trocaAtiva) return; trocaAtiva = true;
  // curso por concurso: organizado por disciplina em módulos (teoria completa e questões); plataformas por aula mantêm "Aula"
  const TROCA = MARCA.unidade ? [[/Simulados? semana(l|is)/g, 'Simulado'], [/\bSEMANAS?\b/g, m => m.length > 6 ? 'AULAS' : 'AULA'], [/\bSemanas\b/g, 'Aulas'], [/\bSemana\b/g, 'Aula'], [/\bsemanas\b/g, 'aulas'], [/\bsemana\b/g, 'aula'], [/\bsemanal\b/g, 'da aula'], [/por aula, com simulado no fim/g, 'aula por aula']]
    : [[/Simulados? semana(l|is)/g, 'Simulado'], [/Sua semana de estudos/g, 'Seu curso'], [/Estude esta semana/g, 'Continue daqui'], [/desta semana/g, 'deste módulo'], [/esta semana/g, 'este módulo'], [/da semana/g, 'do módulo'], [/a semana correspondente/g, 'o módulo correspondente'], [/Próximas semanas/g, 'Próximos módulos'], [/semanas concluídas/g, 'módulos concluídos'], [/Semana (\d+) concluída/g, 'Módulo $1 concluído'], [/semana(s?) anterior/g, 'módulo$1 anterior'],
      [/\bSEMANAS\b/g, 'MÓDULOS'], [/\bSEMANA\b/g, 'MÓDULO'], [/\bSemanas\b/g, 'Módulos'], [/\bSemana\b/g, 'Módulo'], [/\bsemanas\b/g, 'módulos'], [/\bsemana\b/g, 'módulo']];
  const troca = n => { if (MARCA.assin && !CURSO && !ehCurso()) return; let t = n.nodeValue; if (!/semana/i.test(t)) return; TROCA.forEach(([r, v]) => t = t.replace(r, v)); if (t !== n.nodeValue) n.nodeValue = t };
  const varre = el => { if (el.nodeType === 3) return troca(el); const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) troca(n) };
  new MutationObserver(ms => ms.forEach(m => m.type === 'characterData' ? troca(m.target) : m.addedNodes.forEach(varre))).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  if (document.body) varre(document.body); else document.addEventListener('DOMContentLoaded', () => varre(document.body));
}
if (MARCA.unidade) ativaTroca();
// curso por concurso dentro de plataforma semanal (trilha com acesso_ate): organizado por aula
const porAula = () => { try { return !!(MARCA.unidade || (Aluno.trilha && Aluno.trilha.acesso_ate)) } catch (e) { return !!MARCA.unidade } };
const PRECO = 'R$ ' + (MARCA.preco || '49,90');
const NA_ASSIN = CURSO ? 'No curso completo' : 'Na assinatura';

// ---------- AMOSTRA GRÁTIS (visitante sem cadastro) ----------
const WA_DEMO = 'https://wa.me/5565996818656?text=' + encodeURIComponent(`Oi Haroldo! Vi a amostra grátis da ${MARCA.turma} e quero ${CURSO ? 'comprar o curso' : 'assinar'}.`);
const Demo = {
  ativo: false, itens: null, abertas: { 1: true },
  ctx: { d: { feitos: new Set() } },
  async abrir() {
    if (usuario) return;
    this.ativo = true;
    document.body.classList.remove('login');
    $('auth').classList.add('hidden'); $('app').classList.remove('hidden');
    $('hello').textContent = 'Amostra grátis'; $('ttl').textContent = 'Conheça a Turma';
    $('bPainel').classList.add('hidden'); $('bSair').textContent = 'Entrar';
    $('nav').classList.add('hidden'); $('prog').classList.add('hidden');
    window.scrollTo(0, 0);
    const c = $('conteudo');
    if (!this.itens) {
      c.innerHTML = '<div class="spin">Carregando…</div>';
      const { data, error } = await sb.from('materiais').select('id,semana_id,dia,disciplina,categoria,titulo,ordem,storage_path').eq('amostra', true).eq('amostra_plataforma', PLAT);
      if (error) { c.innerHTML = '<div class="empty"><p>Não foi possível carregar a amostra. Verifique sua internet e tente de novo.</p></div>'; return }
      this.itens = data || [];
      if (MARCA.cargos) { const r = await sb.rpc('amostra_trilhas', { plat: PLAT }); this.trilhas = r.data || [] }
    }
    if ((CURSO || MARCA.assin) && !this._q) { this._q = 1; const sp = new URLSearchParams(location.search), q = sp.get('curso'); if (q && (MARCA.destaques || []).some(d => d.slug === q)) { this.curso = q; this.aba = 'concurso'; const k = this.concDe(q); if (k) this.conc = k.id } const qc = sp.get('concurso'); if (qc && (MARCA.concursos || []).some(k => k.id === qc)) this.conc = qc; if (sp.get('aba') === 'concurso') this.aba = 'concurso'; if (sp.get('aba') === 'assinatura') this.aba = 'assin' }
    if (this.ativo) this.cargo ? this.renderCargo() : this.render();
  },
  areaDe(sl, nome) { let r = null; (MARCA.cargos || []).forEach(([ic, area, cs], k) => cs.forEach(c => { if (c[2] === sl && (!r || c[0] === nome)) r = { ic, area: c[3] || area, k, st: c[1] } })); return r || { ic: '📚', area: '', k: 0, st: 1 } },
  ligarItens(c) {
    c.querySelectorAll('[data-aula]').forEach(b => b.onclick = () => Aula.abrir(b.dataset.aula, b.dataset.t, b.dataset.n));
    c.querySelectorAll('[data-jogo]').forEach(b => b.onclick = () => b.dataset.jogo === 'flashcards' ? Flash.abrir(b.dataset.sem, b.dataset.mat) : b.dataset.jogo === 'simulado' ? Prova.abrir(b.dataset.mat) : Quiz.abrir(b.dataset.sem, b.dataset.mat, false));
    c.querySelectorAll('[data-cargo]').forEach(b => b.onclick = () => { this.cargo = b.dataset.cargo; this.cargoNome = b.dataset.cn; this.renderCargo() });
  },
  comoFunciona() {
    const passos = [
      CURSO ? ['Compre o curso e entre', 'Pagamento único no Pix, sem mensalidade. Você cria sua conta e o acesso ao curso é liberado no mesmo dia, até a data definida para o seu curso, no celular e no computador.'] : ['Assine e entre', `${PRECO} por mês no Pix. Você cria sua conta e o acesso é liberado no mesmo dia, no celular e no computador.`],
      ...(CURSO && !MARCA.unidade ? [
      ['Escolha a disciplina', 'O curso é organizado pelas disciplinas do edital do seu cargo, tudo liberado desde o primeiro dia.'],
      ['Em cada disciplina, 4 itens', 'Teoria completa em PDF, questões comentadas (reais da banca e inéditas no estilo dela), mapas mentais e flashcards.']] : MARCA.unidade ? [
      ['O curso inteiro liberado, aula por aula', 'Todas as aulas ficam abertas desde o primeiro dia, na ordem do conteúdo programático do edital. Você vai da Aula 1 em diante, no seu ritmo.'],
      ['Estude cada aula em 3 passos', 'Leia a Aula Completa (com o mapa mental), resolva as questões comentadas e revise com os flashcards.']] : [
      ['Monte seu cronograma', 'Diga quais dias e quantas horas você tem. A plataforma encaixa as etapas na sua rotina e mostra o que estudar hoje.'],
      ['Uma semana nova por vez', 'Toda semana chega um pacote: 5 etapas de cerca de 4h, com 2 disciplinas cada, e um simulado para fechar.'],
      ['Estude cada etapa em 3 passos', 'Revise os flashcards do dia anterior, leia a Aula Completa e resolva as questões comentadas.'],
      ]),
      ['Acompanhe sua evolução', 'Marque o que concluiu, refaça o que errou no Caderno de erros e veja quanto do edital já estudou.']
    ];
    const cont = [
      ['📘', 'Aula Completa', 'Teoria completa, sem resumão. Quando cita um artigo de lei, o texto vem ali mesmo. Tem esquemas visuais e mapa mental no fim. Leia na tela ou baixe em PDF.'],
      ['✍️', 'Questões comentadas', `Questões ${MARCA.estilo}. O comentário é uma mini aula: por que a certa está certa, por que cada errada está errada e qual é a armadilha.`],
      ['🃏', 'Flashcards', 'Um ponto por card, tirado da aula. Cada card volta em 1, 3, 7, 15 e 30 dias, para você não esquecer.'],
      ...(CURSO ? [['🧠', 'Mapas mentais', 'Um conjunto por disciplina, com os assuntos da teoria, as palavras-chave e as pegadinhas de prova.']] : [['🏆', 'Simulado semanal', 'Questões das disciplinas da semana, com tempo de prova e resultado por disciplina.'],
      ['📋', 'Edital do seu concurso', 'Mande o edital da sua prova e o Haroldo organiza as aulas na ordem do conteúdo programático.']])
    ];
    return `<div class="sec" id="comoF">${CURSO ? 'Como funciona o curso' : 'Como funciona a Turma'}</div>
      <div class="cf"><div class="tls">${passos.map(([t, d], i) => `<div class="tl cfp"><div class="tl-n">${i + 1}</div><div class="tl-t"><b>${t}</b><span>${d}</span></div></div>`).join('')}</div></div>
      <div class="sec">Como é o conteúdo</div>
      <div class="cfc">${cont.map(([ic, t, d]) => `<div><span>${ic}</span><div><b>${t}</b><small>${d}</small></div></div>`).join('')}</div>`;
  },
  destaques() {
    const D = MARCA.destaques || [];
    if (!D.length) return '';
    return `<div class="sec">${CURSO ? 'Cursos disponíveis' : 'Concurso que estamos preparando'}</div>${D.map(d => `<div class="dq">
      <div class="dq-h"><span>${d.ic}</span><div><b>${esc(d.titulo)}</b><small>${esc(d.sub)}</small></div></div>
      <div class="dq-g">${d.dados.map(([k, v]) => `<div><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('')}</div>
      <table class="dq-t"><tr><th>Disciplina</th><th>Questões</th><th>Peso</th></tr>${d.provas.map(([n, q, v]) => `<tr><td>${esc(n)}</td><td>${q}</td><td>${v}</td></tr>`).join('')}</table>
      <small class="dq-n">${esc(d.nota)}</small>
      <details class="dq-d"><summary>Ver os conhecimentos específicos do edital</summary><ul>${d.especificos.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>
      <div class="dq-p"><div><small>Investimento</small><b>${esc(d.preco || CURSO?.preco || '')}</b><small>Pagamento único · acesso ${esc(d.acesso || CURSO?.acesso || '')}</small></div></div>
      <div class="dq-b">${d.amostra ? `<a class="btn" style="text-decoration:none;text-align:center" href="${esc(d.amostra)}" target="_blank" rel="noopener">👀 Ver amostra grátis (PDF)</a>` : (this.trilhas || []).some(t => t.slug === d.slug) ? `<button class="btn" data-cargo="${esc(d.slug)}" data-cn="${esc(d.titulo)}">👀 Ver amostra grátis</button>` : '<div class="dq-s" style="margin:0">📚 Amostra grátis em preparação: a primeira aula entra aqui em breve.</div>'}
        <a class="wa" href="https://wa.me/5565996818656?text=${encodeURIComponent(`Oi Haroldo! Quero comprar o curso ${d.titulo} da ${MARCA.turma}.`)}" target="_blank" rel="noopener">💬 Quero comprar este curso</a>
        <button class="btn sec2" data-assinar>Já comprei: criar minha conta</button></div>
    </div>`).join('')}`;
  },
  criativo(d) {
    return `<button class="cv ${d.cor || 'a0'}" data-curso="${esc(d.slug)}">
      <div class="cv-top"><span class="cv-marca">HAROLDO CONCURSO</span>${d.selo ? `<span class="cv-selo">${esc(d.selo)}</span>` : ''}</div>
      <div class="cv-ic">${d.ic}</div>
      <div class="cv-k">Curso completo · ${esc(d.banca)}</div>
      <div class="cv-cargo">${esc(d.cargo)}</div>
      <div class="cv-org"><span>📍</span>${esc(d.orgao)}</div>
      <div class="cv-chips"><span>📅 Prova ${esc(d.prova)}</span><span>💰 ${esc(d.salario)}</span>${/^R\$/.test(d.preco || CURSO?.preco || '') ? `<span>🛒 Curso: ${esc(d.preco || CURSO.preco)}</span>` : ''}</div>
      <div class="cv-go">Ver o curso e a amostra grátis ›</div></button>`;
  },
  concDe(slug) { return (MARCA.concursos || []).find(k => k.cargos.includes(slug)) },
  criativoAssin() {
    return `<button class="cv a2" data-aba="assin">
      <div class="cv-top"><span class="cv-marca">HAROLDO CONCURSO</span><span class="cv-selo">Assinatura mensal</span></div>
      <div class="cv-ic">📚</div>
      <div class="cv-k">${esc(MARCA.turma)} · todos os concursos da ${esc(MARCA.area)}</div>
      <div class="cv-cargo">Assinatura mensal</div>
      <div class="cv-chips"><span>💳 ${PRECO}/mês no Pix</span><span>📅 Conteúdo novo a cada 7 dias</span><span>📘 Teoria completa</span></div>
      <div class="cv-go">Clique aqui e teste grátis ›</div></button>`;
  },
  criativoConc(k) {
    const n = k.cargos.filter(sl => (MARCA.destaques || []).some(d => d.slug === sl)).length;
    return `<button class="cv ${k.cor || 'a0'}" data-conc="${esc(k.id)}">
      <div class="cv-top"><span class="cv-marca">HAROLDO CONCURSO</span>${k.selo ? `<span class="cv-selo">${esc(k.selo)}</span>` : ''}</div>
      <div class="cv-ic">${k.ic}</div>
      <div class="cv-k">${esc(k.titulo)} · ${esc(k.banca)}</div>
      <div class="cv-cargo">${esc(k.nome)}</div>
      <div class="cv-chips"><span>📅 Prova ${esc(k.prova)}</span><span>🎓 ${n} ${n === 1 ? 'cargo' : 'cargos'} com curso completo</span></div>
      <div class="cv-go">Clique aqui e veja os cursos deste concurso ›</div></button>`;
  },
  renderConcurso() {
    const c = $('conteudo'), k = (MARCA.concursos || []).find(x => x.id === this.conc);
    if (!k) { this.conc = null; return this.render() }
    const D = k.cargos.map(sl => (MARCA.destaques || []).find(d => d.slug === sl)).filter(Boolean);
    const link = location.origin + location.pathname + '?concurso=' + encodeURIComponent(k.id) + '#amostra';
    c.innerHTML = `<div class="demo curso">
      <button class="ce-volta cvv" id="ccVolta">‹ Todos os concursos</button>
      <div class="cvbig">${this.criativoConc(k)}</div>
      <div class="sec">Escolha o seu cargo</div>
      <div class="wd" style="margin:-4px 4px 10px">Toque no seu cargo para ver o edital, como é a prova e a amostra grátis do material.</div>
      <div class="cvgrid">${D.map(d => this.criativo(d)).join('')}</div>
      <div class="dq" style="margin-top:14px"><div class="dq-b" style="margin-top:0"><button class="btn sec2" id="ccLink">🔗 Copiar link deste concurso</button><button class="btn sec2" data-assinar>Já comprei: criar minha conta</button></div></div>
      ${this.comoFunciona()}</div>`;
    $('ccVolta').onclick = () => { this.conc = null; history.replaceState(null, '', location.pathname + '#amostra'); this.render(); window.scrollTo(0, 0) };
    $('ccLink').onclick = () => { navigator.clipboard?.writeText(link).then(() => toast('Link do concurso copiado'), () => toast(link)) };
    c.querySelectorAll('[data-curso]').forEach(b => b.onclick = () => { this.curso = b.dataset.curso; this.render(); window.scrollTo(0, 0) });
    this.ligarItens(c);
  },
  renderVitrine() {
    const c = $('conteudo'), D = MARCA.destaques || [];
    const T = this.trilhas || [], amo = [], breve = [];
    if (!CURSO_ASSIN) (MARCA.cargos || []).forEach(([ic, area, cs], k) => cs.forEach(([n, st, sl]) => { const t = sl && T.find(x => x.slug === sl); if (t && !D.some(d => d.slug === sl)) amo.push({ t, n, ic, area, k }); else if (!D.some(d => d.slug === sl)) breve.push(n) }));
    const num = t => [t.n_aulas ? t.n_aulas + ' aulas' : '', t.n_questoes ? t.n_questoes + ' questões' : ''].filter(Boolean).join(' · ');
    c.innerHTML = `<div class="demo capa2">
      <div class="dhero cap"><div class="cta-k">${MARCA.kicker}</div><h2>${(MARCA.concursos || []).length ? 'Escolha o seu concurso' : 'Escolha o seu curso'}</h2>
        <p>${(MARCA.concursos || []).length ? "Cursos completos para cada cargo, com teoria e questões comentadas. Toque no concurso, escolha o seu cargo e veja o edital, o dia da prova e a amostra grátis." : "Cursos completos para cada concurso, com aula, questões comentadas e simulado. Toque no curso para ver o edital, o dia da prova e a amostra grátis."}</p><button class="chero-l" id="cpComo">Entenda como funciona o curso ›</button>
        <div class="dautor"><div class="avatar">H</div><div><b>Haroldo · Haroldo Concurso</b><small>${MARCA.autor}</small></div></div></div>
      <div class="cvgrid" ${D.length ? 'id="carrH"' : ''}>${(MARCA.concursos || []).map(k => this.criativoConc(k)).join('')}${D.filter(d => !this.concDe(d.slug)).map(d => this.criativo(d)).join('')}</div>
      ${amo.length ? `<div class="sec">Amostra grátis do material</div><div class="wd" style="margin:-4px 4px 10px">Teste a Etapa 1 de graça, sem cadastro: aula completa e questões comentadas, do jeito que o aluno usa.</div>
      <div class="ccgrid" ${D.length ? '' : 'id="carrH"'}>${amo.map(d => `<button class="cc a${d.k}" data-cargo="${esc(d.t.slug)}" data-cn="${esc(d.n)}"><span class="cc-ic">${d.ic}</span><small>${esc(d.area)}</small><b>${esc(d.n)}</b><span class="cc-n">${num(d.t)}</span><span class="cc-go">Ver amostra grátis ›</span></button>`).join('')}</div>` : ''}
      ${!D.length && MARCA.vazio ? `<div class="dq" style="margin-top:14px"><div class="dq-h"><span>📣</span><div><b>${esc(MARCA.vazio.t)}</b><small>${esc(MARCA.publico)}</small></div></div>
        <p class="wd" style="margin:8px 0 10px">${esc(MARCA.vazio.d)}</p>
        <details class="dq-d" open><summary>A base que todo curso de ${MARCA.area || 'enfermagem'} traz</summary><ul>${MARCA.vazio.base.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>
        <div class="dq-b"><a class="wa" href="https://wa.me/5565996818656?text=${encodeURIComponent(`Oi Haroldo! Quero um curso da ${MARCA.turma} para o meu concurso.`)}" target="_blank" rel="noopener">💬 Enviar meu edital no WhatsApp</a><button class="btn sec2" data-assinar>Já comprei: criar minha conta</button></div></div>` : ''}
      ${breve.length ? `<div class="breve"><b>Próximos cursos</b>${breve.map(n => `<span>${esc(n)}</span>`).join('')}</div>` : ''}
      ${CURSO_ASSIN && LINK_ASSIN ? `<div class="dq" style="margin-top:14px"><div class="dq-h"><span>📚</span><div><b>Quer estudar para vários concursos de ${MARCA.area}?</b><small>Na assinatura mensal (${PRECO}/mês) você tem todo o conteúdo, parte básica e específica, organizado em uma semana de estudos por vez.</small></div></div><div class="dq-b"><button class="btn sec2" id="vtAssin">Conhecer a assinatura mensal ›</button></div></div>` : ''}
      ${this.comoFunciona()}
      ${this.cta(true)}</div>`;
    $('cpComo').onclick = () => $('comoF')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if ($('vtAssin')) $('vtAssin').onclick = () => { this.aba = 'assin'; this.conc = null; this.curso = null; history.replaceState(null, '', location.pathname + '#amostra'); this.render(); window.scrollTo(0, 0) };
    c.querySelectorAll('[data-curso]').forEach(b => b.onclick = () => { this.curso = b.dataset.curso; this.render(); window.scrollTo(0, 0) });
    c.querySelectorAll('[data-conc]').forEach(b => b.onclick = () => { this.conc = b.dataset.conc; this.render(); window.scrollTo(0, 0) });
    this.ligarItens(c);
  },
  renderCurso() {
    const c = $('conteudo'), d = (MARCA.destaques || []).find(x => x.slug === this.curso);
    if (!d) { this.curso = null; return this.render() }
    const t = (this.trilhas || []).find(x => x.slug === (d.trilha || d.slug));
    const wa = `https://wa.me/5565996818656?text=${encodeURIComponent(`Oi Haroldo! Quero comprar o curso ${d.cargo} · ${d.orgao} da ${MARCA.turma}.`)}`;
    const link = location.origin + location.pathname + '?curso=' + encodeURIComponent(d.slug) + '#amostra';
    c.innerHTML = `<div class="demo curso">
      <button class="ce-volta cvv" id="cuVolta">‹ ${this.concDe(d.slug) ? 'Cargos de ' + esc(this.concDe(d.slug).nome) : 'Todos os cursos'}</button>
      <div class="cvbig">${this.criativo(d)}</div>
      <div class="sec">Sobre o concurso</div>
      <div class="dq"><div class="dq-h"><span>${d.ic}</span><div><b>${esc(d.titulo)}</b><small>${esc(d.sub)}</small></div></div>
        <div class="dq-g">${d.dados.map(([k, v]) => `<div><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('')}</div></div>
      <div class="sec">Como é a prova</div>
      <div class="dq"><table class="dq-t"><tr><th>Disciplina</th><th>Questões</th><th>Peso</th></tr>${d.provas.map(([n, q, v]) => `<tr><td>${esc(n)}</td><td>${q}</td><td>${v}</td></tr>`).join('')}</table>
        <small class="dq-n">${esc(d.nota)}</small>
        <details class="dq-d"><summary>Ver os conhecimentos específicos do edital</summary><ul>${d.especificos.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details></div>
      <div class="sec">Amostra grátis do material</div>
      ${t && (t.itens || []).length ? `<div class="dq"><b style="color:var(--navy)">Teste o curso agora, sem cadastro</b><p class="wd" style="margin:4px 0 10px">A amostra completa, do jeito que o aluno usa na plataforma:</p>${this.resumoAmostra(t)}<button class="btn" style="width:100%" data-cargo="${esc(d.trilha || d.slug)}" data-cn="${esc(d.cargo + ' · ' + d.orgao)}">👀 Abrir a amostra grátis</button>${d.amostra ? `<a class="btn sec2" style="width:100%;display:block;text-align:center;text-decoration:none;margin-top:8px" href="${esc(d.amostra)}" target="_blank" rel="noopener">📄 Ver também a amostra em PDF</a>` : ''}</div>`
        : d.amostra ? `<div class="dq"><b style="color:var(--navy)">Veja o material por dentro, sem cadastro</b><p class="wd" style="margin:4px 0 10px">Páginas reais da teoria esquematizada e das questões comentadas deste curso, do jeito que o aluno recebe.</p><a class="btn" style="width:100%;display:block;text-align:center;text-decoration:none" href="${esc(d.amostra)}" target="_blank" rel="noopener">👀 Abrir a amostra grátis (PDF)</a></div>`
        : t ? `<div class="dq"><b style="color:var(--navy)">Teste a amostra do curso, sem cadastro</b><p class="wd" style="margin:4px 0 10px">Aula completa e questões comentadas, do jeito que o aluno usa.</p><button class="btn" style="width:100%" data-cargo="${esc(d.trilha || d.slug)}" data-cn="${esc(d.cargo + ' · ' + d.orgao)}">👀 Abrir a amostra grátis</button></div>`
        : `<div class="dq-s" style="margin-top:0">📚 A amostra grátis deste curso está em preparação. A primeira aula entra aqui em breve.</div>`}
      <div class="sec">Garanta o seu curso</div>
      <div class="dq"><div class="dq-p" style="margin-top:0"><small>Investimento</small><b>${esc(d.preco || (CURSO || {}).preco || '')}</b><small>Pagamento único no Pix · acesso ${esc(d.acesso || (CURSO || {}).acesso || '')}</small></div>
        <div class="dq-b"><a class="wa" href="${wa}" target="_blank" rel="noopener">💬 Quero comprar este curso</a><button class="btn sec2" data-assinar>Já comprei: criar minha conta</button>
        <button class="btn sec2" id="cuLink">🔗 Copiar link deste curso</button></div></div>
      ${this.comoFunciona()}</div>
      <div class="dbarra"><div><b>${esc(d.cargo)}</b><small>${/^R\$/.test(d.preco || (CURSO || {}).preco || '') ? esc(d.preco || CURSO.preco) + ' · pagamento único no Pix' : esc(d.orgao)}</small></div><a class="btn" href="${wa}" target="_blank" rel="noopener">💬 Comprar</a></div>`;
    $('cuVolta').onclick = () => { const k = this.concDe(this.curso); this.conc = k ? k.id : null; this.curso = null; history.replaceState(null, '', location.pathname + '#amostra'); this.render(); window.scrollTo(0, 0) };
    $('cuLink').onclick = () => { navigator.clipboard?.writeText(link).then(() => toast('Link do curso copiado'), () => toast(link)) };
    this.ligarItens(c);
  },
  resumoAmostra(t) {
    const it = t.itens || [], n = c => it.filter(x => x.categoria === c).length;
    const q = it.reduce((a, x) => a + (+x.nq || 0), 0), f = it.reduce((a, x) => a + (+x.nf || 0), 0);
    const L = [['📘', n('aula'), 'aula completa', 'aulas completas', 'teoria com a lei no texto'], ['🧠', n('mapa'), 'mapa mental', 'mapas mentais', 'revisão visual'], ['✍️', q, 'questão comentada', 'questões comentadas', 'da banca e inéditas'], ['🃏', f, 'flashcard', 'flashcards', 'revisão ativa']].filter(x => x[1]);
    const disc = [...new Set(it.map(x => x.disciplina).filter(Boolean))];
    return `<div class="am-res">${L.map(([ic, k, s1, s2, d]) => `<div><span>${ic}</span><b>${k}</b><small>${k === 1 ? s1 : s2}<em>${d}</em></small></div>`).join('')}</div>${disc.length ? `<p class="wd" style="margin:8px 0 10px">Disciplinas: ${disc.map(esc).join(' · ')}</p>` : ''}`;
  },
  edTeaser() { if (CURSO) return ''; return `<div class="edtz"><span>🎯</span><div><b>Seu concurso tem edital próprio?</b><small>Na assinatura, você envia o edital pela plataforma e o Haroldo organiza as aulas na ordem do conteúdo programático da sua prova.</small></div></div>` },
  renderCapa() {
    const c = $('conteudo'), T = this.trilhas || [], disp = [], breve = [];
    MARCA.cargos.forEach(([ic, area, cs], k) => cs.forEach(([n, st, sl]) => {
      const t = sl && T.find(x => x.slug === sl);
      if (!t) { breve.push(n); return }
      const ex = disp.find(d => d.t === t); ex ? ex.nomes.push(n) : disp.push({ t, nomes: [n], ic, area, k, st });
    }));
    const junta = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0];
    const num = t => [t.n_aulas ? t.n_aulas + ' aulas' : '', t.n_questoes ? t.n_questoes + ' questões' : ''].filter(Boolean).join(' · ');
    c.innerHTML = `<div class="demo capa2">
      <div class="dhero cap"><div class="cta-k">${MARCA.kicker}</div><h2>Qual é o seu cargo?</h2>
        <p>Escolha abaixo e teste grátis a amostra do curso do seu cargo, sem cadastro.</p><button class="chero-l" id="cpComo">Entenda como funciona o curso ›</button>
        <div class="dautor"><div class="avatar">H</div><div><b>Haroldo · Haroldo Concurso</b><small>${MARCA.autor}</small></div></div></div>
      ${disp.length ? '' : `<div class="dq-s" style="margin-top:12px">${CURSO ? 'Veja abaixo os cursos disponíveis: toque em Ver amostra grátis ou compre direto pelo WhatsApp.' : 'A primeira semana de aulas está em produção. Veja abaixo o concurso que já estamos preparando e o que cai na prova.'}</div>`}
      <div class="ccgrid" id="carrH">${disp.map(d => `<button class="cc a${d.k}" data-cargo="${d.t.slug}" data-cn="${esc(junta(d.nomes))}">
        <span class="cc-ic">${d.ic}</span><small>${esc(d.area)}</small><b>${esc(junta(d.nomes))}</b>
        <span class="cc-n">${num(d.t)}${d.st === 2 ? '<em>Base comum</em>' : ''}</span><span class="cc-go">Ver amostra grátis ›</span></button>`).join('')}</div>
      ${breve.length ? `<div class="breve"><b>Em breve</b>${breve.map(n => `<span>${esc(n)}</span>`).join('')}</div>` : ''}
      ${this.destaques()}
      ${this.comoFunciona()}
      ${this.cta(true)}</div>`;
    $('cpComo').onclick = () => $('comoF')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    this.ligarItens(c);
  },
  // capa da assinatura (Turma Área de Enfermagem): proposta, cargos com amostra, o que inclui e preço
  renderAssin() {
    const c = $('conteudo'), T = this.trilhas || [], disp = [], breve = [];
    MARCA.cargos.forEach(([ic, area, cs], k) => cs.forEach(([n, st, sl, ar]) => { const t = sl && T.find(x => x.slug === sl); t ? disp.push({ t, n, ic, area: ar || area, k }) : breve.push(n) }));
    const num = t => [t.n_aulas ? `<b>${t.n_aulas}</b> aulas` : '', t.n_questoes ? `<b>${t.n_questoes}</b> questões` : ''].filter(Boolean).join(' · ');
    const pl = (disp[0] && disp[0].t.plano) || MARCA.plano || {};
    const semana = [1, 2, 3, 4, 5].filter(d => pl[d]).map(d => `<div class="as-et"><i>${d}</i><div><b>Etapa ${d}</b><span>${pl[d].map(esc).join(' + ')}</span></div></div>`).join('') + '<div class="as-et sim"><i>🏆</i><div><b>Simulado da semana</b><span>Questões das disciplinas da semana, com tempo de prova</span></div></div>';
    const inclui = [['📘', 'Aulas completas', 'Teoria sem resumão, com a lei no texto e esquemas visuais. Leia na tela ou baixe em PDF.'],
      ['🧠', 'Mapas mentais', 'O resumo visual de cada aula, para revisar rápido. Também vem no fim do PDF.'],
      ['🎯', 'Questões da banca', 'Questões de provas reais, com banca, órgão e ano, comentadas em mini aula.'],
      ['✍️', 'Questões inéditas', 'Questões novas no estilo das bancas, para treinar o que mais cai.'],
      ['🃏', 'Flashcards', 'Revisão ativa: os cards difíceis voltam antes, para você não esquecer.'],
      ['🏆', 'Simulado semanal', 'Fecha a semana com tempo de prova e resultado por disciplina.']];
    const faq = [['Tenho acesso à parte básica e à parte específica?', `Sim. Com uma única assinatura você estuda as duas: ${MARCA.basica.map(b => b[1]).join(', ')}, e os conhecimentos de ${MARCA.area} do seu cargo.`],
      ['Posso testar antes de assinar?', 'Pode. Escolha o seu cargo acima e abra a Etapa 1 completa, sem cadastro: aula, mapa mental, flashcards e questões comentadas.'],
      ['Como funciona o pagamento?', `A assinatura é de ${PRECO} por mês, no Pix. Você chama o Haroldo no WhatsApp, cria sua conta e o acesso é liberado no mesmo dia.`],
      ['Serve para o meu concurso?', `A trilha cobre o conteúdo que mais cai nos concursos e seletivos de ${MARCA.area}. Tem um edital em vista? Mande no WhatsApp.`],
      ['Funciona no celular?', 'Sim. Você estuda no celular e no computador, e pode baixar as aulas em PDF.']];
    if (!LINK_ASSIN) this.aba = 'concurso';
    const aba = this.aba || MARCA.abaInicial || 'assin', D = MARCA.destaques || [];
    const abas = !LINK_ASSIN ? '' : `<div class="as-abas" id="asAbas"><button class="as-aba ${aba === 'assin' ? 'on' : ''}" data-aba="assin"><span>📚</span><b>Assinatura mensal</b><small>Todo o conteúdo · ${PRECO}/mês</small></button><button class="as-aba ${aba === 'concurso' ? 'on' : ''}" data-aba="concurso"><span>🎯</span><b>Material por concurso</b><small>${(n => n ? n + (n > 1 ? ' concursos abertos' : ' concurso aberto') : 'Para o edital da sua prova')((MARCA.concursos || []).length + D.filter(d => !this.concDe(d.slug)).length)}</small></button></div>`;
    if (aba === 'concurso') {
      const waEd = `https://wa.me/5565996818656?text=${encodeURIComponent(`Oi Haroldo! Quero material de ${MARCA.area} para o meu concurso.`)}`;
      c.innerHTML = `<div class="demo capa2 as"><div class="as-topo"><div class="cta-k">${MARCA.kicker}</div><b>Como você quer estudar?</b></div>${abas}
        <div class="as-sec"><span>Material por concurso</span>Curso feito para o edital da sua prova</div>
        <div class="as-expl">${[['📄', 'Só o que o edital cobra', 'O conteúdo programático do seu cargo, conferido item por item.'], ['🎯', 'No estilo da banca', 'Questões da banca organizadora e inéditas no mesmo formato da prova.'], ['📚', 'Organizado por disciplina', 'Em cada disciplina: teoria completa, questões comentadas, mapas mentais e flashcards.'], ['💳', 'Pagamento único', 'Acesso ao curso até o dia da prova.']].map(([ic, t, d]) => `<div><span>${ic}</span><b>${t}</b><small>${d}</small></div>`).join('')}</div>
        ${D.length ? `<div class="as-sec"><span>Inscrições abertas</span>Escolha o seu concurso</div><div class="cvgrid">${MARCA.abaInicial === 'concurso' && LINK_ASSIN ? this.criativoAssin() : ''}${(MARCA.concursos || []).map(k => this.criativoConc(k)).join('')}${D.filter(d => !this.concDe(d.slug)).map(d => this.criativo(d)).join('')}</div>`
          : `<div class="as-vazio"><span>📣</span><b>Nenhum concurso aberto nesta área no momento</b><small>Os cursos entram aqui assim que os editais saem. Vai fazer um concurso? Mande o edital pelo WhatsApp.</small><a class="wa" href="${waEd}" target="_blank" rel="noopener">💬 Enviar meu edital no WhatsApp</a>${LINK_ASSIN ? '<button class="btn sec2" data-aba="assin">📚 Enquanto isso, conhecer a assinatura</button>' : ''}</div>`}
      </div>`;
      c.querySelectorAll('[data-aba]').forEach(x => x.onclick = () => { this.aba = x.dataset.aba; this.render(); $('asAbas')?.scrollIntoView({ block: 'start' }) });
      c.querySelectorAll('[data-curso]').forEach(x => x.onclick = () => { this.curso = x.dataset.curso; this.render(); window.scrollTo(0, 0) });
      c.querySelectorAll('[data-conc]').forEach(x => x.onclick = () => { this.conc = x.dataset.conc; this.render(); window.scrollTo(0, 0) });
      return;
    }
    c.innerHTML = `<div class="demo capa2 as"><div class="as-topo"><div class="cta-k">${MARCA.kicker}</div><b>Como você quer estudar?</b></div>${abas}
      ${D.length ? `<button class="as-aviso" data-aba="concurso"><span>🎯</span><div>${(K => `<b>${K.length > 1 ? K.length + ' concursos com inscrições abertas' : 'Concurso com inscrições abertas'}</b><small><strong class="as-org">📍 ${K.map(esc).join(' · ')}</strong> ${MARCA.concursos ? 'Curso completo por cargo, com pagamento único' : D.map(d => esc(d.cargo)).join(', ')}</small>`)(MARCA.concursos ? MARCA.concursos.map(k => k.nome).concat(D.filter(d => !this.concDe(d.slug)).map(d => d.orgao)) : [...new Set(D.map(d => d.orgao))])}</div><em>Ver ›</em></button>` : ''}
      <div class="as-hero"><div class="cta-k">${MARCA.kicker}</div>
        <h2>Sua preparação completa para concursos de ${MARCA.area}</h2>
        <p>Parte básica e parte específica no mesmo lugar, organizadas em <b>uma semana de estudos por vez</b>. Você abre a plataforma e já sabe o que estudar hoje.</p>
        <div class="as-preco"><small>Assinatura mensal</small><b>${PRECO}</b><span>por mês, no Pix</span></div>
        <div class="as-bt"><button class="btn" id="asTeste">👀 Testar grátis</button><a class="btn as-wa" href="${WA_DEMO}" target="_blank" rel="noopener">💬 Quero assinar</a></div>
        <div class="dautor"><div class="avatar">H</div><div><b>Haroldo · Haroldo Concurso</b><small>${MARCA.autor}</small></div></div></div>
      <div class="as-sec" id="carrH"><span>Comece por aqui</span>Qual é o seu cargo?</div>
      <div class="as-cg">${disp.map(d => `<button class="as-cr c${d.k}" data-cargo="${esc(d.t.slug)}" data-cn="${esc(d.n)}"><span class="as-cr-ic">${d.ic}</span><span class="as-cr-t"><small>${esc(d.area)}</small><b>${esc(d.n)}</b>${!MARCA.concursos && d.n !== d.t.nome ? `<em>Mesmo conteúdo do ${esc(d.t.nome)}</em>` : ''}</span><span class="as-cr-go">Testar<br>grátis ›</span></button>`).join('')}</div>
      ${breve.length ? `<div class="breve"><b>Em breve</b>${breve.map(n => `<span>${esc(n)}</span>`).join('')}</div>` : ''}
      <div class="as-3" style="margin-top:16px">${[['Escolha seu cargo', 'e teste grátis a Etapa 1, sem cadastro'], ['Assine', `por ${PRECO} por mês, no Pix`], ['Estude', 'uma semana por vez, com simulado no fim']].map(([t, d], i) => `<div><i>${i + 1}</i><b>${t}</b><span>${d}</span></div>`).join('')}</div>
      <div class="as-sec"><span>Na assinatura</span>Você estuda as duas partes da prova</div>
      <div class="as-partes">
        <div class="as-p bas"><div class="as-ph">PARTE BÁSICA<small>a mesma para todos os cargos</small></div>${MARCA.basica.map(([ic, t, d]) => `<div class="as-pi"><span>${ic}</span><div><b>${t}</b><small>${d}</small></div></div>`).join('')}</div>
        <div class="as-p esp"><div class="as-ph">PARTE ESPECÍFICA<small>${MARCA.area}, conforme o seu cargo</small></div><div class="as-chips">${MARCA.vazio.base.map(x => `<span>${esc(x)}</span>`).join('')}</div></div>
      </div>
      <div class="as-ok">✅ Uma única assinatura libera a parte básica e a parte específica.</div>
      <div class="as-sec"><span>Toda semana</span>Como é uma semana de estudos</div>
      <div class="as-sem"><div class="as-semh">Exemplo: Semana 1 · cerca de 4h por etapa</div>${semana}</div>
      <div class="as-sec"><span>Em cada etapa</span>O que você recebe</div>
      <div class="as-inc">${inclui.map(([ic, t, d]) => `<div><span>${ic}</span><b>${t}</b><small>${d}</small></div>`).join('')}</div>
      <div class="as-card" id="asAssin"><div class="cta-k">ASSINATURA ${MARCA.kicker}</div>
        <div class="as-valor"><b>${PRECO}</b><span>/mês</span></div><small class="as-pix">no Pix · acesso liberado no mesmo dia</small>
        <ul>${['Parte básica: ' + MARCA.basica.map(b => b[1]).join(', '), `Parte específica de ${MARCA.area} do seu cargo`, 'Semana nova de estudos, da Etapa 1 ao simulado', 'Aulas completas em PDF, mapas mentais e flashcards', 'Questões da banca e inéditas, comentadas em mini aula', 'No celular e no computador'].map(x => `<li>${x}</li>`).join('')}</ul>
        <ol><li>Chame o Haroldo no WhatsApp</li><li>Crie sua conta e faça o Pix</li><li>Seu acesso é liberado no mesmo dia</li></ol>
        <a class="wa" href="${WA_DEMO}" target="_blank" rel="noopener">💬 Quero assinar: falar com o Haroldo</a>
        <button class="btn sec2" data-assinar>Já assinei: criar minha conta</button></div>
      <button class="as-iso" data-aba="concurso"><span>🎯</span><div><b>Vai fazer um concurso específico?</b><small>Veja o material por concurso: curso feito para o edital da sua prova, com pagamento único.</small></div><em>›</em></button>
      <div class="as-sec"><span>Dúvidas</span>Perguntas frequentes</div>
      <div class="as-faq">${faq.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('')}</div>
    </div>
    <div class="dbarra"><div><b>${PRECO}</b><small>por mês, no Pix</small></div><a class="btn" href="${WA_DEMO}" target="_blank" rel="noopener">💬 Quero assinar</a></div>`;
    $('asTeste').onclick = () => $('carrH')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    c.querySelectorAll('[data-aba]').forEach(x => x.onclick = () => { this.aba = x.dataset.aba; this.render(); $('asAbas')?.scrollIntoView({ block: 'start' }) });
    this.ligarItens(c);
  },
  renderCargo() {
    const c = $('conteudo'), t = (this.trilhas || []).find(x => x.slug === this.cargo);
    if (!t) { this.cargo = null; return this.render() }
    if (!history.state?.demoCargo) history.pushState({ demoCargo: t.slug }, '');
    window.scrollTo(0, 0);
    const nome = this.cargoNome || t.nome, A = this.areaDe(t.slug, nome);
    const pl = t.plano || {}, its = (t.itens || []).slice().sort((a, b) => ORDEM_CAT.indexOf(a.categoria) - ORDEM_CAT.indexOf(b.categoria));
    const aula1 = its.find(i => i.categoria === 'aula');
    const nums = MARCA.assin ? [] : [[t.n_semanas, t.n_semanas > 1 ? 'semanas prontas' : 'semana pronta'], [t.n_aulas, 'aulas completas'], [t.n_questoes, 'questões comentadas']].filter(x => +x[0]);
    const titAula = i => { const x = String(i.titulo || ''), k = x.indexOf(': '); return k > 0 && k < 32 ? x.slice(k + 2) : x };
    const cards = its.map(i => i.categoria === 'aula'
      ? `<div class="tc" style="--dc:${corDisc(i.disciplina)}"><div class="tc-k">📘 AULA COMPLETA · ${esc(i.disciplina)}</div><b>${esc(titAula(i))}</b><small>Teoria completa, esquemas visuais e mapa mental. Leia no celular ou baixe em PDF.</small><button class="btn" data-aula="${i.id}" data-t="${esc(i.titulo)}" data-n="${esc(nomeArq(i))}">Ler a aula ›</button></div>`
      : i.categoria === 'questoes' ? `<div class="tc q" style="--dc:${corDisc(i.disciplina)}"><div class="tc-k">✍️ ${MARCA.assin ? '' : i.nq || ''} ${/banca|reais/i.test(i.titulo) ? 'QUESTÕES DA BANCA (PROVAS REAIS)' : /inédit/i.test(i.titulo) ? 'QUESTÕES INÉDITAS' : 'QUESTÕES COMENTADAS'}</div><b>${esc(titAula(i))}</b><small>${/banca|reais/i.test(i.titulo) ? 'Questões de provas aplicadas, com banca, órgão e ano. ' : /inédit/i.test(i.titulo) ? 'Questões novas no estilo das bancas, para treinar o que mais cai. ' : ''}Responda e veja o comentário em mini aula: por que a certa está certa e onde está a armadilha.</small><button class="btn" data-jogo="questoes" data-sem="${i.semana_id}" data-mat="${i.id}">Resolver agora ›</button></div>`
      : i.categoria === 'mapa' ? `<div class="tc m" style="--dc:${corDisc(i.disciplina)}"><div class="tc-k">🧠 MAPA MENTAL · ${esc(i.disciplina)}</div><b>${esc(titAula(i))}</b><small>O resumo visual da aula, para revisar rápido. Também vem no fim da aula e no PDF.</small><button class="btn" data-aula="${i.id}" data-t="${esc(i.titulo)}" data-n="${esc(nomeArq(i))}">Ver o mapa ›</button></div>`
      : i.categoria === 'flashcards' ? `<div class="tc f" style="--dc:${corDisc(i.disciplina)}"><div class="tc-k">🃏 ${MARCA.assin ? '' : i.nf || ''} FLASHCARDS</div><b>${esc(titAula(i))}</b><small>Pergunta na frente, resposta no verso. Marque Sabia ou Revisar: os difíceis voltam antes.</small><button class="btn" data-jogo="flashcards" data-sem="${i.semana_id}" data-mat="${i.id}">Praticar agora ›</button></div>`
      : Aluno.item.call(this.ctx, i)).join('');
    const etapas = !Object.keys(pl).length ? '' : [1, 2, 3, 4, 5, 6].filter(d => pl[d] || d === 6).map(d => `<div class="tl ${d === 1 ? 'livre' : ''}"><div class="tl-n">${d === 6 ? '🏆' : d}</div><div class="tl-t"><b>${d === 6 ? 'Simulado da semana' : 'Etapa ' + d}</b><span>${d === 6 ? 'Questões das disciplinas da semana, com tempo de prova' : (pl[d] || []).map(esc).join(' + ')}</span></div>${d === 1 ? '<em>Grátis</em>' : '<i>🔒</i>'}</div>`).join('');
    const wa = `https://wa.me/5565996818656?text=${encodeURIComponent(`Oi Haroldo! Vi a amostra de ${nome} na ${MARCA.turma} e quero ${CURSO ? 'comprar o curso' : 'assinar'}.`)}`;
    c.innerHTML = `<div class="demo cargo2">
      <div class="chero a${A.k}"><button class="ce-volta" id="ceVolta">‹ Voltar</button>
        <div class="chero-t"><span class="chero-ic">${A.ic}</span><div><small>${esc(A.area)} · amostra grátis</small><h2>${esc(nome)}</h2></div></div>
        ${nums.length ? `<div class="cnum">${nums.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>` : ''}
        ${aula1 ? `<button class="btn chero-b" id="ceAula">▶ Abrir a aula grátis</button>` : ''}<button class="chero-l" id="ceComo">${CURSO ? 'Como funciona o curso' : 'Como funciona a Turma'} ›</button></div>
      <div class="sec">${MARCA.unidade || CURSO ? 'Teste agora, sem cadastro' : 'Teste agora · Etapa 1'}</div>
      <div class="tcs">${its.length ? cards : '<div class="card wd">Amostra em preparação.</div>'}</div>
      <div class="wd" style="margin:2px 4px 0">Nesta amostra, suas respostas não ficam salvas.</div>
      ${etapas ? `<div class="sec">Sua Semana 1${t.titulo ? ' · ' + esc(t.titulo) : ''}</div>
      <div class="tls">${etapas}</div>` : ''}
      ${this.comoFunciona()}
      <button class="btn sec2 ce-volta2" id="ceVolta2">‹ Voltar para todas as carreiras</button>
      ${this.cta(true)}</div>
      ${CURSO ? `<div class="dbarra"><div><b>Curso completo${/^R\$/.test(CURSO.preco || '') ? ' · ' + esc(CURSO.preco) : ''}</b><small>pagamento único, no Pix</small></div><a class="btn" href="${wa}" target="_blank" rel="noopener">💬 Quero comprar</a></div>` : `<div class="dbarra"><div><b>${PRECO}</b><small>por mês, no Pix</small></div><a class="btn" href="${wa}" target="_blank" rel="noopener">💬 Quero assinar</a></div>`}`;
    const volta = () => { if (history.state?.demoCargo) return history.back(); this.cargo = null; this.render(); setTimeout(() => $('carrH')?.scrollIntoView({ block: 'start' }), 30) };
    $('ceVolta').onclick = volta; $('ceVolta2').onclick = volta;
    $('ceComo').onclick = () => $('comoF')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if ($('ceAula')) $('ceAula').onclick = () => Aula.abrir(aula1.id, aula1.titulo, nomeArq(aula1));
    this.ligarItens(c);
  },
  sair(modo) {
    this.ativo = false; $('bSair').textContent = 'Sair';
    if (location.hash === '#amostra') history.replaceState(null, '', location.pathname + location.search);
    document.body.classList.add('login'); $('app').classList.add('hidden'); $('auth').classList.remove('hidden');
    if (modo) setModo(modo);
    window.scrollTo(0, 0);
  },
  cta(final) {
    if (usuario) return '';
    if (CURSO) return `<div class="cta ${final ? 'final' : ''}"><div class="cta-k">GOSTOU?</div><h3>Garanta o curso completo</h3>
      <p>Curso avulso com <b>pagamento único</b> no Pix, sem mensalidade. O acesso fica liberado até a data definida para o seu curso.</p>
      <ol><li>Chame o Haroldo no WhatsApp</li><li>Crie sua conta e faça o Pix</li><li>Seu curso é liberado no mesmo dia</li></ol>
      <a class="wa" href="https://wa.me/5565996818656?text=${encodeURIComponent(`Oi Haroldo! Vi a amostra grátis da ${MARCA.turma} e quero comprar o curso.`)}" target="_blank" rel="noopener">💬 Quero comprar: falar com o Haroldo</a>
      <button class="btn sec2" data-assinar>Já comprei: criar minha conta</button></div>`;
    return `<div class="cta ${final ? 'final' : ''}"><div class="cta-k">GOSTOU?</div><h3>Libere a trilha completa</h3>
      <p>Assinatura mensal de <b>${PRECO}</b> no Pix. Uma semana nova de estudos por vez, da Etapa 1 ao simulado.</p>
      <ol><li>Chame o Haroldo no WhatsApp</li><li>Crie sua conta e faça o Pix</li><li>Seu acesso é liberado no mesmo dia</li></ol>
      <a class="wa" href="${WA_DEMO}" target="_blank" rel="noopener">💬 Quero assinar: falar com o Haroldo</a>
      <button class="btn sec2" data-assinar>Já decidi: criar minha conta</button></div>`;
  },
  render() {
    if (MARCA.assin) { if (!LINK_ASSIN) this.aba = 'concurso'; modoCurso(this.aba === 'concurso' || !!this.curso || !!this.conc); if (!CURSO) return this.renderAssin() }
    if (CURSO) return this.curso ? this.renderCurso() : this.conc ? this.renderConcurso() : this.renderVitrine();
    if (MARCA.cargos) return this.renderCapa();
    const c = $('conteudo'), its = this.itens;
    const como = [
      ['🗓️', 'Uma semana por vez', 'Da Etapa 1 à Etapa 5, cerca de 4 horas cada, com 2 disciplinas. Na Etapa 6, o simulado semanal.'],
      ['📘', 'Aula Completa', 'Teoria aprofundada no conteúdo do edital, com o texto da lei transcrito, jurisprudência separada e esquemas visuais. Leia no celular ou baixe em PDF.'],
      ['✍️', 'Questões comentadas', `Inéditas, ${MARCA.estilo}. Cada comentário é uma mini aula: por que a certa está certa, por que cada errada está errada, como a banca cobra e onde está a armadilha.`],
      ['🃏', 'Flashcards', 'Revisão ativa da aula: cada card volta em 1, 3, 7, 15 e 30 dias, conforme você acerta.'],
      ['🧠', 'Mapa mental', 'O resumo visual de cada aula, para revisar rápido.'],
      ['🏆', 'Simulado semanal', '50 questões em 2h30 cronometradas, com nota por disciplina e gabarito comentado. Toda semana tem um novo.']
    ];
    const blocoDia = d => {
      const di = its.filter(i => i.dia === d);
      if (d >= 3) return `<div class="dia lock"><div class="btnhead"><div class="ddot"><small>ETAPA</small>${d}</div>
        <div class="dinfo"><div class="dlbl">Etapa ${d}</div><div class="wd">${d === 6 ? 'Simulado semanal: 50 questões em 2h30' : 'Aula, questões e flashcards de mais 2 disciplinas'}</div></div>
        <div class="dright"><span class="dpill soon">🔒 Assinantes</span></div></div></div>`;
      const aberto = this.abertas[d] ?? false;
      const discs = [...new Set(di.map(i => i.disciplina))];
      const chips = d === 6 ? '<span class="dchip sim">🏆 Simulado semanal · 2h30</span>' : discs.map(dn => `<span class="dchip" style="--dc:${corDisc(dn)}">${esc(dn)}</span>`).join('');
      let corpo = '';
      if (aberto) {
        if (d === 6) corpo = `<div class="rot">⏱ 50 questões das disciplinas da semana, em 2h30. Faça sem consulta, como no dia da prova: o gabarito comentado aparece depois que você entregar.</div>` + di.map(i => Aluno.item.call(this.ctx, i)).join('');
        else corpo = `<div class="rot">⏱ Cerca de 4h · comece pela revisão dos flashcards do dia anterior e depois estude as 2 disciplinas (aula + questões).</div>` + discs.map(dn => {
          const dd = di.filter(i => i.disciplina === dn), mapa = dd.find(i => i.categoria === 'mapa');
          const princ = dd.filter(i => i.categoria !== 'mapa').sort((a, b) => ORDEM_CAT.indexOf(a.categoria) - ORDEM_CAT.indexOf(b.categoria) || a.ordem - b.ordem);
          return `<div class="dsec" style="--dc:${corDisc(dn)}"><div class="disc-h"><i></i>${esc(dn)}</div>` + princ.map(i => Aluno.item.call(this.ctx, i, i.categoria === 'aula' ? mapa : null)).join('') + '</div>';
        }).join('');
      }
      return `<div class="dia ${d === 6 ? 'd6' : ''} ${aberto ? 'aberto' : ''}"><button class="btnhead" data-dtog="${d}">
        <div class="ddot"><small>ETAPA</small>${d}</div>
        <div class="dinfo"><div class="dlbl">Etapa ${d}</div><div class="dchips">${chips}</div></div>
        <div class="dright"><span class="dpill hoje">Grátis</span><span class="seta">${aberto ? '▴' : '▾'}</span></div></button>${corpo}</div>`;
    };
    c.innerHTML = `<div class="demo">
      <div class="dhero"><div class="cta-k">${MARCA.kicker}</div>
        <h2>Teste grátis a Semana 1</h2>
        <p>${MARCA.publico} A <b>Etapa 1</b> e a <b>Etapa 2</b> estão liberadas, sem cadastro. Use do jeito que o aluno usa.</p>
        <div class="dchips2"><span>✍️ Questões inéditas comentadas</span><span>⚖️ Lei seca dentro da aula</span><span>🏆 Simulado toda semana</span></div>
        <div class="dautor"><div class="avatar">H</div><div><b>Haroldo · Haroldo Concurso</b><small>${MARCA.autor}</small></div></div>
        <div class="dbtns"><button class="btn" id="dComecar">${MARCA.cargos ? '👇 Escolher minha carreira' : '▶ Testar agora'}</button><a class="btn wa2" href="${WA_DEMO}" target="_blank" rel="noopener">💬 WhatsApp</a></div></div>
      ${MARCA.cargos ? `<div class="carr">
        <div class="carr-h" id="carrH"><b>Escolha sua carreira</b><small>Toque no seu cargo para ver como é a preparação e testar a primeira etapa, de graça.</small><span>${MARCA.cargos.reduce((a, c) => a + c[2].filter(x => x[1] === 1).length, 0)} com material completo · novas entram sem custo extra</span></div>
        <div class="cgrid">${MARCA.cargos.map(([ic, area, cs], k) => `<div class="carea a${k}"><div class="carea-h"><span>${ic}</span>${area}</div>${cs.map(([n, st, sl]) => { const ok = sl && (this.trilhas || []).some(t => t.slug === sl); return `<${ok ? 'button' : 'div'} class="cargo s${st} ${ok ? 'clic' : ''}" ${ok ? `data-cargo="${sl}" data-cn="${esc(n)}"` : ''}><i>${st === 1 ? '✓' : st === 2 ? '•' : '…'}</i><span>${esc(n)}</span><em>${st === 1 ? 'Disponível' : st === 2 ? 'Base comum' : 'Em breve'}</em>${ok ? '<b class="ver">Ver amostra ›</b>' : ''}</${ok ? 'button' : 'div'}>` }).join('')}</div>`).join('')}</div>
        <div class="carr-leg"><span><i class="s1">✓</i> Disponível: aulas do cargo prontas</span><span><i class="s2">•</i> Base comum: Português e Matemática; específico a caminho</span></div></div>` : ''}
      <div class="sec">O que você recebe toda semana</div>
      <div class="dgrid2">${como.map(([ic, t, d]) => `<details class="dtile"><summary><span>${ic}</span><b>${t}</b></summary><p>${d}</p></details>`).join('')}</div>
      <div class="dextra"><div class="wd" style="margin-bottom:6px">E ainda, na área do assinante:</div>${['📅 Cronograma na sua rotina', '🔁 Revisão do dia', '📕 Caderno de erros', '📋 Edital vivo', '⚖️ Lei seca completa', '💻 Celular e computador'].map(x => `<span>${x}</span>`).join('')}</div>
      ${MARCA.cargos ? '' : `<div class="sec" id="demoSem">Semana 1 · teste agora</div>
      <div class="wd" style="margin:-4px 4px 10px">Toque em uma etapa para abrir. Nesta amostra, suas respostas não ficam salvas.</div>
      ${its.length ? `<div class="dias">${[1, 2, 3, 4, 5, 6].map(blocoDia).join('')}</div>` : `<div class="card" style="text-align:center"><b>🛠️ Amostra em preparação</b><p class="wd" style="margin-top:6px">O material da Semana 1 está sendo finalizado. Chame o Haroldo no WhatsApp para garantir sua vaga no lançamento.</p></div>`}`}
      ${this.cta(true)}</div>
      <div class="dbarra"><div><b>${PRECO}</b><small>por mês, no Pix</small></div><a class="btn" href="${WA_DEMO}" target="_blank" rel="noopener">💬 Quero assinar</a></div>`;
    $('dComecar').onclick = () => { if (MARCA.cargos) return $('carrH')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); this.abertas[1] = true; this.render(); setTimeout(() => $('demoSem')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30) };
    c.querySelectorAll('[data-cargo]').forEach(b => b.onclick = () => { this.cargo = b.dataset.cargo; this.cargoNome = b.dataset.cn; this.renderCargo() });
    c.querySelectorAll('[data-dtog]').forEach(b => b.onclick = () => { const d = +b.dataset.dtog; this.abertas[d] = !(this.abertas[d] ?? false); this.render() });
    c.querySelectorAll('[data-aula]').forEach(b => b.onclick = () => Aula.abrir(b.dataset.aula, b.dataset.t, b.dataset.n));
    c.querySelectorAll('[data-jogo]').forEach(b => b.onclick = () => b.dataset.jogo === 'flashcards' ? Flash.abrir(b.dataset.sem, b.dataset.mat) : b.dataset.jogo === 'simulado' ? Prova.abrir(b.dataset.mat) : Quiz.abrir(b.dataset.sem, b.dataset.mat, false));
  }
};
document.addEventListener('click', e => {
  if (!e.target.closest('[data-assinar]')) return;
  if (!$('jogo').classList.contains('hidden')) Jogo.fechar();
  Demo.sair('criar');
});

// ---------- login ----------
function setModo(m) {
  modo = m;
  $('tEntrar').classList.toggle('on', m === 'entrar');
  $('tCriar').classList.toggle('on', m === 'criar');
  $('campos-cad').classList.toggle('hidden', m !== 'criar');
  $('bAuth').textContent = m === 'entrar' ? 'Entrar' : 'Criar minha conta';
  $('senha').autocomplete = m === 'entrar' ? 'current-password' : 'new-password';
  msg('');
}
function msg(t, tipo) { const e = $('mAuth'); e.textContent = t; e.className = 'msg ' + (tipo || '') }
$('tEntrar').onclick = () => setModo('entrar');
$('tCriar').onclick = () => setModo('criar');

$('fAuth').onsubmit = async e => {
  e.preventDefault();
  const email = $('email').value.trim(), senha = $('senha').value;
  $('bAuth').disabled = true;
  try {
    if (modo === 'criar') {
      const nome = $('nome').value.trim(), whatsapp = $('whats').value.trim();
      if (!nome) { msg('Digite seu nome completo.', 'err'); return }
      const { data, error } = await sb.auth.signUp({ email, password: senha, options: { data: { nome, whatsapp }, emailRedirectTo: location.origin + location.pathname } });
      if (error) throw error;
      if (!data.session) { msg('Conta criada! Confira seu e-mail para confirmar e depois entre aqui.', 'ok'); setModo('entrar'); return }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password: senha });
      if (error) throw error;
    }
  } catch (err) {
    const t = String(err.message || err);
    msg(t.includes('Invalid login') ? 'E-mail ou senha incorretos.' : t.includes('already registered') ? 'Esse e-mail já tem conta. Use a aba Entrar.' : t.includes('Password should') ? 'A senha precisa ter pelo menos 6 caracteres.' : 'Não deu certo: ' + t, 'err');
  } finally { $('bAuth').disabled = false }
};

$('bEsqueci').onclick = async () => {
  const email = $('email').value.trim();
  if (!email) { msg('Digite seu e-mail acima e toque em "Esqueci minha senha" de novo.', 'err'); return }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  msg(error ? 'Não deu certo: ' + error.message : 'Enviamos um link para redefinir a senha no seu e-mail.', error ? 'err' : 'ok');
};

$('bSair').onclick = () => Demo.ativo ? Demo.sair('entrar') : sb.auth.signOut();
$('bPainel').onclick = () => { location.hash = location.hash === '#painel' ? '#a-inicio' : '#painel' };
document.querySelectorAll('#nav [data-nav]').forEach(b => b.onclick = () => Aluno.ir(b.dataset.nav));
window.addEventListener('hashchange', () => usuario ? rotear() : location.hash === '#amostra' ? Demo.abrir() : Demo.ativo && Demo.sair());

sb.auth.onAuthStateChange(async (ev, session) => {
  if (ev === 'PASSWORD_RECOVERY') {
    const nova = prompt('Digite sua nova senha (mínimo 6 caracteres):');
    if (nova) { const { error } = await sb.auth.updateUser({ password: nova }); toast(error ? 'Erro: ' + error.message : 'Senha alterada!') }
  }
  document.body.classList.toggle('login', !session);
  const novo = session?.user?.id !== usuario?.id;
  usuario = session?.user || null;
  if (session) {
    $('auth').classList.add('hidden'); $('app').classList.remove('hidden');
    if (novo) iniciar();
  } else if (location.hash === '#amostra') Demo.abrir();
  else { Demo.ativo = false; $('app').classList.add('hidden'); $('auth').classList.remove('hidden') }
});
$('bDemo').onclick = () => { location.hash = '#amostra'; Demo.abrir() };

async function iniciar() {
  const nome = (usuario.user_metadata?.nome || '').split(' ')[0];
  $('hello').textContent = nome ? 'Olá, ' + nome : 'Olá!';
  const [{ data: ad }, { data: c }] = await Promise.all([
    sb.from('admins').select('user_id').eq('user_id', usuario.id).maybeSingle(),
    sb.from('config').select('*').maybeSingle()
  ]);
  ehAdmin = !!ad; cfg = c || {};
  $('bPainel').classList.toggle('hidden', !ehAdmin);
  rotear();
}
function rotear() {
  if (location.hash === '#painel' && ehAdmin) { $('bPainel').textContent = 'Área do aluno'; Painel.abrir() }
  else { $('bPainel').textContent = 'Painel'; carregarAluno() }
}

// ---------- área do aluno ----------
const CAT = {
  aula: ['📘', 'Aula Completa'], legislacao: ['⚖️', 'Legislação esquematizada'], mapa: ['🧠', 'Mapa mental'],
  questoes: ['✍️', 'Questões comentadas'], flashcards: ['🃏', 'Flashcards'], simulado: ['🏆', 'Simulado'], extra: ['📎', 'Material extra']
};
const ORDEM_CAT = ['aula', 'legislacao', 'mapa', 'questoes', 'flashcards', 'simulado', 'extra'];
const EXTRAS = ['mapa', 'extra'];
const DIA_NOME = { 6: 'Simulado da semana' };
const CORES_DISC = { 'Língua Portuguesa': '#2F6FB2', 'Direito Penal': '#B3261E', 'Processo Penal': '#8E3B8E', 'Direito Constitucional': '#1E7A4F', 'Direito Administrativo': '#C97A1F', 'Informática': '#0E8A8A', 'Raciocínio Lógico': '#5B4FC9' };
const corDisc = n => CORES_DISC[n] || ['#2F6FB2', '#1E7A4F', '#C97A1F', '#8E3B8E', '#0E8A8A', '#5B4FC9', '#B3261E'][[...String(n)].reduce((a, c) => a + c.charCodeAt(0), 0) % 7];
const HORAS_DIA = 4; // cada dia da trilha foi planejado para cerca de 4h
const SEMANA_CURTA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const SEMANA_LONGA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
// semanas liberadas + aulas reaproveitadas de outros cursos (catálogo)
const filtroLib = (q, sem, mats) => mats && mats.length ? q.or(`semana_id.in.(${sem.join(',')}),material_id.in.(${mats.join(',')})`) : q.in('semana_id', sem);
const ls = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch { } } };

function cartaoInstalar() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (instalado || (!instalarEvt && !ios)) return '';
  return `<div class="install"><img src="icon-192.png" alt=""><div><b>Instale o app da Turma</b><br>${ios ? 'Toque em Compartilhar e depois em "Adicionar à Tela de Início".' : 'Acesse com um toque, direto da tela inicial.'}</div>${ios ? '' : '<button class="dl" style="background:var(--gold);color:var(--navy)" id="bInstalar">Instalar</button>'}</div>`;
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalarEvt = e; if (usuario && Aluno.d && Aluno.aba === 'inicio') Aluno.render() });
function ligarCopia(root) { root.querySelectorAll('[data-copia]').forEach(b => b.onclick = () => copiar(b.dataset.copia)) }
function ligarInstalar() { const b = $('bInstalar'); if (b) b.onclick = async () => { if (!instalarEvt) return; instalarEvt.prompt(); await instalarEvt.userChoice; instalarEvt = null; b.closest('.install').remove() } }
function carregarAluno() { Aluno.iniciar() }

const PED_ST = { recebido: ['📥', 'Recebido', 'O Haroldo vai conferir o seu edital.'], analise: ['🔎', 'Em análise', 'O conteúdo programático está sendo comparado com as aulas da Turma.'], montando: ['🛠️', 'Montando', 'As aulas estão sendo organizadas na ordem do seu edital.'], pronto: ['✅', 'Pronto', 'Sua trilha pelo edital está liberada.'] };
const PED_ORD = ['recebido', 'analise', 'montando', 'pronto'];
const Aluno = {
  aba: 'inicio', d: null, trilha: null, filtro: 'todos', abertas: {},

  async iniciar() {
    const c = $('conteudo'); c.innerHTML = '<div class="spin">Carregando…</div>';
    $('prog').classList.add('hidden'); $('nav').classList.add('hidden');
    const { data: mats, error } = await sb.from('matriculas').select('id,inicio,ativo,vence_em,trilha_id').eq('user_id', usuario.id);
    if (error) { c.innerHTML = '<div class="empty"><p>Erro ao carregar: ' + esc(error.message) + '</p></div>'; return }
    const validas = (mats || []).filter(m => m.ativo && (!m.vence_em || diasAte(m.vence_em) >= 0));
    if (!validas.length) return this.semAcesso((mats || []).length > 0);
    const { data: tr } = await sb.from('trilhas').select('id,nome,descricao,ordem,plataforma,acesso_ate').order('ordem');
    trilhas = (tr || []).map(t => ({ ...t, mat: validas.find(m => m.trilha_id === t.id) })).filter(t => t.mat && (t.plataforma || 'policial') === PLAT);
    if (!trilhas.length) return this.semAcesso(false);
    const salva = ls.get('trilha');
    this.trilha = trilhas.find(t => t.id === salva) || trilhas[0];
    if (porAula()) ativaTroca();
    await this.carregar();
    if (location.hash.startsWith('#a-')) this.aba = location.hash.slice(3);
    this.render();
  },

  semAcesso(pausada) {
    $('ttl').textContent = pausada ? 'Acesso pausado' : 'Quase lá!';
    const txt = encodeURIComponent(pausada ? `Oi Haroldo! Quero renovar meu acesso à ${MARCA.turma} (${usuario.email}).` : `Oi Haroldo! Criei minha conta na ${MARCA.turma} (${usuario.email}). Pode liberar meu acesso?`);
    const c = $('conteudo');
    c.innerHTML = `<div class="empty card"><h3>${pausada ? (ehCurso() ? 'Seu acesso ao curso terminou' : 'Sua mensalidade venceu') : 'Cadastro recebido ✅'}</h3>
      <p>${pausada ? (ehCurso() ? 'O prazo de acesso deste curso acabou. Fale com o Haroldo para conhecer os próximos cursos.' : 'Para continuar estudando, faça o Pix da mensalidade e envie o comprovante ao Haroldo.') : (CURSO ? 'Agora é só o Haroldo confirmar seu pagamento e liberar o seu curso.' : 'Agora é só o Haroldo confirmar seu pagamento e liberar sua trilha.')}</p>
      ${cfg.chave_pix && !ehCurso() ? `<div class="alerta venc" style="margin-top:16px;text-align:left">Pix (${esc(cfg.valor_mensal || '')}): <div class="pix"><code>${esc(cfg.chave_pix)}</code><button class="dl" data-copia="${esc(cfg.chave_pix)}">Copiar</button></div>${cfg.nome_pix ? '<div style="margin-top:6px">Nome: ' + esc(cfg.nome_pix) + '</div>' : ''}</div>` : ''}
      <a class="wa" href="https://wa.me/${esc(cfg.whatsapp || '5565996818656')}?text=${txt}" target="_blank" rel="noopener">Falar com o Haroldo no WhatsApp</a></div>`;
    ligarCopia(c);
  },

  async carregar() {
    const t = this.trilha;
    const [sem, mt, av, pm, ed, lei, lk, cg, pe] = await Promise.all([
      sb.from('semanas').select('id,numero,titulo,descricao,dias_para_liberar,plano').eq('trilha_id', t.id).order('numero'),
      sb.from('materiais').select('id,semana_id,titulo,categoria,ordem,storage_path,dia,disciplina').order('ordem'),
      sb.from('avisos').select('id,titulo,texto,link,trilha_id,criado_em').eq('ativo', true).or(`trilha_id.is.null,trilha_id.eq.${t.id}`).order('criado_em', { ascending: false }).limit(10),
      sb.from('progresso_materiais').select('material_id,concluido_em').eq('user_id', usuario.id),
      sb.from('editais').select('id,nome,data_prova').eq('trilha_id', t.id).limit(1).maybeSingle(),
      sb.from('leis').select('id,grupo,nome,numero,url_oficial,ordem,conferida_em').or(`trilha_id.is.null,trilha_id.eq.${t.id}`).order('ordem'),
      sb.from('semana_materiais').select('semana_id,material_id,dia,ordem'),
      sb.from('cronograma').select('dias,horas').eq('user_id', usuario.id).maybeSingle(),
      sb.from('pedidos_edital').select('*').eq('user_id', usuario.id).order('criado_em', { ascending: false })
    ]);
    this.pedidos = pe.error ? [] : pe.data || [];
    const porId = new Map((mt.data || []).map(m => [m.id, m]));
    const ini = dataLocal(t.mat.inicio), h = hoje();
    const feitos = new Set((pm.data || []).map(x => x.material_id));
    const semanas = (sem.data || []).map(s => {
      const lib = addDias(ini, s.dias_para_liberar);
      const ligados = (lk.data || []).filter(l => l.semana_id === s.id && porId.has(l.material_id)).map(l => ({ ...porId.get(l.material_id), dia: l.dia ?? porId.get(l.material_id).dia, ordem: l.ordem ?? 0, ligado: true }));
      const itens = (mt.data || []).filter(m => m.semana_id === s.id).concat(ligados).sort((a, b) => ORDEM_CAT.indexOf(a.categoria) - ORDEM_CAT.indexOf(b.categoria) || a.ordem - b.ordem);
      const aberta = h >= lib;
      const conta = itens.filter(i => !EXTRAS.includes(i.categoria));
      const feitosN = conta.filter(i => feitos.has(i.id)).length;
      return { ...s, lib, aberta, itens, conta, feitosN, concluida: aberta && conta.length > 0 && feitosN === conta.length };
    });
    let edital = null;
    if (ed.data) {
      const [di, to, st, pt] = await Promise.all([
        sb.from('edital_disciplinas').select('id,nome,ordem').eq('edital_id', ed.data.id).order('ordem'),
        sb.from('edital_topicos').select('id,disciplina_id,texto,ordem').order('ordem'),
        sb.from('semana_topicos').select('semana_id,topico_id'),
        sb.from('progresso_topicos').select('topico_id').eq('user_id', usuario.id)
      ]);
      const concl = new Set(semanas.filter(s => s.concluida).map(s => s.id));
      const auto = new Set((st.data || []).filter(x => concl.has(x.semana_id)).map(x => x.topico_id));
      const manual = new Set((pt.data || []).map(x => x.topico_id));
      const disc = (di.data || []).map(d => {
        const tops = (to.data || []).filter(x => x.disciplina_id === d.id).map(x => ({ ...x, auto: auto.has(x.id), manual: manual.has(x.id) }));
        const ok = tops.filter(x => x.auto || x.manual).length;
        return { ...d, tops, ok, pct: tops.length ? Math.round(ok / tops.length * 100) : 0 };
      });
      const total = disc.reduce((a, d) => a + d.tops.length, 0), ok = disc.reduce((a, d) => a + d.ok, 0);
      edital = { ...ed.data, disc, total, ok, pct: total ? Math.round(ok / total * 100) : 0 };
    }
    const libIds = semanas.filter(s => s.aberta).map(s => s.id);
    const libLig = semanas.filter(s => s.aberta).flatMap(s => s.itens.filter(i => i.ligado).map(i => i.id));
    const [fc, rv, er] = await Promise.all([
      libIds.length ? filtroLib(sb.from('flashcards').select('id,semana_id'), libIds, libLig) : { data: [] },
      sb.from('flash_revisao').select('card_id,proxima').eq('user_id', usuario.id),
      sb.from('respostas').select('questao_id').eq('user_id', usuario.id).eq('acertou', false)
    ]);
    const prox = new Map((rv.data || []).map(r => [r.card_id, r.proxima]));
    const hojeIso = iso(hoje());
    const devidos = (fc.data || []).filter(c => !prox.has(c.id) || prox.get(c.id) <= hojeIso);
    this.d = { crono: cg.error ? undefined : (cg.data ? { dias: cg.data.dias.map(Number), horas: Number(cg.data.horas) } : null), semanas, leis: lei.data || [], avisos: av.data || [], feitos, edital, revisar: devidos.filter(c => prox.has(c.id)).length, novos: devidos.filter(c => !prox.has(c.id)).length, erros: (er.data || []).length, libIds, libLig };
  },

  ir(aba, doVoltar) { if (!doVoltar && aba !== this.aba) history.pushState({ aba }, '', '#a-' + aba); this.aba = aba; this.render(); window.scrollTo(0, 0) },

  render() {
    const { semanas } = this.d;
    const abertas = semanas.filter(s => s.aberta);
    this.atual = (porAula() ? abertas.find(s => !s.concluida) || abertas[abertas.length - 1] : abertas[abertas.length - 1]) || null;
    $('nav').classList.remove('hidden');
    $('nav').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.nav === this.aba));
    const titulos = { inicio: 'Sua semana de estudos', materiais: 'Seus materiais', edital: 'Meu edital', conta: 'Minha conta', leis: 'Legislação' };
    $('ttl').textContent = titulos[this.aba];
    $('prog').classList.add('hidden');
    if (this.aba === 'inicio') { this.topo(); if (!ls.get('tour1') && usuario) setTimeout(() => Tour.iniciar(), 600) }
    const c = $('conteudo');
    c.innerHTML = (trilhas.length > 1 ? `<div class="pf" style="margin-bottom:12px"><select id="selTrilha">${trilhas.map(t => `<option value="${t.id}" ${t.id === this.trilha.id ? 'selected' : ''}>${esc(t.nome)}</option>`).join('')}</select></div>` : '') + this['tela_' + this.aba]();
    if ($('selTrilha')) $('selTrilha').onchange = async e => { const nova = trilhas.find(t => t.id === e.target.value); if (trocaAtiva && !nova.acesso_ate && !MARCA.unidade) { ls.set('trilha', nova.id); return location.reload() } this.trilha = nova; if (porAula()) ativaTroca(); ls.set('trilha', this.trilha.id); c.innerHTML = '<div class="spin">Carregando…</div>'; await this.carregar(); this.render() };
    this.ligar(c);
  },

  // --- componentes
  item(i, mapa) {
    const [ic, nome] = CAT[i.categoria] || CAT.extra, feito = this.d.feitos.has(i.id);
    const t = String(i.titulo || ''), k = t.indexOf(': '), pre = k > 0 && k < 32 ? t.slice(0, k) : '', tit = pre ? t.slice(k + 2) : t;
    return `<div class="item c-${i.categoria} ${feito ? 'feito' : ''}">
      <button class="chk" data-feito="${i.id}" aria-label="${feito ? 'Desmarcar' : 'Marcar como concluído'}">${feito ? '✓' : ''}</button>
      <div class="itx"><div class="icat"><span class="iic">${ic}</span>${esc(pre && !/^Aula Completa/i.test(pre) ? pre : nome)}</div><div class="inm">${esc(tit)}</div></div>
      <div class="mb">${!i.storage_path && (i.categoria === 'questoes' || i.categoria === 'flashcards' || i.categoria === 'simulado')
        ? `<button class="dl gold" data-jogo="${i.categoria}" data-sem="${i.semana_id}" data-mat="${i.id}">${i.categoria === 'questoes' ? 'Resolver' : i.categoria === 'simulado' ? 'Fazer simulado' : 'Praticar'}</button>${i.categoria !== 'flashcards' ? `<button class="dl alt ico" data-qpdf="${i.id}" data-t="${esc(i.titulo)}" data-n="${esc(nomeArq(i))}" aria-label="Baixar PDF" title="Baixar PDF">⬇</button>` : ''}`
        : !i.storage_path ? `<button class="dl gold" data-aula="${i.id}" data-t="${esc(i.titulo)}" data-n="${esc(nomeArq(i))}">${i.categoria === 'mapa' ? 'Ver mapa' : 'Ler aula'}</button><button class="dl alt ico" data-apdf="${i.id}" data-t="${esc(i.titulo)}" data-n="${esc(nomeArq(i))}" aria-label="Baixar PDF" title="Baixar PDF">⬇</button>`
        : `<button class="dl" data-ler="${i.id}" data-t="${esc(i.titulo)}" data-n="${esc(nomeArq(i))}">Abrir</button><button class="dl alt ico" data-baixar="${i.id}" data-t="${esc(i.titulo)}" data-n="${esc(nomeArq(i))}" aria-label="Baixar">⬇</button>`}</div></div>
      ${mapa ? `<div class="extra"><span>🧠 Mapa mental <em>(extra)</em></span>${mapa.storage_path ? `<button class="dl alt" data-ler="${mapa.id}" data-t="${esc(mapa.titulo)}" data-n="${esc(nomeArq(mapa))}">Ver</button><button class="dl alt ico" data-baixar="${mapa.id}" data-t="${esc(mapa.titulo)}" data-n="${esc(nomeArq(mapa))}" aria-label="Baixar">⬇</button>` : `<button class="dl alt" data-aula="${mapa.id}" data-t="${esc(mapa.titulo)}" data-n="${esc(nomeArq(mapa))}">Ver</button><button class="dl alt ico" data-apdf="${mapa.id}" data-t="${esc(mapa.titulo)}" data-n="${esc(nomeArq(mapa))}" aria-label="Baixar PDF" title="Baixar PDF">⬇</button>`}</div>` : ''}`;
  },
  // semana organizada em dias, com 2 disciplinas por dia
  dias(s) {
    if (porAula()) { // plataforma ou curso por aula: lista única, aula completa com o mapa ao lado, depois flashcards e questões
      if (ehCurso() && !MARCA.unidade && /Teoria completa/i.test(s.titulo || '')) { // curso por concurso: módulo da disciplina com os 4 itens, sempre nesta ordem
        const SEC = [['aula', '📘', 'Teoria completa', ['aula', 'legislacao']], ['questoes', '✍️', 'Questões comentadas', ['questoes', 'simulado']], ['mapa', '🧠', 'Mapas mentais', ['mapa']], ['flashcards', '🃏', 'Flashcards', ['flashcards']]];
        return SEC.map(([k, ic, nome, cats]) => { const its = s.itens.filter(i => cats.includes(i.categoria)).sort((x, y) => x.ordem - y.ordem);
          return `<div class="disc-h" style="margin-top:14px">${ic} ${nome}${its.length ? '' : ' <span class="tag soon">em produção</span>'}</div>` + (its.length ? its.map(i => this.item(i)).join('') : `<div class="wd" style="margin:2px 4px 8px">Em produção. Entra aqui assim que for revisado e aprovado.</div>`) }).join('') + s.itens.filter(i => !SEC.some(x => x[3].includes(i.categoria))).map(i => this.item(i)).join('');
      }
      const its = s.itens.slice().sort((a, b) => ORDEM_CAT.indexOf(a.categoria) - ORDEM_CAT.indexOf(b.categoria) || a.ordem - b.ordem);
      const mapas = its.filter(i => i.categoria === 'mapa'), pr = its.filter(i => i.categoria !== 'mapa'); let k = 0;
      return pr.map(i => this.item(i, i.categoria === 'aula' ? mapas[k++] : null)).join('') + mapas.slice(k).map(m => this.item(m)).join('');
    }
    const temDia = s.itens.some(i => i.dia) || !!s.plano;
    if (!temDia) return s.itens.map(i => this.item(i)).join('');
    const fe = this.d.feitos, html = [], passos = [];
    const prox = this.proxDia(s);
    for (let d = 1; d <= 6; d++) {
      const its = s.itens.filter(i => i.dia === d);
      const conta = its.filter(i => !EXTRAS.includes(i.categoria));
      const feitosD = conta.filter(i => fe.has(i.id)).length;
      const plano = d === 6 ? [] : ((s.plano && s.plano[d]) || []);
      const discs = d === 6 ? [] : [...new Set([...plano, ...its.map(i => i.disciplina || 'Geral')])];
      const ok = conta.length && feitosD === conta.length;
      const k = 'd' + s.id + d, aberto = this.abertas[k] ?? (d === prox);
      const estado = ok ? 'ok' : d === prox ? 'hoje' : '';
      const pill = ok ? '<span class="dpill ok">✓ Concluída</span>' : d === prox ? '<span class="dpill hoje">Próxima</span>' : !conta.length ? '<span class="dpill soon">Em breve</span>' : aberto ? `<span class="dpill">${feitosD}/${conta.length}</span>` : '';
      const chips = d === 6 ? '<span class="dchip sim">🏆 Simulado semanal · 2h30</span>' : discs.map(dn => `<span class="dchip" style="--dc:${corDisc(dn)}">${esc(dn)}</span>`).join('');
      let corpo = '';
      if (aberto) {
        if (!its.length) corpo = '<div class="wd dvazio">📦 O material deste dia está sendo preparado.</div>';
        else if (d === 6) corpo = `<div class="rot">⏱ Reserve 2h30 sem interrupção. O gabarito comentado aparece depois que você entregar.</div>` + its.map(i => this.item(i)).join('');
        else corpo = `<div class="rot">⏱ Cerca de 4h · comece pela revisão dos flashcards e depois estude as 2 disciplinas (aula + questões).</div>` + discs.map(dn => {
          const di = its.filter(i => (i.disciplina || 'Geral') === dn);
          const cor = corDisc(dn);
          if (!di.length) return `<div class="dsec" style="--dc:${cor}"><div class="disc-h"><i></i>${esc(dn)}</div><div class="wd" style="margin:4px 0 2px">📦 Material em preparação.</div></div>`;
          const mapas = di.filter(i => i.categoria === 'mapa');
          const princ = di.filter(i => i.categoria !== 'mapa').sort((a, b) => ORDEM_CAT.indexOf(a.categoria) - ORDEM_CAT.indexOf(b.categoria) || a.ordem - b.ordem);
          const cf = princ.filter(i => fe.has(i.id)).length;
          let usado = false;
          return `<div class="dsec" style="--dc:${cor}"><div class="disc-h"><i></i>${esc(dn)}<span>${cf}/${princ.length}</span></div>` + princ.map(i => { const m = !usado && i.categoria === 'aula' ? mapas[0] : null; if (m) usado = true; return this.item(i, m) }).join('') + (!usado ? mapas.map(m => this.item(m)).join('') : '') + '</div>';
        }).join('');
      }
      const pct = conta.length ? Math.round(feitosD / conta.length * 100) : 0;
      passos.push(`<button class="passo ${estado} ${aberto ? 'sel' : ''} ${!conta.length ? 'vazio' : ''}" data-dia="${s.id}|${d}" aria-label="Etapa ${d}"><span class="pc" style="--p:${pct}"><b>${ok ? '✓' : d === 6 ? '🏆' : d}</b></span><small>${d === 6 ? 'Simulado' : 'Etapa ' + d}</small></button>`);
      html.push(`<div class="dia ${estado} ${d === 6 ? 'd6' : ''} ${aberto ? 'aberto' : ''}" id="dia-${s.id}-${d}"><button class="btnhead" data-toggle="${k}">
        <div class="ddot"><small>ETAPA</small>${ok ? '✓' : d}</div>
        <div class="dinfo"><div class="dlbl">Etapa ${d}</div><div class="dchips">${chips}</div></div>
        <div class="dright">${pill}<span class="seta">${aberto ? '▴' : '▾'}</span></div></button>
        ${conta.length && !ok && pct > 0 && aberto ? `<div class="dbar"><div style="width:${pct}%"></div></div>` : ''}${corpo}</div>`);
    }
    const sem = s.itens.filter(i => !i.dia);
    if (sem.length) html.push(`<div class="disc-h" style="margin-top:14px">Extras da semana</div>` + sem.map(i => this.item(i)).join(''));
    return `<div class="passos">${passos.join('')}</div><div class="dias">${html.join('')}</div>`;
  },
  proxDia(s) {
    for (let d = 1; d <= 6; d++) { const c = s.itens.filter(i => i.dia === d && !EXTRAS.includes(i.categoria)); if (c.length && !c.every(i => this.d.feitos.has(i.id))) return d }
    return 0;
  },
  // cabeçalho da semana: faixa azul com número, título e anel de progresso
  semHead(s, toggle, aberto) {
    const pct = s.conta.length ? Math.round(s.feitosN / s.conta.length * 100) : 0;
    const t = String(s.titulo || ''), [ciclo, resto] = t.includes(' · ') ? [t.split(' · ')[0], t.split(' · ').slice(1).join(' · ')] : ['', t];
    const inner = `<div style="flex:1;min-width:0;text-align:left"><div class="slbl">SEMANA ${s.numero}${ciclo ? ' · ' + esc(ciclo.toUpperCase()) : ''}${s.concluida ? ' · <span>✓ CONCLUÍDA</span>' : ''}</div><div class="stit">${esc(resto)}</div><div class="ssub">${s.feitosN} de ${s.conta.length} itens concluídos</div></div>
      <div class="sring ${s.concluida ? 'ok' : ''}" style="--p:${pct}"><b>${s.concluida ? '✓' : pct + '%'}</b></div>${toggle ? `<span class="seta">${aberto ? '▴' : '▾'}</span>` : ''}`;
    return toggle ? `<button class="shead btnhead" data-toggle="${s.id}">${inner}</button>` : `<div class="shead">${inner}</div>`;
  },
  // --- cronograma pessoal: encaixa os dias da trilha (4h cada) na rotina do aluno
  nomeDia(s, d) {
    const its = s.itens.filter(i => i.dia === d), plano = (s.plano && s.plano[d]) || [];
    const discs = plano.length ? plano : [...new Set(its.map(i => i.disciplina || 'Geral'))];
    return discs.length ? discs.join(' + ') : (DIA_NOME[d] || 'Em preparação');
  },
  fila() {
    const fe = this.d.feitos, q = [];
    for (const s of this.d.semanas.filter(x => x.aberta)) for (let d = 1; d <= 6; d++) {
      const c = s.itens.filter(i => i.dia === d && !EXTRAS.includes(i.categoria)); if (!c.length) continue;
      const ok = c.filter(i => fe.has(i.id)).length; if (ok === c.length) continue;
      q.push({ s, d, nome: this.nomeDia(s, d), falta: Math.max(0.5, Math.round(HORAS_DIA * (1 - ok / c.length) * 2) / 2), comecou: ok > 0 });
    }
    return q;
  },
  agenda() {
    const cr = this.d.crono; if (!cr) return null;
    const q = this.fila(), out = []; let dt = hoje();
    for (let n = 0; n < 90 && q.length && out.length < 30; n++, dt = addDias(dt, 1)) {
      if (!cr.dias.includes(dt.getDay())) continue;
      let cap = cr.horas; const blocos = [];
      while (cap > 0 && q.length) {
        const u = q[0], h = Math.min(cap, u.falta);
        blocos.push({ s: u.s, d: u.d, nome: u.nome, h, cont: u.comecou });
        u.falta -= h; cap -= h; u.comecou = true; if (u.falta <= 0) q.shift();
      }
      out.push({ dt, blocos });
    }
    return { out, total: this.fila().length, fim: !q.length && out.length ? out[out.length - 1].dt : null };
  },
  hrs(h) { return (h % 1 ? String(h).replace('.', ',') : h) + 'h' },
  cardCrono() {
    const cr = this.d.crono; if (cr === undefined || porAula()) return '';
    if (this.editCrono || !cr) {
      const dr = this.cdraft || (this.cdraft = { dias: new Set(cr ? cr.dias : [1, 2, 3, 4, 5]), horas: cr ? cr.horas : 4 });
      if (!this.editCrono) return `<div class="card crono"><div class="cr-h"><span class="cr-ic">📅</span><div style="flex:1"><b>Monte seu cronograma</b><small>Diga em quais dias e quantas horas você consegue estudar. A plataforma organiza a trilha na sua rotina.</small></div></div><button class="btn" style="margin-top:12px" data-crono="editar">Montar meu cronograma</button></div>`;
      const sem = dr.horas * dr.dias.size;
      return `<div class="card crono"><div class="wt">📅 Meu cronograma</div>
        <div class="wd" style="margin:10px 0 6px">Em quais dias você estuda?</div>
        <div class="cr-dias">${[1, 2, 3, 4, 5, 6, 0].map(i => `<button class="${dr.dias.has(i) ? 'on' : ''}" data-cdia="${i}">${SEMANA_CURTA[i]}</button>`).join('')}</div>
        <div class="wd" style="margin:12px 0 6px">Quantas horas por dia?</div>
        <div class="cr-dias">${[1, 1.5, 2, 3, 4, 5, 6].map(h => `<button class="${dr.horas === h ? 'on' : ''}" data-chora="${h}">${this.hrs(h)}</button>`).join('')}</div>
        <div class="cr-tot ${sem < HORAS_DIA * 6 ? 'baixo' : ''}">${this.hrs(sem)} por semana · cada semana da trilha pede cerca de ${HORAS_DIA * 6}h${sem < HORAS_DIA * 6 ? '. Com menos horas, você vai precisar de mais de 7 dias por semana da trilha.' : '.'}</div>
        <div style="display:flex;gap:8px;margin-top:12px"><button class="btn" style="margin:0" data-crono="salvar">Salvar</button>${cr ? '<button class="btn sec2" style="margin:0" data-crono="cancelar">Cancelar</button>' : ''}</div></div>`;
    }
    const ag = this.agenda(), h0 = hoje(), diasTxt = [1, 2, 3, 4, 5, 6, 0].filter(i => cr.dias.includes(i)).map(i => SEMANA_CURTA[i]).join(', ');
    let html = `<div class="card crono"><div class="cr-h"><span class="cr-ic">📅</span><div style="flex:1"><b>Meu cronograma</b><small>${diasTxt} · ${this.hrs(cr.horas)} por dia</small></div><button class="lnk" data-crono="editar">Editar</button></div>`;
    if (!ag.total) {
      const prox = this.d.semanas.find(x => !x.aberta);
      return html + `<div class="cr-hoje ok"><b>Tudo em dia! 🎉</b><small>${prox ? `A Semana ${prox.numero} chega em ${fmt(prox.lib)}. Até lá, use a revisão de flashcards e o caderno de erros.` : 'Você concluiu todo o conteúdo liberado.'}</small></div></div>`;
    }
    const bloco = (b, botao) => `<div class="cr-b"><div style="flex:1"><div class="cr-n">${esc(b.nome)}</div><div class="wd">Semana ${b.s.numero} · Etapa ${b.d}${b.cont ? ' (continuação)' : ''} · ${this.hrs(b.h)}</div></div>${botao ? `<button class="dl gold" data-abrirdia="${b.s.id}|${b.d}">Estudar</button>` : ''}</div>`;
    const prim = ag.out[0], ehHoje = prim && +prim.dt === +h0;
    html += ehHoje ? `<div class="cr-hoje"><div class="cr-lbl">HOJE</div>${prim.blocos.map(b => bloco(b, true)).join('')}</div>`
      : `<div class="cr-hoje folga"><b>Hoje é dia de descanso 😌</b><small>${prim ? `Próximo estudo: ${SEMANA_LONGA[prim.dt.getDay()]}, ${fmt(prim.dt)}.` : ''} Se sobrar um tempo, faça a revisão de flashcards.</small></div>`;
    const resto = ag.out.slice(ehHoje ? 1 : 0, (ehHoje ? 1 : 0) + (this.crMais ? 10 : 3));
    if (resto.length) html += `<div class="cr-lista">${resto.map(x => `<div class="cr-dia"><div class="cr-data"><b>${SEMANA_CURTA[x.dt.getDay()]}</b><span>${fmt(x.dt)}</span></div><div class="cr-txt">${x.blocos.map(b => `<span>Etapa ${b.d}${b.cont ? ' (cont.)' : ''}</span> ${esc(b.nome)}`).join('<br>')}</div><small>${this.hrs(x.blocos.reduce((a, b) => a + b.h, 0))}</small></div>`).join('')}</div>`;
    if (ag.out.length > (ehHoje ? 4 : 3)) html += `<button class="cr-mais" data-crono="mais">${this.crMais ? 'Ver menos ▴' : 'Ver mais dias ▾'}</button>`;
    const prox = this.d.semanas.find(x => !x.aberta);
    if (ag.fim) {
      const atrasa = prox && ag.fim >= prox.lib;
      html += `<div class="cr-prev ${atrasa ? 'atraso' : ''}">${atrasa ? `⚠️ No seu ritmo, você termina o conteúdo liberado em ${fmt(ag.fim)}, depois da chegada da Semana ${prox.numero} (${fmt(prox.lib)}). Se puder, aumente um dia ou uma hora no cronograma.` : `✅ No seu ritmo, você termina o conteúdo liberado em ${fmt(ag.fim)}${prox ? `, antes da Semana ${prox.numero} chegar (${fmt(prox.lib)})` : ''}.`}</div>`;
    }
    return html + '</div>';
  },
  barra(pct, txt) { return `<div class="pbar"><div style="width:${pct}%"></div></div>${txt ? `<div class="ptxt">${txt}</div>` : ''}` },
  vencimento() {
    const m = this.trilha.mat; if (!m.vence_em) return '';
    if (ehCurso()) return `<div class="assin"><div class="assin-h"><span class="assin-ic">✅</span><div style="flex:1;text-align:left"><b>Curso liberado</b><small>acesso até ${dataLocal(m.vence_em).toLocaleDateString('pt-BR')} · faltam ${diasAte(m.vence_em)} dias</small></div></div></div>`;
    const d = diasAte(m.vence_em), urg = d <= 5, ab = this.renovarAberto || urg;
    const tz = encodeURIComponent('Oi Haroldo! Fiz o Pix da renovação da Turma (' + usuario.email + '). Segue o comprovante:');
    return `<div class="assin ${urg ? 'urg' : ''}"><button class="assin-h" id="bRenovar">
      <span class="assin-ic">${urg ? '⏰' : '✅'}</span><div style="flex:1;text-align:left"><b>${urg ? (d === 0 ? 'Sua assinatura vence hoje' : `Sua assinatura vence em ${d} dia${d > 1 ? 's' : ''}`) : 'Assinatura ativa'}</b><small>válida até ${dataLocal(m.vence_em).toLocaleDateString('pt-BR')}${urg ? '' : ` · faltam ${d} dias`}</small></div>
      <span class="assin-btn">${ab ? 'Fechar' : 'Renovar'}</span></button>
      ${ab ? `<div class="assin-c">${cfg.chave_pix ? `<div>Renove com Pix (${esc(cfg.valor_mensal || '')}):</div><div class="pix"><code>${esc(cfg.chave_pix)}</code><button class="dl" data-copia="${esc(cfg.chave_pix)}">Copiar Pix</button></div>${cfg.nome_pix ? `<div class="wd">Nome: ${esc(cfg.nome_pix)}</div>` : ''}` : '<div>Fale com o Haroldo para receber os dados do Pix.</div>'}
        <a class="wa" href="https://wa.me/${esc(cfg.whatsapp || '5565996818656')}?text=${tz}" target="_blank" rel="noopener">Enviar comprovante no WhatsApp</a>
        <div class="wd" style="margin-top:6px">Assim que o Haroldo confirmar, sua assinatura ganha mais 30 dias.</div></div>` : ''}</div>`;
  },
  vencimentoAntigo() {
    const m = this.trilha.mat; if (!m.vence_em || ehCurso()) return '';
    const d = diasAte(m.vence_em); if (d > 3) return '';
    const quando = d === 0 ? '<b>vence hoje</b>' : `vence em <b>${d} dia${d > 1 ? 's' : ''}</b> (${fmt(dataLocal(m.vence_em))})`;
    return `<div class="alerta venc">⏰ Sua mensalidade ${quando}. Renove para não perder o acesso.
      ${cfg.chave_pix ? `<div class="pix"><code>${esc(cfg.chave_pix)}</code><button class="dl" data-copia="${esc(cfg.chave_pix)}">Copiar Pix</button></div><div style="margin-top:6px">${esc(cfg.valor_mensal || '')}${cfg.nome_pix ? ' · ' + esc(cfg.nome_pix) : ''} · envie o comprovante no WhatsApp.</div>` : ''}</div>`;
  },

  // painel resumido no topo azul da tela Início
  topo() {
    const { semanas, edital } = this.d, a = this.atual, ch = [];
    const ds = hoje().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
    if (edital?.data_prova) { const f = diasAte(edital.data_prova); if (f >= 0) ch.push(`<span class="tchip"><b>${f}</b> dias p/ prova</span>`) }
    if (edital) ch.push(`<button class="tchip" data-ir="edital"><b>${edital.pct}%</b> do edital ›</button>`);
    ch.push(`<span class="tchip"><b>${semanas.filter(s => s.concluida).length}/${semanas.filter(s => s.aberta).length}</b> semanas concluídas</span>`);
    const pct = a && a.conta.length ? Math.round(a.feitosN / a.conta.length * 100) : 0;
    $('prog').innerHTML = `<div class="tdata">${ds.charAt(0).toUpperCase() + ds.slice(1)}</div>${a ? `<div class="tsem"><small>Semana ${a.numero}: ${a.feitosN} de ${a.conta.length} itens</small><b>${pct}%</b></div><div class="bar"><div style="width:${pct}%"></div></div>` : ''}<div class="tchips">${ch.join('')}</div>`;
    $('prog').classList.remove('hidden');
    $('prog').querySelectorAll('[data-ir]').forEach(b => b.onclick = () => this.ir(b.dataset.ir));
  },

  // --- telas
  tela_inicio() {
    const { semanas, avisos, edital } = this.d, a = this.atual, h = hoje();
    const venc = this.trilha.mat.vence_em ? diasAte(this.trilha.mat.vence_em) : 99;
    let html = (venc <= 7 ? this.vencimento() : '') + this.cardCrono();
    if (!ls.get('comoFunciona')) html += !this.expAberto ? `<div class="explica mini"><button class="exp-h" id="bAbrirExp">❔ <b>Como funciona a Turma</b><span>ver ▾</span></button><button class="x" id="bFecharExp" aria-label="Fechar">×</button></div>` : `<div class="explica"><button class="x" id="bFecharExp" aria-label="Fechar">×</button><b>Como funciona a Turma</b>
      ${ehCurso() && !MARCA.unidade ? `<ol><li>O curso está organizado <b>por disciplina</b>: primeiro a <b>teoria completa</b> em PDF, com os mapas mentais, depois as <b>questões comentadas</b>.</li>
      <li>Tudo já está liberado. Siga a ordem dos módulos ou vá direto à disciplina que quiser.</li>
      <li>Toque no <b>círculo</b> de cada item para marcar como concluído.</li>
      <li>Ao concluir um módulo de teoria, os assuntos são marcados no seu <b>Edital vivo</b>.</li></ol></div>` : `<ol><li>Toda semana libera um <b>pacote novo</b>, dividido em <b>6 etapas</b> de cerca de 4h, com 2 disciplinas por etapa. Você encaixa as etapas na sua rotina pelo cronograma.</li>
      <li>Em cada etapa: <b>revisão</b> (flashcards), <b>Aula Completa</b> (teoria + lei seca) e <b>questões</b>. O mapa mental é extra.</li>
      <li>Toque no <b>círculo</b> de cada item para marcar como concluído.</li>
      <li>Ao concluir a semana, os assuntos são marcados no seu <b>Edital vivo</b>.</li>
      <li>Os <b>cadeados</b> mostram o que vem pela frente e quando chega.</li></ol></div>`}`;
    const { revisar, novos, erros } = this.d;
    let side = '';
    const ata = !(revisar || novos || erros) ? '' : `<div class="atalhos">
      ${revisar || novos ? `<button class="atalho a1" data-jogo="flashcards" data-sem="todas"><span>🃏</span><div><b>Revisão do dia</b><small>${revisar ? revisar + ' card' + (revisar > 1 ? 's' : '') + ' para revisar' : ''}${revisar && novos ? ' · ' : ''}${novos ? novos + ' novo' + (novos > 1 ? 's' : '') : ''}</small></div></button>` : ''}
      ${erros ? `<button class="atalho a2" data-jogo="erros" data-sem="todas"><span>📕</span><div><b>Caderno de erros</b><small>${erros} questão${erros > 1 ? 'ões' : ''} para refazer</small></div></button>` : ''}</div>`;
    html += ata.replace('atalhos', 'atalhos so-cel');
    if (a) {
      const pct = a.conta.length ? Math.round(a.feitosN / a.conta.length * 100) : 0;
      html += `<div class="sec">Estude esta semana</div><div class="card now semana">${this.semHead(a, false)}
        <div class="sbody">${a.itens.length ? this.dias(a) : '<div class="wd" style="margin-top:8px">O material desta semana está sendo preparado. Fique de olho no mural!</div>'}</div></div>`;
      const pend = semanas.filter(s => s.aberta && s !== a && !s.concluida && s.conta.length);
      if (pend.length) html += `<div class="alerta pend">📌 Você tem ${pend.length} semana${pend.length > 1 ? 's' : ''} anterior${pend.length > 1 ? 'es' : ''} com itens pendentes. <button class="lnk" data-ir="materiais">Ver materiais ›</button></div>`;
    }
    const prox = semanas.filter(s => !s.aberta).slice(0, 3);
    side += ata.replace('atalhos', 'atalhos so-pc');
    if (prox.length) side += `<div class="sec">Próximas semanas</div><div class="card">${prox.map(s => { const d = Math.round((s.lib - h) / 864e5); return `<div class="prox"><span class="cad">🔒</span><div style="flex:1"><div class="wt" style="font-size:14px">Semana ${s.numero} · ${esc(s.titulo)}</div><div class="wd">${d <= 0 ? 'chega hoje' : `chega em ${fmt(s.lib)} · ${d === 1 ? 'falta 1 dia' : `faltam ${d} dias`}`}</div></div></div>` }).join('')}</div>`;
    if (avisos.length) side += `<div class="sec">Avisos do Haroldo</div>` + avisos.slice(0, 3).map(av => this.aviso(av)).join('');
    side += cartaoInstalar();
    return `<div class="home"><div class="hmain">${html}</div><div class="hside">${side}</div></div>`;
  },
  aviso(a) { return `<div class="aviso"><h4>📌 ${esc(a.titulo)}</h4>${a.texto ? `<p>${esc(a.texto)}</p>` : ''}${a.link ? `<a href="${esc(a.link)}" target="_blank" rel="noopener">Abrir link ›</a>` : ''}<div class="wd" style="margin-top:4px;font-size:11px">${new Date(a.criado_em).toLocaleDateString('pt-BR')}</div></div>` },

  tela_materiais() {
    const porModulo = ehCurso() && !MARCA.unidade, abertas = this.d.semanas.filter(s => s.aberta);
    if (!porModulo) abertas.reverse();
    const cats = ORDEM_CAT.filter(k => abertas.some(s => s.itens.some(i => i.categoria === k)));
    let html = `<div class="chips"><button data-filtro="todos" class="${this.filtro === 'todos' ? 'on' : ''}">Tudo</button>${cats.map(k => `<button data-filtro="${k}" class="${this.filtro === k ? 'on' : ''}">${CAT[k][0]} ${CAT[k][1]}</button>`).join('')}</div>`;
    html += abertas.map((s, idx) => {
      const itens = s.itens.filter(i => this.filtro === 'todos' || i.categoria === this.filtro);
      if (this.filtro !== 'todos' && !itens.length) return '';
      const aberto = this.abertas[s.id] ?? (porModulo ? s === this.atual : idx === 0);
      return `<div class="card ${s === this.atual ? 'now' : s.concluida ? 'ok' : ''} semana ${aberto ? 'aberta' : 'fechada'}">${this.semHead(s, true, aberto)}
        ${aberto ? '<div class="sbody">' + (itens.length || (s.plano && this.filtro === 'todos') ? (this.filtro === 'todos' ? this.dias(s) : itens.map(i => this.item(i)).join('')) : '<div class="wd" style="margin-top:8px">Material em preparação.</div>') + '</div>' : ''}</div>`;
    }).join('');
    const bloq = this.d.semanas.filter(s => !s.aberta).length;
    if (bloq) html += `<div class="wd" style="text-align:center;margin:10px">🔒 Mais ${bloq} semana${bloq > 1 ? 's' : ''} chegando. Veja as datas no Início.</div>`;
    return html;
  },

  meuEdital() {
    const P = this.pedidos || [], f = this.formEd;
    const lista = P.map(p => { const st = PED_ST[p.status] || PED_ST.recebido; return `<div class="ped"><div class="ped-h"><div style="flex:1;min-width:0"><div class="wt" style="font-size:14px">${esc(p.concurso)}</div><div class="wd">${esc(p.cargo)} · enviado em ${new Date(p.criado_em).toLocaleDateString('pt-BR')}</div></div><span class="pst ${p.status}">${st[0]} ${st[1]}</span></div>
      <div class="pstep">${['recebido', 'analise', 'montando', 'pronto'].map((k, i) => `<i class="${i <= PED_ORD.indexOf(p.status) ? 'on' : ''}"></i>`).join('')}</div>
      ${p.resposta ? `<div class="pres"><b>Haroldo:</b> ${esc(p.resposta)}</div>` : `<div class="wd" style="margin-top:6px">${st[2]}</div>`}</div>` }).join('');
    if (f) return `<div class="card pf medf"><div class="wt">📤 Enviar meu edital</div>
      <label>Concurso</label><input id="eConc" maxlength="200" placeholder="Ex.: Prefeitura de Sorriso/MT 2027">
      <label>Cargo</label><input id="eCargo" maxlength="200" placeholder="Ex.: Técnico de Enfermagem">
      <label>Data da prova (se já tiver)</label><input id="eData" type="date">
      <label>Edital em PDF</label><input id="eArq" type="file" accept="application/pdf">
      <label>ou link do edital</label><input id="eLink" maxlength="500" placeholder="https://…">
      <label>Observação (opcional)</label><textarea id="eObs" maxlength="1000" placeholder="Ex.: a prova tem 40 questões, 10 de Português"></textarea>
      <button class="btn" id="eEnviar">Enviar edital</button><button class="lnk" id="eCanc" style="display:block;margin:10px auto 0">Cancelar</button></div>`;
    return `<div class="card medital"><div class="me-top"><span class="me-ic">🎯</span><div style="flex:1"><div class="wt">Estude pelo edital do seu concurso</div>
      <div class="wd">Envie o edital da sua prova. O Haroldo confere o conteúdo programático e organiza as aulas da Turma na ordem do seu edital. O que ainda não tiver aula entra na fila de produção.</div></div></div>
      ${lista}<button class="btn" id="eNovo">${P.length ? '+ Enviar outro edital' : '📤 Enviar meu edital'}</button></div>`;
  },
  async enviarEdital(b) {
    const conc = $('eConc').value.trim(), cargo = $('eCargo').value.trim(), link = $('eLink').value.trim(), arq = $('eArq').files[0];
    if (conc.length < 3 || cargo.length < 2) { toast('Preencha o concurso e o cargo.'); return }
    if (!arq && !/^https?:\/\//i.test(link)) { toast('Anexe o PDF do edital ou cole o link.'); return }
    if (arq && arq.size > 15 * 1048576) { toast('O PDF passa de 15 MB. Envie o link do edital.'); return }
    b.disabled = true; b.textContent = 'Enviando…';
    let arquivo = null;
    if (arq) {
      arquivo = `${usuario.id}/${Date.now()}.pdf`;
      const up = await sb.storage.from('editais').upload(arquivo, arq, { contentType: 'application/pdf' });
      if (up.error) { toast('Erro no envio: ' + up.error.message); b.disabled = false; b.textContent = 'Enviar edital'; return }
    }
    const r = await sb.from('pedidos_edital').insert({ plataforma: PLAT, concurso: conc, cargo, data_prova: $('eData').value || null, link: link || null, arquivo, obs: $('eObs').value.trim() || null }).select().single();
    if (r.error) { toast('Erro: ' + r.error.message); b.disabled = false; b.textContent = 'Enviar edital'; return }
    this.pedidos.unshift(r.data); this.formEd = false;
    toast('Edital enviado! O Haroldo vai analisar.'); this.render();
    const msg = `Oi Haroldo! Enviei meu edital na ${MARCA.turma}: ${conc} (${cargo}).`;
    setTimeout(() => { if (confirm('Quer avisar o Haroldo no WhatsApp?')) window.open('https://wa.me/' + (cfg.whatsapp || '5565996818656') + '?text=' + encodeURIComponent(msg), '_blank') }, 400);
  },

  tela_edital() {
    const e = this.d.edital, me = this.meuEdital();
    if (!e) return me;
    let html = me + `<div class="card edtop"><div class="ring" style="--p:${e.pct}"><span>${e.pct}%</span></div><div style="flex:1"><div class="wt">${esc(e.nome)}</div>
      <div class="wd">${e.ok} de ${e.total} tópicos estudados${e.data_prova && diasAte(e.data_prova) >= 0 ? ` · prova em ${diasAte(e.data_prova)} dias` : ''}</div></div></div>
      <div class="wd" style="margin:0 4px 12px">Os tópicos são marcados sozinhos quando você conclui a semana correspondente. Estudou por conta própria? Toque no tópico para marcar.</div>`;
    const foco = [...e.disc].filter(d => d.tops.length && d.pct < 100).sort((a, b) => a.pct - b.pct).slice(0, 2);
    if (foco.length) html += `<div class="foco"><span>🎯</span><div><b>Onde focar agora</b><small>${foco.map(d => `${esc(d.nome)} (${d.pct}%)`).join(' e ')} ${foco.length > 1 ? 'estão' : 'está'} com menos tópicos estudados.</small></div></div>`;
    html += '<div class="dgrid">' + e.disc.map(d => {
      const aberto = this.abertas[d.id];
      return `<div class="card disc" style="--dc:${corDisc(d.nome)}"><button class="btnhead" data-toggle="${d.id}"><div style="flex:1;text-align:left"><div class="wt" style="font-size:14px">${esc(d.nome)}</div>${this.barra(d.pct, `${d.ok}/${d.tops.length} tópicos · ${d.pct}%`)}</div><span class="seta">${aberto ? '▴' : '▾'}</span></button>
        ${aberto ? `<div class="tops">${d.tops.map(t => `<button class="etop ${t.auto || t.manual ? 'ok' : ''} ${t.auto ? 'auto' : ''}" data-topico="${t.id}" ${t.auto ? 'disabled' : ''}><span class="chk sm">${t.auto || t.manual ? '✓' : ''}</span><span>${esc(t.texto)}${t.auto ? ' <em>(pela trilha)</em>' : ''}</span></button>`).join('')}</div>` : ''}</div>`;
    }).join('') + '</div>';
    return html;
  },

  tela_leis() {
    const L = this.d.leis;
    if (!L.length) return `<div class="empty card"><h3>⚖️ Legislação</h3><p>Em breve aqui você vai encontrar todas as leis do seu edital.</p></div>`;
    const grupos = [...new Set(L.map(l => l.grupo))];
    return `<div class="explica" style="margin-bottom:10px"><b>Lei seca completa do edital</b><br>Na Aula Completa você estuda os artigos de cada assunto. Aqui fica a lei inteira, sempre pelo texto oficial e atualizado.</div>
      <div class="pf"><input id="buscaLei" placeholder="🔎 Buscar lei (ex.: drogas, 11.343)" autocomplete="off"></div>
      ${grupos.map(g => `<div class="lgrupo"><div class="sec">${esc(g)}</div><div class="card">${L.filter(l => l.grupo === g).map(l => `<div class="lei" data-busca="${esc((l.nome + ' ' + (l.numero || '') + ' ' + g).toLowerCase())}"><span class="lic">⚖️</span>
        <div style="flex:1"><div class="inm">${esc(l.nome)}</div><div class="wd">${esc(l.numero || '')}${l.conferida_em ? ' · conferida em ' + dataLocal(l.conferida_em).toLocaleDateString('pt-BR') : ''}</div></div>
        ${l.url_oficial ? `<a class="dl" href="${esc(l.url_oficial)}" target="_blank" rel="noopener">Ler ↗</a>` : '<span class="tag">em breve</span>'}</div>`).join('')}</div></div>`).join('')}
      <div class="wd" style="text-align:center;margin:10px">Texto oficial do Planalto, sempre na versão atualizada.</div>`;
  },

  tela_conta() {
    const m = this.trilha.mat, d = m.vence_em ? diasAte(m.vence_em) : null;
    const nome = usuario.user_metadata?.nome || '';
    const ini = (nome || usuario.email).trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
    return `<div class="card perfil"><div class="avatar">${esc(ini)}</div><div style="flex:1;min-width:0"><div class="wt">${esc(nome || 'Aluno')}</div><div class="wd" style="overflow:hidden;text-overflow:ellipsis">${esc(usuario.email)}</div><span class="tag okk" style="margin-top:6px;display:inline-block">${esc(this.trilha.nome)}</span></div></div>
      <div class="card"><div class="sec" style="margin-top:0">${ehCurso() ? 'Seu curso' : 'Sua assinatura'}</div>
        <div class="linha"><span>Trilha</span><b>${esc(this.trilha.nome)}</b></div>
        <div class="linha"><span>Cronograma</span><b>${this.d.crono ? [1, 2, 3, 4, 5, 6, 0].filter(i => this.d.crono.dias.includes(i)).map(i => SEMANA_CURTA[i]).join(', ') + ' · ' + this.hrs(this.d.crono.horas) : 'não montado'} <button class="lnk" data-crono="editar">${this.d.crono ? 'Editar' : 'Montar'}</button></b></div>
        <div class="linha"><span>Aluno desde</span><b>${fmt(dataLocal(m.inicio))}</b></div>
        ${m.vence_em ? `<div class="linha"><span>${ehCurso() ? 'Acesso até' : 'Próximo vencimento'}</span><b>${dataLocal(m.vence_em).toLocaleDateString('pt-BR')} ${d <= 3 ? '<span class="tag new">em ' + d + 'd</span>' : '<span class="tag okk">em dia</span>'}</b></div>` : ''}
        ${cfg.chave_pix && !ehCurso() ? `<div class="alerta venc" style="margin:10px 0 0">Para renovar (${esc(cfg.valor_mensal || '')}):<div class="pix"><code>${esc(cfg.chave_pix)}</code><button class="dl" data-copia="${esc(cfg.chave_pix)}">Copiar Pix</button></div></div>` : ''}
        <a class="wa" style="display:block;text-align:center" href="https://wa.me/${esc(cfg.whatsapp || '5565996818656')}" target="_blank" rel="noopener">Falar com o Haroldo</a></div>
      ${cartaoInstalar()}
      <div class="card pf"><div class="wt">Trocar senha</div><input id="novaSenha" type="password" placeholder="Nova senha (mínimo 6 caracteres)" style="margin-top:8px"><button class="btn" id="bSenha">Salvar nova senha</button></div>
      <button class="btn" style="background:#fff;color:var(--red);border:1px solid var(--line)" id="bSair2">Sair da conta</button>`;
  },

  // --- ações
  ligar(c) {
    c.querySelectorAll('[data-ler]').forEach(b => b.onclick = () => Leitor.abrir(b.dataset.ler, b.dataset.t, b.dataset.n));
    c.querySelectorAll('[data-aula]').forEach(b => b.onclick = () => Aula.abrir(b.dataset.aula, b.dataset.t, b.dataset.n));
    c.querySelectorAll('[data-baixar]').forEach(b => b.onclick = () => Leitor.baixarDireto(b, b.dataset.baixar, b.dataset.n || b.dataset.t));
    c.querySelectorAll('[data-apdf]').forEach(b => b.onclick = async () => { await Aula.abrir(b.dataset.apdf, b.dataset.t, b.dataset.n); setTimeout(() => $('aPdf') && $('aPdf').click(), 700) });
    c.querySelectorAll('[data-qpdf]').forEach(b => b.onclick = () => Quiz.pdf(b.dataset.qpdf, b.dataset.t, b.dataset.n));
    c.querySelectorAll('[data-feito]').forEach(b => b.onclick = () => this.alternarFeito(b.dataset.feito, b));
    c.querySelectorAll('[data-jogo]').forEach(b => b.onclick = () => b.dataset.jogo === 'flashcards' ? Flash.abrir(b.dataset.sem, b.dataset.mat) : b.dataset.jogo === 'simulado' ? Prova.abrir(b.dataset.mat) : Quiz.abrir(b.dataset.sem, b.dataset.mat, b.dataset.jogo === 'erros'));
    c.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => this.ir(b.dataset.ir));
    c.querySelectorAll('[data-filtro]').forEach(b => b.onclick = () => { this.filtro = b.dataset.filtro; this.render() });
    c.querySelectorAll('[data-toggle]').forEach(b => b.onclick = () => {
      const k = b.dataset.toggle, era = b.closest('.dia')?.classList.contains('aberto');
      if (k.startsWith('d') && b.closest('.dia')) { const sid = k.slice(1, -1); for (let d = 1; d <= 6; d++) this.abertas['d' + sid + d] = false; this.abertas[k] = !era }
      else this.abertas[k] = !(this.abertas[k] ?? (this.aba === 'materiais' && (ehCurso() && !MARCA.unidade ? this.atual?.id : this.d.semanas.filter(s => s.aberta).slice(-1)[0]?.id) === k));
      this.render();
      if (!era && b.closest('.dia')) setTimeout(() => document.querySelector(`[data-toggle="${k}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
    });
    c.querySelectorAll('[data-dia]').forEach(b => b.onclick = () => { const [sid, d] = b.dataset.dia.split('|'); for (let i = 1; i <= 6; i++) this.abertas['d' + sid + i] = i === +d; this.render(); setTimeout(() => $(`dia-${sid}-${d}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30) });
    c.querySelectorAll('[data-topico]').forEach(b => b.onclick = () => this.alternarTopico(b.dataset.topico, b));
    if ($('buscaLei')) $('buscaLei').oninput = e => { const q = e.target.value.toLowerCase().trim(); c.querySelectorAll('.lei').forEach(x => x.style.display = !q || x.dataset.busca.includes(q) ? '' : 'none'); c.querySelectorAll('.lgrupo').forEach(g => g.style.display = [...g.querySelectorAll('.lei')].some(x => x.style.display !== 'none') ? '' : 'none') };
    c.querySelectorAll('[data-cdia]').forEach(b => b.onclick = () => { const i = +b.dataset.cdia, s = this.cdraft.dias; s.has(i) ? s.size > 1 && s.delete(i) : s.add(i); this.render() });
    c.querySelectorAll('[data-chora]').forEach(b => b.onclick = () => { this.cdraft.horas = +b.dataset.chora; this.render() });
    c.querySelectorAll('[data-crono]').forEach(b => b.onclick = () => this.acaoCrono(b.dataset.crono, b));
    c.querySelectorAll('[data-abrirdia]').forEach(b => b.onclick = () => this.abrirDia(...b.dataset.abrirdia.split('|')));
    if ($('bRenovar')) $('bRenovar').onclick = () => { this.renovarAberto = !this.renovarAberto; this.render() };
    if ($('bAbrirExp')) $('bAbrirExp').onclick = () => { this.expAberto = true; this.render() };
    if ($('bFecharExp')) $('bFecharExp').onclick = () => { ls.set('comoFunciona', '1'); this.render() };
    if ($('bSenha')) $('bSenha').onclick = async () => { const s = $('novaSenha').value; if (s.length < 6) { toast('A senha precisa ter pelo menos 6 caracteres.'); return } const { error } = await sb.auth.updateUser({ password: s }); toast(error ? 'Erro: ' + error.message : 'Senha alterada!'); $('novaSenha').value = '' };
    if ($('bSair2')) $('bSair2').onclick = () => sb.auth.signOut();
    if ($('eNovo')) $('eNovo').onclick = () => { this.formEd = true; this.render() };
    if ($('eCanc')) $('eCanc').onclick = () => { this.formEd = false; this.render() };
    if ($('eEnviar')) $('eEnviar').onclick = () => this.enviarEdital($('eEnviar'));
    ligarCopia(c); ligarInstalar();
  },
  async acaoCrono(acao, b) {
    if (acao === 'editar') { this.cdraft = null; this.editCrono = true; if (this.aba !== 'inicio') this.ir('inicio'); else this.render(); return }
    if (acao === 'mais') { this.crMais = !this.crMais; this.render(); return }
    if (acao === 'cancelar') { this.editCrono = false; this.cdraft = null; this.render(); return }
    b.disabled = true;
    const dr = this.cdraft, reg = { user_id: usuario.id, dias: [...dr.dias].sort(), horas: dr.horas, atualizado_em: new Date().toISOString() };
    const { error } = await sb.from('cronograma').upsert(reg);
    if (error) { toast('Erro ao salvar: ' + error.message); b.disabled = false; return }
    this.d.crono = { dias: reg.dias, horas: reg.horas }; this.editCrono = false; this.cdraft = null;
    toast('Cronograma salvo!'); this.render();
  },
  abrirDia(sid, d) {
    const k = 'd' + sid + d; this.abertas[k] = true;
    if (this.atual?.id !== sid) { this.abertas[sid] = true; this.ir('materiais') } else this.render();
    setTimeout(() => { const e = document.querySelector(`[data-toggle="${k}"]`); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, 60);
  },
  async alternarFeito(id, b) {
    b.disabled = true;
    const feito = this.d.feitos.has(id);
    const r = feito ? await sb.from('progresso_materiais').delete().eq('user_id', usuario.id).eq('material_id', id)
      : await sb.from('progresso_materiais').insert({ material_id: id });
    if (r.error) { toast('Erro: ' + r.error.message); b.disabled = false; return }
    const antes = this.d.semanas.find(s => s.itens.some(i => i.id === id));
    await this.carregar();
    const depois = this.d.semanas.find(s => s.id === antes?.id);
    if (depois?.concluida && !antes.concluida) toast('🎉 Semana ' + depois.numero + ' concluída! Edital atualizado.');
    this.render();
  },
  async alternarTopico(id, b) {
    b.disabled = true;
    const t = this.d.edital.disc.flatMap(d => d.tops).find(x => x.id === id);
    const r = t.manual ? await sb.from('progresso_topicos').delete().eq('user_id', usuario.id).eq('topico_id', id)
      : await sb.from('progresso_topicos').insert({ topico_id: id });
    if (r.error) { toast('Erro: ' + r.error.message); b.disabled = false; return }
    await this.carregar(); this.render();
  }
};

// ---------- PDF protegido ----------
const Leitor = {
  blob: null, titulo: '',
  async buscar(id) {
    const { data, error } = await sb.functions.invoke('baixar-pdf', { body: { material_id: id } });
    if (error) {
      let m = 'Não foi possível abrir o material.';
      try { const j = await error.context.json(); if (j.erro) m = j.erro } catch { }
      throw new Error(m);
    }
    return data instanceof Blob ? data : new Blob([data], { type: 'application/pdf' });
  },
  salvar(blob, titulo) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (titulo || 'material').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\- ()]+/g, '').replace(/\s+/g, ' ').trim() + '.pdf';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  },
  async baixarDireto(btn, id, titulo) {
    const o = btn.textContent; btn.textContent = 'Gerando…'; btn.disabled = true;
    try { this.salvar(await this.buscar(id), titulo) } catch (e) { toast(e.message) }
    btn.textContent = o; btn.disabled = false;
  },
  async carregarPdfJs() {
    if (window.pdfjsLib) return;
    await new Promise((ok, erro) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'; s.onload = ok; s.onerror = erro; document.head.appendChild(s) });
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  },
  async abrir(id, titulo, nome) {
    this.titulo = nome || titulo; $('lTitulo').textContent = titulo;
    const box = $('lPages'); box.innerHTML = '<div class="lstatus">Preparando seu material…</div>';
    $('leitor').classList.remove('hidden'); document.body.style.overflow = 'hidden'; abrirCamada('leitor');
    try {
      const [blob] = await Promise.all([this.buscar(id), this.carregarPdfJs()]);
      this.blob = blob;
      const pdf = await pdfjsLib.getDocument({ data: await blob.arrayBuffer() }).promise;
      box.innerHTML = '';
      const larg = Math.min(box.clientWidth - 20, 900), dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (let i = 1; i <= pdf.numPages; i++) {
        if ($('leitor').classList.contains('hidden')) return;
        const pg = await pdf.getPage(i);
        const v1 = pg.getViewport({ scale: 1 }), esc2 = larg / v1.width, vp = pg.getViewport({ scale: esc2 * dpr });
        const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; cv.style.width = Math.floor(vp.width / dpr) + 'px';
        box.appendChild(cv);
        await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      }
    } catch (e) { box.innerHTML = `<div class="lstatus">${esc(e.message || 'Não foi possível abrir.')}</div>` }
  },
  fechar() { $('leitor').classList.add('hidden'); $('lPages').innerHTML = ''; document.body.style.overflow = ''; this.blob = null }
};
$('lFechar').onclick = () => fecharCamada(() => Leitor.fechar());
$('lBaixar').onclick = () => { if (Leitor.blob) Leitor.salvar(Leitor.blob, Leitor.titulo); else toast('Aguarde o material carregar.') };

// ---------- PAINEL DO HAROLDO ----------
const Painel = {
  aba: 'alunos', dados: null,
  async abrir() {
    $('ttl').textContent = 'Painel do Haroldo'; $('prog').classList.add('hidden'); $('nav').classList.add('hidden');
    this.render();
  },
  async carregar() {
    const [a, m, t, s, mt, av, pe] = await Promise.all([
      sb.from('alunos').select('*').order('criado_em', { ascending: false }),
      sb.from('matriculas').select('*'),
      sb.from('trilhas').select('*').order('ordem'),
      sb.from('semanas').select('*').order('numero'),
      sb.from('materiais').select('*').order('ordem'),
      sb.from('avisos').select('*').order('criado_em', { ascending: false }),
      sb.from('pedidos_edital').select('*').order('criado_em', { ascending: false })
    ]);
    this.dados = { peds: pe.data || [], alunos: a.data || [], mats: m.data || [], trilhas: t.data || [], semanas: s.data || [], materiais: mt.data || [], avisos: av.data || [] };
  },
  async render() {
    const c = $('conteudo'); c.innerHTML = '<div class="spin">Carregando painel…</div>';
    await this.carregar();
    const abas = [['alunos', 'Alunos'], ['editais', 'Editais'], ['avisos', 'Mural'], ['material', 'Semanas e PDFs'], ['whats', 'Enviar PDF'], ['pix', 'Pix']];
    c.innerHTML = `<div class="ptabs">${abas.map(([k, n]) => `<button data-aba="${k}" class="${this.aba === k ? 'on' : ''}">${n}</button>`).join('')}</div><div id="pBody"></div>`;
    c.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => { this.aba = b.dataset.aba; this.render() });
    this['aba_' + this.aba]();
  },
  opcoesTrilha(sel) { return this.dados.trilhas.map(t => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${esc(t.nome)}</option>`).join('') },
  nomeTrilha(id) { return this.dados.trilhas.find(t => t.id === id)?.nome || '—' },

  // --- Alunos
  aba_alunos() {
    const { alunos, mats } = this.dados;
    const grupo = { pend: [], ativos: [], venc: [] };
    alunos.forEach(a => {
      const ms = mats.filter(m => m.user_id === a.user_id);
      const ok = ms.some(m => m.ativo && (!m.vence_em || diasAte(m.vence_em) >= 0));
      (ms.length === 0 ? grupo.pend : ok ? grupo.ativos : grupo.venc).push({ ...a, ms });
    });
    const card = a => {
      const zap = (a.whatsapp || '').replace(/\D/g, '');
      const linhas = a.ms.map(m => {
        const d = m.vence_em ? diasAte(m.vence_em) : null;
        const st = !m.ativo ? '<span class="tag bad">bloqueado</span>' : d === null ? '<span class="tag okk">ativo</span>' : d < 0 ? '<span class="tag bad">vencido ' + fmt(dataLocal(m.vence_em)) + '</span>' : d <= 3 ? '<span class="tag new">vence ' + fmt(dataLocal(m.vence_em)) + '</span>' : '<span class="tag okk">até ' + fmt(dataLocal(m.vence_em)) + '</span>';
        return `<div class="mt"><div>${esc(this.nomeTrilha(m.trilha_id))} ${st}<div class="wd">desde ${fmt(dataLocal(m.inicio))}</div></div>
          <div class="mb"><button class="dl green" data-renovar="${m.id}">+30 dias</button>${m.ativo ? `<button class="dl red" data-bloq="${m.id}">Bloquear</button>` : ''}</div></div>`;
      }).join('');
      return `<div class="card al"><div class="nm">${esc(a.nome || 'Sem nome')}</div><div class="em">${esc(a.email || '')}${zap ? ` · <a href="https://wa.me/${zap.length <= 11 ? '55' + zap : zap}" target="_blank" rel="noopener">WhatsApp ${esc(a.whatsapp)}</a>` : ''}</div>
        ${linhas}
        <div class="row"><select data-tsel="${a.user_id}">${this.opcoesTrilha()}</select><button class="dl" data-liberar="${a.user_id}">Liberar acesso</button></div></div>`;
    };
    const busca = `<div class="pf" style="margin-bottom:10px"><input id="pBusca" placeholder="Buscar aluno por nome ou e-mail"></div>`;
    $('pBody').innerHTML = busca +
      `<div class="sec">Aguardando liberação<span class="count">${grupo.pend.length}</span></div>${grupo.pend.map(card).join('') || '<div class="wd" style="margin:0 4px 12px">Ninguém esperando.</div>'}` +
      `<div class="sec">Vencidos ou bloqueados<span class="count">${grupo.venc.length}</span></div>${grupo.venc.map(card).join('') || '<div class="wd" style="margin:0 4px 12px">Nenhum.</div>'}` +
      `<div class="sec">Ativos<span class="count">${grupo.ativos.length}</span></div>${grupo.ativos.map(card).join('') || '<div class="wd" style="margin:0 4px 12px">Nenhum ainda.</div>'}`;
    $('pBusca').oninput = e => { const q = e.target.value.toLowerCase(); document.querySelectorAll('#pBody .al').forEach(el => el.style.display = el.textContent.toLowerCase().includes(q) ? '' : 'none') };
    $('pBody').querySelectorAll('[data-liberar]').forEach(b => b.onclick = () => this.liberar(b.dataset.liberar, document.querySelector(`[data-tsel="${b.dataset.liberar}"]`).value, b));
    $('pBody').querySelectorAll('[data-renovar]').forEach(b => b.onclick = () => this.renovar(b.dataset.renovar, b));
    $('pBody').querySelectorAll('[data-bloq]').forEach(b => b.onclick = () => this.bloquear(b.dataset.bloq, b));
  },
  async liberar(uid, trilha, b) {
    b.disabled = true;
    const ex = this.dados.mats.find(m => m.user_id === uid && m.trilha_id === trilha);
    const ac = this.dados.trilhas.find(t => t.id === trilha)?.acesso_ate;
    const venc = ac || iso(addDias(hoje(), 30));
    const r = ex ? await sb.from('matriculas').update({ ativo: true, vence_em: venc }).eq('id', ex.id)
      : await sb.from('matriculas').insert({ user_id: uid, trilha_id: trilha, inicio: iso(hoje()), ativo: true, vence_em: venc });
    toast(r.error ? 'Erro: ' + r.error.message : 'Acesso liberado até ' + fmt(dataLocal(venc)));
    this.render();
  },
  async renovar(id, b) {
    b.disabled = true;
    const m = this.dados.mats.find(x => x.id === id);
    const base = m.vence_em && diasAte(m.vence_em) >= 0 ? dataLocal(m.vence_em) : hoje();
    const venc = iso(addDias(base, 30));
    const r = await sb.from('matriculas').update({ ativo: true, vence_em: venc }).eq('id', id);
    toast(r.error ? 'Erro: ' + r.error.message : 'Renovado até ' + fmt(dataLocal(venc)));
    this.render();
  },
  async bloquear(id, b) {
    if (b.dataset.conf !== '1') { b.dataset.conf = '1'; b.textContent = 'Confirmar?'; return }
    const r = await sb.from('matriculas').update({ ativo: false }).eq('id', id);
    toast(r.error ? 'Erro: ' + r.error.message : 'Acesso bloqueado');
    this.render();
  },

  // --- Editais enviados pelos alunos
  aba_editais() {
    const { peds, alunos } = this.dados, nome = u => { const a = alunos.find(x => x.user_id === u); return a ? (a.nome || a.email || 'Aluno') + (a.email && a.nome ? ' · ' + a.email : '') : 'Aluno' };
    const zap = u => (alunos.find(x => x.user_id === u)?.whatsapp || '').replace(/\D/g, '');
    $('pBody').innerHTML = `<div class="wd" style="margin:0 4px 10px">Editais enviados pelos alunos. Baixe o PDF, monte a trilha comigo e atualize o status: o aluno vê na aba Edital.</div>` + (peds.map(p => { const z = zap(p.user_id); return `<div class="card al"><div class="nm">${esc(p.concurso)}</div><div class="em">${esc(p.cargo)} · ${esc(nome(p.user_id))}${z ? ` · <a href="https://wa.me/${z.length <= 11 ? '55' + z : z}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div>
      <div class="wd">${p.plataforma === 'prefeituras' ? 'Concursos Públicos' : p.plataforma === 'fiscal' ? 'Área Fiscal e Controle' : p.plataforma === 'administrativa' ? 'Área Administrativa' : p.plataforma === 'fundamental' ? 'Nível Fundamental' : p.plataforma === 'pedagogia' ? 'Pedagogia' : p.plataforma === 'enfermagem' ? 'Área de Enfermagem' : p.plataforma === 'medicina' ? 'Área Médica' : 'Carreiras Policiais'} · ${new Date(p.criado_em).toLocaleDateString('pt-BR')}${p.data_prova ? ' · prova ' + dataLocal(p.data_prova).toLocaleDateString('pt-BR') : ''}</div>
      ${p.obs ? `<div class="pres">${esc(p.obs)}</div>` : ''}
      <div class="row">${p.arquivo ? `<button class="dl gold" data-edpdf="${esc(p.arquivo)}">Abrir PDF</button>` : ''}${p.link ? `<a class="dl" href="${esc(p.link)}" target="_blank" rel="noopener">Abrir link ↗</a>` : ''}</div>
      <div class="pf"><label>Status</label><select data-edst="${p.id}">${PED_ORD.map(k => `<option value="${k}" ${k === p.status ? 'selected' : ''}>${PED_ST[k][1]}</option>`).join('')}</select>
      <label>Recado para o aluno</label><textarea data-edres="${p.id}" placeholder="Ex.: Sua trilha foi organizada. Faltam 2 assuntos, que chegam na Semana 3.">${esc(p.resposta || '')}</textarea>
      <button class="btn" data-edsalvar="${p.id}">Salvar</button></div></div>` }).join('') || '<div class="wd" style="margin:0 4px">Nenhum edital enviado ainda.</div>');
    const B = $('pBody');
    B.querySelectorAll('[data-edpdf]').forEach(b => b.onclick = async () => { const w = window.open('', '_blank'); const { data, error } = await sb.storage.from('editais').createSignedUrl(b.dataset.edpdf, 600); if (error) { w?.close(); toast('Erro: ' + error.message); return } if (w) w.location = data.signedUrl; else location.href = data.signedUrl });
    B.querySelectorAll('[data-edsalvar]').forEach(b => b.onclick = async () => { const id = b.dataset.edsalvar; b.disabled = true;
      const r = await sb.from('pedidos_edital').update({ status: B.querySelector(`[data-edst="${id}"]`).value, resposta: B.querySelector(`[data-edres="${id}"]`).value.trim() || null, atualizado_em: new Date().toISOString() }).eq('id', id);
      toast(r.error ? 'Erro: ' + r.error.message : 'Salvo! O aluno já vê a atualização.'); b.disabled = false });
  },

  // --- Mural
  aba_avisos() {
    const lista = this.dados.avisos.filter(a => a.ativo);
    $('pBody').innerHTML = `<div class="card pf"><div class="wt">Novo aviso</div>
      <label>Título</label><input id="aTit" placeholder="Simulado 03 liberado!">
      <label>Texto (opcional)</label><textarea id="aTxt" placeholder="Detalhes do aviso"></textarea>
      <label>Link (opcional)</label><input id="aLink" placeholder="https://… (live, grupo, formulário)">
      <label>Para quem</label><select id="aTri"><option value="">Todas as trilhas</option>${this.opcoesTrilha()}</select>
      <button class="btn" id="aSalvar">Publicar no mural</button></div>
      <div class="sec">Avisos publicados<span class="count">${lista.length}</span></div>
      ${lista.map(a => `<div class="aviso"><h4>${esc(a.titulo)}</h4>${a.texto ? `<p>${esc(a.texto)}</p>` : ''}<div class="wd">${a.trilha_id ? esc(this.nomeTrilha(a.trilha_id)) : 'Todas as trilhas'} · ${new Date(a.criado_em).toLocaleDateString('pt-BR')}</div><div class="row"><button class="dl red" data-rem="${a.id}">Remover</button></div></div>`).join('') || '<div class="wd" style="margin:0 4px">Nenhum aviso ainda.</div>'}`;
    $('aSalvar').onclick = async () => {
      const titulo = $('aTit').value.trim(); if (!titulo) { toast('Escreva um título.'); return }
      let link = $('aLink').value.trim(); if (link && !/^https?:\/\//.test(link)) link = 'https://' + link;
      const r = await sb.from('avisos').insert({ titulo, texto: $('aTxt').value.trim() || null, link: link || null, trilha_id: $('aTri').value || null });
      toast(r.error ? 'Erro: ' + r.error.message : 'Aviso publicado!'); this.render();
    };
    $('pBody').querySelectorAll('[data-rem]').forEach(b => b.onclick = async () => { await sb.from('avisos').update({ ativo: false }).eq('id', b.dataset.rem); toast('Aviso removido'); this.render() });
  },

  // --- Semanas e PDFs
  trilhaSel: null,
  aba_material() {
    const { trilhas, semanas, materiais } = this.dados;
    if (!this.trilhaSel) this.trilhaSel = trilhas[0]?.id;
    const ss = semanas.filter(s => s.trilha_id === this.trilhaSel);
    const prox = (ss.length ? Math.max(...ss.map(s => s.numero)) : 0) + 1;
    $('pBody').innerHTML = `<div class="card pf"><label style="margin-top:0">Trilha</label><select id="mTri">${this.opcoesTrilha(this.trilhaSel)}</select></div>
      ${ss.map(s => `<div class="card"><div class="wt">Semana ${s.numero} · ${esc(s.titulo)}</div><div class="wd">${esc(s.descricao || '')} · libera ${s.dias_para_liberar} dias após a entrada</div>
        ${materiais.filter(m => m.semana_id === s.id).map(m => `<div class="mt"><span>${(CAT[m.categoria] || CAT.extra)[0]} ${m.dia ? '<b>D' + m.dia + '</b> ' : ''}${esc(m.titulo)}</span><button class="dl red" data-rmat="${m.id}" data-path="${esc(m.storage_path)}">Remover</button></div>`).join('') || '<div class="wd" style="margin-top:6px">Sem PDF ainda.</div>'}
        <div class="pf"><label>Enviar PDF para esta semana</label><input type="file" accept="application/pdf" data-arq="${s.id}"><select data-cat="${s.id}" style="margin-top:6px">${ORDEM_CAT.map(k => `<option value="${k}">${CAT[k][0]} ${CAT[k][1]}</option>`).join('')}</select><input placeholder="Nome do material (ex.: Lei de Drogas esquematizada)" data-tit="${s.id}" style="margin-top:6px"><select data-dia="${s.id}" style="margin-top:6px"><option value="">Dia: sem dia (extra da semana)</option>${[1,2,3,4,5,6].map(d => `<option value="${d}">Dia ${d}</option>`).join('')}</select><input placeholder="Disciplina (ex.: Direito Penal)" data-disc="${s.id}" list="listaDisc" style="margin-top:6px"><datalist id="listaDisc">${['Direito Penal','Processo Penal','Direito Constitucional','Direito Administrativo','Português','Informática','Legislação Penal Especial','Raciocínio Lógico','Estatuto PJC-MT','Ética e Filosofia','História e Geografia de MT'].map(x => `<option value="${x}">`).join('')}</datalist><button class="btn" data-up="${s.id}" data-num="${s.numero}">Enviar PDF</button></div></div>`).join('')}
      <div class="card pf"><div class="wt">Nova semana</div>
        <label>Número</label><input id="sNum" type="number" value="${prox}">
        <label>Título</label><input id="sTit" placeholder="Ex.: Organização Criminosa">
        <label>Descrição (opcional)</label><input id="sDes" placeholder="Ex.: Lei 12.850/13 + simulado">
        <button class="btn" id="sAdd">Criar semana</button>
        <div class="wd" style="margin-top:8px">A semana N libera ${'(N − 1) × 7'} dias depois da entrada de cada aluno.</div></div>`;
    $('mTri').onchange = e => { this.trilhaSel = e.target.value; this.aba_material() };
    $('sAdd').onclick = async () => {
      const numero = parseInt($('sNum').value, 10), titulo = $('sTit').value.trim();
      if (!numero || !titulo) { toast('Preencha número e título.'); return }
      const r = await sb.from('semanas').insert({ trilha_id: this.trilhaSel, numero, titulo, descricao: $('sDes').value.trim() || null, dias_para_liberar: (numero - 1) * 7 });
      toast(r.error ? (r.error.code === '23505' ? 'Já existe a semana ' + numero : 'Erro: ' + r.error.message) : 'Semana criada!'); this.render();
    };
    $('pBody').querySelectorAll('[data-up]').forEach(b => b.onclick = () => this.enviarPdf(b));
    $('pBody').querySelectorAll('[data-rmat]').forEach(b => b.onclick = async () => {
      if (b.dataset.conf !== '1') { b.dataset.conf = '1'; b.textContent = 'Confirmar?'; return }
      await sb.storage.from('materiais').remove([b.dataset.path]);
      await sb.from('materiais').delete().eq('id', b.dataset.rmat);
      toast('Material removido'); this.render();
    });
  },
  async enviarPdf(b) {
    const sid = b.dataset.up, arq = document.querySelector(`[data-arq="${sid}"]`).files[0];
    const titulo = document.querySelector(`[data-tit="${sid}"]`).value.trim() || (arq && arq.name.replace(/\.pdf$/i, ''));
    if (!arq) { toast('Escolha o arquivo PDF.'); return }
    const slug = this.dados.trilhas.find(t => t.id === this.trilhaSel)?.slug || 'trilha';
    const caminho = `${slug}/semana-${String(b.dataset.num).padStart(2, '0')}-${Date.now()}.pdf`;
    b.disabled = true; b.textContent = 'Enviando…';
    const up = await sb.storage.from('materiais').upload(caminho, arq, { contentType: 'application/pdf' });
    if (up.error) { toast('Erro no envio: ' + up.error.message); b.disabled = false; b.textContent = 'Enviar PDF'; return }
    const categoria = document.querySelector(`[data-cat="${sid}"]`).value;
    const dia = Number(document.querySelector(`[data-dia="${sid}"]`).value) || null, disciplina = document.querySelector(`[data-disc="${sid}"]`).value.trim() || null;
    const r = await sb.from('materiais').insert({ semana_id: sid, titulo, storage_path: caminho, categoria, dia, disciplina });
    toast(r.error ? 'Erro: ' + r.error.message : 'PDF publicado!'); this.render();
  },


  // --- Enviar PDF ao aluno pelo WhatsApp (arquivo direto, pelo menu de compartilhar do celular, ou link)
  aba_whats() {
    const P = 'envio', S = this.zap || (this.zap = { sel: new Set(), cache: {}, pasta: '' });
    const nomeVis = n => n.replace(/^\d{13}-/, '').replace(/_/g, ' ').replace(/\.pdf$/i, '');
    const limpa = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9.\- ]/g, '').trim().replace(/\s+/g, '_');
    const podeArquivo = !!(navigator.canShare && window.File && navigator.canShare({ files: [new File(['x'], 't.pdf', { type: 'application/pdf' })] }));
    $('pBody').innerHTML = `<div class="card pf"><div class="wt">📲 Enviar PDF para o aluno pelo WhatsApp</div>
      <div class="wd">${podeArquivo ? '✅ Este aparelho envia o <b>arquivo PDF</b> direto: marque os PDFs, toque em <b>Enviar arquivo</b> e escolha WhatsApp e o aluno.' : '⚠️ Este aparelho/navegador não envia arquivo direto (comum no computador). Use <b>Enviar link</b>: o aluno toca no link e baixa o PDF. No celular, abra esta página no Chrome (Android) ou Safari (iPhone) para enviar o arquivo.'}</div>
      <label>Pasta (concurso · cargo)</label><select id="zPasta"><option value="">Carregando…</option></select>
      <div id="zLista" class="wd" style="margin-top:8px">Carregando PDFs…</div>
      <label>WhatsApp do aluno (só para "Enviar link"; DDD + número)</label><input id="zFone" inputmode="numeric" placeholder="65999998888" value="${esc(S.fone || '')}">
      <label>Mensagem</label><input id="zMsg" value="${esc(S.msg || 'Olá! Segue o seu material do Haroldo Concurso. Bons estudos!')}">
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn" id="zArq" style="background:#25D366">📎 Enviar arquivo</button><button class="btn" id="zLink">🔗 Enviar link (válido 7 dias)</button></div></div>
      <div class="card pf"><div class="wt">Adicionar PDFs a esta lista</div>
        <label>Pasta (nova ou existente)</label><input id="zNovaPasta" placeholder="Ex.: Barra do Garças · Médico ESF">
        <input type="file" id="zUp" accept="application/pdf" multiple style="margin-top:6px"><button class="btn" id="zEnviar" style="margin-top:8px">Guardar PDFs</button></div>`;
    const lista = async () => {
      const r = await sb.storage.from('materiais').list(P, { limit: 1000, sortBy: { column: 'name', order: 'asc' } });
      const pastas = (r.data || []).filter(x => !x.id).map(x => x.name);
      if (!S.pasta || !pastas.includes(S.pasta)) S.pasta = pastas[0] || '';
      $('zPasta').innerHTML = pastas.length ? pastas.map(p => `<option value="${esc(p)}" ${p === S.pasta ? 'selected' : ''}>${esc(p.replace(/_/g, ' '))}</option>`).join('') : '<option value="">Nenhuma pasta ainda</option>';
      if (!S.pasta) { $('zLista').innerHTML = 'Nenhum PDF guardado. Use "Adicionar PDFs" abaixo.'; return }
      const f = await sb.storage.from('materiais').list(P + '/' + S.pasta, { limit: 1000, sortBy: { column: 'name', order: 'asc' } });
      const arqs = (f.data || []).filter(x => x.id && /\.pdf$/i.test(x.name));
      S.arqs = arqs.map(x => ({ path: `${P}/${S.pasta}/${x.name}`, nome: nomeVis(x.name), tam: x.metadata?.size || 0 }));
      $('zLista').innerHTML = S.arqs.length ? S.arqs.map((a, i) => `<label style="display:flex;gap:10px;align-items:center;font-weight:500;margin:8px 0"><input type="checkbox" data-zi="${i}" ${S.sel.has(a.path) ? 'checked' : ''} style="width:22px;height:22px;flex:none"><span style="flex:1">${esc(a.nome)} <small style="color:#5B6579">${a.tam ? Math.round(a.tam / 1024) + ' KB' : ''}${S.cache[a.path] ? ' · pronto' : ''}</small></span><button class="dl red" data-zrm="${i}">Excluir</button></label>`).join('') : 'Pasta vazia.';
      $('zLista').querySelectorAll('[data-zi]').forEach(cb => cb.onchange = async () => {
        const a = S.arqs[cb.dataset.zi]; if (!cb.checked) { S.sel.delete(a.path); return }
        S.sel.add(a.path);
        if (!S.cache[a.path]) { const d = await sb.storage.from('materiais').download(a.path); if (d.data) { S.cache[a.path] = new File([d.data], a.nome + '.pdf', { type: 'application/pdf' }); lista() } else toast('Não consegui preparar ' + a.nome) }
      });
      $('zLista').querySelectorAll('[data-zrm]').forEach(b => b.onclick = async e => { e.preventDefault(); if (b.dataset.conf !== '1') { b.dataset.conf = '1'; b.textContent = 'Confirmar?'; return }
        const a = S.arqs[b.dataset.zrm]; await sb.storage.from('materiais').remove([a.path]); S.sel.delete(a.path); delete S.cache[a.path]; toast('PDF excluído da lista'); lista() });
    };
    $('zPasta').onchange = e => { S.pasta = e.target.value; S.sel.clear(); lista() };
    $('zFone').oninput = e => S.fone = e.target.value; $('zMsg').oninput = e => S.msg = e.target.value;
    $('zArq').onclick = async () => {
      const sel = (S.arqs || []).filter(a => S.sel.has(a.path)); if (!sel.length) { toast('Marque pelo menos um PDF.'); return }
      const files = sel.map(a => S.cache[a.path]).filter(Boolean);
      if (files.length < sel.length) { toast('Aguarde: preparando os PDFs (aparece "pronto" ao lado).'); return }
      if (!(navigator.canShare && navigator.canShare({ files }))) { toast('Este aparelho não envia arquivo direto. Use "Enviar link".'); return }
      try { await navigator.share({ files, text: $('zMsg').value }); }
      catch (e) { if (e.name !== 'AbortError') { try { await navigator.share({ files }); } catch (e2) { if (e2.name !== 'AbortError') toast('Não foi possível abrir o compartilhamento: ' + e2.message) } } }
    };
    $('zLink').onclick = async () => {
      const sel = (S.arqs || []).filter(a => S.sel.has(a.path)); if (!sel.length) { toast('Marque pelo menos um PDF.'); return }
      const w = window.open('', '_blank');
      const r = await sb.storage.from('materiais').createSignedUrls(sel.map(a => a.path), 7 * 86400, { download: true });
      if (r.error) { if (w) w.close(); toast('Erro ao gerar link: ' + r.error.message); return }
      const txt = $('zMsg').value + '\n\n' + sel.map((a, i) => `📄 ${a.nome}\n${r.data[i].signedUrl}`).join('\n\n') + '\n\n(Link válido por 7 dias.)';
      const fone = $('zFone').value.replace(/\D/g, ''); const num = fone ? (fone.length <= 11 ? '55' + fone : fone) : '';
      const url = `https://wa.me/${num}?text=${encodeURIComponent(txt)}`;
      if (w) w.location.href = url; else location.href = url;
    };
    $('zEnviar').onclick = async () => {
      const arqs = [...$('zUp').files]; const pasta = limpa($('zNovaPasta').value) || S.pasta;
      if (!arqs.length || !pasta) { toast('Escolha a pasta e os PDFs.'); return }
      const b = $('zEnviar'); b.disabled = true;
      for (let i = 0; i < arqs.length; i++) { b.textContent = `Enviando ${i + 1} de ${arqs.length}…`;
        const up = await sb.storage.from('materiais').upload(`${P}/${pasta}/${Date.now()}-${limpa(arqs[i].name)}`, arqs[i], { contentType: 'application/pdf' });
        if (up.error) { toast('Erro em ' + arqs[i].name + ': ' + up.error.message); break } }
      S.pasta = pasta; toast('PDFs guardados!'); this.aba_whats();
    };
    lista();
  },
  // --- Pix
  aba_pix() {
    $('pBody').innerHTML = `<div class="card pf"><div class="wt">Dados de pagamento</div><div class="wd">Aparecem para o aluno quando a mensalidade estiver para vencer ou vencida.</div>
      <label>Chave Pix</label><input id="xChave" value="${esc(cfg.chave_pix || '')}">
      <label>Nome que aparece no Pix</label><input id="xNome" value="${esc(cfg.nome_pix || '')}">
      <label>Valor da mensalidade</label><input id="xValor" value="${esc(cfg.valor_mensal || 'R$ 49,90')}">
      <label>WhatsApp (com DDI e DDD, só números)</label><input id="xZap" value="${esc(cfg.whatsapp || '5565996818656')}">
      <button class="btn" id="xSalvar">Salvar</button></div>`;
    $('xSalvar').onclick = async () => {
      const novo = { chave_pix: $('xChave').value.trim() || null, nome_pix: $('xNome').value.trim() || null, valor_mensal: $('xValor').value.trim(), whatsapp: $('xZap').value.replace(/\D/g, '') };
      const r = await sb.from('config').update(novo).eq('id', 1);
      if (!r.error) cfg = { ...cfg, ...novo };
      toast(r.error ? 'Erro: ' + r.error.message : 'Salvo!');
    };
  }
};

// ---------- botão voltar do celular: fecha a tela aberta em vez de sair do site ----------
function abrirCamada(nome) { history.pushState({ camada: nome }, '') }
function fecharCamada(fn) { if (history.state?.camada) history.back(); else fn() }
window.addEventListener('popstate', e => {
  if (!$('leitor').classList.contains('hidden')) return Leitor.fechar();
  if (!$('jogo').classList.contains('hidden')) return Jogo.fechar();
  if (Demo.ativo && Demo.cargo && !history.state?.demoCargo) { Demo.cargo = null; Demo.render(); setTimeout(() => $('carrH')?.scrollIntoView({ block: 'start' }), 30); return }
  if (location.hash !== '#painel' && typeof Aluno !== 'undefined' && Aluno.d) { const a = location.hash.startsWith('#a-') ? location.hash.slice(3) : 'inicio'; Aluno.ir(a, true) }
});

// ---------- app instalável ----------
if ('serviceWorker' in navigator) navigator.serviceWorker.register(PLAT !== 'policial' ? '../sw.js' : 'sw.js').catch(() => { });

// ---------- QUESTÕES INTERATIVAS ----------
// ---------- MAPA MENTAL (desenhado a partir de dados compactos: "json:{...}") ----------
const Mapa = {
  PAL: ['#E4572E', '#2E86AB', '#3BB273', '#8E44AD', '#F39C12', '#C0392B', '#16A085', '#D35400'],
  wrap(t, w) { const out = []; let l = ''; String(t).split(/\s+/).forEach(p => { if (!l) l = p; else if ((l + ' ' + p).length <= w) l += ' ' + p; else { out.push(l); l = p } }); if (l) out.push(l); return out.length ? out : [''] },
  neg(l) { return String(l).split('**').map((s, i) => !s ? '' : i % 2 ? `<tspan font-weight="800">${esc(s)}</tspan>` : esc(s)).join('') },
  svg(m, n) {
    const W = 720, P = [], tl = this.wrap(m.t, 34), ch = 40 + 34 * tl.length + (m.s ? 26 : 0), id = 'm' + n;
    let y = 40;
    P.push(`<rect x="110" y="${y}" width="500" height="${ch}" rx="26" fill="url(#${id}g)" stroke="#14243F" stroke-width="3" filter="url(#${id}s)"/>`);
    let ty = y + 44;
    tl.forEach(l => { P.push(`<text x="360" y="${ty}" text-anchor="middle" font-size="27" font-weight="800" fill="#14243F">${esc(l)}</text>`); ty += 34 });
    if (m.s) P.push(`<text x="360" y="${ty}" text-anchor="middle" font-size="15" fill="#5B4A1A">${esc(m.s)}</text>`);
    const top = y + ch; y += ch + 34;
    const cards = (m.r || []).map(([lab, its], k) => { const ls = its.map(it => this.wrap(it, 58)), nl = ls.reduce((a, w) => a + w.length, 0), h = 58 + nl * 23 + (ls.length - 1) * 6 + 14, c = { y, h, cor: this.PAL[k % 8], lab, ls }; y += h + 26; return c });
    if (!cards.length) return '';
    const fl = this.wrap(m.f || '', 88), total = y + 30 + 18 * fl.length, tx = 62, x0 = 100;
    P.push(`<path d="M360,${top} C360,${top + 20} ${tx},${top + 4} ${tx},${top + 40} L${tx},${cards[cards.length - 1].y + 30}" fill="none" stroke="#14243F" stroke-width="5" stroke-linecap="round" opacity=".85"/>`);
    cards.forEach(c => {
      P.push(`<path d="M${tx},${c.y + 10} C${tx},${c.y + 30} ${x0 - 20},${c.y + 30} ${x0},${c.y + 30}" fill="none" stroke="${c.cor}" stroke-width="5" stroke-linecap="round"/><circle cx="${tx}" cy="${c.y + 10}" r="8" fill="${c.cor}" stroke="#fff" stroke-width="2"/>`);
      P.push(`<rect x="${x0}" y="${c.y}" width="${W - x0 - 24}" height="${c.h}" rx="18" fill="#fff" stroke="${c.cor}" stroke-width="3" filter="url(#${id}s)"/><rect x="${x0}" y="${c.y}" width="${W - x0 - 24}" height="44" rx="18" fill="${c.cor}"/><rect x="${x0}" y="${c.y + 26}" width="${W - x0 - 24}" height="18" fill="${c.cor}"/>`);
      P.push(`<text x="${x0 + 18}" y="${c.y + 30}" font-size="19" font-weight="800" fill="#fff">${esc(c.lab)}</text>`);
      let t2 = c.y + 68;
      c.ls.forEach(w => { P.push(`<circle cx="${x0 + 22}" cy="${t2 - 6}" r="4.5" fill="${c.cor}"/>`); w.forEach(l => { P.push(`<text x="${x0 + 36}" y="${t2}" font-size="16.5" fill="#1C2533">${this.neg(l)}</text>`); t2 += 23 }); t2 += 6 });
    });
    fl.forEach((l, i) => P.push(`<text x="360" y="${y + 14 + 18 * i}" text-anchor="middle" font-size="12.5" fill="#6B7280">${esc(l)}</text>`));
    return `<svg viewBox="0 0 ${W} ${total}" xmlns="http://www.w3.org/2000/svg" font-family="Poppins, Arial, sans-serif" role="img" aria-label="${esc(m.t)}"><defs><linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#FFF4C2"/><stop offset="1" stop-color="#FFE08A"/></linearGradient><pattern id="${id}p" width="40" height="32" patternUnits="userSpaceOnUse"><rect width="40" height="32" fill="#FFFDF7"/><line x1="0" y1="31" x2="40" y2="31" stroke="#E4ECF7" stroke-width="1.5"/></pattern><filter id="${id}s" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="2" dy="4" stdDeviation="2" flood-opacity=".16"/></filter></defs><rect width="${W}" height="${total}" rx="22" fill="url(#${id}p)"/><line x1="40" y1="0" x2="40" y2="${total}" stroke="#F8C9C9" stroke-width="2"/>${P.join('')}</svg>`;
  },
  // spec: { i: texto de uso (opcional), m: [{ t, s, r: [[ramo, [itens]]], f }] }
  html(spec, base = 0) {
    const ms = spec.m || [], n = ms.length;
    const intro = spec.i ?? 'Leia a aula primeiro; depois percorra o mapa de cima para baixo, tentando lembrar cada ramo antes de ler os itens. Na véspera da prova, revise só os mapas. Os itens em <b>negrito</b> são os mais cobrados.';
    return `<div class="mx">${intro ? `<div class="mx-intro"><b>Como usar:</b> ${intro}</div>` : ''}${ms.map((m, k) => `<div class="mx-card"><h3 class="mx-h"><span>${k + 1}/${n}</span>${esc(m.t)}</h3>${this.svg(m, base + k)}</div>`).join('')}</div>`;
  }
};
async function abrirHtml(html) {
  if (!html) return '';
  if (html.startsWith('gz:')) { const bin = Uint8Array.from(atob(html.slice(3)), c => c.charCodeAt(0)); html = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text() }
  if (html.startsWith('json:')) { try { html = Mapa.html(JSON.parse(html.slice(5))) } catch (e) { html = '<p>Não foi possível montar o mapa.</p>' } }
  return html;
}

// ---------- AULA DENTRO DO SITE ----------
const Aula = {
  async abrir(id, titulo, arquivo) {
    Jogo.abrir(titulo);
    const [{ data, error }, mp] = await Promise.all([sb.from('materiais').select('html').eq('id', id).maybeSingle(), sb.from('materiais').select('html').eq('mapa_de', id).order('ordem')]);
    if (error || !data?.html) { $('jCorpo').innerHTML = '<div class="empty"><h3>Não foi possível abrir a aula.</h3><p>Verifique sua internet e tente de novo.</p></div>'; return }
    let html = await abrirHtml(data.html);
    // mapas mentais da aula entram no fim do texto (e no PDF)
    const mapas = (await Promise.all((mp?.data || []).map(m => abrirHtml(m.html)))).filter(Boolean);
    // nos cursos por disciplina os mapas ficam só no item "Mapas mentais" (separados da apostila)
    if (mapas.length && !(typeof ehCurso === 'function' && ehCurso())) html += `<div class="ban mx-ban"><span>Revisão visual</span><b>Mapas mentais desta aula</b></div>` + mapas.join('');
    const marca = usuario ? esc(`${usuario.user_metadata?.nome || ''} · ${usuario.email}`) : 'Amostra grátis · Haroldo Concurso';
    $('jCorpo').innerHTML = `<div class="rprog"><div id="aProg"></div></div><div class="rbar"><button class="rb" id="aSum">☰ <span>Sumário</span></button><button class="rb" id="aMenos" aria-label="Diminuir letra">A−</button><button class="rb" id="aMais" aria-label="Aumentar letra">A+</button><button class="rb" id="aTema" aria-label="Modo noturno">🌙</button><span class="rtempo" id="aTempo"></span><button class="dl gold" id="aPdf">Baixar PDF</button></div>
      <div class="rlay"><aside class="rsum" id="rSum"></aside><div class="rtexto">
      <div class="wm" aria-hidden="true">${usuario ? `Uso exclusivo de ${marca}` : marca}</div>
      <article class="aula">${html}<p class="uso">${usuario ? `Material de uso exclusivo de ${marca}.` : `Amostra grátis da ${MARCA.turma}.`} Proibida a reprodução ou o compartilhamento.</p></article><div id="aFim"></div>${Demo.cta()}</div></div>`;
    $('jCorpo').scrollTop = 0;
    this.leitor(id);
    $('jCorpo').querySelectorAll('figure.esq, figure.des').forEach(f => f.onclick = () => f.classList.toggle('zoom'));
    $('aPdf').onclick = () => {
      // o navegador usa o título da página como nome do PDF salvo
      const t0 = document.title; document.title = arquivo || titulo || t0;
      document.body.classList.add('imprimindo');
      setTimeout(() => { window.print(); document.body.classList.remove('imprimindo'); setTimeout(() => { document.title = t0 }, 1000) }, 50)
    };
  },
  // leitor: sumário, progresso, tamanho da letra, modo noturno, continuar de onde parou e concluir
  leitor(id) {
    const c = $('jCorpo'), art = c.querySelector('article.aula'), jg = $('jogo');
    const secs = [...art.querySelectorAll('.ban, h3')];
    secs.forEach((e, i) => e.id = 'sec' + i);
    $('rSum').innerHTML = `<div class="rsum-h">Sumário <button class="rb" id="aSumX" aria-label="Fechar">×</button></div>` + (secs.length ? secs.map((e, i) => e.classList.contains('ban')
      ? `<button class="rs-m" data-sec="${i}">${esc(e.querySelector('span')?.textContent || '')}<b>${esc(e.querySelector('b')?.textContent || e.textContent)}</b></button>`
      : `<button class="rs-t" data-sec="${i}">${esc(e.textContent)}</button>`).join('') : '<div class="wd">Esta parte não tem seções.</div>');
    const fecharSum = () => jg.classList.remove('sum-on');
    $('aSum').onclick = () => jg.classList.toggle('sum-on');
    $('aSumX').onclick = fecharSum;
    $('rSum').querySelectorAll('[data-sec]').forEach(b => b.onclick = () => { const e = $('sec' + b.dataset.sec); c.scrollTo({ top: e.offsetTop - 70, behavior: 'smooth' }); if (innerWidth < 1000) fecharSum() });
    let fs = +ls.get('afs') || 15;
    const tam = () => { art.style.fontSize = fs + 'px'; ls.set('afs', fs) };
    tam();
    $('aMenos').onclick = () => { fs = Math.max(13, fs - 1); tam() };
    $('aMais').onclick = () => { fs = Math.min(21, fs + 1); tam() };
    const tema = () => { jg.classList.toggle('noite', ls.get('atema') === 'n'); $('aTema').textContent = ls.get('atema') === 'n' ? '☀️' : '🌙' };
    tema();
    $('aTema').onclick = () => { ls.set('atema', ls.get('atema') === 'n' ? 'd' : 'n'); tema() };
    const pal = (art.textContent.match(/\S+/g) || []).length, min = Math.max(5, Math.round(pal / 180));
    const k = 'pos_' + id;
    let t;
    c.onscroll = () => {
      const max = c.scrollHeight - c.clientHeight, f = max > 0 ? c.scrollTop / max : 0;
      $('aProg').style.width = Math.round(f * 100) + '%';
      $('aTempo').textContent = f > .97 ? 'fim da aula' : `⏱ ${Math.max(1, Math.round(min * (1 - f)))} min restantes`;
      let at = -1; secs.forEach((e, i) => { if (e.offsetTop - 90 <= c.scrollTop) at = i });
      $('rSum').querySelectorAll('[data-sec]').forEach(b => b.classList.toggle('on', +b.dataset.sec === at));
      clearTimeout(t); t = setTimeout(() => ls.set(k, f.toFixed(3)), 300);
    };
    c.onscroll();
    const salvo = +ls.get(k);
    if (salvo > .03 && salvo < .97) {
      const b = document.createElement('div'); b.className = 'rvolta';
      b.innerHTML = `<span>Você parou em ${Math.round(salvo * 100)}% desta aula.</span><button class="dl gold">Continuar</button><button class="rb" aria-label="Fechar">×</button>`;
      c.prepend(b);
      b.querySelector('.dl').onclick = () => { c.scrollTo({ top: salvo * (c.scrollHeight - c.clientHeight), behavior: 'smooth' }); b.remove() };
      b.querySelector('.rb').onclick = () => b.remove();
      setTimeout(() => b.remove(), 12000);
    }
    // fim da aula: marcar como estudada e seguir para o próximo item do dia
    if (!usuario || typeof Aluno === 'undefined' || !Aluno.d) return;
    const sem = Aluno.d.semanas.find(x => x.itens.some(i => i.id === id)); if (!sem) return;
    const eu = sem.itens.find(i => i.id === id);
    const seq = sem.itens.filter(i => i.dia === eu.dia && (i.disciplina || '') === (eu.disciplina || '') && !EXTRAS.includes(i.categoria))
      .sort((a, b) => ORDEM_CAT.indexOf(a.categoria) - ORDEM_CAT.indexOf(b.categoria) || a.ordem - b.ordem || String(a.titulo).localeCompare(b.titulo, 'pt-BR', { numeric: true }));
    const prox = seq[seq.indexOf(eu) + 1];
    const fim = () => {
      const feito = Aluno.d.feitos.has(id);
      $('aFim').innerHTML = `<div class="rfim"><div class="rfim-ic">${feito ? '✅' : '🏁'}</div><b>${feito ? 'Aula marcada como estudada' : 'Chegou ao fim desta parte?'}</b>
        ${feito ? '' : '<button class="btn" id="aOk">Marcar como estudada</button>'}
        ${prox ? `<button class="btn ${feito ? '' : 'sec2'}" id="aProx">Próximo: ${esc(prox.titulo)} ›</button>` : ''}</div>`;
      if ($('aOk')) $('aOk').onclick = async e => { e.target.disabled = true; const r = await sb.from('progresso_materiais').insert({ material_id: id }); if (r.error) { toast('Erro: ' + r.error.message); e.target.disabled = false; return } Aluno.d.feitos.add(id); Jogo.mudou = true; toast('Boa! Aula concluída.'); fim() };
      if ($('aProx')) $('aProx').onclick = () => prox.categoria === 'aula' && !prox.storage_path ? Aula.abrir(prox.id, prox.titulo, nomeArq(prox))
        : prox.categoria === 'flashcards' ? Flash.abrir(prox.semana_id, prox.id) : Quiz.abrir(prox.semana_id, prox.id, false);
    };
    fim();
  }
};

// guia rápido da primeira visita: destaca 4 pontos da tela e some
const Tour = {
  passos: [
    ['.crono', '📅 O que estudar hoje', 'Monte aqui o seu cronograma. Depois, este cartão mostra o que estudar a cada dia. É só tocar em Estudar.'],
    ['.passos', '🔵 As etapas da semana', 'Cada bolinha é uma etapa de cerca de 4h. Toque para abrir. Ela vai enchendo conforme você avança.'],
    ['.dia.aberto .item .chk', '✓ Marque o que terminou', 'Toque no círculo quando concluir um item. Questões e flashcards se marcam sozinhos quando você chega ao fim.'],
    ['#nav', '🧭 O resto da plataforma', 'Em Materiais ficam todas as semanas; no Edital, o seu progresso por tópico; em Leis, a lei seca completa.']
  ],
  iniciar() {
    if ($('tour') || !$('conteudo') || Aluno.aba !== 'inicio') return;
    this.lista = this.passos.filter(p => { const e = document.querySelector(p[0]); return e && e.getClientRects().length });
    if (!this.lista.length) return;
    const d = document.createElement('div'); d.id = 'tour';
    d.innerHTML = '<div class="tr-luz"></div><div class="tr-box"><div class="tr-n"></div><b></b><p></p><div class="tr-bt"><button class="lnk" id="trPular">Pular</button><button class="dl gold" id="trOk">Próximo</button></div></div>';
    document.body.appendChild(d);
    $('trPular').onclick = () => this.fim();
    $('trOk').onclick = () => this.ir(this.i + 1);
    this.onr = () => this.pos(); addEventListener('resize', this.onr);
    this.ir(0);
  },
  ir(i) {
    if (i >= this.lista.length) return this.fim();
    this.i = i; const [sel, t, txt] = this.lista[i], e = document.querySelector(sel);
    $('tour').querySelector('.tr-n').textContent = `${i + 1} de ${this.lista.length}`;
    $('tour').querySelector('b').textContent = t; $('tour').querySelector('p').textContent = txt;
    $('trOk').textContent = i + 1 < this.lista.length ? 'Próximo' : 'Entendi!';
    if (sel !== '#nav') e.scrollIntoView({ block: e.offsetHeight > innerHeight * .45 ? 'start' : 'center', behavior: 'smooth' });
    setTimeout(() => this.pos(), 380);
  },
  pos() {
    const e = document.querySelector(this.lista[this.i][0]); if (!e || !$('tour')) return;
    const r = e.getBoundingClientRect(), m = 6, luz = $('tour').querySelector('.tr-luz'), box = $('tour').querySelector('.tr-box');
    Object.assign(luz.style, { left: r.left - m + 'px', top: r.top - m + 'px', width: r.width + m * 2 + 'px', height: r.height + m * 2 + 'px' });
    const h = box.offsetHeight, alto = r.height > innerHeight * .45;
    box.style.top = alto ? innerHeight - h - 90 + 'px' : r.bottom + h + 24 < innerHeight ? r.bottom + 14 + 'px' : Math.max(12, r.top - h - 14) + 'px';
    box.style.left = Math.min(Math.max(12, r.left), innerWidth - box.offsetWidth - 12) + 'px';
  },
  fim() { ls.set('tour1', '1'); removeEventListener('resize', this.onr); $('tour')?.remove() }
};

const Jogo = {
  abrir(titulo) { $('jCorpo').onscroll = null; $('jogo').classList.remove('noite', 'sum-on'); $('jTitulo').textContent = titulo; if ($('jogo').classList.contains('hidden')) abrirCamada('jogo'); $('jogo').classList.remove('hidden'); document.body.style.overflow = 'hidden'; $('jCorpo').innerHTML = '<div class="spin">Carregando…</div>' },
  fechar() { clearInterval(Prova.tm); $('jCorpo').onscroll = null; $('jogo').classList.remove('noite', 'sum-on'); $('jogo').classList.add('hidden'); document.body.style.overflow = ''; if (Jogo.mudou && usuario) { Jogo.mudou = false; Aluno.carregar().then(() => Aluno.render()) } }
};
$('jFechar').onclick = () => fecharCamada(() => Jogo.fechar());
const limpaHtml = s => esc(s || '').replace(/&lt;(\/?)(b|i|p)&gt;/g, '<$1$2>').replace(/&lt;br\s*\/?&gt;/g, '<br>');

// esquema visual da questão (SVG guardado compactado, "gz:")
async function esquemaQ(q, alvo) {
  if (!q.esquema || !alvo) return;
  try {
    let s = q.esquema;
    if (s.startsWith('gz:')) { const bin = Uint8Array.from(atob(s.slice(3)), c => c.charCodeAt(0)); s = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text() }
    if (s.startsWith('<!--rich-->')) {  // comentário completo em formato de mini aula (tabelas, caixas, desenhos)
      alvo.innerHTML = `<div class="aula qrich">${s.replace(/<p>[^<]*(?:Instagram @haroldo|@haroldoconcurseiro)[^<]*<\/p>/g, '').replace(/\s*HAROLDO CONCURS\w* · Instagram @\w+ · WhatsApp \(65\) 99681-8656/g, '')}</div>`;
      alvo.querySelectorAll('figure.esq, figure.des').forEach(f => f.onclick = () => f.classList.toggle('zoom'));
      return;
    }
    if (!s.trim().startsWith('<svg')) return;
    alvo.innerHTML = `<figure class="esq"><figcaption><b>ESQUEMA</b> | ${esc(q.esquema_titulo || '')}</figcaption>${s}</figure>`;
    alvo.querySelector('figure').onclick = e => e.currentTarget.classList.toggle('zoom');
  } catch (e) { }
}

// HTML do comentário completo (esquema) para o PDF das questões
async function esqHtml(q) {
  if (!q.esquema) return '';
  try {
    let s = q.esquema;
    if (s.startsWith('gz:')) { const bin = Uint8Array.from(atob(s.slice(3)), c => c.charCodeAt(0)); s = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text() }
    if (s.startsWith('<!--rich-->')) return `<div class="aula qrich">${s.replace(/<p>[^<]*(?:Instagram @haroldo|@haroldoconcurseiro)[^<]*<\/p>/g, '')}</div>`;
    if (s.trim().startsWith('<svg')) return `<figure class="esq"><figcaption><b>ESQUEMA</b> | ${esc(q.esquema_titulo || '')}</figcaption>${s}</figure>`;
  } catch (e) { }
  return '';
}
// mostra um HTML pronto no leitor e abre a janela de salvar em PDF
function imprimivel(html, titulo, arquivo, auto) {
  const marca = usuario ? esc(`${usuario.user_metadata?.nome || ''} · ${usuario.email}`) : 'Amostra grátis · Haroldo Concurso';
  $('jCorpo').innerHTML = `<div class="rbar"><span class="rtempo">Versão para baixar</span><button class="dl gold" id="aPdf">Baixar PDF</button></div>
    <div class="rlay"><div class="rtexto"><div class="wm" aria-hidden="true">${usuario ? `Uso exclusivo de ${marca}` : marca}</div>
    <article class="aula">${html}<p class="uso">${usuario ? `Material de uso exclusivo de ${marca}.` : 'Amostra grátis.'} Proibida a reprodução ou o compartilhamento.</p></article></div></div>`;
  $('jCorpo').scrollTop = 0;
  $('jCorpo').querySelectorAll('figure.esq, figure.des').forEach(f => f.onclick = () => f.classList.toggle('zoom'));
  $('aPdf').onclick = () => {
    const t0 = document.title; document.title = arquivo || titulo || t0;
    document.body.classList.add('imprimindo');
    setTimeout(() => { window.print(); document.body.classList.remove('imprimindo'); setTimeout(() => { document.title = t0 }, 1000) }, 50)
  };
  if (auto) setTimeout(() => $('aPdf').click(), 700);
}

const Quiz = {
  // caderno em PDF: questões para resolver, depois comentadas (gabarito no fim de cada comentário) e gabarito final
  async pdf(matId, titulo, arquivo) {
    Jogo.abrir(titulo);
    const { data: qs, error } = await sb.from('questoes').select('*').eq('material_id', matId).order('ordem');
    if (error || !qs?.length) { $('jCorpo').innerHTML = '<div class="empty"><h3>Não foi possível preparar o PDF.</h3><p>Verifique sua internet e tente de novo.</p></div>'; return }
    const LT = 'ABCDE', gabT = q => q.tipo === 'ce' ? (q.gabarito === 'C' ? 'Certo' : 'Errado') : 'letra ' + q.gabarito;
    const enun = (q, i) => `<div class="pq"><div class="pqn">Questão ${i + 1}${q.assunto ? ' · ' + esc(q.assunto.split(' · Real: ')[0]) : ''}</div>${q.texto_base ? `<div class="pqt">${q.texto_base.startsWith('<svg') ? q.texto_base : esc(q.texto_base)}</div>` : ''}<div class="pqe">${rt(q.enunciado)}</div>${q.tipo === 'ce' ? '<p>(   ) Certo   (   ) Errado</p>' : `<ol class="palt">${(q.alternativas || []).map((t, k) => `<li><b>${LT[k]})</b> ${rt(t)}</li>`).join('')}</ol>`}</div>`;
    let h = `<h2>${esc(titulo)}</h2><p>Parte 1: resolva as ${qs.length} questões. Parte 2: confira os comentários. No fim, o gabarito.</p><h2>Parte 1 · Questões para resolver</h2>` + qs.map(enun).join('');
    h += '<h2 class="pbreak">Parte 2 · Questões comentadas</h2>';
    for (const [i, q] of qs.entries()) h += `<div class="pbloco">${enun(q, i)}<div class="qcom"><div class="qct">Comentário</div>${limpaHtml(q.comentario || '')}${await esqHtml(q)}${q.armadilha ? `<div class="qbox arm"><div class="qbt">⚠️ Armadilha</div>${limpaHtml(q.armadilha)}</div>` : ''}<p class="qgab">Gabarito: ${gabT(q)}</p></div></div>`;
    h += `<h2 class="pbreak">Gabarito</h2><p>${qs.map((q, i) => `<span class="pgab"><b>${i + 1}</b> – ${q.tipo === 'ce' ? gabT(q) : q.gabarito}</span>`).join(' ')}</p>`;
    imprimivel(h, titulo, arquivo, true);
  },
  async abrir(semana, matId, soErros) {
    Jogo.abrir(soErros ? 'Caderno de erros' : 'Questões comentadas');
    this.matId = matId; this.soErros = soErros;
    let q = sb.from('questoes').select('*').order('ordem');
    q = semana === 'todas' ? filtroLib(q, Aluno.d.libIds, Aluno.d.libLig) : matId ? q.eq('material_id', matId) : q.eq('semana_id', semana);
    const [{ data: qs }, { data: rs }] = await Promise.all([q, usuario ? sb.from('respostas').select('questao_id,resposta,acertou,tentativas').eq('user_id', usuario.id) : { data: [] }]);
    this.resp = new Map((rs || []).map(r => [r.questao_id, r]));
    this.todas = qs || [];
    if (soErros) { this.fila = this.todas.filter(x => this.resp.get(x.id)?.acertou === false); return this.fila.length ? this.mostrar(0) : this.vazio('Seu caderno de erros está vazio. 🎉') }
    this.inicio();
  },
  vazio(t) { $('jCorpo').innerHTML = `<div class="empty"><h3>${t}</h3></div>` },
  inicio() {
    const tot = this.todas.length, resp = this.todas.filter(x => this.resp.has(x.id)), ac = resp.filter(x => this.resp.get(x.id).acertou).length;
    const erradas = resp.length - ac, pend = this.todas.findIndex(x => !this.resp.has(x.id));
    $('jCorpo').innerHTML = `<div class="qstart"><div class="ring" style="--p:${tot ? Math.round(resp.length / tot * 100) : 0}"><span>${resp.length}/${tot}</span></div>
      <h3>${tot} questões comentadas</h3>${resp.length ? `<div class="qstats"><div><b>${resp.length}</b><span>respondidas</span></div><div class="ok"><b>${ac}</b><span>acertos</span></div><div class="no"><b>${erradas}</b><span>erros</span></div></div>` : ''}<p class="wd">${resp.length ? `Você já respondeu ${resp.length} · acertou ${ac} (${Math.round(ac / resp.length * 100)}%)` : 'Responda e veja na hora o comentário de cada questão.'}</p>
      ${pend >= 0 ? `<button class="btn" id="qCont">${resp.length ? 'Continuar de onde parei' : 'Começar'}</button>` : ''}
      ${erradas ? `<button class="btn sec2" id="qErr">Refazer só as que errei (${erradas})</button>` : ''}
      ${resp.length ? `<button class="btn sec2" id="qTudo">Recomeçar do início</button>` : ''}</div>`;
    if ($('qCont')) $('qCont').onclick = () => { this.fila = this.todas; this.mostrar(pend) };
    if ($('qErr')) $('qErr').onclick = () => { this.fila = this.todas.filter(x => this.resp.get(x.id)?.acertou === false); this.mostrar(0) };
    if ($('qTudo')) $('qTudo').onclick = () => { this.fila = this.todas; this.mostrar(0) };
  },
  mostrar(i) {
    this.i = i; const q = this.fila[i]; if (!q) return this.fim();
    const ops = q.tipo === 'ce' ? [['C', 'Certo'], ['E', 'Errado']] : (q.alternativas || []).map((t, k) => ['ABCDE'[k], t]);
    $('jCorpo').innerHTML = `<div class="qbar"><div style="width:${Math.round(i / this.fila.length * 100)}%"></div></div>
      <div class="qmeta"><b>Questão ${i + 1}</b><span>de ${this.fila.length}</span>${q.tipo === 'ce' ? '<em class="qtag">Certo ou Errado</em>' : ''}</div>${q.assunto ? `<div class="qtags"><span class="qassunto">${esc(q.assunto.split(' · Real: ')[0])}</span>${q.assunto.includes(' · Real: ') ? `<span class="qreal">⭐ Questão real · ${esc(q.assunto.split(' · Real: ')[1])}</span>` : ''}</div>` : ''}
      ${q.texto_base ? `<details class="qtexto" ${i === 0 || this.fila[i - 1]?.texto_base !== q.texto_base ? 'open' : ''}><summary>📄 Leia o texto</summary><div>${q.texto_base.startsWith('<svg') ? q.texto_base : esc(q.texto_base)}</div></details>` : ''}
      <div class="qenun">${rt(q.enunciado)}</div>
      <div class="qops ${q.tipo === 'ce' ? 'ce' : ''}">${ops.map(([L, t]) => `<button class="qop" data-op="${L}">${q.tipo === 'ce' ? '' : `<b class="ql">${L}</b>`}<span>${rt(t)}</span></button>`).join('')}</div>
      <div id="qFeed"></div>`;
    $('jCorpo').scrollTop = 0;
    $('jCorpo').querySelectorAll('.qop').forEach(b => b.onclick = () => this.responder(q, b.dataset.op));
  },
  async responder(q, op) {
    const ok = op === q.gabarito;
    $('jCorpo').querySelectorAll('.qop').forEach(b => { b.disabled = true; if (b.dataset.op === q.gabarito) b.classList.add('certa'); else if (b.dataset.op === op) b.classList.add('errada'); else b.classList.add('apaga') });
    const ant = this.resp.get(q.id);
    const linha = { questao_id: q.id, resposta: op, acertou: ok, tentativas: (ant?.tentativas || 0) + 1, respondido_em: new Date().toISOString() };
    this.resp.set(q.id, linha); Jogo.mudou = true;
    if (usuario) sb.from('respostas').upsert(linha, { onConflict: 'user_id,questao_id' }).then(r => r.error && toast('Erro ao salvar: ' + r.error.message));
    const gab = q.tipo === 'ce' ? (q.gabarito === 'C' ? 'Certo' : 'Errado') : 'letra ' + q.gabarito;
    $('qFeed').innerHTML = `<div class="qres ${ok ? 'ok' : 'no'}"><span>${ok ? '✓' : '✗'}</span><div>${ok ? 'Você acertou!' : 'Não foi dessa vez.'}<small>${ok ? 'Leia o comentário para fixar o porquê.' : `Você marcou ${q.tipo === 'ce' ? (op === 'C' ? 'Certo' : 'Errado') : 'a letra ' + op}. Veja onde está o erro.`}</small></div></div>
      <div class="qcom"><div class="qct">Comentário</div>${limpaHtml(q.comentario)}<div class="qesq"></div>
      ${q.como_cobra ? `<div class="qbox cobra"><div class="qbt">🎯 ${q.como_cobra.startsWith('<b>') ? 'Ponto de atenção' : 'Como a banca cobra'}</div>${limpaHtml(q.como_cobra.replace(/^<b>[^<]*<\/b>\s*/, ''))}</div>` : ''}
      ${q.armadilha ? `<div class="qbox arm"><div class="qbt">⚠️ Armadilha</div>${limpaHtml(q.armadilha)}</div>` : ''}
      <p class="qgab">Gabarito: ${gab}</p></div>
      <div class="qprox"><button class="btn" id="qProx">${this.i + 1 < this.fila.length ? 'Próxima questão ›' : 'Ver resultado'}</button></div>`;
    $('qProx').onclick = () => this.mostrar(this.i + 1);
    esquemaQ(q, $('qFeed').querySelector('.qesq'));
    $('qFeed').scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
  async fim() {
    const ids = this.fila.map(x => x.id), ac = ids.filter(id => this.resp.get(id)?.acertou).length, pct = ids.length ? Math.round(ac / ids.length * 100) : 0;
    if (usuario && this.matId && this.todas.every(x => this.resp.has(x.id)) && !Aluno.d.feitos.has(this.matId)) { await sb.from('progresso_materiais').insert({ material_id: this.matId }); Jogo.mudou = true }
    $('jCorpo').innerHTML = `<div class="qstart"><div class="ring" style="--p:${pct}"><span>${pct}%</span></div>
      <h3>${pct >= 80 ? 'Excelente! 🔥' : pct >= 60 ? 'Bom resultado! 💪' : 'Continue treinando! 📚'}</h3>
      <p class="wd">Você acertou ${ac} de ${ids.length} nesta rodada.${ids.length - ac ? (usuario ? ' As que você errou foram para o seu Caderno de erros.' : ' ' + NA_ASSIN + ', as que você errou vão para o seu Caderno de erros.') : ''}</p>
      ${ids.length - ac ? '<button class="btn" id="qErr2">Refazer as que errei</button>' : ''}<button class="btn sec2" id="qSair">Voltar</button></div>${Demo.cta()}`;
    if ($('qErr2')) $('qErr2').onclick = () => { this.fila = this.fila.filter(x => !this.resp.get(x.id)?.acertou); this.mostrar(0) };
    $('qSair').onclick = () => fecharCamada(() => Jogo.fechar());
  }
};

// ---------- SIMULADO (MODO PROVA) ----------
const Prova = {
  DUR: 150 * 60 * 1000,
  chave() { return 'prova_' + (usuario ? usuario.id : 'amostra') + '_' + this.matId },
  salvar() { ls.set(this.chave(), JSON.stringify(this.st)) },
  async abrir(matId) {
    Jogo.abrir('Simulado'); this.matId = matId; clearInterval(this.tm);
    const [{ data: qs }, { data: rs }] = await Promise.all([sb.from('questoes').select('*').eq('material_id', matId).order('ordem'), usuario ? sb.from('respostas').select('questao_id,resposta,acertou').eq('user_id', usuario.id) : { data: [] }]);
    this.qs = qs || []; this.resp = new Map((rs || []).map(r => [r.questao_id, r]));
    try { this.st = JSON.parse(ls.get(this.chave()) || 'null') } catch { this.st = null }
    if (!this.st && this.qs.length && this.qs.every(q => this.resp.has(q.id))) this.st = { ini: 0, fim: 0, marc: Object.fromEntries(this.qs.map(q => [q.id, this.resp.get(q.id).resposta])), entregue: true };
    if (!this.qs.length) return Quiz.vazio('Simulado em preparação.');
    if (this.st?.entregue) return this.resultado();
    if (this.st?.ini) return this.mostrar(this.st.i || 0);
    this.inicio();
  },
  disc(q) { return (q.assunto || 'Geral').split(' · ')[0] },
  inicio() {
    const n = this.qs.length, ce = this.qs.filter(q => q.tipo === 'ce').length;
    $('jCorpo').innerHTML = `<div class="qstart"><div class="ring" style="--p:0"><span>${n}</span></div>
      <h3>Simulado semanal</h3>
      <p class="wd">${n} questões (${n - ce} de múltipla escolha e ${ce} de certo ou errado) · <b>2h30</b> de prova.</p>
      <div class="pv-reg"><p>• Faça sem consulta, como no dia da prova.</p><p>• Você pode trocar a resposta e navegar entre as questões até entregar.</p><p>• O gabarito e os comentários aparecem <b>só depois de entregar</b>.</p><p>• 1 ponto por acerto; errada ou em branco vale zero; não há desconto.</p><p>• Ao fim do tempo, a prova é entregue automaticamente. Se fechar o app, o tempo continua correndo.</p></div>
      <button class="btn" id="pIni">Começar o simulado</button></div>`;
    $('pIni').onclick = () => { this.st = { ini: Date.now(), marc: {}, i: 0 }; this.salvar(); this.mostrar(0) };
  },
  resta() { return this.st.ini + this.DUR - Date.now() },
  relogio() {
    const r = this.resta(), el = $('pTimer');
    if (!el) return clearInterval(this.tm);
    if (r <= 0) { clearInterval(this.tm); return this.entregar(true) }
    const t = Math.ceil(r / 1000), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), sg = t % 60;
    el.textContent = `⏱ ${h}:${String(m).padStart(2, '0')}:${String(sg).padStart(2, '0')}`;
    el.classList.toggle('urg', r < 10 * 60 * 1000);
  },
  mostrar(i) {
    if (this.resta() <= 0) return this.entregar(true);
    this.st.i = i; this.salvar();
    const q = this.qs[i], n = this.qs.length, marc = this.st.marc[q.id], resp = Object.keys(this.st.marc).length;
    const ops = q.tipo === 'ce' ? [['C', 'Certo'], ['E', 'Errado']] : (q.alternativas || []).map((t, k) => ['ABCDE'[k], t]);
    $('jCorpo').innerHTML = `<div class="pv-top"><span id="pTimer" class="pv-timer"></span><span class="wd">${resp}/${n} respondidas</span><button class="dl alt" id="pMapa">Questões</button></div>
      <div id="pGrade" class="pv-grade hidden">${this.qs.map((x, k) => `<button class="pv-n ${this.st.marc[x.id] ? 'ok' : ''} ${k === i ? 'at' : ''}" data-ir="${k}">${k + 1}</button>`).join('')}</div>
      <div class="qmeta">Questão ${i + 1} de ${n} · ${esc(this.disc(q))}${q.tipo === 'ce' ? ' · <b>Certo ou Errado</b>' : ''}</div>
      ${q.texto_base ? `<details class="qtexto" ${i === 0 || this.qs[i - 1]?.texto_base !== q.texto_base ? 'open' : ''}><summary>📄 Leia o texto</summary><div>${q.texto_base.startsWith('<svg') ? q.texto_base : esc(q.texto_base)}</div></details>` : ''}
      <div class="qenun">${rt(q.enunciado)}</div>
      <div class="qops ${q.tipo === 'ce' ? 'ce' : ''}">${ops.map(([L, t]) => `<button class="qop ${marc === L ? 'marc' : ''}" data-op="${L}"><b>${q.tipo === 'ce' ? '' : L + ')'}</b> <span>${rt(t)}</span></button>`).join('')}</div>
      <div class="pv-nav"><button class="btn sec2" id="pAnt" ${i ? '' : 'disabled'}>‹ Anterior</button><button class="btn" id="pProx">${i + 1 < n ? 'Próxima ›' : 'Revisar e entregar'}</button></div>
      <button class="btn sec2" id="pEnt" style="margin-top:8px">Entregar o simulado</button>`;
    $('jCorpo').scrollTop = 0; this.relogio(); clearInterval(this.tm); this.tm = setInterval(() => this.relogio(), 1000);
    $('jCorpo').querySelectorAll('.qop').forEach(b => b.onclick = () => {
      if (this.st.marc[q.id] === b.dataset.op) delete this.st.marc[q.id]; else this.st.marc[q.id] = b.dataset.op;
      this.salvar(); this.mostrar(i);
    });
    $('pMapa').onclick = () => $('pGrade').classList.toggle('hidden');
    $('jCorpo').querySelectorAll('[data-ir]').forEach(b => b.onclick = () => this.mostrar(+b.dataset.ir));
    $('pAnt').onclick = () => this.mostrar(i - 1);
    $('pProx').onclick = () => i + 1 < n ? this.mostrar(i + 1) : this.confirmar();
    $('pEnt').onclick = () => this.confirmar();
  },
  confirmar() {
    const n = this.qs.length, br = this.qs.filter(q => !this.st.marc[q.id]).length;
    $('jCorpo').innerHTML = `<div class="pv-top"><span id="pTimer" class="pv-timer"></span></div><div class="qstart">
      <h3>Entregar o simulado?</h3><p class="wd">${br ? `Você deixou <b>${br}</b> ${br > 1 ? 'questões' : 'questão'} em branco.` : 'Você respondeu todas as questões.'} Depois de entregar, não dá para mudar as respostas.</p>
      <button class="btn" id="pSim">Entregar agora</button><button class="btn sec2" id="pVolta">Voltar à prova</button>
      ${br ? `<div class="pv-grade">${this.qs.map((x, k) => this.st.marc[x.id] ? '' : `<button class="pv-n" data-ir="${k}">${k + 1}</button>`).join('')}</div>` : ''}</div>`;
    this.relogio();
    $('pSim').onclick = () => this.entregar(false);
    $('pVolta').onclick = () => this.mostrar(this.st.i || 0);
    $('jCorpo').querySelectorAll('[data-ir]').forEach(b => b.onclick = () => this.mostrar(+b.dataset.ir));
  },
  async entregar(auto) {
    clearInterval(this.tm);
    if (this.st.entregue) return this.resultado();
    this.st.entregue = true; this.st.fim = Math.min(Date.now(), this.st.ini + this.DUR); this.st.auto = auto; this.salvar();
    $('jCorpo').innerHTML = '<div class="spin">Corrigindo…</div>';
    const linhas = this.qs.filter(q => this.st.marc[q.id]).map(q => {
      const ant = this.resp.get(q.id), op = this.st.marc[q.id];
      return { questao_id: q.id, resposta: op, acertou: op === q.gabarito, tentativas: (ant?.tentativas || 0) + 1, respondido_em: new Date().toISOString() };
    });
    if (linhas.length && usuario) { const r = await sb.from('respostas').upsert(linhas, { onConflict: 'user_id,questao_id' }); if (r.error) toast('Erro ao salvar: ' + r.error.message) }
    linhas.forEach(l => this.resp.set(l.questao_id, l));
    if (usuario && !Aluno.d.feitos.has(this.matId)) await sb.from('progresso_materiais').insert({ material_id: this.matId });
    Jogo.mudou = true;
    this.resultado();
  },
  resultado() {
    const m = this.st.marc, n = this.qs.length, ac = this.qs.filter(q => m[q.id] === q.gabarito).length, pct = Math.round(ac / n * 100);
    const por = {};
    this.qs.forEach(q => { const d = this.disc(q); por[d] = por[d] || { t: 0, a: 0, b: 0 }; por[d].t++; if (m[q.id] === q.gabarito) por[d].a++; if (!m[q.id]) por[d].b++ });
    const min = this.st.ini && this.st.fim ? Math.round((this.st.fim - this.st.ini) / 60000) : null;
    $('jCorpo').innerHTML = `<div class="qstart"><div class="ring" style="--p:${pct}"><span>${ac}/${n}</span></div>
      <h3>${pct >= 80 ? 'Excelente! 🔥' : pct >= 60 ? 'Bom resultado! 💪' : 'Continue treinando! 📚'}</h3>
      <p class="wd">Você fez <b>${ac} pontos</b> de ${n} (${pct}%)${min !== null ? ` em ${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}` : ''}.${this.st.auto ? ' A prova foi entregue ao fim do tempo.' : ''}</p></div>
      <div class="pv-tab"><div class="pv-row h"><span>Disciplina</span><span>Acertos</span><span>%</span></div>
      ${Object.entries(por).map(([d, v]) => { const p = Math.round(v.a / v.t * 100); return `<div class="pv-row ${p < 60 ? 'low' : ''}"><span>${esc(d)}</span><span>${v.a}/${v.t}</span><span>${p}%</span></div>` }).join('')}</div>
      <p class="wd" style="margin:8px 2px">São poucas questões por disciplina: use o quadro como orientação. Onde ficou abaixo de 60%, reveja a aula e os flashcards. Revise também os acertos que vieram de chute.</p>
      <button class="btn" id="pRev">Ver gabarito e comentários</button>
      <button class="btn sec2" id="pNovo">Refazer o simulado</button><button class="btn sec2" id="pSair">Voltar</button>${Demo.cta()}`;
    $('pRev').onclick = () => this.revisar(0);
    $('pNovo').onclick = () => { ls.set(this.chave(), ''); this.st = null; this.inicio() };
    $('pSair').onclick = () => fecharCamada(() => Jogo.fechar());
  },
  revisar(i) {
    const q = this.qs[i], n = this.qs.length, marc = this.st.marc[q.id];
    const ops = q.tipo === 'ce' ? [['C', 'Certo'], ['E', 'Errado']] : (q.alternativas || []).map((t, k) => ['ABCDE'[k], t]);
    const gab = q.tipo === 'ce' ? (q.gabarito === 'C' ? 'Certo' : 'Errado') : 'letra ' + q.gabarito;
    $('jCorpo').innerHTML = `<div class="qbar"><div style="width:${Math.round((i + 1) / n * 100)}%"></div></div>
      <div class="qmeta">Correção · questão ${i + 1} de ${n}${q.assunto ? ' · ' + esc(q.assunto) : ''}</div>
      ${q.texto_base ? `<details class="qtexto"><summary>📄 Leia o texto</summary><div>${q.texto_base.startsWith('<svg') ? q.texto_base : esc(q.texto_base)}</div></details>` : ''}
      <div class="qenun">${rt(q.enunciado)}</div>
      <div class="qops ${q.tipo === 'ce' ? 'ce' : ''}">${ops.map(([L, t]) => `<button class="qop ${L === q.gabarito ? 'certa' : L === marc ? 'errada' : ''}" disabled><b>${q.tipo === 'ce' ? '' : L + ')'}</b> <span>${rt(t)}</span></button>`).join('')}</div>
      <div class="qres ${marc === q.gabarito ? 'ok' : 'no'}">${!marc ? '⬜ Em branco.' : marc === q.gabarito ? '✅ Você acertou.' : '❌ Você marcou ' + (q.tipo === 'ce' ? (marc === 'C' ? 'Certo' : 'Errado') : marc) + '.'}</div>
      <div class="qcom"><div class="qct">Comentário</div>${limpaHtml(q.comentario)}<div class="qesq"></div>
      ${q.como_cobra ? `<div class="qbox cobra"><div class="qbt">🎯 ${q.como_cobra.startsWith('<b>') ? 'Ponto de atenção' : 'Como a banca cobra'}</div>${limpaHtml(q.como_cobra.replace(/^<b>[^<]*<\/b>\s*/, ''))}</div>` : ''}
      ${q.armadilha ? `<div class="qbox arm"><div class="qbt">⚠️ Armadilha</div>${limpaHtml(q.armadilha)}</div>` : ''}
      <p class="qgab">Gabarito: ${gab}</p></div>
      <div class="pv-nav"><button class="btn sec2" id="rAnt" ${i ? '' : 'disabled'}>‹ Anterior</button><button class="btn" id="rProx">${i + 1 < n ? 'Próxima ›' : 'Ver resultado'}</button></div>`;
    $('jCorpo').scrollTop = 0;
    $('rAnt').onclick = () => this.revisar(i - 1);
    $('rProx').onclick = () => i + 1 < n ? this.revisar(i + 1) : this.resultado();
    esquemaQ(q, $('jCorpo').querySelector('.qesq'));
  }
};

// ---------- FLASHCARDS COM REVISÃO ESPAÇADA ----------
const INTERVALOS = [1, 3, 7, 15, 30];
const FTIPO = { lei: ['📜 LEI SECA', '#C9971F'], peg: ['⚠️ PEGADINHA', '#C0392B'], jur: ['⚖️ JURISPRUDÊNCIA', '#6B4FA0'], con: ['💡 CONCEITO', '#2F6FB2'], cmp: ['🔀 COMPARATIVO', '#1E7A4F'] };
const limpaCard = s => esc(s || '').replace(/&lt;(\/?)(b|i|table|tr|th|td)&gt;/g, '<$1$2>').replace(/&lt;br\s*\/?&gt;/g, '<br>');
const Flash = {
  async abrir(semana, matId) {
    Jogo.abrir('Flashcards'); this.matId = matId;
    let q = sb.from('flashcards').select('*').order('ordem');
    q = semana === 'todas' ? filtroLib(q, Aluno.d.libIds, Aluno.d.libLig) : matId ? q.eq('material_id', matId) : q.eq('semana_id', semana);
    const [{ data: cs }, { data: rv }] = await Promise.all([q, usuario ? sb.from('flash_revisao').select('card_id,caixa,proxima').eq('user_id', usuario.id) : { data: [] }]);
    this.rev = new Map((rv || []).map(r => [r.card_id, r])); this.cards = cs || [];
    const h = iso(hoje());
    const dev = this.cards.filter(c => !this.rev.has(c.id) || this.rev.get(c.id).proxima <= h);
    const vistos = this.cards.filter(c => this.rev.has(c.id)).length;
    $('jCorpo').innerHTML = `<div class="qstart"><div class="ring" style="--p:${this.cards.length ? Math.round(vistos / this.cards.length * 100) : 0}"><span>${vistos}/${this.cards.length}</span></div>
      <h3>${dev.length ? dev.length + ' card' + (dev.length > 1 ? 's' : '') + ' para hoje' : 'Tudo revisado por hoje! ✅'}</h3>
      <div class="qstats"><div><b>${this.cards.length - vistos}</b><span>novos</span></div><div class="no"><b>${dev.length - (this.cards.length - vistos)}</b><span>para revisar</span></div><div class="ok"><b>${this.cards.filter(c => (this.rev.get(c.id)?.caixa ?? -1) >= 2).length}</b><span>dominados</span></div></div>
      <p class="wd">Leia a pergunta, tente lembrar e vire o card. Marque <b>Sabia</b> ou <b>Revisar</b>: os que você marcar para revisar voltam antes.</p>
      ${dev.length ? '<button class="btn" id="fIni">Começar</button>' : ''}<button class="btn sec2" id="fTodos">Praticar todos os ${this.cards.length}</button></div>`;
    if ($('fIni')) $('fIni').onclick = () => this.sessao(dev);
    $('fTodos').onclick = () => this.sessao([...this.cards]);
  },
  sessao(lista) {
    this.fila = lista; this.feitos = 0; this.revisar = 0; this.total = lista.length;
    document.onkeydown = e => {
      if ($('jogo').classList.contains('hidden') || !$('fCard')) { document.onkeydown = null; return }
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); $('fCard').click() }
      else if (!$('fBtns').classList.contains('hidden') && (e.key === '1' || e.key === 'ArrowLeft')) $('fRev').click()
      else if (!$('fBtns').classList.contains('hidden') && (e.key === '2' || e.key === 'ArrowRight')) $('fSab').click();
    };
    this.mostrar();
  },
  mostrar() {
    const c = this.fila[0]; if (!c) return this.fim();
    const t = FTIPO[c.tipo], cor = t ? t[1] : 'var(--gold)';
    const ant = this.rev.get(c.id), cx = Math.min((ant?.caixa ?? -1) + 1, INTERVALOS.length - 1), dd = INTERVALOS[cx];
    const pct = Math.round(this.feitos / Math.max(1, this.total) * 100);
    $('jCorpo').innerHTML = `<div class="qbar"><div style="width:${pct}%"></div></div>
      <div class="fmeta"><span>${this.feitos} de ${this.total} dominados nesta sessão</span><span>${this.revisar ? `🔁 ${this.revisar} para rever` : ''}</span></div>
      <div class="fdeck ${this.fila.length > 1 ? 'mais' : ''}"><div class="fc2" id="fCard"><div class="ffr2">${t ? `<span class="ftag" style="background:${cor}">${t[0]}</span>` : '<span class="ftag" style="background:var(--gold)">PERGUNTA</span>'}
        <div class="fq"><span>${limpaCard(c.frente)}</span></div><em>👆 Toque para ver a resposta<span class="so-tecla"> · ou aperte espaço</span></em></div>
        <div class="fbk2 hidden" style="border-color:${cor}"><div class="fvt" style="background:${cor}">RESPOSTA</div>
        <div class="fv" style="--fc:${cor}">${limpaCard(c.verso)}</div>
        ${c.fonte || c.dica ? `<div class="fft">${c.fonte ? `<span class="fsrc">📌 ${esc(c.fonte)}</span>` : ''}${c.dica ? `<div class="fdica">🧠 <b>Gancho:</b> ${esc(c.dica)}</div>` : ''}</div>` : ''}</div></div></div>
      <div class="fbtns hidden" id="fBtns"><button class="btn rv" id="fRev">🔁 Revisar<small>volta ainda hoje</small></button><button class="btn sb" id="fSab">✅ Sabia<small>volta em ${dd} dia${dd > 1 ? 's' : ''}</small></button></div>`;
    $('fCard').onclick = () => { $('fCard').classList.add('aberto'); $('fCard').querySelector('.fbk2').classList.remove('hidden'); $('fCard').querySelector('em').classList.add('hidden'); $('fBtns').classList.remove('hidden') };
    $('fRev').onclick = () => this.marcar(c, false);
    $('fSab').onclick = () => this.marcar(c, true);
  },
  marcar(c, sabia) {
    const ant = this.rev.get(c.id), cx = sabia ? Math.min((ant?.caixa ?? -1) + 1, INTERVALOS.length - 1) : 0;
    const prox = iso(addDias(hoje(), sabia ? INTERVALOS[cx] : 0));
    const linha = { card_id: c.id, caixa: cx, proxima: prox, atualizado_em: new Date().toISOString() };
    this.rev.set(c.id, linha); Jogo.mudou = true;
    if (usuario) sb.from('flash_revisao').upsert(linha, { onConflict: 'user_id,card_id' }).then(r => r.error && toast('Erro ao salvar: ' + r.error.message));
    this.fila.shift();
    if (sabia) this.feitos++; else { this.revisar++; this.fila.push(c) }
    this.mostrar();
  },
  async fim() {
    if (usuario && this.matId && this.cards.every(c => this.rev.has(c.id)) && !Aluno.d.feitos.has(this.matId)) { await sb.from('progresso_materiais').insert({ material_id: this.matId }); Jogo.mudou = true }
    $('jCorpo').innerHTML = `<div class="qstart"><div style="font-size:48px">🎉</div><h3>Sessão concluída!</h3>
      <p class="wd">${usuario ? 'Os cards voltam para revisão em 1, 3, 7, 15 e 30 dias, conforme você for acertando. Fique de olho na <b>Revisão do dia</b> no Início.' : NA_ASSIN + ', os cards voltam sozinhos para revisão em 1, 3, 7, 15 e 30 dias, conforme você for acertando.'}</p>
      <button class="btn" id="fSair">Voltar</button></div>${Demo.cta()}`;
    $('fSair').onclick = () => fecharCamada(() => Jogo.fechar());
  }
};
