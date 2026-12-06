// Edificios por atacar (canal Verticales): planos Fiberlux verticales que ya tienen nuestra red y pocos clientes.
// Un punto por edificio, del tamaño de sus hogares por vender; color por grupo (sin clientes, recién cableado, baja
// penetración). Clic: ficha del edificio. La leyenda cuenta lo elegido arriba y baja la lista en CSV.
const Edificios = (() => {
  const COLOR = { 1: "#F8C32C", 2: "#FB923C", 3: "#38BDF8", 4: "#8A88A8" };

  function datosCapa() {
    const E = datos.edificios;
    if (!E) return { type: "FeatureCollection", features: [] };
    return { type: "FeatureCollection", features: E.edificios.map((e, i) => ({ type: "Feature", id: i,
      geometry: { type: "Point", coordinates: [e.lon, e.lat] }, properties: { i, grupo: e.grupo, pv: e.por_vender } })) };
  }

  function capas() {
    mapa.addSource("edificios", { type: "geojson", data: datosCapa() });
    const color = ["match", ["get", "grupo"], 1, COLOR[1], 2, COLOR[2], 3, COLOR[3], COLOR[4]];
    mapa.addLayer({ id: "edificios-circ", type: "circle", source: "edificios", layout: { visibility: "none" }, paint: {
      "circle-color": color, "circle-opacity": 0.85, "circle-stroke-color": "#1b1840", "circle-stroke-width": 1.2,
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, ["+", 2.5, ["*", 0.25, ["sqrt", ["get", "pv"]]]],
        16, ["+", 6, ["*", 0.9, ["sqrt", ["get", "pv"]]]]] } });
    const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 8 });
    mapa.on("mousemove", "edificios-circ", (e) => {
      const b = datos.edificios.edificios[e.features[0].properties.i];
      popup.setLngLat(e.lngLat).setHTML(`<span style="color:${COLOR[b.grupo]};font-weight:600;font-size:11px">${esc(datos.edificios.grupos[b.grupo])}</span><br>
        <b>${esc(b.nombre)}</b><br>${entero(b.por_vender)} de ${entero(b.hp)} ${b.grupo === 4 ? "puntos" : "hogares"} aún no son clientes<br><span style="color:#9a98c3">Clic para ver la ficha</span>`).addTo(mapa);
      mapa.getCanvas().style.cursor = "pointer";
    });
    mapa.on("mouseleave", "edificios-circ", () => { popup.remove(); mapa.getCanvas().style.cursor = ""; });
    mapa.on("click", "edificios-circ", (e) => abrir(datos.edificios.edificios[e.features[0].properties.i]));
  }

  function ficha(b) {
    return `<div class="manzana-sec">
      <div class="f-titulo"><span class="chip-nivel" style="background:${COLOR[b.grupo]}"></span>${esc(b.nombre)}</div>
      <div class="f-sub">Edificio por atacar · ${esc(datos.edificios.grupos[b.grupo]).toLowerCase()} · ${esc(b.distrito)} · plano ${esc(b.plano)}</div>
      <div class="f-grid">${dato(entero(b.por_vender), b.grupo === 4 ? "locales u oficinas que aún no son clientes" : "hogares que aún no son clientes")}${dato(entero(b.hp), b.grupo === 4 ? "puntos pasados" : "hogares pasados")}${dato(entero(b.clientes), "clientes hoy (base de clientes)")}
        ${b.edad != null ? dato(b.edad === 1 ? "1 año" : `${b.edad} años`, "con nuestra red") : ""}${b.nse_alto != null ? dato(pct(b.nse_alto), "NSE alto y medio alto") : ""}${b.altas_2026 ? dato(entero(b.altas_2026), "altas registradas en 2026") : ""}</div>
      <div class="nota">${b.grupo === 4 ? "Por su nombre es galería, centro comercial u oficinas: sus puntos pasados son locales, no hogares. " : ""}El edificio ya está cableado: no hace falta red nueva para venderle. Base de planos y de clientes de la Solicitud del 25.11.</div>
    </div>`;
  }

  function abrir(b) {
    Panel.detalle(ficha(b));
  }

  function irA(b) {
    mapa.flyTo({ center: [b.lon, b.lat], zoom: 17, pitch: 0, bearing: 0, duration: 800 });
    abrir(b);
  }

  // edificios dentro de lo elegido arriba (distrito o zona); sin elección, todas las plazas
  function enLoElegido() {
    const dist = document.getElementById("f-distrito").value, zona = document.getElementById("f-zona").value;
    const todos = datos.edificios.edificios;
    if (!dist && !zona) return { es: todos, donde: "todas las plazas" };
    const fs = datos.distritos.features.map((x) => x.properties).filter((p) => (dist ? p.ubigeo === dist : zonaPasa(p, zona)));
    const nombres = new Set(fs.map((p) => p.nombre));
    return { es: todos.filter((e) => nombres.has(e.distrito)), donde: dist ? fs[0].nombre : rotZona(zona) };
  }

  function descargar() {
    const { es, donde } = enLoElegido();
    const G = datos.edificios.grupos;
    const filas = [["plano", "edificio", "distrito", "grupo", "hogares_pasados", "clientes", "hogares_por_vender", "anios_con_red", "nse_alto_y_medio_alto", "lon", "lat"]]
      .concat(es.map((e) => [e.plano, e.nombre, e.distrito, G[e.grupo], e.hp, e.clientes, e.por_vender, e.edad ?? "", e.nse_alto ?? "", e.lon, e.lat]));
    const csv = "﻿" + filas.map((f) => f.map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `edificios_por_atacar_${donde.replace(/[^\wáéíóúñ]+/gi, "_")}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function leyenda() {
    const E = datos.edificios;
    const { es, donde } = enLoElegido();
    const g = (n) => es.filter((e) => e.grupo === n);
    const top = es.filter((e) => e.grupo !== 4).sort((a, b) => b.por_vender - a.por_vender).slice(0, 5);
    return `<h3>Edificios por atacar (Verticales)</h3>`
      + [1, 2, 3, 4].map((n) => `<div class="fila"><span class="caja" style="background:${COLOR[n]};border-radius:50%;width:10px"></span>${E.grupos[n]}: ${entero(g(n).length)} edificios, ${entero(g(n).reduce((x, e) => x + e.por_vender, 0))} ${n === 4 ? "locales" : "hogares"}</div>`).join("")
      + `<div class="fila" style="color:#9a98c3"><span>${entero(es.length)} edificios en ${esc(donde)}, todos ya con nuestra red. Más grande = más hogares por vender.</span></div>`
      + (top.length ? `<div class="fila" style="color:#9a98c3;margin-top:4px">Los de más hogares por vender (clic para ir):</div>`
        + top.map((e) => `<div class="fila ir-ruta" data-edificio="${esc(e.plano)}"><span>${esc(e.nombre)} · ${esc(e.distrito)} · ${entero(e.por_vender)} hogares</span></div>`).join("")
        + `<div class="fila"><button id="bajar-edificios" class="boton-ruta" type="button">Descargar la lista (CSV)</button></div>` : "");
  }

  document.getElementById("leyenda").addEventListener("click", (e) => {
    if (e.target.closest("#bajar-edificios")) { descargar(); return; }
    const r = e.target.closest("[data-edificio]");
    if (!r) return;
    const b = datos.edificios.edificios.find((x) => x.plano === r.dataset.edificio);
    if (b) irA(b);
  });

  return { capas, leyenda, COLOR };
})();
