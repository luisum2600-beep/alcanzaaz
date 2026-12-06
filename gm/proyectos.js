// Proyectos inmobiliarios en venta (Crédito Mivivienda): edificios en planos o en construcción, para llegar antes de
// la entrega. Color por si caen en nuestra red (dentro, cerca a menos de 300 m, fuera). Solo van los que se ubicaron
// por su dirección dentro de su distrito: no se inventa un punto.
const Proyectos = (() => {
  const COLOR = { dentro: "#4ADE80", cerca: "#FBBF24", fuera: "#A5A3C8" };
  const ROT = { dentro: "Dentro de nuestra red", cerca: "A menos de 300 m de la red", fuera: "Fuera de la red" };
  const PRECISION = { exacta: "ubicado por su dirección", calle: "ubicado en su calle (sin número exacto)" };

  const lista = () => (datos.proyectos ? datos.proyectos.proyectos : []);

  function capas() {
    mapa.addSource("proyectos", { type: "geojson", data: { type: "FeatureCollection", features: lista().map((p, i) => ({ type: "Feature", id: i,
      geometry: { type: "Point", coordinates: [p.lon, p.lat] }, properties: { i, red: p.en_red, u: p.unidades } })) } });
    mapa.addLayer({ id: "proyectos-circ", type: "circle", source: "proyectos", layout: { visibility: "none" }, paint: {
      "circle-color": ["match", ["get", "red"], "dentro", COLOR.dentro, "cerca", COLOR.cerca, COLOR.fuera],
      "circle-opacity": 0.9, "circle-stroke-color": "#FFFFFF", "circle-stroke-width": 1.5,
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, ["+", 3, ["*", 0.3, ["sqrt", ["get", "u"]]]], 16, ["+", 7, ["*", 1, ["sqrt", ["get", "u"]]]]] } });
    const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 8 });
    mapa.on("mousemove", "proyectos-circ", (e) => {
      const p = lista()[e.features[0].properties.i];
      popup.setLngLat(e.lngLat).setHTML(`<span style="color:${COLOR[p.en_red]};font-weight:600;font-size:11px">Proyecto en venta · ${ROT[p.en_red].toLowerCase()}</span><br>
        <b>${esc(p.proyecto)}</b><br>${entero(p.unidades)} viviendas disponibles<br><span style="color:#9a98c3">Clic para ver la ficha</span>`).addTo(mapa);
      mapa.getCanvas().style.cursor = "pointer";
    });
    mapa.on("mouseleave", "proyectos-circ", () => { popup.remove(); mapa.getCanvas().style.cursor = ""; });
    mapa.on("click", "proyectos-circ", (e) => Panel.detalle(ficha(lista()[e.features[0].properties.i])));
  }

  const soles = (v) => (v ? `S/ ${entero(v)}` : "");

  function ficha(p) {
    const precio = p.precio_min && p.precio_max && p.precio_min !== p.precio_max ? `${soles(p.precio_min)} a ${soles(p.precio_max)}` : soles(p.precio_min || p.precio_max) || "sin dato";
    return `<div class="manzana-sec">
      <div class="f-titulo"><span class="chip-nivel" style="background:${COLOR[p.en_red]}"></span>${esc(p.proyecto)}</div>
      <div class="f-sub">Proyecto en venta (Crédito Mivivienda) · ${esc(p.promotor)} · ${esc(p.direccion)}, ${esc(p.distrito)}</div>
      <div class="f-grid">${dato(entero(p.unidades), "viviendas disponibles")}${dato(ROT[p.en_red], "nuestra red")}${dato(precio, "precio por vivienda")}</div>
      <div class="nota">Ubicación: ${PRECISION[p.precision]}${p.dist_red_m != null ? `; la red más cercana está a ${entero(p.dist_red_m)} m` : ""}.
        ${p.web ? `Web del proyecto: ${esc(p.web)}.` : ""} Fuente: ${esc(datos.proyectos.fuente)}. Solo proyectos con Crédito Mivivienda: no incluye todos los edificios en construcción.</div>
    </div>`;
  }

  function leyenda() {
    const ps = lista();
    const n = (k) => ps.filter((p) => p.en_red === k);
    return `<h3>Proyectos en venta (Mivivienda)</h3>`
      + ["dentro", "cerca", "fuera"].filter((k) => n(k).length).map((k) => `<div class="fila"><span class="caja" style="background:${COLOR[k]};border-radius:50%;width:10px;border:1px solid #fff"></span>${ROT[k]}: ${entero(n(k).length)} proyectos, ${entero(n(k).reduce((x, p) => x + p.unidades, 0))} viviendas</div>`).join("")
      + `<div class="fila" style="color:#9a98c3"><span>Edificios en planos o en construcción en nuestras plazas. Más grande = más viviendas disponibles. Solo proyectos con Crédito Mivivienda.</span></div>`;
  }

  return { capas, leyenda, COLOR };
})();
