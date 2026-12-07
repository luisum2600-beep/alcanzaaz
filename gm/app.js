// Mapa de Zaaz · centro de comando comercial (Lima, Callao y provincias). Uso interno y local.
// fichaDistrito, fichaFiber, fichaPangea, MARCA, CANAL_COLOR, pct y entero vienen de ficha.js (globales)
const RAMPA = ["#2E2A62", "#4B4598", "#7D77C7", "#C9A94A", "#F8C32C"];
const NSE_COLOR = { "Alto": "#F8C32C", "Medio alto": "#F59E0B", "Medio": "#A78BFA", "Medio bajo": "#6D5FD3", "Bajo": "#3B3486" };
const CANALES_ROT = ["Campo", "Call center", "CCI", "Verticales", "Dealer", "ATC", "Otros"];
const PUNTO_COLOR = ["#C4B5FD", "#38BDF8", "#F8C32C", "#F472B6", "#4ADE80", "#FB923C", "#A3A3A3"];  // claros, para el fondo oscuro
const COLOR_PUNTOS = {
  uno: { rot: "Un solo color", leyenda: [["#FFFFFF", "alta activada"]] },
  canal: { rot: "Por canal", leyenda: CANALES_ROT.map((n, i) => [PUNTO_COLOR[i], n]) },
  estado: { rot: "Por estado hoy", leyenda: [["#4ADE80", "Activo"], ["#FBBF24", "Cortado"], ["#F87171", "Retirado"], ["#60A5FA", "Por instalar"], ["#6B7280", "Sin dato"]] },
  m3: { rot: "Por permanencia al mes 3", leyenda: [["#4ADE80", "siguió activo al mes 3"], ["#F87171", "no siguió al mes 3"], ["#6B7280", "aún no llega al mes 3"]] },
};
const PALETA_RED = ["#F87171", "#60A5FA", "#FBBF24", "#34D399", "#A78BFA", "#F472B6", "#22D3EE", "#FB923C"];
const ESTADOS_ROT = ["Activo", "Cortado", "Retirado", "Por instalar", "Sin dato"];
const MESES_ROT = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre"];
const PINTAR = {
  op_hogares: { rot: "Hogares con red y sin venta en 2026", fmt: (v) => entero(v),
    nota: "Hogares donde podemos instalar (Fiberlux o Pangea), de NSE medio o más, menos las altas de 2026 de cada manzana. Estimado con datos del INEI." },
  ninguno: { rot: "Sin relleno (solo contorno)" },
  lider: { rot: "Líder del distrito (OSIPTEL)", tipo: "categoria" },
  share: { rot: "Share Zaaz", fmt: (v) => pct(v, 1) },
  altas_sel: { rot: "Altas en el período elegido", fmt: (v) => entero(v) },
  pen_f: { rot: "Penetración Fiberlux: hogares pasados que ya son clientes", fmt: (v) => pct(v, 1) },
  red: { rot: "% de hogares con nuestra red", fmt: (v) => pct(v) },
  nse: { rot: "NSE alto y medio alto donde vendemos", fmt: (v) => pct(v) },
  arpu: { rot: "ARPU del primer mes", fmt: (v) => "S/ " + v.toFixed(1) },
  pangea: { rot: "% de altas Pangea", fmt: (v) => pct(v) },
  migrables: { rot: "Clientes de otros sin fibra, dentro de nuestra red (estimado)", fmt: (v) => entero(v),
    nota: "Conexiones de otros operadores que aún no son fibra (cable coaxial, inalámbrico, satelital; OSIPTEL) por el % de hogares del distrito con nuestra red. Clientes que se pueden migrar a fibra." },
  no_fibra: { rot: "% de conexiones del distrito que aún no son fibra (OSIPTEL)", fmt: (v) => pct(v) },
};
// métricas que solo existen donde tenemos red: en un distrito sin planos Fiberlux ni Pangea no son 0, son "sin red"
const DE_LA_RED = new Set(["op_hogares", "pen_f", "migrables"]);
const SIN_RED = ["all", ["<=", ["coalesce", ["get", "hp_f"], 0], 0], ["<=", ["coalesce", ["get", "hp_p"], 0], 0]];
const sinRedJs = (p) => !(Number(p.hp_f) > 0) && !(Number(p.hp_p) > 0);
const CAPAS = [
  { id: "alerta_pangea", rot: "Alertas: nodos Pangea (pulsantes)", color: "#2DD4BF", on: true, capas: [] },
  { id: "alerta_fiber", rot: "Alertas: 20 planos Fiberlux con más oportunidad (pulsantes)", color: "#C4B5FD", on: true, capas: [] },
  { id: "alerta_rezagados", rot: "Alertas: planos rezagados (pulsantes)", color: "#F87171", on: false, capas: [] },
  { id: "satelite", rot: "Fondo satelital (Esri)", color: "#4ADE80", on: false, capas: ["satelite"] },
  { id: "edificios", rot: "Edificios 3D (OpenStreetMap, al acercar)", color: "#E5E7EB", on: false, capas: ["edificios-3d"] },
  { id: "manzanas", rot: "Manzanas: dónde vender (al acercar)", color: "#F8C32C", on: false, capas: ["manzanas-fill", "manzanas-borde"] },
  { id: "manzanas_fuera", rot: "Manzanas fuera de nuestra red (gris, al acercar)", color: "#8A88B5", on: false, capas: ["fuera-fill", "fuera-borde"] },
  { id: "distritos", rot: "Distritos", color: "#7D77C7", on: true, capas: ["distritos-fill", "distritos-line"] },
  { id: "fiber", rot: "Red Fiberlux", color: "#C4B5FD", on: true, capas: ["fiber-fill", "fiber-line", "fiber-mancha-fill", "fiber-mancha-line", "fiber-mancha-fill-lejos"] },
  { id: "pangea", rot: "Red Pangea", color: "#2DD4BF", on: true, capas: ["pangea-fill", "pangea-line", "pangea-mancha-fill", "pangea-mancha-line", "pangea-mancha-fill-lejos"] },
  { id: "rezagados", rot: "Planos rezagados (claramente debajo)", color: "#FF6B6B", on: false, capas: ["rezagados-fill", "rezagados-line"] },
  { id: "altaspts", rot: "Altas (un punto por cliente)", color: "#F8C32C", on: false, capas: ["altas-puntos"] },
  { id: "rutas", rot: "Rutas de un día por vendedor (piloto, al acercar)", color: "#F8C32C", on: false, capas: ["rutas-fill", "rutas-line", "rutas-line-baja", "rutas-arranque"] },
  { id: "edif_atacar", rot: "Edificios por atacar (Verticales, ya con nuestra red)", color: "#F8C32C", on: false, capas: ["edificios-circ"] },
  { id: "proyectos", rot: "Proyectos en venta (Mivivienda): edificios por entregar", color: "#4ADE80", on: false, capas: ["proyectos-circ"] },
  { id: "anuladas", rot: "Ventas anuladas (por plano, no suman en las cifras)", color: "#F472B6", on: false, capas: ["anuladas-circ"] },
  { id: "altashex", rot: "Altas agrupadas por zona (hexágonos 3D)", color: "#C9A94A", on: false, capas: ["altas-hex"] },
  { id: "nse", rot: "NSE por hexágono (INEI)", color: "#A78BFA", on: false, capas: ["nse-fill"] },
  { id: "mercados", rot: "Mercados y supermercados (OSM)", color: "#4ADE80", on: false, capas: ["mercados"] },
  { id: "polos", rot: "Polos comerciales", color: "#38BDF8", on: false, capas: ["polos-line"] },
];
const estado = { meses: new Set([9]), canales: new Set([0, 1, 2, 3, 4, 5, 6]), estados: new Set([0, 1, 2, 3, 4]), vendedores: null, supervisores: null, redes: new Set([0, 1]), pintar: "op_hogares", puntos: "uno", capas: {} };
let datos = {};
let mapa;

// "no-cache": el navegador pregunta si el archivo cambió (si no, usa su copia); así un dato rehecho se ve al recargar
const cargar = (f) => (f === "rutas.json" ? Promise.resolve({"supuesto_hogares_por_dia": 0, "horas_dia": 0, "radio_m": 0, "bloques": []}) : Paquete.dato(f));

async function iniciar() {
  // manzanas, planos Fiberlux y planos Pangea van como teselas vectoriales (teselas.py): el navegador baja solo lo que se ve
  const archivos = ["resumen.json", "distritos.geojson", "altas.json", "nse_hex.geojson", "mercados.geojson", "polos.geojson", "zonas.json", "zonas_contornos.geojson", "lima_contorno.geojson", "ventas.json", "anuladas.json", "rutas.json", "edificios.json", "proyectos.json"];
  const [resumen, distritos, altas, nse, mercados, polos, zonas, contornos, limaContorno, ventas, anuladas, rutas, edificios, proyectos] = await Promise.all(archivos.map(cargar));
  datos = { resumen, distritos, altas, nse, mercados, polos, zonas, contornos, limaContorno, ventas, anuladas, rutas, edificios, proyectos };
  pintarKpis();
  armarControles();
  Buscador.iniciar();
  mapa = new maplibregl.Map({
    container: "mapa", style: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
    center: [-77.03, -12.06], zoom: 10.4, pitch: 0, bearing: 0,  // vista desde arriba, con el norte arriba (pedido de Luis, 30.11) attributionControl: { compact: true },
    fadeDuration: 0, maxTileCacheSize: 800,  // sin desvanecido al aparecer cada pedazo; más pedazos guardados en memoria
  });
  mapa.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
  mapa.on("load", () => {
    agregarCapas();
    mapa.addLayer({ id: "manzana-sel", type: "line", source: "manzana-sel", paint: { "line-color": "#FFFFFF", "line-width": 3 } });
    actualizarAltas();
    document.getElementById("f-pintar").value = estado.pintar;
    actualizarPintar();
    pintarPuntos();
    CAPAS.forEach((c) => visibilidad(c, c.on));
    bordesEncima();
    eventos();
    leyenda();
    Oport.iniciar();
    Alertas.capas();
    Anuladas.capas();
    Rutas.capas();
    Edificios.capas();
    Proyectos.capas();
    visibilidad(CAPAS.find((c) => c.id === "rutas"), estado.capas.rutas);
    visibilidad(CAPAS.find((c) => c.id === "anuladas"), estado.capas.anuladas);
    visibilidad(CAPAS.find((c) => c.id === "edif_atacar"), estado.capas.edif_atacar);
    visibilidad(CAPAS.find((c) => c.id === "proyectos"), estado.capas.proyectos);
    bordesEncima();
    ["alertas-halo", "alertas-nucleo"].forEach((id) => mapa.moveLayer(id, "velo"));
    Alertas.dibujar();
    pintarKpis(...ultimoKpi);  // los hallazgos usan el ranking y las alertas
    mapa.on("zoomend", leyenda);
  });
}

let ultimoKpi = [];
// zonas del selector: "__lima" = Lima y Callao, "__prov" = todas las provincias, o una zona o provincia
function zonaPasa(p, zona) {
  if (zona === "__lima") return p.lima;
  if (zona === "__prov") return !p.lima;
  return p.zona === zona;
}
const rotZona = (z) => (z === "__lima" ? "Lima y Callao" : z === "__prov" ? "Provincias" : z);

// oportunidad: por manzana donde hay plano estratificado del INEI (Lima, Callao y las ciudades de provincia del
// libro de grandes ciudades); por plano (hogares pasados sin cliente, base de planos) en el resto
const conManzanas = (p) => (Number(p.op_manzanas) || 0) + (Number(p.trabajadas) || 0) > 0;
function kpiOportunidad(lista) {
  const conM = lista.filter(conManzanas), sinM = lista.filter((p) => !conManzanas(p));
  const suma = (xs, c) => xs.reduce((x, p) => x + (Number(p[c]) || 0), 0);
  const hpSin = suma(sinM, "hp_sin_cliente");
  if (!conM.length) return [entero(hpSin), "hogares pasados que aún no son clientes (base de planos)", "sin manzanas del INEI con NSE: se mide por plano"];
  return [entero(suma(conM, "op_hogares")), "hogares con red y sin venta en 2026 (NSE medio o más)",
    hpSin ? `más ${entero(hpSin)} hogares pasados sin cliente donde no hay manzanas INEI` : `unos ${entero(suma(conM, "op_sin_internet"))} sin internet fijo (estimado)`];
}

function pintarKpis(ps, nombre) {
  ultimoKpi = [ps, nombre];
  const r = datos.resumen;
  const lista = ps || datos.distritos.features.map((x) => x.properties);
  const suma = (c) => lista.reduce((x, p) => x + (Number(p[c]) || 0), 0);
  const altas = suma("altas_sel");
  const pg = lista.reduce((x, p) => x + (p.pangea_sel || 0) * (p.altas_sel || 0), 0);
  const serie = lista.reduce((x, p) => { json(p.serie_sel || []).forEach((v, i) => { x[i] += v; }); return x; }, new Array(MESES_ROT.length).fill(0));
  const conVenta = `${lista.filter((p) => (p.altas_sel || 0) > 0).length} de ${lista.length}`;
  const an = ps ? null : anulacion();
  const k = [
    [entero(altas), `altas efectivas en ${periodo()}`, variacionMes(serie)],
    lista.some((p) => p.lima) ? [altas ? pct(pg / altas) : "sin altas", "de esas altas, en red Pangea", "Pangea se vende desde agosto"]
      : [altas ? pct(lista.reduce((x, p) => x + (json(p.mix_sel || [0])[0] || 0) * (p.mix_altas || 0), 0) / (lista.reduce((x, p) => x + (p.mix_altas || 0), 0) || 1)) : "sin altas", "de esas altas, por Campo", "en provincias no hay red Pangea"],
    ps ? [entero(suma("hogares")), "hogares (Censo 2025)", ""]
      : [entero(r.fiber_activos + r.pangea_activos), "clientes activos en la red", `Fiberlux ${entero(r.fiber_activos)} · Pangea ${entero(r.pangea_activos)}`],
    ((pn) => [pn.f === null ? "sin dato" : pct(pn.f, 1), "penetración Fiberlux: hogares pasados que ya son clientes",
      `Pangea ${pn.p === null ? "sin red" : pct(pn.p, 1) + " (estimada)"}${ps ? "" : `; ${entero(r.fiber_activos + r.pangea_activos - pn.act)} clientes sin plano asignado`}`])(penetracionDe(lista)),
    kpiOportunidad(lista),
    ps ? [Oport.rezagadosEn(), "planos Fiberlux rezagados", ""] : [pct(an.tasa), "de lo vendido se anuló", `${entero(an.an)} anuladas, no suman en las cifras`],
  ];
  document.getElementById("kpis").innerHTML = (ps ? `<div class="kpi-filtro">Indicadores de ${esc(nombre)}</div>` : "")
    + k.map(([v, txt, sub]) => `<div class="kpi"><div class="v">${v}</div><div class="r">${txt}</div>${sub ? `<div class="s">${sub}</div>` : ""}</div>`).join("");
  pintarHallazgos(lista, ps ? nombre : "todas las plazas", { altas, pg, serie, an });
}

// diagnóstico cuando se elige supervisor o vendedor: productividad, adónde va, en cuántos distritos vende, calidad
function diagnosticoPersona() {
  if (!estado.vendedores && !estado.supervisores) return [];
  const V = datos.ventas, A = datos.altas;
  const quien = estado.vendedores && estado.vendedores.size === 1 ? V.vendedores[[...estado.vendedores][0]]
    : estado.supervisores && estado.supervisores.size === 1 && !estado.vendedores ? `el equipo de ${V.supervisores[[...estado.supervisores][0]]}` : "lo elegido";
  const ventas = V.filas.filter(([d, c, e, m, v, s]) => estado.meses.has(m) && estado.canales.has(c) && pasaPersona(v, s));
  const out = [];
  if (!ventas.length) return [`<b>${esc(quien)}</b>: sin altas efectivas en ${periodo()} con estos filtros.`];
  const vend = new Set(ventas.map((r) => r[4])).size;
  const porDia = ventas.length / Math.max(vend, 1) / (26 * estado.meses.size);
  out.push(`<b>${esc(quien)}</b>: ${entero(ventas.length)} altas efectivas en ${periodo()}${vend > 1 ? ` con ${vend} vendedores` : ""}; <b>${porDia.toFixed(2)}</b> por vendedor por día hábil (1 cada ${(1 / porDia).toFixed(1)} días).`);
  const porDist = {};
  ventas.forEach((r) => { porDist[r[0]] = (porDist[r[0]] || 0) + 1; });
  const dist = Object.values(porDist).sort((x, y) => y - x);
  out.push(`Vende en <b>${dist.length}</b> distritos; el principal concentra el ${pct(dist[0] / ventas.length)} de su venta.`);
  const ip = A.campos.indexOf("prioritaria");
  const act = A.filas.filter((f) => estado.meses.has(f[2]) && estado.canales.has(f[3]) && pasaPersona(f[8], f[9]));
  const campoTotal = A.filas.filter((f) => f[3] === 0 && estado.meses.has(f[2]));
  const enZona = (xs) => xs.filter((f) => f[ip] === 1).length / (xs.length || 1);
  if (ip >= 0 && act.length) out.push(`El <b>${pct(enZona(act))}</b> de sus activaciones cae en zonas prioritarias (todo Campo: ${pct(enZona(campoTotal))}).`);
  const conM3 = A.filas.filter((f) => pasaPersona(f[8], f[9]) && estado.canales.has(f[3]) && (f[5] === 0 || f[5] === 1));
  const campoM3 = A.filas.filter((f) => f[3] === 0 && (f[5] === 0 || f[5] === 1));
  const m3 = (xs) => xs.filter((f) => f[5] === 1).length / (xs.length || 1);
  if (conM3.length >= 10) out.push(`Siguen activos al mes 3 el <b>${pct(m3(conM3))}</b> de sus clientes (camadas de enero a julio; todo Campo: ${pct(m3(campoM3))}).`);
  if (estado.vendedores && estado.vendedores.size === 1 && V.ingreso_de) {
    const ing = V.ingreso_de[[...estado.vendedores][0]];
    if (ing) {
      const [y, m] = ing.split("-").map(Number);
      const meses = (2026 - y) * 12 + (10 - m);
      out.push(`Ingresó en ${MESES_ROT[m - 1] ? MESES_ROT[m - 1].toLowerCase() : ing} de ${y}: <b>${meses}</b> meses de antigüedad a octubre (los de 6 meses o más venden 12.4 al mes; los nuevos, 5 a 8).`);
    }
  }
  return out;
}

// "Lo que dice el mapa": las conclusiones en frases cortas, calculadas con los mismos filtros que las cifras
function pintarHallazgos(lista, nombre, { altas, pg, serie, an }) {
  const caja = document.getElementById("hallazgos");
  if (!caja || typeof Oport === "undefined" || !datos.zonas) return;
  const h = diagnosticoPersona();
  const vs = variacionMes(serie);
  h.push(`<b>${entero(altas)}</b> altas efectivas en ${periodo()}${vs ? ` (${vs})` : ""}${lista.some((p) => p.lima) ? `; <b>${altas ? pct(pg / altas) : "0%"}</b> en red Pangea, que se vende desde agosto` : ""}.`);
  // Pareto de distritos
  const orden = [...lista].filter((p) => p.altas_sel > 0).sort((x, y) => y.altas_sel - x.altas_sel);
  let acum = 0;
  const top = [];
  for (const p of orden) { if (acum >= 0.7 * altas) break; acum += p.altas_sel; top.push(p.nombre); }
  if (lista.length > 3 && top.length) {
    h.push(`El 70% de la venta sale de <b>${top.length} de ${lista.length}</b> distritos: ${top.slice(0, 3).join(", ")}${top.length > 3 ? " y otros" : ""}.`);
  }
  if (lista.length < 50) {
    const tot = penetracionDe(lista);
    const partes = [];
    if (tot.f !== null) partes.push(`en Fiberlux <b>${pct(tot.f, 1)}</b> de los hogares pasados ya son clientes (${entero(tot.act_f)} de ${entero(tot.hp_f)})`);
    if (tot.p !== null) partes.push(`en Pangea <b>${pct(tot.p, 1)}</b> (${entero(tot.act_p)} de unos ${entero(tot.hp_p)} hogares estimados; se vende desde agosto)`);
    if (partes.length) h.push(`Penetración: ${partes.join("; ")}.`);
  }
  const P = paretoZonas("pangea");
  if (P.de) h.push(`En Pangea, el 70% de los hogares con red y sin venta está en <b>${P.n} de ${P.de}</b> zonas de nodo; la primera es ${esc(Oport.nombreZona(P.primero.z, "pangea"))} (${entero(P.primero.valor)} hogares).`);
  const F = paretoZonas("fiber");
  if (F.de > 3) {
    h.push(F.n / F.de <= 0.3
      ? `En Fiberlux la oportunidad está concentrada: <b>${F.n} de ${F.de}</b> planos juntan el 70%.`
      : `En Fiberlux la oportunidad está repartida: hacen falta <b>${F.n} de ${F.de}</b> planos para juntar el 70%.`);
  }
  // clientes de otros operadores sin fibra (cable coaxial sobre todo): oportunidad de migración
  const mig = lista.reduce((x, p) => x + (Number(p.migrables) || 0), 0);
  const sinFibra = lista.reduce((x, p) => x + (Number(p.con_coax) || 0) + (Number(p.con_otras) || 0), 0);
  if (sinFibra) {
    const topMig = [...lista].filter((p) => p.migrables > 0).sort((x, y) => y.migrables - x.migrables).slice(0, 3).map((p) => p.nombre);
    h.push(`<b>${entero(sinFibra)}</b> clientes de otros operadores aún no tienen fibra (cable coaxial de Claro y Movistar, sobre todo); unos <b>${entero(mig)}</b> están donde llega nuestra red${lista.length > 1 && topMig.length ? `, más en ${topMig.join(", ")}` : ""}: se pueden migrar.`);
  }
  const R = Oport.topDe("rezagados", 100000);
  if (R.length) {
    const faltan = R.reduce((x, z) => x + (z.valor || 0), 0);
    h.push(R.length === 1
      ? `<b>1</b> plano Fiberlux vende claramente menos que sus pares; le faltan unas <b>${faltan.toFixed(1)}</b> altas al mes.`
      : `<b>${R.length}</b> planos Fiberlux venden claramente menos que sus pares; juntos suman unas <b>${entero(faltan)}</b> altas al mes por recuperar.`);
  }
  if (an && an.an) h.push(`Se anuló el <b>${pct(an.tasa)}</b> de lo vendido (${entero(an.an)}); en ${pct(an.sinMotivo / an.an)} de las anuladas no hay motivo registrado.`);
  caja.innerHTML = `<h2>Lo que dice el mapa · ${esc(nombre)}</h2><ul>${h.map((x) => `<li>${x}</li>`).join("")}</ul>`;
}

function chips(id, rotulos, conjunto, alCambiar) {
  const cont = document.getElementById(id);
  cont.innerHTML = "";
  rotulos.forEach((rot, i) => {
    const el = document.createElement("span");
    el.className = "chip" + (conjunto.has(i) ? " activo" : "");
    el.textContent = rot;
    el.onclick = () => {
      conjunto.has(i) ? conjunto.delete(i) : conjunto.add(i);
      el.classList.toggle("activo");
      alCambiar();
    };
    cont.appendChild(el);
  });
}

function armarControles() {
  multiSelect("f-mes", MESES_ROT, estado.meses, "Todos los meses (enero a octubre)", () => { refrescarPersonas(); cambioFiltros(); });
  multiSelect("f-canal", CANALES_ROT, estado.canales, "Todos los canales", () => { refrescarPersonas(); cambioFiltros(); });
  multiSelect("f-estado", ESTADOS_ROT, estado.estados, "Todos los estados", () => { refrescarPersonas(); cambioFiltros(); });
  filtrosPersona();
  aplicarPeriodo();
  pintarKpis();
  const colorPts = document.getElementById("f-puntos");
  colorPts.innerHTML = Object.entries(COLOR_PUNTOS).map(([k, v]) => `<option value="${k}">${v.rot}</option>`).join("");
  colorPts.onchange = () => { estado.puntos = colorPts.value; pintarPuntos(); leyenda(); };
  chips("f-red", ["Fiberlux", "Pangea"], estado.redes, actualizarAltas);
  const pintar = document.getElementById("f-pintar");
  pintar.innerHTML = Object.entries(PINTAR).map(([k, v]) => `<option value="${k}">${v.rot}</option>`).join("");
  pintar.onchange = () => { estado.pintar = pintar.value; actualizarPintar(); leyenda(); };
  document.getElementById("capas").innerHTML = CAPAS.filter((c) => !["manzanas", "manzanas_fuera", "rutas"].includes(c.id)).map((c) =>
    `<label class="capa"><input type="checkbox" data-capa="${c.id}" ${c.on ? "checked" : ""}><span class="muestra" style="background:${c.color}"></span>${c.rot}</label>`).join("");
  document.querySelectorAll("[data-capa]").forEach((el) => {
    el.onchange = () => { visibilidad(CAPAS.find((c) => c.id === el.dataset.capa), el.checked); leyenda(); };
  });
  document.getElementById("f-red-color").onchange = (e) => {
    const red = e.target.value;
    ["fiber", "pangea"].forEach((r) => [`color-${r}`, `color-${r}-borde`].forEach((id) =>
      mapa.setLayoutProperty(id, "visibility", r === red ? "visible" : "none")));
    // mientras se ve la red por colores, las manzanas se apagan para que no se mezclen
    ["manzanas-fill", "manzanas-borde"].forEach((id) => mapa.setLayoutProperty(id, "visibility", red || !estado.capas.manzanas ? "none" : "visible"));
    ["fuera-fill", "fuera-borde"].forEach((id) => mapa.setLayoutProperty(id, "visibility", red || !estado.capas.manzanas_fuera ? "none" : "visible"));
    estado.redColor = red;
    leyenda();
  };
  document.getElementById("cerrar").onclick = () => { Oport.limpiar(); Panel.limpiar(); };
  const selDist = document.getElementById("f-distrito");
  const selZona = document.getElementById("f-zona");
  const ZONAS = ["Lima Norte", "Lima Centro", "Lima Oeste", "Lima Este", "Lima Sur", "Callao"];
  const PROVINCIAS_Z = [...new Set(datos.distritos.features.filter((x) => !x.properties.lima).map((x) => x.properties.zona))].sort((x, y) => x.localeCompare(y, "es"));
  const opcionesDistrito = (zona) => {
    const lista = datos.distritos.features.map((x) => x.properties).filter((p) => !zona || zonaPasa(p, zona))
      .sort((x, y) => (x.lima === y.lima ? x.nombre.localeCompare(y.nombre, "es") : x.lima ? -1 : 1));
    selDist.innerHTML = `<option value="">${zona ? "Todos los de " + rotZona(zona) : "Todos (todas las plazas)"}</option>`
      + lista.map((p) => `<option value="${p.ubigeo}">${esc(p.lima || p.nombre.includes("(") ? p.nombre : `${p.nombre} · ${p.provincia}`)}</option>`).join("");
  };
  opcionesDistrito("");
  selDist.addEventListener("rellenar", () => opcionesDistrito(""));
  selZona.innerHTML = `<option value="">Todas las plazas</option>`
    + `<optgroup label="Lima y Callao"><option value="__lima">Lima y Callao (todo)</option>${ZONAS.map((z) => `<option>${z}</option>`).join("")}</optgroup>`
    + `<optgroup label="Provincias"><option value="__prov">Provincias (todas)</option>${PROVINCIAS_Z.map((z) => `<option>${z}</option>`).join("")}</optgroup>`;
  selZona.onchange = () => {
    const zona = selZona.value;
    opcionesDistrito(zona);
    if (!zona) { Oport.limpiar(); Panel.limpiar(); return; }
    const fs = datos.distritos.features.filter((x) => zonaPasa(x.properties, zona));
    Oport.filtrar(fs.map((x) => x.properties.nombre));
    pintarKpis(fs.map((x) => x.properties), rotZona(zona));
    const geom = { type: "MultiPolygon", coordinates: fs.flatMap((x) => (x.geometry.type === "Polygon" ? [x.geometry.coordinates] : x.geometry.coordinates)) };
    Oport.enfocarDistritos(fs.map((x) => x.properties.ubigeo));
    Panel.limpiar();
    Panel.zona("");
    document.getElementById("ficha-distrito").innerHTML = `<div class="f-etiqueta">1 · Zona</div>` + fichaZonaLima(rotZona(zona), fs.map((x) => x.properties));
    document.getElementById("ficha").classList.remove("oculta");
    mapa.fitBounds(cajaDe(geom), { padding: { top: 60, bottom: 60, left: 60, right: 420 }, pitch: 0, bearing: 0, duration: 500 });
  };
  selDist.onchange = () => {
    if (!selDist.value) {
      if (selZona.value) { selZona.onchange(); return; }
      Oport.limpiar(); Panel.limpiar(); return;
    }
    const d = datos.distritos.features.find((x) => x.properties.ubigeo === selDist.value);
    Oport.filtrar([d.properties.nombre]);
    pintarKpis([d.properties], d.properties.nombre);
    Oport.enfocarDistritos([d.properties.ubigeo]);
    Panel.zona("");
    Panel.detalle("");
    Panel.distrito(d.properties);
    mapa.fitBounds(cajaDe(d.geometry), { padding: { top: 60, bottom: 60, left: 60, right: 420 }, pitch: 0, bearing: 0, duration: 500 });
  };
}

function reiniciarFiltros() {
  document.getElementById("f-zona").value = "";
  document.getElementById("f-distrito").value = "";
  document.getElementById("f-distrito").dispatchEvent(new Event("rellenar"));
  Oport.filtrar(null);
  pintarKpis();
}

// ---------- período y canales elegidos
const CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct"];
function periodo() {
  const m = [...estado.meses].sort((a, b) => a - b);
  if (m.length === 10) return "enero a octubre";
  if (m.length === 1) return MESES_ROT[m[0]].toLowerCase();
  const seguidos = m.every((x, i) => i === 0 || x === m[i - 1] + 1);
  return seguidos ? `${CORTOS[m[0]]} a ${CORTOS[m[m.length - 1]]}` : m.map((x) => CORTOS[x]).join(", ");
}

// altas efectivas de cada distrito (base de ventas) en los meses y canales elegidos
// ¿pasa el vendedor / supervisor elegido? (-1 = sin dato: solo pasa si no hay filtro de personas)
function pasaPersona(v, sup) {
  if (estado.vendedores && !estado.vendedores.has(v)) return false;
  if (estado.supervisores && !estado.supervisores.has(sup)) return false;
  return true;
}

// altas efectivas, mix de canales, ARPU, % Pangea y serie mensual de cada distrito con todos los filtros
// (base de ventas, una fila por alta). El ARPU incluye las ventas a S/ 1.
function aplicarPeriodo() {
  const n = datos.distritos.features.length;
  const altas = new Array(n).fill(0), pg = new Array(n).fill(0), suma = new Array(n).fill(0), conPrecio = new Array(n).fill(0);
  const serie = Array.from({ length: n }, () => new Array(MESES_ROT.length).fill(0));
  const mix = Array.from({ length: n }, () => [0, 0, 0, 0, 0]);
  datos.ventas.filas.forEach(([d, c, e, m, v, sup, precio, esPg]) => {
    if (!estado.estados.has(e) || !pasaPersona(v, sup)) return;
    if (estado.canales.has(c)) serie[d][m] += 1;  // la serie muestra todos los meses, con los demás filtros
    if (!estado.meses.has(m)) return;
    mix[d][Math.min(c, 4)] += 1;  // Dealer, ATC y Otros van juntos en el mix
    if (!estado.canales.has(c)) return;
    altas[d] += 1;
    pg[d] += esPg || 0;
    if (precio !== null && precio !== undefined) { suma[d] += precio; conPrecio[d] += 1; }
  });
  const total = altas.reduce((x, y) => x + y, 0);
  datos.distritos.features.forEach((f, i) => {
    const p = f.properties;
    p.altas_sel = altas[i];
    p.peso_sel = altas[i] / (total || 1);
    p.pangea_sel = altas[i] ? pg[i] / altas[i] : null;
    p.arpu_sel = conPrecio[i] ? suma[i] / conPrecio[i] : null;
    p.serie_sel = serie[i];
    const tm = mix[i].reduce((x, y) => x + y, 0);
    p.mix_altas = tm;
    p.mix_sel = tm ? mix[i].map((x) => x / tm) : null;
  });
  if (mapa && mapa.getSource("distritos")) mapa.getSource("distritos").setData(datos.distritos);
}

// anuladas con los filtros de meses, canales y personas (no suman en ninguna cifra; solo la tasa de anulación)
function anulacion() {
  const A = datos.anuladas;
  const pasa = (c, m, v, s) => estado.meses.has(m) && estado.canales.has(c) && pasaPersona(v, s);
  let an = 0, sinMotivo = 0, ef = 0;
  A.filas.forEach(([pl, c, m, v, s, mo]) => { if (pasa(c, m, v, s)) { an += 1; if (mo === 0) sinMotivo += 1; } });
  datos.ventas.filas.forEach(([d, c, e, m, v, s]) => { if (pasa(c, m, v, s)) ef += 1; });  // todas las efectivas, sin filtro de estado
  return { an, sinMotivo, tasa: an / ((an + ef) || 1) };
}

// variación del mes elegido contra el anterior (solo si se eligió un mes)
function variacionMes(serie) {
  if (estado.meses.size !== 1) return "";
  const m = [...estado.meses][0];
  if (m === 0 || !serie[m - 1]) return "";
  const v = serie[m] / serie[m - 1] - 1;
  return `${v >= 0 ? "+" : ""}${(100 * v).toFixed(0)}% frente a ${MESES_ROT[m - 1].toLowerCase()}`;
}

// cuántas zonas hacen falta para juntar el 70% de la oportunidad de su tipo (dentro del filtro)
function paretoZonas(tipo) {
  const zs = Oport.topDe(tipo, 100000);
  const total = zs.reduce((x, z) => x + (z.valor || 0), 0);
  let acum = 0, n = 0;
  for (const z of zs) { if (acum >= 0.7 * total || !z.valor) break; acum += z.valor; n += 1; }
  return { n, de: zs.length, total, primero: zs[0] };
}

// filtros de supervisor y vendedor: listas con buscador que muestran solo a quienes tienen altas en los meses, canales y
// estados elegidos (con su número de altas al lado); elegir supervisor acota la lista de vendedores.
// Los ya elegidos siguen en la lista aunque queden en cero, para que se vea por qué no suman.
let refrescarPersonas = () => {};
function filtrosPersona() {
  const V = datos.ventas;
  const conteo = () => {
    const nv = new Map(), ns = new Map();
    V.filas.forEach(([d, c, e, m, v, sup]) => {
      if (!estado.meses.has(m) || !estado.canales.has(c) || !estado.estados.has(e)) return;
      if (v >= 0) nv.set(v, (nv.get(v) || 0) + 1);
      if (sup >= 0) ns.set(sup, (ns.get(sup) || 0) + 1);
    });
    return { nv, ns };
  };
  // arma una lista: ids reales de quienes se muestran; la selección se guarda con ids reales (null = todos)
  const lista = (id, nombres, cuenta, elegidos, mostrar, rotTodos, alElegir) => {
    const ids = nombres.map((_, i) => i).filter((i) => mostrar(i) && (cuenta.has(i) || (elegidos && elegidos.has(i))));
    const pos = new Set(ids.map((_, k) => k).filter((k) => !elegidos || elegidos.has(ids[k])));
    multiSelect(id, ids.map((i) => `${nombres[i]} · ${entero(cuenta.get(i) || 0)}`), pos, rotTodos, () => {
      alElegir(pos.size === ids.length ? null : new Set([...pos].map((k) => ids[k])));
    }, true);
  };
  let cuentas = conteo();
  const armarVendedores = () => lista("f-vendedor", V.vendedores, cuentas.nv, estado.vendedores,
    (i) => !estado.supervisores || estado.supervisores.has(V.supervisor_de[i]), "Todos los vendedores",
    (sel) => { estado.vendedores = sel; cambioFiltros(); });
  const armarSupervisores = () => lista("f-supervisor", V.supervisores, cuentas.ns, estado.supervisores, () => true,
    "Todos los supervisores", (sel) => {
      estado.supervisores = sel;
      estado.vendedores = null;  // al cambiar de supervisor, la lista de vendedores vuelve a "todos" los suyos
      armarVendedores();
      cambioFiltros();
    });
  refrescarPersonas = () => { cuentas = conteo(); armarSupervisores(); armarVendedores(); };
  armarSupervisores();
  armarVendedores();
}

function cambioFiltros() {
  aplicarPeriodo();
  actualizarAltas();
  Anuladas.dibujar();
  Rutas.filtrar();
  if (ultimoKpi[0]) pintarKpis(...ultimoKpi); else pintarKpis();
  if (estado.pintar === "altas_sel") actualizarPintar();
  Panel.refrescar();
  const zona = document.getElementById("f-zona").value;
  const fd = document.getElementById("ficha-distrito");
  if (zona && fd.innerHTML.includes("1 · Zona")) {
    fd.innerHTML = `<div class="f-etiqueta">1 · Zona</div>` + fichaZonaLima(rotZona(zona), datos.distritos.features.filter((x) => zonaPasa(x.properties, zona)).map((x) => x.properties));
  }
  leyenda();
}

function multiSelect(id, rotulos, conjunto, rotTodos, alCambiar, buscador = false) {
  const caja = document.getElementById(id);
  const resumen = () => {
    if (conjunto.size === rotulos.length) return rotTodos;
    if (conjunto.size === 0) return "Ninguno";
    if (conjunto.size > 3) return `${conjunto.size} de ${rotulos.length} elegidos`;
    return [...conjunto].sort((a, b) => a - b).map((i) => rotulos[i]).join(", ");
  };
  caja.innerHTML = `<button type="button">${resumen()}</button><div class="lista-multi">
    ${buscador ? '<input class="buscar" type="search" placeholder="Buscar">' : ""}
    <label class="todos"><input type="checkbox" data-i="todos">Todos</label>
    ${rotulos.map((r, i) => `<label><input type="checkbox" data-i="${i}">${r}</label>`).join("")}</div>`;
  const boton = caja.querySelector("button");
  const marcar = () => {
    caja.querySelectorAll("input[data-i]").forEach((el) => {
      el.checked = el.dataset.i === "todos" ? conjunto.size === rotulos.length : conjunto.has(Number(el.dataset.i));
    });
    boton.textContent = resumen();
  };
  // la lista flota sobre todo (posición fija): abre hacia abajo si hay espacio, si no hacia arriba, siempre dentro de la pantalla
  const ubicar = () => {
    const r = boton.getBoundingClientRect(), lista = caja.querySelector(".lista-multi");
    const abajo = window.innerHeight - r.bottom - 12, arriba = r.top - 12;
    const alto = Math.min(320, Math.max(abajo, arriba));
    lista.style.left = `${r.left}px`;
    lista.style.width = `${Math.max(r.width, 260)}px`;
    lista.style.maxHeight = `${alto}px`;
    if (abajo >= Math.min(220, arriba)) { lista.style.top = `${r.bottom + 4}px`; lista.style.bottom = "auto"; }
    else { lista.style.bottom = `${window.innerHeight - r.top + 4}px`; lista.style.top = "auto"; }
  };
  caja._ubicar = ubicar;
  boton.onclick = (e) => {
    e.stopPropagation();
    document.querySelectorAll(".multi.abierto").forEach((m) => m !== caja && m.classList.remove("abierto"));
    caja.classList.toggle("abierto");
    if (caja.classList.contains("abierto")) { ubicar(); const b = caja.querySelector(".buscar"); if (b) b.focus({ preventScroll: true }); }
  };
  caja.querySelector(".lista-multi").onclick = (e) => e.stopPropagation();
  const buscar = caja.querySelector(".buscar");
  if (buscar) buscar.oninput = () => {
    const q = buscar.value.trim().toLowerCase();
    caja.querySelectorAll("label:not(.todos)").forEach((l) => { l.style.display = l.textContent.toLowerCase().includes(q) ? "" : "none"; });
  };
  caja.querySelectorAll("input[data-i]").forEach((el) => {
    el.onchange = () => {
      if (el.dataset.i === "todos") {
        // con una búsqueda escrita, "Todos" actúa solo sobre lo que se ve
        const q = buscar ? buscar.value.trim().toLowerCase() : "";
        const ids = rotulos.map((r, i) => i).filter((i) => !q || rotulos[i].toLowerCase().includes(q));
        if (!q) conjunto.clear();
        ids.forEach((i) => (el.checked ? conjunto.add(i) : conjunto.delete(i)));
      }
      else if (el.checked) conjunto.add(Number(el.dataset.i)); else conjunto.delete(Number(el.dataset.i));
      marcar();
      alCambiar();
    };
  });
  marcar();
}
const cerrarMultis = () => document.querySelectorAll(".multi.abierto").forEach((m) => m.classList.remove("abierto"));
document.addEventListener("click", cerrarMultis);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarMultis(); });
// si el panel se desplaza o cambia el tamaño de la ventana, la lista abierta se reubica junto a su botón (no se cierra)
const reubicarMultis = () => document.querySelectorAll(".multi.abierto").forEach((m) => m._ubicar && m._ubicar());
document.getElementById("lateral").addEventListener("scroll", reubicarMultis);
window.addEventListener("resize", reubicarMultis);

function teselas(capa, minzoom) {
  return Paquete.fuente(capa);
}

function agregarCapas() {
  const m = mapa;
  m.addSource("distritos", { type: "geojson", data: datos.distritos, maxzoom: 14, tolerance: 0.2, buffer: 32 });
  m.addSource("fiber", teselas("fiberlux", 9));
  m.addSource("pangea", teselas("pangea", 10));
  m.addSource("nse", { type: "geojson", data: datos.nse, maxzoom: 14, tolerance: 0.2, buffer: 32 });
  m.addSource("mercados", { type: "geojson", data: datos.mercados });
  m.addSource("polos", { type: "geojson", data: datos.polos });
  m.addSource("manzanas", teselas("manzanas", 12));
  m.addSource("manzanas-fuera", teselas("manzanas_fuera", 12));
  m.addSource("altas-hex", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  m.addSource("altas-pts", { type: "geojson", data: { type: "FeatureCollection", features: [] } });

  // fondo satelital gratuito (Esri World Imagery) y edificios con altura de OpenStreetMap (OpenFreeMap, actualización semanal)
  m.addSource("satelite", { type: "raster", tileSize: 256, maxzoom: 19,
    tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
    attribution: "Imagen satelital: Esri, Maxar, Earthstar Geographics y comunidad GIS" });
  m.addLayer({ id: "satelite", type: "raster", source: "satelite", paint: { "raster-opacity": 0.95 } });
  m.addSource("ofm", { type: "vector", url: "https://tiles.openfreemap.org/planet",
    attribution: "Edificios: OpenFreeMap, © colaboradores de OpenStreetMap" });
  m.addLayer({ id: "distritos-fill", type: "fill", source: "distritos", paint: { "fill-color": "#2E2A62", "fill-opacity": 0.32 } });
  // manzanas fuera de nuestra red (manzanas_fuera.py): el resto de la ciudad en gris, más claro si es NSE medio o más
  m.addLayer({ id: "fuera-fill", type: "fill", source: "manzanas-fuera", "source-layer": "manzanas_fuera", minzoom: 12, paint: {
    "fill-color": ["match", ["get", "b"], 1, FUERA.colores[1], FUERA.colores[0]], "fill-opacity": 0.55 } });
  m.addLayer({ id: "fuera-borde", type: "line", source: "manzanas-fuera", "source-layer": "manzanas_fuera", minzoom: 13,
    paint: { "line-color": "#0d0c22", "line-width": ["interpolate", ["linear"], ["zoom"], 13, 0.3, 16, 1] } });
  m.addLayer({ id: "manzanas-fill", type: "fill", source: "manzanas", "source-layer": "manzanas", minzoom: 12, paint: {
    "fill-color": ["match", ["get", "v"], 0, MANZANA.colores[0], 1, MANZANA.colores[1], 2, MANZANA.colores[2], 3, MANZANA.colores[3], MANZANA.colores[4]],
    "fill-opacity": ["match", ["get", "v"], 4, 0.25, 0.8] } });
  // borde oscuro fino: separa cada manzana de su vecina para que los colores no se mezclen
  m.addSource("manzana-sel", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  m.addLayer({ id: "manzanas-borde", type: "line", source: "manzanas", "source-layer": "manzanas", minzoom: 13,
    paint: { "line-color": "#0d0c22", "line-width": ["interpolate", ["linear"], ["zoom"], 13, 0.3, 16, 1] } });
  m.addLayer({ id: "nse-fill", type: "fill", source: "nse", paint: {
    "fill-color": ["match", ["get", "predominante"], ...Object.entries(NSE_COLOR).flat(), "#555"], "fill-opacity": 0.55 } });
  m.addSource("pangea-mancha", teselas("pangea_mancha", 12));
  m.addSource("pangea-mancha-lejos", { ...teselas("pangea_mancha_lejos", 9), maxzoom: 13 });
  m.addLayer({ id: "pangea-mancha-fill-lejos", maxzoom: 12.5, type: "fill", source: "pangea-mancha-lejos", "source-layer": "pangea_mancha_lejos",
    paint: { "fill-color": "#2DD4BF", "fill-opacity": 0.45, "fill-antialias": false } });  // vista de ciudad: solo relleno, sin bordes
  m.addLayer({ id: "pangea-mancha-fill", minzoom: 12.5, type: "fill", source: "pangea-mancha", "source-layer": "pangea_mancha", paint: { "fill-color": "#2DD4BF", "fill-opacity": 0.4 } });
  m.addLayer({ id: "pangea-fill", type: "fill", source: "pangea", "source-layer": "pangea", paint: { "fill-color": "#2DD4BF", "fill-opacity": 0 } });
  m.addLayer({ id: "pangea-line", type: "line", source: "pangea", "source-layer": "pangea", minzoom: 16, paint: { "line-color": "#2DD4BF", "line-width": 0.6, "line-opacity": 0.5 } });
  m.addLayer({ id: "pangea-mancha-line", minzoom: 12.5, type: "line", source: "pangea-mancha", "source-layer": "pangea_mancha", paint: {
    "line-color": "#2DD4BF", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1, 13, 2, 16, 3], "line-dasharray": [3, 1.5] } });
  m.addLayer({ id: "fiber-fill", type: "fill", source: "fiber", "source-layer": "fiberlux", paint: {
    "fill-color": "#C4B5FD", "fill-opacity": 0 } });  // invisible: solo para saber qué plano se toca
  m.addSource("fiber-mancha", teselas("fiber_mancha", 12));
  m.addSource("fiber-mancha-lejos", { ...teselas("fiber_mancha_lejos", 9), maxzoom: 13 });
  m.addLayer({ id: "fiber-mancha-fill-lejos", maxzoom: 12.5, type: "fill", source: "fiber-mancha-lejos", "source-layer": "fiber_mancha_lejos",
    paint: { "fill-color": "#C4B5FD", "fill-opacity": 0.45, "fill-antialias": false } });  // vista de ciudad: solo relleno, sin bordes
  m.addLayer({ id: "fiber-mancha-fill", minzoom: 12.5, type: "fill", source: "fiber-mancha", "source-layer": "fiber_mancha",
    paint: { "fill-color": "#C4B5FD", "fill-opacity": 0.4 } });
  m.addLayer({ id: "fiber-mancha-line", minzoom: 12.5, type: "line", source: "fiber-mancha", "source-layer": "fiber_mancha",
    paint: { "line-color": "#C4B5FD", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1, 13, 2, 16, 3] } });
  m.addLayer({ id: "fiber-line", type: "line", source: "fiber", "source-layer": "fiberlux", minzoom: 15, paint: { "line-color": "#C4B5FD", "line-width": 0.8, "line-opacity": 0.45, "line-dasharray": [1, 2] } });  // límites de plano solo de muy cerca
  m.addLayer({ id: "rezagados-fill", type: "fill", source: "fiber", "source-layer": "fiberlux", filter: ["==", ["get", "claramente_debajo"], true],
    paint: { "fill-color": "#FF6B6B", "fill-opacity": 0.5 } });
  m.addLayer({ id: "rezagados-line", type: "line", source: "fiber", "source-layer": "fiberlux", filter: ["==", ["get", "claramente_debajo"], true],
    paint: { "line-color": "#FF6B6B", "line-width": 1.6 } });
  m.addLayer({ id: "fiber-sel", type: "line", source: "fiber", "source-layer": "fiberlux", filter: ["==", ["get", "plano"], ""], paint: { "line-color": "#FFFFFF", "line-width": 4 } });
  m.addLayer({ id: "pangea-sel", type: "line", source: "pangea", "source-layer": "pangea", filter: ["==", ["get", "codigo"], ""], paint: { "line-color": "#FFFFFF", "line-width": 4 } });
  ["fiber-sel", "pangea-sel"].forEach((id) => {
    const capa = m.getLayer(id);
    m.addLayer({ id: id + "-borde", type: "line", source: capa.source, "source-layer": capa.sourceLayer, filter: m.getFilter(id),
      paint: { "line-color": "#0d0c22", "line-width": 9, "line-opacity": 0.9 } }, id);
    m.addLayer({ id: id + "-relleno", type: "fill", source: capa.source, "source-layer": capa.sourceLayer, filter: m.getFilter(id),
      paint: { "fill-color": "#38BDF8", "fill-opacity": 0.12 } }, id + "-borde");
  });
  // el contorno oscuro y el relleno siguen siempre al mismo plano elegido
  const setFilterOriginal = m.setFilter.bind(m);
  m.setFilter = (id, f, o) => {
    setFilterOriginal(id, f, o);
    if (id === "fiber-sel" || id === "pangea-sel") { setFilterOriginal(id + "-borde", f, o); setFilterOriginal(id + "-relleno", f, o); }
    return m;
  };
  m.addLayer({ id: "polos-line", type: "line", source: "polos", paint: { "line-color": "#38BDF8", "line-width": 1.4, "line-dasharray": [2, 2] } });
  m.addLayer({ id: "distritos-line", type: "line", source: "distritos", paint: { "line-color": "#8a8aa3", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.5, 14, 1.2], "line-opacity": 0.45 } });  // gris: no compite con la red
  m.addLayer({ id: "distritos-sel", type: "line", source: "distritos", filter: ["==", ["get", "ubigeo"], ""], paint: { "line-color": "#F8C32C", "line-width": 3 } });
  m.addLayer({ id: "altas-hex", type: "fill-extrusion", source: "altas-hex", paint: {
    "fill-extrusion-color": ["interpolate", ["linear"], ["get", "n"], 1, "#4B4598", 5, "#7D77C7", 15, "#C9A94A", 40, "#F8C32C"],
    "fill-extrusion-height": ["*", ["get", "n"], 140], "fill-extrusion-opacity": 0.6 } });
  m.addLayer({ id: "edificios-3d", type: "fill-extrusion", source: "ofm", "source-layer": "building", minzoom: 14, paint: {
    "fill-extrusion-color": "#cfd2e6",
    "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6],
    "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
    "fill-extrusion-opacity": ["interpolate", ["linear"], ["zoom"], 14, 0, 15, 0.55] } });
  // vista de la red por colores: cada plano Fiberlux o cada nodo (sector) Pangea con su color; vecinos nunca iguales
  ["fiber", "pangea"].forEach((red) => {
    const fuente = red === "fiber" ? { source: "fiber", "source-layer": "fiberlux" } : { source: "pangea", "source-layer": "pangea" };
    m.addLayer({ id: `color-${red}`, type: "fill", ...fuente, layout: { visibility: "none" }, paint: {
      "fill-color": ["match", ["get", "col"], ...PALETA_RED.flatMap((c, i) => [i, c]), "#888"], "fill-opacity": 0.55 } });
    m.addLayer({ id: `color-${red}-borde`, type: "line", ...fuente, layout: { visibility: "none" },
      paint: { "line-color": "#0d0c22", "line-width": ["interpolate", ["linear"], ["zoom"], 11, 0.4, 16, 1.6] } });
  });
  m.addLayer({ id: "altas-puntos", type: "circle", source: "altas-pts", paint: {
    "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 2.4, 13, 4, 16, 7],
    "circle-color": "#F8C32C",
    "circle-stroke-color": "#0d0c22", "circle-stroke-width": 0.5 } });
  m.addLayer({ id: "mercados", type: "circle", source: "mercados", paint: { "circle-radius": 4, "circle-color": "#FFFFFF", "circle-stroke-color": "#0d0c22", "circle-stroke-width": 1.5 } });
}

function pintarPuntos() {
  const modo = estado.puntos;
  const color = modo === "uno" ? "#FFFFFF"
    : modo === "canal" ? ["match", ["get", "canal"], ...PUNTO_COLOR.flatMap((c, i) => [i, c]), "#A3A3A3"]
    : modo === "estado" ? ["match", ["get", "est"], 0, "#4ADE80", 1, "#FBBF24", 2, "#F87171", 3, "#60A5FA", "#6B7280"]
    : ["match", ["get", "m3"], 1, "#4ADE80", 0, "#F87171", "#6B7280"];
  mapa.setPaintProperty("altas-puntos", "circle-color", color);
}

// las capas de red van arriba de manzanas y distritos: al prenderlas cubren lo de abajo
// (quedan debajo solo los puntos, la zona elegida y el oscurecido del foco)
function bordesEncima() {
  ["fiber-mancha-fill-lejos", "pangea-mancha-fill-lejos", "fiber-mancha-fill", "pangea-mancha-fill", "fiber-line",
   "fiber-mancha-line", "pangea-mancha-line"].forEach((id) => mapa.getLayer(id) && mapa.moveLayer(id, "altas-puntos"));
}

function visibilidad(capa, on) {
  estado.capas[capa.id] = on;
  if (capa.id === "rutas" && typeof Rutas !== "undefined" && mapa.getLayer("rutas-fill")) {
    Rutas.alternar(on);
    if (on) setTimeout(() => Rutas.filtrar(), 0);
  }
  if (capa.id.startsWith("alerta_") && typeof Alertas !== "undefined") Alertas.alternar(capa.id.slice(7), on);
  capa.capas.forEach((id) => mapa.getLayer(id) && mapa.setLayoutProperty(id, "visibility", on ? "visible" : "none"));
}

function altasFiltradas() {
  return datos.altas.filas.filter((f) => estado.meses.has(f[2]) && estado.canales.has(f[3]) && estado.redes.has(f[4]) && estado.estados.has(f[7] ?? 4) && pasaPersona(f[8], f[9]));
}

function actualizarAltas() {
  const filas = altasFiltradas();
  const cuenta = {};
  filas.forEach((f) => { const h = h3.latLngToCell(f[1], f[0], 8); cuenta[h] = (cuenta[h] || 0) + 1; });
  const hex = Object.entries(cuenta).map(([h, n]) => ({ type: "Feature", properties: { n },
    geometry: { type: "Polygon", coordinates: [h3.cellToBoundary(h, true)] } }));
  const pts = filas.map((f) => ({ type: "Feature", properties: { canal: f[3], mes: f[2], pangea: f[4], m3: f[5], est: f[7] ?? 4 }, geometry: { type: "Point", coordinates: [f[0], f[1]] } }));
  if (mapa && mapa.getSource("altas-hex")) {
    mapa.getSource("altas-hex").setData({ type: "FeatureCollection", features: hex });
    mapa.getSource("altas-pts").setData({ type: "FeatureCollection", features: pts });
  }
  document.getElementById("conteo").innerHTML = `<b>${entero(filas.length)}</b> activaciones en ${periodo()} (puntos del mapa). Van por mes de activación e incluyen reinstalaciones; las altas efectivas van por mes de venta, por eso no coinciden.`;
}

function cortes(valores) {
  const v = valores.filter((x) => x !== null && x !== undefined && !Number.isNaN(x)).sort((a, b) => a - b);
  return [0.2, 0.4, 0.6, 0.8].map((q) => v[Math.floor(q * (v.length - 1))]);
}

function actualizarPintar() {
  const k = estado.pintar;
  // de lejos se ve el distrito; al acercar se desvanece para dejar ver las manzanas
  mapa.setPaintProperty("distritos-fill", "fill-opacity", k === "ninguno" ? 0 : ["interpolate", ["linear"], ["zoom"], 11, 0.5, 12.5, 0.06]);
  if (k === "ninguno") return;
  if (k === "lider") {
    mapa.setPaintProperty("distritos-fill", "fill-color", ["match", ["get", "lider"], ...Object.entries(MARCA).flat(), "#2a2950"]);
    return;
  }
  // cortes por quintil sin repetidos (si muchos distritos comparten valor, quedan menos clases)
  // y sin cortes en el valor más bajo: si el quintil 20% ya es el mínimo (muchos distritos en 0), la primera clase
  // quedaba vacía y la leyenda decía "menos de 0"
  const vals = datos.distritos.features.filter((f) => !DE_LA_RED.has(k) || !sinRedJs(f.properties))
    .map((f) => f.properties[k]).filter((x) => x !== null && x !== undefined && !Number.isNaN(x));
  const minimo = Math.min(...vals);
  const c = [...new Set(cortes(vals))].filter((x) => x > minimo);
  const colores = RAMPA.slice(RAMPA.length - (c.length + 1));
  estado.cortes = c;
  estado.colores = colores;
  const paso = ["step", ["get", k], colores[0]];
  c.forEach((v, i) => paso.push(v, colores[i + 1]));
  const vacio = DE_LA_RED.has(k) ? ["any", ["==", ["get", k], null], SIN_RED] : ["==", ["get", k], null];
  mapa.setPaintProperty("distritos-fill", "fill-color", ["case", vacio, "#1a1940", paso]);
}

const FUENTES = [  // [capa que la activa (null = siempre), qué es, de dónde sale]
  [null, "Altas e indicadores", "base de ventas 2026, enero a octubre (sin anuladas)"],
  [null, "Distritos", "INEI y Censo 2025; share OSIPTEL jun 2026"],
  ["altaspts", "Puntos", "base de activaciones (corte 25.11.2026)"],
  ["altashex", "Hexágonos", "base de activaciones (corte 25.11.2026)"],
  ["manzanas", "Manzanas y NSE", "INEI 2020; hogares estimados (Censo 2017 y Overture)"],
  ["fiber", "Fiberlux", "mapa de cobertura y base de planos Fiberlux (25.11.2026)"],
  ["pangea", "Pangea", "mapa de cobertura y base de planos Pangea (25.11.2026)"],
  ["rezagados", "Rezagados", "benchmark de planos (script 27)"],
  ["nse", "NSE", "INEI 2020"],
  ["mercados", "Mercados", "OpenStreetMap"],
  ["polos", "Polos", "Overture y OpenStreetMap"],
  ["satelite", "Satélite", "Esri World Imagery"],
  ["edificios", "Edificios 3D", "OpenStreetMap, 22.11.2026"],
];

function barraFuentes() {
  const activas = FUENTES.filter(([capa]) => capa === null || estado.capas[capa]);
  document.getElementById("barra-fuentes").innerHTML = "<b>Fuentes:</b> "
    + activas.map(([, que, fuente]) => `<b>${que}:</b> ${fuente}`).join('<span class="sep">·</span>')
    + '<span class="sep">·</span>Detalle en "Cómo leer este mapa"';
  // la leyenda y los botones del mapa se acomodan a la altura de la barra
  const alto = document.getElementById("barra-fuentes").offsetHeight;
  document.documentElement.style.setProperty("--alto-barra", `${alto}px`);
}

function leyenda() {
  barraFuentes();
  const partes = [];
  if (estado.capas.distritos && estado.pintar !== "ninguno" && mapa.getZoom() < 12.5) {
    const p = PINTAR[estado.pintar];
    let filas;
    if (estado.pintar === "lider") filas = Object.entries(MARCA).filter(([n]) => n !== "Zaaz").map(([n, col]) => [col, n]);
    else {
      const c = estado.cortes || [];
      const n = c.length;
      filas = (estado.colores || []).map((col, i) => [col, i === 0 ? `menos de ${p.fmt(c[0])}` : i === n ? `${p.fmt(c[n - 1])} o más` : `${p.fmt(c[i - 1])} a ${p.fmt(c[i])}`]);
      filas.push(["#1a1940", DE_LA_RED.has(estado.pintar) ? "sin red nuestra (o sin dato)" : "sin dato"]);
    }
    partes.push(`<h3>Color de los distritos: ${p.rot.toLowerCase()}</h3>` + (p.nota ? `<div class="fila" style="color:#9a98c3">${p.nota}</div>` : "") + filas.map(([col, t]) => `<div class="fila"><span class="caja" style="background:${col}"></span>${t}</div>`).join(""));
  }
  if (estado.redColor) partes.push(`<h3>${estado.redColor === "fiber" ? "Planos Fiberlux" : "Nodos Pangea"} por color</h3>
    <div class="fila" style="color:#9a98c3">Cada ${estado.redColor === "fiber" ? "plano" : "nodo (o sector de nodo)"} tiene un color; dos vecinos nunca comparten color. Si ves un color mezclado con otro, ahí se cruzan. Pasa el mouse para ver el nombre.</div>`);
  const alertasOn = Object.keys(Alertas.TIPOS).filter((k) => estado.capas[`alerta_${k}`]);
  if (alertasOn.length) partes.push(`<h3>Alertas de oportunidad</h3>`
    + Object.entries(Alertas.TIPOS).filter(([k]) => alertasOn.includes(k) && (Alertas.resumen()[k] || {}).de).map(([k, t]) => { const c = Alertas.resumen()[k] || {}; return `<div class="fila"><span class="caja" style="background:${t.color};border-radius:50%;width:10px"></span>${k === "fiber" ? `${t.rot}: los ${Math.min(Alertas.TOP_FIBER, c.n || 0)} con más hogares sin venta (el 70% necesita ${c.n ?? "?"} de ${c.de ?? "?"})` : `${t.rot}: ${c.n ?? "?"} de ${c.de ?? "?"}`}</div>`; }).join("")
    + `<div class="fila" style="color:#9a98c3">Pangea y rezagados: laten las zonas que juntas suman el 70% de su oportunidad (hogares con red y sin venta; rezagados: altas por recuperar). En Fiberlux la oportunidad está repartida, por eso laten solo los 20 planos más grandes. Más grande = más oportunidad. Clic para ir. Cada tipo se prende o apaga en el menú de capas.</div>`);
  if (estado.capas.rutas) partes.push(Rutas.leyenda());
  if (estado.capas.edif_atacar) partes.push(Edificios.leyenda());
  if (estado.capas.proyectos) partes.push(Proyectos.leyenda());
  if (estado.capas.anuladas) {
    const r = Anuladas.resumen();
    partes.push(`<h3>Ventas anuladas en ${periodo()}</h3><div class="fila"><span class="caja" style="background:${Anuladas.COLOR};border-radius:50%;width:10px"></span>${entero(r.total)} anuladas; más grande = más anuladas en el plano</div>`
      + `<div class="fila" style="color:#9a98c3">No suman en ninguna cifra. Cada burbuja va en el centro de su plano (la base de ventas no trae dirección)${r.sinPlano ? `; ${entero(r.sinPlano)} traen un plano que no está en el mapa` : ""}.</div>`);
  }
  if (estado.capas.manzanas && !estado.redColor) {
    const r = datos.resumen;
    partes.push(`<h3>Manzanas en nuestra red</h3>` + (mapa.getZoom() < 12 ? `<div class="fila" style="color:#F8C32C">Acerca el zoom para verlas pintadas.</div>` : "")
      + MANZANA.rotulos.map((t, i) => `<div class="fila"><span class="caja" style="background:${MANZANA.colores[i]}"></span>${t} (${entero(r.niveles[String(i)] || 0)})</div>`).join(""));
  }
  if (estado.capas.manzanas_fuera && !estado.redColor) partes.push(`<h3 style="margin-top:8px">Manzanas fuera de nuestra red</h3>`
    + FUERA.rotulos.map((t, i) => `<div class="fila"><span class="caja" style="background:${FUERA.colores[i]}"></span>${t}</div>`).join("")
    + `<div class="fila" style="color:#9a98c3">Hoy no se pueden vender: ni plano Fiberlux ni Pangea. Al pasar el mouse, a cuántos metros está la red.</div>`);
  if (estado.capas.altashex) {
    const escala = [["#4B4598", "1 a 4 altas"], ["#7D77C7", "5 a 14 altas"], ["#C9A94A", "15 a 39 altas"], ["#F8C32C", "40 altas o más"]];
    partes.push(`<h3 style="margin-top:8px">Altas activadas por zona</h3>
      <div class="fila" style="color:#9a98c3">Cada hexágono es una zona de casi 1 km de ancho (unas 9 cuadras). Su altura y color dicen cuántas altas se activaron ahí en el mes filtrado. Pasa el mouse para ver el número.</div>`
      + escala.map(([col, t]) => `<div class="fila"><span class="caja" style="background:${col}"></span>${t}</div>`).join(""));
  }
  if (estado.capas.altaspts) partes.push(`<h3 style="margin-top:8px">Altas · ${COLOR_PUNTOS[estado.puntos].rot.toLowerCase()}</h3>`
    + COLOR_PUNTOS[estado.puntos].leyenda.map(([col, n]) => `<div class="fila"><span class="caja" style="background:${col};border-radius:50%;width:10px"></span>${n}</div>`).join("")
    + (estado.puntos === "m3" && [...estado.meses].some((m) => m > 6) ? `<div class="fila" style="color:#F8C32C">Elige un mes de enero a julio: las camadas de agosto en adelante aún no llegan al mes 3.</div>` : ""));
  if (estado.capas.fiber || estado.capas.pangea) partes.push(`<h3 style="margin-top:8px">Red</h3>`
    + (estado.capas.fiber ? `<div class="fila"><span class="caja" style="background:rgba(196,181,253,.45);border:2px solid #C4B5FD;height:8px"></span>Fiberlux (borde continuo)</div>` : "")
    + (estado.capas.pangea ? `<div class="fila"><span class="caja" style="background:rgba(45,212,191,.45);border:2px dashed #2DD4BF;height:8px"></span>Pangea (borde punteado)</div>` : "")
    + `<div class="fila" style="color:#9a98c3">La red va encima de las manzanas; donde se mezclan los dos colores, la red es compartida. Límites de cada plano: al acercar mucho, o en "Ver la red por".</div>`);
  if (estado.capas.nse) partes.push(`<h3 style="margin-top:8px">NSE predominante</h3>` + Object.entries(NSE_COLOR).map(([n, col]) => `<div class="fila"><span class="caja" style="background:${col}"></span>${n}</div>`).join(""));
  document.getElementById("leyenda").innerHTML = partes.join("") || "<h3>Sin capas activas</h3>";
}

function eventos() {
  const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 8 });
  // al pasar el mouse: primero el hexágono de altas (si está prendido), si no, el distrito
  mapa.on("mousemove", (e) => {
    const visibles = ["altas-puntos", "altas-hex", "color-fiber", "color-pangea", "manzanas-fill", "fuera-fill", "distritos-fill"].filter((id) => mapa.getLayoutProperty(id, "visibility") !== "none");
    const f = mapa.queryRenderedFeatures(e.point, { layers: visibles });
    if (!f.length) { popup.remove(); mapa.getCanvas().style.cursor = ""; return; }
    const p = f[0].properties;
    let html;
    if (f[0].layer.id === "altas-puntos") {
      const m3 = p.m3 === 1 ? "sí siguió activo al mes 3" : p.m3 === 0 ? "no siguió activo al mes 3" : "aún no llega al mes 3";
      html = `<b>Alta de ${CANALES_ROT[p.canal]}</b> · ${p.pangea === 1 ? "Pangea" : "Fiberlux"}<br>activada en ${MESES_ROT[p.mes].toLowerCase()}<br><span style="color:#9a98c3">${m3}</span>`;
    } else if (f[0].layer.id === "color-fiber") {
      html = `<b>Plano Fiberlux ${window.Ficha.esc(p.plano)}</b><br>${entero(p.hp)} hogares pasados · ${entero(p.activo)} activos`;
    } else if (f[0].layer.id === "color-pangea") {
      html = `<b>Nodo Pangea ${window.Ficha.esc(p.sector)}</b><br>plano ${window.Ficha.esc(p.codigo)}`;
    } else if (f[0].layer.id === "manzanas-fill") {
      html = `<b>${MANZANA.cortos[p.v]}</b><br>NSE ${p.e} · ${p.h} hogares · ${Math.max(0, p.h - p.a)} sin venta · red ${p.r}<br><span style="color:#9a98c3">${p.a} altas activadas en 2026</span>`;
    } else if (f[0].layer.id === "fuera-fill") {
      html = `<b>Fuera de nuestra red</b><br>NSE ${p.e} · ${entero(p.h)} hogares<br><span style="color:#9a98c3">${aLaRed(p.d)}</span>`;
    } else if (f[0].layer.id === "altas-hex") {
      const mes = `en ${periodo()}`;
      html = `<b>${p.n} ${p.n === 1 ? "alta activada" : "altas activadas"}</b> ${mes}<br><span style="color:#9a98c3">en esta zona de casi 1 km, con los filtros elegidos</span>`;
    } else {
      const k = estado.pintar === "ninguno" ? "altas" : estado.pintar;
      const v = k === "lider" ? `${p.lider || "sin dato"} ${p.cuota_lider ? pct(p.cuota_lider) : ""}`
        : DE_LA_RED.has(k) && sinRedJs(p) ? "aquí no tenemos red"
        : (p[k] === null || p[k] === undefined ? "sin dato" : PINTAR[k].fmt(p[k]));
      html = `<b>${window.Ficha.esc(p.nombre)}</b><br>${PINTAR[k].rot}: ${v}`;
    }
    popup.setLngLat(e.lngLat).setHTML(html).addTo(mapa);
    mapa.getCanvas().style.cursor = "pointer";
  });
  mapa.on("click", (e) => {
    const visible = (id) => mapa.getLayoutProperty(id, "visibility") !== "none";
    const en = (ids) => mapa.queryRenderedFeatures(e.point, { layers: ids.filter(visible) });
    const unicos = (xs, k) => xs.filter((x, i) => xs.findIndex((y) => y.properties[k] === x.properties[k]) === i);
    const dist = distritoEn(e.lngLat);
    const punto = en(["altas-puntos"])[0];
    const manz = en(["manzanas-fill"])[0];
    const fuera = manz ? null : en(["fuera-fill"])[0];
    const fib = unicos(en(["fiber-fill", "rezagados-fill"]), "plano");
    const pan = unicos(en(["pangea-fill"]), "codigo");
    if (!dist && !punto && !manz && !fib.length && !pan.length) return;
    if (dist) Panel.distrito(dist.properties);
    const red = manz ? manz.properties.r : fib.length && pan.length ? "Fiberlux y Pangea" : fib.length ? "Fiberlux" : pan.length ? "Pangea" : null;
    let html = Panel.bandera(red);
    if (punto) {
      const p = punto.properties;
      const m3 = p.m3 === 1 ? "sí siguió activo al mes 3" : p.m3 === 0 ? "no siguió activo al mes 3" : "aún no llega al mes 3";
      html += `<div class="linea-manzana"><b>Alta de ${CANALES_ROT[p.canal]}</b> · ${p.pangea === 1 ? "red Pangea" : "red Fiberlux"} · activada en ${MESES_ROT[p.mes].toLowerCase()} · hoy: ${ESTADOS_ROT[p.est ?? 4]} · ${m3}</div>`;
    }
    if (manz) html += seccionManzana(manz.properties);
    if (fuera) html += seccionFuera(fuera.properties);
    // la manzana tocada queda marcada en el mapa
    const tocada = manz || fuera;
    if (mapa.getSource("manzana-sel")) mapa.getSource("manzana-sel").setData(tocada ? { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: tocada.geometry }] } : { type: "FeatureCollection", features: [] });
    html += fib.map((x) => fichaFiber(x.properties)).join('<div style="height:12px"></div>');
    html += pan.map((x) => fichaPangea(x.properties)).join('<div style="height:12px"></div>');
    if (!manz && !fuera && !fib.length && !pan.length) html += "<div class='nota'>Este punto no está dentro de nuestra red.</div>";
    Panel.detalle(html);
    mapa.setFilter("fiber-sel", ["in", ["get", "plano"], ["literal", fib.map((x) => x.properties.plano)]]);
    mapa.setFilter("pangea-sel", ["in", ["get", "codigo"], ["literal", pan.map((x) => x.properties.codigo)]]);
    // vista desde arriba: con el mapa inclinado, el borde de un plano parece abarcar manzanas del vecino
    if ((fib.length || pan.length) && mapa.getPitch() > 0) mapa.easeTo({ pitch: 0, duration: 400 });
  });
}

// la página nunca debe quedar desplazada (pasa con el zoom del navegador): se vuelve a 0 y el mapa se reajusta
function reencajar() {
  window.scrollTo(0, 0);
  document.documentElement.scrollLeft = 0;
  document.body.scrollLeft = 0;
  if (mapa) mapa.resize();
}
window.addEventListener("resize", reencajar);
window.addEventListener("scroll", reencajar);
document.getElementById("plegar").onclick = () => { document.body.classList.toggle("sin-lateral"); setTimeout(reencajar, 50); };

iniciar();

