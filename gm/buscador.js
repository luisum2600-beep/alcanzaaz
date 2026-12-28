// Buscador del panel: distritos, planos Fiberlux y Pangea (código o nombre), rutas (R123), coordenadas y direcciones.
// Las direcciones se buscan en OpenStreetMap (Nominatim) solo al pulsar Enter, como pide su política de uso.
// Al elegir, el mapa va al lugar, lo marca y abre la ficha de lo que hay ahí (distrito, manzana, plano).
const Buscador = (() => {
  const MAX_LOCALES = 10;
  const NOMINATIM = "https://nominatim.openstreetmap.org/search";
  let indice = null;
  let marcador = null;
  let opciones = [];
  let activa = -1;
  // otras páginas suman resultados propios (el mapa de gerencia: vendedores y supervisores) sin tocar este archivo
  const extras = [], alLimpiarFns = [];
  const registrar = (fn) => extras.push(fn);
  const alLimpiar = (fn) => alLimpiarFns.push(fn);

  const normal = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const caja = () => document.getElementById("buscar-res");
  const entrada = () => document.getElementById("buscar");

  async function cargarIndice() {
    if (indice) return indice;
    try {
      const r = await Paquete.respuesta("buscar.json");
      indice = (await r.json()).filas.map((f) => ({ tipo: f[0], codigo: f[1], nombre: f[2], distrito: f[3], caja: f[4], punto: f[5],
        clave: normal(`${f[1]} ${f[2]}`) }));
    } catch (e) {
      console.error("buscador: no se pudo cargar el índice de planos", e);
      indice = [];
    }
    return indice;
  }

  function coordenadas(q) {
    const m = q.match(/^\s*(-?\d{1,3}(?:\.\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
    if (!m) return null;
    const a = Number(m[1]), b = Number(m[2]);
    const esLat = (v) => v > -20 && v < 0, esLon = (v) => v > -82 && v < -68;
    if (esLat(a) && esLon(b)) return [b, a];
    if (esLon(a) && esLat(b)) return [a, b];
    return null;
  }

  function locales(q) {
    const n = normal(q);
    const out = [];
    for (const fn of extras) { try { out.push(...fn(q)); } catch (e) { console.error("buscador: extra", e); } }
    const c = coordenadas(q);
    if (c) out.push({ tipo: "coord", rot: `Coordenada ${c[1].toFixed(5)}, ${c[0].toFixed(5)}`, sub: "ir al punto", punto: c });
    const ruta = n.match(/^r\s*(\d+)$/);
    if (ruta && datos.rutas && datos.rutas.bloques.some((b) => b.id === `R${ruta[1]}`)) out.push({ tipo: "ruta", rot: `Ruta R${ruta[1]}`, sub: "ruta de un día", id: `R${ruta[1]}` });
    if (n.length < 2) return out;
    const dists = datos.distritos.features.map((x) => x.properties)
      .filter((p) => normal(p.nombre).includes(n))
      .sort((a, b) => normal(a.nombre).indexOf(n) - normal(b.nombre).indexOf(n));
    dists.slice(0, 4).forEach((p) => out.push({ tipo: "distrito", rot: p.nombre, sub: `distrito · ${p.provincia || ""}`, ubigeo: p.ubigeo }));
    if (n.length >= 3 && indice) {
      indice.filter((x) => x.clave.includes(n)).slice(0, MAX_LOCALES - out.length).forEach((x) => out.push({
        tipo: x.tipo === "f" ? "fiber" : "pangea", rot: x.nombre ? `${x.nombre}` : x.codigo,
        sub: `${x.tipo === "f" ? "plano Fiberlux" : "plano Pangea"}${x.nombre ? " " + x.codigo : ""} · ${x.distrito}`, caja: x.caja, punto: x.punto }));
    }
    return out.slice(0, MAX_LOCALES);
  }

  function pintar(lista, q) {
    opciones = lista.concat(q && q.trim().length >= 3 ? [{ tipo: "direccion", rot: `Buscar la dirección "${q.trim()}"`, sub: "OpenStreetMap · Enter", q: q.trim() }] : []);
    activa = opciones.length ? 0 : -1;
    const el = caja();
    el.innerHTML = opciones.map((o, i) => `<div class="res${i === activa ? " activa" : ""}" data-i="${i}"><b>${esc(o.rot)}</b><span>${esc(o.sub)}</span></div>`).join("");
    el.classList.toggle("abierto", opciones.length > 0);
  }

  function marcar(activaNueva) {
    activa = activaNueva;
    caja().querySelectorAll(".res").forEach((r, i) => r.classList.toggle("activa", i === activa));
  }

  function cerrar() { caja().classList.remove("abierto"); }

  function prender(capa) {
    const el = document.querySelector(`input[data-capa='${capa}']`);
    if (el && !el.checked) el.click();
  }

  // abre la ficha de lo que hay en ese punto, como si se hubiera hecho clic ahí
  function abrirEn(lngLat) {
    const ll = maplibregl.LngLat.convert(lngLat);
    mapa.fire("click", { point: mapa.project(ll), lngLat: ll, originalEvent: new MouseEvent("click") });
  }

  function ponerMarcador(lngLat) {
    if (marcador) marcador.remove();
    marcador = new maplibregl.Marker({ color: "#F8C32C" }).setLngLat(lngLat).addTo(mapa);
  }

  function irAPunto(lngLat, zoom = 17) {
    ponerMarcador(lngLat);
    mapa.once("moveend", () => setTimeout(() => abrirEn(lngLat), 700));
    mapa.flyTo({ center: lngLat, zoom, pitch: 0, bearing: 0, duration: 900 });
  }

  async function direccion(q) {
    caja().innerHTML = `<div class="res"><span>Buscando "${esc(q)}"…</span></div>`;
    caja().classList.add("abierto");
    try {
      const url = `${NOMINATIM}?format=jsonv2&countrycodes=pe&limit=6&accept-language=es&q=${encodeURIComponent(q)}`;
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const res = await r.json();
      if (!res.length) {
        caja().innerHTML = `<div class="res"><span>No se encontró esa dirección. Prueba con calle, número y distrito.</span></div>`;
        return;
      }
      opciones = res.map((x) => ({ tipo: "lugar", rot: x.display_name.split(",").slice(0, 2).join(","), sub: x.display_name.split(",").slice(2, 5).join(",").trim(),
        punto: [Number(x.lon), Number(x.lat)] }))
        .filter((o, i, xs) => xs.findIndex((y) => y.rot === o.rot && y.sub === o.sub) === i);  // OSM parte una avenida en tramos
      activa = 0;
      caja().innerHTML = opciones.map((o, i) => `<div class="res${i === 0 ? " activa" : ""}" data-i="${i}"><b>${esc(o.rot)}</b><span>${esc(o.sub)}</span></div>`).join("");
    } catch (e) {
      console.error("buscador: falló la búsqueda de dirección", e);
      caja().innerHTML = `<div class="res"><span>No se pudo buscar la dirección (sin conexión a OpenStreetMap). Los planos, distritos y rutas sí se buscan.</span></div>`;
    }
  }

  function elegir(o) {
    if (!o) return;
    if (o.tipo === "direccion") { direccion(o.q); return; }
    cerrar();
    entrada().value = o.rot;
    if (typeof o.elegir === "function") { o.elegir(); return; }
    if (o.tipo === "distrito") {
      document.getElementById("f-zona").value = "";
      const sel = document.getElementById("f-distrito");
      sel.dispatchEvent(new Event("rellenar"));
      sel.value = o.ubigeo;
      sel.onchange();
      return;
    }
    if (o.tipo === "ruta") { prender("rutas"); Rutas.ir(o.id); return; }
    if (o.tipo === "fiber" || o.tipo === "pangea") {
      prender(o.tipo);
      ponerMarcador(o.punto);
      mapa.once("moveend", () => setTimeout(() => abrirEn(o.punto), 700));
      mapa.fitBounds([[o.caja[0], o.caja[1]], [o.caja[2], o.caja[3]]], { padding: { top: 80, bottom: 80, left: 80, right: 440 }, maxZoom: 17.5, pitch: 0, bearing: 0, duration: 900 });
      return;
    }
    irAPunto(o.punto);
  }

  function iniciar() {
    const inp = entrada();
    inp.addEventListener("focus", cargarIndice, { once: true });
    inp.addEventListener("input", async () => { await cargarIndice(); pintar(locales(inp.value), inp.value); });
    inp.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); marcar(Math.min(activa + 1, opciones.length - 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); marcar(Math.max(activa - 1, 0)); }
      else if (e.key === "Enter") { e.preventDefault(); elegir(opciones[activa]); }
      else if (e.key === "Escape") { cerrar(); }
    });
    caja().addEventListener("mousedown", (e) => {
      const r = e.target.closest("[data-i]");
      if (r) { e.preventDefault(); elegir(opciones[Number(r.dataset.i)]); }
    });
    document.addEventListener("click", (e) => { if (!e.target.closest(".buscador")) cerrar(); });
    document.getElementById("buscar-limpiar").onclick = () => { inp.value = ""; cerrar(); if (marcador) { marcador.remove(); marcador = null; }
      alLimpiarFns.forEach((fn) => fn()); };
    inp.addEventListener("search", () => { if (!inp.value) alLimpiarFns.forEach((fn) => fn()); });
  }

  return { iniciar, registrar, alLimpiar };
})();
