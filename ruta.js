"use strict";
// "¡Aquí hay que ir a vender!" (20.12.2026): el vendedor ve su plano de la semana en un mapa, dónde está él y cómo va su día.
// La ruta sale de gps.ruta_semana (direccionamiento de Terreno); su posición, de Traccar (gps_mi_ruta) o, si da permiso,
// del navegador mientras tiene la página abierta. La posición del navegador solo se dibuja: no se envía a ningún lado.
const MiRuta = (() => {
  const CADA = 60000;                                    // se refresca cada minuto con la página abierta
  const FRESCO_MIN = 20;                                  // una posición de Traccar más vieja que esto no se dibuja como "ahora"
  const COLOR = { principal: "#F8C32C", alterno: "#8F8BC9" };
  const ROTULO = { principal: "1", alterno: "2" };
  const TRAZO = "#1F3A93";                                // recorrido de hoy (21.12.2026, Luis: "que se muestre el movimiento")
  const HUECO_MIN = 15, SALTO_M = 1000;                   // la línea se corta si no hubo señal 15 min o saltó más de 1 km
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
                                          heartbeat: "60", stop_detection: "false", buffer: "true", wakelock: "true" }).toString();
    const tienda = "https://play.google.com/store/apps/details?id=org.traccar.client";
    return ios ? "org.traccar.client://config?" + ajustes
      : "intent://config?" + ajustes + "#Intent;scheme=org.traccar.client;package=org.traccar.client;S.browser_fallback_url=" + encodeURIComponent(tienda) + ";end";
  }

  // qué le decimos arriba del mapa
  function estadoTexto(r, nav) {
    const yo = nav || (r.yo && r.yo.hace_min <= FRESCO_MIN ? r.yo : null);
    if (yo && yo.en === "principal") return ["ok", "Estás en tu plano 1. ¡A tocar puertas!"];
    if (yo && yo.en === "alterno") return ["ok", "Estás en tu plano 2."];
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

  // recorrido de hoy: [lng, lat, minuto] en orden -> tramos, cortados donde se perdió la señal
  function tramos(rec) {
    const out = []; let cur = [];
    const lejos = (a, b) => {
      const k = 111320, dx = (b[0] - a[0]) * k * Math.cos(a[1] * Math.PI / 180), dy = (b[1] - a[1]) * k;
      return Math.hypot(dx, dy) > SALTO_M;
    };
    for (const p of rec || []) {
      const q = cur[cur.length - 1];
      if (q && (p[2] - q[2] > HUECO_MIN || lejos(q, p))) { if (cur.length > 1) out.push(cur.map((c) => [c[0], c[1]])); cur = []; }
      cur.push(p);
    }
    if (cur.length > 1) out.push(cur.map((c) => [c[0], c[1]]));
    return out;
  }


  // Zonas calientes (Luis, 25.12.2026: "decirle al asesor que ahí está la oportunidad"; "no pongamos clientes ni números, pero
  // hagamos llamativo el hacernos caso"). Manzanas con más casas según el Censo (zonas_calientes.py): naranja que late = donde
  // más casas hay juntas; amarillo = las que siguen; "Empieza aquí" en la mancha más grande. Nada de clientes ni cifras.
  const latidos = new WeakMap();
  function pintarCalor(mapa, id, zona, conInicio = true) {
    if (!zona) return null;
    const capa = (k, geom, color, op) => {
      if (!geom) return;
      mapa.addSource(id + "-" + k, { type: "geojson", data: { type: "Feature", geometry: geom, properties: {} } });
      mapa.addLayer({ id: id + "-" + k, type: "fill", source: id + "-" + k,
                      paint: { "fill-color": color, "fill-opacity": op, "fill-opacity-transition": { duration: 1100 } } });
      mapa.addLayer({ id: id + "-" + k + "-b", type: "line", source: id + "-" + k,
                      paint: { "line-color": color, "line-width": 1.5, "line-opacity": 0.9 } });
    };
    capa("cal", zona.cal, "#FFA94D", 0.45);
    capa("muy", zona.muy, "#FF5A1F", 0.6);
    if (zona.muy) {
      const lista = latidos.get(mapa) || [];
      lista.push(id + "-muy"); latidos.set(mapa, lista);
      if (lista.length === 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        let alto = false;
        const t = setInterval(() => {
          if (!mapa.getStyle()) { clearInterval(t); return; }
          alto = !alto;
          for (const c of latidos.get(mapa) || []) if (mapa.getLayer(c)) mapa.setPaintProperty(c, "fill-opacity", alto ? 0.8 : 0.45);
        }, 1200);
      }
    }
    if (!conInicio || !zona.inicio) return null;
    const m = document.createElement("div");
    m.className = "mr-fuego";
    m.innerHTML = '<span class="mr-fuego-anillo"></span><span class="mr-fuego-tx">🔥 Empieza aquí</span>';
    const a = document.createElement("a");
    a.href = rumbo(zona.inicio); a.target = "_blank"; a.rel = "noopener"; a.className = "mr-fuego-link";
    a.append(m);
    return new maplibregl.Marker({ element: a, anchor: "bottom" }).setLngLat(zona.inicio).addTo(mapa);
  }
  function leyendaCalor() {
    const c = document.createElement("div");
    c.className = "mr-calor-ley";
    c.innerHTML = '<b>🔥 Aquí está tu oportunidad</b><span><i class="mr-c-muy"></i>Donde más casas hay juntas: empieza por aquí</span>'
      + '<span><i class="mr-c-cal"></i>Sigue por estas manzanas</span>';
    return c;
  }

  function pintarMapa(caja, r, calor) {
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
        const zc = calor && calor[String(p.plano || "").toUpperCase()];
        if (zc) { mapa.setPaintProperty("pl-" + p.rol, "fill-opacity", 0.12); pintarCalor(mapa, "cal-" + p.rol, zc, p.rol === "principal"); }
        const et = el("div", "mr-et " + p.rol, ROTULO[p.rol]);
        new maplibregl.Marker({ element: et }).setLngLat(p.centro).addTo(mapa);
        const polys = p.geom.type === "MultiPolygon" ? p.geom.coordinates : [p.geom.coordinates];
        for (const q of polys) for (const c of q[0]) caja2.extend(c);
      }
      mapa.addSource("recorrido", { type: "geojson", data: geoTrazo(pendiente) });
      mapa.addLayer({ id: "recorrido-borde", type: "line", source: "recorrido", layout: { "line-join": "round", "line-cap": "round" },
                      paint: { "line-color": "#FFFFFF", "line-width": 6, "line-opacity": 0.9 } });
      mapa.addLayer({ id: "recorrido", type: "line", source: "recorrido", layout: { "line-join": "round", "line-cap": "round" },
                      paint: { "line-color": TRAZO, "line-width": 3.5 } });
      // si principal y alterno están muy lejos, el mapa arranca en el principal
      const pr = r.planos.find((p) => p.rol === "principal");
      const ancho = caja2.getNorthEast().lng - caja2.getSouthWest().lng;
      if (ancho > 0.05 && pr) mapa.jumpTo({ center: pr.centro, zoom: 14.5 }); else mapa.fitBounds(caja2, { padding: 40, duration: 0, maxZoom: 16 });
    });
    let pendiente = r.recorrido || [];
    const inicio = el("div", "mr-inicio", "Inicio");
    const marcaInicio = new maplibregl.Marker({ element: inicio });
    function geoTrazo(rec) { return { type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: tramos(rec) } }; }
    const punto = el("div", "mr-yo"); punto.append(el("span", null, "Tú"));
    const marca = new maplibregl.Marker({ element: punto });
    return {
      listo(fn) { if (mapa.loaded()) fn(); else mapa.once("load", fn); },
      mover(lng, lat, viejo) {
        punto.classList.toggle("viejo", !!viejo);
        marca.setLngLat([lng, lat]); if (!marca._map) marca.addTo(mapa);
      },
      trazo(rec) {
        pendiente = rec || [];
        const src = mapa.getSource && mapa.getSource("recorrido");
        if (src) src.setData(geoTrazo(pendiente));
        if (pendiente.length) { marcaInicio.setLngLat([pendiente[0][0], pendiente[0][1]]); if (!marcaInicio._map) marcaInicio.addTo(mapa); }
        else marcaInicio.remove();
      },
      encuadrar(lng, lat) {
        const pr = r.planos.find((p) => p.rol === "principal");
        const b = new maplibregl.LngLatBounds([lng, lat], [lng, lat]); if (pr) b.extend(pr.centro);
        mapa.fitBounds(b, { padding: { top: 100, bottom: 50, left: 70, right: 80 }, duration: 600, maxZoom: 16 });
      },
    };
  }

  // Ventana "Tu ubicación no está llegando" (21.12.2026). Sale al entrar, en la jornada, solo a quien aceptó compartir,
  // cuando Traccar lleva más de 15 minutos sin reportar o sigue con la configuración vieja (más de 2 min entre puntos).
  // Siempre tiene salida ("Ahora no"); lo que toca se registra en gps.avisos para que el supervisor sepa a quién llamar.
  const Ventana = (() => {
    const SIN_SENAL_MIN = 15, LENTO_MIN = 2, ESPERA_SEG = 15, INTENTOS = 8;   // "Ya lo activé" espera hasta 2 minutos
    const PAUSA_MS = 2 * 3600 * 1000;                                         // tras "Ahora no", no vuelve a salir en 2 horas
    const CLAVE = "alcanzaaz-ventana-gps";
    let velo = null, sondeo = null;

    function enJornada() {
      const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Lima", weekday: "short", hour: "2-digit",
        minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
      const hm = p.hour + ":" + p.minute;
      return p.weekday !== "Sun" && hm >= "08:00" && hm <= "19:30";
    }
    const pausado = () => { try { return Date.now() - Number(localStorage.getItem(CLAVE) || 0) < PAUSA_MS; } catch (e) { return false; } };
    const pausar = () => { try { localStorage.setItem(CLAVE, String(Date.now())); } catch (e) { /* nada */ } };
    const registrar = (d, accion) => llamarBuzon(d, "gps_aviso", { p_usuario: d.yo.usuario, p_firma: d.yo.firma, p_accion: accion }).catch(() => null);

    // qué falla: sin señal (no llega nada hace rato) o lento (llega, pero con la configuración de 5 minutos)
    function motivo(r) {
      if (!r.yo || r.yo.hace_min === null || r.yo.hace_min > SIN_SENAL_MIN) return "sin_senal";
      if (r.cada_min !== null && r.cada_min !== undefined && r.cada_min > LENTO_MIN) return "lento";
      if (r.actualizo === false) return "actualizar";   // 22.12.2026: falta aplicar la configuración con wake lock
      return null;
    }

    // el camino a la batería cambia según la marca; los nombres pueden variar un poco según el modelo
    function pasoBateria() {
      const ua = navigator.userAgent;
      if (/iPhone|iPad|iPod/i.test(ua)) return ["En tu iPhone", "Ajustes › Traccar › Ubicación: Siempre, con Ubicación exacta encendida. No cierres Traccar deslizándola hacia arriba."];
      if (/SM-|Samsung/i.test(ua)) return ["En tu Samsung", "Ajustes › Aplicaciones › Traccar Client › Batería › Sin restricciones. Y en Batería › Límites de uso en segundo plano, saca a Traccar de las apps en suspensión."];
      if (/Xiaomi|Redmi|POCO|\bMi \d|M2\d{3}/i.test(ua)) return ["En tu Xiaomi o Redmi", "Ajustes › Aplicaciones › Administrar aplicaciones › Traccar Client › Ahorro de batería › Sin restricciones. Activa también Inicio automático."];
      if (/moto|XT\d{4}/i.test(ua)) return ["En tu Motorola", "Ajustes › Apps › Traccar Client › Batería › Sin restricciones."];
      if (/Huawei|Honor|HUAWEI/i.test(ua)) return ["En tu Huawei o Honor", "Ajustes › Batería › Inicio de aplicaciones › Traccar Client: ponlo en manual y deja encendidas las tres opciones."];
      if (/CPH\d|RMX\d|OPPO|realme/i.test(ua)) return ["En tu Oppo o Realme", "Ajustes › Batería › Traccar Client › Permitir actividad en segundo plano."];
      return ["En tu celular", "Ajustes › Aplicaciones › Traccar Client › Batería › Sin restricciones. En Permisos › Ubicación: Permitir todo el tiempo."];
    }

    function enlaceInicio(d) {
      const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
      const tienda = "https://play.google.com/store/apps/details?id=org.traccar.client";
      return ios ? "org.traccar.client://action/start"
        : "intent://action/start#Intent;scheme=org.traccar.client;package=org.traccar.client;S.browser_fallback_url=" + encodeURIComponent(tienda) + ";end";
    }

    function cerrar() {
      clearInterval(sondeo); sondeo = null;
      if (velo) { velo.remove(); velo = null; document.body.classList.remove("con-ventana"); }
    }

    function abrir(d, r, que) {
      cerrar();
      velo = el("div", "vg-velo");
      const caja = el("div", "vg-caja"); caja.setAttribute("role", "dialog"); caja.setAttribute("aria-modal", "true");
      const titulo = el("h2", "vg-titulo", que === "actualizar" ? "Actualiza tu Traccar" : que === "lento" ? "Pon tu Traccar a 1 minuto" : "Tu ubicación no está llegando");
      titulo.id = "vg-titulo"; caja.setAttribute("aria-labelledby", "vg-titulo");
      const texto = que === "actualizar"
        ? "Con un solo toque tu Traccar ya no se apaga solo y tu día se mide completo. No tienes que entrar a ningún ajuste."
        : que === "lento"
        ? "Tu Traccar manda tu ubicación cada " + Math.round(r.cada_min) + " minutos. A 1 minuto tu día se mide completo y te guiamos mejor a tu plano."
        : r.yo && r.yo.hora ? "No vemos tu ubicación desde las " + r.yo.hora + ". Sin ella tu día no se mide y no te podemos guiar a tu plano."
          : "Hoy todavía no vemos tu ubicación. Sin ella tu día no se mide y no te podemos guiar a tu plano.";
      caja.append(titulo, el("p", "vg-texto", texto));

      const pasos = el("ol", "vg-pasos");
      const paso = (t, det, boton, href) => {
        const li = el("li", "vg-paso"); li.append(el("b", null, t));
        if (det) li.append(el("span", null, det));
        if (boton) {
          const a = el("a", "vg-accion", boton); a.href = href;
          if (href === config) a.addEventListener("click", () => { registrar(d, "config_v2"); r.actualizo = true; });
          li.append(a);
        }
        pasos.append(li);
      };
      const config = enlaceTraccar(d);
      const falta = r.actualizo === false;
      if (que === "actualizar") paso("Actualiza tu Traccar", "Se abre Traccar y te pregunta si aplicas la configuración: toca Aceptar.", "Actualizar mi Traccar", config);
      else if (falta) paso("Actualiza tu Traccar", "Se abre Traccar y te pregunta si aplicas la configuración: toca Aceptar.", "Actualizar mi Traccar", config);
      if (que === "actualizar") { /* solo ese paso y la batería */ }
      else if (que === "lento" && !falta) paso("Actualiza la configuración", "Se abre Traccar y te pregunta si la aplicas: toca Aceptar.", "Poner Traccar a 1 minuto", config);
      else if (que === "sin_senal") paso("Prende Traccar", "Se abre la app y se enciende el envío.", "Activar Traccar", enlaceInicio(d));
      const [marca, camino] = pasoBateria();
      paso("Que el celular no la apague", marca + ": " + camino, null, null);
      if (que === "sin_senal" && !falta) paso("Si sigue sin llegar", "Pon la configuración de nuevo y toca Aceptar.", "Poner Traccar a 1 minuto", config);
      caja.append(pasos);

      const estado = el("p", "vg-estado"); estado.setAttribute("aria-live", "polite");
      const botones = el("div", "vg-botones");
      const rotuloListo = que === "lento" || que === "actualizar" ? "Ya lo actualicé" : "Ya lo activé";
      const listo = el("button", "vg-listo", rotuloListo); listo.type = "button";
      const luego = el("button", "vg-luego", "Ahora no"); luego.type = "button";
      botones.append(listo, luego);
      caja.append(estado, botones, el("p", "vg-nota", "Solo se registra tu ubicación en tu jornada, de lunes a sábado de 08:00 a 19:30."));
      velo.append(caja);
      document.body.append(velo); document.body.classList.add("con-ventana");
      listo.focus();

      luego.addEventListener("click", () => { pausar(); registrar(d, "ahora_no"); cerrar(); });
      velo.addEventListener("keydown", (e) => { if (e.key === "Escape") luego.click(); });
      listo.addEventListener("click", () => {
        if (listo.dataset.fin === "1") { cerrar(); return; }
        if (que === "actualizar") { cerrar(); return; }   // se registra al tocar el enlace, no aquí
        registrar(d, "ya_activo");
        listo.disabled = true; listo.textContent = "Revisando…";
        estado.className = "vg-estado"; estado.textContent = "Estamos esperando tu ubicación. Puede tardar hasta 2 minutos.";
        let n = 0;
        clearInterval(sondeo);
        sondeo = setInterval(async () => {
          n += 1;
          const nuevo = await llamarBuzon(d, "gps_mi_ruta", { p_usuario: d.yo.usuario, p_firma: d.yo.firma }).catch(() => null);
          const llego = nuevo && nuevo.yo && nuevo.yo.hace_min !== null && nuevo.yo.hace_min <= 1 && (que !== "lento" || motivo(nuevo) === null);
          if (llego) {
            clearInterval(sondeo); sondeo = null; registrar(d, "llego");
            estado.className = "vg-estado ok"; estado.textContent = "Listo, ya te vemos en el mapa. ¡A vender!";
            listo.textContent = "Cerrar"; listo.disabled = false; listo.dataset.fin = "1"; luego.hidden = true;
          } else if (n >= INTENTOS) {
            clearInterval(sondeo); sondeo = null; registrar(d, "no_llego");
            estado.className = "vg-estado mal"; estado.textContent = "Todavía no llega. Revisa el paso de la batería y vuelve a tocar Activar Traccar.";
            listo.disabled = false; listo.textContent = rotuloListo;
          }
        }, ESPERA_SEG * 1000);
      });
      registrar(d, "mostrado");
    }

    function revisar(d, r) {
      if (!d.gps || !r || !r.consiente || !enJornada() || pausado()) return;
      const que = motivo(r);
      if (que) abrir(d, r, que);
    }
    return { revisar, cerrar, _abrir: abrir };
  })();

  function armar(d, r) {
    if (!r.ruta || !r.planos || !r.planos.length) return null;
    const b = bloque("ancha mi-ruta", "¡Aquí hay que ir a vender!", "diana");
    const pr = r.planos.find((p) => p.rol === "principal") || r.planos[0];
    const al = r.planos.find((p) => p.rol === "alterno");
    b.append(el("div", "mr-sub", "Tu ruta del " + r.desde + " al " + r.hasta + " · " + pr.distrito + " · " + (pr.hogares || 0).toLocaleString("es-PE") + " hogares sin fibra por ganar"));
    const marco = el("div", "mr-mapa-marco");
    const estado = el("div", "mr-estado");
    const caja = el("div", "mr-mapa");
    marco.append(caja, estado);
    const acciones = el("div", "mr-acciones");
    const ir = el("a", "mr-ir", "Cómo llegar al plano 1"); ir.href = rumbo(pr.centro); ir.target = "_blank"; ir.rel = "noopener";
    const yoBtn = el("button", "mr-btn", "Mostrarme en el mapa"); yoBtn.type = "button";
    acciones.append(ir, yoBtn);
    if (al) { const a2 = el("a", "mr-btn", "Cómo llegar al plano 2"); a2.href = rumbo(al.centro); a2.target = "_blank"; a2.rel = "noopener"; acciones.append(a2); }
    const hoy = el("div");
    const aviso = el("div", "mr-aviso");
    const leyenda = el("div", "mr-leyenda");
    leyenda.append(el("span", "mr-leyenda-linea"), el("span", null, "Tu recorrido de hoy (se corta donde no llegó tu ubicación)"));
    const conCalor = d.calor && r.planos.some((p) => d.calor[String(p.plano || "").toUpperCase()]);
    b.append(marco);
    if (conCalor) b.append(leyendaCalor());
    b.append(leyenda, acciones, hoy, aviso);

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
      if (vista) vista.trazo(res.recorrido);
      leyenda.hidden = !(res.recorrido && res.recorrido.length > 1);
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
      vista = pintarMapa(caja, r, d.calor); pintar(ultimo); if (nav) vista.mover(nav.lng, nav.lat, false);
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
    if (d.tipo !== "vendedor" || !d.yo || !d.buzon) return;
    const r = await llamarBuzon(d, "gps_mi_ruta", { p_usuario: d.yo.usuario, p_firma: d.yo.firma }).catch(() => null);
    if (!r) return;
    try { Ventana.revisar(d, r); } catch (e) { /* la ventana nunca debe tumbar la página */ }
    let b = null;
    try { b = armar(d, r); } catch (e) { b = null; }
    if (!b) return;
    const viejo = document.querySelector(".mi-ruta"); if (viejo) viejo.remove();
    const jug = app.querySelector(".jugador");
    app.insertBefore(b, jug ? jug.nextSibling : app.firstChild);
  }
  function salir() { Ventana.cerrar(); clearInterval(reloj); if (vigia !== null && navigator.geolocation) navigator.geolocation.clearWatch(vigia); vigia = null; }
  // a los del acelerador no se les dibuja la ruta de la semana, pero igual se les avisa si su Traccar no está llegando
  async function ventana(d) {
    const r = await llamarBuzon(d, "gps_mi_ruta", { p_usuario: d.yo.usuario, p_firma: d.yo.firma }).catch(() => null);
    if (r) try { Ventana.revisar(d, r); } catch (e) { /* la ventana nunca debe tumbar la página */ }
  }
  return { montar, salir, ventana, cargarMapa, pintarCalor, leyendaCalor };
})();
