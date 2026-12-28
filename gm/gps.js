// Vendedores en campo (en vivo) con Traccar Client (10.12.2026). Reemplaza la prueba de ubicación desde la web.
// Lee public.gps_live cada 30 segundos (token de gerencia) y dibuja a cada vendedor con el color de su estado; la ficha trae
// la hora del último reporte, la batería, el estado de zona y "Ver ruta de hoy" (public.gps_history).
// "Recorridos por día" (11.12.2026): elegir una fecha, ver quién tiene recorrido ese día (public.gps_recorridos) y dibujarlo.
(function () {
  "use strict";
  const CADA_MS = 20000;   // apenas un celular envía, el vendedor aparece en menos de 20 segundos
  const VACIO = { type: "FeatureCollection", features: [] };
  const ESTADOS = {
    ONLINE: ["#22C55E", "En su zona"],
    OUT_OF_ZONE: ["#EF4444", "Fuera de zona"],
    LOW_BATTERY: ["#F59E0B", "Batería o GPS bajo"],
    OFFLINE: ["#6B7280", "Desconectado (más de 15 min)"],
  };
  // ahorro de batería: precisión media (wifi y antenas; GPS solo si hace falta), envía cada 100 m recorridos o cada 3 min quieto
  const PARAMS_APP = { frecuencia: 180, distancia: 100, precision: "media", latido: 300, parada: "apagada" };
  const hoyLima = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
  const hora = (t) => new Date(t).toLocaleTimeString("es-PE", { timeZone: "America/Lima", hour: "2-digit", minute: "2-digit", hour12: false });
  const st = { ver: true, estados: new Set(Object.keys(ESTADOS)), q: "", sup: "", abiertos: new Set(), datos: null, ruta: null, fecha: hoyLima(), recorridos: null, rutaId: null };
  let reloj = null;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hace = (t) => {
    const min = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / 60000));
    return min < 1 ? "hace menos de 1 min" : min < 60 ? `hace ${min} min` : `hace ${Math.floor(min / 60)} h ${min % 60} min`;
  };

  async function rpc(fn, cuerpo) {
    const U = Paquete.ubicaciones();
    if (!U) throw new Error("sin conexión");
    const r = await fetch(`${U.buzon.url}/rest/v1/rpc/${fn}`, { method: "POST",
      headers: { apikey: U.buzon.llave, "Content-Type": "application/json" }, body: JSON.stringify({ p_token: U.lector, ...cuerpo }) });
    if (!r.ok) throw new Error("respuesta " + r.status);
    return r.json();
  }

  // sin tildes ni mayúsculas (Luis, 27.12.2026: "el buscador no filtra a lo que quiero buscar": "huaman" no hallaba "Huamán")
  const sinTilde = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const coincide = (x) => {
    const q = sinTilde(st.q);
    if (st.sup && sinTilde(x.supervisor) !== sinTilde(st.sup)) return false;
    return !q || sinTilde(x.nombre).includes(q) || String(x.dni || "").includes(q);
  };
  function filtrados() {
    const v = (st.datos && st.datos.vendedores) || [];
    return v.filter((x) => st.estados.has(x.estado) && coincide(x));
  }

  function pintar() {
    if (!mapa.getSource("gps-vivo")) return;
    const lista = st.ver ? filtrados() : [];
    mapa.getSource("gps-vivo").setData({ type: "FeatureCollection", features: lista.map((x) => ({
      type: "Feature", geometry: { type: "Point", coordinates: [x.lng, x.lat] }, properties: { id: x.id, e: x.estado, n: x.nombre, s: x.sospechoso ? 1 : 0 } })) });
    mapa.getSource("gps-ruta").setData(st.ver && st.ruta ? st.ruta : VACIO);
    // estela: el recorrido de la última hora de cada vendedor (los puntos que guardó el servidor), para ver hacia dónde se mueve
    mapa.getSource("gps-estela").setData({ type: "FeatureCollection", features: lista.filter((x) => (x.estela || []).length > 1).map((x) => ({
      type: "Feature", properties: { e: x.estado }, geometry: { type: "LineString", coordinates: [...x.estela, [x.lng, x.lat]] } })) });
    ["gps-vivo-pts", "gps-vivo-nom", "gps-ruta-linea", "gps-ruta-pts", "gps-ruta-hora", "gps-estela-linea"].forEach((id) => mapa.setLayoutProperty(id, "visibility", st.ver ? "visible" : "none"));
    // contadores: activos (reportan), en zona, fuera de zona, desconectados (ya reportaban y llevan más de 15 min sin hacerlo);
    // los que aún no conectan Traccar van aparte en la línea de estado, para no inflar los desconectados
    const v = (st.datos && st.datos.vendedores) || [], sin = (st.datos && st.datos.sin_reporte) || [];
    const n = (e) => v.filter((x) => x.estado === e).length;
    const kp = { activos: v.length - n("OFFLINE"), zona: n("ONLINE") + n("LOW_BATTERY"), fuera: n("OUT_OF_ZONE"), descon: n("OFFLINE") };
    for (const k in kp) { const b = document.querySelector(`[data-gps-kpi="${k}"] b`); if (b) b.textContent = kp[k].toLocaleString("en-US"); }
    pintarEquipo();
    const msg = document.getElementById("gps-estado");
    if (msg) msg.textContent = st.datos ? `Actualizado ${new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })} · ${v.length} conectados hoy · ${sin.length} aún sin conectar Traccar` : "Cargando…";
  }


  // lista del equipo por supervisor (Luis, 27.12.2026): quién está conectado, hace cuánto y si está en su zona; clic en un
  // nombre lo muestra en el mapa y clic en un supervisor muestra a su equipo
  const ORDEN_EST = { ONLINE: 0, OUT_OF_ZONE: 1, LOW_BATTERY: 2, OFFLINE: 3 };
  function pintarEquipo() {
    const caja = document.getElementById("gps-equipo");
    if (!caja) return;
    caja.textContent = "";
    const v = ((st.datos && st.datos.vendedores) || []).filter(coincide);
    if (!st.datos) { caja.append(el("div", "cm-nota", "Cargando…")); return; }
    if (!v.length) { caja.append(el("div", "cm-nota", "Nadie de tu búsqueda tiene Traccar.")); return; }
    const porSup = new Map();
    for (const x of v) { const k = x.supervisor || "Sin supervisor"; if (!porSup.has(k)) porSup.set(k, []); porSup.get(k).push(x); }
    const conectado = (x) => x.estado !== "OFFLINE";
    const grupos = [...porSup].sort((a, b) => b[1].filter(conectado).length - a[1].filter(conectado).length || a[0].localeCompare(b[0]));
    const buscando = !!(st.q.trim() || st.sup);
    for (const [sup, xs] of grupos) {
      const ab = buscando || st.abiertos.has(sup), con = xs.filter(conectado).length;
      const h = el("button", "gps-eq-sup"); h.type = "button"; h.setAttribute("aria-expanded", String(ab));
      h.append(el("span", "gps-eq-fl", ab ? "▾" : "▸"), el("b", null, sup), el("span", "gps-eq-n", `${con} de ${xs.length}`));
      h.title = `${con} conectados de ${xs.length} con Traccar · clic para abrir y ver a su equipo en el mapa`;
      h.addEventListener("click", () => {
        if (st.abiertos.has(sup)) st.abiertos.delete(sup); else { st.abiertos.add(sup); verEquipo(xs); }
        pintarEquipo();
      });
      caja.append(h);
      if (!ab) continue;
      const filas = [...xs].sort((a, b) => ORDEN_EST[a.estado] - ORDEN_EST[b.estado] || new Date(b.ultimo) - new Date(a.ultimo));
      for (const x of filas) {
        const [col, txt] = ESTADOS[x.estado] || ["#999", x.estado];
        const b = el("button", "gps-eq-vend"); b.type = "button";
        const pto = el("span", "gps-pto"); pto.style.background = col;
        const corto = x.estado === "OFFLINE" ? "sin señal " + hace(x.ultimo).replace("hace ", "") : (x.estado === "OUT_OF_ZONE" ? "fuera de zona" : x.estado === "LOW_BATTERY" ? "batería o GPS bajo" : "en su zona") + " · " + hace(x.ultimo).replace("hace ", "");
        b.append(pto, el("span", "gps-eq-nom", x.nombre), el("span", "gps-eq-est", corto));
        b.title = txt;
        b.addEventListener("click", () => elegirVend(x));
        caja.append(b);
      }
    }
  }
  function verEquipo(xs) {
    if (!xs.length) return;
    const med = (k) => { const a = xs.map((p) => p[k]).sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
    const cLng = med("lng"), cLat = med("lat");
    const pts = xs.filter((p) => Math.hypot((p.lng - cLng) * 108, (p.lat - cLat) * 111) <= 25);
    const b = pts.reduce((a, p) => [[Math.min(a[0][0], p.lng), Math.min(a[0][1], p.lat)], [Math.max(a[1][0], p.lng), Math.max(a[1][1], p.lat)]],
      [[pts[0].lng, pts[0].lat], [pts[0].lng, pts[0].lat]]);
    mapa.fitBounds(b, { padding: 90, maxZoom: 15 });
  }

  async function leer() {
    try {
      st.datos = await rpc("gps_live", {});
      pintar();
      if (st.fecha === hoyLima()) leerRecorridos();
    } catch (e) {
      const msg = document.getElementById("gps-estado");
      if (msg) msg.textContent = "No se pudo leer el rastreo (" + e.message + "); se reintenta en 30 segundos.";
    }
  }

  async function verRuta(id, fecha) {
    try {
      const r = await rpc("gps_history", { p_device: id, p_fecha: fecha || hoyLima() });
      const pts = r.puntos || [];
      const punto = (p, k) => ({ type: "Feature", properties: { k, h: hora(p.t) }, geometry: { type: "Point", coordinates: [p.lng, p.lat] } });
      st.ruta = { type: "FeatureCollection", features: pts.length > 1 ? [{ type: "Feature", properties: { n: r.nombre },
        geometry: { type: "LineString", coordinates: pts.map((p) => [p.lng, p.lat]) } }, punto(pts[0], "ini"), punto(pts[pts.length - 1], "fin")] : [] };
      st.rutaId = pts.length > 1 ? id : null;
      pintarRecorridos();
      pintar();
      if (pts.length > 1) {
        const b = pts.reduce((a, p) => [[Math.min(a[0][0], p.lng), Math.min(a[0][1], p.lat)], [Math.max(a[1][0], p.lng), Math.max(a[1][1], p.lat)]],
          [[pts[0].lng, pts[0].lat], [pts[0].lng, pts[0].lat]]);
        mapa.fitBounds(b, { padding: 80, maxZoom: 16 });
      }
      return pts.length;
    } catch (e) { return -1; }
  }

  async function leerRecorridos() {
    try {
      const r = await rpc("gps_recorridos", { p_fecha: st.fecha });
      st.recorridos = (r.recorridos || []).sort((a, b) => parseFloat(b.km) - parseFloat(a.km) || String(a.nombre).localeCompare(b.nombre));
    } catch (e) { st.recorridos = "error"; }
    pintarRecorridos();
  }

  function pintarRecorridos() {
    const caja = document.getElementById("gps-recorridos");
    if (!caja) return;
    caja.textContent = "";
    if (st.recorridos === null) { caja.append(el("div", "cm-nota", "Cargando…")); return; }
    if (st.recorridos === "error") { caja.append(el("div", "cm-nota", "No se pudieron leer los recorridos; se reintenta solo.")); return; }
    if (!st.recorridos.length) { caja.append(el("div", "cm-nota", "Nadie tiene recorrido guardado ese día.")); return; }
    // el buscador de arriba también filtra esta lista (Luis, 23.12.2026), sin tildes ni mayúsculas
    const filtro = !!(st.q.trim() || st.sup);
    const lista = filtro ? st.recorridos.filter(coincide) : st.recorridos;
    if (!lista.length) { caja.append(el("div", "cm-nota", "Nadie de tu búsqueda tiene recorrido ese día.")); return; }
    caja.append(el("div", "cm-nota", filtro ? `${lista.length} de ${st.recorridos.length} con recorrido · clic para dibujarlo`
      : `${st.recorridos.length} con recorrido · de más a menos km · clic para dibujarlo`));
    for (const x of lista) {
      const b = el("button", "gps-rec"); b.type = "button";
      b.setAttribute("aria-pressed", String(st.rutaId === x.id));
      b.append(el("b", null, x.nombre),
        el("span", "gps-sub", `${x.supervisor || x.canal || ""} · ${parseFloat(x.km).toLocaleString("en-US", { minimumFractionDigits: 1 })} km · ${hora(x.desde)} a ${hora(x.hasta)}`));
      b.addEventListener("click", async () => {
        if (st.rutaId === x.id) { st.ruta = null; st.rutaId = null; pintar(); pintarRecorridos(); return; }
        const n = await verRuta(x.id, st.fecha);
        if (n < 2) { b.lastChild.textContent = n < 0 ? "No se pudo cargar" : "Sin recorrido ese día"; }
      });
      caja.append(b);
    }
  }

  function ficha(x) {
    const [col, txt] = ESTADOS[x.estado] || ["#999", x.estado];
    const div = el("div", "gps-ficha");
    div.innerHTML = `<b>${esc(x.nombre)}</b><div class="gps-sub">${esc(x.supervisor || "")} · DNI ${esc(x.dni)}</div>
      <div><span class="gps-pto" style="background:${col}"></span>${txt}${x.sospechoso ? ' · <b class="gps-alerta">salto de GPS sospechoso</b>' : ""}</div>
      <div>Último reporte: ${hace(x.ultimo)}</div>
      <div>Batería: ${x.bateria == null ? "sin dato" : Math.round(x.bateria) + "%"} · precisión ${x.precision == null ? "sin dato" : Math.round(x.precision) + " m"}</div>
      <div>${x.en_zona ? "Dentro de su zona" : "Fuera de su zona"}${x.zona === "red" ? " (sin zona asignada: cuenta la red)" : ""}${x.plano ? " · plano " + esc(x.plano) : ""}</div>`;
    const b = el("button", "gps-btn", "Ver ruta de hoy");
    b.type = "button";
    b.addEventListener("click", async () => { b.textContent = "Cargando…"; const n = await verRuta(x.id, hoyLima()); b.textContent = n < 0 ? "No se pudo cargar" : n < 2 ? "Sin recorrido hoy" : `Ruta de hoy · ${n} puntos`; });
    div.append(b);
    return div;
  }

  function modalConfig() {
    const U = Paquete.ubicaciones();
    const url = U ? `${U.buzon.url}/functions/v1/traccar` : "(sin conexión)";
    const fondo = el("div", "gps-modal");
    const caja = el("div", "gps-modal-caja");
    caja.innerHTML = `<h3>Configurar Traccar Client en el celular del vendedor</h3>
      <ol>
        <li>Instalar <b>Traccar Client</b> (gratis, Play Store o App Store).</li>
        <li><b>Identificador del dispositivo:</b> el DNI del vendedor (8 dígitos, con el cero inicial si lo tiene).</li>
        <li><b>URL del servidor:</b> <code>${esc(url)}</code></li>
        <li><b>Frecuencia:</b> ${PARAMS_APP.frecuencia} segundos · <b>Distancia:</b> ${PARAMS_APP.distancia} metros · <b>Precisión:</b> ${PARAMS_APP.precision} · <b>Heartbeat:</b> ${PARAMS_APP.latido} segundos · <b>Detección de parada:</b> ${PARAMS_APP.parada} (así reporta aunque esté quieto). Lo más fácil: el botón "Configurar mi Traccar" en su AlcanZAAZ.</li>
        <li>Dar permiso de ubicación <b>"Todo el tiempo"</b> y quitar la optimización de batería para Traccar.</li>
        <li>Activar el <b>Estado del servicio</b>. Solo se guarda de lunes a sábado de 08:00 a 19:30.</li>
      </ol>
      <p class="gps-sub">Antes de instalarlo, el vendedor acepta el texto de consentimiento (Ley 29733).</p>`;
    const cerrar = el("button", "gps-btn", "Cerrar");
    cerrar.type = "button";
    cerrar.addEventListener("click", () => fondo.remove());
    fondo.addEventListener("click", (e) => { if (e.target === fondo) fondo.remove(); });
    caja.append(cerrar);
    fondo.append(caja);
    document.body.append(fondo);
  }

  function panel() {
    const s = el("section", "cm-panel gps-panel");
    s.append(el("h2", null, "Ahora en campo"));
    const sw = el("label", "cm-sw");
    const i = el("input"); i.type = "checkbox"; i.checked = st.ver;
    i.addEventListener("change", () => { st.ver = i.checked; pintar(); });
    sw.append(i, el("span", null, "Ver en el mapa")); sw.title = "Traccar, se actualiza cada 20 s; la estela es la última hora";
    s.append(sw);
    const kp = el("div", "gps-kpis");
    for (const [k, t] of [["activos", "Activos"], ["zona", "En su zona"], ["fuera", "Fuera de zona"], ["descon", "Desconectados (>15 min)"]]) {
      const d = el("div"); d.dataset.gpsKpi = k; d.append(el("b", null, "…"), el("span", null, t)); kp.append(d);
    }
    s.append(kp);
    const ch = el("div", "cm-chips");
    for (const [k, [col, txt]] of Object.entries(ESTADOS)) {
      const b = el("button", "cm-chip"); b.type = "button"; b.setAttribute("aria-pressed", "true"); b.style.setProperty("--c", col);
      b.append(el("span", "pto"), el("span", null, txt));
      b.addEventListener("click", () => { st.estados.has(k) ? st.estados.delete(k) : st.estados.add(k); b.setAttribute("aria-pressed", String(st.estados.has(k))); pintar(); });
      ch.append(b);
    }
    s.append(ch);
    const eq = el("div", "gps-equipo"); eq.id = "gps-equipo";
    s.append(eq);
    const rec = el("div", "gps-dia");
    rec.append(el("h3", null, "Recorridos por día"));
    const f = el("input", "gps-fecha"); f.type = "date"; f.value = st.fecha; f.max = hoyLima(); f.min = "2026-12-10";
    f.addEventListener("change", () => {
      if (!f.value) return;
      st.fecha = f.value; st.recorridos = null; st.ruta = null; st.rutaId = null; pintar(); leerRecorridos();
    });
    const lista = el("div", "gps-rec-lista"); lista.id = "gps-recorridos";
    rec.append(f, lista);
    s.append(rec);
    const cfg = el("button", "gps-btn gps-cfg", "Configurar app vendedor"); cfg.type = "button"; cfg.addEventListener("click", modalConfig);
    s.append(cfg, el("div", "cm-nota", "Cargando…"));
    s.lastChild.id = "gps-estado";
    const ancla = document.querySelector(".cm-panel") || document.querySelector(".hoy-gerencia") || document.querySelector("#lateral header");
    ancla.after(s);
  }

  function capas() {
    mapa.addSource("gps-vivo", { type: "geojson", data: VACIO });
    mapa.addSource("gps-ruta", { type: "geojson", data: VACIO });
    mapa.addSource("gps-estela", { type: "geojson", data: VACIO });
    mapa.addLayer({ id: "gps-estela-linea", type: "line", source: "gps-estela", layout: { "line-cap": "round", "line-join": "round" }, paint: {
      "line-color": ["match", ["get", "e"], ...Object.entries(ESTADOS).flatMap(([k, [c]]) => [k, c]), "#999"], "line-width": 2.5, "line-opacity": 0.6 } });
    mapa.addLayer({ id: "gps-ruta-linea", type: "line", source: "gps-ruta", paint: { "line-color": "#FFFFFF", "line-width": 3, "line-opacity": 0.85, "line-dasharray": [2, 1] } });
    mapa.addLayer({ id: "gps-ruta-pts", type: "circle", source: "gps-ruta", filter: ["==", ["geometry-type"], "Point"], paint: {
      "circle-radius": 7, "circle-color": ["match", ["get", "k"], "ini", "#22C55E", "#F8C32C"], "circle-stroke-color": "#0d0c22", "circle-stroke-width": 2 } });
    mapa.addLayer({ id: "gps-ruta-hora", type: "symbol", source: "gps-ruta", filter: ["==", ["geometry-type"], "Point"], layout: {
      "text-field": ["concat", ["match", ["get", "k"], "ini", "Inicio ", "Fin "], ["get", "h"]], "text-font": ["Montserrat SemiBold", "Open Sans Bold", "Noto Sans Regular"],
      "text-size": 11, "text-offset": [0, -1.4], "text-anchor": "bottom" }, paint: { "text-color": "#FFFFFF", "text-halo-color": "#0d0c22", "text-halo-width": 1.6 } });
    mapa.addLayer({ id: "gps-vivo-pts", type: "circle", source: "gps-vivo", paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 6, 14, 9, 17, 12],
      "circle-color": ["match", ["get", "e"], ...Object.entries(ESTADOS).flatMap(([k, [c]]) => [k, c]), "#999"],
      "circle-stroke-color": ["case", ["==", ["get", "s"], 1], "#FF00FF", "#FFFFFF"], "circle-stroke-width": ["case", ["==", ["get", "s"], 1], 3, 2] } });
    mapa.addLayer({ id: "gps-vivo-nom", type: "symbol", source: "gps-vivo", minzoom: 12, layout: {
      "text-field": ["get", "n"], "text-font": ["Montserrat SemiBold", "Open Sans Bold", "Noto Sans Regular"], "text-size": 11, "text-offset": [0, 1.3], "text-anchor": "top" },
      paint: { "text-color": "#FFFFFF", "text-halo-color": "#0d0c22", "text-halo-width": 1.6 } });
    mapa.on("click", "gps-vivo-pts", (e) => {
      const id = e.features[0].properties.id, x = ((st.datos && st.datos.vendedores) || []).find((v) => v.id === id);
      if (x) new maplibregl.Popup({ offset: 10 }).setLngLat(e.lngLat).setDOMContent(ficha(x)).addTo(mapa);
    });
    mapa.on("mouseenter", "gps-vivo-pts", () => { mapa.getCanvas().style.cursor = "pointer"; });
    mapa.on("mouseleave", "gps-vivo-pts", () => { mapa.getCanvas().style.cursor = ""; });
  }


  // buscador de arriba (Luis, 27.12.2026: un solo buscador): vendedores y supervisores primero; al elegir, el mapa, el
  // acelerador y los recorridos muestran solo a esa persona o a ese equipo
  function personas(q) {
    const n = sinTilde(q);
    if (n.length < 2) return [];
    const v = (st.datos && st.datos.vendedores) || [], rec = Array.isArray(st.recorridos) ? st.recorridos : [];
    const porDni = new Map();
    for (const x of [...v, ...rec]) if (x.dni && !porDni.has(String(x.dni))) porDni.set(String(x.dni), x);
    const vend = [...porDni.values()].filter((x) => sinTilde(x.nombre).includes(n) || String(x.dni).includes(n))
      .sort((a, b) => sinTilde(a.nombre).indexOf(n) - sinTilde(b.nombre).indexOf(n)).slice(0, 5);
    const sups = new Map();
    for (const x of porDni.values()) if (x.supervisor && sinTilde(x.supervisor).includes(n)) sups.set(x.supervisor, (sups.get(x.supervisor) || 0) + 1);
    const out = [...sups].slice(0, 3).map(([sup, k]) => ({ tipo: "supervisor", rot: sup, sub: `supervisor · ${k} vendedores con Traccar`,
      elegir: () => elegirSup(sup) }));
    for (const x of vend) {
      const vivo = v.find((y) => String(y.dni) === String(x.dni));
      const est = vivo ? (ESTADOS[vivo.estado] || ["", vivo.estado])[1].toLowerCase() + " · " + hace(vivo.ultimo) : "sin ubicación ahora";
      out.push({ tipo: "vendedor", rot: x.nombre, sub: `vendedor · ${x.supervisor || ""} · ${est}`, elegir: () => elegirVend(x) });
    }
    return out;
  }
  function avisar() { document.dispatchEvent(new CustomEvent("gm-filtro", { detail: { dni: st.q && /^\d+$/.test(st.q) ? st.q : "", sup: st.sup } })); }
  const cerrarFichas = () => document.querySelectorAll(".maplibregl-popup").forEach((p) => p.remove());
  function elegirVend(x) {
    cerrarFichas();
    st.q = String(x.dni); st.sup = ""; pintar(); pintarRecorridos(); avisar();
    const vivo = ((st.datos && st.datos.vendedores) || []).find((y) => String(y.dni) === String(x.dni));
    if (vivo) { mapa.flyTo({ center: [vivo.lng, vivo.lat], zoom: 15.5 }); new maplibregl.Popup({ offset: 10 }).setLngLat([vivo.lng, vivo.lat]).setDOMContent(ficha(vivo)).addTo(mapa); }
  }
  function elegirSup(sup) {
    cerrarFichas();
    st.q = ""; st.sup = sup; pintar(); pintarRecorridos(); avisar();
    // el encuadre usa a todo el equipo, también a los desconectados (su última posición), para que el mapa siempre vaya ahí
    const todos = ((st.datos && st.datos.vendedores) || []).filter(coincide);
    // sin puntos sueltos: la última posición de alguien que se fue a su casa lejos no debe alejar el mapa (queda lo que está
    // a 25 km o menos de la mediana del equipo)
    const med = (k) => { const a = todos.map((p) => p[k]).sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
    const cLng = med("lng"), cLat = med("lat");
    const pts = todos.filter((p) => Math.hypot((p.lng - cLng) * 108, (p.lat - cLat) * 111) <= 25);
    if (pts.length) {
      const b = pts.reduce((a, p) => [[Math.min(a[0][0], p.lng), Math.min(a[0][1], p.lat)], [Math.max(a[1][0], p.lng), Math.max(a[1][1], p.lat)]],
        [[pts[0].lng, pts[0].lat], [pts[0].lng, pts[0].lat]]);
      mapa.fitBounds(b, { padding: 90, maxZoom: 15 });
    }
  }
  if (typeof Buscador !== "undefined" && Buscador.registrar) {
    Buscador.registrar(personas);
    Buscador.alLimpiar(() => { cerrarFichas(); st.q = ""; st.sup = ""; pintar(); pintarRecorridos(); avisar(); });
  }

  Paquete.listo.then((p) => {
    if (!p.ubicaciones) return;   // sin token de lectura (no es gerencia): sin capa en vivo
    // el panel espera al centro de mando; las capas, a que el mapa acepte capas nuevas (se reintenta cada segundo: el aviso
    // de "mapa cargado" pudo pasar antes de que llegue este código)
    let capasListas = false;
    const intentarCapas = () => {
      if (capasListas || typeof mapa === "undefined" || !mapa) return;
      try { capas(); capasListas = true; pintar(); leer(); reloj = setInterval(leer, CADA_MS); } catch (e) { /* aún cargando */ }
    };
    const espera = setInterval(() => {
      if (!document.querySelector(".cm-panel") || typeof mapa === "undefined" || !mapa) return;
      if (!document.querySelector(".gps-panel")) { panel(); leerRecorridos(); }
      intentarCapas();
      if (capasListas) clearInterval(espera);
    }, 1000);
  }).catch(() => { /* el aviso ya lo muestra paquete.js */ });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && reloj) leer(); });
})();
