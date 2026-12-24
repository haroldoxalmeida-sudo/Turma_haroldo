/* AMOSTRAS E QUANTIDADES DA PÁGINA DE VENDA
   Enquanto a lista estiver vazia, nada aparece para o visitante e a página não fica com buraco.
   Para ver os espaços reservados, abra a página com ?dev=1 no fim do endereço.
   Só coloque aqui material de amostra: este arquivo é público.

   Modelo de amostra:
   { cargo: 'tecnico',        // 'tecnico', 'enfermeiro' ou 'todos'
     local: 'aula', chave: 'teoria',   // chave do botão: teoria, questoes, mapas, flashcards ou legislacao
     tipo: 'Teoria completa', titulo: 'Sinais vitais', texto: 'Frase curta do cartão',
     leque: ['m1.webp', 'm2.webp', 'm3.webp'],          // três miniaturas da capa
     previas: [['p1.webp', largura, altura], ...] }     // páginas que abrem na tela */
window.AMOSTRAS = [
  { cargo: 'tecnico', local: 'aula', chave: 'teoria', tipo: 'Teoria completa', titulo: 'Sinais vitais', texto: 'O assunto explicado do zero, com esquemas, tabelas e o que já caiu em prova.',
    leque: ['amostras/sv-teoria-m1.webp', 'amostras/sv-teoria-m2.webp', 'amostras/sv-teoria-m3.webp'],
    previas: [['amostras/sv-teoria-01.webp', 1548, 2400], ['amostras/sv-teoria-02.webp', 1548, 2400], ['amostras/sv-teoria-03.webp', 1548, 2400], ['amostras/sv-teoria-04.webp', 1548, 2400], ['amostras/sv-teoria-05.webp', 1548, 1775], ['amostras/sv-teoria-06.webp', 1548, 2400], ['amostras/sv-teoria-07.webp', 1548, 2400], ['amostras/sv-teoria-08.webp', 1548, 2400], ['amostras/sv-teoria-09.webp', 1548, 1955], ['amostras/sv-teoria-10.webp', 1548, 2099]] },
  { cargo: 'tecnico', local: 'aula', chave: 'questoes', tipo: 'Questões comentadas', titulo: 'Sinais vitais', texto: 'Questões reais, com o motivo de cada alternativa e o esquema da resposta.',
    leque: ['amostras/sv-questoes-m1.webp', 'amostras/sv-questoes-m2.webp', 'amostras/sv-questoes-m3.webp'],
    previas: [['amostras/sv-questoes-01.webp', 1548, 2400], ['amostras/sv-questoes-02.webp', 1548, 2400], ['amostras/sv-questoes-03.webp', 1548, 2400], ['amostras/sv-questoes-04.webp', 1548, 819], ['amostras/sv-questoes-05.webp', 1548, 2019], ['amostras/sv-questoes-06.webp', 1548, 1546], ['amostras/sv-questoes-07.webp', 1548, 2400], ['amostras/sv-questoes-08.webp', 1548, 1463], ['amostras/sv-questoes-09.webp', 1548, 2400], ['amostras/sv-questoes-10.webp', 1548, 940]] },
  { cargo: 'tecnico', local: 'aula', chave: 'mapas', tipo: 'Mapas mentais', titulo: 'Sinais vitais', texto: 'Coloridos, com desenhos e mnemônicos para a revisão.',
    leque: ['amostras/sv-mapas-m1.webp', 'amostras/sv-mapas-m2.webp', 'amostras/sv-mapas-m3.webp'],
    previas: [['amostras/sv-mapas-01.webp', 1548, 2400], ['amostras/sv-mapas-02.webp', 1548, 2400], ['amostras/sv-mapas-03.webp', 1548, 2400], ['amostras/sv-mapas-04.webp', 1548, 2400], ['amostras/sv-mapas-05.webp', 1548, 2400], ['amostras/sv-mapas-06.webp', 1548, 2400], ['amostras/sv-mapas-07.webp', 1548, 2400], ['amostras/sv-mapas-08.webp', 1548, 2400], ['amostras/sv-mapas-09.webp', 1548, 2400], ['amostras/sv-mapas-10.webp', 1548, 2400]] },
  { cargo: 'tecnico', local: 'aula', chave: 'flashcards', tipo: 'Flashcards', titulo: 'Sinais vitais', texto: 'Pergunta de um lado, resposta do outro.',
    leque: ['amostras/sv-flashcards-m1.webp', 'amostras/sv-flashcards-m2.webp', 'amostras/sv-flashcards-m3.webp'],
    previas: [['amostras/sv-flashcards-01.webp', 1548, 2400], ['amostras/sv-flashcards-02.webp', 1548, 2400], ['amostras/sv-flashcards-03.webp', 1548, 2400], ['amostras/sv-flashcards-04.webp', 1548, 2400]] },
  { cargo: 'tecnico', local: 'aula', chave: 'legislacao', tipo: 'Legislação', titulo: 'Sinais vitais', texto: 'A letra da lei, explicada em linguagem direta.',
    leque: ['amostras/sv-legislacao-m1.webp', 'amostras/sv-legislacao-m2.webp', 'amostras/sv-legislacao-m3.webp'],
    previas: [['amostras/sv-legislacao-01.webp', 1548, 2400], ['amostras/sv-legislacao-02.webp', 1548, 2400], ['amostras/sv-legislacao-03.webp', 1548, 2400]] }
];

/* Quantidades confirmadas: aparecem embaixo do nome de cada recurso. Deixe vazio para não mostrar.
   Exemplo: { tecnico: { questoes: '500 questões' }, enfermeiro: {} }
   Chaves: teoria, questoes, mapas, flashcards, legislacao */
window.QUANTIDADES = { tecnico: {}, enfermeiro: {} };
