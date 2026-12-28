// Dónde mandar (27.12.2026, Luis: reemplaza la pestaña Oportunidad, que era una foto de octubre). Lee los planos Fiberlux
// del mapa de mando (script 73_mando_gerencia, cifrados en gm/m por el script 59): cada plano en un grupo (Ir ya, Sostener,
// Se está gastando, Baja prioridad) con sus casas por ganar, sus instaladas del mes y el supervisor que más vende ahí.
// Panel: zona o plaza › distrito › plano, con clic para ir; capa "Planos por prioridad" pintada por grupo.
(function () {
  "use strict";
  const GRUPOS = {
    ir: ["#F8C32C", "Ir ya", "muchas casas por ganar y poca venta nuestra"],
    sostener: ["#22C55E", "Sostener", "muchas casas por ganar y buena venta"],
    gastando: ["#F97316", "Se está gastando", "pocas casas por ganar y mucha venta"],
    baja: ["#6B7280", "Baja prioridad", "el resto"],
  };
  const VACIO = { type: "FeatureCollection", features: [] };
  const st = { grupos: new Set(["ir", "sostener"]), abiertos: new Set(), ver: false, sel: null };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const n0 = (v) => Math.round(v || 0).toLocaleString("en-US");
  let D = null;   // { planos, distritos, grupos, generado, nombres }

  // el panel existe desde el inicio para que la vista limpia lo ponga en su pestaña; se llena cuando llegan los datos
  const panel = el("section", "cm-panel md-panel"); panel.id = "mandar-panel";
  panel.append(el("h2", null, "Dónde mandar"));
  const cuerpo = el("div"); cuerpo.append(el("div", "cm-nota", "Cargando…"));
  panel.append(cuerpo);
  document.getElementById("lateral").append(panel);

  const zonaDe = () => {
    const z = {};
    for (const d of D.distritos) z[d.ubigeo] = d.plaza === "Lima y Callao" ? d.zona : d.plaza;
    return z;
  };

  function caja(feats) {
    const cs = feats.flatMap((f) => (f.geometry.type === "Polygon" ? f.geometry.coordinates.flat() : f.geometry.coordinates.flat(2)));
    if (!cs.length) return null;
    return cs.reduce((a, c) => [[Math.min(a[0][0], c[0]), Math.min(a[0][1], c[1])], [Math.max(a[1][0], c[0]), Math.max(a[1][1], c[1])]],
      [[cs[0][0], cs[0][1]], [cs[0][0], cs[0][1]]]);
  }
  function ir(feats) {
    const b = caja(feats);
    if (!b) return;
    prender(true);
    mapa.fitBounds(b, { padding: { top: 90, bottom: 60, left: 60, right: 60 }, maxZoom: 16, duration: 800 });
  }

  function ficha(p) {
    const g = GRUPOS[p.grupo] || ["#999", p.grupo, ""];
    const d = el("div", "gps-ficha");
    d.innerHTML = `<b>${p.id}</b><div class="gps-sub">${(D.nombres[p.ubigeo] || "")} · ${p.plaza}</div>`
      + `<div><span class="gps-pto" style="background:${g[0]}"></span>${g[1]}: ${g[2]}</div>`
      + `<div>${n0(p.hogares)} hogares · ${n0(p.clientes)} clientes nuestros · <b>${n0(p.ganar)}</b> casas por ganar</div>`
      + `<div>Instaladas este mes: ${n0(p.inst_mes)}</div>`
      + `<div>${p.sup ? "Más vende aquí: " + p.sup : "Nadie vende aquí en los últimos meses"}</div>`;
    return d;
  }

  function capas() {
    if (mapa.getSource("mando")) return;
    mapa.addSource("mando", { type: "geojson", data: VACIO });
    const color = ["match", ["get", "grupo"], ...Object.entries(GRUPOS).flatMap(([k, [c]]) => [k, c]), "#999"];
    mapa.addLayer({ id: "mando-fill", type: "fill", source: "mando", paint: { "fill-color": color, "fill-opacity": ["case", ["==", ["get", "sel"], 1], 0.55, 0.3] } });
    mapa.addLayer({ id: "mando-line", type: "line", source: "mando", paint: { "line-color": color, "line-width": ["case", ["==", ["get", "sel"], 1], 3, 1.2] } });
    mapa.addLayer({ id: "mando-nom", type: "symbol", source: "mando", minzoom: 13.5, layout: {
      "text-field": ["get", "id"], "text-font": ["Montserrat SemiBold", "Open Sans Bold", "Noto Sans Regular"], "text-size": 11 },
      paint: { "text-color": "#FFFFFF", "text-halo-color": "#0d0c22", "text-halo-width": 1.6 } });
    mapa.on("click", "mando-fill", (e) => {
      const id = e.features[0].properties.id, f = D.planos.features.find((x) => x.properties.id === id);
      if (f) new maplibregl.Popup({ offset: 8 }).setLngLat(e.lngLat).setDOMContent(ficha(f.properties)).addTo(mapa);
    });
    mapa.on("mouseenter", "mando-fill", () => { mapa.getCanvas().style.cursor = "pointer"; });
    mapa.on("mouseleave", "mando-fill", () => { mapa.getCanvas().style.cursor = ""; });
    pintarMapa();
  }

  function pintarMapa() {
    if (!mapa.getSource("mando")) return;
    mapa.getSource("mando").setData(!st.ver || !D ? VACIO : { type: "FeatureCollection", features: D.planos.features
      .filter((f) => st.grupos.has(f.properties.grupo))
      .map((f) => ({ ...f, properties: { ...f.properties, sel: f.properties.id === st.sel ? 1 : 0 } })) });
    const chk = document.getElementById("md-capa"); if (chk) chk.checked = st.ver;
  }
  function prender(on) { st.ver = on; pintarMapa(); const v = document.getElementById("md-ver"); if (v) v.checked = on; }
  // al abrir la pestaña Dónde mandar por primera vez, los planos se prenden solos
  let yaAbierta = false;
  document.addEventListener("click", (e) => {
    if (yaAbierta || !e.target.closest || !e.target.closest("#gl-tab-oport")) return;
    yaAbierta = true; if (!st.ver) prender(true);
  });

  // la tabla: zona › distrito › plano; cada fila suma Ir ya y Sostener (y los demás grupos si se prenden arriba)
  function resumen(feats) {
    const f = feats.filter((x) => st.grupos.has(x.properties.grupo));
    return { feats: f, ir: f.filter((x) => x.properties.grupo === "ir").length, sost: f.filter((x) => x.properties.grupo === "sostener").length,
      otros: f.filter((x) => !["ir", "sostener"].includes(x.properties.grupo)).length,
      ganar: f.reduce((a, x) => a + (x.properties.ganar || 0), 0), inst: f.reduce((a, x) => a + (x.properties.inst_mes || 0), 0) };
  }

  function pintarPanel() {
    cuerpo.textContent = "";
    if (!D) { cuerpo.append(el("div", "cm-nota", "Sin datos del mapa de mando.")); return; }
    const sub = el("div", "md-sub", "Planos Fiberlux al " + D.generado.split(" ")[0] + " · clic en un grupo para sumarlo o quitarlo");
    const chips = el("div", "md-chips");
    for (const [k, [col, rot, txt]] of Object.entries(GRUPOS)) {
      const g = D.grupos[k] || {};
      const b = el("button", "md-chip"); b.type = "button"; b.style.setProperty("--c", col); b.title = txt;
      b.setAttribute("aria-pressed", String(st.grupos.has(k)));
      b.append(el("b", null, rot), el("span", null, `${n0(g.planos)} planos · ${n0(g.ganar)} por ganar`));
      b.addEventListener("click", () => { st.grupos.has(k) ? st.grupos.delete(k) : st.grupos.add(k); pintarPanel(); pintarMapa(); });
      chips.append(b);
    }
    const ver = el("label", "cm-sw"); const i = el("input"); i.type = "checkbox"; i.checked = st.ver; i.id = "md-ver";
    i.addEventListener("change", () => prender(i.checked));
    ver.append(i, el("span", null, "Ver estos planos en el mapa"));
    cuerpo.append(sub, chips, ver);

    const zona = zonaDe(), porZona = new Map();
    for (const f of D.planos.features) {
      const z = zona[f.properties.ubigeo] || f.properties.plaza;
      if (!porZona.has(z)) porZona.set(z, new Map());
      const m = porZona.get(z); const u = f.properties.ubigeo;
      if (!m.has(u)) m.set(u, []);
      m.get(u).push(f);
    }
    const t = el("table", "md-tabla");
    const cab = el("tr");
    for (const h of ["Zona › distrito › plano", "Ir ya", "Sostener", "Casas por ganar", "Inst. del mes"]) cab.append(el("th", null, h));
    const thead = el("thead"); thead.append(cab); t.append(thead);
    const tb = el("tbody");
    const fila = (nivel, nom, r, id, hijos, onIr) => {
      const tr = el("tr", "md-n" + nivel + (st.abiertos.has(id) ? " abierta" : ""));
      const td = el("td", "izq");
      if (hijos) { const fl = el("span", "md-flecha", st.abiertos.has(id) ? "▾" : "▸"); td.append(fl); }
      td.append(el("span", null, nom));
      tr.append(td, el("td", r.ir ? "md-ir" : "tenue", r.ir ? n0(r.ir) : "·"), el("td", r.sost ? "" : "tenue", r.sost ? n0(r.sost) : "·"),
        el("td", "st", n0(r.ganar)), el("td", "tenue", n0(r.inst)));
      tr.addEventListener("click", () => {
        if (hijos) { st.abiertos.has(id) ? st.abiertos.delete(id) : st.abiertos.add(id); }
        onIr(); pintarPanel();
      });
      tb.append(tr);
      return st.abiertos.has(id);
    };
    const zonas = [...porZona].map(([z, m]) => [z, m, resumen([...m.values()].flat())]).filter((x) => x[2].feats.length).sort((a, b) => b[2].ganar - a[2].ganar);
    for (const [z, m, rz] of zonas) {
      if (!fila(0, z, rz, "z|" + z, true, () => ir(rz.feats))) continue;
      const dists = [...m].map(([u, fs]) => [u, resumen(fs)]).filter((x) => x[1].feats.length).sort((a, b) => b[1].ganar - a[1].ganar);
      for (const [u, rd] of dists) {
        if (!fila(1, D.nombres[u] || u, rd, "d|" + u, true, () => ir(rd.feats))) continue;
        const orden = { ir: 0, sostener: 1, gastando: 2, baja: 3 };
        const pls = rd.feats.slice().sort((a, b) => orden[a.properties.grupo] - orden[b.properties.grupo] || b.properties.ganar - a.properties.ganar);
        for (const f of pls) {
          const p = f.properties, g = GRUPOS[p.grupo];
          const tr = el("tr", "md-n2" + (st.sel === p.id ? " md-sel" : ""));
          const td = el("td", "izq"); const pto = el("span", "gps-pto"); pto.style.background = g[0];
          td.append(pto, el("span", null, p.id));
          tr.append(td, el("td", "tenue", p.grupo === "ir" ? "✓" : ""), el("td", "tenue", p.grupo === "sostener" ? "✓" : ""), el("td", "st", n0(p.ganar)), el("td", "tenue", n0(p.inst_mes)));
          tr.title = (p.sup ? "Más vende aquí: " + p.sup : "Nadie vende aquí en los últimos meses");
          tr.addEventListener("click", () => {
            st.sel = st.sel === p.id ? null : p.id; pintarPanel(); pintarMapa();
            if (st.sel) { ir([f]); new maplibregl.Popup({ offset: 8 }).setLngLat([p.lx || caja([f])[0][0], p.ly || caja([f])[0][1]]).setDOMContent(ficha(p)).addTo(mapa); }
          });
          tb.append(tr);
        }
      }
    }
    t.append(tb);
    cuerpo.append(t);
    const nota = el("div", "cm-nota", "Casas por ganar: hogares del plano con cable u otra tecnología o sin internet fijo (ni nuestros, ni de Win, ni de otra fibra). "
      + "Clic en una zona o distrito para abrirlo e ir; clic en un plano para verlo. Pangea va aparte (no tiene planos por grupo).");
    cuerpo.append(nota);
  }

  // casilla en Capas
  function casilla() {
    const cont = document.getElementById("capas");
    if (!cont || document.getElementById("md-capa")) return;
    const lab = el("label", "capa"); const i = el("input"); i.type = "checkbox"; i.id = "md-capa"; i.checked = st.ver;
    const m = el("span", "muestra"); m.style.background = "#F8C32C";
    lab.append(i, m, document.createTextNode("Planos por prioridad (Ir ya, Sostener…)"));
    i.addEventListener("change", () => { prender(i.checked); const v = document.getElementById("md-ver"); if (v) v.checked = i.checked; });
    cont.prepend(lab);
  }

  Paquete.listo.then(() => {
    const m = Paquete.mando();
    D = m && m.planos ? m : null;
    pintarPanel();
    const espera = setInterval(() => {
      if (typeof mapa === "undefined" || !mapa || !document.getElementById("capas")) return;
      try { capas(); casilla(); clearInterval(espera); } catch (e) { /* el mapa aún carga */ }
    }, 1000);
  }).catch(() => { cuerpo.textContent = ""; cuerpo.append(el("div", "cm-nota", "No se pudo abrir el mapa de mando.")); });
  window.Mandar = { prender };
})();
