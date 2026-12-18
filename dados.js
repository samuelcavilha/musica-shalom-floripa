// Transforma o CSV da planilha em uma lista de eventos. Não mexe na tela.
const Dados = (() => {
  const CAMPOS = { data: "data", hora: "hora", tipo: "tipo", titulo: "titulo", local: "local", observacao: "obs", rascunho: "rascunho" };
  const semAcento = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

  function lerCSV(texto) {
    const linhas = [];
    let linha = [], campo = "", aspas = false;
    texto = texto.replace(/^\uFEFF/, "");
    for (let i = 0; i < texto.length; i++) {
      const c = texto[i];
      if (aspas) {
        if (c !== '"') campo += c;
        else if (texto[i + 1] === '"') { campo += '"'; i++; }
        else aspas = false;
      } else if (c === '"') aspas = true;
      else if (c === ",") { linha.push(campo); campo = ""; }
      else if (c === "\n") { linha.push(campo); linhas.push(linha); linha = []; campo = ""; }
      else if (c !== "\r") campo += c;
    }
    if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
    return linhas;
  }

  // "20/12/2026" ou "2026-12-20" → "2026-12-20"; data impossível → null
  function lerData(s) {
    let a, m, d, r;
    if ((r = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/))) [, d, m, a] = r;
    else if ((r = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))) [, a, m, d] = r;
    else return null;
    const t = new Date(Date.UTC(+a, +m - 1, +d));
    return t.getUTCMonth() === +m - 1 && t.getUTCDate() === +d ? t.toISOString().slice(0, 10) : null;
  }

  // "19:00", "19:00:00", "19h", "19h30" → "19h" / "19h30"; outro texto fica como está
  function lerHora(s) {
    const r = s.trim().match(/^(\d{1,2})\s*[:h]\s*(\d{2})?(?::\d{2})?$/i);
    return r ? +r[1] + "h" + (r[2] && r[2] !== "00" ? r[2] : "") : s.trim();
  }

  const separar = (s, sep) => s.split(sep).map(x => x.trim()).filter(Boolean);
  const sim = s => ["true", "verdadeiro", "sim", "x", "1"].includes(semAcento(s));
  const falso = s => ["", "false", "falso"].includes(semAcento(s));

  function montar(texto, funcoes) {
    const [cab, ...linhas] = lerCSV(texto);
    if (!cab || !cab.some(c => semAcento(c) === "data")) throw new Error("A planilha não tem a coluna Data.");
    const equipe = new Set(funcoes.map(semAcento));
    const colunas = cab.map(c => ({ nome: c.trim(), chave: semAcento(c) }));
    const eventos = [], avisos = [], usados = {};

    linhas.forEach((celulas, n) => {
      if (celulas.every(falso)) return;
      const e = { data: "", hora: "", tipo: "", titulo: "", local: "", obs: "", rascunho: "", equipe: [], musicas: [] };
      colunas.forEach(({ nome, chave }, i) => {
        const v = (celulas[i] || "").trim();
        if (!v || !nome) return;
        if (chave in CAMPOS) e[CAMPOS[chave]] = v;
        else if (equipe.has(chave)) e.equipe.push({ funcao: nome, nomes: separar(v, /[,;\n]/) });
        else {
          const momento = nome.replace(/\s+\d+$/, ""); // "Comunhão 2" entra em "Comunhão"
          const igual = e.musicas.find(m => m.momento === momento);
          const cantos = separar(v, /\n/);
          igual ? igual.cantos.push(...cantos) : e.musicas.push({ momento, cantos });
        }
      });
      if (sim(e.rascunho)) return;
      const data = lerData(e.data);
      if (!data) { avisos.push(n + 2); return; }
      e.data = data;
      e.hora = lerHora(e.hora);
      e.tipo = e.tipo || "Evento";
      e.titulo = e.titulo || e.tipo;
      const base = [data, e.hora, e.tipo].map(x => semAcento(x).replace(/[^a-z0-9]+/g, "-")).filter(Boolean).join("-");
      usados[base] = (usados[base] || 0) + 1;
      e.id = usados[base] > 1 ? base + "-" + usados[base] : base;
      eventos.push(e);
    });

    const minutos = h => { const r = h.match(/^(\d+)h(\d*)$/); return r ? +r[1] * 60 + +(r[2] || 0) : 0; };
    eventos.sort((a, b) => a.data.localeCompare(b.data) || minutos(a.hora) - minutos(b.hora));
    return { eventos, avisos };
  }

  const hoje = (agora = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(agora);
  const formatar = (data, opcoes) => new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", ...opcoes }).format(new Date(data + "T00:00:00Z"));
  const pessoas = eventos => [...new Set(eventos.flatMap(e => e.equipe.flatMap(f => f.nomes)))].sort((a, b) => a.localeCompare(b, "pt-BR"));

  // "2026-12" → em que dia da semana começa (0 = domingo) e quantos dias tem
  function mes(m) {
    const [a, n] = m.split("-").map(Number);
    return { inicio: new Date(Date.UTC(a, n - 1, 1)).getUTCDay(), dias: new Date(Date.UTC(a, n, 0)).getUTCDate() };
  }
  const somarMes = (m, n) => { const [a, b] = m.split("-").map(Number); return new Date(Date.UTC(a, b - 1 + n, 1)).toISOString().slice(0, 7); };

  function paraTexto(e, link) {
    const l = [`*${e.titulo}*`, formatar(e.data, { weekday: "long", day: "2-digit", month: "2-digit" }) + (e.hora ? ", " + e.hora : "")];
    if (e.local) l.push(e.local);
    if (e.obs) l.push("", e.obs);
    if (e.equipe.length) l.push("", "*Equipe*", ...e.equipe.map(f => `${f.funcao}: ${f.nomes.join(", ")}`));
    if (e.musicas.length) l.push("", "*Músicas*", ...e.musicas.map(m => `${m.momento}: ${m.cantos.join(" / ")}`));
    if (link) l.push("", link);
    return l.join("\n");
  }

  return { lerCSV, lerData, lerHora, montar, hoje, formatar, pessoas, mes, somarMes, paraTexto };
})();
if (typeof module !== "undefined") module.exports = Dados;
