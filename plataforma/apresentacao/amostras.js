/* AMOSTRAS E QUANTIDADES DA PÁGINA DE VENDA
   Enquanto a lista estiver vazia, nada aparece para o visitante e a página não fica com buraco.
   Para ver os espaços reservados, abra a página com ?dev=1 no fim do endereço.
   Só coloque aqui material de amostra: este arquivo é público.

   Modelo de amostra:
   { cargo: 'tecnico',            // 'tecnico', 'enfermeiro' ou 'todos'
     local: 'aula',               // 'aula' (pacote por aula) ou 'legislacao'
     tipo: 'Teoria completa',     // Teoria completa, Questões comentadas, Mapa mental, Flashcards ou Legislação
     titulo: 'Sinais vitais',
     capa: 'amostras/sinais-vitais-capa.jpg',
     previas: ['amostras/p1.webp', 'amostras/p2.webp'], // opcional: abre as páginas em sequência na própria tela
     previa: 'amostras/sinais-vitais-pagina.jpg',   // opcional: uma imagem só
     arquivo: 'amostras/sinais-vitais.pdf',         // opcional: abre o PDF
     botao: 'Ver amostra' } */
window.AMOSTRAS = [
  { cargo: 'tecnico', local: 'aula', tipo: 'Teoria completa', titulo: 'Sinais vitais', capa: 'amostras/sv-teoria-capa.webp', previas: ['amostras/sv-teoria-1.webp', 'amostras/sv-teoria-2.webp', 'amostras/sv-teoria-3.webp', 'amostras/sv-teoria-4.webp'], botao: 'Ver amostra' },
  { cargo: 'tecnico', local: 'aula', tipo: 'Questões comentadas', titulo: 'Sinais vitais', capa: 'amostras/sv-questoes-capa.webp', previas: ['amostras/sv-questoes-1.webp', 'amostras/sv-questoes-2.webp'], botao: 'Ver amostra' },
  { cargo: 'tecnico', local: 'aula', tipo: 'Mapas mentais', titulo: 'Sinais vitais', capa: 'amostras/sv-mapas-capa.webp', previas: ['amostras/sv-mapas-1.webp', 'amostras/sv-mapas-2.webp', 'amostras/sv-mapas-3.webp'], botao: 'Ver amostra' },
  { cargo: 'tecnico', local: 'aula', tipo: 'Flashcards', titulo: 'Sinais vitais', capa: 'amostras/sv-flashcards-capa.webp', previas: ['amostras/sv-flashcards-1.webp', 'amostras/sv-flashcards-2.webp'], botao: 'Ver amostra' },
  { cargo: 'tecnico', local: 'legislacao', tipo: 'Legislação', titulo: 'Sinais vitais', capa: 'amostras/sv-legislacao-capa.webp', previas: ['amostras/sv-legislacao-1.webp'], botao: 'Ver amostra' }
];

/* Quantidades confirmadas: aparecem embaixo do nome de cada recurso. Deixe vazio para não mostrar.
   Exemplo: { tecnico: { questoes: '500 questões' }, enfermeiro: {} }
   Chaves: teoria, questoes, mapas, flashcards, legislacao */
window.QUANTIDADES = { tecnico: {}, enfermeiro: {} };
