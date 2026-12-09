// Centro de mando (solo gerencia): base de clientes de la nómina de hoy, venta reciente y vendedores en ruta, sobre el mapa local.
// Los puntos de clientes llevan solo coordenada, estado y meses de deuda; ningún nombre, documento ni dirección.
(function () {
  "use strict";
  const VACIO = { type: "FeatureCollection", features: [] };
  const COL_NOMINA = ["#4ADE80", "#FBBF24", "#F87171", "#B45309", "#6B7280", "#60A5FA"];
  const COL_VENTA = ["#A78BFA", "#F8C32C", "#FFFFFF", "#F472B6"];
  const CADA_MS = 60000;  // las ubicaciones se vuelven a leer cada minuto
  const st = { nomina: new Set([0, 1, 2]), venta: new Set([0, 1, 2]), dias: 7, vendedor: "", verNomina: true, verVenta: true, verRuta: true };
  let pv = null, nom = null, reloj = null;
  const n0 = (v) => Math.round(v).toLocaleString("en-US");
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  function geoNomina() {
    if (!nom) return VACIO;
    return { type: "FeatureCollection", features: nom.filas.filter((f) => st.nomina.has(f[2])).map((f) => ({
      type: "Feature", geometry: { type: "Point", coordinates: [f[0], f[1]] }, properties: { e: f[2], d: f[3] } })) };
  }

  function geoVenta() {
    if (!pv) return VACIO;
    const v = st.vendedor === "" ? null : Number(st.vendedor);
    return { type: "FeatureCollection", features: pv.filas.filter((f) => st.venta.has(f[2]) && f[3] < st.dias && (v === null || f[5] === v)).map((f) => ({
      type: "Feature", geometry: { type: "Point", coordinates: [f[0], f[1]] }, properties: { t: f[2], dias: f[3], pg: f[4], v: f[5], c: f[6] } })) };
  }

  function conteos() {
    const cn = nom ? nom.filas.reduce((a, f) => { a[f[2]] = (a[f[2]] || 0) + 1; return a; }, {}) : {};
    const v = st.vendedor === "" ? null : Number(st.vendedor);
    const cv = pv ? pv.filas.filter((f) => f[3] < st.dias && (v === null || f[5] === v)).reduce((a, f) => { a[f[2]] = (a[f[2]] || 0) + 1; return a; }, {}) : {};
    return { cn, cv };
  }

  function pintar() {
    if (!mapa.getSource("cm-nomina")) return;
    mapa.getSource("cm-nomina").setData(geoNomina());
    mapa.getSource("cm-venta").setData(geoVenta());
    ["cm-nomina-pts"].forEach((id) => mapa.setLayoutProperty(id, "visibility", st.verNomina ? "visible" : "none"));
    ["cm-venta-pts"].forEach((id) => mapa.setLayoutProperty(id, "visibility", st.verVenta ? "visible" : "none"));
    ["cm-ruta-line", "cm-ruta-pts", "cm-ruta-nombre"].forEach((id) => mapa.setLayoutProperty(id, "visibility", st.verRuta ? "visible" : "none"));
    const { cn, cv } = conteos();
    document.querySelectorAll("[data-cm-n]").forEach((b) => { b.querySelector("i").textContent = n0(cn[b.dataset.cmN] || 0); });
    document.querySelectorAll("[data-cm-v]").forEach((b) => { b.querySelector("i").textContent = n0(cv[b.dataset.cmV] || 0); });
  }

  function chip(grupo, clave, rot, color, attr) {
    const b = el("button", "cm-chip");
    b.type = "button";
    b.dataset[attr] = clave;
    b.setAttribute("aria-pressed", String(st[grupo].has(clave)));
    b.style.setProperty("--c", color);
    b.append(el("span", "pto"), el("span", null, rot + " "), el("i", null, "…"));
    b.addEventListener("click", () => {
      st[grupo].has(clave) ? st[grupo].delete(clave) : st[grupo].add(clave);
      b.setAttribute("aria-pressed", String(st[grupo].has(clave)));
      pintar();
    });
    return b;
  }

  function interruptor(clave, rot) {
    const l = el("label", "cm-sw");
    const i = el("input");
    i.type = "checkbox"; i.checked = st[clave];
    i.addEventListener("change", () => { st[clave] = i.checked; pintar(); });
    l.append(i, el("span", null, rot));
    return l;
  }

  function panel() {
    const s = el("section", "cm-panel");
    s.append(el("h2", null, "Centro de mando"));
    // base de clientes
    s.append(interruptor("verNomina", `Base de clientes · nómina al ${nom ? nom.fecha.split("-").reverse().join(".") : "sin dato"}`));
    const fn = el("div", "cm-chips");
    (nom ? nom.estados : []).forEach((e, k) => fn.append(chip("nomina", k, e, COL_NOMINA[k], "cmN")));
    s.append(fn);
    if (nom && nom.sin_coordenada) s.append(el("div", "cm-nota", `${n0(nom.sin_coordenada)} clientes sin coordenada no se ven en el mapa.`));
    // venta reciente
    s.append(interruptor("verVenta", "Venta reciente"));
    const fv = el("div", "cm-chips");
    (pv ? pv.tipos : []).forEach((t, k) => fv.append(chip("venta", k, t, COL_VENTA[k], "cmV")));
    s.append(fv);
    const fila = el("div", "cm-fila");
    const dias = el("select");
    [[1, "Hoy"], [2, "Hoy y ayer"], [7, "Últimos 7 días"], [30, "Últimos 30 días"], [45, "Últimos 45 días"]].forEach(([v, r]) => {
      const o = el("option", null, r); o.value = v; if (v === st.dias) o.selected = true; dias.append(o); });
    dias.addEventListener("change", () => { st.dias = Number(dias.value); pintar(); });
    const vend = el("select");
    vend.append(Object.assign(el("option", null, "Todos los vendedores"), { value: "" }));
    (pv ? pv.vendedores : []).forEach((v, k) => vend.append(Object.assign(el("option", null, v), { value: String(k) })));
    vend.addEventListener("change", () => { st.vendedor = vend.value; pintar(); });
    fila.append(dias, vend);
    s.append(fila);
    // vendedores en ruta
    s.append(interruptor("verRuta", "Vendedores en ruta (en vivo, con su consentimiento)"));
    s.append(el("div", "cm-nota", "Cargando ubicaciones…"));
    s.lastChild.id = "cm-ruta-estado";
    const hoy = document.querySelector(".hoy-gerencia") || document.querySelector("#lateral header");
    hoy.after(s);
  }

  function capas() {
    mapa.addSource("cm-nomina", { type: "geojson", data: VACIO });
    mapa.addSource("cm-venta", { type: "geojson", data: VACIO });
    mapa.addSource("cm-ruta", { type: "geojson", data: VACIO });
    mapa.addSource("cm-ruta-ult", { type: "geojson", data: VACIO });
    // puntos más grandes y con borde oscuro: sobre el relleno verde de Pangea, un punto verde de 1 a 2 px no se veía (09.12)
    mapa.addLayer({ id: "cm-nomina-pts", type: "circle", source: "cm-nomina", minzoom: 8, paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 1.6, 10, 2.4, 12, 3.4, 15, 6, 18, 9],
      "circle-color": ["match", ["get", "e"], ...COL_NOMINA.flatMap((c, i) => [i, c]), "#888"],
      "circle-opacity": 0.95, "circle-stroke-color": "#0d0c22", "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 8, 0.4, 12, 0.9, 15, 1.2] } });
    mapa.addLayer({ id: "cm-venta-pts", type: "circle", source: "cm-venta", paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 2.6, 13, 4.5, 16, 8],
      "circle-color": ["match", ["get", "t"], ...COL_VENTA.flatMap((c, i) => [i, c]), "#888"],
      "circle-stroke-color": "#0d0c22", "circle-stroke-width": 1.2 } });
    mapa.addLayer({ id: "cm-ruta-line", type: "line", source: "cm-ruta", paint: { "line-color": "#FFFFFF", "line-width": 2, "line-opacity": 0.7, "line-dasharray": [2, 1] } });
    mapa.addLayer({ id: "cm-ruta-pts", type: "circle", source: "cm-ruta-ult", paint: {
      "circle-radius": 8, "circle-color": "#FF5A5F", "circle-stroke-color": "#FFFFFF", "circle-stroke-width": 2.5 } });
    mapa.addLayer({ id: "cm-ruta-nombre", type: "symbol", source: "cm-ruta-ult", layout: {
      "text-field": ["get", "n"], "text-font": ["Montserrat SemiBold", "Open Sans Bold", "Noto Sans Regular", "Noto Sans CJK JP Regular"], "text-size": 12, "text-offset": [0, 1.4], "text-anchor": "top" },
      paint: { "text-color": "#FFFFFF", "text-halo-color": "#0d0c22", "text-halo-width": 1.6 } });
    const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 8 });
    const ver = (id, html) => {
      mapa.on("mousemove", id, (e) => { mapa.getCanvas().style.cursor = "pointer"; popup.setLngLat(e.lngLat).setHTML(html(e.features[0].properties)).addTo(mapa); });
      mapa.on("mouseleave", id, () => { mapa.getCanvas().style.cursor = ""; popup.remove(); });
    };
    ver("cm-nomina-pts", (p) => `<b>Cliente · ${nom.estados[p.e]}</b><br>${p.d ? p.d + (p.d === 1 ? " mes" : " meses") + " de deuda" : "sin deuda"}`);
    ver("cm-venta-pts", (p) => `<b>${pv.tipos[p.t]}</b> · ${p.dias === 0 ? "hoy" : p.dias === 1 ? "ayer" : "hace " + p.dias + " días"}<br>${esc(pv.vendedores[p.v])} · ${esc(pv.canales[p.c])}${p.pg === 1 ? " · Pangea" : p.pg === 0 ? " · Fiberlux" : ""}`);
    ver("cm-ruta-pts", (p) => `<b>${esc(p.n)}</b><br>último punto: ${p.h}<br>${p.k} puntos hoy`);
  }

  async function leerRutas() {
    const U = Paquete.ubicaciones(), msg = document.getElementById("cm-ruta-estado");
    if (!U) { if (msg) msg.textContent = "Sin conexión al registro de ubicaciones."; return; }
    try {
      const r = await fetch(U.buzon.url + "/rest/v1/rpc/leer_ubicaciones", { method: "POST",
        headers: { apikey: U.buzon.llave, "Content-Type": "application/json" }, body: JSON.stringify({ p_token: U.lector }) });
      if (!r.ok) throw new Error("respuesta " + r.status);
      const d = await r.json();
      const nombres = new Map(U.directorio.map((x) => [String(x.usuario).toLowerCase(), x.nombre]));
      const por = new Map();
      (d.puntos || []).forEach((p) => { if (!por.has(p.u)) por.set(p.u, []); por.get(p.u).push(p); });
      const hora = (t) => new Date(t).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });
      const lineas = [], ult = [];
      por.forEach((pts, u) => {
        const n = nombres.get(String(u).toLowerCase()) || u;
        if (pts.length > 1) lineas.push({ type: "Feature", properties: { n }, geometry: { type: "LineString", coordinates: pts.map((p) => [p.lon, p.lat]) } });
        const z = pts[pts.length - 1];
        ult.push({ type: "Feature", properties: { n, h: hora(z.t), k: pts.length }, geometry: { type: "Point", coordinates: [z.lon, z.lat] } });
      });
      mapa.getSource("cm-ruta").setData({ type: "FeatureCollection", features: lineas });
      mapa.getSource("cm-ruta-ult").setData({ type: "FeatureCollection", features: ult });
      const activos = (d.consentimientos || []).filter((c) => c.acepta).length;
      if (msg) msg.textContent = por.size ? `${por.size} ${por.size === 1 ? "vendedor compartió" : "vendedores compartieron"} su ubicación hoy · se actualiza cada minuto (${hora(new Date())})`
        : `Hoy nadie compartió su ubicación todavía (${activos} con permiso activo).`;
    } catch (e) {
      if (msg) msg.textContent = "No se pudieron leer las ubicaciones; se reintenta en un minuto.";
    }
  }

  Paquete.listo.then((p) => {
    pv = p.hoy && p.hoy.puntos_venta;
    nom = p.nomina;
    panel();
    const espera = setInterval(() => {
      if (typeof mapa === "undefined" || !mapa) return;
      clearInterval(espera);
      const arrancar = () => { capas(); pintar(); leerRutas(); reloj = setInterval(leerRutas, CADA_MS); };
      if (mapa.loaded()) arrancar(); else mapa.once("load", arrancar);
    }, 200);
  }).catch(() => { /* el aviso ya lo muestra paquete.js */ });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && reloj) leerRutas(); });
})();
