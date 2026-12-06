// Modo Rutas (propuesta piloto): rutas de un día de un vendedor de Campo (8 horas) en toda la red con oportunidad.
// No se asignan a equipos: cada supervisor toma las que le toquen. Cada ruta se dibuja como un recorrido: contorno,
// punto de arranque y, al elegirla o pasar el mouse, el orden de visita de sus manzanas (1, 2, 3...) unido por una
// línea punteada. Prioridad (alta, media, baja) por hogares atacables por día; se puede ver una sola prioridad.
// Colores propios (blanco y lilas) para no confundirse con el color de las manzanas. Cada ruta se descarga en CSV.
const Rutas = (() => {
  const COLOR_NIVEL = { 1: "#FFFFFF", 2: "#C4C1F2", 3: "#8F8BC9" };
  const ROT_NIVEL = { 1: "Prioridad alta", 2: "Prioridad media", 3: "Prioridad baja" };
  const RESALTE = "#F8C32C";
  const niveles = new Set([1]);  // de entrada solo prioridad alta: con las tres, casi toda manzana queda contorneada
  let marcas = [];  // números de orden de la ruta resaltada (marcadores HTML)
  let resaltada = null;
  const nomDist = (u) => (datos.distritos.features.find((x) => x.properties.ubigeo === u) || { properties: { nombre: u } }).properties.nombre;

  function datosCapa() {
    const R = datos.rutas;
    if (!R) return { type: "FeatureCollection", features: [] };
    return { type: "FeatureCollection", features: R.bloques.map((b, i) => ({ type: "Feature", id: i, geometry: b.geometria,
      properties: { i, nivel: b.nivel } })) };
  }

  // punto de arranque de cada ruta (su primera manzana): de lejos se ve dónde empieza cada día
  function datosArranque() {
    const R = datos.rutas;
    if (!R) return { type: "FeatureCollection", features: [] };
    return { type: "FeatureCollection", features: R.bloques.map((b, i) => ({ type: "Feature",
      geometry: { type: "Point", coordinates: [b.lista[0][1], b.lista[0][2]] }, properties: { i, nivel: b.nivel } })) };
  }

  const vacio = { type: "FeatureCollection", features: [] };

  function filtrar() {
    if (!mapa.getLayer("rutas-fill")) return;
    const f = ["in", ["get", "nivel"], ["literal", [...niveles]]];
    ["rutas-fill", "rutas-arranque"].forEach((id) => mapa.setFilter(id, f));
    mapa.setFilter("rutas-line", ["all", f, ["!=", ["get", "nivel"], 3]]);  // alta y media: línea continua
    mapa.setFilter("rutas-line-baja", ["all", f, ["==", ["get", "nivel"], 3]]);  // baja: punteada
  }

  function irA(b) {
    mapa.fitBounds([[b.bbox[0], b.bbox[1]], [b.bbox[2], b.bbox[3]]], { padding: { top: 120, bottom: 120, left: 120, right: 460 }, pitch: 0, bearing: 0, duration: 600, maxZoom: 17 });
  }

  // resalta una ruta: contorno amarillo, línea punteada del recorrido y el número de orden en cada manzana
  function resaltar(b) {
    marcas.forEach((m) => m.remove());
    marcas = [];
    resaltada = b;
    if (!b) {
      mapa.getSource("rutas-sel").setData(vacio);
      return;
    }
    const linea = b.lista.length > 1 ? [{ type: "Feature", geometry: { type: "LineString", coordinates: b.lista.map((m) => [m[1], m[2]]) }, properties: {} }] : [];
    mapa.getSource("rutas-sel").setData({ type: "FeatureCollection", features: [{ type: "Feature", geometry: b.geometria, properties: {} }, ...linea] });
    b.lista.forEach((m, k) => {
      const el = document.createElement("div");
      el.className = "parada-ruta" + (k === 0 ? " arranque" : "");
      el.textContent = k + 1;
      el.title = `${k === 0 ? "Arranque · " : ""}manzana ${m[0]} · ${entero(m[3])} hogares sin venta · NSE ${m[4]}`;
      marcas.push(new maplibregl.Marker({ element: el }).setLngLat([m[1], m[2]]).addTo(mapa));
    });
  }

  const abrir = (b) => {
    resaltar(b);
    Panel.detalle(ficha(b));
    const boton = document.getElementById("bajar-ruta");
    if (boton) boton.onclick = () => descargar(b);
  };

  function capas() {
    mapa.addSource("rutas", { type: "geojson", data: datosCapa() });
    mapa.addSource("rutas-arranque", { type: "geojson", data: datosArranque() });
    mapa.addSource("rutas-sel", { type: "geojson", data: vacio });
    const color = ["match", ["get", "nivel"], 1, COLOR_NIVEL[1], 2, COLOR_NIVEL[2], COLOR_NIVEL[3]];
    // relleno casi transparente: solo para pasar el mouse y hacer clic; lo que se ve es el contorno
    mapa.addLayer({ id: "rutas-fill", type: "fill", source: "rutas", minzoom: 12, layout: { visibility: "none" },
      paint: { "fill-color": color, "fill-opacity": ["case", ["boolean", ["feature-state", "hover"], false], 0.22, 0.06] } });
    // la línea punteada no admite expresiones por dato: alta y media van en una capa y baja (punteada) en otra
    const linea = { "line-color": ["case", ["boolean", ["feature-state", "hover"], false], RESALTE, color],
      "line-width": ["interpolate", ["linear"], ["zoom"], 12, ["match", ["get", "nivel"], 1, 1.2, 0.7], 16, ["match", ["get", "nivel"], 1, 2.6, 2, 1.8, 1.2]] };
    mapa.addLayer({ id: "rutas-line", type: "line", source: "rutas", minzoom: 12, filter: ["!=", ["get", "nivel"], 3],
      layout: { visibility: "none", "line-join": "round" }, paint: linea });
    mapa.addLayer({ id: "rutas-line-baja", type: "line", source: "rutas", minzoom: 12, filter: ["==", ["get", "nivel"], 3],
      layout: { visibility: "none", "line-join": "round" }, paint: { ...linea, "line-dasharray": [2, 1.5] } });
    mapa.addLayer({ id: "rutas-arranque", type: "circle", source: "rutas-arranque", minzoom: 13.5, layout: { visibility: "none" },
      paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 13.5, 2, 16, 4.5], "circle-color": color,
        "circle-stroke-color": "#0d0c22", "circle-stroke-width": 1 } });
    // ruta elegida: contorno amarillo y, aparte, la línea punteada del orden de visita
    mapa.addLayer({ id: "rutas-sel-line", type: "line", source: "rutas-sel", filter: ["!=", ["geometry-type"], "LineString"],
      layout: { visibility: "none", "line-join": "round" }, paint: { "line-color": RESALTE, "line-width": 3.2 } });
    mapa.addLayer({ id: "rutas-sel-camino", type: "line", source: "rutas-sel", filter: ["==", ["geometry-type"], "LineString"],
      layout: { visibility: "none", "line-join": "round" }, paint: { "line-color": RESALTE, "line-width": 2, "line-dasharray": [1.5, 1.5] } });
    let hover = null;
    const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 8 });
    mapa.on("mousemove", "rutas-fill", (e) => {
      const i = e.features[0].properties.i;
      if (hover !== null && hover !== i) mapa.setFeatureState({ source: "rutas", id: hover }, { hover: false });
      hover = i;
      mapa.setFeatureState({ source: "rutas", id: i }, { hover: true });
      const b = datos.rutas.bloques[i];
      popup.setLngLat(e.lngLat).setHTML(`<b>Ruta de un día #${entero(b.prioridad)}</b> · ${ROT_NIVEL[b.nivel].toLowerCase()}<br>${entero(b.manzanas)} ${b.manzanas === 1 ? "manzana" : "manzanas"} · ${entero(b.hogares)} hogares sin venta<br><span style="color:#9a98c3">Clic para ver el recorrido y descargar</span>`).addTo(mapa);
      mapa.getCanvas().style.cursor = "pointer";
    });
    mapa.on("mouseleave", "rutas-fill", () => {
      if (hover !== null) mapa.setFeatureState({ source: "rutas", id: hover }, { hover: false });
      hover = null;
      popup.remove();
      mapa.getCanvas().style.cursor = "";
    });
    mapa.on("click", "rutas-fill", (e) => abrir(datos.rutas.bloques[e.features[0].properties.i]));
  }

  // al prender o apagar la capa: la ruta resaltada y sus números siguen a la capa
  function alternar(on) {
    ["rutas-sel-line", "rutas-sel-camino"].forEach((id) => mapa.getLayer(id) && mapa.setLayoutProperty(id, "visibility", on ? "visible" : "none"));
    if (!on) resaltar(null);
    // con rutas a la vista, las manzanas se aclaran para que el recorrido se lea encima
    if (mapa.getLayer("manzanas-fill")) mapa.setPaintProperty("manzanas-fill", "fill-opacity", ["match", ["get", "v"], 4, on ? 0.12 : 0.25, on ? 0.38 : 0.8]);
  }

  function ficha(b) {
    const R = datos.rutas;
    const orden = b.lista.map((m, k) => `<tr><td>${k + 1}${k === 0 ? " · arranque" : ""}</td><td>${esc(m[0])}</td><td>${entero(m[3])}</td><td>${esc(m[4])}</td></tr>`).join("");
    return `<div class="manzana-sec">
      <div class="f-titulo"><span class="chip-nivel" style="background:${COLOR_NIVEL[b.nivel]}"></span>Ruta de un día #${entero(b.prioridad)} · ${ROT_NIVEL[b.nivel].toLowerCase()}</div>
      <div class="f-sub">${esc(b.distritos.map(nomDist).join(", "))} · prioridad ${entero(b.prioridad)} de ${entero(R.bloques.length)} en toda la red</div>
      <div class="f-grid">${dato(entero(b.manzanas), b.manzanas === 1 ? "manzana" : "manzanas")}${dato(entero(b.hogares), "hogares con red y sin venta")}${dato(entero(b.atacables), "atacables: sin internet o sin fibra (est.)")}
        ${dato(pct(b.pct_alto), "NSE alto o medio alto")}${dato(b.dias <= 1.5 ? "1 día" : `${b.dias} días`, b.dias <= 1.5 ? "de un vendedor (8 h; la última manzana, entera)" : "de un vendedor: manzana grande")}${dato(b.manzanas > 1 ? `${entero(b.metros)} m` : "una manzana", "entre manzanas (línea recta)")}</div>
      <div class="f-sub" style="margin-top:8px"><b>Orden de visita</b> (el camino más corto entre sus manzanas, de una punta a la otra)</div>
      <table class="tabla-ruta"><thead><tr><th>#</th><th>Manzana INEI</th><th>Hogares</th><th>NSE</th></tr></thead><tbody>${orden}</tbody></table>
      <button id="bajar-ruta" class="boton-ruta">Descargar recorrido (CSV)</button>
      <div class="nota">Propuesta para un piloto, no una regla: no está asignada a ningún equipo. Una ruta es lo que un vendedor de Campo recorre en ${R.horas_dia} horas: unos ${R.supuesto_hogares_por_dia} hogares (supuesto de unos 8 minutos por hogar con la caminata; lo medirá la app Tus Lucas), en manzanas a menos de ${R.radio_m} m de la de arranque. La última manzana se recorre entera aunque pase un poco de ${R.supuesto_hogares_por_dia}; una manzana de ${R.supuesto_hogares_por_dia} hogares o más es un día por sí sola. Manzanas en nuestra red, NSE medio o más, sin venta o con menos de 5% vendido en 2026. Prioridad: hogares atacables por día de trabajo; atacables son los que no tienen internet fijo (Censo 2025) más los que tienen internet sin fibra (cable coaxial y otras, OSIPTEL), con los % de su distrito.</div>
    </div>`;
  }

  function descargar(b) {
    const filas = [["orden", "idmanzana", "lon", "lat", "hogares_sin_venta", "nse", "ruta", "prioridad"]]
      .concat(b.lista.map((m, k) => [k + 1, ...m, b.id, b.prioridad]));
    const csv = "﻿" + filas.map((f) => f.map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `ruta_${b.id}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // rutas dentro de lo elegido arriba (distrito o zona); sin elección, toda la red
  function enLoElegido() {
    const dist = document.getElementById("f-distrito").value, zona = document.getElementById("f-zona").value;
    if (!dist && !zona) return { bs: datos.rutas.bloques, donde: "toda la red" };
    const ubigeos = new Set(dist ? [dist] : datos.distritos.features.filter((x) => zonaPasa(x.properties, zona)).map((x) => x.properties.ubigeo));
    return { bs: datos.rutas.bloques.filter((b) => ubigeos.has(b.distritos[0])), donde: dist ? nomDist(dist) : rotZona(zona) };
  }

  function leyenda() {
    const R = datos.rutas;
    const { bs, donde } = enLoElegido();
    const cuenta = (n) => bs.filter((b) => b.nivel === n).length;
    const visibles = bs.filter((b) => niveles.has(b.nivel));
    return `<h3>Rutas de un día (piloto)</h3>`
      + `<div class="fila" style="color:#9a98c3">Se ve la prioridad alta; clic en otra para sumarla o quitarla.</div>`
      + [1, 2, 3].map((n) => `<div class="fila ir-nivel" data-nivel="${n}" style="cursor:pointer;opacity:${niveles.has(n) ? 1 : 0.35}"><span class="caja" style="background:transparent;border:2px ${n === 3 ? "dashed" : "solid"} ${COLOR_NIVEL[n]}"></span>${ROT_NIVEL[n]}: ${entero(cuenta(n))} rutas</div>`).join("")
      + `<div class="fila" style="color:#9a98c3"><span>${entero(bs.length)} rutas en ${esc(donde)}${bs.length === R.bloques.length ? "" : ` (${entero(R.bloques.length)} en toda la red)`}. Cada una: lo que un vendedor recorre en ${R.horas_dia} horas, unos ${R.supuesto_hogares_por_dia} hogares (supuesto). El punto marca dónde arranca; clic en una ruta para ver el orden de visita.</span></div>`
      + (visibles.length ? `<div class="fila" style="color:#9a98c3;margin-top:4px">Las de más prioridad (clic para ir):</div>`
        + visibles.slice(0, 5).map((b) => `<div class="fila ir-ruta" data-ruta-id="${b.id}"><span>#${entero(b.prioridad)} · ${esc(nomDist(b.distritos[0]))} · ${entero(b.manzanas)} mz · ${entero(b.hogares)} hogares</span></div>`).join("") : "");
  }

  document.getElementById("leyenda").addEventListener("click", (e) => {
    const nv = e.target.closest("[data-nivel]");
    if (nv) {
      const n = Number(nv.dataset.nivel);
      if (niveles.has(n) && niveles.size > 1) niveles.delete(n); else niveles.add(n);
      filtrar();
      if (resaltada && !niveles.has(resaltada.nivel)) resaltar(null);
      window.leyenda();
      return;
    }
    const r = e.target.closest("[data-ruta-id]");
    if (!r) return;
    const b = datos.rutas.bloques.find((x) => x.id === r.dataset.rutaId);
    if (b) { irA(b); abrir(b); }
  });

  // ir a una ruta por su id (buscador): la encuadra y abre su ficha
  const ir = (id) => { const b = datos.rutas.bloques.find((x) => x.id === id); if (b) { irA(b); abrir(b); } };

  return { capas, filtrar, leyenda, ir, alternar, COLOR_NIVEL };
})();
