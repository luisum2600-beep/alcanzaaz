"use strict";
// "¡Aquí hay que ir a vender!" (20.12.2026): el vendedor ve su plano de la semana en un mapa, dónde está él y cómo va su día.
// La ruta sale de gps.ruta_semana (direccionamiento de Terreno); su posición, de Traccar (gps_mi_ruta) o, si da permiso,
// del navegador mientras tiene la página abierta. La posición del navegador solo se dibuja: no se envía a ningún lado.
const MiRuta = (() => {
  const CADA = 60000;                                    // se refresca cada minuto con la página abierta
  const FRESCO_MIN = 20;                                  // una posición de Traccar más vieja que esto no se dibuja como "ahora"
  const COLOR = { principal: "#F8C32C", alterno: "#8F8BC9" };
  const ROTULO = { principal: "1 · Arrancas aquí", alterno: "2 · Si ya lo recorriste" };
  const TESELAS = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
  let reloj = null, vigia = null;

  const hm = (min) => {
    const m = Math.max(0, Math.round(min || 0));
    return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0");
  };
  const metros = (m) => m < 1000 ? Math.round(m / 10) * 10 + " m" : (m / 1000).toFixed(1).replace(".", ",") + " km";
  const rumbo = (c) => "https://www.google.com/maps/dir/?api=1&destination=" + c[1] + "," + c[0] + "&travelmode=walking";

  // la librería del mapa pesa: se baja solo cuando el vendedor tiene ruta
  let cargando = null;
  function cargarMapa() {
    if (window.maplibregl) return Promise.resolve();
    if (cargando) return cargando;
    cargando = new Promise((ok, mal) => {
      const css = document.createElement("link");
      css.rel = "stylesheet"; css.href = "vendor/maplibre-gl.css";
      document.head.append(css);
      const s = document.createElement("script");
      s.src = "vendor/maplibre-gl-csp.js";
      s.onload = () => { maplibregl.setWorkerUrl(new URL("vendor/maplibre-gl-csp-worker.js", location.href).href); ok(); };
      s.onerror = () => mal(new Error("no cargó el mapa"));
      document.head.append(s);
    });
    return cargando;
  }

  function enlaceTraccar(d) {
    if (!d.gps) return null;
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    const ajustes = new URLSearchParams({ id: d.gps.codigo, url: d.gps.url, accuracy: "high", interval: "60", distance: "30",
                                          heartbeat: "60", stop_detection: "false", buffer: "true" }).toString();
    const tienda = "https://play.google.com/store/apps/details?id=org.traccar.client";
    return ios ? "org.traccar.client://config?" + ajustes
      : "intent://config?" + ajustes + "#Intent;scheme=org.traccar.client;package=org.traccar.client;S.browser_fallback_url=" + encodeURIComponent(tienda) + ";end";
  }

  // qué le decimos arriba del mapa
  function estadoTexto(r, nav) {
    const yo = nav || (r.yo && r.yo.hace_min <= FRESCO_MIN ? r.yo : null);
    if (yo && yo.en === "principal") return ["ok", "Estás dentro de tu plano. ¡A tocar puertas!"];
    if (yo && yo.en === "alterno") return ["ok", "Estás en tu plano alterno."];
    if (yo && yo.a_principal_m !== undefined && yo.a_principal_m !== null) return ["lejos", "Estás a " + metros(yo.a_principal_m) + " de tu plano."];
    if (r.yo && r.yo.hora) return ["mal", "Tu ubicación no llega desde las " + r.yo.hora + ". Abre Traccar y actívala."];
    return ["mal", "Todavía no vemos tu ubicación. Activa Traccar o toca \"Mostrarme en el mapa\"."];
  }

  function chipsHoy(h) {
    const c = el("div", "mr-hoy");
    if (!h || !h.primero) { c.append(el("span", "mr-chip", "Hoy todavía no hay recorrido")); return c; }
    const en = (h.en_principal || 0) + (h.en_alterno || 0);
    for (const [t, v, cls] of [["En tu plano", en, en > 0 ? "ok" : ""], ["Caminando", h.camina, ""], ["Quieto", h.quieto, ""],
                               ["Sin señal", h.sin_senal, h.sin_senal >= 30 ? "mal" : ""]]) {
      if (t === "Sin señal" && !v) continue;
      const s = el("span", "mr-chip " + cls); s.append(el("b", null, hm(v)), document.createTextNode(" " + t.toLowerCase()));
      c.append(s);
    }
    c.append(el("span", "mr-chip tenue", "desde las " + h.primero));
    return c;
  }

  // dentro / distancia desde la posición del navegador, con los polígonos que ya bajaron
  function dondeEstoy(r, lng, lat) {
    const dentro = (geom) => {
      const polys = geom.type === "MultiPolygon" ? geom.coordinates : [geom.coordinates];
      return polys.some((p) => {
        let ok = false; const a = p[0];
        for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
          if (((a[i][1] > lat) !== (a[j][1] > lat)) && (lng < (a[j][0] - a[i][0]) * (lat - a[i][1]) / (a[j][1] - a[i][1]) + a[i][0])) ok = !ok;
        }
        return ok;
      });
    };
    const dist = (c) => {   // a la esquina más cercana del plano, en metros (suficiente para "a 600 m")
      const polys = c.type === "MultiPolygon" ? c.coordinates : [c.coordinates];
      let mejor = Infinity;
      for (const p of polys) for (const [x, y] of p[0]) {
        const dx = (x - lng) * 111320 * Math.cos(lat * Math.PI / 180), dy = (y - lat) * 110574;
        mejor = Math.min(mejor, Math.hypot(dx, dy));
      }
      return mejor;
    };
    const pr = r.planos.find((p) => p.rol === "principal"), al = r.planos.find((p) => p.rol === "alterno");
    const en = pr && dentro(pr.geom) ? "principal" : al && dentro(al.geom) ? "alterno" : null;
    return { lat, lng, en, a_principal_m: pr ? (en === "principal" ? 0 : dist(pr.geom)) : null };
  }

  function pintarMapa(caja, r) {
    const mapa = new maplibregl.Map({
      container: caja, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false,
      style: { version: 8, sources: { calles: { type: "raster", tiles: [TESELAS], tileSize: 256, maxzoom: 19, attribution: "Esri" } },
               layers: [{ id: "calles", type: "raster", source: "calles" }] },
      center: r.planos[0].centro, zoom: 14,
    });
    mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    mapa.on("load", () => {
      const caja2 = new maplibregl.LngLatBounds();
      for (const p of r.planos.slice().reverse()) {   // el principal queda encima
        mapa.addSource("pl-" + p.rol, { type: "geojson", data: { type: "Feature", geometry: p.geom, properties: {} } });
        mapa.addLayer({ id: "pl-" + p.rol, type: "fill", source: "pl-" + p.rol, paint: { "fill-color": COLOR[p.rol], "fill-opacity": p.rol === "principal" ? 0.35 : 0.25 } });
        mapa.addLayer({ id: "pl-" + p.rol + "-b", type: "line", source: "pl-" + p.rol, paint: { "line-color": COLOR[p.rol], "line-width": 3 } });
        const et = el("div", "mr-et " + p.rol, ROTULO[p.rol]);
        new maplibregl.Marker({ element: et }).setLngLat(p.centro).addTo(mapa);
        const polys = p.geom.type === "MultiPolygon" ? p.geom.coordinates : [p.geom.coordinates];
        for (const q of polys) for (const c of q[0]) caja2.extend(c);
      }
      // si principal y alterno están muy lejos, el mapa arranca en el principal
      const pr = r.planos.find((p) => p.rol === "principal");
      const ancho = caja2.getNorthEast().lng - caja2.getSouthWest().lng;
      if (ancho > 0.05 && pr) mapa.jumpTo({ center: pr.centro, zoom: 14.5 }); else mapa.fitBounds(caja2, { padding: 40, duration: 0, maxZoom: 16 });
    });
    const punto = el("div", "mr-yo"); punto.append(el("span", null, "Tú"));
    const marca = new maplibregl.Marker({ element: punto });
    return {
      listo(fn) { if (mapa.loaded()) fn(); else mapa.once("load", fn); },
      mover(lng, lat, viejo) {
        punto.classList.toggle("viejo", !!viejo);
        marca.setLngLat([lng, lat]); if (!marca._map) marca.addTo(mapa);
      },
      encuadrar(lng, lat) {
        const pr = r.planos.find((p) => p.rol === "principal");
        const b = new maplibregl.LngLatBounds([lng, lat], [lng, lat]); if (pr) b.extend(pr.centro);
        mapa.fitBounds(b, { padding: { top: 100, bottom: 50, left: 70, right: 80 }, duration: 600, maxZoom: 16 });
      },
    };
  }

  async function armar(d) {
    if (d.tipo !== "vendedor" || !d.yo || !d.buzon) return null;
    const r = await llamarBuzon(d, "gps_mi_ruta", { p_usuario: d.yo.usuario, p_firma: d.yo.firma });
    if (!r || !r.ruta || !r.planos || !r.planos.length) return null;
    const b = bloque("ancha mi-ruta", "¡Aquí hay que ir a vender!", "diana");
    const pr = r.planos.find((p) => p.rol === "principal") || r.planos[0];
    const al = r.planos.find((p) => p.rol === "alterno");
    b.append(el("div", "mr-sub", "Tu ruta del " + r.desde + " al " + r.hasta + " · " + pr.distrito + " · " + (pr.hogares || 0).toLocaleString("es-PE") + " hogares sin fibra por ganar"));
    const marco = el("div", "mr-mapa-marco");
    const estado = el("div", "mr-estado");
    const caja = el("div", "mr-mapa");
    marco.append(caja, estado);
    const acciones = el("div", "mr-acciones");
    const ir = el("a", "mr-ir", "Cómo llegar a mi plano"); ir.href = rumbo(pr.centro); ir.target = "_blank"; ir.rel = "noopener";
    const yoBtn = el("button", "mr-btn", "Mostrarme en el mapa"); yoBtn.type = "button";
    acciones.append(ir, yoBtn);
    if (al) { const a2 = el("a", "mr-btn", "Cómo llegar al alterno"); a2.href = rumbo(al.centro); a2.target = "_blank"; a2.rel = "noopener"; acciones.append(a2); }
    const hoy = el("div");
    const aviso = el("div", "mr-aviso");
    b.append(marco, acciones, hoy, aviso);

    let vista = null, nav = null;
    const pintar = (res) => {
      const [cls, txt] = estadoTexto(res, nav);
      estado.className = "mr-estado " + cls; estado.textContent = txt;
      hoy.replaceChildren(chipsHoy(res.hoy));
      aviso.replaceChildren();
      const link = enlaceTraccar(d);
      if (link && (res.cada_min === null || res.cada_min === undefined || res.cada_min > 2)) {
        aviso.append(el("span", null, "Pon tu Traccar a 1 minuto para que tu día se mida completo: "));
        const a = el("a", null, "Actualizar mi Traccar"); a.href = link; aviso.append(a);
      }
      if (vista && !nav && res.yo && res.yo.lat) vista.mover(res.yo.lng, res.yo.lat, res.yo.hace_min > FRESCO_MIN);
    };
    pintar(r);
    let ultimo = r;

    const seguir = () => {
      if (!navigator.geolocation || vigia !== null) return;
      vigia = navigator.geolocation.watchPosition((pos) => {
        nav = dondeEstoy(ultimo, pos.coords.longitude, pos.coords.latitude);
        if (vista) { const primera = yoBtn.dataset.listo !== "1"; vista.mover(nav.lng, nav.lat, false); if (primera) vista.encuadrar(nav.lng, nav.lat); }
        yoBtn.dataset.listo = "1"; yoBtn.textContent = "Centrar en mí";
        pintar(ultimo);
      }, () => { yoBtn.textContent = "Da permiso de ubicación al navegador"; }, { enableHighAccuracy: true, maximumAge: 30000, timeout: 20000 });
    };
    yoBtn.addEventListener("click", () => { if (nav && vista) vista.encuadrar(nav.lng, nav.lat); else seguir(); });
    // si ya dio el permiso antes, lo mostramos sin preguntar
    if (navigator.permissions) navigator.permissions.query({ name: "geolocation" }).then((p) => { if (p.state === "granted") seguir(); }).catch(() => {});

    cargarMapa().then(() => {
      vista = pintarMapa(caja, r); pintar(ultimo); if (nav) vista.mover(nav.lng, nav.lat, false);
      // si está fuera de su plano, que se vea él y su plano a la vez
      vista.listo(() => {
        const y = nav || (ultimo.yo && ultimo.yo.hace_min <= FRESCO_MIN ? ultimo.yo : null);
        if (y && y.en !== "principal") vista.encuadrar(y.lng, y.lat);
      });
    })
      .catch(() => { caja.replaceChildren(el("div", "mr-sin-mapa", "No se pudo cargar el mapa. Usa \"Cómo llegar a mi plano\".")); });

    clearInterval(reloj);
    reloj = setInterval(async () => {
      if (document.hidden || !document.body.contains(b)) return;
      const nuevo = await llamarBuzon(d, "gps_mi_ruta", { p_usuario: d.yo.usuario, p_firma: d.yo.firma });
      if (nuevo && nuevo.ruta) { ultimo = nuevo; if (nav) nav = dondeEstoy(nuevo, nav.lng, nav.lat); pintar(nuevo); }
    }, CADA);
    return b;
  }

  async function montar(d) {
    const b = await armar(d).catch(() => null);
    if (!b) return;
    const viejo = document.querySelector(".mi-ruta"); if (viejo) viejo.remove();
    const jug = app.querySelector(".jugador");
    app.insertBefore(b, jug ? jug.nextSibling : app.firstChild);
  }
  function salir() { clearInterval(reloj); if (vigia !== null && navigator.geolocation) navigator.geolocation.clearWatch(vigia); vigia = null; }
  return { montar, salir };
})();
