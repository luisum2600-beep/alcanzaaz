// Vista limpia del mapa de gerencia de la fuerza de ventas (21.12.2026). No cambia ningún dato ni quita nada: reordena lo
// que ya arman app.js, gerencia.js, centro.js y gps.js.
//  · Arriba del mapa, una franja con las cifras de hoy (venta de 30 días, base y vendedores conectados).
//  · El panel lateral en cuatro pestañas: En campo, Venta y base, Oportunidad y Capas. Arriba quedan solo el buscador y "Ir a".
//  · La leyenda, corta y plegable; las explicaciones largas quedan en "Cómo leer este mapa" (pestaña Capas).
//  · Al abrir, el mapa muestra la red y los vendedores conectados; distritos, alertas, base de clientes y venta reciente
//    quedan apagados y se prenden en su pestaña.
(function () {
  "use strict";
  const APAGAR_AL_ABRIR = ["alerta_pangea", "alerta_fiber", "alerta_rezagados", "distritos"];
  const CLAVE_TAB = "gm-pestana";
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const $ = (s) => document.querySelector(s);

  // espera a que existan los paneles que arman los otros archivos
  function cuando(prueba, fn, maxMs = 60000) {
    const t0 = Date.now();
    const id = setInterval(() => {
      let ok = false;
      try { ok = prueba(); } catch (e) { ok = false; }
      if (ok) { clearInterval(id); fn(); } else if (Date.now() - t0 > maxMs) { clearInterval(id); fn(); }
    }, 250);
  }

  function seccionDe(hijo) {
    let n = hijo;
    while (n && n.parentElement && n.parentElement.id !== "lateral") n = n.parentElement;
    return n && n.parentElement ? n : null;
  }

  function pestanas() {
    const lat = $("#lateral");
    const cab = $("#lateral header");
    const marca = cab.querySelector(".marca"), sub = cab.querySelector(".sub");
    if (marca) marca.innerHTML = 'Zaaz <span>· Mapa de la fuerza de ventas</span>';
    if (sub) sub.textContent = "Lima, Callao y provincias";

    // arriba: buscador e "Ir a" en una fila
    const ir = el("div", "gl-ir");
    for (const id of ["f-zona", "f-distrito"]) { const s = document.getElementById(id); if (s) ir.append(s.closest("label")); }
    const buscador = lat.querySelector(".buscador");
    const inp = document.getElementById("buscar");
    if (inp) inp.placeholder = "Buscar vendedor, supervisor, DNI, plano o distrito";

    const grupos = {
      campo: { rot: "En campo", nodos: [$(".gps-panel")] },
      venta: { rot: "Venta y base", nodos: [$(".hoy-gerencia"), $(".cm-panel:not(.gps-panel)")] },
      // Dónde mandar reemplaza la foto de octubre (Luis, 27.12.2026); los filtros de altas pasan a "Más capas"
      oport: { rot: "Dónde mandar", nodos: [$("#mandar-panel")] },
      capas: { rot: "Capas", nodos: [seccionDe($("#capas")), lat.querySelector("details.glosario")] },
    };
    const barra = el("div", "gl-tabs"); barra.setAttribute("role", "tablist");
    const cuerpo = el("div", "gl-cuerpo");
    const paneles = {};
    for (const [k, g] of Object.entries(grupos)) {
      const b = el("button", "gl-tab", g.rot); b.type = "button"; b.setAttribute("role", "tab"); b.dataset.k = k; b.id = "gl-tab-" + k;
      const p = el("div", "gl-panel"); p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", b.id);
      for (const n of g.nodos) if (n) p.append(n);
      barra.append(b); cuerpo.append(p); paneles[k] = { b, p };
    }
    const abrir = (k) => {
      for (const [kk, x] of Object.entries(paneles)) {
        const on = kk === k;
        x.b.setAttribute("aria-selected", String(on)); x.b.tabIndex = on ? 0 : -1; x.p.hidden = !on;
      }
      try { sessionStorage.setItem(CLAVE_TAB, k); } catch (e) { /* nada */ }
    };
    barra.addEventListener("click", (e) => { const b = e.target.closest(".gl-tab"); if (b) abrir(b.dataset.k); });
    barra.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const ks = Object.keys(paneles), i = ks.indexOf(document.activeElement.dataset.k);
      const k = ks[(i + (e.key === "ArrowRight" ? 1 : ks.length - 1)) % ks.length];
      abrir(k); paneles[k].b.focus();
    });
    cab.after(buscador || el("div"), ir, barra, cuerpo);
    // lo de octubre (frases, cifras y ranking de zonas) ya no se muestra
    for (const n of [$("#hallazgos"), $("#kpis"), seccionDe($("#zonas-lista"))]) if (n) n.hidden = true;
    plegarCapas(seccionDe($("#f-supervisor")));
    const foot = lat.querySelector(":scope > footer"); if (foot) foot.hidden = true;
    let ini = "campo";
    try { ini = sessionStorage.getItem(CLAVE_TAB) || ini; } catch (e) { /* nada */ }
    abrir(paneles[ini] ? ini : "campo");
  }

  // Capas: cinco a la vista y el resto plegado en "Más capas" (Luis, 27.12.2026), con los filtros de altas y los selectores
  const CAPAS_VISTA = ["fiber", "pangea", "distritos", "satelite"];
  function plegarCapas(filtros) {
    const cont = $("#capas");
    if (!cont) return;
    const sec = cont.closest("section") || cont.parentElement;
    const mas = el("details", "gl-mas"); mas.append(el("summary", null, "Más capas y filtros"));
    const dentro = el("div", "gl-mas-cuerpo");
    for (const lab of [...cont.querySelectorAll("label.capa")]) {
      const inp = lab.querySelector("input[data-capa]");
      if (inp && !CAPAS_VISTA.includes(inp.dataset.capa)) dentro.append(lab);
    }
    // orden a la vista: planos por prioridad (lo pone mandar.js arriba), Fiberlux, Pangea, distritos, satélite
    for (const k of CAPAS_VISTA) { const i = cont.querySelector(`input[data-capa="${k}"]`); if (i) cont.append(i.closest("label")); }
    for (const sel of ["f-red-color", "f-pintar"]) { const x = document.getElementById(sel); if (x) dentro.append(x.closest("label")); }
    if (filtros) dentro.append(filtros);
    mas.append(dentro);
    sec.append(mas);
  }

  // franja de cifras de hoy arriba del mapa (lee lo que ya calculan gerencia.js y gps.js)
  function franja() {
    const f = el("div", "gl-franja");
    f.setAttribute("aria-label", "Cifras de hoy");
    const pintar = () => {
      const hoy = $(".hoy-gerencia"), gps = $(".gps-kpis");
      const cifras = [];
      if (hoy) {
        const celdas = [...hoy.querySelectorAll(".hoy-grid > div")].map((d) => ({ v: d.querySelector("b"), r: d.querySelector("span") }));
        const toma = (i, rot) => { const c = celdas[i]; if (c && c.v) cifras.push([c.v.textContent, rot, c.r.querySelector(".g-cambio")]); };
        toma(2, "preventas 30 días"); toma(3, "ventas 30 días"); toma(4, "instaladas 30 días"); toma(5, "venta Pangea"); toma(0, "clientes activos");
      }
      if (gps) {
        const n = [...gps.querySelectorAll("div")].map((d) => Number((d.querySelector("b") || {}).textContent || 0));
        const total = (n[0] || 0) + (n[3] || 0);   // activos (en su zona, fuera o batería baja) más desconectados
        if (total) cifras.push([(n[0] || 0) + " de " + total, "vendedores conectados ahora", null]);
      }
      const sub0 = hoy ? (hoy.querySelector(".hoy-sub") || {}).textContent || "" : "";
      const m = sub0.match(/venta al (\d{2}\.\d{2})\.\d{4}(?: · (\d{2}:\d{2}))?/);
      const sub = m ? "venta al " + m[1] + (m[2] ? " · " + m[2] : "") : sub0;
      f.replaceChildren();
      const t = el("div", "gl-fecha"); t.append(el("b", null, "Hoy"), el("span", null, sub || "")); f.append(t);
      for (const [v, r, cambio] of cifras) {
        const c = el("div", "gl-cifra"); const vv = el("b", null, v);
        if (cambio) vv.append(" ", cambio.cloneNode(true));
        c.append(vv, el("span", null, r)); f.append(c);
      }
    };
    pintar();
    document.body.append(f);
    // los vendedores conectados cambian cada 20 s
    const gps = $(".gps-kpis");
    if (gps) new MutationObserver(pintar).observe(gps, { childList: true, subtree: true, characterData: true });
  }

  // leyenda corta y plegable
  function leyendaPlegable() {
    const ley = $("#leyenda");
    if (!ley) return;
    const btn = el("button", "gl-ley-btn", "Leyenda"); btn.type = "button"; btn.setAttribute("aria-expanded", "true"); btn.setAttribute("aria-controls", "leyenda");
    btn.addEventListener("click", () => {
      const ab = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(ab)); document.body.classList.toggle("gl-ley-cerrada", !ab);
    });
    document.body.append(btn);
  }

  // al abrir: sin distritos pintados ni alertas que laten (siguen en Capas), y sin los vendedores desconectados, que son
  // la última posición de alguien que no está trabajando (se ven con el chip "Desconectado")
  function capasAlAbrir() {
    // la base de clientes (miles de puntos) y la venta reciente se prenden en "Venta y base"
    for (const sw of document.querySelectorAll(".cm-panel:not(.gps-panel) > .cm-sw input")) {
      if (sw.checked) { sw.checked = false; sw.dispatchEvent(new Event("change")); }
    }
    const off = [...document.querySelectorAll(".gps-panel .cm-chip")].find((c) => /^Desconectado/.test(c.textContent.trim()));
    if (off && off.getAttribute("aria-pressed") === "true") off.click();
    for (const id of APAGAR_AL_ABRIR) {
      const c = document.querySelector(`#lateral input[data-capa="${id}"]`);
      if (c && c.checked) { c.checked = false; c.dispatchEvent(new Event("change")); }
    }
  }

  cuando(() => typeof mapa !== "undefined" && mapa && mapa.loaded() && $(".gps-panel") && $(".cm-panel:not(.gps-panel)") && $(".hoy-gerencia")
    && document.querySelector("#capas input"), () => {
    document.body.classList.add("gl");
    try { pestanas(); } catch (e) { console.error("vista limpia, pestañas:", e.message); }
    try { franja(); } catch (e) { console.error("vista limpia, franja:", e.message); }
    try { leyendaPlegable(); } catch (e) { console.error("vista limpia, leyenda:", e.message); }
    try { capasAlAbrir(); } catch (e) { console.error("vista limpia, capas:", e.message); }
    if (mapa && mapa.resize) mapa.resize();
  });
})();
