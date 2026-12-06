// Alertas de oportunidad: todas las zonas que juntas suman el 70% de la oportunidad de su tipo (regla de Pareto),
// dentro del filtro de zona o distrito. Turquesa = nodo Pangea, lavanda = plano Fiberlux, rojo = plano rezagado.
// Se dibujan como capas del mapa (rápido con cientos de puntos); el halo late animando su radio.
const Alertas = (() => {
  const TIPOS = {
    pangea: { color: "#2DD4BF", rot: "Nodo Pangea" },
    fiber: { color: "#C4B5FD", rot: "Plano Fiberlux" },
    rezagados: { color: "#F87171", rot: "Plano rezagado" },
  };
  const PARETO = 0.7;
  const TOP_FIBER = 20;  // en Fiberlux el 70% necesita cientos de planos: laten solo los más grandes
  let visible = true, cuentas = {};
  const ocultos = new Set();  // tipos apagados desde la leyenda

  function pareto(tipo) {
    const zs = Oport.topDe(tipo, 100000);  // ya viene ordenado y dentro del filtro
    const total = zs.reduce((t, x) => t + (x.valor || 0), 0);
    let acum = 0;
    const sel = [];
    for (const x of zs) {
      if (acum >= PARETO * total || !x.valor) break;
      sel.push(x);
      acum += x.valor;
    }
    cuentas[tipo] = { n: sel.length, de: zs.length };
    return sel;
  }

  function datosCapa() {
    const feats = [];
    Object.keys(TIPOS).forEach((tipo, ti) => {
      const sel = pareto(tipo);  // se cuenta igual, aunque el tipo esté apagado
      if (ocultos.has(tipo)) return;
      const ver = tipo === "fiber" ? sel.slice(0, TOP_FIBER) : sel;
      const max = Math.max(1, ...ver.map((x) => x.valor));
      ver.forEach(({ z, valor }) => feats.push({ type: "Feature",
        properties: { tipo, ti, id: z.id, nombre: z.nombre || z.id, valor, peso: Math.sqrt(valor / max) },
        geometry: { type: "Point", coordinates: [z.lon, z.lat] } }));
    });
    // primero los chicos: los grandes quedan encima
    feats.sort((a, b) => a.properties.peso - b.properties.peso);
    return { type: "FeatureCollection", features: feats };
  }

  function dibujar() {
    if (!mapa.getSource("alertas")) return;
    mapa.getSource("alertas").setData(datosCapa());
    if (typeof leyenda === "function") leyenda();
  }

  function capas() {
    const color = ["match", ["get", "tipo"], "pangea", TIPOS.pangea.color, "fiber", TIPOS.fiber.color, TIPOS.rezagados.color];
    // el zoom tiene que ir al inicio de la expresión: radio = base del zoom × factor de la zona
    const radio = (factor) => ["interpolate", ["linear"], ["zoom"], 9, ["*", 3, factor], 12, ["*", 6, factor], 15, ["*", 10, factor]];
    mapa.addSource("alertas", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    mapa.addLayer({ id: "alertas-halo", type: "circle", source: "alertas", paint: {
      "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": color, "circle-stroke-width": 1.6,
      "circle-radius": radio(["+", 1, ["get", "peso"]]), "circle-stroke-opacity": 0.8 } });
    mapa.addLayer({ id: "alertas-nucleo", type: "circle", source: "alertas", paint: {
      "circle-color": color, "circle-radius": radio(["+", 0.45, ["*", 0.75, ["get", "peso"]]]),
      "circle-stroke-color": "#0d0c22", "circle-stroke-width": 1, "circle-blur": 0.15 } });
    // latido: el halo crece y se desvanece en ciclos de 2.4 s
    let ultimo = 0;
    const latir = (t) => {
      if (visible && t - ultimo > 50 && mapa.getLayer("alertas-halo")) {  // unos 20 cuadros por segundo
        ultimo = t;
        const f = (t % 2400) / 2400;
        mapa.setPaintProperty("alertas-halo", "circle-radius", radio(["*", ["+", 1, ["get", "peso"]], 0.6 + 1.6 * f]));
        mapa.setPaintProperty("alertas-halo", "circle-stroke-opacity", 0.85 * (1 - f));
      }
      requestAnimationFrame(latir);
    };
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(latir);

    const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 10 });
    mapa.on("mouseenter", "alertas-nucleo", (e) => {
      const p = e.features[0].properties;
      const t = TIPOS[p.tipo];
      const cifra = p.tipo === "rezagados" ? `le faltan <b>${p.valor}</b> altas al mes frente a sus pares`
        : `<b>${entero(p.valor)}</b> hogares con red y sin venta`;
      popup.setLngLat(e.lngLat).setHTML(`<span style="color:${t.color};font-weight:600;font-size:11px">${t.rot}</span><br><b>${esc(p.nombre)}</b><br>${cifra}<br><span style="color:#9a98c3">Clic para ir</span>`).addTo(mapa);
      mapa.getCanvas().style.cursor = "pointer";
    });
    mapa.on("mouseleave", "alertas-nucleo", () => { popup.remove(); mapa.getCanvas().style.cursor = ""; });
    mapa.on("click", "alertas-nucleo", (e) => {
      const p = e.features[0].properties;
      const z = datos.zonas[p.tipo].find((x) => x.id === p.id);
      if (z) { popup.remove(); Oport.irA(p.tipo, z); }
    });
  }

  function mostrar(on) {
    visible = on;
    ["alertas-halo", "alertas-nucleo"].forEach((id) => mapa.getLayer(id) && mapa.setLayoutProperty(id, "visibility", on ? "visible" : "none"));
  }

  // prender o apagar un tipo de círculo (Pangea, Fiberlux, rezagados) sin tocar los otros
  function alternar(tipo, on) {
    if (on) ocultos.delete(tipo); else ocultos.add(tipo);
    dibujar();
  }
  const prendido = (tipo) => !ocultos.has(tipo);

  const resumen = () => cuentas;
  return { capas, dibujar, mostrar, resumen, alternar, prendido, TIPOS, TOP_FIBER };
})();
