// Deixa a página abrir sem internet: usa a rede sempre que der e guarda uma cópia.
// A agenda em si fica guardada pelo app.js.
const NOME = "pagina-v1";
self.addEventListener("install", e => e.waitUntil(
  caches.open(NOME).then(c => c.addAll(["./", "cores.css", "style.css", "config.js", "dados.js", "cifras.js", "cantos.js", "app.js"].map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // no-cache: pergunta ao GitHub se mudou, para nunca misturar arquivos de versões diferentes
  e.respondWith(fetch(e.request.url, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(NOME).then(c => c.put(e.request, copia))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
