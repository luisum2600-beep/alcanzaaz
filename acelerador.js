"use strict";
// Acelerador de fin de año (22.12.2026, Luis: "cómo van a ver sus planos los vendedores"). Solo para los 30 del acelerador:
// sus 3 planos en el mapa, dónde está, sus horas de señal de hoy contra la meta de 4 h y lo que lleva ganado.
// Planos, ubicación y horas: gps_mi_acelerador (Supabase). Instaladas en sus planos: d.acelerador (Scord, script 36).
// Una instalada suma si el plan es de 500 Mbps (S/ 20) o 1000 Mbps o más (S/ 40) y el día de la venta tuvo 4 h de señal.
const Acelerador = (() => {
  const CADA = 60000;
  const FRESCO_MIN = 20;
  const COLORES = ["#F8C32C", "#8F8BC9", "#3DDC84"];
  const TESELAS = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
  let reloj = null;

  const hm = (min) => {
    const m = Math.max(0, Math.round(min || 0));
    return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0");
  };
  const metros = (m) => m < 1000 ? Math.round(m / 10) * 10 + " m" : (m / 1000).toFixed(1).replace(".", ",") + " km";
  const rumbo = (c) => "https://www.google.com/maps/dir/?api=1&destination=" + c[1] + "," + c[0] + "&travelmode=walking";
  const soles = (n) => "S/ " + (n || 0).toLocaleString("es-PE");
  const ddmm = (iso) => iso ? iso.slice(8, 10) + "." + iso.slice(5, 7) : "";

  // cuánto paga cada instalada: el plan manda; el día de la venta tiene que llegar a la meta de señal
  function valor(x, minutos, meta) {
    if (!(x.mbps >= 500)) return { monto: 0, por: "Plan de " + (x.mbps || "?") + " Mbps: no suma" };
    const m = (minutos || {})[x.venta];
    if (m === undefined || m < meta) return { monto: 0, por: "El " + ddmm(x.venta) + " tuviste " + hm(m || 0) + " de señal: no llegó a 4 h" };
    return { monto: x.mbps >= 1000 ? 40 : 20, por: "" };
  }

  function estadoTexto(r) {
    const yo = r.yo && r.yo.hace_min <= FRESCO_MIN ? r.yo : null;
    if (yo && yo.en) return ["ok", "Estás en tu plano " + yo.en + ". ¡Lo que instales aquí suma!"];
    if (yo && yo.cerca) return ["lejos", "Estás a " + metros(yo.cerca.m) + " de tu plano " + yo.cerca.orden + "."];
    if (r.yo && r.yo.hora) return ["mal", "Tu ubicación no llega desde las " + r.yo.hora + ". Prende Traccar: sin señal no suma."];
    return ["mal", "Todavía no vemos tu ubicación. Prende Traccar para que tu día cuente."];
  }

  function medidor(r) {
    const meta = r.meta_min || 240;
    const hoy = (r.minutos || {})[r.hoy] || 0;
    const ok = hoy >= meta;
    const c = el("div", "ac-hoy" + (ok ? " ok" : ""));
    const t = el("div", "ac-hoy-txt");
    t.append(el("b", null, hm(hoy)), document.createTextNode(" de señal hoy"), el("span", null, "meta 4 h"));
    const barra = el("div", "ac-barra"); const lleno = el("i");
    lleno.style.width = Math.min(100, Math.round(hoy / meta * 100)) + "%";
    barra.append(lleno);
    c.append(t, barra, el("p", "ac-hoy-nota", ok ? "¡Hoy ya cuenta! Lo que vendas hoy en tus planos suma."
      : "Te faltan " + hm(meta - hoy) + " para que lo que vendas hoy sume."));
    return c;
  }

  function resumen(lista) {
    const ganado = lista.reduce((s, x) => s + x.monto, 0), suman = lista.filter((x) => x.monto > 0).length;
    const c = el("div", "ac-resumen");
    const g = el("div", "ac-cifra grande"); g.append(el("b", null, soles(ganado)), el("span", null, "ganado"));
    const n = el("div", "ac-cifra"); n.append(el("b", null, String(suman)), el("span", null, suman === 1 ? "instalada que suma" : "instaladas que suman"));
    c.append(g, n);
    return c;
  }

  function tarjetas(planos) {
    const c = el("div", "ac-planos");
    for (const p of planos) {
      const t = el("div", "ac-plano");
      const n = el("span", "ac-num", String(p.orden)); n.style.background = COLORES[(p.orden - 1) % 3];
      const tx = el("div", "ac-plano-tx");
      tx.append(el("b", null, p.plano), el("span", null, p.distrito), el("span", "ac-ganar", (p.ganar || 0).toLocaleString("es-PE") + " casas por ganar"));
      const a = el("a", "ac-ir", "Cómo llegar"); a.href = rumbo(p.centro); a.target = "_blank"; a.rel = "noopener";
      t.append(n, tx, a);
      c.append(t);
    }
    return c;
  }

  function instaladas(lista) {
    const c = el("div", "ac-inst");
    c.append(el("h3", null, "Tus instaladas en tus planos"));
    if (!lista.length) { c.append(el("p", "ac-vacio", "Todavía ninguna. Tu primera instalada de 500 Mbps suma S/ 20 y la de 1000 Mbps o más, S/ 40.")); return c; }
    for (const x of lista) {
      const f = el("div", "ac-fila" + (x.monto ? "" : " no"));
      const izq = el("div");
      izq.append(el("b", null, ddmm(x.instalada) + " · " + x.plano), el("span", null, x.plan + (x.por ? " · " + x.por : "")));
      f.append(izq, el("strong", null, x.monto ? soles(x.monto) : "no suma"));
      c.append(f);
    }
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
    const punto = el("div", "mr-yo"); punto.append(el("span", null, "Tú"));
    const marca = new maplibregl.Marker({ element: punto });
    mapa.on("load", () => {
      const caja2 = new maplibregl.LngLatBounds();
      for (const p of r.planos.slice().reverse()) {
        const id = "ac-" + p.orden, color = COLORES[(p.orden - 1) % 3];
        mapa.addSource(id, { type: "geojson", data: { type: "Feature", geometry: p.geom, properties: {} } });
        mapa.addLayer({ id, type: "fill", source: id, paint: { "fill-color": color, "fill-opacity": 0.3 } });
        mapa.addLayer({ id: id + "-b", type: "line", source: id, paint: { "line-color": color, "line-width": 3 } });
        const zc = calor && calor[String(p.plano || "").toUpperCase()];
        if (zc) { mapa.setPaintProperty(id, "fill-opacity", 0.1); MiRuta.pintarCalor(mapa, "cal-" + p.orden, zc, p.orden === 1); }
        const et = el("div", "ac-et", String(p.orden)); et.style.background = color;
        new maplibregl.Marker({ element: et }).setLngLat(p.centro).addTo(mapa);
        const polys = p.geom.type === "MultiPolygon" ? p.geom.coordinates : [p.geom.coordinates];
        for (const q of polys) for (const c of q[0]) caja2.extend(c);
      }
      const y = r.yo && r.yo.hace_min <= FRESCO_MIN ? r.yo : null;
      if (y) caja2.extend([y.lng, y.lat]);
      mapa.fitBounds(caja2, { padding: { top: 95, bottom: 30, left: 30, right: 30 }, duration: 0, maxZoom: 16 });
    });
    return {
      mover(yo) {
        if (!yo || !yo.lat) { marca.remove(); return; }
        punto.classList.toggle("viejo", yo.hace_min > FRESCO_MIN);
        marca.setLngLat([yo.lng, yo.lat]); if (!marca._map) marca.addTo(mapa);
      },
    };
  }

  const horaLima = (iso) => new Date(iso).toLocaleString("es-PE", { timeZone: "America/Lima", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).replace("/", ".").replace(",", " a las");

  // Luis (23.12.2026): "una alerta que los mande a ver los planos, tipo esos botones flotantes". Encima del buzón; se esconde
  // mientras el bloque está a la vista. Antes de aceptar invita a aceptar; después, lleva a los planos.
  let flot = null, mirador = null, yaAcepto = false;
  function quitarFlotante() {
    if (mirador) { mirador.disconnect(); mirador = null; }
    const viejo = document.getElementById("ac-flot"); if (viejo) viejo.remove();
    flot = null;
  }
  function textoFlotante(ya) {
    yaAcepto = ya;
    if (!flot) return;
    flot.classList.toggle("late", !ya);
    flot.replaceChildren(icono("rayo"), el("span", null, ya ? "Ver mis 3 planos" : "¡Acepta tu acelerador!"));
  }
  function flotante(b) {
    quitarFlotante();
    flot = el("button", "ac-flot");
    flot.id = "ac-flot"; flot.type = "button";
    flot.setAttribute("aria-label", "Ir a mis 3 planos del acelerador");
    flot.addEventListener("click", () => b.scrollIntoView({ behavior: "smooth", block: "start" }));
    textoFlotante(yaAcepto);
    document.body.append(flot);
    if ("IntersectionObserver" in window) {
      mirador = new IntersectionObserver(([e]) => { if (flot) flot.classList.toggle("oculto", e.isIntersecting); }, { threshold: 0.12 });
      mirador.observe(b);
    }
  }

  function aceptado(caja, iso) {
    textoFlotante(true);
    caja.className = "ac-acepta ok";
    caja.replaceChildren(el("b", null, "¡Estás dentro del acelerador!"), el("span", null, "Aceptaste el " + horaLima(iso) + "."));
  }

  async function montarAcepto(d, caja) {
    const ya = await llamarBuzon(d, "mi_acelerador_acepto", { p_usuario: d.yo.usuario, p_firma: d.yo.firma }).catch(() => null);
    if (ya) { aceptado(caja, ya); return; }
    const boton = el("button", "ac-acepto-btn", "Acepto, entro al acelerador");
    boton.type = "button";
    const aviso = el("span", "ac-acepta-aviso", "Toca para confirmar que participas.");
    boton.addEventListener("click", async () => {
      boton.disabled = true;
      const hora = await llamarBuzon(d, "aceptar_acelerador", { p_usuario: d.yo.usuario, p_firma: d.yo.firma,
        p_dispositivo: esCelular() ? "celular" : "computadora" }).catch(() => null);
      if (hora) { aceptado(caja, hora); return; }
      aviso.textContent = "No pudimos guardar tu respuesta. Revisa tu conexión e inténtalo otra vez.";
      boton.disabled = false;
    });
    caja.replaceChildren(boton, aviso);
  }

  function armar(d, r) {
    const a = d.acelerador;
    const b = bloque("ancha acelerador", "Acelerador de fin de año", "rayo");
    const sub = el("div", "ac-sub", "Trabaja tus 3 planos cerca de donde ya vendes y gana.");
    sub.append(el("span", "ac-fechas", "Del " + ddmm(r.desde) + " al " + ddmm(r.hasta)));
    b.append(sub);
    const premios = el("div", "ac-premios");
    for (const [m, t] of [["S/ 20", "por instalada de 500\u00a0Mbps"], ["S/ 40", "por instalada de 1000\u00a0Mbps o más"]]) {
      const p = el("div", "ac-premio"); p.append(el("b", null, m), el("span", null, t)); premios.append(p);
    }
    const cabeza = el("div"), marco = el("div", "mr-mapa-marco"), estado = el("div", "mr-estado"), caja = el("div", "mr-mapa");
    marco.append(caja, estado);
    const cuerpo = el("div");
    // Luis (22.12.2026): el pago por Yape el mismo día es lo que vende esta mecánica: va grande, arriba
    const yape = el("div", "ac-yape");
    yape.append(el("b", null, "Te pagamos por Yape"), el("span", null, "a tu número, al cierre de cada día"), el("span", null, "por tus instaladas"));
    const reglas = el("p", "ac-reglas", "Suman las ventas programadas desde el " + ddmm(r.desde) + " que se instalen hasta el " + ddmm(r.hasta) + ". Si el cliente no sigue activo al mes 2, se revierte. Los planes de 300 Mbps o menos no suman. "
      + "Es adicional a tu comisión.");
    // Luis (22.12.2026): "el flyer debe decir que deben tener su Traccar encendido toda la jornada"
    const traccar = el("div", "ac-traccar");
    traccar.append(el("b", null, "Traccar encendido toda la jornada"), el("span", null, "El día con menos de 4 h de señal no suma."));
    // Luis (23.12.2026): "¿podemos tener la traza de quiénes dieron OK al incentivo?". El botón queda hasta que acepta.
    const acepta = el("div", "ac-acepta");
    const conCalor = d.calor && r.planos.some((p) => d.calor[String(p.plano || "").toUpperCase()]);
    b.append(premios, yape, traccar, acepta, cabeza, marco);
    if (conCalor) b.append(MiRuta.leyendaCalor());
    b.append(tarjetas(r.planos), cuerpo, reglas);
    montarAcepto(d, acepta);

    let vista = null;
    const pintar = (res) => {
      // antes del día de arranque (Luis, 22.12.2026: "se desbloquea mañana; hoy solo los mapas"): planos sí, plata no
      if (res.hoy < res.desde) {
        const v = el("div", "ac-pronto");
        // Luis (22.12.2026): "debe estar claro en el candado que las instaladas se consideran desde ventas programadas desde mañana"
        v.append(icono("candado"), el("span", null, "Se activa el " + ddmm(res.desde) + ". Solo suman las ventas que programes desde el " + ddmm(res.desde) +
          " en estos planos, cuando se instalen. Lo que vendiste antes no suma, aunque se instale después. Hoy ve conociéndolos."));
        cabeza.replaceChildren(v);
        cuerpo.replaceChildren();
      } else {
        const lista = (a.instaladas || []).map((x) => ({ ...x, ...valor(x, res.minutos, res.meta_min || 240) }));
        cabeza.replaceChildren(resumen(lista), medidor(res));
        cuerpo.replaceChildren(instaladas(lista));
      }
      const [cls, txt] = estadoTexto(res);
      estado.className = "mr-estado " + cls; estado.textContent = txt;
      if (vista) vista.mover(res.yo);
    };
    pintar(r);
    let ultimo = r;
    MiRuta.cargarMapa().then(() => { vista = pintarMapa(caja, r, d.calor); vista.mover(ultimo.yo); })
      .catch(() => { caja.replaceChildren(el("div", "mr-sin-mapa", "No se pudo cargar el mapa. Usa \"Cómo llegar\" en cada plano.")); });
    clearInterval(reloj);
    reloj = setInterval(async () => {
      if (document.hidden || !document.body.contains(b)) return;
      const nuevo = await llamarBuzon(d, "gps_mi_acelerador", { p_usuario: d.yo.usuario, p_firma: d.yo.firma });
      if (nuevo && nuevo.activo) { ultimo = nuevo; pintar(nuevo); }
    }, CADA);
    return b;
  }

  // devuelve true si el vendedor está en el acelerador y ya se dibujó (así no sale también la ruta de la semana)
  async function montar(d) {
    if (d.tipo !== "vendedor" || !d.yo || !d.buzon || !d.acelerador) return false;
    const r = await llamarBuzon(d, "gps_mi_acelerador", { p_usuario: d.yo.usuario, p_firma: d.yo.firma }).catch(() => null);
    if (!r || !r.activo || !r.planos || !r.planos.length) return false;
    let b = null;
    try { b = armar(d, r); } catch (e) { b = null; }
    if (!b) return false;
    const viejo = document.querySelector(".acelerador"); if (viejo) viejo.remove();
    const jug = app.querySelector(".jugador");
    app.insertBefore(b, jug ? jug.nextSibling : app.firstChild);
    flotante(b);
    return true;
  }
  function salir() { clearInterval(reloj); quitarFlotante(); }
  return { montar, salir, valor };
})();
