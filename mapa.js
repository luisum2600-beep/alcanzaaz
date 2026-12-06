// ------------------------------------------------------------------------------------- mapa de gerencia (solo gerencia)
// Cobertura (planos Fiberlux y zonas Pangea), penetración y base de clientes (nómina diaria de Scord) y venta reciente
// (preventas del SIG, ventas e instaladas de Scord, con cada actualización del tablero). Archivo cifrado aparte con la llave
// de gerencia: sha256(llave + "mapa"). Solo números agregados por plano: ningún dato de clientes.
(function () {
  "use strict";
  const c = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined && txt !== null) e.textContent = txt; return e; };
  const n0 = x => (x === null || x === undefined || !isFinite(x)) ? "—" : Math.round(x).toLocaleString("es-PE");
  const pc = (x, d = 1) => (x === null || x === undefined || !isFinite(x)) ? "—" : (x * 100).toFixed(d) + "%";
  const COL = { indigo: "#443F8F", oscuro: "#2E2A62", lavanda: "#8F8BC9", amarillo: "#F8C32C", dorado: "#B88A0B", rojo: "#C0392B", verde: "#2E8B57", gris: "#C9CBD3" };
  const COL_GRUPO = { "Consolidados": COL.oscuro, "Vendiendo, aún bajo": COL.dorado, "Nunca entramos": COL.rojo, "Los tuvimos y se fueron": COL.lavanda,
                      "Nuevos": COL.verde, "Pangea": "#E6A817", "Sin grupo": COL.gris };
  const CAPAS = [
    ["pen", "Penetración", "clientes activos de cada 100 hogares que pasa la red"],
    ["venta", "Venta 30 días", "ventas de los últimos 30 días por cada mil hogares"],
    ["cambio", "Cambio de la venta", "ventas de los últimos 30 días contra los 30 anteriores"],
    ["cortes", "Cortados 30 días", "clientes cortados en los últimos 30 días"],
    ["grupos", "Grupos de planos", "en qué situación está cada plano de Fiberlux"],
    ["propuestas", "Zonas propuestas", "planos Fiberlux con red, baja penetración y sin venta reciente"]];
  let M = null, mapa = null, capaFiber = null, capaPangea = null, capaSel = "pen", red = "todas", distrito = "";

  async function cargar() {
    if (typeof llaveActual === "undefined" || !llaveActual) return null;
    const base = new Uint8Array(llaveActual), extra = new TextEncoder().encode("mapa");
    const junto = new Uint8Array(base.length + extra.length);
    junto.set(base); junto.set(extra, base.length);
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", junto));
    const id = Array.from(hash, b => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
    const r = await fetch("data/" + id + ".json?t=" + Date.now(), { cache: "no-store" });
    if (!r.ok) return null;
    const sobre = await r.json();
    const k = await crypto.subtle.importKey("raw", base, "AES-GCM", false, ["decrypt"]);
    let plano = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(sobre.n) }, k, b64(sobre.c));
    if (sobre.z) plano = await new Response(new Blob([plano]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    return JSON.parse(new TextDecoder().decode(plano));
  }

  function cargarLeaflet() {
    if (window.L) return Promise.resolve();
    return new Promise((ok, mal) => {
      const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "vendor/leaflet.css"; document.head.append(css);
      const s = document.createElement("script"); s.src = "vendor/leaflet.js"; s.onload = ok; s.onerror = mal; document.head.append(s);
    });
  }

  // fila de un plano como objeto con nombres
  function fila(cod) {
    const r = M.planos[cod];
    if (!r) return null;
    const o = { cod };
    M.campos.forEach((k, i) => { o[k] = r[i]; });
    o.grupoTxt = M.grupos[o.grupo]; o.distritoTxt = M.distritos[o.distrito] || "";
    o.base = o.activos + o.por_cortar;
    o.pen = o.hp > 0 ? o.base / o.hp : null;
    return o;
  }

  const escala = (v, cortes, colores) => { for (let i = 0; i < cortes.length; i++) if (v < cortes[i]) return colores[i]; return colores[colores.length - 1]; };
  const SEQ = ["#E9E8F4", "#C2BFE3", "#8F8BC9", "#443F8F", "#2E2A62"];
  const SEQ_P = ["#FDF3D6", "#F8DE8A", "#F8C32C", "#D79E12", "#9C7208"];

  function estilo(f) {
    const o = fila(f.properties.c);
    const esP = !!(o && o.pangea);
    const oculto = (red === "fiber" && esP) || (red === "pangea" && !esP) || (distrito && (!o || o.distritoTxt !== distrito));
    const base = { weight: esP ? 0.3 : 0.6, color: "#ffffff", opacity: oculto ? 0 : 0.9, fillOpacity: oculto ? 0 : 0.78 };
    if (!o) return { ...base, fillColor: COL.gris, fillOpacity: oculto ? 0 : 0.25 };
    let col = COL.gris;
    if (capaSel === "pen") col = o.pen === null ? COL.gris : (esP ? escala(o.pen, [0.001, 0.005, 0.01, 0.03], SEQ_P) : escala(o.pen, [0.03, 0.06, 0.1, 0.15], SEQ));
    else if (capaSel === "venta") { const v = o.hp > 0 ? o.venta_u30 / o.hp * 1000 : 0; col = escala(v, [0.01, 2, 5, 10], esP ? SEQ_P : SEQ); }
    else if (capaSel === "cambio") { const d = o.venta_u30 - o.venta_p30; col = d >= 3 ? COL.verde : d <= -3 ? COL.rojo : d === 0 && o.venta_u30 === 0 ? "#F1F1F5" : "#D8D7E5"; }
    else if (capaSel === "cortes") col = escala(o.cortados30, [1, 3, 6, 10], ["#F1F1F5", "#F5C6C0", "#E58A80", "#C0392B", "#7E1F15"]);
    else if (capaSel === "grupos") col = COL_GRUPO[o.grupoTxt] || COL.gris;
    else if (capaSel === "propuestas") { const p = M.propSet.has(o.cod); col = p ? COL.amarillo : "#E6E6EE"; return { ...base, fillColor: col, weight: p ? 1.4 : 0.3, color: p ? COL.oscuro : "#ffffff" }; }
    return { ...base, fillColor: col };
  }

  function ficha(cod) {
    const o = fila(cod);
    if (!o) return `<b>${cod}</b><br>Sin datos`;
    const l = (k, v) => `<tr><td>${k}</td><td><b>${v}</b></td></tr>`;
    const comp = (a, b) => `${n0(a)} <span style="color:#6E6B92">(${n0(b)} los 30 días previos)</span>`;
    return `<div class="mp-ficha"><div class="mp-ficha-t">${o.cod}</div><div class="mp-ficha-s">${o.distritoTxt} · ${o.pangea ? "Pangea" : "Fiberlux"} · ${o.grupoTxt}</div>
      <table>${l("Hogares que pasa la red", n0(o.hp) + (o.pangea ? " (estimado)" : ""))}${l("Clientes activos", n0(o.base))}${l("Penetración", pc(o.pen))}
      ${l("Por cortar · con deuda", n0(o.por_cortar) + " · " + n0(o.deuda))}${l("Cortados hoy · en 30 días", n0(o.cortados) + " · " + n0(o.cortados30))}
      ${l("Retirados (histórico)", n0(o.retirados))}${l("Preventas 30 días", comp(o.prev_u30, o.prev_p30))}${l("Ventas 30 días", comp(o.venta_u30, o.venta_p30))}
      ${l("Instaladas 30 días", comp(o.inst_u30, o.inst_p30))}${l("En el mes: preventas · ventas · instaladas", n0(o.prev_mes) + " · " + n0(o.venta_mes) + " · " + n0(o.inst_mes))}</table></div>`;
  }

  function leyenda(div) {
    div.replaceChildren();
    const item = (col, txt) => { const r = c("div", "mp-ley-i"); const s = c("span", "mp-ley-c"); s.style.background = col; r.append(s, c("span", null, txt)); return r; };
    const def = CAPAS.find(x => x[0] === capaSel);
    div.append(c("div", "mp-ley-t", def[1]), c("div", "mp-ley-s", def[2]));
    if (capaSel === "pen") {
      div.append(c("div", "mp-ley-sub", "Fiberlux"));
      [["menos de 3%", 0], ["3% a 6%", 1], ["6% a 10%", 2], ["10% a 15%", 3], ["15% o más", 4]].forEach(([t, i]) => div.append(item(SEQ[i], t)));
      div.append(c("div", "mp-ley-sub", "Pangea"));
      [["menos de 0.1%", 0], ["0.1% a 0.5%", 1], ["0.5% a 1%", 2], ["1% a 3%", 3], ["3% o más", 4]].forEach(([t, i]) => div.append(item(SEQ_P[i], t)));
    } else if (capaSel === "venta") [["sin venta", 0], ["menos de 2", 1], ["2 a 5", 2], ["5 a 10", 3], ["10 o más", 4]].forEach(([t, i]) => div.append(item(SEQ[i], t)));
    else if (capaSel === "cambio") { div.append(item(COL.verde, "sube 3 o más")); div.append(item("#D8D7E5", "parecido")); div.append(item(COL.rojo, "baja 3 o más")); div.append(item("#F1F1F5", "sin venta")); }
    else if (capaSel === "cortes") [["ninguno", "#F1F1F5"], ["1 a 2", "#F5C6C0"], ["3 a 5", "#E58A80"], ["6 a 9", "#C0392B"], ["10 o más", "#7E1F15"]].forEach(([t, col]) => div.append(item(col, t)));
    else if (capaSel === "grupos") Object.entries(COL_GRUPO).forEach(([g, col]) => div.append(item(col, g)));
    else if (capaSel === "propuestas") { div.append(item(COL.amarillo, "zona propuesta")); div.append(item("#E6E6EE", "resto")); }
  }

  function kpis() {
    const R = M.resumen, cajas = c("div", "mp-kpis");
    let hpF = 0, baseF = 0, vU = 0, vP = 0, vPan = 0;
    for (const cod in M.planos) {
      const o = fila(cod);
      if (!o.pangea && o.hp > 0) { hpF += o.hp; baseF += o.base; }
      vU += o.venta_u30; vP += o.venta_p30; if (o.pangea) vPan += o.venta_u30;
    }
    const caja = (t, v, s, alerta) => { const b = c("div", "mp-kpi" + (alerta ? " alerta" : "")); b.append(c("div", "mp-kpi-t", t), c("div", "mp-kpi-v", v), c("div", "mp-kpi-s", s)); return b; };
    cajas.append(caja("Clientes activos", n0(R.total_activos), "nómina del " + (R.nomina || "—")),
      caja("Penetración Fiberlux", pc(R.hp_fiber_total ? (R.total_activos - R.clientes_pangea) / R.hp_fiber_total : null),
           n0(R.total_activos - R.clientes_pangea) + " clientes ÷ " + n0(R.hp_fiber_total) + " hogares"),
      caja("Pangea en la venta", pc(vU ? vPan / vU : null, 0), "últimos 30 días · objetivo 30%", vU && vPan / vU > 0.3),
      caja("Ventas 30 días", n0(vU), (vU >= vP ? "+" : "") + n0(vU - vP) + " contra los 30 previos"),
      caja("Cortados en 30 días", n0(R.total_cortados30), n0(R.total_cortados) + " cortados hoy"));
    return cajas;
  }

  function ventaPorGrupo() {
    const box = c("div", "mp-bloque");
    box.append(c("div", "mp-bloque-t", "¿A dónde va la venta? · últimos 30 días"));
    const g = M.resumen.venta_u30_por_grupo, tot = Object.values(g).reduce((a, b) => a + b, 0) || 1;
    for (const [k, v] of Object.entries(g).sort((a, b) => b[1] - a[1])) {
      if (!v) continue;
      const r = c("div", "mp-barra"); const t = c("span", "mp-barra-t", k); const b = c("span", "mp-barra-b"); const f = c("span", "mp-barra-f");
      f.style.width = (v / tot * 100).toFixed(1) + "%"; f.style.background = COL_GRUPO[k] || COL.gris; b.append(f);
      r.append(t, b, c("span", "mp-barra-v", n0(v) + " · " + Math.round(v / tot * 100) + "%")); box.append(r);
    }
    return box;
  }

  function propuestas() {
    const box = c("div", "mp-bloque");
    box.append(c("div", "mp-bloque-t", "Zonas propuestas · clientes de espacio hasta 6%"),
      c("div", "mp-bloque-s", "Planos Fiberlux con red, que nunca entramos o seguimos bajo 6%, con 0 o 1 venta en 30 días. Clic para ir al plano."));
    const lista = c("div", "mp-lista");
    M.propuestas.slice(0, 25).forEach(([cod, esp]) => {
      const o = fila(cod); const b = c("button", "mp-prop"); b.type = "button";
      b.append(c("span", "mp-prop-c", cod), c("span", "mp-prop-d", o ? o.distritoTxt + " · " + pc(o.pen) : ""), c("span", "mp-prop-v", n0(esp)));
      b.addEventListener("click", () => irA(cod));
      lista.append(b);
    });
    box.append(lista);
    return box;
  }

  function irA(cod) {
    for (const capa of [capaFiber, capaPangea]) capa.eachLayer(l => {
      if (l.feature.properties.c === cod) { mapa.fitBounds(l.getBounds(), { maxZoom: 16 }); l.openPopup(); }
    });
  }

  function repintar() {
    capaFiber.setStyle(estilo); capaPangea.setStyle(estilo);
    leyenda(document.getElementById("mp-leyenda"));
  }

  async function vistaMapa() {
    document.body.classList.add("en-mapa");
    const app = document.getElementById("app") || document.querySelector("main");
    const lado = document.getElementById("lado");
    if (lado) lado.replaceChildren();
    app.replaceChildren(c("div", "vacio", "Cargando el mapa…"));
    try { await cargarLeaflet(); M = await cargar(); } catch (e) { M = null; }
    if (!M) { app.replaceChildren(c("div", "vacio", "No pudimos cargar el mapa. Intenta otra vez en un momento.")); return; }
    M.propSet = new Set(M.propuestas.map(x => x[0]));
    const raiz = c("div", "mp");
    const top = c("div", "mp-top");
    const logo = c("img", "mp-logo"); logo.src = "logo-alcanzaaz.png"; logo.alt = "AlcanZAAZ";
    const tit = c("div", "mp-tit"); tit.append(c("div", "mp-tit-t", "Mapa de gerencia"),
      c("div", "mp-tit-s", "Base de clientes al " + (M.resumen.nomina || "—") + " · venta al " + M.resumen.corte_venta));
    const volver = c("button", "mp-btn", "Volver"); volver.type = "button";
    volver.addEventListener("click", () => { document.body.classList.remove("en-mapa"); if (typeof volverEquipos === "function") volverEquipos(); });
    top.append(logo, tit, c("div", "mp-esp"), volver);
    const cuerpo = c("div", "mp-cuerpo");
    const panel = c("div", "mp-panel");
    const capas = c("div", "mp-capas");
    CAPAS.forEach(([id, txt]) => {
      const b = c("button", "mp-capa" + (id === capaSel ? " sel" : ""), txt); b.type = "button";
      b.addEventListener("click", () => { capaSel = id; capas.querySelectorAll(".mp-capa").forEach(x => x.classList.toggle("sel", x === b)); repintar(); });
      capas.append(b);
    });
    const filtros = c("div", "mp-filtros");
    const sRed = c("select"); [["todas", "Fiberlux y Pangea"], ["fiber", "Solo Fiberlux"], ["pangea", "Solo Pangea"]].forEach(([v, t]) => { const o = c("option", null, t); o.value = v; sRed.append(o); });
    sRed.addEventListener("change", () => { red = sRed.value; repintar(); });
    const sDis = c("select"); const o0 = c("option", null, "Todos los distritos"); o0.value = ""; sDis.append(o0);
    [...M.distritos].filter(Boolean).sort().forEach(d => { const o = c("option", null, d); o.value = d; sDis.append(o); });
    sDis.addEventListener("change", () => {
      distrito = sDis.value; repintar();
      if (distrito) { const b = L.latLngBounds([]); for (const capa of [capaFiber, capaPangea]) capa.eachLayer(l => { const o = fila(l.feature.properties.c); if (o && o.distritoTxt === distrito) b.extend(l.getBounds()); }); if (b.isValid()) mapa.fitBounds(b); }
    });
    filtros.append(sRed, sDis);
    const ley = c("div", "mp-leyenda"); ley.id = "mp-leyenda";
    panel.append(kpis(), c("div", "mp-sec", "Qué mirar"), capas, filtros, ley, ventaPorGrupo(), propuestas(),
      c("div", "mp-nota", "Solo números por plano: el mapa no muestra datos de clientes. La base de clientes se actualiza una vez al día; la venta, con cada actualización del tablero."));
    const div = c("div", "mp-mapa"); div.id = "mp-mapa";
    cuerpo.append(panel, div);
    raiz.append(top, cuerpo);
    app.replaceChildren(raiz);
    mapa = L.map(div, { preferCanvas: true, zoomControl: true }).setView([-12.06, -77.03], 11);
    // mapa base de Esri (gris claro): no pide clave ni referrer. Las calles y nombres van en un panel por encima de los planos.
    const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/";
    L.tileLayer(ESRI + "World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", { maxNativeZoom: 16, maxZoom: 19, attribution: "Powered by Esri · Esri, HERE, Garmin, © OpenStreetMap" }).addTo(mapa);
    mapa.createPane("etiquetas"); mapa.getPane("etiquetas").style.zIndex = 650; mapa.getPane("etiquetas").style.pointerEvents = "none";
    L.tileLayer(ESRI + "World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}", { maxNativeZoom: 16, maxZoom: 19, pane: "etiquetas" }).addTo(mapa);
    const opciones = { style: estilo, onEachFeature: (f, l) => l.bindPopup(() => ficha(f.properties.c), { maxWidth: 340 }) };
    capaPangea = L.geoJSON(M.geo.pangea, opciones).addTo(mapa);
    capaFiber = L.geoJSON(M.geo.fiber, opciones).addTo(mapa);
    leyenda(ley);
    setTimeout(() => mapa.invalidateSize(), 50);
  }

  window.vistaMapa = vistaMapa;
})();
