// Fichas de detalle del mapa de Zaaz: distrito, plano Fiberlux y plano Pangea.
const MARCA = { Win: "#FF5000", Movistar: "#019DF4", Claro: "#DA291C", Wow: "#7A2BA0", Zaaz: "#F8C32C" };
const CANAL_COLOR = ["#443F8F", "#B88A0B", "#F8C32C", "#8F8BC9", "#C9C8D6"];
const CANAL_ROT = ["Campo", "Call center", "CCI", "Verticales", "Otros"];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct"];

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pct = (v, d = 0) => (v === null || v === undefined ? "sin dato" : `${(100 * v).toFixed(d)}%`);
const entero = (v) => (v === null || v === undefined ? "sin dato" : Math.round(v).toLocaleString("en-US"));
const dato = (v, r) => `<div class="f-dato"><div class="v">${v}</div><div class="r">${r}</div></div>`;
const json = (v) => (typeof v === "string" ? JSON.parse(v) : v);  // MapLibre entrega listas como texto

function barraMix(mix) {
  if (!mix) return "<div class='nota'>Sin venta en octubre.</div>";
  const partes = json(mix).map((p, i) => (p > 0 ? `<div style="width:${100 * p}%;background:${CANAL_COLOR[i]}" title="${CANAL_ROT[i]} ${pct(p)}"></div>` : "")).join("");
  const ley = json(mix).map((p, i) => (p > 0 ? `<span><i style="background:${CANAL_COLOR[i]}"></i>${CANAL_ROT[i]} ${pct(p)}</span>` : "")).join("");
  return `<div class="mix">${partes}</div><div class="mix-leyenda">${ley}</div>`;
}

function serieMensual(serie) {
  const s = json(serie) || [];
  const max = Math.max(1, ...s);
  // en amarillo los meses elegidos en el filtro
  const elegido = (i) => (typeof estado !== "undefined" ? estado.meses.has(i) : i === s.length - 1);
  const barras = s.map((v, i) => `<div class="${elegido(i) ? "ultimo" : ""}" style="height:${(100 * v) / max}%" title="${MESES_CORTOS[i]}: ${v}"></div>`).join("");
  return `<div class="serie">${barras}</div><div class="serie-meses">${MESES_CORTOS.map((m) => `<span>${m}</span>`).join("")}</div>`;
}

function puntosCalidad(calidad) {
  const c = json(calidad);
  if (!c || c.every((x) => x === null)) return "<div class='nota'>Sin camadas de Campo con 20 clientes o más (poca venta de Campo o red Pangea, que arrancó en agosto).</div>";
  const con = c.filter((x) => x !== null);
  const sobre = con.filter((x) => x[1] > 0).length;
  const pts = c.map((x, i) => {
    if (x === null) return `<i style="border:1px solid #6b6996" title="${MESES_CORTOS[i]}: menos de 20 clientes"></i>`;
    return `<i style="background:${x[1] > 0 ? "#8F8BC9" : "#F2B8B0"}" title="${MESES_CORTOS[i]}: ${x[0]}% al mes 3 (${x[1] > 0 ? "+" : ""}${x[1]} pts frente al total de Zaaz, ${x[2]} clientes)"></i>`;
  }).join("");
  return `<div class="puntos">${pts}</div>
          <div class="nota"><b>Sobre el promedio de Zaaz en ${sobre} de ${con.length} meses.</b> Cada punto es una camada (mes de activación, ene a jul): % de clientes de Campo que siguen activos al mes 3, contra el total de Campo de Zaaz del mismo mes. Lila = mejor, rosado = peor, vacío = menos de 20 clientes.</div>`;
}

// penetración de un territorio (distrito, zona o todo Lima): de los hogares que podemos atacar (dentro de nuestra
// red, Fiberlux y Pangea juntas), cuántos ya son clientes activos hoy. No se calcula sobre la venta.
function penetracionDe(ps) {
  // por red: Fiberlux = clientes ÷ hogares pasados (dato de la red); Pangea = clientes ÷ hogares estimados (manzanas INEI
  // calibradas con Fiberlux). El total junta las dos y queda dominado por Pangea, por eso se muestra cada red aparte.
  const s = (k) => ps.reduce((x, p) => x + (Number(p[k]) || 0), 0);
  const act_f = s("act_f"), hp_f = s("hp_f"), act_p = s("act_p"), hp_p = s("hp_p");
  const act = act_f + act_p;
  const hog = ps.reduce((x, p) => x + (Number(p.red) || 0) * (Number(p.hogares) || 0), 0);
  return { act, hog, pen: hog > 0 ? act / hog : null, act_f, hp_f, act_p, hp_p,
    f: hp_f > 0 ? act_f / hp_f : null, p: hp_p > 0 ? act_p / hp_p : null };
}
function datoPen(p) {
  const r = penetracionDe([p]);
  if (r.f === null && r.p === null) return dato("sin dato", "penetración");
  if (r.f === null) return dato(pct(r.p, 1), "penetración Pangea (estimada)");
  return dato(pct(r.f, 1), `penetración Fiberlux${r.p !== null ? `; Pangea ${pct(r.p, 1)} (estimada)` : ""}`);
}
// detalle para "Ver más": de dónde sale cada cifra
function notaPen(p) {
  const r = penetracionDe([p]);
  const partes = [];
  if (r.f !== null) partes.push(`Fiberlux: ${entero(r.act_f)} clientes ÷ ${entero(r.hp_f)} hogares pasados (dato de la red) = ${pct(r.f, 1)}`);
  if (r.p !== null) partes.push(`Pangea: ${entero(r.act_p)} clientes ÷ ${entero(r.hp_p)} hogares estimados = ${pct(r.p, 1)}; el estimado suma las manzanas INEI de su mancha y se corrige con Fiberlux, donde el INEI cuenta 24% más que los hogares pasados reales`);
  return partes.length ? `<div class="nota">Penetración por red. ${partes.join(". ")}.</div>` : "";
}

// el share de OSIPTEL es de junio, antes de vender en Pangea: avisarlo donde Pangea pesa
function notaShare(p) {
  const pg = p.pangea_sel ?? p.pangea;
  if (pg == null || pg < 0.5 || (p.share ?? 0) >= 0.01) return "";
  return `<div class="nota aviso">El share es de OSIPTEL a junio de 2026, antes de que empezáramos a vender en Pangea (agosto): aún no lo refleja. Aquí Pangea hace el ${pct(pg)} de las altas${p.act_p ? ` y ya tiene ${entero(p.act_p)} clientes activos` : ""}.</div>`;
}

// clientes de otros operadores que aún no son fibra (OSIPTEL): oportunidad de migrarlos a nuestra red
function seccionSinFibra(p) {
  const sin = (Number(p.con_coax) || 0) + (Number(p.con_otras) || 0);
  if (!p.con_total) return "";
  return `<div class="f-seccion">Clientes de otros sin fibra (OSIPTEL, ${esc(datos.resumen.osiptel_periodo || "último trimestre")})</div>
    <div class="f-grid">${dato(entero(sin), "conexiones que aún no son fibra")}${dato(pct(p.no_fibra), "de las conexiones del distrito")}${dato(entero(p.migrables), "dentro de nuestra red (estimado)")}
    ${dato(entero(p.coax_claro), "cable coaxial de Claro")}${dato(entero(p.coax_movistar), "cable coaxial de Movistar")}${dato(entero(p.con_otras), "inalámbrico, satelital y otras")}</div>
    <div class="nota">Clientes que ya pagan internet y tienen una tecnología más antigua: se pueden migrar a fibra. "Dentro de nuestra red" = conexiones sin fibra × % de hogares del distrito con nuestra red; es un estimado, OSIPTEL no da la ubicación.</div>`;
}

const arpuDe = (p) => { const v = p.arpu_sel ?? p.arpu; return v ? "S/ " + Number(v).toFixed(1) : "sin dato"; };
const periodoTxt = () => (typeof periodo === "function" ? periodo() : "octubre");

// distrito sin red nuestra (ni planos Fiberlux ni Pangea): se dice de frente, para que los "sin dato" no confundan
const sinRed = (p) => !(Number(p.hp_f) > 0) && !(Number(p.hp_p) > 0);
const notaSinRed = (p) => sinRed(p) ? `<div class="nota"><b>Aquí no tenemos red:</b> ni planos Fiberlux ni Pangea. Los hogares son del Censo 2025 y el mercado (líder y share) de OSIPTEL, junio: sirve para mirar la competencia o una posible expansión, no para vender hoy.</div>` : "";

function fichaDistrito(p) {
  const lider = p.lider ? `<span style="color:${MARCA[p.lider] || "#ccc"};font-weight:700">${esc(p.lider)}</span> ${pct(p.cuota_lider)}` : "sin dato";
  return `<div class="f-titulo">${esc(p.nombre)}</div>
    <div class="f-sub">${esc(p.provincia)} · ${entero(p.hogares)} hogares (Censo 2025)</div>
    <div class="f-grid">
      ${dato(entero(p.altas_sel ?? p.altas), `altas en ${periodoTxt()}`)}${dato(pct(p.peso_sel ?? p.peso, 1), "del total")}${dato(arpuDe(p), "ARPU 1.er mes")}
      ${dato(pct(p.red), "hogares con red")}${datoPen(p)}${dato(pct(p.share, 1), "share OSIPTEL (jun)")}
      ${dato(pct(p.pangea_sel ?? p.pangea), "altas Pangea")}${dato(pct(p.nse), "NSE alto y m. alto")}${dato(lider, "líder")}
    </div>${notaSinRed(p)}${notaShare(p)}${notaPen(p)}
    ${typeof fichaOportunidadDistrito === "function" ? fichaOportunidadDistrito(p) : ""}
    ${seccionSinFibra(p)}
    <div class="f-seccion">Mix de canales, ${periodoTxt()}</div>${barraMix(p.mix_sel !== undefined ? p.mix_sel : p.mix)}
    <div class="f-seccion">Altas efectivas por mes</div>${serieMensual(p.serie_sel ?? p.serie)}
    <div class="f-seccion">Calidad al mes 3</div>${puntosCalidad(p.calidad)}`;
}

function fichaFiber(p) {
  const rez = p.claramente_debajo === true || p.claramente_debajo === "true";
  const sinClientes = p.activo === null || p.activo === undefined;
  const porVender = Math.max(0, (Number(p.hp) || 0) - (Number(p.activo) || 0));
  const bajas = (Number(p.cortado) || 0) + (Number(p.retirado) || 0);
  // rezagado: se dice en altas al mes del propio plano, no en tasas por mil (la alerta ya exige 135 hogares o más)
  const alMes = (t) => (t * porVender / 1000).toFixed(1);
  return `<div class="f-titulo">${esc(p.nombre)}</div>
    ${p.sector_de ? `<div class="f-sub" style="color:#F8C32C">Sector "${esc(p.sector_de)}" del mapa de cobertura: sus ventas y datos son del plano ${esc(p.plano)}</div>` : ""}
    <div class="f-sub">Plano Fiberlux ${esc(p.plano)} · ${esc(p.tipo || "sin dato")}${p.edad != null ? " · " + p.edad + " años" : ""}</div>
    ${sinClientes ? "<div class='alerta'>Mancha sin clientes aún en la base de clientes (edificio o zona nueva).</div>" : `
    <div class="f-grid">
      ${dato(entero(p.hp), "hogares pasados")}${dato(entero(p.activo), "clientes activos hoy (base de clientes)")}${dato(pct(p.pen, 1), "penetración")}
      ${dato(entero(porVender), "hogares que aún no son clientes")}${dato(entero(p.altas_oct), "altas en octubre")}${dato(pct(p.pct_alto), "NSE alto y medio alto")}
      ${bajas ? dato(entero(bajas), "cortados o retirados (base de clientes)") : ""}${Number(p.pct_pangea) > 0 ? dato(pct(p.pct_pangea), "del área también con Pangea") : ""}
    </div>`}
    ${rez && p.ritmo != null && p.meta_conservadora != null ? `<div class="alerta"><b>Plano que se queda atrás:</b> de agosto a octubre vendió ${alMes(p.ritmo)} altas al mes; un plano parecido de su zona, con sus mismos hogares por vender, vende ${alMes(p.meta_conservadora)}.</div>` : ""}
    <div class="nota">Base de clientes: todos los clientes del plano a la fecha (Solicitud del 25.11), también los vendidos antes de 2026. Los puntos del mapa son solo las altas de 2026 con coordenada.</div>
    ${dentro(p)}`;
}

function fichaPangea(p) {
  return `<div class="f-titulo">Pangea ${esc(p.codigo)}</div>
    <div class="f-sub">Nodo ${esc(p.nodo || "sin dato")} · ${esc(p.nombre_zona || "")}</div>
    <div class="f-grid">
      ${dato(entero(p.hogares_est), "hogares (suma de sus manzanas, INEI)")}${dato(entero(p.activo), "clientes activos hoy (base de clientes)")}${dato(pct(p.pen, 1), "penetración")}
      ${dato(entero(p.altas_oct), "altas en octubre")}${dato(pct(p.pct_alto), "NSE alto y medio alto")}${Number(p.pct_area_con_fiberlux) > 0 ? dato(pct(p.pct_area_con_fiberlux), "del área también con Fiberlux") : ""}
    </div>
    <div class="nota">Pangea se vende desde agosto de 2026. Base de clientes: Solicitud del 25.11.</div>
    ${dentro(p)}`;
}

// altas de 2026 registradas con el plano; solo avisa si sus coordenadas caen fuera (registro dudoso)
function dentro(p) {
  const reg = Number(p.altas_plano || 0), prop = Number(p.propias_dentro || 0);
  if (!reg) return "";
  const aviso = reg >= 3 && prop < reg / 2
    ? `<div class="alerta">${prop ? `De ${entero(reg)} altas registradas con este plano, solo ${entero(prop)} tienen su coordenada dentro del plano.` : `Ninguna de las ${entero(reg)} altas registradas con este plano tiene su coordenada dentro del plano.`} Revisar el plano asignado al registrar la venta.</div>` : "";
  return `<div class="f-seccion">Altas de enero a octubre</div>
    <div class="f-grid">${dato(entero(reg), "registradas con este plano")}${dato(entero(prop), "con su coordenada dentro del plano")}</div>${aviso}`;
}

function fichaManzana(p, distrito) {
  const zona = [p.n ? `nodo Pangea ${esc(p.n)}` : "", p.p ? `plano Fiberlux ${esc(p.p)}` : ""].filter(Boolean).join(" · ");
  const vend = p.h > 0 ? pct(p.a / p.h, 1) : "sin dato";
  return `<div class="f-titulo">Manzana · ${MANZANA.cortos[p.v]}</div>
    <div class="f-sub">${esc(distrito || "")}${zona ? " · " + zona : ""}</div>
    <div class="f-grid">${dato(entero(p.h), p.aj ? `hogares (ajustado al HP del plano; INEI ${entero(p.hi)})` : "hogares (estimado INEI)")}${dato(entero(p.a), "altas en 2026")}${dato(vend, "de sus hogares vendido")}
    ${dato(entero(Math.max(0, (Number(p.h) || 0) - (Number(p.a) || 0))), "hogares sin venta")}${dato(esc(p.e), "NSE (INEI)")}</div>
    <div class="nota">Red: ${esc(p.r)}. Hogares estimados por manzana del INEI; que no tengan venta nuestra no significa que no tengan internet de otro operador.</div>`;
}

function fichaDistritoCompacta(p) {
  const lider = p.lider ? `<span style="color:${MARCA[p.lider] || "#ccc"};font-weight:700">${esc(p.lider)}</span> ${pct(p.cuota_lider)}` : "sin dato";
  return `<div class="f-titulo">${esc(p.nombre)}</div>
    <div class="f-sub">${esc(p.provincia)} · ${entero(p.hogares)} hogares (Censo 2025)</div>
    <div class="f-grid">
      ${dato(entero(p.altas_sel ?? p.altas), `altas en ${periodoTxt()}`)}${p.lima ? dato(pct(p.pangea_sel ?? p.pangea), "de ellas en Pangea") : dato(pct(p.mix_sel ? json(p.mix_sel)[0] : null), "de ellas por Campo")}${dato(lider, "líder (OSIPTEL jun)")}
      ${dato(pct(p.red), "hogares con red")}${datoPen(p)}${dato(pct(p.share, 1), "share OSIPTEL (jun)")}
    </div>${notaSinRed(p)}${notaShare(p)}
    <div class="f-seccion">Mix de canales, ${periodoTxt()}</div>${barraMix(p.mix_sel !== undefined ? p.mix_sel : p.mix)}
    <details class="mas"><summary>Ver más del distrito: oportunidad, altas por mes y calidad</summary>
      <div class="f-grid">${dato(pct(p.peso_sel ?? p.peso, 1), "del total de altas")}${dato(arpuDe(p), "ARPU 1.er mes")}${dato(entero(p.op_sin_internet), "sin internet fijo (estimado)")}</div>
      ${notaPen(p)}
      ${typeof fichaOportunidadDistrito === "function" ? fichaOportunidadDistrito(p) : ""}
      ${seccionSinFibra(p)}
      <div class="f-seccion">Altas efectivas por mes</div>${serieMensual(p.serie_sel ?? p.serie)}
      <div class="f-seccion">Calidad al mes 3</div>${puntosCalidad(p.calidad)}
    </details>`;
}

// ¿el punto cae dentro del polígono? (rayo; sirve para Polygon y MultiPolygon de la tesela)
function dentroDe(lon, lat, geom) {
  const polis = geom.type === "Polygon" ? [geom.coordinates] : geom.type === "MultiPolygon" ? geom.coordinates : [];
  return polis.some((anillos) => anillos.reduce((dentro, anillo, k) => {
    let c = false;
    for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
      const [xi, yi] = anillo[i], [xj, yj] = anillo[j];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) c = !c;
    }
    return k === 0 ? c : dentro && !c;  // el primer anillo es el borde; los demás, huecos
  }, false));
}

// distancia aproximada en metros de un punto al borde del polígono (para las altas con la coordenada en la calle)
function metrosAlBorde(lon, lat, geom) {
  const kx = 111320 * Math.cos((lat * Math.PI) / 180), ky = 110540;
  const anillos = geom.type === "Polygon" ? geom.coordinates : geom.coordinates.flat();
  let min = Infinity;
  anillos.forEach((an) => {
    for (let i = 1; i < an.length; i++) {
      const ax = (an[i - 1][0] - lon) * kx, ay = (an[i - 1][1] - lat) * ky, bx = (an[i][0] - lon) * kx, by = (an[i][1] - lat) * ky;
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      const u = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
      min = Math.min(min, Math.hypot(ax + u * dx, ay + u * dy));
    }
  });
  return min;
}

// altas activadas de 2026 de la manzana: coordenada dentro o en la calle a menos de 25 m (mismo criterio que la
// cifra "altas en 2026"; sin los filtros de meses o canales). Una alta en la calle entre dos manzanas puede
// aparecer en ambas; la cifra de arriba la cuenta solo en la más cercana.
function altasEnManzana(geom) {
  if (!geom || typeof datos === "undefined") return [];
  const xs = (geom.type === "Polygon" ? geom.coordinates : geom.coordinates.flat()).flat();
  const lons = xs.map((c) => c[0]), lats = xs.map((c) => c[1]);
  const m = 0.00025;  // unos 25 m
  const [x0, x1, y0, y1] = [Math.min(...lons) - m, Math.max(...lons) + m, Math.min(...lats) - m, Math.max(...lats) + m];
  return datos.altas.filas.filter((r) => r[0] >= x0 && r[0] <= x1 && r[1] >= y0 && r[1] <= y1
    && (dentroDe(r[0], r[1], geom) || metrosAlBorde(r[0], r[1], geom) < 25));
}

// sección completa de la manzana tocada: hogares, venta y cómo están hoy sus clientes.
// Los clientes son las mismas altas de "altas en 2026" (coordenada en la manzana o en su calle a menos de 25 m,
// cada alta asignada a una sola manzana).
// manzana fuera de nuestra red (capa manzanas_fuera): NSE, hogares y distancia a la red; sin venta posible hoy
function seccionFuera(p) {
  const buena = Number(p.b) === 1;
  return `<div class="manzana-sec">
    <div class="f-titulo"><span class="chip-nivel" style="background:${FUERA.colores[buena ? 1 : 0]}"></span>Manzana fuera de nuestra red</div>
    <div class="f-sub">NSE ${esc(p.e)} (INEI) · ni plano Fiberlux ni Pangea</div>
    <div class="f-grid">
      ${dato(entero(p.h), "hogares (estimado al Censo 2025)")}${dato(esc(p.e), "NSE de la manzana")}${dato(Number(p.d) > 0 ? `${entero(p.d)} m` : "al borde", "a la red más cercana")}
    </div>
    <div class="nota">${buena ? "NSE medio o más: demanda para cuando llegue la red." : "NSE bajo el medio."} La distancia es en línea recta hasta la mancha Fiberlux o Pangea más cercana.</div>
  </div>`;
}

function seccionManzana(p) {
  const n = (v) => Number(v) || 0;
  const vend = p.h > 0 ? p.a / p.h : null;
  const m3 = n(p.mc) ? n(p.ms) / n(p.mc) : null;
  const ajustado = p.aj && Math.round(p.hi) !== Math.round(p.h);
  const ancho = vend === null ? 0 : Math.min(100, 100 * vend);
  // hogares que aún no compraron, en cualquier NSE; la cifra de oportunidad (p.s) solo cuenta NSE medio o más
  const sinVenta = Math.max(0, n(p.h) - n(p.a));
  const fueraOport = sinVenta > 0 && n(p.s) === 0;
  // más altas que hogares estimados: el estimado se queda corto (edificios con varios departamentos)
  const corto = n(p.a) > n(p.h);
  return `<div class="manzana-sec">
    <div class="f-titulo"><span class="chip-nivel" style="background:${MANZANA.colores[p.v]}"></span>Manzana · ${MANZANA.cortos[p.v]}</div>
    <div class="f-sub">NSE ${esc(p.e)} (INEI) · red ${esc(p.r)}${p.p ? ` · plano ${esc(p.p)}` : ""}${p.n ? ` · nodo ${esc(typeof Oport !== "undefined" ? Oport.nombreZona({ id: p.n }, "pangea") : p.n)}` : ""}</div>
    <div class="f-grid">
      ${dato(entero(p.h), ajustado ? `hogares (ajustado al HP; estimado ${entero(p.hi)})` : "hogares (estimado al Censo 2025)")}${dato(entero(p.a), "altas en 2026")}${dato(corto ? "100% (tope)" : vend === null ? "sin dato" : pct(vend, 1), "de sus hogares ya vendido")}
      ${dato(corto ? "No estimable" : entero(sinVenta), fueraOport ? "hogares sin venta (NSE bajo el medio: no suman a la oportunidad)" : "hogares sin venta")}${dato(esc(p.e), "NSE de la manzana")}${dato(esc(p.r), "red que llega")}
    </div>
    <div class="avance"><div style="width:${ancho}%"></div></div>
    <div class="avance-rot"><span>vendido ${entero(p.a)}</span><span>${corto ? `estimado ${entero(p.h)} hogares` : `sin venta ${entero(sinVenta)}`}</span></div>
    ${corto ? `<div class="nota aviso">${entero(p.a)} altas y ${entero(p.h)} hogares estimados: el estimado se queda corto (edificios). Manzana muy trabajada.</div>` : ""}
    <div class="nota">Por manzana se ve lo vendido en 2026, no la penetración: los clientes de antes de 2026 no tienen coordenada en la base de activaciones.</div>
    ${n(p.a) ? `<div class="f-seccion">${n(p.a) === 1 ? "Esa alta, hoy" : `Esas ${entero(p.a)} altas, hoy`}</div>
    <div class="f-grid">
      ${dato(entero(p.ac), "activas")}${dato(entero(p.cr), "cortadas o retiradas")}${dato(m3 === null ? "aún no" : pct(m3), m3 === null ? "llegan al mes 3" : `seguían activas al mes 3 (de ${entero(p.mc)} que ya llegaron)`)}
      ${dato(entero(p.pg), "en red Pangea")}${dato(entero(n(p.a) - n(p.pg)), "en red Fiberlux")}
    </div>` : ""}
    <div class="nota">Hogares estimados por manzana: los del Censo 2017 por estrato (INEI), llevados al Censo 2025 con el crecimiento de su distrito${ajustado ? " y recortados para no pasar los hogares pasados del plano Fiberlux" : ""}. Que no tengan venta nuestra no significa que no tengan internet de otro operador. Altas: coordenada en la manzana o en su calle (a menos de 25 m), cada una en una sola manzana.</div>
  </div>`;
}

function lineaManzana(p) {
  const vend = p.h > 0 ? pct(p.a / p.h, 1) : "sin dato";
  return `<div class="linea-manzana"><b>Manzana · ${MANZANA.cortos[p.v]}</b><br>NSE ${esc(p.e)} · ${entero(p.h)} hogares (${p.aj ? "ajustado al HP del plano" : "estimado INEI"}) · ${entero(p.a)} altas en 2026 (${vend}) · ${entero(Math.max(0, (Number(p.h) || 0) - (Number(p.a) || 0)))} sin venta</div>`;
}

function fichaZonaLima(nombre, ps) {
  const suma = (k) => ps.reduce((t, p) => t + (Number(p[k]) || 0), 0);
  const altas = ps.reduce((t, p) => t + (Number(p.altas_sel ?? p.altas) || 0), 0);
  const totMix = ps.reduce((t, p) => t + (p.mix_altas || 0), 0);
  const mix = [0, 1, 2, 3, 4].map((i) => ps.reduce((t, p) => t + (p.mix_sel ? json(p.mix_sel)[i] * (p.mix_altas || 0) : 0), 0) / (totMix || 1));
  const pen = penetracionDe(ps);
  const conM = (p) => (Number(p.op_manzanas) || 0) + (Number(p.trabajadas) || 0) > 0;
  const lima = ps.some(conM), prov = ps.some((p) => !conM(p));
  // oportunidad de cada distrito: por manzana donde hay plano del INEI; por plano (hogares pasados sin cliente) donde no
  const oport = (p) => (conM(p) ? p.op_hogares : p.hp_sin_cliente);
  const rotOport = lima && prov ? "Oportunidad" : lima ? "Con red, sin venta" : "Pasados sin cliente";
  // solo distritos con venta o con red (en provincias hay muchos distritos rurales sin nada)
  const conAlgo = ps.filter((p) => (p.altas_sel ?? p.altas ?? 0) > 0 || (oport(p) || 0) > 0);
  const filas = [...conAlgo].sort((x, y) => (y.altas_sel ?? y.altas ?? 0) - (x.altas_sel ?? x.altas ?? 0)).map((p) =>
    `<tr><td>${esc(p.nombre)}</td><td>${entero(p.altas_sel ?? p.altas)}</td><td>${penetracionDe([p]).f === null ? "·" : pct(penetracionDe([p]).f, 1)}</td><td>${entero(oport(p))}</td></tr>`).join("");
  const oportTot = lima && !prov ? dato(entero(suma("op_hogares")), "hogares con red y sin venta en 2026")
    : !lima ? dato(entero(suma("hp_sin_cliente")), "hogares pasados que aún no son clientes")
    : dato(entero(ps.filter(conM).reduce((t, p) => t + (Number(p.op_hogares) || 0), 0)), "con red y sin venta (distritos con manzanas INEI)");
  const sub = !prov ? "oportunidad por manzana" : !lima ? "oportunidad por plano (sin manzanas INEI)" : "por manzana donde hay plano del INEI; por plano donde no";
  return `<div class="f-titulo">${esc(nombre)}</div><div class="f-sub">${ps.length} distritos (${conAlgo.length} con venta o red) · ${sub}</div>
    <div class="f-grid">${dato(entero(altas), `altas en ${typeof periodo === "function" ? periodo() : "octubre"}`)}${dato(pct(suma("peso_sel"), 1), "del total")}${dato(pen.f === null ? "sin dato" : pct(pen.f, 1), `penetración Fiberlux${pen.p !== null ? `; Pangea ${pct(pen.p, 1)} (est.)` : ""}`)}
      ${dato(entero(pen.act), "clientes activos")}${dato(entero(pen.hog), "hogares con red")}${oportTot}</div>
    <div class="f-seccion">Mix de canales, ${typeof periodo === "function" ? periodo() : "octubre"}</div>${barraMix(totMix ? mix : null)}
    <div class="f-seccion">Distritos</div>
    <table class="tabla"><thead><tr><th>Distrito</th><th>Altas</th><th>Penetración</th><th>${rotOport}</th></tr></thead><tbody>${filas}</tbody></table>`;
}

window.Ficha = { fichaDistrito, fichaFiber, fichaPangea, MARCA, CANAL_COLOR, pct, entero, esc };
