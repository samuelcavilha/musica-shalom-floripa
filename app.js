// Monta a tela. Todo texto da planilha entra por textContent, nunca como HTML.
{
  const $ = id => document.getElementById(id);
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const ler = k => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
  const CACHE = "agenda:" + CONFIG.csv;
  let eventos = [];

  function el(tag, props = {}, ...filhos) {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...filhos.filter(f => f !== null && f !== undefined && f !== ""));
    return n;
  }

  function distancia(data) {
    const dias = Math.round((Date.parse(data) - Date.parse(Dados.hoje())) / 864e5);
    return dias === 0 ? "Hoje" : dias === 1 ? "Amanhã" : dias > 1 && dias < 15 ? `Em ${dias} dias` : "";
  }

  async function copiar(e, botao) {
    const texto = Dados.paraTexto(e, location.href.split("#")[0] + "#" + e.id);
    let ok = true;
    try { await navigator.clipboard.writeText(texto); }
    catch {
      const t = el("textarea", { value: texto });
      document.body.append(t); t.select();
      ok = document.execCommand("copy"); t.remove();
    }
    const antes = "Copiar para o WhatsApp";
    botao.textContent = ok ? "Copiado! Agora cole no grupo" : "Não consegui copiar";
    setTimeout(() => { botao.textContent = antes; }, 2500);
  }

  function corpo(e) {
    const eu = ler("pessoa");
    const lista = (titulo, itens) => itens.length
      ? el("div", { className: "bloco" }, el("h3", {}, titulo), el("dl", {}, ...itens.map(([a, b]) => el("div", {}, el("dt", {}, a), el("dd", {}, ...b)))))
      : null;
    const nomes = ns => ns.flatMap((n, i) => [i ? ", " : "", n === eu ? el("mark", {}, n) : n]);
    const botao = el("button", { type: "button" }, "Copiar para o WhatsApp");
    botao.addEventListener("click", () => copiar(e, botao));
    return el("div", { className: "corpo" },
      e.obs ? el("p", { className: "obs" }, e.obs) : null,
      el("div", { className: "blocos" },
        lista("Músicas", e.musicas.map(m => [m.momento, m.cantos.map(c => el("span", {}, c))])),
        lista("Equipe", e.equipe.map(f => [f.funcao, nomes(f.nomes)]))),
      e.musicas.length || e.equipe.length ? null : el("p", { className: "obs" }, "Escala e músicas ainda não definidas."),
      botao);
  }

  const onde = e => [e.hora, e.local].filter(Boolean).join(" · ");

  function cartao(e) {
    const f = o => Dados.formatar(e.data, o);
    const funcoes = e.equipe.filter(x => x.nomes.includes(ler("pessoa"))).map(x => x.funcao);
    return el("details", { className: "evento", id: e.id },
      el("summary", {},
        el("span", { className: "dia" }, el("b", {}, f({ day: "numeric" })), f({ month: "short" }).replace(".", "")),
        el("span", { className: "nome" }, el("strong", {}, e.titulo),
          el("small", {}, [f({ weekday: "long" }), onde(e)].filter(Boolean).join(" · ")),
          funcoes.length ? el("small", { className: "minha" }, "Você: " + funcoes.join(", ")) : null)),
      corpo(e));
  }

  function desenhar() {
    const pessoa = $("pessoa").value, tipo = $("tipo").value, hoje = Dados.hoje();
    const passa = e => (!pessoa || e.equipe.some(f => f.nomes.includes(pessoa))) && (!tipo || e.tipo === tipo);
    const futuros = eventos.filter(e => e.data >= hoje && passa(e));
    const passados = eventos.filter(e => e.data < hoje && passa(e)).reverse();
    const [primeiro, ...resto] = futuros;

    $("destaque").replaceChildren(primeiro
      ? el("article", { id: primeiro.id },
          el("p", { className: "quando" }, pessoa ? "Sua próxima escala" : "Próximo", distancia(primeiro.data) ? " · " + distancia(primeiro.data) : ""),
          el("h2", {}, primeiro.titulo),
          el("p", { className: "data" }, Dados.formatar(primeiro.data, { weekday: "long", day: "numeric", month: "long" })),
          onde(primeiro) ? el("p", {}, onde(primeiro)) : null,
          corpo(primeiro))
      : el("p", { className: "quando" }, pessoa || tipo ? "Nada marcado com esse filtro." : "Nenhum evento marcado por enquanto."));

    $("proximos").replaceChildren(...(resto.length ? [el("h2", {}, "Depois"), ...resto.map(cartao)] : []));
    $("anteriores").hidden = !passados.length;
    $("anteriores").firstElementChild.textContent = `Anteriores (${passados.length})`;
    $("anteriores").lastElementChild.replaceChildren(...passados.map(cartao));
  }

  function opcoes(id, valores) {
    const s = $(id), atual = ler(id);
    s.replaceChildren(new Option("Todos", ""), ...valores.map(v => new Option(v, v)));
    s.value = valores.includes(atual) ? atual : "";
  }

  function irParaLink() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id || !eventos.some(e => e.id === id)) return;
    if (!$(id)) { $("pessoa").value = $("tipo").value = ""; desenhar(); } // escondido pelo filtro
    const alvo = $(id);
    if (alvo.closest("#anteriores")) $("anteriores").open = true;
    if (alvo.tagName === "DETAILS") alvo.open = true;
    alvo.scrollIntoView({ block: "start" });
  }

  function aplicar(texto, recado) {
    const r = Dados.montar(texto, CONFIG.equipe);
    eventos = r.eventos;
    opcoes("pessoa", Dados.pessoas(eventos));
    opcoes("tipo", [...new Set(eventos.map(e => e.tipo))].sort());
    $("filtros").hidden = !eventos.length;
    const recados = [recado, r.avisos.length ? `Data inválida na planilha: linha ${r.avisos.join(", ")}.` : "",
      CONFIG.csv === "exemplo.csv" ? "Esta é uma demonstração, com nomes e datas fictícios." : ""].filter(Boolean);
    $("aviso").textContent = recados.join(" ");
    $("aviso").hidden = !recados.length;
    desenhar();
  }

  async function carregar() {
    const hora = t => new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    try {
      const resposta = await fetch(CONFIG.csv, { cache: "no-store", signal: AbortSignal.timeout(15000) });
      if (!resposta.ok) throw new Error("HTTP " + resposta.status);
      const texto = await resposta.text();
      aplicar(texto);
      guardar(CACHE, JSON.stringify({ texto, em: Date.now() }));
      $("rodape").textContent = "Atualizado em " + hora(Date.now()) + ". Mudanças na planilha levam alguns minutos para aparecer.";
    } catch (erro) {
      console.error(erro);
      try {
        const c = JSON.parse(ler(CACHE));
        aplicar(c.texto, `Não consegui buscar a agenda agora. Mostrando a versão de ${hora(c.em)}.`);
      } catch {
        $("proximos").replaceChildren(el("p", { className: "vazio" }, "Não consegui abrir a agenda. Confira a internet e recarregue a página."));
      }
    }
    irParaLink();
  }

  document.title = CONFIG.titulo + " · " + CONFIG.subtitulo;
  $("titulo").textContent = CONFIG.titulo;
  $("subtitulo").textContent = CONFIG.subtitulo;
  for (const id of ["pessoa", "tipo"]) $(id).addEventListener("change", () => { guardar(id, $(id).value); desenhar(); });
  addEventListener("hashchange", irParaLink);
  carregar();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
