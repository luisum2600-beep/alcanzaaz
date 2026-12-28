// Mapa de gerencia dentro de AlcanZAAZ: los datos del mapa no están a la vista, van cifrados con la llave de gerencia.
// La llave es la de la sesión abierta en AlcanZAAZ (localStorage "alcanzaaz_sesion"); sin sesión de gerencia no abre nada.
// Dos archivos: "mapabase" (capas del mapa, cambian poco) y "mapa" (base de clientes y venta por plano, cada hora).
(function () {
  "use strict";
  const GUARDADO = "alcanzaaz_sesion";
  // la librería del mapa trae su parte de trabajo como archivo propio (sin blobs, por la política de seguridad de la página);
  // ruta completa: el trabajador no se resuelve contra la página
  maplibregl.setWorkerUrl(new URL("../vendor/maplibre-gl-csp-worker.js", location.href).href);
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const VACIO = { type: "FeatureCollection", features: [] };
  // capas que en el mapa local eran teselas: aquí van como GeoJSON dentro del paquete
  const FUENTE = { fiberlux: "fiberlux.geojson", pangea: "pangea.geojson", fiber_mancha: "fiber_mancha.geojson",
    fiber_mancha_lejos: "fiber_mancha_lejos.geojson", pangea_mancha: "pangea_mancha.geojson", pangea_mancha_lejos: "pangea_mancha_lejos.geojson" };

  function llave() {
    try { const s = JSON.parse(localStorage.getItem(GUARDADO) || "null"); return s && s.k ? b64(s.k) : null; } catch (e) { return null; }
  }

  async function descifrar(llaveCruda, sobre) {
    const k = await crypto.subtle.importKey("raw", llaveCruda, "AES-GCM", false, ["decrypt"]);
    let plano = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(sobre.n) }, k, b64(sobre.c));
    if (sobre.z) plano = await new Response(new Blob([plano]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    return JSON.parse(new TextDecoder().decode(plano));
  }

  async function bajar(ruta) {
    const r = await fetch(ruta, { cache: "no-cache" });
    return r.ok ? r.json() : null;
  }

  // capas del mapa: el sobre de la cuenta trae la llave y el nombre del archivo de capas
  async function abrirBase(base, sufijo, carpeta) {
    const sobre = await abrir(base, sufijo, carpeta);
    if (!sobre) return null;
    const datos = await bajar(`${carpeta}/${sobre.f}.json`);
    return datos ? descifrar(b64(sobre.k), datos) : null;
  }

  async function abrir(base, sufijo, carpeta) {
    const extra = new TextEncoder().encode(sufijo);
    const junto = new Uint8Array(base.length + extra.length);
    junto.set(base); junto.set(extra, base.length);
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", junto));
    const id = Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
    const sobre = await bajar(`${carpeta}/${id}.json`);
    return sobre ? descifrar(base, sobre) : null;
  }

  function aviso(texto, conBoton) {
    const d = document.getElementById("cargando");
    if (!d) return;
    d.querySelector(".txt").textContent = texto;
    if (conBoton) d.querySelector("a").hidden = false;
  }

  // une a cada plano la base de clientes de hoy (nómina) y la venta reciente, para la ficha y los colores
  function unirHoy(geo, hoy, campoCodigo) {
    if (!hoy) return geo;
    const ix = Object.fromEntries(hoy.campos.map((c, i) => [c, i]));
    return { ...geo, features: geo.features.map((f) => {
      const r = hoy.planos[f.properties[campoCodigo]];
      if (!r) return f;
      const extra = {};
      hoy.campos.forEach((c) => { extra["g_" + c] = r[ix[c]]; });
      const base = (r[ix.activos] || 0) + (r[ix.por_cortar] || 0);
      extra.g_base = base;
      extra.g_pen = r[ix.hp] > 0 ? base / r[ix.hp] : null;
      extra.g_venta_mil = r[ix.hp] > 0 ? 1000 * (r[ix.venta_u30] || 0) / r[ix.hp] : null;
      return { ...f, properties: { ...f.properties, ...extra } };
    }) };
  }

  let cache = null;
  const listo = (async () => {
    const k = llave();
    if (!k) { aviso("Entra primero a AlcanZAAZ con una cuenta de gerencia.", true); throw new Error("sin sesión"); }
    const [base, hoy, nomina, principal, mando] = await Promise.all([abrirBase(k, "mapabase", "d"), abrir(k, "mapa", "../data").catch(() => null),
      abrirBase(k, "mapanomina", "n").catch(() => null), abrir(k, "", "../data").catch(() => null), abrirBase(k, "mapamando", "m").catch(() => null)]);
    if (!base) { aviso("Esta cuenta no tiene acceso al mapa de gerencia.", true); throw new Error("sin acceso"); }
    aviso("Armando el mapa…");
    const archivos = { ...base.archivos };
    archivos["fiberlux.geojson"] = unirHoy(archivos["fiberlux.geojson"], hoy, "plano");
    archivos["pangea.geojson"] = unirHoy(archivos["pangea.geojson"], hoy, "codigo");
    // del paquete principal de la cuenta solo se usa la conexión para leer las ubicaciones de los vendedores
    const ubicaciones = principal && principal.buzon && principal.lector
      ? { buzon: principal.buzon, lector: principal.lector, directorio: principal.directorio || [] } : null;
    cache = { archivos, hoy, nomina, ubicaciones, mando, meta: base.meta || {} };
    return cache;
  })();

  window.Paquete = {
    listo,
    dato: (f) => listo.then((p) => {
      if (!(f in p.archivos)) { console.warn("mapa de gerencia: capa no incluida", f); return null; }
      return p.archivos[f];
    }),
    // devuelve algo con la forma de una respuesta de fetch (para el buscador)
    respuesta: (f) => listo.then((p) => ({ ok: f in p.archivos, json: async () => p.archivos[f] })),
    // se llama al armar las capas, cuando el paquete ya está abierto
    fuente: (capa) => ({ type: "geojson", data: (cache && cache.archivos[FUENTE[capa]]) || VACIO, tolerance: 0.3 }),
    hoy: () => cache && cache.hoy,
    nomina: () => cache && cache.nomina,
    mando: () => cache && cache.mando,
    ubicaciones: () => cache && cache.ubicaciones,
  };
})();
