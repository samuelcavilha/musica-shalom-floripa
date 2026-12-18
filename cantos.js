// Liga o nome escrito na escala à música certa e muda o tom. Não mexe na tela.
const Cantos = (() => {
  const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/^oh /, "o ");
  const semParenteses = s => norm(s.replace(/\([^)]*\)/g, " "));
  const disco = s => (norm(s).match(/\d+ anos|kyrios/g) || []);
  const mesmoMomento = (c, momento) => !!momento && (norm(c.momento).startsWith(norm(momento)) || norm(momento).startsWith(norm(c.momento)));
  const unico = l => l.length === 1 ? l[0] : null;

  // Junta as cifras com a aba Cantos da planilha (colunas "Também chamada" e "Letra").
  function juntar(cifras, linhas = []) {
    const lista = cifras.map(c => ({ ...c, apelidos: c.apelidos || [], letra: "" }));
    const [cab, ...resto] = linhas;
    if (!cab) return lista;
    const col = nome => cab.findIndex(c => norm(c) === nome);
    const [t, m, a, ap, le] = [col("titulo"), col("momento"), col("disco autor"), col("tambem chamada"), col("letra")];
    for (const l of resto) {
      const v = i => (i < 0 ? "" : l[i] || "").trim();
      if (!v(t)) continue;
      let c = lista.find(x => norm(x.titulo) === norm(v(t)));
      if (!c) lista.push(c = { titulo: v(t), momento: v(m), autor: v(a), tom: "", partes: [], apelidos: [], letra: "" });
      c.apelidos = [...c.apelidos, ...v(ap).split(/[;\n]/).map(x => x.trim()).filter(Boolean)];
      if (/^https?:\/\//i.test(v(le))) c.letra = v(le);
    }
    return lista;
  }

  // Na dúvida devolve null: é melhor não ter botão do que abrir a música errada.
  function achar(lista, nome, momento) {
    const n = norm(nome), base = semParenteses(nome);
    if (!n) return null;
    const iguais = lista.filter(c => norm(c.titulo) === n || c.apelidos.some(a => norm(a) === n));
    if (iguais.length) return unico(iguais) || unico(iguais.filter(c => mesmoMomento(c, momento)));

    // Só o disco: "30 anos" na Oração eucarística
    if (/^\d+ anos$/.test(n)) return unico(lista.filter(c => norm(c.momento) === norm(momento || "") && disco(c.autor + " " + c.titulo).includes(n)));

    // "Sois o caminho (Kyrios)", "Renova o mundo (40 anos) (solo)"
    let c = lista.filter(x => base && (semParenteses(x.titulo) === base || x.apelidos.some(a => semParenteses(a) === base)));
    const dicas = [...nome.matchAll(/\(([^)]*)\)/g)].map(x => norm(x[1]));
    const confere = c.filter(x => dicas.some(d => d && norm(x.autor + " " + x.titulo).includes(d)));
    if (confere.length) c = confere;
    else {
      const pedido = dicas.flatMap(disco);
      if (pedido.length) c = c.filter(x => !disco(x.autor + " " + x.titulo).length);
    }
    return unico(c) || unico(c.filter(x => mesmoMomento(x, momento)));
  }

  const NOTAS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const SUST = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const BEMOL = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
  const altura = (nota, ac) => NOTAS[nota] + (ac === "#" ? 1 : ac === "b" ? 11 : 0);
  const MAIORES = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  const MENORES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];
  const COM_BEMOL = ["F", "Bb", "Eb", "Ab", "Db", "Dm", "Gm", "Cm", "Fm", "Bbm", "Ebm"];

  function mudarTom(tom, n) {
    const r = (tom || "").match(/^([A-G])([#b]?)(m?)/);
    if (!r || !(n % 12)) return tom || "";
    return (r[3] ? MENORES : MAIORES)[(altura(r[1], r[2]) + n + 120) % 12] + r[3];
  }

  // Escreve como o músico espera: F#m em vez de Gbm, A/C# em vez de A/Db, Gm/Bb em vez de Gm/A#.
  function transpor(texto, n, tomFinal) {
    if (!(n % 12)) return texto;
    const escala = COM_BEMOL.includes(tomFinal) ? BEMOL
      : /^([CGDA]|[AE]m)$/.test(tomFinal) ? SUST.map(x => ({ "A#": "Bb", "D#": "Eb" })[x] || x) : SUST;
    return texto.replace(/(^|[\s(])([A-G])([#b]?)([^\s\/|]*)(?:\/([A-G])([#b]?))?/g, (tudo, antes, nota, ac, resto, baixo, acBaixo) => {
      if (/^[a-z]*:/.test(resto)) return tudo;
      const raiz = (altura(nota, ac) + n + 120) % 12;
      const r = (/^m(?!aj)/.test(resto) ? MENORES : escala)[raiz];
      const dentro = resto.replace(/\(([A-G])([#b]?)\)/g, (_, x, y) => "(" + escala[(altura(x, y) + n + 120) % 12] + ")");
      if (!baixo) return antes + r + dentro;
      const b = (altura(baixo, acBaixo) + n + 120) % 12, salto = (b - raiz + 12) % 12;
      const nomes = salto === 4 && !r.includes("b") ? SUST : salto === 3 && !r.includes("#") ? BEMOL : escala;
      return antes + r + dentro + "/" + nomes[b];
    });
  }

  const chave = titulo => norm(titulo).replace(/ /g, "-");

  function buscaLetra(nome, canto) {
    if (!canto && /^(\d+ anos|kyrios)$/.test(norm(nome))) return "";
    const titulo = (canto ? canto.titulo : nome).replace(/\([^)]*\)/g, " ").trim();
    const autor = canto && canto.autor ? canto.autor.split("·")[0].trim() : "música católica";
    return "https://www.google.com/search?q=" + encodeURIComponent(`letra "${titulo}" ${autor}`);
  }

  return { norm, juntar, achar, mudarTom, transpor, chave, buscaLetra };
})();
if (typeof module !== "undefined") module.exports = Cantos;
