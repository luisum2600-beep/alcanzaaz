// Tablero de venta de gerencia: páginas tipo Power BI calculadas en el navegador sobre la base de órdenes.
// Usa de app.js: el, icono, n0, b64, llaveActual, app, lado, salir, volverEquipos.
(() => {
  "use strict";
  const DS = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"];
  const MESC = ["", "Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const MESL = ["", "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const BASE = Date.UTC(2026, 0, 1);
  const FRANJAS = [[0, 9, "00 a 09 h"], [9, 12, "09 a 12 h"], [12, 15, "12 a 15 h"], [15, 18, "15 a 18 h"], [18, 21, "18 a 21 h"], [21, 24, "21 a 24 h"]];
  const RANGOS_H = [[0, 3, "Menos de 3 h"], [3, 6, "3 a 6 h"], [6, 12, "6 a 12 h"], [12, 18, "12 a 18 h"], [18, 24, "18 a 24 h"], [24, 48, "24 a 48 h"], [48, 1e9, "Más de 48 h"]];
  const TRAMOS = [[0, 3, "0 a 3 días"], [4, 7, "4 a 7 días"], [8, 15, "8 a 15 días"], [16, 30, "16 a 30 días"], [31, 1e9, "Más de 30 días"]];
  const PAGINAS = [["meta", "Meta y avance", "diana"], ["venta", "Venta diaria", "recibo"], ["inst", "Instalación diaria", "trofeo"],
                   ["acum", "Acumulado por día", "sube"], ["hoy", "Hoy por hora", "rayo"], ["tiempo", "Tiempo de instalación", "fuego"],
                   ["backlog", "Por instalar", "candado"], ["planes", "Planes", "personas"]];
  const SEGS = [["canal", "Canal"], ["jefe", "Jefe"], ["sup", "Supervisor"], ["vend", "Vendedor"], ["distrito", "Distrito"], ["plan", "Plan"], ["origen", "Origen"], ["red", "Red"]];
  const SIN_SEG = new Set(["acum", "tiempo"]);

  // ---------------------------------------------------------------- fechas
  const fh = min => { const t = new Date(BASE + min * 60000); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes() }; };
  const mk = (y, m) => y + "-" + String(m).padStart(2, "0");
  const parte = k => k.split("-").map(Number);
  const diasMes = k => { const [y, m] = parte(k); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
  const dow = (k, d) => { const [y, m] = parte(k); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
  const nombreMes = k => MESC[parte(k)[1]] + " " + parte(k)[0];
  const ddmm = (k, d) => String(d).padStart(2, "0") + "." + String(parte(k)[1]).padStart(2, "0");
  const hhmm = f => String(f.h).padStart(2, "0") + ":" + String(f.mi).padStart(2, "0");
  let FER = new Set();
  const esVenta = (k, d) => dow(k, d) !== 0 && !FER.has(k + "-" + String(d).padStart(2, "0"));
  const nVenta = (k, a, b) => { let n = 0; for (let d = a; d <= b; d++) n += esVenta(k, d) ? 1 : 0; return n; };
  const pc = x => (x === null || x === undefined || !isFinite(x)) ? "—" : Math.round(x * 100) + "%";
  const sg = x => (x > 0 ? "+" : "") + n0(x);

  // ---------------------------------------------------------------- carga
  async function cargar() {
    if (!llaveActual) return null;
    const base = new Uint8Array(llaveActual), extra = new TextEncoder().encode("tablero");
    const junto = new Uint8Array(base.length + extra.length);
    junto.set(base); junto.set(extra, base.length);
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", junto));
    const id = Array.from(hash, b => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
    const r = await fetch("data/" + id + ".json", { cache: "no-store" });
    if (!r.ok) return null;
    const sobre = await r.json();
    const k = await crypto.subtle.importKey("raw", base, "AES-GCM", false, ["decrypt"]);
    let plano = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(sobre.n) }, k, b64(sobre.c));
    if (sobre.z) plano = await new Response(new Blob([plano]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const datos = JSON.parse(new TextDecoder().decode(plano));
    return datos.filas ? datos : null;
  }

  function preparar(B) {
    FER = new Set(B.feriados);
    const dims = B.dims.map(([n, canal, jefe, sup]) => ({ n, canal, jefe, sup }));
    const filas = B.filas.map(([v, tv, ti, e, d, t, o, p, c]) => {
      const a = fh(tv), b = ti >= 0 ? fh(ti) : null;
      return { dim: dims[v], tv, ti, e, d: B.distritos[d] || "Sin dato", t: B.tarifas[t] === "SIN DATO" ? "Sin plan registrado" : B.tarifas[t], o: B.origenes[o], red: p ? "Pangea" : "Fiberlux", c,
               vm: mk(a.y, a.m), vd: a.d, vh: a.h, vmin: a.h * 60 + a.mi, im: b ? mk(b.y, b.m) : null, idd: b ? b.d : null, ih: b ? b.h : null, imin: b ? b.h * 60 + b.mi : null };
    });
    return { B, dims, filas, ci: fh(B.corte_inst), cv: fh(B.corte_venta) };
  }

  // ---------------------------------------------------------------- estado y filtros
  let X = null, S = null;
  const pasa = dm => (!S.canal || dm.canal === S.canal) && (!S.jefe || dm.jefe === S.jefe) && (!S.sup || dm.sup === S.sup) && (!S.vend || dm.n === S.vend);
  const pasaU = u => (!S.canal || u.canal === S.canal) && (!S.jefe || u.jefe === S.jefe) && (!S.sup || u.sup === S.sup) && (!S.vend || u.n === S.vend);
  const llave = (f, seg) => seg === "canal" ? f.dim.canal : seg === "jefe" ? f.dim.jefe : seg === "sup" ? f.dim.sup : seg === "vend" ? f.dim.n :
    seg === "distrito" ? f.d : seg === "plan" ? f.t : seg === "origen" ? f.o : f.red;
  const llaveU = (u, seg) => seg === "canal" ? u.canal : seg === "jefe" ? u.jefe : seg === "sup" ? u.sup : seg === "vend" ? u.n : null;
  const nomSeg = () => SEGS.find(s => s[0] === S.seg)[1];
  const ventas = (mes = S.mes, a = S.d1, b = S.d2) => X.filas.filter(f => f.e !== 2 && f.vm === mes && f.vd >= a && f.vd <= b && pasa(f.dim));
  const insts = (mes = S.mes, a = S.d1, b = S.d2) => X.filas.filter(f => f.e === 0 && f.im === mes && f.idd >= a && f.idd <= b && pasa(f.dim));
  const instOk = mes => X.B.meses_inst.includes(mes);
  const backlog = () => X.filas.filter(f => f.e === 1 && pasa(f.dim));
  const unidades = () => X.B.unidades.filter(pasaU);
  const diasDesde = f => { const a = Date.UTC(2026, 0, 1) + f.tv * 60000, b = BASE + X.B.corte_venta * 60000;
    return Math.floor((Date.UTC(new Date(b).getUTCFullYear(), new Date(b).getUTCMonth(), new Date(b).getUTCDate()) -
                       Date.UTC(new Date(a).getUTCFullYear(), new Date(a).getUTCMonth(), new Date(a).getUTCDate())) / 86400000); };

  function ordenar(llaves, totales) {
    if (S.seg === "canal") return [...llaves].sort((a, b) => X.B.orden_canales.indexOf(a) - X.B.orden_canales.indexOf(b));
    return [...llaves].sort((a, b) => (totales.get(b) || 0) - (totales.get(a) || 0) || String(a).localeCompare(String(b)));
  }
  function contar(lista, fn) { const m = new Map(); for (const f of lista) { const k = fn(f); m.set(k, (m.get(k) || 0) + 1); } return m; }

  // ---------------------------------------------------------------- piezas de interfaz
  const c = (tag, cls, txt) => el(tag, cls || null, txt);
  function celda(tag, v, cls, extra) {
    const x = c(tag, cls, v === null || v === undefined || v === "" ? "" : String(v));
    if (extra && extra.span) x.colSpan = extra.span;
    if (extra && extra.rows) x.rowSpan = extra.rows;
    if (extra && extra.bg) x.style.background = extra.bg;
    if (extra && extra.nodo) {
      const nd = extra.nodo;
      x.replaceChildren(); x.style.paddingLeft = (8 + nd.nivel * 18) + "px"; x.dataset.txt = "   ".repeat(nd.nivel) + v;
      if (nd.hijos) {
        const b = c("button", "pn-tg", nd.ab ? "▾" : "▸"); b.type = "button"; b.setAttribute("aria-expanded", String(nd.ab));
        b.setAttribute("aria-label", (nd.ab ? "Cerrar " : "Abrir ") + v); x.append(b); x.classList.add("pn-nodo");
        x.addEventListener("click", () => alternar(nd.id));
      } else x.append(c("span", "pn-tg-vacio"));
      x.append(c("span", null, String(v)));
    }
    return x;
  }
  function tabla(clase, cabeceras, filas) {
    const t = c("table", "pn-mx " + clase);
    const th = c("thead");
    for (const fila of cabeceras) { const tr = c("tr"); for (const h of fila) tr.append(celda("th", h.t, h.cls, h)); th.append(tr); }
    const tb = c("tbody");
    for (const fila of filas) {
      const tr = c("tr", fila.cls);
      fila.celdas.forEach(x => tr.append(celda("td", x.t, x.cls, x)));
      tb.append(tr);
    }
    t.append(th, tb);
    return t;
  }
  function aTexto(t) {
    const out = [];
    for (const tr of t.querySelectorAll("tr")) {
      const fila = [];
      for (const x of tr.children) { fila.push(x.dataset.txt !== undefined ? x.dataset.txt : x.textContent.trim()); for (let i = 1; i < (x.colSpan || 1); i++) fila.push(""); }
      out.push(fila.join("\t"));
    }
    return out.join("\n");
  }
  function tarjeta(titulo, cuerpo, nota, clase) {
    const s = c("section", "pn-card " + (clase || ""));
    const h = c("div", "pn-card-h");
    h.append(c("h3", null, titulo));
    const tablas = [].concat(cuerpo).filter(x => x && x.tagName === "TABLE");
    if (tablas.length) {
      const msg = c("span", "pn-copiado");
      const b = c("button", "pn-copiar", "Copiar"); b.type = "button";
      b.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(tablas.map(aTexto).join("\n\n")); msg.textContent = "Copiada: pégala en Excel o en un correo"; }
        catch (e) { msg.textContent = "No se pudo copiar"; }
        setTimeout(() => { msg.textContent = ""; }, 2500);
      });
      h.append(msg, b);
    }
    s.append(h);
    if (nota) s.append(c("p", "pn-nota", nota));
    for (const x of [].concat(cuerpo)) {
      if (!x) continue;
      if (x.tagName === "TABLE") { const w = c("div", "pn-scroll"); w.append(x); s.append(w); } else s.append(x);
    }
    return s;
  }
  function kpi(titulo, valor, pie, tono) {
    const k = c("div", "pn-kpi " + (tono || ""));
    k.append(c("span", "pn-kpi-t", titulo), c("b", "pn-kpi-v", valor), c("span", "pn-kpi-p", pie || ""));
    return k;
  }
  const fila = (celdas, cls) => ({ celdas, cls });

  // ---- desplegable: canal ▸ jefe ▸ supervisor ▸ vendedor
  const NIVELES = ["canal", "jefe", "sup", "vend"];
  const esJer = () => NIVELES.includes(S.seg);
  const nomCol = () => esJer() ? NIVELES.slice(NIVELES.indexOf(S.seg)).map(n => SEGS.find(x => x[0] === n)[1]).join(" › ") : nomSeg();
  const abierto = id => (S.todo && !S.cerrados.has(id)) || S.abiertos.has(id);
  function alternar(id) {
    if (abierto(id)) { S.abiertos.delete(id); if (S.todo) S.cerrados.add(id); } else { S.cerrados.delete(id); S.abiertos.add(id); }
    pintar();
  }
  const cumple = (u, path) => path.every(([l, v]) => llaveU(u, l) === v);
  function jerarquia(listas, linea, peso, U) {
    const niveles = esJer() ? NIVELES.slice(NIVELES.indexOf(S.seg)) : [S.seg];
    const nombres = Object.keys(listas), vacio = () => Object.fromEntries(nombres.map(x => [x, []]));
    const out = [];
    const rec = (sub, path, k) => {
      const lv = niveles[k], grupos = new Map();
      for (const n of nombres) for (const f of sub[n]) { const key = llave(f, lv); if (!grupos.has(key)) grupos.set(key, vacio()); grupos.get(key)[n].push(f); }
      for (const u of U || []) { if (!cumple(u, path)) continue; const key = llaveU(u, lv); if (key && !grupos.has(key)) grupos.set(key, vacio()); }
      const items = [...grupos].map(([key, sb]) => ({ key, sb, p: [...path, [lv, key]] }));
      if (lv === "canal") items.sort((a, b) => X.B.orden_canales.indexOf(a.key) - X.B.orden_canales.indexOf(b.key));
      else { items.forEach(it => { it.w = peso(it.sb, it.p); }); items.sort((a, b) => b.w - a.w || String(a.key).localeCompare(String(b.key))); }
      for (const it of items) {
        const id = it.p.map(x => x[1]).join(" › "), hijos = k < niveles.length - 1, ab = hijos && abierto(id);
        const fl = linea(it.key, it.sb, it.p);
        fl.celdas[0] = { ...fl.celdas[0], nodo: { id, nivel: k, hijos, ab } };
        fl.cls = ((fl.cls || "") + (k ? " sub n" + k : " n0") + (ab ? " abierta" : "")).trim();
        out.push(fl);
        if (ab) rec(it.sb, it.p, k + 1);
      }
    };
    rec(listas, [], 0);
    return out;
  }
  const tono = p => p === null || p === undefined || !isFinite(p) ? "" : p >= 1 ? "ok" : p >= 0.9 ? "medio" : "mal";
  const calor = (v, max, rgb) => v ? `rgba(${rgb}, ${(0.08 + 0.42 * v / (max || 1)).toFixed(2)})` : null;
  const RGB = { vent: "248, 195, 44", inst: "68, 63, 143" };

  function lineas(series, etiquetas, alto = 210) {
    const W = Math.max(560, etiquetas.length * 34), H = alto, P = { l: 14, r: 14, t: 22, b: 26 };
    const max = Math.max(1, ...series.flatMap(s => s.vals.filter(v => v !== null)));
    const x = i => P.l + (etiquetas.length === 1 ? (W - P.l - P.r) / 2 : i * (W - P.l - P.r) / (etiquetas.length - 1));
    const y = v => H - P.b - v / max * (H - P.t - P.b);
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, class: "pn-linea", role: "img" });
    svg.append(sv("line", { x1: P.l, x2: W - P.r, y1: H - P.b, y2: H - P.b, stroke: "#DAD9E8" }));
    for (const s of series) {
      let d = "";
      s.vals.forEach((v, i) => { if (v === null) return; d += (d ? " L" : "M") + x(i).toFixed(1) + "," + y(v).toFixed(1); });
      if (!d) continue;
      svg.append(sv("path", { d, fill: "none", stroke: s.color, "stroke-width": s.ancho || 2, "stroke-dasharray": s.guiones || "" }));
      s.vals.forEach((v, i) => {
        if (v === null) return;
        if (s.punto) svg.append(sv("circle", { cx: x(i), cy: y(v), r: 3.2, fill: s.color }));
        if (s.rotular) { const t = sv("text", { x: x(i), y: y(v) - 8, class: "pn-lv" }); t.textContent = n0(v); svg.append(t); }
      });
    }
    etiquetas.forEach((e, i) => { const t = sv("text", { x: x(i), y: H - 8, class: "pn-lx" }); t.textContent = e; svg.append(t); });
    const ley = c("div", "pn-ley");
    for (const s of series) { const i = c("i"); i.style.background = s.color; const sp = c("span"); sp.append(i, document.createTextNode(s.nombre)); ley.append(sp); }
    const caja = c("div", "pn-grafico"); const sc = c("div", "pn-scroll"); sc.append(svg); caja.append(ley, sc);
    return caja;
  }

  // ---------------------------------------------------------------- página: meta y avance
  function ultimoDia(mes, esV) {  // no mostrar días futuros del mes en curso
    const corte = esV ? X.cv : X.ci;
    return mk(corte.y, corte.m) === mes ? Math.min(S.d2, corte.d) : S.d2;
  }
  function corteMes(mes) {  // último día con instaladas del mes y si ese día está incompleto
    const ci = X.ci, k = mk(ci.y, ci.m);
    if (k === mes) return { dia: ci.d, parcial: ci.h < 20 };
    return k > mes ? { dia: diasMes(mes), parcial: false } : { dia: 0, parcial: false };
  }

  function pagMeta(cuerpo) {
    const mes = S.mes, conCuota = mes === X.B.mes, ok = instOk(mes);
    const { dia, parcial } = corteMes(mes);
    const ult = Math.min(S.d2, dia), nMes = nVenta(mes, 1, diasMes(mes));
    const fraccion = nVenta(mes, S.d1, S.d2) / nMes, fraccionHoy = ult >= S.d1 ? nVenta(mes, S.d1, ult) / nMes : 0;
    const ultCompleto = parcial && ult === dia ? ult - 1 : ult;
    const diasComp = ultCompleto >= S.d1 ? nVenta(mes, S.d1, ultCompleto) : 0, diasResto = nVenta(mes, ultCompleto + 1, S.d2);
    const I = ok ? insts() : [], V = ventas(), BK = backlog(), U = conCuota ? unidades() : [];
    const proyectar = lista => {
      const comp = lista.filter(f => f.idd <= ultCompleto).length;
      return Math.max(lista.length, Math.round(comp + (diasComp ? comp / diasComp : 0) * diasResto));
    };
    const bloque = (li, lv, lb, cuota) => {
      const cp = cuota * fraccion, obj = cuota * fraccionHoy;
      return { cuota: cp, obj, inst: li.length, proy: proyectar(li), vent: lv.length, pend: lb.length };
    };
    const segOk = ["canal", "jefe", "sup", "vend"].includes(S.seg);
    const cuotaDe = path => segOk ? U.filter(u => cumple(u, path)).reduce((a, u) => a + u.cuota, 0) : 0;
    const tot = bloque(I, V, BK, U.reduce((a, u) => a + u.cuota, 0));

    // indicadores
    const kp = c("div", "pn-kpis");
    if (conCuota && ok) {
      kp.append(kpi("Instaladas", n0(tot.inst), "Objetivo a la fecha " + n0(Math.round(tot.obj)), ""),
        kpi("Avance vs objetivo", pc(tot.obj ? tot.inst / tot.obj : null), (tot.inst - Math.round(tot.obj) >= 0 ? "+" : "") + n0(tot.inst - Math.round(tot.obj)) + " instaladas", tono(tot.obj ? tot.inst / tot.obj : null)),
        kpi("Proyección de cierre", n0(tot.proy), pc(tot.cuota ? tot.proy / tot.cuota : null) + " de la cuota (" + n0(Math.round(tot.cuota)) + ")", tono(tot.cuota ? tot.proy / tot.cuota : null)));
    } else kp.append(kpi("Instaladas", ok ? n0(tot.inst) : "—", ok ? "" : "Sin instalaciones completas de este mes", ""));
    kp.append(kpi("Ventas", n0(tot.vent), "Sin anuladas", ""), kpi("Por instalar hoy", n0(tot.pend), "Pendientes al corte", ""));
    cuerpo.append(kp);

    // tabla de cumplimiento
    const cab = [[{ t: nomCol(), cls: "izq" }, ...(conCuota ? [{ t: fraccion < 1 ? "Cuota del período" : "Cuota" }, { t: "Objetivo a la fecha" }] : []),
      { t: "Instaladas" }, ...(conCuota ? [{ t: "Dif." }, { t: "% vs objetivo" }, { t: "Proyección" }, { t: "% proyección" }] : []), { t: "Ventas" }, { t: "Por instalar" }]];
    const linea = (nombre, b, cls) => fila([{ t: nombre, cls: "izq" },
      ...(conCuota ? [{ t: b.cuota ? n0(Math.round(b.cuota)) : "—" }, { t: b.cuota ? n0(Math.round(b.obj)) : "—" }] : []),
      { t: ok ? n0(b.inst) : "—" },
      ...(conCuota ? [{ t: b.cuota ? sg(b.inst - Math.round(b.obj)) : "", cls: b.cuota ? (b.inst >= Math.round(b.obj) ? "ok" : "mal") : "" },
        { t: b.obj ? pc(b.inst / b.obj) : "—", cls: "pill " + tono(b.obj ? b.inst / b.obj : null) },
        { t: n0(b.proy) }, { t: b.cuota ? pc(b.proy / b.cuota) : "—", cls: "pill " + tono(b.cuota ? b.proy / b.cuota : null) }] : []),
      { t: n0(b.vent) }, { t: n0(b.pend) }], cls);
    const filasT = jerarquia({ I, V, BK }, (k, sb, p) => linea(k, bloque(sb.I, sb.V, sb.BK, cuotaDe(p))),
      (sb, p) => { const b = bloque(sb.I, sb.V, sb.BK, cuotaDe(p)); return b.obj ? b.inst / b.obj : -1 + b.inst / 1e6; }, segOk && conCuota ? U : [])
      .concat([linea("Total", tot, "total")]);
    const notaSeg = conCuota && !segOk ? "La cuota está por vendedor, supervisor y canal: con esta vista se muestra solo en el total." :
      conCuota ? "Objetivo a la fecha: la cuota repartida en días de venta (lunes a sábado sin feriados) hasta el " + ddmm(mes, ult) + ". Proyección con el ritmo de los días completos." :
      "La cuota cargada es la de " + MESL[parte(X.B.mes)[1]] + "; en otros meses se muestran solo los resultados.";
    cuerpo.append(tarjeta("Cumplimiento por " + nomSeg().toLowerCase(), tabla("n", cab, filasT), notaSeg));
    const grid = c("div", "pn-grid2 meta");

    // día a día contra el objetivo
    if (conCuota && ok) {
      const cuotaT = U.reduce((a, u) => a + u.cuota, 0), porDia = cuotaT / nMes;
      const dI = contar(I, f => f.idd);
      let oa = 0, ia = 0;
      const filasD = [];
      for (let d = S.d1; d <= S.d2; d++) {
        const o = esVenta(mes, d) ? porDia : 0; oa += o;
        const hay = d <= ult, v = hay ? (dI.get(d) || 0) : null; if (hay) ia += v;
        filasD.push(fila([{ t: DS[dow(mes, d)] + " " + d + (parcial && d === dia ? " *" : ""), cls: "izq" }, { t: o ? n0(Math.round(o)) : "" },
          { t: hay ? n0(v) : "" }, { t: hay && o ? sg(v - Math.round(o)) : "", cls: hay && o ? (v >= Math.round(o) ? "ok" : "mal") : "" },
          { t: n0(Math.round(oa)) }, { t: hay ? n0(ia) : "" }, { t: hay ? sg(ia - Math.round(oa)) : "", cls: hay ? (ia >= Math.round(oa) ? "ok" : "mal") : "" },
          { t: hay && cuotaT ? pc(ia / cuotaT) : "" }], dow(mes, d) === 0 || !esVenta(mes, d) ? "domingo" : ""));
      }
      const cabD = [[{ t: "Día", cls: "izq" }, { t: "Obj." }, { t: "Inst." }, { t: "Dif." }, { t: "Obj. acum." }, { t: "Inst. acum." }, { t: "Dif. acum." }, { t: "% cuota" }]];
      grid.append(tarjeta("Día a día contra el objetivo", tabla("i", cabD, filasD), parcial ? "* Día en curso, instaladas hasta las " + hhmm(X.ci) + "." : null, "angosta"));
      // gráfico acumulado
      const et = [], vo = [], vi = []; let a1 = 0, a2 = 0;
      for (let d = S.d1; d <= S.d2; d++) { a1 += esVenta(mes, d) ? porDia : 0; et.push(String(d)); vo.push(Math.round(a1)); if (d <= ult) { a2 += dI.get(d) || 0; vi.push(a2); } else vi.push(null); }
      grid.append(tarjeta("Instaladas acumuladas contra el objetivo", lineas([{ vals: vo, color: "#B88A0B", nombre: "Objetivo acumulado", guiones: "5 4" },
        { vals: vi, color: "#443F8F", nombre: "Instaladas acumuladas", punto: true, rotular: true, ancho: 2.5 }], et, 300)));
      cuerpo.append(grid);
    }
  }

  // ---------------------------------------------------------------- páginas: venta e instalación diaria
  function semanas(mes, a, b) {
    const out = []; let cur = null;
    for (let d = a; d <= b; d++) { if (!cur || dow(mes, d) === 1) { cur = { dias: [] }; out.push(cur); } cur.dias.push(d); }
    out.forEach((s, i) => { s.nombre = "S" + (i + 1); });
    return out;
  }
  function pagDiaria(cuerpo, mirada) {
    const mes = S.mes, esV = mirada === "vent";
    if (!esV && !instOk(mes)) { cuerpo.append(tarjeta("Instalación diaria", [], "Este mes no tiene instalaciones completas en la base (faltan las ventas del mes anterior instaladas en él). Elige noviembre o diciembre.")); return; }
    const lista = esV ? ventas() : insts(), dia = f => esV ? f.vd : f.idd;
    const corte = esV ? X.cv : X.ci, kc = mk(corte.y, corte.m);
    const parcialDia = kc === mes && corte.h < 20 ? corte.d : 0;
    const hastaD = Math.max(S.d1, ultimoDia(mes, esV)), sem = semanas(mes, S.d1, hastaD);
    const grupos = new Map();
    for (const f of lista) { const k = llave(f, S.seg); if (!grupos.has(k)) grupos.set(k, new Map()); const g = grupos.get(k); g.set(dia(f), (g.get(dia(f)) || 0) + 1); }
    const totDia = contar(lista, dia);
    const max = Math.max(1, ...[...grupos.values()].flatMap(g => [...g.values()]));
    const cab1 = [{ t: nomCol(), cls: "izq", rows: 2 }], cab2 = [];
    for (const s of sem) { cab1.push({ t: s.nombre + " · " + s.dias[0] + (s.dias.length > 1 ? " al " + s.dias[s.dias.length - 1] : ""), span: s.dias.length + 1 });
      s.dias.forEach(d => cab2.push({ t: DS[dow(mes, d)] + " " + d + (d === parcialDia ? "*" : ""), cls: dow(mes, d) === 0 ? "dom" : "" })); cab2.push({ t: "Total", cls: "st" }); }
    cab1.push({ t: "Total", rows: 2, cls: "st" });
    const linea = (nombre, g, cls, conCalor) => {
      const cel = [{ t: nombre, cls: "izq" }]; let tot = 0;
      for (const s of sem) { let st = 0; for (const d of s.dias) { const v = g.get(d) || 0; st += v; cel.push({ t: v ? n0(v) : "", bg: conCalor ? calor(v, max, RGB[mirada]) : null, cls: dow(mes, d) === 0 ? "dom" : "" }); }
        tot += st; cel.push({ t: st ? n0(st) : "", cls: "st" }); }
      cel.push({ t: n0(tot), cls: "st" });
      return fila(cel, cls);
    };
    const filasT = jerarquia({ L: lista }, (k, sb) => linea(k, contar(sb.L, dia), "", true), sb => sb.L.length).concat([linea("Total", totDia, "total", false)]);
    const titulo = (esV ? "Ventas" : "Instaladas") + " por día · " + nomSeg().toLowerCase() + " · " + nombreMes(mes);
    const nota = (esV ? "Ventas por fecha de venta, sin anuladas." : "Instalaciones e reinstalaciones ejecutadas, por fecha de instalación.") +
      (parcialDia ? " * Día en curso, hasta las " + hhmm(corte) + "." : "");
    cuerpo.append(tarjeta(titulo, tabla(esV ? "v" : "i", [cab1, cab2], filasT), nota));
    // gráfico por día, con el mes anterior
    const [y, m] = parte(mes), ant = m === 1 ? mk(y - 1, 12) : mk(y, m - 1);
    const hayAnt = esV ? X.B.meses_venta.includes(ant) : instOk(ant);
    const lAnt = hayAnt ? (esV ? ventas(ant, 1, 31) : insts(ant, 1, 31)) : [];
    const tAnt = contar(lAnt, dia);
    const et = [], v1 = [], v0 = [];
    const ultimo = kc === mes ? Math.min(S.d2, corte.d) : S.d2;
    for (let d = S.d1; d <= S.d2; d++) { et.push(String(d)); v1.push(d <= ultimo && d !== parcialDia ? (totDia.get(d) || 0) : null); v0.push(d <= diasMes(ant) ? (tAnt.get(d) || 0) : null); }
    const ser = [];
    if (hayAnt) ser.push({ vals: v0, color: "#B9B7D3", nombre: cap(MESL[parte(ant)[1]]) + " (mismo día)", ancho: 1.6 });
    ser.push({ vals: v1, color: esV ? "#B88A0B" : "#443F8F", nombre: cap(MESL[m]), punto: true, rotular: true, ancho: 2.5 });
    cuerpo.append(tarjeta((esV ? "Ventas" : "Instaladas") + " por día", lineas(ser, et), parcialDia ? "El día en curso no se grafica hasta cerrar." : null));
  }

  // ---------------------------------------------------------------- página: acumulado por día
  function pagAcum(cuerpo) {
    const tabs = c("div", "pn-toggle");
    for (const [v, t] of [["dia", "Por día"], ["acum", "Acumulado"]]) {
      const b = c("button", S.modo === v ? "on" : "", t); b.type = "button"; b.addEventListener("click", () => { S.modo = v; pintar(); }); tabs.append(b);
    }
    cuerpo.append(tabs);
    const grid = c("div", "pn-grid2 pareja");
    for (const esV of [true, false]) {
      const meses = esV ? X.B.meses_venta : X.B.meses_inst;
      const corte = esV ? X.cv : X.ci, kc = mk(corte.y, corte.m);
      const por = meses.map(mes => contar(esV ? ventas(mes, 1, 31) : insts(mes, 1, 31), f => esV ? f.vd : f.idd));
      const acum = meses.map(() => 0);
      const filasT = [];
      const tot = meses.map(() => 0);
      for (let d = S.d1; d <= S.d2; d++) {
        const vals = meses.map((mes, i) => {
          if (d > diasMes(mes) || (mes === kc && d > corte.d)) return null;
          const v = por[i].get(d) || 0; acum[i] += v; tot[i] += v; return S.modo === "acum" ? acum[i] : v;
        });
        const parcial = d === corte.d && meses[meses.length - 1] === kc && corte.h < 20;
        const a = parcial ? null : vals[vals.length - 1], b = vals[vals.length - 2];
        filasT.push(fila([{ t: d + (parcial ? " *" : ""), cls: "izq" }, ...vals.map(v => ({ t: v === null ? "" : n0(v) })),
          { t: a !== null && b !== null && b !== undefined ? sg(a - b) : "", cls: a !== null && b !== null && b !== undefined ? (a >= b ? "ok" : "mal") : "" }]));
      }
      if (S.modo === "dia") filasT.push(fila([{ t: "Total", cls: "izq" }, ...tot.map(v => ({ t: n0(v) })), { t: tot.length > 1 ? sg(tot[tot.length - 1] - tot[tot.length - 2]) : "" }], "total"));
      const cab = [[{ t: "Día", cls: "izq" }, ...meses.map(mes => ({ t: nombreMes(mes) })), { t: "Var. último mes" }]];
      const nota = (corte.h < 20 ? "* Día en curso, hasta las " + hhmm(corte) + ". " : "") +
        (esV ? "Ventas sin anuladas, por fecha de venta." : "Instaladas por fecha de instalación; octubre no está completo en la base.");
      grid.append(tarjeta(esV ? "Ventas" : "Instaladas", tabla(esV ? "v" : "i", cab, filasT), nota));
    }
    cuerpo.append(grid);
  }

  // ---------------------------------------------------------------- página: hoy por hora
  function diaAnterior(k, d) {
    let [y, m] = parte(k); let dd = d;
    for (let i = 0; i < 10; i++) {
      dd -= 1;
      if (dd < 1) { m -= 1; if (m < 1) { m = 12; y -= 1; } dd = diasMes(mk(y, m)); }
      if (esVenta(mk(y, m), dd)) return [mk(y, m), dd];
    }
    return [k, d - 1];
  }
  function pagHoy(cuerpo) {
    const kp = c("div", "pn-kpis"), grid = c("div", "pn-pila");
    const BK = backlog(), caidas = BK.filter(f => diasDesde(f) > X.B.caida_dias).length;
    for (const esV of [true, false]) {
      const corte = esV ? X.cv : X.ci, k = mk(corte.y, corte.m), lim = corte.h * 60 + corte.mi;
      const [ka, da] = diaAnterior(k, corte.d);
      const delDia = (mes, d) => X.filas.filter(f => pasa(f.dim) && (esV ? f.e !== 2 && f.vm === mes && f.vd === d : f.e === 0 && f.im === mes && f.idd === d));
      const hoy = delDia(k, corte.d), ayer = delDia(ka, da).filter(f => (esV ? f.vmin : f.imin) <= lim);
      const hora = f => esV ? f.vh : f.ih;
      const franjas = l => { const a = FRANJAS.map(() => 0); for (const f of l) a[FRANJAS.findIndex(([x, y]) => hora(f) >= x && hora(f) < y)] += 1; return a; };
      const cab = [[{ t: nomCol(), cls: "izq" }, ...FRANJAS.map(f => ({ t: f[2] })), { t: "Total", cls: "st" }, { t: ddmm(ka, da) + " a la misma hora" }, { t: "Var." }]];
      const linea = (nombre, arr, ant, cls) => { const t = arr.reduce((a, b) => a + b, 0);
        return fila([{ t: nombre, cls: "izq" }, ...arr.map(v => ({ t: v ? n0(v) : "" })), { t: n0(t), cls: "st" }, { t: n0(ant) }, { t: sg(t - ant), cls: t >= ant ? "ok" : "mal" }], cls); };
      const filasT = jerarquia({ H: hoy, A: ayer }, (kk, sb) => linea(kk, franjas(sb.H), sb.A.length), sb => sb.H.length + sb.A.length / 1000)
        .concat([linea("Total", franjas(hoy), ayer.length, "total")]);
      kp.append(kpi((esV ? "Ventas del " : "Instaladas del ") + ddmm(k, corte.d), n0(hoy.length), "Hasta las " + hhmm(corte) + " · " + ddmm(ka, da) + " a esa hora: " + n0(ayer.length), hoy.length >= ayer.length ? "ok" : "mal"));
      grid.append(tarjeta((esV ? "Ventas del " : "Instaladas del ") + ddmm(k, corte.d) + " por hora", tabla(esV ? "v" : "i", cab, filasT),
        "Corte a las " + hhmm(corte) + ". Se compara con el día de venta anterior (" + ddmm(ka, da) + ") hasta la misma hora."));
    }
    kp.append(kpi("Por instalar", n0(BK.length), "Pendientes al corte", ""), kpi("Caídas", n0(caidas), "Más de " + X.B.caida_dias + " días sin instalar", caidas ? "mal" : ""));
    cuerpo.append(kp, grid);
  }

  // ---------------------------------------------------------------- página: tiempo de instalación
  const rangoDe = f => { const h = (f.ti - f.tv) / 60; if (!(h >= 0)) return RANGOS_H.length; return RANGOS_H.findIndex(([a, b]) => h >= a && h < b); };
  function pagTiempo(cuerpo) {
    const meses = X.B.meses_inst, etq = [...RANGOS_H.map(r => r[2]), "Sin dato"];
    const porMes = meses.map(mes => insts(mes, S.d1, S.d2));
    const cab = [[{ t: "Tiempo de venta a instalación", cls: "izq", rows: 2 }, ...meses.map(mes => ({ t: nombreMes(mes), span: 3 }))],
      meses.flatMap(() => [{ t: "Instaladas" }, { t: "%" }, { t: "% acum." }])];
    const cnt = porMes.map(l => { const a = etq.map(() => 0); l.forEach(f => { a[rangoDe(f)] += 1; }); return a; });
    const acum = meses.map(() => 0);
    const filasT = etq.map((e, i) => fila([{ t: e, cls: "izq" }, ...cnt.flatMap((a, j) => { const n = porMes[j].length || 1; acum[j] += a[i];
      return [{ t: a[i] ? n0(a[i]) : "" }, { t: a[i] ? pc(a[i] / n) : "" }, { t: i < RANGOS_H.length ? pc(acum[j] / n) : "" }]; })]))
      .filter((f, i) => i < RANGOS_H.length || cnt.some(a => a[i]));
    filasT.push(fila([{ t: "Total", cls: "izq" }, ...porMes.flatMap(l => [{ t: n0(l.length) }, { t: "100%" }, { t: "" }])], "total"));
    const sel = insts();
    const en24 = sel.filter(f => rangoDe(f) <= 4).length;
    const kp = c("div", "pn-kpis");
    const hs = sel.map(f => (f.ti - f.tv) / 60).filter(h => h >= 0).sort((a, b) => a - b);
    kp.append(kpi("Instaladas en menos de 24 h", pc(sel.length ? en24 / sel.length : null), nombreMes(S.mes) + " · " + n0(en24) + " de " + n0(sel.length), ""),
      kpi("Tiempo típico", hs.length ? Math.round(hs[Math.floor(hs.length / 2)]) + " h" : "—", "La mitad se instala en menos de ese tiempo", ""));
    cuerpo.append(kp, tarjeta("Tiempo de venta a instalación por mes", tabla("i", cab, filasT), "Horas entre el registro de la venta y la ejecución de la instalación. Días " + S.d1 + " al " + S.d2 + " de cada mes."));
    // por día del mes elegido
    if (instOk(S.mes)) {
      const dias = []; for (let d = S.d1; d <= Math.max(S.d1, ultimoDia(S.mes, false)); d++) dias.push(d);
      const porDia = dias.map(d => sel.filter(f => f.idd === d));
      const cab2 = [[{ t: "Rango", cls: "izq" }, ...dias.map(d => ({ t: DS[dow(S.mes, d)] + " " + d, cls: dow(S.mes, d) === 0 ? "dom" : "" }))]];
      const filas2 = RANGOS_H.map((r, i) => fila([{ t: r[2], cls: "izq" }, ...porDia.map(l => { const n = l.filter(f => rangoDe(f) === i).length;
        return { t: l.length && n ? pc(n / l.length) : "", bg: l.length ? calor(n / l.length, 1, RGB.inst) : null }; })]));
      filas2.push(fila([{ t: "Instaladas", cls: "izq" }, ...porDia.map(l => ({ t: l.length ? n0(l.length) : "" }))], "total"));
      cuerpo.append(tarjeta("Por día · " + nombreMes(S.mes) + " (% de las instaladas del día)", tabla("i", cab2, filas2)));
    }
  }

  // ---------------------------------------------------------------- página: por instalar
  function pagBacklog(cuerpo) {
    const BK = backlog().map(f => ({ ...f, dias: diasDesde(f) }));
    const tramo = f => TRAMOS.findIndex(([a, b]) => f.dias >= a && f.dias <= b);
    const tramos = l => { const a = TRAMOS.map(() => 0); for (const f of l) a[tramo(f)] += 1; return a; };
    const g = new Map();
    for (const f of BK) { const k = llave(f, S.seg); if (!g.has(k)) g.set(k, TRAMOS.map(() => 0)); g.get(k)[tramo(f)] += 1; }
    const max = Math.max(1, ...[...g.values()].flat());
    const cab = [[{ t: nomCol(), cls: "izq" }, ...TRAMOS.map(t => ({ t: t[2] })), { t: "Total", cls: "st" }, { t: "Caídas (+" + X.B.caida_dias + " días)" }]];
    const linea = (nombre, arr, cls, conCalor) => { const t = arr.reduce((a, b) => a + b, 0), cai = arr.slice(2).reduce((a, b) => a + b, 0);
      return fila([{ t: nombre, cls: "izq" }, ...arr.map((v, i) => ({ t: v ? n0(v) : "", bg: conCalor && i >= 2 ? calor(v, max, "214, 69, 53") : null })),
        { t: n0(t), cls: "st" }, { t: n0(cai), cls: cai ? "mal" : "" }], cls); };
    const filasT = jerarquia({ B: BK }, (k, sb) => linea(k, tramos(sb.B), "", true), sb => sb.B.length).concat([linea("Total", tramos(BK), "total", false)]);
    const kp = c("div", "pn-kpis");
    kp.append(kpi("Por instalar", n0(BK.length), "Al " + ddmm(mk(X.cv.y, X.cv.m), X.cv.d), ""),
      kpi("Caídas", n0(BK.filter(f => f.dias > X.B.caida_dias).length), "Más de " + X.B.caida_dias + " días sin instalar", "mal"),
      kpi("Recientes", n0(BK.filter(f => f.dias <= X.B.caida_dias).length), "Hasta " + X.B.caida_dias + " días", "ok"));
    cuerpo.append(kp, tarjeta("Por instalar por antigüedad", tabla("n", cab, filasT), "Órdenes registradas sin instalar, sin filtro de fecha. Antigüedad en días desde la venta."));
    const lista = [...BK].sort((a, b) => b.dias - a.dias).slice(0, 80);
    const cab2 = [[{ t: "Código", cls: "izq" }, { t: "Venta" }, { t: "Días" }, { t: "Canal", cls: "izq" }, { t: "Supervisor", cls: "izq" }, { t: "Vendedor", cls: "izq" }, { t: "Distrito", cls: "izq" }, { t: "Red" }]];
    const filas2 = lista.map(f => { const a = fh(f.tv); return fila([{ t: f.c, cls: "izq" }, { t: ddmm(mk(a.y, a.m), a.d) }, { t: n0(f.dias), cls: f.dias > X.B.caida_dias ? "mal" : "" },
      { t: f.dim.canal, cls: "izq" }, { t: f.dim.sup, cls: "izq" }, { t: f.dim.n, cls: "izq" }, { t: f.d, cls: "izq" }, { t: f.red }]); });
    cuerpo.append(tarjeta("Las " + lista.length + " más antiguas", tabla("n", cab2, filas2)));
  }

  // ---------------------------------------------------------------- página: planes
  function pagPlanes(cuerpo) {
    const tabs = c("div", "pn-toggle");
    for (const [v, t] of [["vent", "Ventas"], ["inst", "Instaladas"]]) {
      const b = c("button", S.mirada === v ? "on" : "", t); b.type = "button"; b.addEventListener("click", () => { S.mirada = v; pintar(); }); tabs.append(b);
    }
    cuerpo.append(tabs);
    const esV = S.mirada === "vent";
    if (!esV && !instOk(S.mes)) { cuerpo.append(tarjeta("Planes", [], "Este mes no tiene instalaciones completas en la base.")); return; }
    const lista = esV ? ventas() : insts();
    const tarifas = [...contar(lista, f => f.t)].sort((a, b) => b[1] - a[1]).map(x => x[0]);
    const P = X.B.precios;
    const linea = (nombre, l, cls) => { const con = l.filter(f => P[f.t]); const arpu = con.length ? con.reduce((a, f) => a + P[f.t], 0) / con.length : null;
      return fila([{ t: nombre, cls: "izq" }, ...tarifas.map(t => { const n = l.filter(f => f.t === t).length; return { t: n ? n0(n) : "" }; }), { t: n0(l.length), cls: "st" },
        { t: arpu ? "S/ " + arpu.toFixed(1) : "—" }, { t: l.length ? pc(l.filter(f => f.t === "1000 MBPS ONLY").length / l.length) : "" }], cls); };
    const cab = [[{ t: nomCol(), cls: "izq" }, ...tarifas.map(t => ({ t: t.replace(/MBPS/g, "Mbps").replace(/ ONLY/, "").replace(/\+/, "+ ") })), { t: "Total", cls: "st" }, { t: "ARPU de lista" }, { t: "% plan S/ 99" }]];
    const filasT = jerarquia({ L: lista }, (k, sb) => linea(k, sb.L), sb => sb.L.length).concat([linea("Total", lista, "total")]);
    const sinPrecio = tarifas.filter(t => !P[t]);
    cuerpo.append(tarjeta((esV ? "Ventas" : "Instaladas") + " por plan · " + nombreMes(S.mes), tabla(esV ? "v" : "i", cab, filasT),
      "ARPU de lista con el precio de la oferta de diciembre." + (sinPrecio.length ? " Sin precio cargado (no entran en el ARPU): " + sinPrecio.join(", ") + "." : "")));
  }

  // ---------------------------------------------------------------- armado general
  let raiz = null, cuerpo = null, filtrosEl = null, subtitulo = null;
  function select(rot, valor, opciones, todos, onCambio, clase) {
    const w = c("label", "pn-f " + (clase || "")); const s = c("select");
    if (todos !== null) { const o = c("option", null, todos); o.value = ""; s.append(o); }
    for (const [v, t] of opciones) { const o = c("option", null, t); o.value = v; if (String(v) === String(valor)) o.selected = true; s.append(o); }
    s.addEventListener("change", () => onCambio(s.value));
    w.append(c("span", null, rot), s);
    return w;
  }
  const unicos = arr => [...new Set(arr)].filter(Boolean).sort((a, b) => a.localeCompare(b));
  function botonesArbol() {
    if (SIN_SEG.has(S.pag) || !esJer() || S.seg === "vend") return [];
    const caja = c("div", "pn-arbol");
    const ab = c("button", null, "Abrir todo"); ab.type = "button";
    ab.addEventListener("click", () => { S.todo = true; S.cerrados.clear(); pintar(); });
    const ce = c("button", null, "Cerrar todo"); ce.type = "button";
    ce.addEventListener("click", () => { S.todo = false; S.abiertos.clear(); S.cerrados.clear(); pintar(); });
    caja.append(ab, ce);
    return [caja];
  }
  function pintarFiltros() {
    const D = X.dims;
    const enC = D.filter(d => !S.canal || d.canal === S.canal);
    const enJ = enC.filter(d => !S.jefe || d.jefe === S.jefe);
    const enS = enJ.filter(d => !S.sup || d.sup === S.sup);
    const canales = X.B.orden_canales.filter(k => D.some(d => d.canal === k));
    const dm = diasMes(S.mes), dias = Array.from({ length: dm }, (_, i) => [i + 1, String(i + 1)]);
    const reset = c("button", "pn-limpiar", "Limpiar"); reset.type = "button";
    reset.addEventListener("click", () => { Object.assign(S, { canal: "", jefe: "", sup: "", vend: "", d1: 1, d2: diasMes(S.mes) }); pintar(); });
    filtrosEl.replaceChildren(
      select("Mes", S.mes, X.B.meses_venta.map(k => [k, nombreMes(k)]), null, v => { S.mes = v; S.d1 = 1; S.d2 = diasMes(v); pintar(); }),
      select("Del día", S.d1, dias, null, v => { S.d1 = +v; if (S.d2 < S.d1) S.d2 = S.d1; pintar(); }, "corto"),
      select("Al día", S.d2, dias, null, v => { S.d2 = +v; if (S.d1 > S.d2) S.d1 = S.d2; pintar(); }, "corto"),
      select("Canal", S.canal, canales.map(k => [k, k]), "Todos", v => { S.canal = v; if (S.jefe && !D.some(d => d.canal === v && d.jefe === S.jefe) && v) S.jefe = "";
        if (S.sup && v && !D.some(d => d.canal === v && d.sup === S.sup)) S.sup = ""; if (S.vend && v && !D.some(d => d.canal === v && d.n === S.vend)) S.vend = ""; pintar(); }),
      select("Jefe", S.jefe, unicos(enC.map(d => d.jefe)).map(k => [k, k]), "Todos", v => { S.jefe = v; if (S.sup && v && !D.some(d => d.jefe === v && d.sup === S.sup)) S.sup = "";
        if (S.vend && v && !D.some(d => d.jefe === v && d.n === S.vend)) S.vend = ""; pintar(); }),
      select("Supervisor", S.sup, unicos(enJ.map(d => d.sup)).map(k => [k, k]), "Todos", v => { S.sup = v; if (S.vend && v && !D.some(d => d.sup === v && d.n === S.vend)) S.vend = ""; pintar(); }),
      select("Vendedor", S.vend, unicos(enS.map(d => d.n)).map(k => [k, k]), "Todos", v => { S.vend = v; pintar(); }),
      select("Ver por", S.seg, SEGS, null, v => { S.seg = v; pintar(); }, SIN_SEG.has(S.pag) ? "oculto" : ""),
      ...botonesArbol(), reset);
  }
  function pintar() {
    if (S.d2 > diasMes(S.mes)) S.d2 = diasMes(S.mes);
    pintarFiltros();
    for (const b of raiz.querySelectorAll(".pn-pag")) b.classList.toggle("on", b.dataset.p === S.pag);
    const pag = PAGINAS.find(p => p[0] === S.pag);
    subtitulo.textContent = pag[1];
    cuerpo.replaceChildren();
    const fn = { meta: pagMeta, venta: x => pagDiaria(x, "vent"), inst: x => pagDiaria(x, "inst"), acum: pagAcum, hoy: pagHoy, tiempo: pagTiempo, backlog: pagBacklog, planes: pagPlanes }[S.pag];
    try { fn(cuerpo); } catch (e) { cuerpo.append(c("div", "vacio", "No se pudo armar esta página. Intenta con otros filtros.")); }
  }

  async function vistaTablero() {
    app.replaceChildren(c("div", "vacio", "Cargando el tablero…"));
    lado.replaceChildren();
    let B = null;
    try { B = await cargar(); } catch (e) { B = null; }
    if (!B) { app.replaceChildren(c("div", "vacio", "No pudimos cargar el tablero. Intenta otra vez en un momento.")); return; }
    X = preparar(B);
    S = { pag: "meta", mes: B.mes, d1: 1, d2: diasMes(B.mes), canal: "", jefe: "", sup: "", vend: "", seg: "canal", modo: "dia", mirada: "vent", abiertos: new Set(), cerrados: new Set(), todo: false };
    raiz = c("div", "pn");
    const nav = c("nav", "pn-nav");
    const logo = c("img", "pn-logo"); logo.src = "logo-alcanzaaz.png"; logo.alt = "AlcanZAAZ";
    const menu = c("div", "pn-menu");
    for (const [id, txt, ico] of PAGINAS) {
      const b = c("button", "pn-pag"); b.type = "button"; b.dataset.p = id; b.append(icono(ico), c("span", null, txt));
      b.addEventListener("click", () => { S.pag = id; pintar(); window.scrollTo({ top: 0 }); });
      menu.append(b);
    }
    const volver = c("button", "pn-pag pn-volver"); volver.type = "button"; volver.append(icono("personas"), c("span", null, "Ver equipos")); volver.addEventListener("click", volverEquipos);
    const sal = c("button", "pn-pag"); sal.type = "button"; sal.append(icono("candado"), c("span", null, "Salir")); sal.addEventListener("click", salir);
    nav.append(logo, menu, c("div", "pn-esp"), volver, sal);
    const main = c("div", "pn-main");
    const head = c("div", "pn-head");
    const tit = c("div");
    subtitulo = c("p");
    tit.append(c("h1", null, "Informe de gestión comercial"), subtitulo);
    const act = c("div", "pn-act");
    act.append(c("span", null, "Actualizado al"), c("b", null, "Ventas " + ddmm(mk(X.cv.y, X.cv.m), X.cv.d) + " " + hhmm(X.cv)),
      c("b", null, "Instaladas " + ddmm(mk(X.ci.y, X.ci.m), X.ci.d) + " " + hhmm(X.ci)));
    head.append(tit, act);
    filtrosEl = c("div", "pn-filtros");
    cuerpo = c("div", "pn-cuerpo");
    main.append(head, filtrosEl, cuerpo);
    raiz.append(nav, main);
    app.replaceChildren(raiz);
    pintar();
  }
  window.vistaTablero = vistaTablero;
})();
