// Modo Oportunidades: ranking de zonas potenciales (clic = vuela a la zona) y manzanas pintadas.
// Usa las globales mapa, datos, pct y entero (app.js y ficha.js).
const MANZANA = {  // nivel de la manzana: cuánto de sus hogares ya tiene una alta en 2026
  colores: ["#F97316", "#FDE047", "#86EFAC", "#15803D", "#6B7280"],
  rotulos: ["Nada vendido en 2026 (NSE medio o más)", "Vendido menos del 5% de sus hogares", "Vendido entre 5% y 15%",
            "Vendido más del 15% (bien trabajada)", "Prioridad baja: NSE medio bajo, bajo o sin dato, sin venta"],
  cortos: ["Nada vendido", "Menos del 5% vendido", "5% a 15% vendido", "Más del 15% vendido", "Prioridad baja"],
};

// manzanas fuera de nuestra red: gris, más claro si es NSE medio o más
const FUERA = {
  colores: ["#3B3A5C", "#6E6C9C"],
  rotulos: ["NSE medio bajo, bajo o sin dato", "NSE medio o más"],
};
const aLaRed = (d) => (Number(d) > 0 ? `la red está a ${Number(d).toLocaleString("es-PE")} m` : "pegada al borde de la red");

const Oport = (() => {
  let tipo = "pangea";
  const TITULOS = { pangea: "Nodos Pangea", fiber: "Planos Fiberlux", rezagados: "Rezagados Fiberlux" };

  // nombres legibles: el nodo en mayúsculas del operador pasa a nombre propio, sin palabras repetidas
  // ("LOS OLIVOS  LOS OLIVOS" = "Los Olivos"); el sector dice en qué distrito queda ("San Borja · sector en Ate")
  const PEQUENAS = new Set(["de", "del", "la", "las", "los", "y", "el"]);
  const titulo = (txt) => txt.toLowerCase().split(" ").map((w, i) => (i > 0 && PEQUENAS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
  function limpiarNodo(n) {
    const w = n.replace(/\s+/g, " ").trim().split(" ");
    const h = w.length / 2;
    const unico = w.length % 2 === 0 && w.slice(0, h).join(" ") === w.slice(h).join(" ") ? w.slice(0, h) : w;
    return titulo(unico.join(" "));
  }
  function nombreZona(z, t = tipo) {
    if (t === "rezagados") return z.nombre;
    if (t !== "pangea") return z.id;
    const [nodo, sector] = z.id.split(" · ");
    if (!sector) return limpiarNodo(nodo);
    // si el sector queda en el distrito que da nombre al nodo, basta el nombre (y su número si hay varios)
    const num = (sector.match(/ (\d+)$/) || [])[1];
    const lugar = sector.replace(/ \d+$/, "");
    const quitar = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (quitar(lugar) === quitar(limpiarNodo(nodo))) return `${limpiarNodo(nodo)}${num ? ` (sector ${num})` : ""}`;
    return `${limpiarNodo(nodo)} · sector en ${sector}`;
  }
  let mediana = 0.4;  // % sin internet fijo cuando el distrito no tiene dato (se recalcula al iniciar)
  const sinInt = (z) => (z.sin_internet ?? mediana);
  // prioridad del ranking: hogares con red y sin venta × % sin internet fijo del distrito (Censo 2025)
  const prioridad = (z) => hogaresEn(z) * sinInt(z);

  function item(z, i) {
    if (tipo === "rezagados") {
      return `<div class="zona" data-i="${i}"><span class="n">${i + 1}</span><div><b>${esc(z.nombre)}</b><br>
        <span>${esc(z.distrito)} · le faltan <b>${z.faltan}</b> altas al mes para rendir como sus pares</span></div></div>`;
    }
    const nom = nombreZona(z);
    return `<div class="zona" data-i="${i}"><span class="n">${i + 1}</span><div><b>${esc(nom)}</b>${nom.includes("sector en") ? "" : " · " + esc(z.distrito)}<br>
      <span>unos <b>${entero(prioridad(z))}</b> sin internet fijo · de ${entero(hogaresEn(z))} ${z.medida === "hp" ? "hogares pasados sin cliente (base de planos)" : "hogares con red y sin venta"}${filtro && hogaresEn(z) !== z.hogares ? ` en lo filtrado (${entero(z.hogares)} en toda la zona)` : ""}</span></div></div>`;
  }

  let filtro = null;  // nombres de distrito elegidos arriba (zona de Lima o distrito); null = todo Lima y Callao
  const distritosDe = (z) => (z.distritos ? z.distritos.split(", ").map((d) => d.replace(/ \(\d+%\)$/, "")) : []).concat(z.distrito ? [z.distrito] : []);
  // con filtro: solo cuenta la parte de la zona que cae en los distritos elegidos
  const hogaresEn = (z) => (!filtro || !z.por_distrito ? z.hogares
    : Object.entries(z.por_distrito).reduce((t, [d, h]) => t + (filtro.has(d) ? h : 0), 0));
  // con reparto por distrito, cuenta la parte filtrada; sin reparto (rezagados de provincia), basta su distrito
  const conReparto = (z) => z.por_distrito && Object.keys(z.por_distrito).length > 0;
  const pasa = (z) => !filtro || (conReparto(z) ? hogaresEn(z) > 0 : distritosDe(z).some((d) => filtro.has(d)));
  const visibles = () => {
    const zs = datos.zonas[tipo].filter(pasa);
    return filtro && tipo !== "rezagados" ? zs.sort((a, b) => prioridad(b) - prioridad(a)) : zs;
  };

  function lista() {
    // en provincias no hay red Pangea: si la pestaña elegida no tiene zonas en lo filtrado, se pasa a planos Fiberlux
    if (tipo === "pangea" && filtro && !datos.zonas.pangea.some(pasa) && datos.zonas.fiber.some(pasa)) tipo = "fiber";
    const zs = visibles().slice(0, 40);
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("activo", t.dataset.tipo === tipo));
    document.getElementById("zonas-lista").innerHTML = zs.length ? zs.map(item).join("")
      : `<div class="nota-lat">No hay ${TITULOS[tipo].toLowerCase()} con oportunidad en lo filtrado.</div>`;
    document.querySelectorAll(".zona").forEach((el) => {
      el.onclick = () => {
        document.querySelectorAll(".zona").forEach((o) => o.classList.remove("elegida"));
        el.classList.add("elegida");
        ir(zs[Number(el.dataset.i)]);
      };
    });
  }

  function ficha(z) {
    if (tipo === "rezagados") {
      return `<div class="f-titulo">${esc(z.nombre)}</div><div class="f-sub">Plano Fiberlux rezagado · ${esc(z.distrito)}</div>
        ${(() => {
          // en altas al mes del propio plano: hogares por vender = faltan ÷ (vara − ritmo) × 1,000
          const pv = z.vara > z.ritmo ? z.faltan * 1000 / (z.vara - z.ritmo) : null;
          const vende = pv ? (z.ritmo * pv / 1000).toFixed(1) : "?", par = pv ? (z.vara * pv / 1000).toFixed(1) : "?";
          return `<div class="f-grid">${dato(vende, "altas al mes que vende (ago a oct)")}${dato(par, "las que vende un plano parecido")}${dato(z.faltan, "altas al mes que le faltan")}</div>`;
        })()}
        <div class="nota">Plano parecido: de su misma zona y con sus mismos hogares por vender. La diferencia es demasiado grande para ser azar (prueba de Poisson).</div>`;
    }
    const sin = z.sin_internet == null ? "sin dato" : pct(z.sin_internet);
    if (z.medida === "hp") {
      return `<div class="f-titulo">${esc(z.id)}</div><div class="f-sub">Plano Fiberlux · ${esc(z.distrito)}</div>
        <div class="f-grid">${dato(entero(z.hogares), "hogares pasados que aún no son clientes")}${dato(sin, "sin internet fijo (distrito)")}${dato(entero(z.hogares * sinInt(z)), "sin internet fijo (estimado)")}
        ${z.pct_alto != null ? dato(pct(z.pct_alto), "NSE alto y m. alto") : ""}</div>
        <div class="nota">En provincias no hay manzanas del INEI con NSE: la oportunidad es hogares pasados del plano menos clientes activos (base de planos Fiberlux). No descuenta a quienes ya tienen internet de otro operador.</div>`;
    }
    return `<div class="f-titulo">${esc(nombreZona(z))}</div><div class="f-sub">${tipo === "pangea" ? `Nodo Pangea${z.id !== nombreZona(z) ? ` (${esc(z.id)} en la base)` : ""}` : "Plano Fiberlux"} · ${esc(z.distritos || z.distrito)}</div>
      <div class="f-grid">${dato(entero(z.hogares), "hogares con red y sin venta en 2026")}${dato(entero(z.manzanas), "manzanas con hogares sin venta")}${dato(entero(z.trabajadas), "manzanas trabajadas")}
      ${dato(pct(z.pct_alto), "NSE alto y m. alto")}${dato(sin, "sin internet fijo (distrito)")}${dato(entero(z.hogares * sinInt(z)), "sin internet fijo (estimado)")}</div>
      <div class="nota">Hogares de manzanas con NSE medio o más, menos las altas de 2026 de cada manzana. Que no tengan venta nuestra no los hace "libres": no sabemos por manzana quién ya tiene internet de otro operador. El % sin internet fijo es del distrito completo (Censo 2025) y se usa para ordenar.</div>`;
  }

  let etiqueta;
  function ir(z) {
    // la zona completa en pantalla, dejando sitio a la ficha de la derecha y al panel de la leyenda
    mapa.fitBounds([[z.bbox[0], z.bbox[1]], [z.bbox[2], z.bbox[3]]], { padding: { top: 60, bottom: 60, left: 60, right: 420 }, pitch: 0, bearing: 0, maxZoom: 16, duration: 500 });
    mapa.setFilter("zona-fill", ["all", ["==", ["get", "tipo"], tipo], ["==", ["get", "id"], z.id]]);
    mapa.setFilter("zona-line", ["all", ["==", ["get", "tipo"], tipo], ["==", ["get", "id"], z.id]]);
    mapa.setFilter("pangea-sel", ["==", ["get", "codigo"], ""]);
    mapa.setFilter("fiber-sel", ["==", ["get", "plano"], ""]);
    if (etiqueta) etiqueta.remove();
    const el = document.createElement("div");
    el.className = "etiqueta-zona";
    el.textContent = nombreZona(z);
    etiqueta = new maplibregl.Marker({ element: el }).setLngLat([z.lon, z.lat]).addTo(mapa);
    enfocar(datos.contornos.features.find((x) => x.properties.tipo === tipo && x.properties.id === z.id));
    const principal = datos.distritos.features.find((x) => x.properties.nombre === z.distrito);
    if (principal) Panel.distrito(principal.properties);
    Panel.zona(ficha(z));
    Panel.detalle("");
    document.getElementById("f-distrito").value = "";
    document.getElementById("ficha").classList.remove("oculta");
  }

  // foco: todo lo que está fuera de la zona se oscurece (un velo con un hueco del tamaño de la zona)
  const MUNDO = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]];

  // foco en distritos: se oscurece todo lo que está fuera de Lima y Callao (un borde único, figura válida) y,
  // dentro de Lima, cada distrito no elegido (uno por uno; antes un solo polígono con agujeros que se tocaban fallaba)
  function enfocarDistritos(ubigeos) {
    ["zona-fill", "zona-line"].forEach((id) => mapa.setFilter(id, ["==", ["get", "id"], ""]));
    if (etiqueta) { etiqueta.remove(); etiqueta = null; }
    document.querySelectorAll(".zona").forEach((el) => el.classList.remove("elegida"));
    const g = datos.limaContorno.features[0].geometry;
    const huecos = g.type === "Polygon" ? [g.coordinates[0]] : g.coordinates.map((p) => p[0]);
    mapa.getSource("velo").setData({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [MUNDO, ...huecos] } });
    mapa.setLayoutProperty("velo", "visibility", "visible");
    mapa.setFilter("velo-distritos", ["!", ["in", ["get", "ubigeo"], ["literal", ubigeos]]]);
    mapa.setLayoutProperty("velo-distritos", "visibility", "visible");
    document.getElementById("ver-todo").classList.remove("oculta");
  }

  // foco en una zona del ranking: su contorno ya viene unido y sin piezas que se toquen
  function enfocar(zona) {
    const g = zona.geometry;
    const polis = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    // el velo tapa todo menos la zona; los huecos de la zona (planos de otra zona adentro) vuelven a quedar tapados
    const velo = [[MUNDO, ...polis.map((p) => p[0])], ...polis.flatMap((p) => p.slice(1).map((h) => [h]))];
    mapa.getSource("velo").setData({ type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: velo } });
    mapa.setLayoutProperty("velo-distritos", "visibility", "none");
    mapa.setLayoutProperty("velo", "visibility", "visible");
    document.getElementById("ver-todo").classList.remove("oculta");
  }

  function limpiar() {
    mapa.setLayoutProperty("velo", "visibility", "none");
    mapa.setLayoutProperty("velo-distritos", "visibility", "none");
    ["zona-fill", "zona-line"].forEach((id) => mapa.setFilter(id, ["==", ["get", "id"], ""]));
    if (etiqueta) { etiqueta.remove(); etiqueta = null; }
    document.getElementById("ver-todo").classList.add("oculta");
    Panel.limpiar();
    if (typeof reiniciarFiltros === "function") reiniciarFiltros();
    document.querySelectorAll(".zona").forEach((el) => el.classList.remove("elegida"));
  }

  function capas() {
    mapa.addSource("velo", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    mapa.addLayer({ id: "velo", type: "fill", source: "velo", layout: { visibility: "none" }, paint: { "fill-color": "#07061a", "fill-opacity": 0.82 } });
    mapa.addLayer({ id: "velo-distritos", type: "fill", source: "distritos", layout: { visibility: "none" },
      paint: { "fill-color": "#07061a", "fill-opacity": 0.82 } });
    mapa.addSource("zonas", { type: "geojson", data: datos.contornos, maxzoom: 14 });
    mapa.addLayer({ id: "zona-fill", type: "fill", source: "zonas", filter: ["==", ["get", "id"], ""], paint: { "fill-color": "#38BDF8", "fill-opacity": 0.05 } });
    mapa.addLayer({ id: "zona-line", type: "line", source: "zonas", filter: ["==", ["get", "id"], ""], paint: { "line-color": "#38BDF8", "line-width": 3.5 } });
  }

  function iniciar() {
    const v = [...datos.zonas.pangea, ...datos.zonas.fiber].map((z) => z.sin_internet).filter((x) => x != null).sort((x, y) => x - y);
    if (v.length) mediana = v[Math.floor(v.length / 2)];
    capas();
    document.getElementById("ver-todo").onclick = limpiar;
    document.querySelectorAll(".tab").forEach((t) => { t.onclick = () => { tipo = t.dataset.tipo; lista(); }; });
    lista();
  }

  function filtrar(nombres) {
    filtro = nombres ? new Set(nombres) : null;
    lista();
    if (typeof Alertas !== "undefined") Alertas.dibujar();
  }

  // las n zonas más grandes de un tipo, dentro del filtro (para las alertas pulsantes)
  function topDe(t, n) {
    const zs = datos.zonas[t].filter(pasa);
    if (t === "rezagados") return zs.slice(0, n).map((z) => ({ z, valor: z.faltan }));
    return zs.map((z) => ({ z, valor: hogaresEn(z) })).sort((a, b) => b.valor - a.valor).slice(0, n);
  }

  // ir a una zona desde fuera del ranking: cambia a su pestaña y la marca en la lista
  function irA(t, z) {
    tipo = t;
    lista();
    const zs = visibles().slice(0, 40);
    const i = zs.findIndex((x) => x.id === z.id);
    document.querySelectorAll(".zona").forEach((el) => el.classList.toggle("elegida", Number(el.dataset.i) === i));
    ir(z);
  }

  const rezagadosEn = () => datos.zonas.rezagados.filter(pasa).length;

  return { iniciar, limpiar, enfocarDistritos, filtrar, rezagadosEn, topDe, irA, nombreZona, TITULOS };
})();

function fichaOportunidadDistrito(p) {
  if (!((Number(p.op_manzanas) || 0) + (Number(p.trabajadas) || 0) > 0)) {
    if (!p.hp_sin_cliente) return "";
    return `<div class="f-seccion">Oportunidad en nuestra red</div>
      <div class="f-grid">${dato(entero(p.hp_sin_cliente), "hogares pasados que aún no son clientes")}${dato(entero(p.act_f), "clientes activos")}${dato(entero(p.migrables), "clientes de otros sin fibra en nuestra red (estimado)")}</div>
      <div class="nota">Aquí no hay manzanas del INEI con NSE: se mide por plano, hogares pasados Fiberlux menos clientes activos (base de planos).</div>`;
  }
  if (!p.op_hogares && !p.trabajadas) return "";
  return `<div class="f-seccion">Oportunidad en nuestra red</div>
    <div class="f-grid">${dato(entero(p.op_hogares), "hogares con red y sin venta en 2026")}${dato(entero(p.op_fiber), "en red Fiberlux")}${dato(entero(p.op_pangea), "solo en red Pangea")}
    ${dato(entero(p.op_manzanas), "manzanas con hogares sin venta")}${dato(entero(p.trabajadas), "manzanas trabajadas")}</div>
    <div class="nota">Hogares de manzanas con NSE medio o más dentro de nuestra red, menos las altas de 2026 de cada manzana.</div>`;
}
