// Único arquivo que você precisa mexer para configurar a página.
const CONFIG = {
  titulo: "Ministério de Música",
  subtitulo: "Shalom Florianópolis",

  // Esquema de cores: vinho, noite, mata, petroleo, roxo, grafite, claro ou ceu (veja cores.css).
  cores: "petroleo",

  // Link da aba "Agenda" publicada como CSV (Arquivo → Compartilhar → Publicar na web).
  // Enquanto for "exemplo.csv", a página mostra dados fictícios.
  csv: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRWFUGddjQGvkNeZSD1Kda8jWvElgbw8kd2_2jfbtWatXqKyOTdrCgDRyY-9-O5llLLAHU_9Rhn_pNv/pub?gid=819218294&single=true&output=csv",

  // Link da aba "Cantos" publicada como CSV, para os links de letra e os apelidos.
  // Pode ficar vazio: as cifras funcionam sem ele.
  cantos: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRWFUGddjQGvkNeZSD1Kda8jWvElgbw8kd2_2jfbtWatXqKyOTdrCgDRyY-9-O5llLLAHU_9Rhn_pNv/pub?gid=954989916&single=true&output=csv",

  // Colunas da planilha que são funções da equipe. Qualquer outra coluna que
  // não seja do evento (Data, Hora, Tipo...) aparece como momento musical.
  equipe: [
    "Base masculina", "Base feminina", "Contralto", "Violão", "Teclado", "Baixo", "Cajon",
    "Solo do Salmo", "Solo da ação de graças",
    "Líder", "Vocal", "Bateria", "Guitarra", // só aparecem se a planilha tiver essas colunas
  ],
};
if (typeof module !== "undefined") module.exports = CONFIG;
