// Único arquivo que você precisa mexer para configurar a página.
const CONFIG = {
  titulo: "Ministério de Música",
  subtitulo: "Shalom Florianópolis",

  // Link da aba "Agenda" publicada como CSV (Arquivo → Compartilhar → Publicar na web).
  // Enquanto for "exemplo.csv", a página mostra dados fictícios.
  csv: "exemplo.csv",

  // Colunas da planilha que são funções da equipe. Qualquer outra coluna que
  // não seja do evento (Data, Hora, Tipo...) aparece como momento musical.
  equipe: ["Líder", "Vocal", "Violão", "Teclado", "Bateria", "Baixo", "Guitarra"],
};
if (typeof module !== "undefined") module.exports = CONFIG;
