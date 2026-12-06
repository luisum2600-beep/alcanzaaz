// Lo que suma el mapa de gerencia sobre el mapa local: la base de clientes de hoy (nómina diaria de Scord) y la venta
// reciente (preventas del SIG, ventas e instaladas de Scord, cada hora) en la ficha de cada plano y en un recuadro arriba.
(function () {
  "use strict";
  const n0 = (v) => (v === null || v === undefined || !isFinite(v) ? "sin dato" : Math.round(v).toLocaleString("en-US"));
  const pc = (v, d = 1) => (v === null || v === undefined || !isFinite(v) ? "sin dato" : (100 * v).toFixed(d) + "%");
  const fecha = (s) => (s ? s.slice(8, 10) + "." + s.slice(5, 7) + "." + s.slice(0, 4) : "sin dato");
  const fechaHora = (s) => (s ? fecha(s) + (s.length > 10 ? " · " + s.slice(11, 16) : "") : "sin dato");
  const caja = (v, r) => `<div class="f-dato"><div class="v">${v}</div><div class="r">${r}</div></div>`;
  const cambio = (a, b) => (b > 0 ? ` <span class="g-cambio ${a >= b ? "sube" : "baja"}">${a >= b ? "▲" : "▼"} ${n0(Math.abs(a - b))}</span>` : "");

  // en el mapa local los planos y las manchas eran teselas con "source-layer"; aquí son GeoJSON y esa propiedad sobra
  const agregar = maplibregl.Map.prototype.addLayer;
  maplibregl.Map.prototype.addLayer = function (capa, antes) {
    if (capa && "source-layer" in capa && typeof capa.source === "string") {
      const f = this.getSource(capa.source);
      if (f && f.type === "geojson") { capa = { ...capa }; delete capa["source-layer"]; }
    }
    return agregar.call(this, capa, antes);
  };

  function seccionHoy(p) {
    const H = Paquete.hoy();
    if (!H || p.g_hp === undefined) return "";
    const r = H.resumen || {};
    return `<div class="f-seccion">Hoy · base de clientes al ${fecha(r.nomina)} y venta al ${fechaHora(r.corte_venta)}</div>
      <div class="f-grid">
        ${caja(n0(p.g_base), "clientes con servicio (activos y por cortar)")}${caja(pc(p.g_pen), "penetración hoy")}${caja(n0(p.g_por_cortar), "por cortar")}
        ${caja(n0(p.g_cortados30), "cortados en los últimos 30 días")}${caja(n0(p.g_cortados), "cortados en total")}${caja(n0(p.g_retirados), "retirados")}
      </div>
      <div class="f-grid">
        ${caja(n0(p.g_prev_u30) + cambio(p.g_prev_u30, p.g_prev_p30), "preventas, últimos 30 días")}
        ${caja(n0(p.g_venta_u30) + cambio(p.g_venta_u30, p.g_venta_p30), "ventas, últimos 30 días")}
        ${caja(n0(p.g_inst_u30) + cambio(p.g_inst_u30, p.g_inst_p30), "instaladas, últimos 30 días")}
      </div>
      <div class="nota">La flecha compara con los 30 días anteriores. En el mes: ${n0(p.g_prev_mes)} preventas, ${n0(p.g_venta_mes)} ventas y ${n0(p.g_inst_mes)} instaladas.</div>`;
  }

  const fiberLocal = window.fichaFiber, pangeaLocal = window.fichaPangea;
  window.fichaFiber = (p) => fiberLocal(p) + seccionHoy(p);
  window.fichaPangea = (p) => pangeaLocal(p) + seccionHoy(p);

  // recuadro "Hoy" arriba del panel lateral: totales de la nómina y de la venta reciente
  function recuadro(H) {
    const r = H.resumen || {}, filas = Object.values(H.planos), ix = Object.fromEntries(H.campos.map((c, i) => [c, i]));
    const suma = (c, solo) => filas.reduce((s, f) => s + (solo && !solo(f) ? 0 : f[ix[c]] || 0), 0);
    const v30 = suma("venta_u30"), v30p = suma("venta_u30", (f) => f[ix.pangea] === 1);
    const d = document.createElement("section");
    d.className = "hoy-gerencia";
    d.innerHTML = `<h2>Hoy</h2>
      <div class="hoy-sub">Base de clientes al ${fecha(r.nomina)} · venta al ${fechaHora(r.corte_venta)}</div>
      <div class="hoy-grid">
        <div><b>${n0(r.total_activos)}</b><span>clientes activos (nómina)</span></div>
        <div><b>${n0(r.total_cortados30)}</b><span>cortados en 30 días</span></div>
        <div><b>${n0(suma("prev_u30"))}</b><span>preventas en 30 días${cambio(suma("prev_u30"), suma("prev_p30"))}</span></div>
        <div><b>${n0(v30)}</b><span>ventas en 30 días${cambio(v30, suma("venta_p30"))}</span></div>
        <div><b>${n0(suma("inst_u30"))}</b><span>instaladas en 30 días${cambio(suma("inst_u30"), suma("inst_p30"))}</span></div>
        <div><b>${pc(v30 ? v30p / v30 : null, 0)}</b><span>de la venta es Pangea (objetivo 30%)</span></div>
      </div>
      <div class="hoy-nota">Las fichas de cada plano traen su base y su venta de hoy. El resto del mapa es la foto de octubre.</div>`;
    const cab = document.querySelector("#lateral header");
    cab.after(d);
    const volver = document.createElement("a");
    volver.className = "volver-tablero"; volver.href = "../"; volver.textContent = "← Volver a AlcanZAAZ";
    cab.prepend(volver);
  }

  Paquete.listo.then((p) => {
    if (p.hoy) recuadro(p.hoy);
    const espera = setInterval(() => {
      if (typeof mapa === "undefined" || !mapa) return;
      clearInterval(espera);
      const quitar = () => { const c = document.getElementById("cargando"); if (c) c.remove(); };
      if (mapa.loaded()) quitar(); else mapa.once("load", quitar);
    }, 200);
  }).catch((e) => console.error("mapa de gerencia:", e.message));
})();
