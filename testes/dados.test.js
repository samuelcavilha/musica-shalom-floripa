const test = require("node:test"), assert = require("node:assert/strict");
const D = require("../dados.js"), { equipe } = require("../config.js");
const um = csv => D.montar(csv, equipe).eventos[0];

test("célula com vírgula, aspas e quebra de linha", () =>
  assert.deepEqual(D.lerCSV('a,"b, ""c""\nd"\r\n1,2'), [["a", 'b, "c"\nd'], ["1", "2"]]));
test("datas", () => {
  assert.equal(D.lerData("5/1/2027"), "2027-01-05");
  assert.equal(D.lerData("dom., 20/12/2026"), "2026-12-20");
  assert.equal(D.lerData("2026-12-20"), "2026-12-20");
  for (const x of ["31/02/2026", "20/12", "domingo", ""]) assert.equal(D.lerData(x), null);
});
test("horas", () => assert.deepEqual(["19:00", "19:30:00", "8h", "8h15", "após a missa"].map(D.lerHora), ["19h", "19h30", "8h", "8h15", "após a missa"]));
test("equipe, momentos e Comunhão 2", () => {
  const e = um('Data,Tipo,VOCAL,Comunhão,Comunhão 2,Novena\n20/12/2026,Missa,"Ana, Bruno",Um,Dois,Três');
  assert.deepEqual(e.equipe, [{ funcao: "VOCAL", nomes: ["Ana", "Bruno"] }]);
  assert.deepEqual(e.musicas, [{ momento: "Comunhão", cantos: ["Um", "Dois"] }, { momento: "Novena", cantos: ["Três"] }]);
});
test("evento só com data", () => {
  const e = um("Data,Tipo\n20/12/2026,");
  assert.deepEqual([e.titulo, e.equipe, e.musicas], ["Evento", [], []]);
});
test("rascunho e linhas vazias somem; data errada vira aviso", () => {
  const r = D.montar("Data,Rascunho,Título\n20/12/2026,TRUE,A\n,FALSE,\n99/99/2026,FALSE,B\n21/12/2026,FALSE,C", equipe);
  assert.deepEqual(r.eventos.map(e => e.titulo), ["C"]);
  assert.deepEqual(r.avisos, [4]);
});
test("ordem por hora e ids únicos", () => {
  const { eventos } = D.montar("Data,Hora,Tipo\n20/12/2026,19:00,Missa\n20/12/2026,8:00,Missa\n20/12/2026,19:00,Missa", equipe);
  assert.deepEqual(eventos.map(e => e.id), ["2026-12-20-8h-missa", "2026-12-20-19h-missa", "2026-12-20-19h-missa-2"]);
});
test("planilha vazia e página de erro", () => {
  assert.deepEqual(D.montar("Data,Tipo\n", equipe).eventos, []);
  assert.throws(() => D.montar("<html>erro</html>", equipe));
});
test("hoje segue o horário de Brasília", () => {
  assert.equal(D.hoje(new Date("2026-12-21T02:30:00Z")), "2026-12-20");
  assert.equal(D.hoje(new Date("2026-12-21T03:30:00Z")), "2026-12-21");
});
test("texto do WhatsApp", () =>
  assert.equal(D.paraTexto(um("Data,Hora,Título,Vocal,Final\n20/12/2026,19:00,Missa,Ana,Rainha"), "L"),
    "*Missa*\ndomingo, 20/12, 19h\n\n*Equipe*\nVocal: Ana\n\n*Músicas*\nFinal: Rainha\n\nL"));

test("calendário: começo, tamanho e virada do mês", () => {
  assert.deepEqual(D.mes("2026-12"), { inicio: 2, dias: 31 });
  assert.deepEqual(D.mes("2028-02"), { inicio: 2, dias: 29 });
  assert.equal(D.somarMes("2026-12", 1), "2027-01");
  assert.equal(D.somarMes("2027-01", -1), "2026-12");
});
