/* AMOSTRAS E QUANTIDADES DA PÁGINA DE VENDA
   Enquanto a lista estiver vazia, nada aparece para o visitante e a página não fica com buraco.
   Para ver os espaços reservados, abra a página com ?dev=1 no fim do endereço.
   Só coloque aqui material de amostra: este arquivo é público.

   Modelo de amostra:
   { cargo: 'tecnico',            // 'tecnico', 'enfermeiro' ou 'todos'
     local: 'aula',               // 'aula' (pacote por aula) ou 'legislacao'
     tipo: 'Teoria completa',     // Teoria completa, Questões comentadas, Mapa mental, Flashcards ou Legislação
     titulo: 'Sinais vitais',
     capa: '../amostras/sinais-vitais-capa.jpg',
     previa: '../amostras/sinais-vitais-pagina.jpg',   // opcional: abre na própria página
     arquivo: '../amostras/sinais-vitais.pdf',         // opcional: abre o PDF
     botao: 'Ver amostra' } */
window.AMOSTRAS = [];

/* Quantidades confirmadas: aparecem embaixo do nome de cada recurso. Deixe vazio para não mostrar.
   Exemplo: { tecnico: { questoes: '500 questões' }, enfermeiro: {} }
   Chaves: teoria, questoes, mapas, flashcards, legislacao */
window.QUANTIDADES = { tecnico: {}, enfermeiro: {} };
