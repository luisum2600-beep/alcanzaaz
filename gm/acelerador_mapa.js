// Control del acelerador en el mapa de gerencia (23.12.2026, Luis: "medir cómo va el incentivo, quiénes están en sus planos,
// si están o no ahí; tener el control de eso"). Va dentro de la pestaña En campo, debajo del buscador de vendedor.
// Lee public.gps_acelerador_control (solo lectura): para cada uno de los 30, dónde está ahora contra sus 3 planos y, en el
// día elegido, minutos con señal y minutos dentro de sus planos. Misma vara que ve el vendedor en su AlcanZAAZ: dentro = a
// 50 m o menos de alguno de sus planos; minutos = huecos de 5 minutos o menos, de 08:00 a 19:59.
(function () {
  "use strict";
  const CADA_MS = 60000;
  const VACIO = { type: "FeatureCollection", features: [] };
  const CERCA_M = 1000, SIN_SENAL_MIN = 15;
  const EST = {
    plano: ["#22C55E", "En su plano"],
    cerca: ["#F8C32C", "Cerca (a menos de 1 km)"],
    lejos: ["#EF4444", "Lejos de sus planos"],
    sin: ["#6B7280", "Sin señal ahora"],
  };
  const hoyLima = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
  const st = { ver: true, fecha: hoyLima(), datos: null, sel: null, filtro: null, busca: { dni: "", sup: "" } };
  const sinTilde = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  // lo que se eligió en el buscador de arriba (una persona o un equipo)
  const enBusqueda = (x) => (!st.busca.dni || String(x.dni) === st.busca.dni) && (!st.busca.sup || sinTilde(x.supervisor) === sinTilde(st.busca.sup));
  let reloj = null;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const hm = (min) => (min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}` : `${min} min`);
  const km = (m) => (m >= 1000 ? `${(m / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })} km` : `${m} m`);

  async function rpc(fn, cuerpo) {
    const U = Paquete.ubicaciones();
    if (!U) throw new Error("sin conexión");
    const r = await fetch(`${U.buzon.url}/rest/v1/rpc/${fn}`, { method: "POST",
      headers: { apikey: U.buzon.llave, "Content-Type": "application/json" }, body: JSON.stringify({ p_token: U.lector, ...cuerpo }) });
    if (!r.ok) throw new Error("respuesta " + r.status);
    return r.json();
  }

  // estado de ahora: solo cuenta si la última ubicación tiene 15 minutos o menos
  const estado = (x) => {
    const a = x.ahora;
    if (!a || a.hace_min > SIN_SENAL_MIN) return "sin";
    if (a.plano) return "plano";
    return a.m <= CERCA_M ? "cerca" : "lejos";
  };
  const todos = () => (st.datos && st.datos.vendedores) || [];
  const vendedores = () => todos().filter(enBusqueda);

  function pintarMapa() {
    if (!mapa.getSource("acel-planos")) return;
    const v = vendedores(), hoy = st.datos && st.datos.hoy;
    const ver = (x) => !st.sel || x.dni === st.sel;
    // solo en la pestaña En campo; sin señal no se dibuja salvo que se pida (como los desconectados de En campo)
    const tab = document.getElementById("gl-tab-campo");
    const on = st.ver && (!tab || tab.getAttribute("aria-selected") === "true");
    const conPunto = (x) => estado(x) !== "sin" || st.sel === x.dni || st.filtro === "sin";
    mapa.getSource("acel-planos").setData(!on ? VACIO : { type: "FeatureCollection", features: v.filter(ver).flatMap((x) =>
      x.planos.map((p) => ({ type: "Feature", geometry: p.geom, properties: { o: String(p.orden), sel: st.sel ? 1 : 0 } }))) });
    mapa.getSource("acel-ellos").setData(!on || !hoy ? VACIO : { type: "FeatureCollection", features: v.filter((x) => x.ahora && ver(x) && conPunto(x)).map((x) => ({
      type: "Feature", geometry: { type: "Point", coordinates: [x.ahora.lng, x.ahora.lat] },
      properties: { e: estado(x), n: String(x.nombre).split(",")[0] } })) });
    ["acel-planos-fondo", "acel-planos-borde", "acel-planos-num", "acel-ellos-pts", "acel-ellos-nom"].forEach((id) =>
      mapa.setLayoutProperty(id, "visibility", on ? "visible" : "none"));
  }

  function enfocar(x) {
    const cs = x.planos.flatMap((p) => (p.geom.type === "Polygon" ? p.geom.coordinates.flat() : p.geom.coordinates.flat(2)));
    if (x.ahora && x.ahora.hace_min <= 120) cs.push([x.ahora.lng, x.ahora.lat]);
    if (!cs.length) return;
    const b = cs.reduce((a, c) => [[Math.min(a[0][0], c[0]), Math.min(a[0][1], c[1])], [Math.max(a[1][0], c[0]), Math.max(a[1][1], c[1])]],
      [[cs[0][0], cs[0][1]], [cs[0][0], cs[0][1]]]);
    mapa.fitBounds(b, { padding: 80, maxZoom: 16 });
  }

  function pintarPanel() {
    const caja = document.getElementById("acel-cuerpo");
    if (!caja) return;
    caja.textContent = "";
    if (st.datos === null) { caja.append(el("div", "cm-nota", "Cargando…")); return; }
    if (st.datos === "error") { caja.append(el("div", "cm-nota", "No se pudo leer el acelerador; se reintenta en un minuto.")); return; }
    const v = vendedores(), hoy = st.datos.hoy;
    if (!todos().length) { caja.append(el("div", "cm-nota", "Ese día no corre el acelerador (va del 23 al 31.12).")); return; }
    if (!v.length) { caja.append(el("div", "cm-nota", "Nadie de tu búsqueda está en el acelerador.")); return; }
    const n = (e) => v.filter((x) => estado(x) === e).length;
    const pisaron = v.filter((x) => x.en_planos_min > 0).length, acepto = v.filter((x) => x.acepto).length;
    const minP = v.reduce((s, x) => s + x.en_planos_min, 0), minS = v.reduce((s, x) => s + x.senal_min, 0);
    if (hoy) {
      const kp = el("div", "gps-kpis acel-kpis");
      for (const k of ["plano", "cerca", "lejos", "sin"]) {
        const d = el("button", "acel-kpi"); d.type = "button"; d.style.setProperty("--c", EST[k][0]);
        d.setAttribute("aria-pressed", String(st.filtro === k));
        d.append(el("b", null, String(n(k))), el("span", null, EST[k][1]));
        d.addEventListener("click", () => { st.filtro = st.filtro === k ? null : k; pintarPanel(); });
        kp.append(d);
      }
      kp.title = "Ahora mismo, de los " + v.length + ". Clic en una cifra para ver solo a esos.";
      caja.append(kp);
    }
    const dia = el("div", "acel-dia", `${hoy ? "Hoy" : "Ese día"}: ${pisaron} de ${v.length} pisaron sus planos · ${minS ? Math.round(minP / minS * 100) : 0}% de su tiempo con señal estuvo ahí`);
    dia.title = `${hm(minP)} dentro de sus planos de ${hm(minS)} con señal · ${acepto} aceptaron en la web`;
    caja.append(dia);
    const lista = el("div", "acel-lista");
    const filas = v.filter((x) => !hoy || !st.filtro || estado(x) === st.filtro);
    for (const x of filas) {
      const e = hoy ? estado(x) : null;
      const b = el("button", "acel-fila"); b.type = "button"; b.setAttribute("aria-pressed", String(st.sel === x.dni));
      const tit = el("div", "acel-tit");
      if (e) { const pto = el("span", "acel-pto"); pto.style.setProperty("--c", EST[e][0]); tit.append(pto); }
      tit.append(el("b", null, x.nombre));
      if (x.acepto) tit.append(el("span", "acel-ok", "aceptó"));
      const ahora = !e ? "" : e === "sin" ? (x.ahora ? `sin señal hace ${hm(x.ahora.hace_min)}` : "sin señal hoy")
        : e === "plano" ? `en su plano ${x.ahora.plano}` : `a ${km(x.ahora.m)} de sus planos`;
      const pct = x.senal_min ? Math.round(x.en_planos_min / x.senal_min * 100) : 0;
      b.append(tit,
        el("span", "gps-sub", `${x.supervisor || ""}${ahora ? " · " + ahora : ""}`),
        el("span", "gps-sub", x.en_planos_min ? `En sus planos ${hm(x.en_planos_min)} de ${hm(x.senal_min)} con señal (${pct}%) · ${x.entro} a ${x.salio}`
          : `No pisó sus planos · ${hm(x.senal_min)} con señal`),
        el("span", "gps-sub acel-planos-txt", x.planos.map((p) => `${p.orden}. ${p.plano}`).join(" · ")));
      b.addEventListener("click", () => {
        st.sel = st.sel === x.dni ? null : x.dni;
        pintarPanel(); pintarMapa();
        if (st.sel) enfocar(x);
      });
      lista.append(b);
    }
    if (!filas.length) lista.append(el("div", "cm-nota", "Nadie en ese grupo ahora."));
    caja.append(lista);
  }

  document.addEventListener("gm-filtro", (e) => { st.busca = { dni: e.detail.dni || "", sup: e.detail.sup || "" }; st.sel = null; pintarPanel(); pintarMapa(); });

  async function leer() {
    try {
      st.datos = await rpc("gps_acelerador_control", { p_fecha: st.fecha });
      if (st.sel && !vendedores().some((x) => x.dni === st.sel)) st.sel = null;
    } catch (e) { st.datos = "error"; }
    pintarPanel(); pintarMapa();
  }

  function panel() {
    const s = el("div", "acel-panel");
    s.append(el("h3", null, "Acelerador: ¿están en sus planos?"));
    const sw = el("label", "cm-sw");
    const i = el("input"); i.type = "checkbox"; i.checked = st.ver;
    i.addEventListener("change", () => { st.ver = i.checked; pintarMapa(); });
    sw.append(i, el("span", null, "Ver sus planos en el mapa"));
    const f = el("input", "gps-fecha"); f.type = "date"; f.value = st.fecha; f.min = "2026-12-23"; f.max = hoyLima();
    f.setAttribute("aria-label", "Día del acelerador");
    f.addEventListener("change", () => { if (!f.value) return; st.fecha = f.value; st.datos = null; st.sel = null; st.filtro = null; pintarPanel(); leer(); });
    const cuerpo = el("div"); cuerpo.id = "acel-cuerpo";
    s.title = "En su plano = a 50 m o menos de alguno de sus 3 planos, la misma vara que ve el vendedor. Minutos: de 08:00 a 19:59, solo los tramos con señal seguida (huecos de 5 minutos o menos). Clic en un vendedor: sus planos y dónde está; otro clic, todos.";
    s.append(sw, f, cuerpo);
    const ancla = document.querySelector(".gps-panel .gps-dia");
    ancla.before(s);
  }

  function capas() {
    mapa.addSource("acel-planos", { type: "geojson", data: VACIO });
    mapa.addSource("acel-ellos", { type: "geojson", data: VACIO });
    mapa.addLayer({ id: "acel-planos-fondo", type: "fill", source: "acel-planos", paint: { "fill-color": "#F8C32C", "fill-opacity": ["case", ["==", ["get", "sel"], 1], 0.35, 0.18] } });
    mapa.addLayer({ id: "acel-planos-borde", type: "line", source: "acel-planos", paint: { "line-color": "#F8C32C", "line-width": 2 } });
    mapa.addLayer({ id: "acel-planos-num", type: "symbol", source: "acel-planos", minzoom: 13, layout: {
      "text-field": ["get", "o"], "text-font": ["Montserrat SemiBold", "Open Sans Bold", "Noto Sans Regular"], "text-size": 14 },
      paint: { "text-color": "#0d0c22", "text-halo-color": "#F8C32C", "text-halo-width": 2 } });
    mapa.addLayer({ id: "acel-ellos-pts", type: "circle", source: "acel-ellos", paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 7, 14, 10, 17, 13],
      "circle-color": ["match", ["get", "e"], ...Object.entries(EST).flatMap(([k, [c]]) => [k, c]), "#999"],
      "circle-stroke-color": "#F8C32C", "circle-stroke-width": 3 } });
    mapa.addLayer({ id: "acel-ellos-nom", type: "symbol", source: "acel-ellos", minzoom: 11, layout: {
      "text-field": ["get", "n"], "text-font": ["Montserrat SemiBold", "Open Sans Bold", "Noto Sans Regular"], "text-size": 11, "text-offset": [0, 1.4], "text-anchor": "top" },
      paint: { "text-color": "#F8C32C", "text-halo-color": "#0d0c22", "text-halo-width": 1.6 } });
  }

  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest(".gl-tab")) setTimeout(() => { try { pintarMapa(); } catch (x) { /* aún sin mapa */ } }, 0); });

  Paquete.listo.then((p) => {
    if (!p.ubicaciones) return;   // solo gerencia (token de lectura)
    let listo = false;
    const espera = setInterval(() => {
      if (listo || typeof mapa === "undefined" || !mapa || !document.querySelector(".gps-panel .gps-dia")) return;
      try { capas(); } catch (e) { return; }   // el mapa aún no acepta capas: se reintenta
      listo = true; clearInterval(espera);
      panel(); pintarPanel(); leer();
      reloj = setInterval(() => { if (st.fecha === hoyLima()) leer(); }, CADA_MS);
    }, 1000);
  }).catch(() => { /* el aviso ya lo muestra paquete.js */ });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && reloj && st.fecha === hoyLima()) leer(); });
})();
