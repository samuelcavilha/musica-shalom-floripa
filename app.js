// Monta a tela. Todo texto da planilha entra por textContent, nunca como HTML.
{
  const $ = id => document.getElementById(id);
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const ler = k => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
  const CACHE = "agenda:" + CONFIG.csv;
  const CACHE_CANTOS = "cantos:" + CONFIG.cantos;
  let eventos = [], cantos = Cantos.juntar(CIFRAS), atual = null, abertaAqui = false, mesVisto = "";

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

  const linkFora = (texto, href) => el("a", { className: "ver-letra", href, target: "_blank", rel: "noopener noreferrer" }, texto);
  const linkLetra = (nome, c) => {
    const href = (c && c.letra) || Cantos.buscaLetra(nome, c);
    return href ? linkFora(c && c.letra ? "Letra" : "Buscar letra", href) : null;
  };

  function musica(nome, momento) {
    const c = Cantos.achar(cantos, nome, momento);
    const cifra = c && c.partes.length ? el("a", { className: "ver-cifra", href: "#cifra-" + Cantos.chave(c.titulo) }, "Cifra") : null;
    if (cifra) cifra.addEventListener("click", () => { abertaAqui = true; });
    const letra = linkLetra(nome, c);
    return el("div", { className: "musica" }, el("span", {}, nome),
      cifra || letra ? el("span", { className: "links" }, cifra, letra) : null);
  }

  function desenharCifra() {
    const { c, n } = atual, tom = Cantos.mudarTom(c.tom, n);
    $("cifra-titulo").textContent = c.titulo;
    $("cifra-info").textContent = [c.autor, c.meta].filter(Boolean).join(" · ");
    $("cifra-tom").textContent = tom || (n ? (n > 0 ? "+" : "−") + Math.abs(n) : "original");
    $("tom-original").hidden = !n;
    $("cifra-letra").replaceChildren(linkLetra(c.titulo, c) || "");
    $("cifra-aviso").hidden = !n || !(/capo/.test(c.meta) || c.partes.some(p => p.obs));
    $("cifra-partes").replaceChildren(...c.partes.map(p => el("section", {},
      el("h3", {}, p.p),
      el("div", { className: "acordes" }, ...Cantos.transpor(p.a, n, tom).split("\n").map(l => el("p", {}, ...l.split(/([|]+)/).map(x => /^[|]+$/.test(x) ? el("i", {}, x) : x)))),
      p.obs ? el("p", { className: "nota" }, p.obs) : null)));
  }

  // A cifra abre pelo endereço (#cifra-...): dá para mandar o link, e o botão voltar do celular fecha.
  function mostrarCifra() {
    const id = decodeURIComponent(location.hash.slice(1));
    const c = id.startsWith("cifra-") && cantos.find(x => x.partes.length && "cifra-" + Cantos.chave(x.titulo) === id);
    if (c) {
      atual = { c, n: 0 };
      desenharCifra();
      if (!$("cifra").open) $("cifra").showModal();
      $("cifra").scrollTop = 0;
    } else if ($("cifra").open) $("cifra").close();
    return !!c;
  }

  function fecharCifra() {
    if (abertaAqui) { abertaAqui = false; history.back(); }
    else { history.replaceState(null, "", location.pathname + location.search); mostrarCifra(); }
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
        lista("Músicas", e.musicas.map(m => [m.momento, m.cantos.map(c => musica(c, m.momento))])),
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

  function passa(e) {
    const pessoa = $("pessoa").value, tipo = $("tipo").value;
    return (!pessoa || e.equipe.some(f => f.nomes.includes(pessoa))) && (!tipo || e.tipo === tipo);
  }

  function irPara(id) {
    if (location.hash === "#" + id) irParaLink(); else location.hash = id;
  }

  function desenharCalendario() {
    const hoje = Dados.hoje(), { inicio, dias } = Dados.mes(mesVisto), doMes = {};
    for (const e of eventos) if (e.data.startsWith(mesVisto) && passa(e)) (doMes[e.data] ??= []).push(e);
    $("mes-nome").textContent = Dados.formatar(mesVisto + "-01", { month: "long", year: "numeric" });
    const celulas = [..."DSTQQSS"].map(d => el("span", { className: "semana", ariaHidden: "true" }, d));
    for (let d = 1; d <= dias; d++) {
      const data = mesVisto + "-" + String(d).padStart(2, "0"), lista = doMes[data];
      const c = el(lista ? "button" : "span", { className: "casa" + (data === hoje ? " hoje" : "") }, String(d));
      if (lista) {
        c.type = "button";
        c.title = lista.map(e => [e.hora, e.titulo].filter(Boolean).join(" ")).join("\n");
        c.setAttribute("aria-label", Dados.formatar(data, { day: "numeric", month: "long" }) + ": " + c.title.replace(/\n/g, "; "));
        c.addEventListener("click", () => irPara(lista[0].id));
      }
      if (data === hoje) c.setAttribute("aria-current", "date");
      if (d === 1) c.style.gridColumnStart = inicio + 1;
      celulas.push(c);
    }
    $("dias").replaceChildren(...celulas);
  }

  function desenhar() {
    const pessoa = $("pessoa").value, tipo = $("tipo").value, hoje = Dados.hoje();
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

    mesVisto = (primeiro ? primeiro.data : hoje).slice(0, 7);
    desenharCalendario();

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
    $("filtros").hidden = $("calendario").hidden = !eventos.length;
    const recados = [recado, r.avisos.length ? `Data inválida na planilha: linha ${r.avisos.join(", ")}.` : "",
      CONFIG.csv === "exemplo.csv" ? "Esta é uma demonstração, com nomes e datas fictícios." : ""].filter(Boolean);
    $("aviso").textContent = recados.join(" ");
    $("aviso").hidden = !recados.length;
    desenhar();
  }

  // Apelidos e links de letra da aba Cantos. Sem ela, as cifras funcionam do mesmo jeito.
  async function carregarCantos() {
    if (!CONFIG.cantos) return;
    let texto = ler(CACHE_CANTOS);
    try {
      const r = await fetch(CONFIG.cantos, { cache: "no-store", signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      texto = await r.text();
      guardar(CACHE_CANTOS, texto);
    } catch (erro) { console.error(erro); }
    if (texto) cantos = Cantos.juntar(CIFRAS, Dados.lerCSV(texto));
  }

  async function carregar() {
    const hora = t => new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    const esperaCantos = carregarCantos();
    try {
      const resposta = await fetch(CONFIG.csv, { cache: "no-store", signal: AbortSignal.timeout(15000) });
      if (!resposta.ok) throw new Error("HTTP " + resposta.status);
      const texto = await resposta.text();
      await esperaCantos;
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
    if (!$("cifra").open) irParaLink();
  }

  function pintar() {
    document.documentElement.dataset.cores = $("cores").value;
    document.documentElement.style.colorScheme = $("modo").value;
    document.querySelector("meta[name=theme-color]").content = getComputedStyle(document.querySelector("header")).backgroundColor;
  }
  // Provador de cores: temporário, até a escolha.
  $("cores").value = ler("cores") || CONFIG.cores;
  $("modo").value = ler("modo") || "light dark";
  for (const id of ["cores", "modo"]) $(id).addEventListener("change", () => { guardar(id, $(id).value); pintar(); });
  pintar();

  document.title = CONFIG.titulo + " · " + CONFIG.subtitulo;
  $("titulo").textContent = CONFIG.titulo;
  $("subtitulo").textContent = CONFIG.subtitulo;
  for (const id of ["pessoa", "tipo"]) $(id).addEventListener("change", () => { guardar(id, $(id).value); desenhar(); });
  for (const [id, n] of [["mes-antes", -1], ["mes-depois", 1]])
    $(id).addEventListener("click", () => { mesVisto = Dados.somarMes(mesVisto, n); desenharCalendario(); });
  for (const tipo of ["cifras", "letras"]) {
    const chave = $("ver-" + tipo), aplicarChave = () => document.body.classList.toggle("sem-" + tipo, !chave.checked);
    chave.checked = ler("ver-" + tipo) === "sim";
    chave.addEventListener("change", () => { guardar("ver-" + tipo, chave.checked ? "sim" : "nao"); aplicarChave(); });
    aplicarChave();
  }
  addEventListener("hashchange", e => {
    const voltando = new URL(e.oldURL).hash.startsWith("#cifra-");
    if (!mostrarCifra() && !voltando) irParaLink(); // ao fechar a cifra, fica onde estava
  });
  $("tom-menos").addEventListener("click", () => { atual.n = (atual.n - 1) % 12; desenharCifra(); });
  $("tom-mais").addEventListener("click", () => { atual.n = (atual.n + 1) % 12; desenharCifra(); });
  $("tom-original").addEventListener("click", () => { atual.n = 0; desenharCifra(); $("tom-mais").focus(); });
  $("cifra-fechar").addEventListener("click", fecharCifra);
  $("cifra").addEventListener("cancel", e => { e.preventDefault(); fecharCifra(); });
  mostrarCifra();
  carregar();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
