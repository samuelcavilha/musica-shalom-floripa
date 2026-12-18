// Gera o cifras.js a partir da biblioteca de cantos (só acordes, nunca letra).
// Uso: node ferramentas/gerar-cifras.js caminho/para/cancoes.md
const fs = require("fs"), path = require("path");
const origem = process.argv[2];
if (!origem) { console.error("Informe o caminho do cancoes.md"); process.exit(1); }

// Momentos do ofício e a doxologia (que traz texto do Missal) ficam de fora.
const FORA = new Set(["Doxologia", "Salmo 1", "Cântico", "Salmo 2", "Benedictus"]);
// Nomes que a escala costuma usar para a mesma música.
const APELIDOS = {
  "Aleluia Antífona": ["Antífona"],
  "Aleluia! Deus É Fiel": ["Aleluia Príncipe da Paz"],
  "Sanctus Dominus Deus": ["Sanctus (Kyrios)"],
  "Estar em Tuas mãos": ["Mão na terra"],
  "Adoramus (35 anos)": ["Adoramus-te Domine (35 anos)"],
  "Antífonas de Adoração": ["Adoramus-te Domine (40 anos)"],
  "Senhor, confiamos em teu amor": ["Senhor, confiamos em vosso amor"],
  "Perdoa-me": ["Senhor que Te deixaste ferir"],
  "Inigualável Comunhão": ["Ó vida de minh'alma"],
  "Teu Doce Olhar": ["Ó Maria mãe dos homens"],
  "Eis Que Vem": ["Eis que vem o Rei da glória"],
};

const saida = [], vistos = new Set();
for (const m of fs.readFileSync(origem, "utf8").matchAll(/```js\n([\s\S]*?)```/g)) {
  for (const c of new Function("return [" + m[1].trim().replace(/,\s*$/, "") + "]")()) {
    if (FORA.has(c.momento)) continue;
    const titulo = c.titulo.replace(/\s*\(capo[^)]*\)/i, "").trim();
    if (vistos.has(titulo + c.momento)) continue; // mesma música em outra posição de capotraste
    vistos.add(titulo + c.momento);
    saida.push({ titulo, momento: c.momento, autor: c.autor || "", tom: c.tom || "", meta: c.meta || "",
      apelidos: APELIDOS[titulo] || [], partes: c.mapa.map(({ p, a, obs }) => ({ p, a, ...(obs && { obs }) })) });
  }
}
for (const t in APELIDOS) if (!saida.some(c => c.titulo === t)) throw new Error("Apelido sem música: " + t);
fs.writeFileSync(path.join(__dirname, "..", "cifras.js"),
  "// Gerado por ferramentas/gerar-cifras.js. Não edite à mão.\nconst CIFRAS = [\n" + saida.map(c => JSON.stringify(c)).join(",\n") +
  "\n];\nif (typeof module !== \"undefined\") module.exports = CIFRAS;\n");
console.log(saida.length + " músicas");
