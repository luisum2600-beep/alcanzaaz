// Panel derecho en tres niveles: 1) distrito (macro), 2) zona elegida, 3) plano y lo que se tocó.
// Usa las fichas de ficha.js y las globales mapa y datos.
const RED_ETIQUETA = {
  "Fiberlux": ["Solo Fiberlux", "#C4B5FD"],
  "Pangea": ["Solo Pangea", "#2DD4BF"],
  "Fiberlux y Pangea": ["Compartido: Fiberlux y Pangea", "#38BDF8"],
};

const Panel = (() => {
  const caja = (id) => document.getElementById(id);
  const mostrar = () => caja("ficha").classList.remove("oculta");

  let ultimoDistrito = null;
  function refrescar() {
    if (!ultimoDistrito || !caja("ficha-distrito").innerHTML.includes("1 · Distrito")) return;
    const f = datos.distritos.features.find((x) => x.properties.ubigeo === ultimoDistrito);
    if (f) caja("ficha-distrito").innerHTML = `<div class="f-etiqueta">1 · Distrito</div>` + fichaDistritoCompacta(f.properties);
  }

  function distrito(p) {
    ultimoDistrito = p.ubigeo;
    caja("ficha-distrito").innerHTML = `<div class="f-etiqueta">1 · Distrito</div>` + fichaDistritoCompacta(p);
    mapa.setFilter("distritos-sel", ["==", ["get", "ubigeo"], p.ubigeo]);
    mostrar();
  }

  function zona(html) {
    caja("ficha-zona").innerHTML = html ? `<div class="f-etiqueta">2 · Zona elegida</div>` + html : "";
    if (html) mostrar();
  }

  function detalle(html) {
    caja("ficha-detalle").innerHTML = html ? `<div class="f-etiqueta">3 · Lo que tocaste</div>` + html : "";
    if (html) mostrar();
  }

  function bandera(red) {
    const [texto, color] = RED_ETIQUETA[red] || ["Fuera de nuestra red", "#6B7280"];
    return `<span class="bandera" style="border-color:${color};color:${color}">${texto}</span>`;
  }

  function limpiar() {
    ["ficha-distrito", "ficha-zona", "ficha-detalle"].forEach((id) => { caja(id).innerHTML = ""; });
    caja("ficha").classList.add("oculta");
    mapa.setFilter("distritos-sel", ["==", ["get", "ubigeo"], ""]);
    mapa.setFilter("fiber-sel", ["==", ["get", "plano"], ""]);
    mapa.setFilter("pangea-sel", ["==", ["get", "codigo"], ""]);
  }

  return { distrito, zona, detalle, bandera, limpiar, refrescar };
})();

function cajaDe(geometria) {
  const xs = [], ys = [];
  const recorrer = (c) => (typeof c[0] === "number" ? (xs.push(c[0]), ys.push(c[1])) : c.forEach(recorrer));
  recorrer(geometria.coordinates);
  return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
}

// distrito que contiene un punto, con los polígonos ya cargados (funciona aunque la capa de distritos esté apagada)
function dentroDeAnillo(x, y, anillo) {
  let dentro = false;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xi, yi] = anillo[i], [xj, yj] = anillo[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

function distritoEn(lngLat) {
  const { lng, lat } = lngLat;
  return datos.distritos.features.find((f) => {
    const polis = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    return polis.some((pol) => dentroDeAnillo(lng, lat, pol[0]) && !pol.slice(1).some((h) => dentroDeAnillo(lng, lat, h)));
  });
}
