const test = require("node:test"), assert = require("node:assert");
const C = require("../cantos.js"), CIFRAS = require("../cifras.js"), Dados = require("../dados.js");
const lista = C.juntar(CIFRAS);
const acha = (n, m) => (C.achar(lista, n, m) || {}).titulo;

test("acha a música escrita de outro jeito", () => {
  for (const [nome, momento, titulo] of [
    ["Glorioso Rei", "Entrada", "Glorioso Rei"],
    ["Sois o caminho (Kyrios)", "Ato penitencial", "Sois o Caminho"],
    ["Renova o mundo (40 anos) (solo)", "Ato penitencial", "Renova o mundo"],
    ["Ó vem, Senhor não tardes mais", "Entrada", "Oh Vem, Senhor não tardes mais"],
    ["A porta do céu (30 anos)", "Final", "A porta do céu"],
    ["Mão na terra (25 anos)", "Ofertório", "Estar em Tuas mãos"],
    ["Dai-nos a paz (Kyrios)", "Cordeiro", "Dai-nos a Paz"],
    ["Dai-nos a paz (40 anos)", "Cordeiro", "Dai-nos a Paz (40 anos)"],
    ["Adoramus-te domine (35 anos)", "Elevação", "Adoramus (35 anos)"],
    ["Adoramus-te domine (40 anos)", "Elevação", "Antífonas de Adoração"],
    ["40 anos", "Oração eucarística", "Oração Eucarística I"],
    ["35 anos", "Ato penitencial", "Muito perdoais"],
  ]) assert.equal(acha(nome, momento), titulo, nome);
});

test("na dúvida não escolhe", () => {
  assert.equal(acha("Sanctus (25 anos)", "Santo"), undefined);
  assert.equal(acha("35 anos", "Oração eucarística"), undefined);
  assert.equal(acha("Suave firmeza", "Final"), undefined);
  assert.equal(acha("", "Final"), undefined);
});

test("muda o tom", () => {
  assert.equal(C.transpor("| C | Am/G | F#m7(b5) | % |", 2, "D"), "| D | Bm/A | G#m7(b5) | % |");
  assert.equal(C.transpor("G D/F# Em7(5b) (G)", -2, "F"), "F C/E Dm7(5b) (F)");
  assert.equal(C.transpor("D7M(9) A7M(#11) Dsus4 Fº D/C6", 1, "Eb"), "Eb7M(9) Bb7M(#11) Ebsus4 Gbº Eb/Db6");
  assert.equal(C.transpor("Em7 Bm G/B F/A G#m/B", 2, "F"), "F#m7 C#m A/C# G/B Bbm/Db");
  assert.equal(C.transpor("Fm/Ab Ab", 2, "G"), "Gm/Bb Bb");
  assert.equal(C.transpor("F#m(D)", 2, "D"), "G#m(E)");
  assert.equal(C.mudarTom("Bm", 1), "Cm");
  assert.equal(C.mudarTom("Eb", -1), "D");
  assert.equal(C.mudarTom("", 3), "");
});

test("transpor ida e volta mantém todas as cifras da biblioteca", () => {
  const num = s => C.transpor(s, 12 * 2 + 1, "C"); // grafia única com sustenidos
  for (const c of CIFRAS) for (const p of c.partes) for (let n = 1; n < 12; n++)
    assert.equal(C.transpor(C.transpor(p.a, n, "C"), 13 - n, "C"), num(p.a), c.titulo);
});

test("planilha acrescenta apelido e link de letra, e só aceita http", () => {
  const l = C.juntar(CIFRAS, Dados.lerCSV('Título,Momento,Tom,Disco / autor,Também chamada,Letra\nGlorioso Rei,,,,"Rei glorioso; GR",https://x.com/a\nNova,Final,,,,javascript:alert(1)\n'));
  assert.equal(C.achar(l, "gr", "Entrada").letra, "https://x.com/a");
  assert.equal(C.achar(l, "Nova", "Final").letra, "");
  assert.equal(C.achar(l, "Nova", "Final").partes.length, 0);
});
