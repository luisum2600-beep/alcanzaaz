// Ventas anuladas: una burbuja por plano (la base de ventas no trae coordenada; va en el centro del plano).
// No cuentan en ninguna cifra del mapa: solo se dibujan para ver dónde se anula. Siguen los filtros de meses (mes de
// venta), canales, supervisor y vendedor; el estado del cliente no aplica (todas están anuladas).
const Anuladas = (() => {
  const COLOR = "#F472B6";
  let total = 0, sinPlano = 0;

  function datosCapa() {
    const A = datos.anuladas;
    const pasa = (f) => estado.meses.has(f[2]) && estado.canales.has(f[1]) && pasaPersona(f[3], f[4]);
    const n = A.planos.map(() => 0), ef = A.planos.map(() => 0), mot = A.planos.map(() => ({}));
    total = 0; sinPlano = 0;
    A.filas.forEach((f) => {
      if (!pasa(f)) return;
      total += 1;
      if (f[0] < 0) { sinPlano += 1; return; }
      n[f[0]] += 1;
      mot[f[0]][f[5]] = (mot[f[0]][f[5]] || 0) + 1;
    });
    A.efectivas.forEach((f) => { if (f[0] >= 0 && pasa(f)) ef[f[0]] += 1; });
    const feats = [];
    A.planos.forEach(([plano, lon, lat, red], i) => {
      if (!n[i]) return;
      feats.push({ type: "Feature", geometry: { type: "Point", coordinates: [lon, lat] },
        properties: { plano, red: red ? "Pangea" : "Fiberlux", n: n[i], ef: ef[i], tasa: n[i] / (n[i] + ef[i]),
          motivos: JSON.stringify(Object.entries(mot[i]).sort((a, b) => b[1] - a[1]).map(([k, v]) => [A.motivos[k], v])) } });
    });
    feats.sort((a, b) => b.properties.n - a.properties.n);  // las grandes abajo, las chicas encima
    return { type: "FeatureCollection", features: feats };
  }

  function dibujar() {
    if (mapa && mapa.getSource("anuladas")) mapa.getSource("anuladas").setData(datosCapa());
  }

  function capas() {
    mapa.addSource("anuladas", { type: "geojson", data: datosCapa() });
    mapa.addLayer({ id: "anuladas-circ", type: "circle", source: "anuladas", layout: { visibility: "none" }, paint: {
      "circle-color": COLOR, "circle-opacity": 0.55, "circle-stroke-color": COLOR, "circle-stroke-width": 1.2,
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, ["+", 2, ["*", 1.6, ["sqrt", ["get", "n"]]]],
        15, ["+", 5, ["*", 4, ["sqrt", ["get", "n"]]]]] } });
    const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 8 });
    mapa.on("mouseenter", "anuladas-circ", (e) => {
      const p = e.features[0].properties;
      const mot = JSON.parse(p.motivos).map(([m, v]) => `${esc(m)}: ${entero(v)}`).join("<br>");
      popup.setLngLat(e.lngLat).setHTML(`<span style="color:${COLOR};font-weight:600;font-size:11px">Ventas anuladas · plano ${p.red}</span><br>
        <b>${esc(p.plano)}</b><br><b>${entero(p.n)}</b> anuladas y ${entero(p.ef)} altas efectivas en ${periodo()}<br>
        Tasa de anulación: <b>${(100 * p.tasa).toFixed(0)}%</b><br><span style="color:#9a98c3">Motivo:</span><br>${mot}<br>
        <span style="color:#9a98c3">Ubicada en el centro del plano: la base de ventas no trae la dirección.</span>`).addTo(mapa);
      mapa.getCanvas().style.cursor = "pointer";
    });
    mapa.on("mouseleave", "anuladas-circ", () => { popup.remove(); mapa.getCanvas().style.cursor = ""; });
  }

  const resumen = () => ({ total, sinPlano });
  return { capas, dibujar, resumen, COLOR };
})();
