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
  const PAGINAS = [["pulso", "Pulso del día", "rayo", "Pulso"], ["meta", "Meta y avance", "diana", "Meta"], ["proceso", "Proceso de punta a punta", "embudo", "Funnel"],
                   ["embudo", "Rechazos y observaciones", "embudo", "Rechazos"],
                   ["tiempo", "Tiempo de instalación", "fuego", "Tiempo"], ["zona", "Por zona", "ubicacion", "Zonas"],
                   ["planes", "Planes", "personas", "Planes"],
                   // el seguimiento del acelerador solo aparece si el paquete lo trae: hoy, solo las cuentas de gerencia
                   ["bono", "Acelerador de los mejores", "rayo", "Acelerador"]];  // "Por instalar" sale del menú (09.12): ya está en Meta y en el Pulso
  // ocultas del menú por ahora (Luis, 22.12.2026: "no me dicen nada"); el código sigue
  const PAG_OCULTAS = new Set(["tiempo", "planes", "bono"]);
  const SEGS = [["canal", "Canal"], ["jefe", "Jefe"], ["sup", "Supervisor"], ["vend", "Vendedor"], ["distrito", "Distrito"], ["plan", "Plan"], ["origen", "Origen"], ["red", "Red"]];
  const SIN_SEG = new Set(["tiempo", "zona", "bono"]);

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
    const r = await fetch("data/" + id + ".json?t=" + Date.now(), { cache: "no-store" });  // ?t= evita la copia de 10 minutos del CDN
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
    const SIN_Z = ["Sin dato", "Sin dato", "Sin dato"], zona = g => (B.geo || [])[g] || SIN_Z;  // [departamento, provincia, distrito]
    const filas = B.filas.map(([v, tv, ti, e, d, t, o, p, c, g = -1, gp = -1, pn = -1]) => {
      const a = fh(tv), b = ti >= 0 ? fh(ti) : null;
      return { dim: dims[v], tv, ti, e, z: zona(g), gp, pn, d: B.distritos[d] || "Sin dato", t: B.tarifas[t] === "SIN DATO" ? "Sin plan aún (por instalar)" : B.tarifas[t], o: B.origenes[o], red: p ? "Pangea" : "Fiberlux", c,
               vm: mk(a.y, a.m), vd: a.d, vh: a.h, vmin: a.h * 60 + a.mi, vw: dow(mk(a.y, a.m), a.d), iw: b ? dow(mk(b.y, b.m), b.d) : null, im: b ? mk(b.y, b.m) : null, idd: b ? b.d : null, ih: b ? b.h : null, imin: b ? b.h * 60 + b.mi : null };
    });
    // bk, bs y ba vienen del backlog del SIG (script 73): por qué no se instaló y de quién es la pelota
    const pre = (B.pre || []).map(([v, tr, ev, ec, sc, fi, mo, cl, tval, tobs, xe, tcu = -1, tci = -1, tin = -1, rp = 0, rg = 0, g = -1, va = 0, oi = 0, uo = -1, tul = -1, bk = -1, bs = -1, ba = -1, lc = -1, rd = -1]) => {
      const a = fh(tr);
      return { dim: dims[v], z: zona(g), tr, ev, ec, sc, fi, tcu, tci, tin, rp, rg, va, oi, tul, lc, red: rd === 1 ? "Pangea" : rd === 0 ? "Fiberlux" : null,
               bk: (B.motivos_bk || [])[bk] || "", bs: (B.submotivos_bk || [])[bs] || "", ba: (B.areas_bk || [])[ba] || "",
               uo: (B.tipos_obs || [])[uo] || "", gu: (B.grupos_uo || [])[uo] || "", mo: (B.motivos_pre || [])[mo] || "", gm: (B.grupos_mo || [])[mo] || "", xe: (B.excepciones_pre || [])[xe] || "", gx: (B.grupos_ex || [])[xe] || "", cl, tval, tobs, vm: mk(a.y, a.m), vd: a.d, vh: a.h, vmin: a.h * 60 + a.mi, vw: dow(mk(a.y, a.m), a.d) };
    });
    const mesesPre = [...new Set(pre.map(f => f.vm))].sort();
    // leads de Call center (Botmaker, script 76): una fila por sesión de la línea de ventas con su contacto (número
    // correlativo), el asesor que la atendió y si habló un asesor
    const agBm = (B.agentes_bm || []).map(([n, v]) => ({ n, dim: v >= 0 ? dims[v] : null }));
    const leads = (B.leads || []).map(([cto, t, a, h]) => { const x = fh(t); const m = mk(x.y, x.m);
      return { c: cto, a, h, ag: a >= 0 ? agBm[a] : null, vm: m, vd: x.d, vmin: x.h * 60 + x.mi, vw: dow(m, x.d) }; });
    return { B, dims, filas, pre, filasT: filas, preT: pre, mesesPre, leads, agBm, ci: fh(B.corte_inst), cv: fh(B.corte_venta), cp: B.corte_pre !== undefined ? fh(B.corte_pre) : null };
  }

  // ---------------------------------------------------------------- estado y filtros
  let X = null, S = null;
  const enSel = (arr, v) => !arr.length || arr.includes(v);  // lista vacía = todos
  const pasa = dm => enSel(S.canal, dm.canal) && enSel(S.jefe, dm.jefe) && enSel(S.sup, dm.sup) && enSel(S.vend, dm.n);
  const pasaU = u => enSel(S.canal, u.canal) && enSel(S.jefe, u.jefe) && enSel(S.sup, u.sup) && enSel(S.vend, u.n);
  let diasSet = null;  // fechas elegidas en el filtro de días ("YYYY-MM-DD"); null = todas
  const okDia = (m, d) => !diasSet || diasSet.has(m + "-" + String(d).padStart(2, "0"));
  const llave = (f, seg) => seg === "canal" ? f.dim.canal : seg === "jefe" ? f.dim.jefe : seg === "sup" ? f.dim.sup : seg === "vend" ? f.dim.n :
    seg === "distrito" ? f.d : seg === "plan" ? f.t : seg === "origen" ? f.o : f.red;
  const llaveU = (u, seg) => seg === "canal" ? u.canal : seg === "jefe" ? u.jefe : seg === "sup" ? u.sup : seg === "vend" ? u.n : null;
  const nomSeg = () => SEGS.find(s => s[0] === S.seg)[1];
  // filtro Hora (Luis, 23.12.2026): horas reales con casillas; vacío = todas. Cuenta lo registrado dentro de esas horas (10:00 = 10:00 a 10:59)
  const okHora = min => !S.horas.length || S.horas.includes(Math.min(23, Math.floor(min / 60)));
  const pad2 = h => String(h).padStart(2, "0");
  const horasTxt = () => { const h = S.horas.slice().sort((a, b) => a - b), tramos = [];
    for (const x of h) { const t = tramos[tramos.length - 1]; if (t && t[1] === x - 1) t[1] = x; else tramos.push([x, x]); }
    const tt = tramos.map(([a, b]) => "de " + pad2(a) + ":00 a " + pad2(b) + ":59");
    return tt.length <= 1 ? tt.join("") : tt.slice(0, -1).join(", ") + " y " + tt[tt.length - 1]; };
  const okW = w => S.dows.length === 7 || S.dows.includes(w);
  const ventas = (mes = S.mes, a = S.d1, b = S.d2) => X.filas.filter(f => f.e !== 2 && f.vm === mes && f.vd >= a && f.vd <= b && okDia(f.vm, f.vd) && okHora(f.vmin) && okW(f.vw) && pasa(f.dim));
  const insts = (mes = S.mes, a = S.d1, b = S.d2) => X.filas.filter(f => f.e === 0 && f.im === mes && f.idd >= a && f.idd <= b && okDia(f.im, f.idd) && okHora(f.imin) && okW(f.iw) && pasa(f.dim));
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
    if (extra && extra.tip) x.title = extra.tip;
    if (extra && extra.barra) {  // barra partida en tramos [{w (0 a 1), cls}]: «van lento» y «en cero» del gap
      const br = c("div", "pn-gbar");
      for (const tr of extra.barra) if (tr.w > 0) { const s = c("span", tr.cls); s.style.width = (Math.min(1, tr.w) * 100).toFixed(1) + "%"; br.append(s); }
      x.replaceChildren(br); x.dataset.txt = String(v || "");
    }
    if (extra && extra.mesTg) {
      const mt = extra.mesTg;
      x.replaceChildren(); x.dataset.txt = String(v); x.classList.add("pn-mes-tg");
      const b = c("button", "pn-tg pn-tg-mes", mt.ab ? "−" : "+"); b.type = "button"; b.setAttribute("aria-expanded", String(mt.ab));
      b.setAttribute("aria-label", (mt.ab ? "Cerrar " : "Abrir los días de ") + v);
      x.append(b, c("span", null, String(v)));
      b.addEventListener("click", e => { e.stopPropagation(); S.mesAb = { ...S.mesAb, [mt.m]: !mt.ab }; pintar(); });
    }
    if (extra && extra.perTg) {
      const pt = extra.perTg;
      x.replaceChildren(); x.dataset.txt = String(v); x.classList.add("pn-mes-tg");
      const b = c("button", "pn-tg pn-tg-mes", pt.ab ? "−" : "+"); b.type = "button"; b.setAttribute("aria-expanded", String(pt.ab));
      b.setAttribute("aria-label", (pt.ab ? "Cerrar " : "Abrir los días de ") + v);
      x.append(b, c("span", null, String(v)));
      b.addEventListener("click", e => { e.stopPropagation(); S.perAb = { ...(S.perAb || {}), [pt.id]: !pt.ab }; pintar(); });
    }
    if (extra && extra.filTg) {  // fila que abre y cierra su propio desglose, igual que un mes abre sus días
      const ft = extra.filTg;
      x.replaceChildren(); x.dataset.txt = String(v); x.classList.add("pn-mes-tg");
      const b = c("button", "pn-tg pn-tg-mes", ft.ab ? "−" : "+"); b.type = "button"; b.setAttribute("aria-expanded", String(ft.ab));
      b.setAttribute("aria-label", (ft.ab ? "Cerrar el desglose de " : "Abrir el desglose de ") + v);
      x.append(b, c("span", null, String(v)));
      b.addEventListener("click", e => { e.stopPropagation(); S.filAb = { ...(S.filAb || {}), [ft.id]: !ft.ab }; pintar(); });
    }
    if (extra && extra.clic) {  // etiqueta que abre su propio detalle debajo de la tabla
      x.classList.add("pn-sel"); x.title = extra.tip || "Ver el detalle de esta fila";
      x.addEventListener("click", extra.clic);
    }
    if (extra && extra.sel) {  // fila que se puede elegir: filtra el detalle de abajo (otra vez, o Total, la suelta)
      const sl = extra.sel; x.classList.add("pn-sel"); x.title = sl.id ? "Ver solo " + sl.id + " en el detalle" : "Ver todo en el detalle";
      x.addEventListener("click", () => { S.selT = !sl.id || (S.selT && S.selT.id === sl.id && S.selT.pag === S.pag) ? null : { pag: S.pag, id: sl.id, path: sl.path }; pintar(); });
    }
    if (extra && extra.nodo) {
      const nd = extra.nodo;
      x.replaceChildren(); x.style.paddingLeft = (8 + nd.nivel * 18) + "px"; x.dataset.txt = "   ".repeat(nd.nivel) + v;
      if (nd.hijos) {
        const b = c("button", "pn-tg", nd.ab ? "▾" : "▸"); b.type = "button"; b.setAttribute("aria-expanded", String(nd.ab));
        b.setAttribute("aria-label", (nd.ab ? "Cerrar " : "Abrir ") + v); x.append(b); x.classList.add("pn-nodo");
        if (extra.sel) b.addEventListener("click", e => { e.stopPropagation(); alternar(nd.id); });
        else x.addEventListener("click", () => alternar(nd.id));
      } else x.append(c("span", "pn-tg-vacio"));
      x.append(c("span", null, String(v)));
    }
    return x;
  }
  function tabla(clase, cabeceras, filas) {
    const t = c("table", "pn-mx " + clase);
    if (cabeceras[0] && cabeceras[0][0]) cabeceras[0][0] = { ...cabeceras[0][0], cls: ((cabeceras[0][0].cls || "") + " fija").trim() };
    const th = c("thead");
    for (const fila of cabeceras) { const tr = c("tr"); for (const h of fila) tr.append(celda("th", h.t, h.cls, h)); th.append(tr); }
    const tb = c("tbody");
    for (const fila of filas) {
      const tr = c("tr", fila.cls);
      fila.celdas.forEach(x => tr.append(celda("td", x.t, x.cls, x)));
      tb.append(tr);
    }
    t.append(th, tb);
    if (!/\bsin-orden\b/.test(clase)) ordenable(t, S.pag + "|" + clase + "|" + (cabeceras[0] && cabeceras[0][0] ? cabeceras[0][0].t : ""));
    return t;
  }
  // ---- ordenar con clic en el encabezado: mayor a menor, otro clic de menor a mayor. Con árbol (canal ▸ jefe, departamento ▸
  // provincia), cada nivel se ordena dentro de su padre; el Total queda al final. El orden elegido se mantiene al repintar.
  const ORD = new Map();
  function valorOrden(td) {
    if (!td) return null;
    const s = String(td.dataset.txt !== undefined ? td.dataset.txt : td.textContent).trim().replace(/−/g, "-");
    if (!s || s === "·" || s === "—" || s === "-") return null;
    if (/\d/.test(s)) { const n = parseFloat(s.replace(/[^0-9.\-]/g, "")); if (!isNaN(n)) return s.includes("▼") ? -Math.abs(n) : n; }
    return s.toLowerCase();
  }
  function aplicarOrden(t, col, dir) {
    const tb = t.tBodies[0]; if (!tb) return;
    const filas = [...tb.rows], fijas = filas.filter(tr => tr.classList.contains("total"));
    const nivel = tr => { const m = tr.className.match(/\bn(\d)\b/); return m ? +m[1] : 0; };
    const raizO = { hijos: [] }, pila = [raizO];
    for (const tr of filas) {
      if (fijas.includes(tr)) continue;
      const nv = Math.min(nivel(tr), pila.length - 1), nd = { tr, hijos: [] };
      pila[nv].hijos.push(nd); pila[nv + 1] = nd; pila.length = nv + 2;
    }
    const cmp = (a, b) => {
      const x = valorOrden(a.tr.cells[col]), y = valorOrden(b.tr.cells[col]);
      if (x === null && y === null) return 0; if (x === null) return 1; if (y === null) return -1;
      const r = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
      return dir === "asc" ? r : -r;
    };
    const salida = [];
    const rec = nd => { nd.hijos.sort(cmp); for (const h of nd.hijos) { salida.push(h.tr); rec(h); } };
    rec(raizO);
    tb.append(...salida, ...fijas);
  }
  function ordenable(t, clave) {
    const grid = [], cols = new Map();
    [...t.tHead.rows].forEach((tr, r) => {
      let col = 0; grid[r] = grid[r] || [];
      for (const th of tr.cells) {
        while (grid[r][col]) col++;
        const cs = th.colSpan || 1, rs = th.rowSpan || 1;
        for (let i = 0; i < rs; i++) { grid[r + i] = grid[r + i] || []; for (let j = 0; j < cs; j++) grid[r + i][col + j] = th; }
        if (cs === 1) cols.set(th, col);
        col += cs;
      }
    });
    const marcar = () => { const o = ORD.get(clave); for (const [th, col] of cols) { th.classList.toggle("asc", !!o && o.col === col && o.dir === "asc"); th.classList.toggle("desc", !!o && o.col === col && o.dir === "desc"); } };
    for (const [th, col] of cols) {
      th.classList.add("pn-ord"); th.title = "Ordenar por esta columna";
      th.addEventListener("click", () => {
        const o = ORD.get(clave), dir = o && o.col === col && o.dir === "desc" ? "asc" : "desc";
        ORD.set(clave, { col, dir }); aplicarOrden(t, col, dir); marcar();
      });
    }
    const o = ORD.get(clave);
    if (o) { aplicarOrden(t, o.col, o.dir); marcar(); }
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
      const avisar = t => { msg.textContent = t; setTimeout(() => { msg.textContent = ""; }, 3500); };
      const bi = c("button", "pn-copiar", "Copiar imagen"); bi.type = "button"; bi.title = "Foto del cuadro para enviar por WhatsApp";
      bi.addEventListener("click", () => { compartirImagen(tablas[0], titulo, nota).then(avisar).catch(() => avisar("No se pudo generar la imagen")); });
      const bt = c("button", "pn-copiar pn-texto", "Texto"); bt.type = "button"; bt.title = "Copiar como texto para Excel";
      bt.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(tablas.map(aTexto).join("\n\n")); avisar("Texto copiado: pégalo en Excel"); } catch (e) { avisar("No se pudo copiar"); }
      });
      h.append(msg, bi, bt);
    }
    s.append(h);
    if (nota) s.append(c("p", "pn-nota", nota));
    for (const x of [].concat(cuerpo)) {
      if (!x) continue;
      if (x.tagName === "TABLE") { const w = c("div", "pn-scroll"); w.append(x); s.append(w); } else s.append(x);
    }
    return s;
  }
  // ---- foto del cuadro (PNG) para WhatsApp: se dibuja celda por celda con sus colores reales
  function resumenFiltros() {
    const p = [S.pag === "pulso" && S.fechaPulso ? "Fecha " + S.fechaPulso.slice(8, 10) + "." + S.fechaPulso.slice(5, 7) : S.meses.map(nombreMes).join(", ")];
    if (S.diasSel.length) p.push(S.diasSel.length <= 6 ? S.diasSel.map(k => k.slice(8, 10) + "." + k.slice(5, 7)).join(" ") : S.diasSel.length + " días");
    if (S.dows.length < 7) p.push(S.dows.map(w => DS[w]).join(" "));
    if (S.horas.length) p.push(horasTxt());
    if (S.red.length === 1) p.push(S.red[0]);
    for (const v of [S.canal, S.jefe, S.sup, S.vend]) if (v.length) p.push(v.length <= 3 ? v.join(", ") : v.length + " seleccionados");
    return p.join(" · ");
  }
  function dibujarTabla(t, titulo, nota) {
    const sc = t.parentElement, sl = sc.scrollLeft, st = sc.scrollTop;
    sc.scrollLeft = 0; sc.scrollTop = 0;
    const base = t.getBoundingClientRect(), W = Math.ceil(base.width), Ht = Math.ceil(base.height);
    const PAD = 24, CAB = 58 + (nota ? 18 : 0), PIE = 34, ESC = 2, ancho = Math.max(W + PAD * 2, 560);
    const cv = document.createElement("canvas");
    cv.width = ancho * ESC; cv.height = (Ht + CAB + PIE + PAD) * ESC;
    const g = cv.getContext("2d"); g.scale(ESC, ESC);
    g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, ancho, Ht + CAB + PIE + PAD);
    g.fillStyle = "#F8C32C"; g.fillRect(0, 0, 6, Ht + CAB + PIE + PAD);
    g.textBaseline = "alphabetic"; g.textAlign = "left";
    g.fillStyle = "#1F1C4D"; g.font = "800 18px Barlow, sans-serif"; g.fillText(titulo, PAD, PAD + 14);
    g.fillStyle = "#6E6B92"; g.font = "600 12px Barlow, sans-serif"; g.fillText(resumenFiltros(), PAD, PAD + 32);
    if (nota) { g.fillStyle = "#8A87AA"; g.font = "500 11px Barlow, sans-serif"; g.fillText(nota.length > 190 ? nota.slice(0, 187) + "…" : nota, PAD, PAD + 50, ancho - PAD * 2); }
    const oy = CAB;
    for (const cel of t.querySelectorAll("th, td")) {
      const r = cel.getBoundingClientRect(), x = r.left - base.left + PAD, y = r.top - base.top + oy, cs = getComputedStyle(cel);
      let bg = cs.backgroundColor;
      if (!bg || bg === "transparent" || bg === "rgba(0, 0, 0, 0)") bg = "#FFFFFF";
      g.fillStyle = bg; g.fillRect(x, y, r.width + 0.5, r.height + 0.5);
      if (cel.tagName === "TD") { g.fillStyle = "#EFEEF6"; g.fillRect(x, y + r.height - 1, r.width, 1); }
      const nodo = cel.dataset.txt !== undefined;
      const txt = (nodo ? cel.dataset.txt : cel.textContent).trim();
      if (!txt) continue;
      g.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
      g.fillStyle = cs.color; g.textBaseline = "middle";
      const pl = parseFloat(cs.paddingLeft) + (nodo ? 24 : 0), pr = parseFloat(cs.paddingRight), cy = y + r.height / 2 + 0.5;
      if (cs.textAlign === "center") { g.textAlign = "center"; g.fillText(txt, x + r.width / 2, cy, Math.max(10, r.width - 4)); }
      else if (cs.textAlign === "right") { g.textAlign = "right"; g.fillText(txt, x + r.width - pr, cy, Math.max(10, r.width - pl - pr)); }
      else { g.textAlign = "left"; g.fillText(txt, x + pl, cy, Math.max(10, r.width - pl - pr)); }
    }
    g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = "#8A87AA"; g.font = "600 11px Barlow, sans-serif";
    g.fillText("AlcanZAAZ · Tablero de venta · Ventas al " + ddmm(mk(X.cv.y, X.cv.m), X.cv.d) + " " + hhmm(X.cv) + " · Instaladas al " + ddmm(mk(X.ci.y, X.ci.m), X.ci.d) + " " + hhmm(X.ci),
      PAD, oy + Ht + 22);
    sc.scrollLeft = sl; sc.scrollTop = st;
    return new Promise((ok, mal) => cv.toBlob(b => b ? ok(b) : mal(new Error("sin imagen")), "image/png"));
  }
  async function compartirImagen(t, titulo, nota) {
    const nombre = (titulo.replace(/[^\wÁÉÍÓÚáéíóúÑñ ]+/g, " ").replace(/\s+/g, " ").trim() || "cuadro") + ".png";
    const tactil = window.matchMedia && matchMedia("(pointer: coarse)").matches;
    if (!tactil && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
      try {  // la promesa va dentro del ClipboardItem para no perder el clic (Safari)
        await navigator.clipboard.write([new ClipboardItem({ "image/png": dibujarTabla(t, titulo, nota) })]);
        return "Imagen copiada: pégala en WhatsApp con Ctrl+V";
      } catch (e) { console.error("imagen al portapapeles:", e); }
    }
    const blob = await dibujarTabla(t, titulo, nota);
    const archivo = new File([blob], nombre, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
      try { await navigator.share({ files: [archivo], title: titulo }); return "Lista para enviar"; } catch (e) { if (e && e.name === "AbortError") return ""; }
    }
    const a = c("a"); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    return "Imagen descargada: adjúntala en WhatsApp";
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
  let _vig = null;
  function vigentes() {  // padrón con cuota + quienes tuvieron venta o instalación en el mes en curso
    if (_vig) return _vig;
    const sups = new Set(), vends = new Set();
    for (const u of X.B.unidades) if (u.sup) { sups.add(u.canal + "|" + u.sup); if (u.n) vends.add(u.canal + "|" + u.n); }
    // Campo y Verticales: supervisor vigente solo si está en el Excel de cuotas (Luis, 21.12.2026). La venta del mes de un ex
    // vendedor llega con el supervisor de su historia (Joseluis Quispe) y no debe revivir esa línea; suma en su jefe y su canal.
    const soloPadron = c => c === "Campo" || c === "Verticales";
    const suma = f => { if (!soloPadron(f.dim.canal)) sups.add(f.dim.canal + "|" + f.dim.sup); vends.add(f.dim.canal + "|" + f.dim.n); };
    for (const f of X.filas) if (f.vm === X.B.mes || f.im === X.B.mes) suma(f);
    for (const f of X.pre) if (f.vm === X.B.mes) suma(f);
    _vig = { sups, vends };
    return _vig;
  }
  function jerarquia(listas, linea, peso, U) {
    const niveles = esJer() ? NIVELES.slice(NIVELES.indexOf(S.seg)) : [S.seg];
    const nombres = Object.keys(listas), vacio = () => Object.fromEntries(nombres.map(x => [x, []]));
    const out = [];
    const rec = (sub, path, k) => {
      const lv = niveles[k], grupos = new Map();
      for (const n of nombres) for (const f of sub[n]) { const key = llave(f, lv); if (!grupos.has(key)) grupos.set(key, vacio()); grupos.get(key)[n].push(f); }
      for (const u of U || []) { if (!cumple(u, path)) continue; const key = llaveU(u, lv); if (key && !grupos.has(key)) grupos.set(key, vacio()); }
      let items = [...grupos].map(([key, sb]) => ({ key, sb, p: [...path, [lv, key]] }));
      // la venta que un supervisor registra a su nombre no abre una línea de vendedor (Luis, 17.12.2026): llega sin nombre y
      // suma en su propio equipo, su jefe y su canal. Por eso el equipo puede dar más que la suma de sus vendedores.
      if (lv === "vend") items = items.filter(it => it.key);
      // en el mes en curso, supervisores y vendedores que ya no están (sin padrón ni movimiento este mes) no se muestran;
      // su venta pasada sigue sumando en su jefe y su canal
      if ((lv === "sup" || lv === "vend") && (S.pag === "pulso" || S.mes === X.B.mes)) {
        const vig = vigentes();
        items = items.filter(it => {
          const c = it.p.find(x => x[0] === "canal"), cn = c ? c[1] : null;
          return lv === "sup" ? vig.sups.has((cn || "") + "|" + it.key) || (!cn && [...vig.sups].some(s => s.endsWith("|" + it.key)))
                              : vig.vends.has((cn || "") + "|" + it.key) || (!cn && [...vig.vends].some(s => s.endsWith("|" + it.key)));
        });
      }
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

  // series ocultas con clic en la leyenda (Luis, 10.12): se recuerdan por nombre mientras dure la sesión; la escala se ajusta
  const OCULTAS = new Set();
  function lineas(todas, etiquetas, alto = 210, op = {}) {
    const caja = c("div", "pn-grafico");
    const dibujar = () => {
      const vis = todas.filter(s => !OCULTAS.has(s.nombre));
      const g = lineasSvg(vis, etiquetas, alto, op);
      const ley = c("div", "pn-ley pn-ley-tg");
      for (const s of todas) {
        if (s.cola) continue;   // el tramo punteado es la misma serie: no repite su nombre en la leyenda
        const off = OCULTAS.has(s.nombre), i = c("i"); i.style.background = s.color;
        const sp = c("button", off ? "off" : ""); sp.type = "button"; sp.title = off ? "Mostrar" : "Ocultar";
        sp.append(i, document.createTextNode(s.nombre));
        sp.addEventListener("click", () => { if (off) OCULTAS.delete(s.nombre); else OCULTAS.add(s.nombre); dibujar(); });
        ley.append(sp);
      }
      caja.replaceChildren(ley, g);
    };
    dibujar();
    return caja;
  }
  // dónde se prueba poner cada número: primero lo más pegado al punto, arriba o abajo, y recién si está ocupado
  // se corre de lado o se aleja. Antes solo probaba hacia arriba en saltos grandes y los números quedaban lejos de su línea.
  const INTENTOS = (() => {
    const l = [];
    for (let k = 0; k <= 5; k++) for (const dx of [0, -11, 11]) { l.push([dx, -8 - k * 9]); l.push([dx, 12 + k * 9]); }
    return l.sort((a, b) => (Math.abs(a[1]) + Math.abs(a[0]) * 0.9) - (Math.abs(b[1]) + Math.abs(b[0]) * 0.9));
  })();
  function lineasSvg(series, etiquetas, alto, op) {
    const dos = etiquetas.some(e => String(e).includes("\n"));  // rótulo en dos líneas (semana: inicio y fin)
    const W = Math.max(1100, etiquetas.length * (op.px || 34)), H = alto + 14 + (dos ? 13 : 0), P = { l: dos ? 36 : 22, r: op.ref ? 44 : dos ? 36 : 22, t: 30, b: dos ? 39 : 26 };
    const max = op.max || Math.max(1, ...series.flatMap(s => s.vals.filter(v => v !== null)), op.ref ? op.ref.v : 0);
    const x = i => P.l + (etiquetas.length === 1 ? (W - P.l - P.r) / 2 : i * (W - P.l - P.r) / (etiquetas.length - 1));
    const mn = op.min || 0;
    const y = v => H - P.b - Math.max(0, v - mn) / (max - mn || 1) * (H - P.t - P.b);
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, class: "pn-linea", role: "img" });
    if (W > 1500) { svg.style.width = W + "px"; svg.style.maxWidth = "none"; }  // ancho real: se desplaza de lado en vez de encogerse
    svg.append(sv("line", { x1: P.l, x2: W - P.r, y1: H - P.b, y2: H - P.b, stroke: "#DAD9E8" }));
    if (mn) { const t = sv("text", { x: P.l + 2, y: H - P.b - 4, class: "pn-lx" }); t.setAttribute("text-anchor", "start"); t.textContent = "desde " + (op.fmt ? op.fmt(mn) : mn); svg.append(t); }
    const fmt = v => op.fmt ? op.fmt(v) : n0(Math.round(v));
    // curva monótona (Steffen): pasa por cada punto sin pasarse por arriba ni por abajo
    const suave = pts => {
      if (!pts.length) return "";
      let d = "M" + pts[0][0].toFixed(1) + "," + pts[0][1].toFixed(1);
      if (pts.length === 1) return d;
      const n = pts.length, h = [], dd = [], m = [];
      for (let i = 0; i < n - 1; i++) { h.push(pts[i + 1][0] - pts[i][0]); dd.push((pts[i + 1][1] - pts[i][1]) / h[i]); }
      m[0] = dd[0]; m[n - 1] = dd[n - 2];
      for (let i = 1; i < n - 1; i++) {
        const p = (dd[i - 1] * h[i] + dd[i] * h[i - 1]) / (h[i - 1] + h[i]);
        m[i] = (Math.sign(dd[i - 1]) + Math.sign(dd[i])) * Math.min(Math.abs(dd[i - 1]), Math.abs(dd[i]), 0.5 * Math.abs(p));
      }
      if (n > 2) { m[0] = Math.sign(dd[0]) === Math.sign(m[1]) ? Math.min(Math.abs(dd[0]), Math.abs(m[1])) * Math.sign(dd[0]) : 0;
        m[n - 1] = Math.sign(dd[n - 2]) === Math.sign(m[n - 2]) ? Math.min(Math.abs(dd[n - 2]), Math.abs(m[n - 2])) * Math.sign(dd[n - 2]) : 0; }
      for (let i = 0; i < n - 1; i++) {
        const t = h[i] / 3;
        d += " C" + (pts[i][0] + t).toFixed(1) + "," + (pts[i][1] + m[i] * t).toFixed(1) + " " + (pts[i + 1][0] - t).toFixed(1) + "," +
             (pts[i + 1][1] - m[i + 1] * t).toFixed(1) + " " + pts[i + 1][0].toFixed(1) + "," + pts[i + 1][1].toFixed(1);
      }
      return d;
    };
    const rotulos = [];
    series.forEach((s, si) => {
      const tramos = []; let cur = [];
      s.vals.forEach((v, i) => { if (v === null) { if (op.cortar && cur.length) { tramos.push(cur); cur = []; } return; } cur.push([x(i), y(v)]); });  // la línea sigue entera por encima de los periodos sin dato
      if (cur.length) tramos.push(cur);
      if (!tramos.length) return;
      svg.append(sv("path", { d: tramos.map(suave).join(" "), fill: "none", stroke: s.color, "stroke-width": s.ancho || 2, "stroke-dasharray": s.guiones || "", "stroke-linecap": "round" }));
      s.vals.forEach((v, i) => {
        if (v === null || (s.desde !== undefined && i < s.desde)) return;
        const pt = sv("circle", { cx: x(i), cy: y(v), r: s.rotular ? 3.6 : 2.6, fill: s.color, stroke: "#fff", "stroke-width": 1.2 });
        const ti = sv("title", {}); ti.textContent = (op.nombres ? op.nombres[i] : etiquetas[i]) + " · " + s.nombre + ": " + fmt(v); pt.append(ti);
        svg.append(pt);
        if (op.sinNumeros) return;
        if (!s.rotular && Math.round(v) === 0) return;  // ceros de las series de referencia: sin número
        rotulos.push({ i, py: y(v), txt: fmt(v), color: s.rotular ? "#1F1C4D" : s.color, fuerte: !!s.rotular });
      });
    });
    // números sin encimarse: cada uno prueba arriba de su punto, más arriba o abajo, hasta encontrar un lugar libre
    const puestos = [], choca = q => puestos.some(p => q.x1 < p.x2 && p.x1 < q.x2 && q.y1 < p.y2 && p.y1 < q.y2);
    rotulos.sort((p, q) => (q.fuerte - p.fuerte) || p.i - q.i || p.py - q.py);
    for (const r of rotulos) {
      const w = r.txt.length * (r.fuerte ? 7.2 : 6.4) + 4, cx0 = x(r.i);
      let elegido = null;
      for (const [dx, dy] of INTENTOS) {
        if (Math.abs(dy) > (r.fuerte ? 30 : 17) || (!r.fuerte && dx)) continue;  // lejos del punto parece un número suelto (Luis, 22.12)
        const tx = cx0 + dx, ty = Math.max(P.t - 14, r.py + dy);
        if (ty > H - P.b - 4) continue;   // nunca por debajo del eje: ahí chocaría con los días
        const q = { x1: tx - w / 2, x2: tx + w / 2, y1: ty - 10, y2: ty + 3, tx, ty };
        if (!choca(q)) { elegido = q; break; }
      }
      if (!elegido) continue;  // sin lugar: queda en el detalle al pasar el cursor
      puestos.push(elegido);
      const cx = elegido.tx;
      const t = sv("text", { x: cx, y: elegido.ty, class: "pn-lv" + (r.fuerte ? "" : " ref") });
      t.style.fill = r.color; t.textContent = r.txt; svg.append(t);
    }
    if (op.ref) {
      svg.append(sv("line", { x1: P.l, x2: W - P.r, y1: y(op.ref.v), y2: y(op.ref.v), stroke: "#1E9E5A", "stroke-width": 1.4, "stroke-dasharray": "6 4" }));
      const t = sv("text", { x: W - P.r + 4, y: y(op.ref.v) + 4, class: "pn-ref" }); t.textContent = op.ref.txt; svg.append(t);
    }
    etiquetas.forEach((e, i) => { if (op.paso && i % op.paso && i !== etiquetas.length - 1) return;
      const partes = String(e).split("\n");
      partes.forEach((txt, j) => { const t = sv("text", { x: x(i), y: H - 8 - (partes.length - 1 - j) * 13, class: "pn-lx" }); t.textContent = txt; svg.append(t); }); });
    const sc = c("div", "pn-scroll"); sc.append(svg);
    if (W > 1400) requestAnimationFrame(() => { sc.scrollLeft = sc.scrollWidth; });  // lo más reciente a la vista
    return sc;
  }

  // ---------------------------------------------------------------- por dónde viene el gap (Luis, 20.12.2026)
  // Cinco cuadros en Meta para leer rápido de dónde sale la diferencia contra la cuota: cómo venimos mes a mes, cuántos
  // códigos están en cero, cómo responden los deciles del mes anterior, cuánto del gap es gente sin instalar y cuánto es
  // productividad, y en qué distritos se mueve. Todo sigue los filtros de arriba.

  // ventana igual para todos los meses: del día 1 del filtro al mismo día calendario, y en el último día hasta la misma
  // hora del corte (regla de Luis del 09.12: se compara por día calendario, sin excluir domingos ni feriados)
  function ventanaMes(esV, esP) {
    const A = altura(esV, esP);
    const tope = Math.min(S.d2, A.dia), lim = S.d2 < A.dia ? 1440 : A.lim;
    return { tope, lim, dentro: (d, min) => d >= S.d1 && d <= tope && (d < tope || min <= lim) };
  }
  const mesesPanel = lista => lista.filter(m => S.meses.includes(m));
  const nomMes = m => MESL[parte(m)[1]];
  // los cuadros nuevos siempre abren por canal › jefe › supervisor, aunque arriba se esté viendo por distrito o plan
  function conJerarquia(listas, linea, peso) {
    const seg = S.seg;
    if (!esJer()) S.seg = "canal";
    try { return jerarquia(listas, linea, peso, []); } finally { S.seg = seg; }
  }

  // un registro por código (vendedor) con su cuota, su objetivo a la fecha, sus ventas y sus instaladas del periodo
  function codigosPeriodo(mes, U, V, I, ult, conCuota, msRef) {
    const m = new Map(), porCuota = {};
    // objetivo e instaladas al cierre del último día cerrado, como Avance y proyección (Luis, 27.12.2026: que todo converse);
    // las ventas (Quién no arranca, deciles) siguen contando el día en curso
    const enMes = !!X.ci && mk(X.ci.y, X.ci.m) === mes, A = alturaMes(mes, X.ci, enMes);
    const de = d => { const k = [d.canal, d.jefe, d.sup, d.n || ""].join("|");
      if (!m.has(k)) m.set(k, { dim: d, cuota: 0, obj: 0, v: 0, i: 0, conCuota: false, ih: msRef.map(() => 0) }); return m.get(k); };
    for (const u of U) {
      const x = de({ n: u.n || "", canal: u.canal, jefe: u.jefe, sup: u.sup });
      x.cuota += u.cuota; x.conCuota = true; if (u.tc) x.tc = u.tc; if (u.ing) x.ing = u.ing;
      if (porCuota[u.canal] === undefined) porCuota[u.canal] = conCuota ? objHasta([{ canal: u.canal, cuota: 1 }], "inst", null, mes, A.d1, A.dia, X.ci, A.recorte) : 0;
    }
    for (const f of V) de(f.dim).v++;
    for (const f of I) if (!enMes || f.idd <= A.dia) de(f.dim).i++;
    const wi = ventanaMes(false);   // instaladas de los meses de referencia, en el mismo tramo de días
    for (const f of X.filas) {
      if (f.e !== 0 || !f.im) continue;
      const j = msRef.indexOf(f.im);
      if (j < 0 || !wi.dentro(f.idd, f.imin) || !okDia(f.im, f.idd) || !okHora(f.imin) || !okW(f.iw) || !pasa(f.dim)) continue;
      de(f.dim).ih[j]++;
    }
    const agencias = new Set();   // supervisores con cuota sin nombre de vendedor: la unidad de cuota es la agencia entera
    for (const u of U) if (!u.n) agencias.add([u.canal, u.jefe, u.sup].join("|"));
    for (const x of m.values()) { x.obj = x.cuota * (porCuota[x.dim.canal] || 0); x.ag = agencias.has([x.dim.canal, x.dim.jefe, x.dim.sup].join("|")); }
    return [...m.values()];
  }

  // 1 · cómo venimos mes a mes: la venta del mismo tramo de días en cada mes, y debajo qué parte ya se instaló y
  // cuántas preventas se rechazan
  function graficasMes(mes) {
    const ms = mesesPanel(X.B.meses_venta).filter(m => m <= mes);
    if (ms.length < 2) return null;
    const wv = ventanaMes(true), wi = ventanaMes(false), wp = X.cp ? ventanaMes(false, true) : null;
    const vMes = m => X.filas.filter(f => f.e !== 2 && f.vm === m && wv.dentro(f.vd, f.vmin) && okDia(f.vm, f.vd) && okHora(f.vmin) && okW(f.vw) && pasa(f.dim));
    const iMes = m => !instOk(m) ? null : X.filas.filter(f => f.e === 0 && f.im === m && wi.dentro(f.idd, f.imin) && okDia(f.im, f.idd) && okHora(f.imin) && okW(f.iw) && pasa(f.dim)).length;
    const pMes = m => !wp ? [] : X.pre.filter(f => f.vm === m && wp.dentro(f.vd, f.vmin) && okDia(f.vm, f.vd) && okHora(f.vmin) && okW(f.vw) && pasa(f.dim));
    const vs = ms.map(vMes), ps = ms.map(pMes), is = ms.map(iMes);
    const etq = ms.map(m => MESC[parte(m)[1]]);
    const tasa = (l, fn) => l.length >= 20 ? Math.round(l.filter(fn).length / l.length * 100) : null;
    const nv = vs.map(l => l.length), piso = Math.max(0, Math.floor(Math.min(...nv) * 0.85 / 50) * 50);   // la línea se ve plana si el eje arranca en cero
    const g1 = lineas([{ nombre: "Ventas", color: "#443F8F", rotular: true, vals: nv }], etq, 180, { px: 88, min: piso });
    const g2 = lineas([{ nombre: "Instaladas por cada 100 ventas", color: "#443F8F", vals: is.map((v, j) => v === null || !vs[j].length ? null : Math.round(v / vs[j].length * 100)) },
                       { nombre: "Preventas rechazadas", color: "#C0392B", vals: ps.map(l => tasa(l, f => f.ev === 3)) }],
                      etq, 180, { px: 88, fmt: v => v + "%" });
    const caja = c("div");
    caja.append(c("p", "pn-sub", "Ventas del " + S.d1 + " al " + wv.tope + " de cada mes"), g1,
                c("p", "pn-sub", "Instaladas por cada 100 ventas del mismo tramo · y qué parte de las preventas se rechaza"), g2);
    return tarjeta("Cómo venimos mes a mes", caja,
      "El mismo tramo de días en todos los meses, hasta la misma hora del corte. Las instaladas son las del tramo, vengan de la venta de ese mes o de antes; "
      + "las del mes en curso todavía están en camino, por eso el último punto sale más bajo. El rechazo se mide sobre las preventas registradas en el mismo tramo, con 20 preventas o más.");
  }

  // 2 · hasta cuántas ventas llega cada equipo: el detalle de 0 a 10 y el acumulado (Luis, 27.12.2026: "hasta 10, y el acumulado también")
  const TRAMOS_V = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const ACUM_V = [3, 4, 5, 6, 7, 8, 9, 10];
  function tablaCeros(cods0, mes) {
    const cods = cods0.filter(x => x.dim.n && (x.conCuota || x.v > 0));   // quien solo tiene una instalada vieja no es un código en cero del mes
    if (!cods.length) return null;
    const hasta = (l, k) => l.filter(x => x.v <= k).length;
    const tope = TRAMOS_V[TRAMOS_V.length - 1];
    // el color solo avisa de un problema: no hay verde, porque no llegar a 3 ventas nunca es un logro. Con menos de
    // 5 vendedores el porcentaje es casi azar (un solo código manda), así que va sin color. Del 6 en adelante va sin color:
    // con el mes a medias es normal que la mayoría esté debajo.
    const TOPES = { 3: [0.4, 0.25], 4: [0.5, 0.35], 5: [0.6, 0.45] };
    const MIN_PILL = 5;
    const pill = (p, k, n) => p === null || n < MIN_PILL || !TOPES[k] ? "" : p >= TOPES[k][0] ? "pill mal" : p >= TOPES[k][1] ? "pill medio" : "";
    const linea = (nom, l, cls) => { const n = l.length, r = k => n ? hasta(l, k) / n : null;
      return fila([{ t: nom, cls: "izq" }, { t: n0(n) },
        ...TRAMOS_V.map(k => { const q = l.filter(x => x.v === k).length; return { t: q ? n0(q) : "·", cls: k === 0 && q ? "mal" : q ? "" : "tenue" }; }),
        ...ACUM_V.map(k => ({ t: pc(r(k)), cls: pill(r(k), k, n) })),
        { t: n0(n - hasta(l, tope)), cls: "st" }, { t: n0(l.reduce((a, x) => a + x.v, 0)), cls: "st" }], cls); };
    // abrir por equipo, antigüedad o planilla / RxH (Luis, 27.12.2026), con el padrón comercial del mes
    const por = S.ceroPor || "equipo";
    const ANT = ["Ingresó este mes (M0)", "M1", "M2", "M3 a M5", "6 meses o más", "Sin dato en el padrón"];
    const [ay, am] = parte(mes);
    const antig = x => { if (!x.ing) return 5; const [y, m] = x.ing.split("-").map(Number); const k = (ay - y) * 12 + (am - m);
      return k <= 0 ? 0 : k === 1 ? 1 : k === 2 ? 2 : k <= 5 ? 3 : 4; };
    const grupoDe = por === "antig" ? x => ANT[antig(x)] : x => x.tc || "Sin dato en el padrón";
    const ordenG = por === "antig" ? ANT : ["Planilla", "RxH", "Sin dato en el padrón"];
    let filas;
    if (por === "equipo") filas = conJerarquia({ C: cods }, (k, sb) => linea(k, sb.C), sb => hasta(sb.C, 5));
    else {
      filas = [];
      const canales = [...new Set(cods.map(x => x.dim.canal))].sort((a, b) => X.B.orden_canales.indexOf(a) - X.B.orden_canales.indexOf(b));
      for (const cn of canales) {
        const l = cods.filter(x => x.dim.canal === cn), id = "cero-" + por + " › " + cn, ab = abierto(id), r = linea(cn, l, "");
        r.celdas[0] = { ...r.celdas[0], nodo: { id, nivel: 0, hijos: true, ab } }; r.cls = "n0" + (ab ? " abierta" : ""); filas.push(r);
        if (!ab) continue;
        for (const g of ordenG) { const sub = l.filter(x => grupoDe(x) === g); if (!sub.length) continue;
          const rg = linea(g, sub, "sub n1"); rg.celdas[0] = { ...rg.celdas[0], nodo: { id: id + " › " + g, nivel: 1, hijos: false, ab: false } }; filas.push(rg); }
      }
      for (const g of ordenG) { const sub = cods.filter(x => grupoDe(x) === g); if (sub.length) filas.push(linea("Todos · " + g, sub, "subtotal")); }
    }
    filas = filas.concat([linea("Total", cods, "total")]);
    const sel = c("div", "pn-barra-sel"), lab = c("label", null, "Abrir por");
    const dd = c("select");
    for (const [v, t] of [["equipo", "Canal › jefe › supervisor"], ["antig", "Antigüedad"], ["contrato", "Planilla o RxH"]]) { const o = c("option", null, t); o.value = v; if (v === por) o.selected = true; dd.append(o); }
    dd.addEventListener("change", () => { S.ceroPor = dd.value; pintar(); });
    lab.append(dd); sel.append(lab);
    const cab = [[{ t: por === "equipo" ? "Canal › jefe › supervisor" : por === "antig" ? "Canal › antigüedad" : "Canal › planilla o RxH", cls: "izq", rows: 2 }, { t: "Vendedores", rows: 2 },
      { t: "Vendedores con esta cantidad de ventas", span: TRAMOS_V.length }, { t: "Acumulado: llegan hasta…", span: ACUM_V.length + 1 }, { t: "Ventas", cls: "st", rows: 2 }],
      [...TRAMOS_V.map(k => ({ t: String(k) })), ...ACUM_V.map(k => ({ t: "Hasta " + k })), { t: (tope + 1) + " o más", cls: "st" }]];
    return tarjeta("Quién no arranca: hasta cuántas ventas llega cada vendedor", [sel, tabla("n" + (por === "equipo" ? "" : " sin-orden"), cab, filas)],
      "Ventas de " + nomMes(mes) + " en el tramo de días elegido. Entran los códigos con cuota y cualquiera que haya vendido en el mes. "
      + "«Hasta 3» es el porcentaje de los vendedores del equipo que llegó a 3 ventas o menos; hasta 3, 4 y 5 se pintan en rojo o ámbar solo cuando hay para preocuparse, y quedan sin color en equipos de menos de "
      + MIN_PILL + " vendedores, donde el porcentaje lo mueve una sola persona. Se ordena por los que más gente tienen hasta 5; con clic en cualquier encabezado se reordena. "
      + "La venta que un supervisor registra a su nombre no abre un código: por eso el total puede quedar unas pocas ventas por debajo de la ficha de arriba. "
      + "«Abrir por» antigüedad o planilla / RxH usa el padrón comercial del mes (cruzado por DNI): antigüedad = meses desde su fecha de ingreso; «Sin dato en el padrón» junta las agencias de CCI y los Dealer (no tienen padrón), Otros y quien vende sin estar en el padrón con cuota.");
  }

  // 3 · cómo vienen los deciles del mes pasado, un canal a la vez (Luis, 27.12.2026: "D1 a D10 abiertos, canal como filtro").
  // El decil sale de las ventas del mes anterior completo dentro del canal; ventas del mismo tramo de días en los dos meses.
  const GRUPOS_N = [["Los que más vendieron", "ok"], ["Los del medio", ""], ["Los que menos vendieron", "medio"], ["Sin venta", "tenue"]];
  const MIN_DEC = 10;
  function tablaDeciles(mes, cods) {
    const prevs = mesesPanel(X.B.meses_venta).filter(m => m < mes);
    const base = prevs[prevs.length - 1];
    if (!base) return null;
    const w = ventanaMes(true);
    const V = new Map();
    const tocar = f => { const k = f.dim.canal + "|" + f.dim.n;
      if (!V.has(k)) V.set(k, { canal: f.dim.canal, n: f.dim.n, dim: f.dim, vm: f.vm, base: 0, prev: 0, act: 0 });
      const v = V.get(k); if (f.vm > v.vm) { v.dim = f.dim; v.vm = f.vm; }
      return v; };
    for (const f of X.filas) {
      if (f.e === 2 || !f.dim.n || !pasa(f.dim) || (f.vm !== base && f.vm !== mes)) continue;
      const tramo = w.dentro(f.vd, f.vmin) && okDia(f.vm, f.vd) && okHora(f.vmin) && okW(f.vw);
      if (f.vm === base) { const v = tocar(f); v.base++; if (tramo) v.prev++; }
      else if (tramo) tocar(f).act++;
    }
    // el mismo equipo de hoy que Quién no arranca (con cuota o con venta en el mes): quien vendió en el mes base y ya no
    // está no entra, y quien tiene cuota sin vender entra en cero (Luis, 27.12.2026: que las tablas conversen)
    const hoy = new Map(cods.filter(x => x.dim.n && (x.conCuota || x.v > 0)).map(x => [x.dim.canal + "|" + x.dim.n, x]));
    for (const k of [...V.keys()]) if (!hoy.has(k)) V.delete(k);
    for (const [k, x] of hoy) if (!V.has(k)) V.set(k, { canal: x.dim.canal, n: x.dim.n, dim: x.dim, vm: "", base: 0, prev: 0, act: 0 });
    const canales = [...new Set([...V.values()].map(x => x.canal))]
      .filter(cn => [...V.values()].filter(x => x.canal === cn && x.base > 0).length >= MIN_DEC && cn !== "Otros")
      .sort((p, q) => X.B.orden_canales.indexOf(p) - X.B.orden_canales.indexOf(q));
    if (!canales.length) return null;
    const canal = canales.includes(S.decCanal) ? S.decCanal : canales.includes("Campo") ? "Campo" : canales[0];
    const todos = [...V.values()].filter(x => x.canal === canal);
    const con = todos.filter(x => x.base > 0).sort((p, q) => q.base - p.base || String(p.n).localeCompare(String(q.n)));
    con.forEach((x, i) => { x.dec = Math.floor(i * 10 / con.length); });
    for (const x of todos) if (x.base === 0) x.dec = 10;
    const mA = MESC[parte(mes)[1]], mB = MESC[parte(base)[1]];
    const sum = (l, k) => l.reduce((t, x) => t + x[k], 0);
    const d1 = v => v.toFixed(1);
    const linea = (nom, l, cls) => { const n = l.length || 1, pv = sum(l, "prev"), ac = sum(l, "act"), esSin = l.every(x => x.dec === 10);
      return fila([{ t: nom, cls: "izq" }, { t: n0(l.length) },
        { t: esSin ? "·" : d1(pv / n), cls: "tenue" }, { t: d1(ac / n), cls: "st" },
        pv >= 5 && !esSin ? vcel(varP(ac, pv)) : { t: "—" }, { t: n0(pv), cls: "tenue" }, { t: n0(ac) }], cls); };
    const filas = [];
    const nodo = (nom, l, id, nivel, hijos, extra) => {
      const ab = hijos && abierto(id), r = linea(nom, l, "");
      r.celdas[0] = { ...r.celdas[0], nodo: { id, nivel, hijos, ab } };
      r.cls = ((nivel ? "sub n" + nivel : "n0") + (ab ? " abierta" : "") + (extra ? " " + extra : "")).trim();
      filas.push(r); return ab; };
    const NIV = [x => x.dim.jefe || "Sin jefe", x => x.dim.sup || "Sin supervisor", x => x.n];
    const abrir = (l, id, nivel, k) => {
      const g = new Map();
      for (const x of l) { const key = NIV[k](x); if (!g.has(key)) g.set(key, []); g.get(key).push(x); }
      for (const [key, sub] of [...g].sort((p, q) => sum(q[1], "act") - sum(p[1], "act") || String(p[0]).localeCompare(String(q[0])))) {
        const id2 = id + " › " + key, hijos = k < NIV.length - 1;
        if (nodo(key, sub, id2, nivel, hijos)) abrir(sub, id2, nivel + 1, k + 1); }
    };
    for (let i = 0; i <= 10; i++) {
      const g = todos.filter(x => x.dec === i); if (!g.length) continue;
      const nom = i === 10 ? "Sin venta en " + nomMes(base) : "D" + (i + 1) + (i === 0 ? " · los que más vendieron" : i === 9 ? " · los que menos vendieron" : "");
      const id = "dec › " + canal + " › " + (i === 10 ? "sin" : "D" + (i + 1));
      if (nodo(nom, g, id, 0, true, i === 10 ? "tenue" : "")) abrir(g, id, 1, 0);
    }
    filas.push(linea("Total " + canal, todos, "total"));
    const tramo = S.d1 + " al " + w.tope;
    const cab = [[{ t: "Decil de " + nomMes(base) + " › jefe › supervisor › vendedor", cls: "izq", rows: 2 }, { t: "Vendedores", rows: 2 },
      { t: "Ventas por vendedor, del " + tramo, span: 3 }, { t: "Ventas del grupo", span: 2 }],
      [{ t: mB }, { t: mA, cls: "st" }, { t: "Var." }, { t: mB }, { t: mA }]];
    const vGr = l => { const pv = sum(l, "prev"); return pv >= 5 ? varP(sum(l, "act"), pv) : null; };
    const txtV = v => v === null ? "sin base" : (v >= 0 ? "venden " + Math.round(v * 100) + "% más" : "venden " + Math.abs(Math.round(v * 100)) + "% menos");
    const arriba = vGr(con.filter(x => x.dec <= 2)), abajo = vGr(con.filter(x => x.dec >= 7));
    const titulo = canal + ": los mejores de " + nomMes(base) + " (D1 a D3) " + txtV(arriba) + " que en " + nomMes(base) + " al mismo día; los de abajo (D8 a D10) " + txtV(abajo);
    const sel = c("div", "pn-barra-sel"), lab = c("label", null, "Canal");
    const dd = c("select");
    for (const cn of canales) { const o = c("option", null, cn); o.value = cn; if (cn === canal) o.selected = true; dd.append(o); }
    dd.addEventListener("change", () => { S.decCanal = dd.value; pintar(); });
    lab.append(dd); sel.append(lab);
    return tarjeta(titulo, [sel, tabla("n sin-orden", cab, filas)],
      "D1 es el 10% de los vendedores del canal que más vendió en " + nomMes(base) + " completo; D10, el 10% que menos. Se compara lo que cada grupo vende por vendedor "
      + "del " + tramo + " de " + nomMes(base) + " contra lo mismo en " + nomMes(mes) + ". Cada decil se abre por jefe, supervisor y vendedor. "
      + "Son los vendedores de hoy, los mismos de Quién no arranca (con cuota o con venta en " + nomMes(mes) + "): quien vendió en " + nomMes(base) + " y ya no está no entra. "
      + "Solo canales con " + MIN_DEC + " vendedores o más con venta en " + nomMes(base) + ".");
  }

  function tablaGrupos(mes) {
    const prevs = mesesPanel(X.B.meses_venta).filter(m => m < mes);
    const base = prevs[prevs.length - 1];
    if (!base) return null;
    const w = ventanaMes(true);
    const V = new Map();
    const tocar = f => { const k = f.dim.canal + "|" + f.dim.n;
      if (!V.has(k)) V.set(k, { dim: f.dim, base: 0, act: 0, prev: 0 });
      return V.get(k); };
    for (const f of X.filas) {
      if (f.e === 2 || !f.dim.n || !pasa(f.dim)) continue;
      if (f.vm === base) tocar(f).base++;                                   // el mes anterior completo: de ahí sale el grupo
      if (!w.dentro(f.vd, f.vmin) || !okDia(f.vm, f.vd) || !okHora(f.vmin) || !okW(f.vw)) continue;
      if (f.vm === mes) tocar(f).act++; else if (f.vm === base) tocar(f).prev++;
    }
    if (!V.size) return null;
    // el grupo se arma dentro de cada canal: no se comparan canales entre sí
    const porCanal = new Map();
    for (const v of V.values()) { if (!porCanal.has(v.dim.canal)) porCanal.set(v.dim.canal, []); porCanal.get(v.dim.canal).push(v); }
    for (const l of porCanal.values()) {
      const con = l.filter(x => x.base > 0).sort((a, b) => b.base - a.base || String(a.dim.n).localeCompare(String(b.dim.n)));
      con.forEach((x, i) => { x.g = Math.min(2, Math.floor(i * 3 / con.length)); });
      for (const x of l) if (x.base === 0) x.g = 3;
    }
    const cods = [...V.values()];
    const linea = (nom, l, cls) => {
      const cel = [];
      for (let g = 0; g < 4; g++) {
        const sub = l.filter(x => x.g === g), a = sub.reduce((t, x) => t + x.act, 0), p = sub.reduce((t, x) => t + x.prev, 0);
        cel.push({ t: sub.length ? n0(sub.length) : "·", cls: "tenue" }, { t: a ? n0(a) : "·", cls: g === 0 ? "st" : "" });
        if (g < 3) cel.push(p >= 5 ? vcel(varP(a, p)) : { t: "—" });
      }
      const ta = l.reduce((t, x) => t + x.act, 0), tp = l.reduce((t, x) => t + x.prev, 0);
      return fila([{ t: nom, cls: "izq" }, ...cel, { t: n0(ta), cls: "st" }, tp >= 5 ? vcel(varP(ta, tp)) : { t: "—" }], cls);
    };
    const filas = conJerarquia({ C: cods }, (k, sb) => linea(k, sb.C), sb => sb.C.reduce((t, x) => t + x.act, 0))
      .concat([linea("Total", cods, "total")]);
    const mAct = MESC[parte(mes)[1]], mBase = MESC[parte(base)[1]].toLowerCase();
    const cab = [[{ t: "Canal › jefe › supervisor", cls: "izq", rows: 2 },
      ...GRUPOS_N.map(([g], i) => ({ t: i === 3 ? "Sin venta en " + nomMes(base) : g + " en " + nomMes(base), span: i === 3 ? 2 : 3 })),
      { t: "Total", span: 2 }],
      [...GRUPOS_N.flatMap(([, ], i) => i === 3 ? [{ t: "Vend." }, { t: mAct }] : [{ t: "Vend." }, { t: mAct }, { t: "vs " + mBase }]),
       { t: mAct, cls: "st" }, { t: "vs " + mBase }]];
    return tarjeta("Cómo responde cada equipo según cómo le fue en " + nomMes(base), tabla("n", cab, filas),
      "Dentro de cada canal, los vendedores se parten en tres grupos iguales según sus ventas de " + nomMes(base) + " completo: el tercio que más vendió, el del medio y el que menos. "
      + "Los que no vendieron nada ese mes van aparte. Las columnas de " + nomMes(mes) + " y la variación usan el mismo tramo de días en los dos meses. "
      + "Así se ve de qué equipo son los que se cayeron: abre el canal para ver jefe y supervisor.");
  }

  // 4 · de dónde viene lo que falta (Luis, 27.12.2026: "a simple vista no se entiende"): titular con la conclusión y, por
  // canal, objetivo, instaladas y lo que falta partido en dos: unidades que aún no instalan nada y las que van lento
  function tablaGap(cods, mes) {
    if (!cods.some(x => x.cuota > 0)) return null;
    const unir = l => {   // la agencia se mide entera: su cuota contra todo lo que instalaron sus vendedores
      const out = [], sup = new Map();
      for (const x of l) {
        if (!x.ag) { out.push(x); continue; }
        const k = [x.dim.canal, x.dim.jefe, x.dim.sup].join("|");
        if (!sup.has(k)) { const u = { cuota: 0, obj: 0, i: 0 }; sup.set(k, u); out.push(u); }
        const u = sup.get(k); u.cuota += x.cuota; u.obj += x.obj; u.i += x.i;
      }
      return out;
    };
    // enteros que suman exacto: lo que falta = en cero + van lento (este último por diferencia; incluye lo que suman los
    // códigos sin cuota, que restan a lo que falta)
    const res = l0 => { const l = unir(l0), conQ = l.filter(x => x.cuota > 0), sinI = conQ.filter(x => x.i === 0);
      const obj = Math.round(l.reduce((a, x) => a + x.obj, 0)), inst = l.reduce((a, x) => a + x.i, 0);
      const falta = Math.max(0, obj - inst), cero = Math.min(falta, Math.round(sinI.reduce((a, x) => a + x.obj, 0)));
      return { n: conQ.length, nCero: sinI.length, obj, inst, falta, cero, lento: falta - cero, arriba: inst - obj }; };
    const tot = res(cods);
    const linea = (nom, l, cls) => { const r = res(l), cu = r.obj ? r.inst / r.obj : null;
      return fila([{ t: nom, cls: "izq" }, { t: n0(r.obj) }, { t: n0(r.inst), cls: "st" },
        { t: pc(cu), cls: "pill " + tono(cu) },
        { t: r.falta ? n0(r.falta) : r.arriba > 0 ? "Pasa por " + n0(r.arriba) : "·", cls: r.falta ? "mal st" : "ok st" },
        { t: r.falta && tot.falta ? pc(r.falta / tot.falta) : "·", cls: "st" },
        { t: r.nCero ? n0(r.nCero) + " de " + n0(r.n) : "·", cls: r.nCero ? "mal" : "tenue" }], cls); };
    const filas = conJerarquia({ C: cods }, (k, sb) => linea(k, sb.C), sb => res(sb.C).falta)
      .concat([linea("Total", cods, "total")]);
    const cab = [[{ t: "Canal › jefe › supervisor", cls: "izq" }, { t: "Objetivo a la fecha" }, { t: "Instaladas", cls: "st" },
      { t: "Cumplimiento" }, { t: "Faltan", cls: "st" }, { t: "Parte de lo que falta", cls: "st" }, { t: "Unidades que aún no instalan" }]];
    // el titular nombra al canal que más explica lo que falta
    const porCanal = [...new Set(cods.map(x => x.dim.canal))].map(cn => [cn, res(cods.filter(x => x.dim.canal === cn)).falta]).sort((p, q) => q[1] - p[1]);
    const [cMax, fMax] = porCanal[0] || ["", 0];
    const enMes = !!X.ci && mk(X.ci.y, X.ci.m) === mes, A = alturaMes(mes, X.ci, enMes);
    const alCierre = enMes ? "al cierre del " + ddmm(mes, A.dia) : "a la fecha";
    const titulo = tot.falta
      ? "Faltan " + n0(tot.falta) + " instaladas " + alCierre + (fMax ? ": " + cMax + " explica " + n0(fMax) + " (" + pc(fMax / tot.falta) + ")" : "")
      : "Vamos " + n0(tot.arriba) + " instaladas sobre el objetivo " + alCierre;
    return tarjeta(titulo, tabla("n", cab, filas),
      "Objetivo a la fecha: la cuota repartida en los días hasta el último día cerrado, igual que Avance y proyección (el día en curso no entra). Faltan: objetivo menos instaladas; «parte de lo que falta» dice cuánto del total explica cada fila. "
      + "Una unidad es un vendedor con cuota; en CCI y Dealer, la agencia entera. «Aún no instalan»: unidades con cuota que todavía no tienen ninguna instalada en el mes.");
  }

  // 4b · dónde instala cada canal según la penetración del plano Fiberlux (Luis, 28.12.2026: "en lugar de Ir ya, por rangos de
  // penetración; quizá se evidencia que la gente va a zonas donde ya estamos más saturados"). Penetración = clientes ÷ hogares
  // del plano en el mapa de mando (foto de hoy, script 38 `rango_pen`); arriba, cómo se reparten las casas de la red.
  function tablaPlanos(mes, msRef) {
    const R = X.B.rangos_pen;
    if (!R || !R.length || !instOk(mes) || msRef.length < 2) return null;
    const mB = msRef[msRef.length - 2], w = ventanaMes(false);
    const items = [];
    let sinPlano = 0;
    for (const f of X.filas) {
      if (f.e !== 0 || f.red !== "Fiberlux" || (f.im !== mes && f.im !== mB) || !pasa(f.dim)) continue;
      if (!w.dentro(f.idd, f.imin) || !okDia(f.im, f.idd) || !okHora(f.imin) || !okW(f.iw)) continue;
      if (f.pn < 0) { if (f.im === mes) sinPlano++; continue; }
      items.push({ dim: f.dim, act: f.im === mes, r: f.pn });
    }
    if (!items.length) return null;
    const ALTA = r => r >= 2;   // planos con 10% o más de penetración
    const ma = MESC[parte(mes)[1]], mb = MESC[parte(mB)[1]];
    const hogT = R.reduce((s, x) => s + x.hog, 0) || 1, shHog = R.map(x => x.hog / hogT);
    const shHogAlta = shHog.reduce((s, x, i) => s + (ALTA(i) ? x : 0), 0);
    const sh = (L, es) => L.length ? L.filter(x => es(x.r)).length / L.length : null;
    const linea = (nom, l, cls) => {
      const A = l.filter(x => x.act), B = l.filter(x => !x.act);
      const a = sh(A, ALTA), b = sh(B, ALTA), d = a !== null && b !== null ? a - b : null;
      const tono_ = A.length < 10 || B.length < 10 || d === null || Math.abs(d) < 0.01 ? "" : (d < 0 ? "ok" : "mal");
      const rangos = R.map((_, i) => ({ t: A.length ? pc(sh(A, r => r === i)) : "–", cls: ALTA(i) ? "st" : "" }));
      return fila([{ t: nom, cls: "izq" }, { t: n0(A.length), cls: "st" }, ...rangos,
        { t: pc(b), cls: "tenue" }, { t: pc(a), cls: ("st " + tono_).trim() }], cls);
    };
    const ref = fila([{ t: "Casas de la red Fiberlux", cls: "izq" }, { t: n0(hogT), cls: "tenue" },
      ...shHog.map(x => ({ t: pc(x), cls: "tenue" })), { t: "", cls: "tenue" }, { t: pc(shHogAlta), cls: "tenue" }], "total");
    const filas = [ref].concat(conJerarquia({ C: items }, (k, sb) => linea(k, sb.C), sb => sb.C.filter(x => x.act).length),
      [linea("Total instaladas Fiberlux", items, "total")]);
    const cab = [[{ t: "Canal › jefe › supervisor", cls: "izq", rows: 2 }, { t: "Instaladas Fiberlux " + ma.toLowerCase(), cls: "st", rows: 2 },
      { t: "% de las instaladas de " + ma.toLowerCase() + " según la penetración del plano", span: R.length },
      { t: "En planos con 10% o más", span: 2 }],
      R.map((x, i) => ({ t: x.nom, cls: ALTA(i) ? "st" : "" })).concat([{ t: mb }, { t: ma, cls: "st" }])];
    const act = items.filter(x => x.act), shA = sh(act, ALTA) || 0;
    const titulo = shA > shHogAlta + 0.02
      ? "Vendemos donde ya estamos: los planos con 10% o más de penetración tienen " + pc(shHogAlta) + " de las casas y se llevan "
        + pc(shA) + " de las instaladas Fiberlux de " + nomMes(mes) + " (" + n0(act.filter(x => ALTA(x.r)).length) + " de " + n0(act.length) + ")"
      : "Los planos con 10% o más de penetración tienen " + pc(shHogAlta) + " de las casas y se llevan " + pc(shA)
        + " de las instaladas Fiberlux de " + nomMes(mes);
    return tarjeta(titulo, tabla("n", cab, filas),
      "Penetración del plano = nuestros clientes activos ÷ hogares del plano, con la nómina de Scord más reciente (mapa de mando); es la foto de hoy, "
      + "la misma para los dos meses. La primera fila dice cómo se reparten las casas de la red Fiberlux: si un equipo vende igual que las casas, sus % se parecen a esa fila. "
      + "Solo instaladas Fiberlux con plano conocido, del " + S.d1 + " al " + w.tope + " en " + nomMes(mB) + " y " + nomMes(mes)
      + (sinPlano ? " (" + n0(sinPlano) + " instaladas de " + nomMes(mes) + " sin plano conocido no entran)" : "")
      + ". Pangea va aparte. Verde si baja la parte en planos con 10% o más contra " + nomMes(mB) + "; sin color con menos de 10 instaladas.");
  }

  // 5 · dónde se cae la instalación: Lima y Callao por zona, y las regiones por departamento
  const ZONAS_LIMA = {
    "Lima Norte": ["ancon", "santa rosa", "puente piedra", "comas", "carabayllo", "los olivos", "san martin de porres", "independencia"],
    "Lima Sur": ["villa el salvador", "villa maria del triunfo", "san juan de miraflores", "chorrillos", "lurin", "pachacamac", "punta hermosa", "punta negra", "san bartolo", "santa maria del mar", "pucusana"],
    "Lima Este": ["san juan de lurigancho", "el agustino", "santa anita", "ate", "la molina", "cieneguilla", "chaclacayo", "lurigancho"],
    "Lima Centro": ["lima", "rimac", "brena", "la victoria", "san luis", "jesus maria", "lince", "pueblo libre", "magdalena del mar", "magdalena vieja", "san miguel", "surquillo"],
    "Lima Moderna": ["miraflores", "san isidro", "san borja", "barranco", "santiago de surco"],
  };
  const ZONA_DE = (() => { const m = {}; for (const z in ZONAS_LIMA) for (const d of ZONAS_LIMA[z]) m[d] = z; return m; })();
  const sinTilde = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const FUERA_LIMA = new Set(["asia"]);
  function rutaZona(f) {   // [grupo, zona o departamento, distrito]
    const [dep, prov, dis] = f.z && f.z[0] !== "Sin dato" ? f.z : ["Sin dato", "Sin dato", f.d];
    if (sinTilde(dep) === "callao") return ["Lima y Callao", "Callao", dis];
    // la fuente ubica Asia (Cañete) dentro de la provincia de Lima: va con las provincias, que es donde está
    if (sinTilde(dep) === "lima") return sinTilde(prov) === "lima" && !FUERA_LIMA.has(sinTilde(dis))
      ? ["Lima y Callao", ZONA_DE[sinTilde(dis)] || "Lima, otros distritos", dis]
      : ["Lima y Callao", "Lima provincias", dis];
    if (dep === "Sin dato") return ["Sin dato", "Sin dato", dis];
    return ["Regiones", dep, dis];
  }
  function tablaZonas(mes, msRef) {
    if (!instOk(mes) || msRef.length < 2) return null;
    const w = ventanaMes(false);
    const raiz = { h: new Map(), v: msRef.map(() => 0) };
    const bajar = (nd, k) => { if (!nd.h.has(k)) nd.h.set(k, { h: new Map(), v: msRef.map(() => 0) }); return nd.h.get(k); };
    for (const f of X.filas) {
      if (f.e !== 0 || !f.im) continue;
      const j = msRef.indexOf(f.im);
      if (j < 0 || !w.dentro(f.idd, f.imin) || !okDia(f.im, f.idd) || !okHora(f.imin) || !okW(f.iw) || !pasa(f.dim)) continue;
      let nd = raiz; nd.v[j]++;
      for (const k of rutaZona(f)) { nd = bajar(nd, k); nd.v[j]++; }
    }
    if (!raiz.h.size) return null;
    // Luis, 28.12.2026: "difícil de entender": solo el mes anterior y el actual (sep y oct eran ruido) y un título que dice qué cae
    const iA = msRef.length - 1, iB = msRef.length - 2;
    const dos = v => [iB, iA].map(j => ({ t: v[j] ? n0(v[j]) : "·", cls: j === iA ? "st" : "tenue" }));
    const linea = (nom, v, nivel, id, hijos, cls) => {
      const d = v[iA] - v[iB];
      return fila([{ t: nom, cls: "izq", nodo: { id, nivel, hijos, ab: abierto(id) } }, ...dos(v),
        { t: sg(d), cls: d > 0 ? "ok" : d < 0 ? "mal" : "" }, v[iB] >= 5 ? vcel(varP(v[iA], v[iB])) : { t: "—" }], cls);
    };
    const filas = [];
    const rec = (nd, path, nivel) => {
      const hijos = [...nd.h].sort((a, b) => (a[1].v[iA] - a[1].v[iB]) - (b[1].v[iA] - b[1].v[iB]) || b[1].v[iA] - a[1].v[iA]);
      for (const [k, h] of hijos) {
        const id = [...path, k].join(" › "), tiene = h.h.size > 0 && nivel < 2;
        filas.push(linea(k, h.v, nivel, id, tiene, (nivel ? "sub n" + nivel : "n0") + (tiene && abierto(id) ? " abierta" : "")));
        if (tiene && abierto(id)) rec(h, [...path, k], nivel + 1);
      }
    };
    rec(raiz, [], 0);
    filas.push(fila([{ t: "Total", cls: "izq" }, ...dos(raiz.v),
      { t: sg(raiz.v[iA] - raiz.v[iB]), cls: raiz.v[iA] >= raiz.v[iB] ? "ok" : "mal" }, vcel(varP(raiz.v[iA], raiz.v[iB]))], "total"));
    const tramo = S.d1 + " al " + w.tope, mA = MESC[parte(msRef[iA])[1]], mB = MESC[parte(msRef[iB])[1]];
    const cab = [[{ t: "Lima y Callao › zona › distrito", cls: "izq", rows: 2 }, { t: "Instaladas del " + tramo, span: 2 },
      { t: "Diferencia", rows: 2 }, { t: "Var.", rows: 2 }],
      [{ t: mB }, { t: mA, cls: "st" }]];
    // el título nombra las dos zonas (o regiones) que más explican la diferencia
    const dif = nd => nd.v[iA] - nd.v[iB], dt = dif(raiz), cand = [];
    const lc = raiz.h.get("Lima y Callao");
    if (lc) for (const [k, h] of lc.h) cand.push([k, dif(h)]);
    for (const [k, h] of raiz.h) if (k !== "Lima y Callao") cand.push([k, dif(h)]);
    const top = cand.filter(x => dt < 0 ? x[1] < 0 : x[1] > 0).sort((p, q) => dt < 0 ? p[1] - q[1] : q[1] - p[1]).slice(0, 2);
    const quien = top.map(([k, x]) => k + " (" + sg(x) + ")").join(" y ");
    const titulo = "Del " + tramo + " instalamos " + (dt === 0 ? "lo mismo que" : n0(Math.abs(dt)) + (dt < 0 ? " menos" : " más") + " que")
      + " en " + nomMes(msRef[iB]) + (quien ? (dt < 0 ? "; lo que más cae: " : "; lo que más crece: ") + quien : "");
    return tarjeta(titulo, tabla("n sin-orden", cab, filas),
      "Instaladas del " + tramo + " de cada mes, a la misma hora de corte. Ábrelo con el triángulo: Lima y Callao por zona y las regiones por departamento; dentro, el distrito. "
      + "Arriba lo que más cae. Sin % cuando el mes anterior tiene menos de 5 instaladas.");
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
    const proyTot = ok ? proyEtapa(mes, "inst") : 0;
    const proyectar = () => proyTot;  // la misma proyección de la tabla (historia de los meses cerrados)
    // meses anteriores a la misma altura: el mismo día calendario y la misma hora del corte (Luis, 09.12: sin excluir domingos ni feriados)
    const aI = altura(false), aV = altura(true);
    // con el filtro "días del … al …" antes del corte, la comparación va hasta el fin de ese día (como la tabla)
    const limA = (a, m) => mes === a.k ? (S.d2 < a.dia ? { dia: Math.min(S.d2, diasMes(m)), lim: 1440 } : { dia: Math.min(a.dia, diasMes(m)), lim: a.lim })
                                       : { dia: Math.min(S.d2, diasMes(m)), lim: 1440 };
    const prevI = X.B.meses_inst.filter(m => m < mes && S.meses.includes(m)).reverse();
    const prevV = X.B.meses_venta.filter(m => m < mes && S.meses.includes(m)).reverse();
    const deMes = (esV, m) => { const ev = evento(esV), L = limA(esV ? aV : aI, m);
      return X.filas.filter(f => { if (!pasa(f.dim)) return false; const e = ev(f); return !!e && e.m === m && e.d >= S.d1 && okHora(e.min) && okW(esV ? f.vw : f.iw) && antesDe(e, L); }); };
    const extra = {};
    prevI.forEach(m => { extra["I" + m] = deMes(false, m); });
    prevV.forEach(m => { extra["V" + m] = deMes(true, m); });
    const bloque = (li, lv, lb, cuota, sb) => {
      const cp = cuota * fraccion, obj = cuota * fraccionHoy;
      return { cuota: cp, obj, inst: li.length, proy: proyectar(li), vent: lv.length, pend: lb.length,
               pI: prevI.map(m => sb["I" + m].length), pV: prevV.map(m => sb["V" + m].length) };
    };
    const segOk = ["canal", "jefe", "sup", "vend"].includes(S.seg);
    const cuotaDe = path => segOk ? U.filter(u => cumple(u, path)).reduce((a, u) => a + u.cuota, 0) : 0;
    const tot = bloque(I, V, BK, U.reduce((a, u) => a + u.cuota, 0), extra);
    if (conCuota) tot.obj = objHasta(U, "inst", null, mes, S.d1, ult, X.ci, S.d2 < X.ci.d);
    const cuotaMes = U.reduce((a, u) => a + u.cuota, 0);  // la proyección es del mes entero: se compara con la cuota del mes, no la del periodo  // el mismo reparto diario de la tabla y del día a día

    // indicadores
    const kp = c("div", "pn-kpis");
    if (conCuota && ok) {
      kp.append(kpi("Instaladas", n0(tot.inst), "Objetivo a la fecha " + n0(Math.round(tot.obj)) + prevI.slice(0, 1).map((m, i) => " · vs " + MESC[parte(m)[1]].toLowerCase() + " " + flecha(varP(tot.inst, tot.pI[i]))).join(""), ""),
        kpi("Avance vs objetivo", pc(tot.obj ? tot.inst / tot.obj : null), (tot.inst - Math.round(tot.obj) >= 0 ? "+" : "") + n0(tot.inst - Math.round(tot.obj)) + " instaladas", tono(tot.obj ? tot.inst / tot.obj : null)),
        kpi("Proyección de cierre", n0(tot.proy), pc(cuotaMes ? tot.proy / cuotaMes : null) + " de la cuota del mes (" + n0(Math.round(cuotaMes)) + ")", tono(cuotaMes ? tot.proy / cuotaMes : null)));
    } else kp.append(kpi("Instaladas", ok ? n0(tot.inst) : "—", ok ? "" : "Sin instalaciones completas de este mes", ""));
    kp.append(kpi("Ventas", n0(tot.vent), prevV.length ? "vs " + MESC[parte(prevV[0])[1]].toLowerCase() + " " + flecha(varP(tot.vent, tot.pV[0])) : "Sin anuladas", ""));  // sin "Cartera por instalar" (Luis, 21.12.2026: ya no dice nada)
    cuerpo.append(kp);

    // tabla de cumplimiento
    const cab = [[{ t: nomCol(), cls: "izq" }, ...(conCuota ? [{ t: fraccion < 1 ? "Cuota del período" : "Cuota" }, { t: "Objetivo a la fecha" }] : []),
      { t: "Instaladas", cls: "st" }, ...(conCuota ? [{ t: "Dif." }, { t: "% vs objetivo" }] : []),
      ...prevI.flatMap(m => [{ t: "Inst. " + MESC[parte(m)[1]].toLowerCase() }, { t: "Var. " + MESC[parte(m)[1]].toLowerCase() }]),
      { t: "Ventas", cls: "st" }, ...prevV.flatMap(m => [{ t: "Ventas " + MESC[parte(m)[1]].toLowerCase() }, { t: "Var. " + MESC[parte(m)[1]].toLowerCase() }]), { t: "Por instalar" }]];
    const linea = (nombre, b, cls) => fila([{ t: nombre, cls: "izq" },
      ...(conCuota ? [{ t: b.cuota ? n0(Math.round(b.cuota)) : "—" }, { t: b.cuota ? n0(Math.round(b.obj)) : "—" }] : []),
      { t: ok ? n0(b.inst) : "—", cls: "st" },
      ...(conCuota ? [{ t: b.cuota ? sg(b.inst - Math.round(b.obj)) : "", cls: b.cuota ? (b.inst >= Math.round(b.obj) ? "ok" : "mal") : "" },
        { t: b.obj ? pc(b.inst / b.obj) : "—", cls: "pill " + tono(b.obj ? b.inst / b.obj : null) }] : []),
      ...b.pI.flatMap(p => [{ t: n0(p), cls: "tenue" }, p >= 3 || cls === "total" ? vcel(varP(b.inst, p)) : { t: "—" }]),
      { t: n0(b.vent), cls: "st" }, ...b.pV.flatMap(p => [{ t: n0(p), cls: "tenue" }, p >= 3 || cls === "total" ? vcel(varP(b.vent, p)) : { t: "—" }]),
      { t: n0(b.pend) }], cls);
    const filasT = jerarquia({ I, V, BK, ...extra }, (k, sb, p) => linea(k, bloque(sb.I, sb.V, sb.BK, cuotaDe(p), sb)),
      (sb, p) => { const b = bloque(sb.I, sb.V, sb.BK, cuotaDe(p), sb); return b.obj ? b.inst / b.obj : -1 + b.inst / 1e6; }, segOk && conCuota ? U : [])
      .concat([linea("Total", tot, "total")]);
    const notaSeg = conCuota && !segOk ? "La cuota está por vendedor, supervisor y canal: con esta vista se muestra solo en el total." :
      conCuota ? "Objetivo a la fecha: la cuota repartida en días de venta (lunes a sábado sin feriados) hasta el " + ddmm(mes, ult) + ". La proyección y sus variaciones van en la tabla siguiente." +
        (prevI.length || prevV.length ? " Meses anteriores a la misma altura: del 1 al " + aI.dia + " de cada mes, hasta la misma hora del corte. Octubre no tiene instaladas completas en la base." : "") :
      "La cuota cargada es la de " + MESL[parte(X.B.mes)[1]] + "; en otros meses se muestran solo los resultados.";
    // una sola tabla (pedido de Luis, 07.12): la de proyección contra meses cerrados; sin cuota, la de resultados
    const gr = graficasMes(mes);
    if (gr) cuerpo.append(gr);

    const diaCaja = c("div");
    if (conCuota) cuerpo.append(proyeccionCerrados(mes, U, cuotaDe, segOk, ult >= 1 ? nVenta(mes, 1, ult) / nMes : 0, ult, et => diaADia(diaCaja, mes, U, et)));
    else cuerpo.append(tarjeta("Resultados por " + nomSeg().toLowerCase(), tabla("n", cab, filasT), notaSeg));
    if (conCuota) cuerpo.append(diaCaja);

    // por dónde viene el gap (Luis, 20.12.2026): quién no arranca, cómo responden los deciles, gente o productividad, y dónde
    const msRef = mesesPanel(X.B.meses_inst).filter(m => m <= mes).slice(-4);
    const cods = codigosPeriodo(mes, U, V, I, ult, conCuota, msRef);
    for (const t of [tablaCeros(cods, mes), tablaDeciles(mes, cods), conCuota ? tablaGap(cods, mes) : null, tablaPlanos(mes, msRef), tablaZonas(mes, msRef)]) if (t) cuerpo.append(t);
    for (const t of seccionCall(mes)) cuerpo.append(t);
  }

  // ---------------------------------------------------------------- Call center: de lead a instalada (28.12.2026)
  // Luis: "es el canal que vamos a apalancar para que crezca: seguimiento exhaustivo del aprovechamiento de leads". Lead =
  // contacto único que escribió a la línea de ventas de WhatsApp (6420055) en el período: la cifra "Usuarios" de Botmaker
  // (Milena). Conversión = preventas, ventas o instaladas de Call center ÷ leads del mismo tramo de días. Por asesor: los
  // leads que atendió en Botmaker y sus propias preventas, ventas e instaladas. Siempre contra el mes anterior en el mismo
  // tramo de días calendario.
  const CALL = "Call center";
  const pts = (a, b) => a === null || b === null || !isFinite(a) || !isFinite(b) ? { t: "—" } :
    { t: (Math.abs(a - b) < 0.0005 ? "" : a - b > 0 ? "+" : "−") + Math.abs((a - b) * 100).toFixed(1) + " pts", cls: a - b >= 0.0005 ? "ok" : a - b <= -0.0005 ? "mal" : "" };
  const div = (a, b) => b ? a / b : null;
  const pc1 = x => x === null || !isFinite(x) ? "—" : (x * 100).toFixed(1) + "%";
  function semanaDe(mes, d) { let w = 0; for (let k = 2; k <= d; k++) if (dow(mes, k) === 1) w++; return w; }

  function seccionCall(mes) {
    if (!X.leads || !X.leads.length) return [];
    if (S.canal.length && !S.canal.includes(CALL)) return [];
    // solo días cerrados (Botmaker se baja cada hora y el día en curso entra a medias); el mes anterior, los mismos días
    const enCurso = !!X.cv && mk(X.cv.y, X.cv.m) === mes;
    const tope = Math.min(S.d2, enCurso ? X.cv.d - 1 : diasMes(mes));
    if (tope < S.d1) return [];
    const wv = { dentro: d => d >= S.d1 && d <= tope }, wi = wv;
    const mp = mesesPanel(X.B.meses_venta).filter(m => m < mes).slice(-1)[0] || null;
    const filtraEquipo = S.jefe.length || S.sup.length || S.vend.length;
    const okLead = l => !filtraEquipo || (l.ag && l.ag.dim && pasa(l.ag.dim));
    const ok = (m, d, min, w, win) => win.dentro(d, min) && okDia(m, d) && okHora(min) && okW(w);
    // todo lo del mes m que cae en la ventana, con un filtro de días adicional (dd = lista de días o null)
    const datos = (m, dd) => {
      const enD = d => !dd || dd.includes(d);
      const L = X.leads.filter(l => l.vm === m && enD(l.vd) && ok(m, l.vd, l.vmin, l.vw, wv) && okLead(l));
      const P = X.pre.filter(f => f.dim.canal === CALL && f.vm === m && enD(f.vd) && pasa(f.dim) && ok(m, f.vd, f.vmin, f.vw, wv));
      const V = X.filas.filter(f => f.e !== 2 && f.dim.canal === CALL && f.vm === m && enD(f.vd) && pasa(f.dim) && ok(m, f.vd, f.vmin, f.vw, wv));
      const I = X.filas.filter(f => f.e === 0 && f.dim.canal === CALL && f.im === m && enD(f.idd) && pasa(f.dim) && ok(m, f.idd, f.imin, f.iw, wi));
      return { L, P, V, I };
    };
    const unicos = (L, fn) => new Set((fn ? L.filter(fn) : L).map(l => l.c)).size;
    // Luis, 28.12.2026: "preventas es sobre preventas que pasaron a ventas": validadas con orden en Scord, sin anuladas
    const aVenta = f => conOrden(f) && f.sc !== 2;
    const medir = x => { const leads = unicos(x.L), at = unicos(x.L, l => l.h === 1 || !!l.ag), bot = leads - at;
      const pv = x.P.filter(aVenta);
      return { leads, at, bot, reg: x.P.length, pre: pv.length, preL: pv.filter(f => f.lc >= 0).length, vent: x.V.length, inst: x.I.length }; };
    const dias = [];
    for (let d = S.d1; d <= tope; d++) if (okDia(mes, d) && okW(dow(mes, d))) dias.push(d);
    const tot = medir(datos(mes, null)), totP = mp ? medir(datos(mp, null)) : null;

    // indicadores del período
    const kp = c("div", "pn-kpis");
    const vs = (a, b) => b ? " · vs " + MESC[parte(mp)[1]].toLowerCase() + " " + flecha(varP(a, b)) : "";
    kp.append(kpi("Leads", n0(tot.leads), "Contactos únicos en WhatsApp de ventas" + vs(tot.leads, totP && totP.leads), ""),
      kpi("Atendidos por un asesor", pc(div(tot.at, tot.leads)), n0(tot.bot) + " leads solo con el bot", ""),
      kpi("Preventas a venta por cada 100 leads", pc1(div(tot.pre, tot.leads)), n0(tot.pre) + " de " + n0(tot.reg) + " preventas pasaron a venta" + (totP ? " · " + pts(div(tot.pre, tot.leads), div(totP.pre, totP.leads)).t + " vs " + MESC[parte(mp)[1]].toLowerCase() : ""), ""));

    // ---- embudo por mes ▸ semana ▸ día (Luis, 28.12.2026: "la tabla me cuadra más al revés: meses, semana, días"). Cada fila
    // cuenta lo suyo: leads únicos, sus preventas, las que pasaron a venta y, de esas mismas, las ya instaladas (así nunca hay
    // más instaladas que ventas). Cada mes va del día 1 al último día cerrado, para comparar el mismo tramo.
    const MS = (() => { const con = new Set(X.leads.map(l => l.vm)); return mesesPanel(X.B.meses_venta).filter(m => m <= mes && con.has(m)).slice(-4); })();
    const MESA = m => { const i = mesesPanel(X.B.meses_venta).indexOf(m); return i > 0 ? mesesPanel(X.B.meses_venta)[i - 1] : null; };
    const diasDe = m => { const out = [], fin = Math.min(tope, diasMes(m)); for (let d = S.d1; d <= fin; d++) if (okDia(m, d) && okW(dow(m, d))) out.push(d); return out; };
    const soloLP = (m, dd) => {   // como datos(), sin ventas ni instaladas por fecha propia (no se usan aquí)
      const enD = d => !dd || dd.includes(d);
      return { L: X.leads.filter(l => l.vm === m && enD(l.vd) && ok(m, l.vd, l.vmin, l.vw, wv) && okLead(l)),
               P: X.pre.filter(f => f.dim.canal === CALL && f.vm === m && enD(f.vd) && pasa(f.dim) && ok(m, f.vd, f.vmin, f.vw, wv)) };
    };
    // cada lead cuenta una sola vez: el primer día del mes en que escribió (Luis: "no me cuadra"); así los días suman la
    // semana, las semanas suman el mes y el mes es el "Usuarios" de Botmaker. Atendido = lo atendió un asesor en el mes.
    const primeros = new Map();
    const primerDia = m => { if (primeros.has(m)) return primeros.get(m);
      const r = new Map();
      for (const l of soloLP(m, null).L) { const o = r.get(l.c); if (!o) r.set(l.c, { d: l.vd, at: l.h === 1 || !!l.ag }); else if (l.h === 1 || l.ag) o.at = true; }
      primeros.set(m, r); return r; };
    const emb = (m, dd) => { if (!m || (dd && !dd.length)) return null;
      const x = soloLP(m, dd), pv = x.P.filter(aVenta);
      let leads = 0, at = 0; for (const o of primerDia(m).values()) if (!dd || dd.includes(o.d)) { leads++; if (o.at) at++; }
      return { leads, at, reg: x.P.length, pre: pv.length, inst: pv.filter(instPre).length }; };
    const celdasE = (a, b) => [
      { t: n0(a.leads), cls: "st" }, { t: pc(div(a.at, a.leads)), cls: "tenue" }, { t: n0(a.reg) },
      { t: n0(a.pre), cls: "st corte" }, { t: pc1(div(a.pre, a.leads)), cls: "st" },
      b && b.leads >= 30 ? pts(div(a.pre, a.leads), div(b.pre, b.leads)) : { t: "—", cls: "tenue" },
      { t: n0(a.inst), cls: "corte" }, { t: pc1(div(a.inst, a.leads)), cls: "tenue" }];
    { const a = emb(mes, diasDe(mes)), b = mp ? emb(mp, diasDe(mp)) : null;   // misma cuenta que la tabla
      kp.append(kpi("Ya instaladas por cada 100 leads", pc1(div(a.inst, a.leads)), n0(a.inst) + " de las " + n0(a.pre) + " que pasaron a venta" +
        (b ? " · " + pts(div(a.inst, a.leads), div(b.inst, b.leads)).t + " vs " + MESC[parte(mp)[1]].toLowerCase() : ""), "")); }
    // transpuesta (Luis, 28.12.2026: "al revés"): el embudo en filas y el tiempo en columnas, del mes más antiguo al último;
    // cada mes se abre con + en sus semanas y cada semana en sus días (mismo mecanismo que el embudo de validación)
    const perAb = S.perAb || {};
    const abM = m => ("callM|" + m) in perAb ? perAb["callM|" + m] : m === mes;
    const abS = k => !!perAb["callS|" + k];
    const colsE = [], r1 = [], r2 = [], r3 = [];
    let haySem = false, hayDia = false;
    for (const m of MS) {
      const ma = MESA(m), dm = diasDe(m); if (!dm.length) continue;
      const tot = { m, dd: dm, ma, ddA: ma ? diasDe(ma) : [], cls: "mesg" };
      const rotM = nombreMes(m) + " · 1 al " + dm[dm.length - 1];
      if (!abM(m)) { colsE.push(tot); r1.push({ t: rotM, hasta: 1, perTg: { id: "callM|" + m, ab: false }, cls: "mesg" }); continue; }
      haySem = true; let span = 0;
      for (const sm of semanas(m, dm[0], dm[dm.length - 1])) {
        const ds = sm.dias.filter(d => dm.includes(d)); if (!ds.length) continue;
        const dsA = ma ? ds.filter(d => d <= diasMes(ma)) : [], k = m + "|" + sm.nombre;
        const rotS = sm.nombre + " · " + ds[0] + " al " + ds[ds.length - 1];
        const colS = { m, dd: ds, ma, ddA: dsA, cls: "semg" };
        if (!abS(k)) { colsE.push(colS); r2.push({ t: rotS, hasta: 2, perTg: { id: "callS|" + k, ab: false }, cls: "semg" }); span++; continue; }
        hayDia = true;
        for (const d of ds) { const dom = dow(m, d) === 0 ? "dom" : "";
          colsE.push({ m, dd: [d], ma, ddA: ma && d <= diasMes(ma) ? [d] : [], cls: dom + (esVenta(m, d) ? "" : " tenue") });
          r3.push({ t: DS[dow(m, d)] + " " + pad(d), cls: dom }); }
        colsE.push(colS); r3.push({ t: "Total " + sm.nombre, cls: "semg" });
        r2.push({ t: rotS, span: ds.length + 1, perTg: { id: "callS|" + k, ab: true }, cls: "semg" });
        span += ds.length + 1;
      }
      colsE.push(tot); r2.push({ t: "Total " + MESC[parte(m)[1]].toLowerCase(), hasta: 2, cls: "mesg" });
      r1.push({ t: rotM, span: span + 1, perTg: { id: "callM|" + m, ab: true }, cls: "mesg" });
    }
    const vals = colsE.map(cl => { const a = emb(cl.m, cl.dd), b = cl.ma && cl.ddA.length ? emb(cl.ma, cl.ddA) : null; return { a, b: b && b.leads ? b : null }; });
    const FILAS_E = [
      ["Leads", "st", v => n0(v.a.leads)],
      ["% con asesor", "tenue", v => pc(div(v.a.at, v.a.leads))],
      ["Preventas", "", v => n0(v.a.reg)],
      ["Pasaron a venta", "st", v => n0(v.a.pre)],
      ["Conversión", "st", v => pc1(div(v.a.pre, v.a.leads)), "Pasaron a venta ÷ leads"],
      ["vs mes anterior", "", v => v.b && v.b.leads >= 30 ? pts(div(v.a.pre, v.a.leads), div(v.b.pre, v.b.leads)) : { t: "—", cls: "tenue" }, "Conversión contra los mismos días del mes anterior, en puntos"],
      ["Ya instaladas", "", v => n0(v.a.inst), "De las que pasaron a venta, las que ya se instalaron"],
      ["Instaladas por 100 leads", "tenue", v => pc1(div(v.a.inst, v.a.leads))]];
    const filasE = FILAS_E.map(([nom, cl, fn, tip], r) => fila([{ t: nom, cls: "izq" + (cl === "st" ? " st" : ""), tip: tip || "" },
      ...vals.map((v, k) => { const x = fn(v), o = typeof x === "object" ? x : { t: x };
        return { ...o, cls: [o.cls || cl, colsE[k].cls].filter(Boolean).join(" ") }; })], r === 3 || r === 6 ? "corte-f" : ""));
    const nfE = hayDia ? 3 : haySem ? 2 : 1;
    const abajoE = h => h.hasta ? { ...h, hasta: undefined, rows: nfE - h.hasta + 1 } : h;
    const cabE = [[{ t: "Embudo", cls: "izq", rows: nfE }, ...r1.map(abajoE)]];
    if (nfE > 1) cabE.push(r2.map(abajoE));
    if (nfE > 2) cabE.push(r3);
    const notaE = "Lead = contacto único que escribió a la línea de ventas de WhatsApp (6420055): la cifra «Usuarios» de Botmaker. "
      + "Cada mes va del día 1 al último día cerrado, para comparar el mismo tramo; ábrelo con + para ver sus semanas (lunes a domingo) y cada semana con + para ver sus días. "
      + "Conversión = preventas que pasaron a venta (validadas y con orden en Scord, sin anuladas) ÷ leads. «Ya instaladas» son de esas mismas preventas, por eso nunca pasan a las ventas; "
      + "las de los últimos días todavía se están instalando. «vs mes ant.»: la conversión contra los mismos días del mes anterior (el día, contra el mismo número de día). "
      + "Cada lead cuenta una sola vez, el primer día del mes en que escribió: los días suman la semana y las semanas suman el mes.";
    const c1 = c("div"); kp.style.marginBottom = "16px"; c1.append(kp, tabla("n sin-orden", cabE, filasE));
    const card1 = tarjeta("Call center: de lead a instalada, por mes, semana y día", c1, notaE);

    // ---- por asesor, este mes contra el anterior (Luis, 28.12.2026: "no cuadra"): cada lead va a un solo asesor, el último que lo
    // atendió, así que las filas suman el total; todos se miden igual: pasaron a venta ÷ sus leads
    const SIN_COD = "Asesores sin código en el tablero";
    const asignar = m => {
      if (!m) return null;
      const x = soloLP(m, diasDe(m)), ult = new Map(), habl = new Set(), todos = new Set(), g = new Map();
      for (const l of x.L) { todos.add(l.c); if (l.h === 1) habl.add(l.c); if (l.ag) ult.set(l.c, l.ag); }   // vienen en orden de hora
      const de = (sup, n) => { const k = sup + "|" + n; if (!g.has(k)) g.set(k, { sup, n, leads: 0, pre: 0, inst: 0 }); return g.get(k); };
      for (const ag of ult.values()) { const dm = ag.dim; de(dm ? dm.sup : SIN_COD, dm ? dm.n : ag.n).leads++; }
      const pv = x.P.filter(aVenta);
      for (const f of pv) { const o = de(f.dim.sup, f.dim.n || "(a nombre del supervisor)"); o.pre++; if (instPre(f)) o.inst++; }
      const sinReg = [...habl].filter(k => !ult.has(k)).length;
      return { g, leads: todos.size, pre: pv.length, inst: pv.filter(instPre).length, sinReg, bot: todos.size - ult.size - sinReg };
    };
    // Luis, 28.12.2026: "pongamos más meses: set, oct, nov, dic". Los mismos meses del cuadro de arriba, del más antiguo al último;
    // la variación es el último mes contra el anterior.
    const MA = MS.slice(), As = MA.map(asignar), nM = MA.length, A1 = As[nM - 1], A0 = nM > 1 ? As[nM - 2] : null;
    const sumar = (A, fn) => { const o = { leads: 0, pre: 0, inst: 0 }; if (A) for (const v of A.g.values()) if (fn(v)) { o.leads += v.leads; o.pre += v.pre; o.inst += v.inst; } return o; };
    const supDe = new Map();   // el supervisor de cada asesor: el del mes más reciente en que aparece
    for (const A of As) if (A) for (const v of A.g.values()) supDe.set(v.n, v.sup);
    const conv = o => o && o.leads ? div(o.pre, o.leads) : null;
    const serie = (L, val, fmt) => L.map((o, k) => { const v = o ? val(o) : null, ult = k === nM - 1;
      return { t: v === null || v === undefined || v === 0 ? "—" : fmt(v), cls: (ult ? "st" : "tenue") + (k === 0 ? " corte" : "") }; });
    const celdasA = (L, sinPre) => {
      const a = L[nM - 1] || {}, b = nM > 1 ? L[nM - 2] : null;
      const leads = [...serie(L, o => o.leads, n0), b && b.leads >= 10 && a.leads ? vcel(varP(a.leads, b.leads)) : { t: "" }];
      if (sinPre) return [...leads, ...Array(2 * (nM + 1) + 1).fill({ t: "" })];
      return [...leads,
        ...serie(L, o => o.pre, n0), b && b.pre >= 5 && a.pre ? vcel(varP(a.pre, b.pre)) : { t: "" },
        ...serie(L, conv, pc1), conv(a) !== null && conv(b) !== null && b.leads >= 30 ? pts(conv(a), conv(b)) : { t: "" },
        { t: a.pre ? n0(a.inst) : "—", cls: "corte" }];
    };
    const sups = new Map();
    for (const [n, sup] of supDe) { if (!sups.has(sup)) sups.set(sup, []); sups.get(sup).push(n); }
    const deSup = (A, sup, n) => sumar(A, v => supDe.get(v.n) === sup && (!n || v.n === n));
    const orden = [...sups.keys()].sort((a, b) => (a === SIN_COD) - (b === SIN_COD) || deSup(A1, b).leads - deSup(A1, a).leads);
    if (!S.callIni) { S.callIni = true; for (const sup of orden) if (sup !== SIN_COD) S.abiertos.add("call-sup › " + sup); }
    const filasA = [];
    for (const sup of orden) {
      const id = "call-sup › " + sup, ab = abierto(id), sinCod = sup === SIN_COD;
      filasA.push(fila([{ t: sup, cls: "izq", nodo: { id, nivel: 0, hijos: true, ab } }, ...celdasA(As.map(A => deSup(A, sup)), sinCod)], "n0" + (ab ? " abierta" : "")));
      if (!ab) continue;
      const ns = sups.get(sup).map(n => ({ n, L: As.map(A => deSup(A, sup, n)) }))
        .filter(x => x.L.some(o => o.leads || o.pre))
        .sort((x, y) => y.L[nM - 1].leads - x.L[nM - 1].leads || y.L[nM - 1].pre - x.L[nM - 1].pre || y.L[nM - 2 >= 0 ? nM - 2 : 0].leads - x.L[nM - 2 >= 0 ? nM - 2 : 0].leads);
      for (const { n, L } of ns) filasA.push(fila([{ t: n, cls: "izq", nodo: { id: id + " › " + n, nivel: 1, hijos: false, ab: false } }, ...celdasA(L, sinCod)], "sub n1"));
    }
    const soloL = (nom, key) => fila([{ t: nom, cls: "izq" }, ...celdasA(As.map(A => ({ leads: A ? A[key] : 0 })), true)], "subtotal");
    filasA.push(soloL("Atendidos, sin asesor en el registro", "sinReg"), soloL("Solo con el bot (sin asesor)", "bot"),
      fila([{ t: "Total", cls: "izq" }, ...celdasA(As, false)], "total"));
    const mm = m => m ? MESC[parte(m)[1]] : "—";
    const cabM = MA.map((m, k) => ({ t: mm(m), cls: (k === 0 ? "corte" : "") + (k === nM - 1 ? " st" : "") }));
    const cabA = [[{ t: "Supervisor › asesor", cls: "izq", rows: 2 }, { t: "Leads", span: nM + 1, cls: "corte" }, { t: "Pasaron a venta", span: nM + 1, cls: "corte" },
        { t: "Conversión", span: nM + 1, cls: "corte" }, { t: "Ya instaladas", cls: "corte" }],
      [...cabM, { t: "Var." }, ...cabM, { t: "Var." }, ...cabM, { t: "Dif." }, { t: mm(MA[nM - 1]), cls: "corte" }]];
    const notaA = "Del 1 al " + tope + " de cada mes. Cada lead cuenta una sola vez: va al último asesor que lo atendió en la cola de Botmaker; los que no habló ningún asesor van abajo. "
      + "Así las filas suman el total. Pasaron a venta: las preventas del asesor validadas y con orden en Scord, sin anuladas, vengan o no de un lead. "
      + "Conversión = pasaron a venta ÷ sus leads; el total usa todos los leads, también los que no atendió nadie. Var. y Dif.: " + nomMes(MA[nM - 1]).toLowerCase() + " contra " + (nM > 1 ? nomMes(MA[nM - 2]).toLowerCase() : "—") + ". "
      + "«Asesores sin código en el tablero»: atienden en Botmaker pero no figuran como vendedores de Call center (soporte, ATC o retirados).";
    const card2 = tarjeta("Leads y conversión por asesor, " + (nM > 1 ? nomMes(MA[0]).toLowerCase() + " a " : "") + nomMes(MA[nM - 1]).toLowerCase() + " · del 1 al " + tope,
      tabla("n sin-orden", cabA, filasA), notaA);
    return [card1, card2];
  }

  // ---------------------------------------------------------------- cuota por etapa
  // La cuota cargada es de instaladas. Ventas = instaladas ÷ 0.9 (Operaciones: el 90% de lo vendido se instala).
  // Preventas = ventas ÷ la tasa de preventa a venta del canal en los 3 meses cerrados. Canales que no pasan por el SIG
  // (menos de 30 preventas en esos meses, como Otros): sin cuota de preventas.
  const VENTA_INST = 0.9;
  let tasasPV = null, tasasDe = null;
  function tasaPreVenta() {
    if (tasasDe === X) return tasasPV;
    const set = new Set(X.mesesPre.filter(m => m < X.B.mes).slice(-3)), pv = {}, vv = {};
    for (const f of X.pre) if (set.has(f.vm)) pv[f.dim.canal] = (pv[f.dim.canal] || 0) + 1;
    for (const f of X.filas) if (f.e !== 2 && set.has(f.vm)) vv[f.dim.canal] = (vv[f.dim.canal] || 0) + 1;
    tasasPV = {};
    for (const k in pv) if (pv[k] >= 30 && vv[k] && vv[k] <= pv[k]) tasasPV[k] = vv[k] / pv[k];
    tasasDe = X;
    return tasasPV;
  }
  const factorEtapa = (et, canal) => et === "inst" ? 1 : et === "vent" ? 1 / VENTA_INST : (tasaPreVenta()[canal] ? 1 / VENTA_INST / tasaPreVenta()[canal] : 0);
  const cuotaEtapa = (U, et, path) => (path ? U.filter(u => cumple(u, path)) : U).reduce((a, u) => a + u.cuota * factorEtapa(et, u.canal), 0);
  // reparto diario (script 38, plan_diario): ventas y preventas con el factor histórico de cada día; instaladas con la demora de
  // instalación. Sin plan, la cuota se reparte parejo en los días de venta.
  function parteDias(et, canal, mes, d1, d2) {
    const pl = X.B.plan_diario, pc_ = pl && mes === X.B.mes && pl.canales[canal];
    if (!pc_) { const n = nVenta(mes, 1, diasMes(mes)); return n ? nVenta(mes, d1, d2) / n : 0; }
    const v = et === "inst" ? pc_.i : et === "pre" ? (pc_.p || pc_.v) : pc_.v; let t = 0;   // preventas con su propia curva
    for (let d = d1; d <= d2; d++) t += v[d - 1] || 0;
    return t;
  }
  // objetivo hasta el corte: los días cerrados completos y, del día en curso, solo la parte transcurrida (de 08:00 a 20:00).
  // Antes se sumaba el día en curso entero: a las 07:00 ya se pedía todo el día y el cumplimiento salía bajo (Luis, 10.12).
  const fracDia = ct => ct ? Math.min(1, Math.max(0, (ct.h * 60 + ct.mi - 480) / 720)) : 1;
  const objHasta = (U, et, path, mes, d1, dia, ct, recorte) => {
    const hoy = !recorte && ct && mk(ct.y, ct.m) === mes && ct.d === dia;
    return hoy ? objEtapa(U, et, path, mes, d1, dia - 1) + objEtapa(U, et, path, mes, dia, dia) * fracDia(ct) : objEtapa(U, et, path, mes, d1, dia);
  };
  const objEtapa = (U, et, path, mes, d1, d2) => (path ? U.filter(u => cumple(u, path)) : U)
    .reduce((a, u) => a + u.cuota * factorEtapa(et, u.canal) * parteDias(et, u.canal, mes, d1, d2), 0);
  const NOM_ET = { inst: "Instaladas", vent: "Ventas", pre: "Preventas" };

  // día a día contra el objetivo de la etapa elegida: los días en columnas y, debajo, el gráfico acumulado
  function diaADia(caja, mes, U, et) {
    const nMes = nVenta(mes, 1, diasMes(mes));
    const ct = et === "inst" ? X.ci : et === "vent" ? X.cv : X.cp;
    const enMes = ct && mk(ct.y, ct.m) === mes;
    const ult = enMes ? Math.min(S.d2, ct.d) : S.d2, parcial = enMes && ct.h < 20 && ult === ct.d;
    const lista = et === "inst" ? insts() : et === "vent" ? ventas() :
      X.pre.filter(f => f.vm === mes && f.vd >= S.d1 && f.vd <= S.d2 && okDia(f.vm, f.vd) && okHora(f.vmin) && okW(f.vw) && pasa(f.dim));
    const dI = contar(lista, f => et === "inst" ? f.idd : f.vd);
    const cuotaT = cuotaEtapa(U, et, null), nom = NOM_ET[et], objDia = d => objEtapa(U, et, null, mes, d, d);
    const dias = []; for (let d = S.d1; d <= S.d2; d++) dias.push(d);
    let oa = 0, ia = 0;
    const col = dias.map(d => {
      const o = objDia(d); oa += o;
      const hay = d <= ult, v = hay ? (dI.get(d) || 0) : null; if (hay) ia += v;
      return { d, o, hay, v, oa, ia, dom: !esVenta(mes, d) };
    });
    const et_ = [], vo = [], vi = []; let a1 = 0, a2 = 0;
    for (let d = S.d1; d <= S.d2; d++) { a1 += objDia(d); et_.push(String(d)); vo.push(Math.round(a1)); if (d <= ult) { a2 += dI.get(d) || 0; vi.push(a2); } else vi.push(null); }
    // ---- gráfico por día (pedido de Luis, 09.12): objetivo del día, lo real, lo que hace falta por día desde hoy para llegar a la
    // cuota y los dos meses anteriores por el mismo número de día (pedido de Luis: eje 1, 2, 3… y líneas sin cortes)
    const disp = et === "inst" ? X.B.meses_inst : et === "pre" ? X.mesesPre : X.B.meses_venta;
    const previos = disp.filter(m => m < mes).slice(-2).reverse();   // M-1, M-2
    const evD = et === "pre" ? (f => ({ m: f.vm, d: f.vd, min: f.vmin })) : evento(et !== "inst");
    const porDiaPrev = Object.fromEntries(previos.map(m => [m, new Map()]));
    for (const f of et === "pre" ? X.pre : X.filas) {
      if (!f.dim || !pasa(f.dim)) continue;
      const e = evD(f); if (!e || !porDiaPrev[e.m] || !okHora(e.min)) continue;
      porDiaPrev[e.m].set(e.d, (porDiaPrev[e.m].get(e.d) || 0) + 1);
    }
    // el gráfico muestra los días del filtro (del … al …); lo que hace falta se calcula contra la cuota del mes entero
    const finM = diasMes(mes), diasG = [], todoMes = [];
    for (let d = S.d1; d <= Math.min(S.d2, finM); d++) diasG.push(d);
    for (let d = 1; d <= finM; d++) todoMes.push(d);
    const realHasta = (() => { let s = 0; for (const f of et === "pre" ? X.pre : X.filas) {
      if (!f.dim || !pasa(f.dim)) continue; const e = evD(f);
      if (e && e.m === mes && (e.d < ult || (e.d === ult && !parcial)) && okHora(e.min)) s++; } return s; })();
    // el día en curso cuenta como día que falta: lo real son los días ya cerrados
    const cerrado = d => d < ult || (d === ult && !parcial);
    const objResto = todoMes.filter(d => !cerrado(d)).reduce((s, d) => s + objDia(d), 0);
    const factorNec = objResto > 0 ? Math.max(0, cuotaT - realHasta) / objResto : 0;
    const ultCerrado = parcial ? ult - 1 : ult;   // la proyección arranca en el último día real cerrado: se ve como su continuación
    // proyección por día: lo que falta para llegar a la proyección del mes (la misma de la tabla), con la forma del objetivo
    const proyMes = enMes ? proyEtapa(mes, et) : null;
    const factorProy = proyMes !== null && objResto > 0 ? Math.max(0, proyMes - realHasta) / objResto : null;
    // ---- tabla día a día (Luis, 27.12.2026): los días que faltan llevan la proyección difuminada, con el mismo cierre de la
    // tabla de arriba, y a la derecha el resumen por semana (S1 a S5, de lunes a domingo; la primera empieza el día 1) y sus promedios
    const fut = d => d > ult || (parcial && d === ult);
    const pDia = d => factorProy !== null && fut(d) ? Math.round(objDia(d) * factorProy) : null;
    let pa = 0;
    for (const x of col) { const pv = pDia(x.d); x.pv = pv; pa += x.hay && !fut(x.d) ? x.v : pv || 0; x.pa = pa; }
    const cls = (x, extra) => (x.dom ? "dom " : "") + (extra || "");
    const signo = (a, b) => a >= b ? "ok" : "mal";
    const tot = col.filter(x => x.hay).reduce((a, x) => a + x.v, 0);
    const objReal = Math.round(col.filter(x => x.hay && !fut(x.d)).reduce((a, x) => a + x.o, 0));   // al último día cerrado, como el acumulado
    const sems = semanas(mes, S.d1, S.d2).map(sm => {
      const xs = col.filter(x => sm.dias.includes(x.d)), real = xs.filter(x => x.hay && !fut(x.d)), proy = xs.filter(x => x.pv !== null);
      const conInst = real.filter(x => esVenta(mes, x.d)).length || real.length;
      return { nombre: sm.nombre, xs, o: xs.reduce((a, x) => a + x.o, 0), oReal: real.reduce((a, x) => a + x.o, 0),
               v: real.reduce((a, x) => a + x.v, 0), p: proy.reduce((a, x) => a + x.pv, 0), cerrada: !proy.length && real.length === xs.length,
               nada: !real.length, ultX: xs[xs.length - 1], prom: real.length ? real.reduce((a, x) => a + x.v, 0) / conInst : null,
               rango: ddmm(mes, sm.dias[0]) + " al " + ddmm(mes, sm.dias[sm.dias.length - 1]) };
    });
    // semanas en promedio por día de venta (Luis, 27.12.2026: "aquí pongamos promedios"): las semanas tienen distinto número de
    // días (la primera y la última son cortas), así que objetivo, instaladas y diferencia van por día; los acumulados, al cierre
    const nDias = xs => xs.filter(x => esVenta(mes, x.d)).length || xs.length;
    const celSem = (sm, i) => {
      const u = sm.ultX, hecho = !sm.nada, todoReal = !sm.p, nd = nDias(sm.xs), real = sm.xs.filter(x => x.hay && !fut(x.d)), ndR = nDias(real);
      const uReal = u.hay && !fut(u.d);
      return [
        { t: n0(Math.round(sm.o / nd)), cls: "sem" },
        { t: hecho || sm.p ? n0(Math.round((sm.v + sm.p) / nd)) : "", cls: "sem st" + (todoReal ? "" : " proy"),
          tip: todoReal ? n0(sm.v) + " en la semana" : n0(sm.v) + " reales + " + n0(sm.p) + " proyectadas en la semana" },
        { t: hecho ? sg(Math.round((sm.v - sm.oReal) / ndR)) : "", cls: "sem " + (hecho ? signo(sm.v, Math.round(sm.oReal)) : "") },
        { t: n0(Math.round(u.oa)), cls: "sem tenue" },
        { t: uReal ? n0(u.ia) : n0(u.pa), cls: "sem st" + (uReal ? "" : " proy") },
        { t: uReal ? sg(u.ia - Math.round(u.oa)) : "", cls: "sem " + (uReal ? signo(u.ia, Math.round(u.oa)) : "") },
        { t: cuotaT ? pc((uReal ? u.ia : u.pa) / cuotaT) : "", cls: "sem" + (uReal ? "" : " proy") }][i];
    };
    // última columna: el promedio por día de venta de lo que va del mes (días cerrados)
    const diasReal = col.filter(x => x.hay && !fut(x.d)), nInst = nDias(diasReal);
    const celProm = i => i > 2 || !nInst ? { t: "", cls: "sem" } : i === 0 ? { t: n0(Math.round(objReal / nInst)), cls: "sem" } :
      i === 1 ? { t: n0(Math.round(tot / nInst)), cls: "sem st" } : { t: sg(Math.round((tot - objReal) / nInst)), cls: "sem " + signo(tot, objReal) };
    const filaM = (nombre, f, clsFila) => fila([{ t: nombre, cls: "izq" }, ...col.map(f)], clsFila);
    const filasD = [
      filaM("Objetivo", x => ({ t: x.o ? n0(Math.round(x.o)) : "", cls: cls(x) })),
      filaM(nom, x => x.hay && !fut(x.d) ? { t: n0(x.v), cls: cls(x, "st") } : { t: x.pv ? n0(x.pv) : x.hay ? n0(x.v) : "", cls: cls(x, "proy"), tip: x.pv ? "Proyección del día" : "" }),
      filaM("Dif.", x => ({ t: x.hay && !fut(x.d) && x.o ? sg(x.v - Math.round(x.o)) : "", cls: cls(x, x.hay && !fut(x.d) && x.o ? signo(x.v, Math.round(x.o)) : "") })),
      filaM("Objetivo acum.", x => ({ t: n0(Math.round(x.oa)), cls: cls(x, "tenue") })),
      filaM(nom + " acum.", x => x.hay && !fut(x.d) ? { t: n0(x.ia), cls: cls(x, "st") } : { t: factorProy !== null ? n0(x.pa) : "", cls: cls(x, "proy") }),
      filaM("Dif. acum.", x => ({ t: x.hay && !fut(x.d) ? sg(x.ia - Math.round(x.oa)) : "", cls: cls(x, x.hay && !fut(x.d) ? signo(x.ia, Math.round(x.oa)) : "") })),
      filaM("% de la cuota", x => x.hay && !fut(x.d) ? { t: cuotaT ? pc(x.ia / cuotaT) : "", cls: cls(x) } : { t: cuotaT && factorProy !== null ? pc(x.pa / cuotaT) : "", cls: cls(x, "proy") }, "total")];
    filasD.forEach((f, i) => {
      f.celdas.push(i === 0 ? { t: n0(Math.round(oa)), cls: "st" } : i === 1 ? { t: n0(tot), cls: "st" } :
        i === 2 ? { t: sg(tot - objReal), cls: "st" } : i === 6 ? { t: pc(cuotaT ? tot / cuotaT : null) } : { t: "" });
      f.celdas.push(i === 1 && proyMes !== null ? { t: n0(proyMes), cls: "proy st" } : i === 6 && proyMes !== null && cuotaT ? { t: pc(proyMes / cuotaT), cls: "proy" } : { t: "" });
      sems.forEach((sm, k) => { const cl = celSem(sm, i); f.celdas.push(k ? cl : { ...cl, cls: cl.cls + " sem1" }); });
      f.celdas.push(celProm(i));
    });
    const cabD = [[{ t: nombreMes(mes), cls: "izq" },
      ...col.map(x => ({ t: String(x.d) + (parcial && x.d === ct.d ? "*" : ""), cls: (x.dom ? "dom " : "") + (fut(x.d) ? "proy" : ""), tip: cap(DL[dow(mes, x.d)]) + " " + ddmm(mes, x.d) + (fut(x.d) ? " · proyección" : "") })),
      { t: "Mes", cls: "st" }, { t: "Cierre proy.", cls: "proy" },
      ...sems.map((sm, k) => ({ t: sm.nombre + " · " + sm.xs[0].d + "-" + sm.ultX.d, cls: "sem" + (k ? "" : " sem1") + (sm.cerrada ? "" : " proy"), tip: sm.rango + " · promedio por día" + (sm.cerrada ? "" : " · con proyección") })),
      { t: "Prom. mes", cls: "sem", tip: "Promedio por día de venta de lo que va del mes" }]];
    const prevVal = (m, d) => d <= diasMes(m) ? porDiaPrev[m].get(d) || 0 : null;
    // el mismo mes anterior, acumulado desde el primer día del filtro (para el gráfico de acumulados)
    const acumPrev = m => { let a = 0; const out = [];
      for (let d = S.d1; d <= S.d2; d++) { const v = prevVal(m, d); out.push(v === null ? null : (a += v)); }
      return out; };
    const COL_P = ["#8F8BC9", "#B9B7D6"];
    const serD = [
      { vals: diasG.map(d => Math.round(objDia(d))), color: "#B88A0B", nombre: "Objetivo del día (cuota repartida)", guiones: "5 4", ancho: 2 },
      ...previos.map((m, i) => ({ vals: diasG.map(d => prevVal(m, d)), color: COL_P[i], nombre: (i ? "M-2 · " : "M-1 · ") + nombreMes(m), ancho: 1.6 })),
      { vals: diasG.map(d => d > ult || (parcial && d === ult) ? Math.round(objDia(d) * factorNec) : null), color: "#C0392B", nombre: "Lo que hace falta por día para llegar a la cuota", guiones: "3 3", ancho: 2.2, punto: true },
      ...(factorProy !== null ? [{ vals: diasG.map(d => d > ult || (parcial && d === ult) ? Math.round(objDia(d) * factorProy) :
          d === ultCerrado ? dI.get(d) || 0 : null), color: "#1F9BB0",
        nombre: "Proyección por día (cierre de " + n0(proyMes) + ")", guiones: "6 3", ancho: 2.2, punto: true }] : []),
      // el día en curso (aún no cierra) y los domingos o feriados sin movimiento no van al gráfico: se ven en la tabla
      { vals: diasG.map(d => d > ult || (parcial && d === ult) ? null : dI.get(d) || 0),
        color: "#443F8F", nombre: nom + " reales", punto: true, rotular: true, ancho: 2.8 }];
    const notaD = "Cada día: el objetivo es la cuota de " + nom.toLowerCase() + " (" + n0(Math.round(cuotaT)) + ") repartida como en la tabla. " +
      (objResto > 0 ? "Lo que hace falta: lo que queda de la cuota (" + n0(Math.max(0, Math.round(cuotaT - realHasta))) + ") repartido en los días que faltan con la misma forma del objetivo (" +
        (factorNec >= 1 ? "hay que hacer " + Math.round((factorNec - 1) * 100) + "% más que el objetivo de cada día" : "basta con " + Math.round(factorNec * 100) + "% del objetivo de cada día") + "). " : "") +
      (factorProy !== null ? "Proyección por día: lo que falta para el cierre proyectado (" + n0(proyMes) + ", el mismo de la tabla de arriba), con la misma forma del objetivo. " : "") +
      (previos.length ? "Los meses anteriores van por el mismo número de día (el día de la semana no coincide entre meses: un domingo o feriado baja la línea ese día)." : "") + (parcial ? " El día en curso no se grafica hasta cerrar (está en la tabla)." : "");
    caja.replaceChildren(
      tarjeta("Día a día contra el objetivo · " + nom, tabla((et === "inst" ? "i" : et === "vent" ? "v" : "p") + " pn-horiz sin-orden", cabD, filasD),
        "Objetivo: la cuota de " + nom.toLowerCase() + " (" + n0(Math.round(cuotaT)) + ")" + (X.B.plan_diario && mes === X.B.mes ? (et === "inst" ?
        " repartida como se instala de verdad: día de la semana (el domingo rinde poco), semana del mes (el mes acelera) y feriados (cerca de la mitad de un día normal), con la historia de los meses anteriores." :
        " repartida como vende de verdad cada canal: día de la semana (domingo incluido), semana del mes y feriados, con su venta de los meses anteriores" + (et === "pre" ? "; las preventas llevan la forma de las ventas (ventas ÷ la tasa de preventa a venta del canal)." : ".")) :
        " repartida en días de venta (lunes a sábado sin feriados).") + (parcial ? " * Día en curso: aún no cierra." : "") +
        (factorProy !== null ? " En gris, los días que faltan con la proyección del día: lo que falta para el cierre proyectado (" + n0(proyMes) + ", el de la tabla de arriba) con la forma del objetivo." : "") +
        " A la derecha, cada semana de lunes a domingo (la primera empieza el día 1): objetivo, " + nom.toLowerCase() + " y diferencia como promedio por día de venta (sin domingos ni feriados; en gris si lleva días proyectados) y los acumulados al cierre de la semana; «Prom. mes» es el promedio por día de lo que va del mes."),
      tarjeta(nom + " por día: objetivo, real, lo que falta y meses anteriores", lineas(serD, diasG.map(String), 300,
        { nombres: diasG.map(d => DL[dow(mes, d)] + " " + ddmm(mes, d)) }), notaD),
      tarjeta(nom + " acumuladas contra el objetivo", lineas([{ vals: vo, color: "#B88A0B", nombre: "Objetivo acumulado", guiones: "5 4" },
        // los dos meses anteriores acumulados, por el mismo número de día (pedido de Luis, 15.12), con su número en cada día
        ...previos.map((m, i) => ({ vals: acumPrev(m), color: COL_P[i], nombre: (i ? "M-2 · " : "M-1 · ") + nombreMes(m), ancho: 1.6 })),
        { vals: vi, color: "#443F8F", nombre: nom + " acumuladas", punto: true, rotular: true, ancho: 2.5 }], et_, previos.length ? 380 : 300),
        previos.length ? "Los meses anteriores van acumulados desde el día " + S.d1 + " y por el mismo número de día, así se ve si vamos arriba o abajo que el mes pasado a esta altura." : ""));
  }

  // ---------------------------------------------------------------- proyección del mes contra meses cerrados
  // Por etapa (instaladas, ventas, preventas): los tres meses anteriores completos, lo que va del mes y su proyección.
  // Proyección = lo que va del mes hasta el último día cerrado ÷ la parte de la cuota que la curva esperaba a esa altura.
  // Respeta los filtros de canal, jefe, supervisor y vendedor; no los de días, día de la semana ni hora (se mira el mes entero).
  const ETAPAS = { inst: "Instaladas", vent: "Ventas", pre: "Preventas (SIG)" };
  // medidas del selector de etapa (pedido de Luis, 15.12.2026): en vez de cantidades, el ratio de cada paso del embudo, mes a mes
  // y a la misma altura, para ver rápido si la brecha es de ratio. Cada preventa o venta cuenta en el mes en que entró.
  const MEDIDAS = {
    rrech: { t: "% rechazadas (de las preventas)", pre: true, num: f => f.ev === 3, tono: p => p <= 0.3 ? "ok" : p <= 0.35 ? "medio" : "mal",
      nota: "De las preventas registradas en esos días, cuántas terminaron rechazadas por la mesa." },
    rvent: { t: "% que llega a venta (de las preventas)", pre: true, num: f => conOrden(f), tono: () => "",
      nota: "De las preventas registradas en esos días, cuántas llegaron a Scord con su orden. Cada canal tiene su propia tasa, por eso va sin color." },
    rinst: { t: "% instaladas (de las ventas)", num: f => f.e === 0, tono: p => p >= 0.9 ? "ok" : p >= 0.85 ? "medio" : "mal",
      nota: "De las ventas de esos días, sin anuladas, cuántas ya están instaladas. Las de los últimos días todavía se están instalando, así que ese % sube los días siguientes." } };
  // ---- altura del mes y proyección (Meta y Por zona). Pedido de Luis, 09.12:
  //  - El filtro "días del … al …" corta el avance: con "al 5", el avance va hasta el fin del día 5 y los meses anteriores hasta
  //    su 5.º día de venta equivalente; con "del 3", desde el 3.er día de venta.
  //  - Proyección = lo que va del mes (desde el día 1, hasta el último día cerrado) × (mes completo ÷ lo que se llevaba a esa altura) en los
  //    meses cerrados. El ritmo parejo de antes se quedaba corto (el mes acelera al final): a los 6 días de venta proyectaba
  //    entre 78% y 94% del cierre real de agosto a noviembre. Filas con poca historia usan la proporción del total.
  // parte del mes que la curva del objetivo espera a esta altura (Luis, 10.12): la proyección sale de la misma curva que el
  // cumplimiento, así los dos hablan el mismo idioma (la curva ya conoce los feriados y domingos de este mes; la historia de
  // otros meses no). Sin cuota de la etapa, null: se proyecta con la historia de los meses cerrados.
  function parteEsperada(U, et, path, mes, ct, A) {
    if (!A.enMes || !U.length || mes !== X.B.mes) return null;
    const cu = cuotaEtapa(U, et, path), ob = objHasta(U, et, path, mes, 1, A.diaP, ct, A.recorte);
    return cu > 0 && ob > 0 ? ob / cu : null;
  }
  function proyEtapa(mes, et) {  // proyección del total de la etapa con los filtros de canal a vendedor (indicadores de Meta)
    const esI = et === "inst", esP = et === "pre", ct = esI ? X.ci : esP ? X.cp : X.cv, enMes = !!ct && mk(ct.y, ct.m) === mes;
    const disp = esI ? X.B.meses_inst : esP ? X.mesesPre : X.B.meses_venta, cer = disp.filter(m => m < mes).slice(-3);
    const ev = esP ? (f => ({ m: f.vm, d: f.vd, min: f.vmin })) : evento(!esI), A = alturaMes(mes, ct, enMes);
    const L = { A: [], P: [] }; cer.forEach(m => { L["C" + m] = []; L["H" + m] = []; L["Q" + m] = []; });
    for (const f of esP ? X.pre : X.filas) { if (!f.dim || !pasa(f.dim)) continue; const e = ev(f); if (e) A.repartir(e, f, L); }
    A.fijarTotal(L);
    return A.proyectar(L, parteEsperada(mes === X.B.mes ? unidades() : [], et, null, mes, ct, A));
  }
  // rótulo del bloque de avance: "Avance al cierre del 21.12", "Avance del 05.12 al 21.12" o, el día 1, "Avance al 01.12, 07:00"
  function rotAvance(A, mes, ct, pre) {
    if (!A.enMes) return pre === "Avance" ? "Avance del mes" : pre;
    if (A.d1 > 1) return pre + " del " + ddmm(mes, A.d1) + " al " + ddmm(mes, A.dia);
    return pre + (A.recorte ? " al cierre del " + ddmm(mes, A.dia) : " al " + ddmm(mes, A.dia) + ", " + hhmm(ct));
  }
  function alturaMes(mes, ct, enMes) {
    // el avance llega hasta el último día cerrado (Luis, 22.12.2026): el día en curso no se muestra mientras avanza.
    // El día 1 todavía no tiene día cerrado: ahí se muestra él mismo hasta la hora del corte.
    const hoy = enMes ? ct.d : 0, abierto = enMes && ct.h < 20 && hoy > 1;
    const dCorte = abierto ? hoy - 1 : hoy, porDias = enMes && S.d2 < dCorte, recorte = porDias || abierto;
    const dia = porDias ? S.d2 : dCorte, parcial = enMes && !recorte && ct.h < 20;
    const d1 = S.d1 > 1 && (!enMes || S.d1 <= dia) ? S.d1 : 1;
    const nA = enMes ? nVenta(mes, 1, dia) : 0, nIni = d1 > 1 ? nVenta(mes, 1, d1 - 1) : 0;
    // día calendario (Luis, 09.12): "del 1 al 9" es del 1 al 9 en todos los meses, sin excluir domingos ni feriados
    const limH = recorte || !enMes ? 1440 : ct.h * 60 + ct.mi;
    const alt = m => enMes ? { dia: Math.min(dia, diasMes(m)), lim: limH } : { dia: 31, lim: 1440 };
    // la proyección se calcula solo con días cerrados (Luis, 17.12.2026): el día en curso no entra ni en lo que va del mes ni en
    // la altura con la que se compara, así la cifra no se mueve con las horas del día y se parece a la del cierre de ayer.
    // El avance a la fecha sí sigue llegando hasta el corte. El día 1 del mes todavía no tiene día cerrado: ahí se usa él mismo.
    const diaP = parcial && dia > 1 ? dia - 1 : dia;
    const altP = m => enMes ? { dia: Math.min(diaP, diasMes(m)), lim: parcial ? 1440 : limH } : { dia: 31, lim: 1440 };
    const ini = () => d1;
    const altC = {}, altPC = {}, iniC = {};
    let fTot = null;
    const o = { dia, diaP, d1, enMes, recorte, porDias, parcial, nA,
      repartir(e, f, L) {
        if (e.m === mes) {
          if (e.d <= (enMes ? diaP : 31)) L.P.push(f);
          if (e.d <= (enMes ? dia : 31) && e.d >= d1) L.A.push(f);
        } else if (L["C" + e.m]) {
          L["C" + e.m].push(f);
          const a = altC[e.m] || (altC[e.m] = alt(e.m)), i = iniC[e.m] || (iniC[e.m] = ini(e.m));
          const ap = altPC[e.m] || (altPC[e.m] = altP(e.m)), ev = { d: e.d, min: e.min ?? 0 };
          if (antesDe(ev, ap)) L["Q" + e.m].push(f);
          if (antesDe(ev, a) && e.d >= i) L["H" + e.m].push(f);
        }
      },
      factor(sb) {
        let c = 0, q = 0;
        for (const k in sb) { if (k[0] === "C") c += sb[k].length; else if (k[0] === "Q") q += sb[k].length; }
        return q >= 20 ? c / q : null;
      },
      fijarTotal(L) { fTot = o.factor(L); },
      proyectar(sb, parte) {
        if (!enMes) return sb.A.length;
        if (parte) return Math.max(sb.P.length, Math.round(sb.P.length / parte));
        const p = sb.P.length, f = o.factor(sb) ?? fTot;
        return f === null ? p : Math.max(p, Math.round(p * f));
      } };
    return o;
  }
  let etapaProy = "inst";
  function proyeccionCerrados(mes, U, cuotaDe, segOk, fracHoy, ult, alCambiar) {
    const caja = c("div");
    const sel = c("select", "pn-sel");
    Object.entries(ETAPAS).forEach(([k, t]) => { const o = c("option", null, t); o.value = k; if (k === etapaProy) o.selected = true; sel.append(o); });
    const gm = c("optgroup"); gm.label = "Ratios del embudo";
    Object.entries(MEDIDAS).forEach(([k, m]) => { const o = c("option", null, m.t); o.value = k; if (k === etapaProy) o.selected = true; gm.append(o); });
    sel.append(gm);
    const cuerpoT = c("div", "pn-desliza");
    // tabla de una medida: el mismo árbol y los mismos filtros, con el ratio de cada mes a la misma altura y del mes completo
    const pintarMedida = (med) => {
      const ct = med.pre ? X.cp : X.cv;
      const disponibles = med.pre ? X.mesesPre : X.B.meses_venta;
      const cerrados = disponibles.filter(m => m < mes).slice(-3);
      const enMes = ct && mk(ct.y, ct.m) === mes;
      const A = alturaMes(mes, ct, enMes);
      const { dia, d1 } = A;
      const ev = med.pre ? (f => ({ m: f.vm, d: f.vd, min: f.vmin })) : (f => f.e !== 2 ? { m: f.vm, d: f.vd, min: f.vmin } : null);
      const listas = { A: [], P: [] };
      cerrados.forEach(m => { listas["C" + m] = []; listas["H" + m] = []; listas["Q" + m] = []; });
      for (const f of med.pre ? X.pre : X.filas) {
        if (!f.dim || !pasa(f.dim)) continue;
        const e = ev(f); if (!e) continue;
        A.repartir(e, f, listas);
      }
      const MIN = 5;   // con menos base que esto el ratio es ruido
      const r = l => l.length >= MIN ? l.filter(med.num).length / l.length : null;
      const cel = (v, cls) => v === null ? { t: "—", cls: ("tenue " + (cls || "")).trim() } : { t: pc(v), cls: (med.tono(v) ? "pill " + med.tono(v) : "") + (cls ? " " + cls : "") };
      const nC = cerrados.length, rec = cerrados.slice().reverse(), mc = m => MESC[parte(m)[1]], mcl = m => mc(m).toLowerCase();
      const cab = [[{ t: nomCol(), cls: "izq", rows: 2 },
        { t: rotAvance(A, mes, ct, "A la misma altura"), span: 2 * nC + 1, cls: "st" },
        { t: "Mes completo (meses cerrados)", span: nC, cls: "corte" }],
        [...cerrados.map(m => ({ t: mc(m) })), { t: mc(mes), cls: "st" }, ...rec.map(m => ({ t: "vs " + mcl(m) })),
        ...cerrados.map((m, i) => ({ t: mc(m), cls: i ? "" : "corte" }))]];
      const linea = (nombre, sb, cls) => {
        const hoy = r(sb.A);
        return fila([{ t: nombre, cls: "izq" },
          ...cerrados.map(m => cel(r(sb["H" + m]), "tenue")),
          cel(hoy, "st"),
          ...rec.map(m => { const v = r(sb["H" + m]); return hoy === null || v === null ? { t: "—" } : vpts(hoy, v); }),
          ...cerrados.map((m, i) => cel(r(sb["C" + m]), i ? "tenue" : "tenue corte"))], cls);
      };
      const filas = jerarquia(listas, (k, sb) => linea(k, sb), sb => sb.A.length, []).concat([linea("Total", listas, "total")]);
      cuerpoT.replaceChildren(tabla("n ajusta", cab, filas));
      nota.textContent = med.nota + " " + (enMes ? "Los meses anteriores van a la misma altura (del " + d1 + " al " + dia + " de cada mes, días calendario" + (!A.recorte ? ", hasta la misma hora" : ", días completos") + "). " : "") +
        "A la derecha, el mes completo de cada mes cerrado. La variación va en puntos. Con menos de " + MIN + " de base va un guion. Respeta los filtros de canal, jefe, supervisor y vendedor y el de días (del … al …).";
    };
    const pintar = () => {
      if (MEDIDAS[etapaProy]) { pintarMedida(MEDIDAS[etapaProy]); return; }
      const et = etapaProy, esI = et === "inst", esP = et === "pre";
      const fuente = esP ? X.pre : X.filas;
      const ev = esP ? (f => ({ m: f.vm, d: f.vd, min: f.vmin })) : evento(!esI);
      const disponibles = esI ? X.B.meses_inst : esP ? X.mesesPre : X.B.meses_venta;
      const cerrados = disponibles.filter(m => m < mes).slice(-3);
      const ct = esI ? X.ci : esP ? X.cp : X.cv;
      const enMes = ct && mk(ct.y, ct.m) === mes;
      const A = alturaMes(mes, ct, enMes);
      const { dia, d1 } = A;
      const listas = { A: [], P: [] };  // A: la ventana elegida (días del … al …); P: del día 1 a la misma altura (para proyectar)
      cerrados.forEach(m => { listas["C" + m] = []; listas["H" + m] = []; listas["Q" + m] = []; });
      for (const f of fuente) {
        if (!f.dim || !pasa(f.dim)) continue;
        const e = ev(f); if (!e) continue;
        A.repartir(e, f, listas);
      }
      const parteTot = parteEsperada(U, et, null, mes, ct, A);
      // proyección como estaba al cierre de cada semana ya cerrada (lunes a domingo; Luis, 21.12.2026): la misma cuenta de
      // "Proy.", cortada en ese domingo: lo que iba del mes hasta ese día ÷ la parte de la cuota que la curva esperaba ese día
      const finesS = enMes ? Array.from({ length: A.diaP }, (_, i) => i + 1).filter(d => dow(mes, d) === 0) : [];
      const nS = finesS.length;
      const parteEn = (path, d) => { const cu = path ? cuotaEtapa(U, et, path) : 0;
        if (cu > 0) return objEtapa(U, et, path, mes, 1, d) / cu;
        const ct0 = cuotaEtapa(U, et, null); return ct0 > 0 ? objEtapa(U, et, null, mes, 1, d) / ct0 : null; };
      const proySem = (sb, path) => finesS.map(d => { const n = sb.P.filter(f => ev(f).d <= d).length, pt = parteEn(path, d);
        return pt ? Math.max(n, Math.round(n / pt)) : null; });
      const bloque = (sb, cuota, parte, path) => ({ act: sb.A.length, proy: A.proyectar(sb, parte === undefined ? parteTot : parte), cuota, obj: 0,
        cer: cerrados.map(m => sb["C" + m].length), alt: cerrados.map(m => sb["H" + m].length), sem: proySem(sb, path || null) });
      A.fijarTotal(listas);
      const conCuotaE = true;  // misma forma en las tres etapas: la cuota es la de instaladas y en ventas y preventas sirve de referencia
      // primero todo el avance a la fecha (misma altura), luego todo el mes completo (meses cerrados, proyección y sus variaciones)
      const nC = cerrados.length, rec = cerrados.slice().reverse(), mc = m => MESC[parte(m)[1]], mcl = m => mc(m).toLowerCase();
      const cab = [[{ t: nomCol(), cls: "izq", rows: 2 }, { t: rotAvance(A, mes, ct, "Avance"), span: 2 * nC + 5, cls: "st" },
        { t: "Mes completo (meses cerrados y proyección)", span: 2 * nC + 3 + nS + (nS >= 2 ? 1 : 0), cls: "corte" }],
        [...cerrados.map(m => ({ t: mc(m) })), { t: mc(mes), cls: "st" },
        { t: "Objetivo" }, { t: "Dif." }, { t: "% cumpl." }, { t: "Var. vs obj." }, ...rec.map(m => ({ t: "vs " + mcl(m) })),
        ...cerrados.map((m, i) => ({ t: mc(m), cls: i ? "" : "corte" })),
        ...finesS.map((d, i) => ({ t: "Proy. S" + (i + 1) })), ...(nS >= 2 ? [{ t: "S" + nS + " vs S" + (nS - 1) }] : []),
        { t: "Proy. " + mcl(mes), cls: nC ? "st" : "st corte" },
        { t: "Cuota" }, { t: "% proy." }, ...rec.map(m => ({ t: "vs " + mcl(m) }))]];
      const varC = (a, v, cls) => v >= 3 || cls === "total" ? vcel(varP(a, v)) : { t: "—" };
      const linea = (nombre, b, cls) => {
        const o = Math.round(b.obj);
        return fila([{ t: nombre, cls: "izq" },
          ...b.alt.map(v => ({ t: n0(v), cls: "tenue" })),
          { t: n0(b.act), cls: "st" }, { t: b.cuota ? n0(o) : "—" },
          { t: b.cuota ? sg(b.act - o) : "", cls: b.cuota ? (b.act >= o ? "ok" : "mal") : "" },
          { t: b.cuota && o ? pc(b.act / o) : "—", cls: "pill " + tono(b.cuota && o ? b.act / o : null) },
          b.cuota && o ? vcel(b.act / o - 1) : { t: "—" },
          ...b.alt.slice().reverse().map(v => varC(b.act, v, cls)),
          ...b.cer.map((v, i) => ({ t: n0(v), cls: i ? "tenue" : "tenue corte" })),
          ...b.sem.map(v => ({ t: v === null ? "—" : n0(v) })),
          ...(nS >= 2 ? [b.sem[nS - 1] !== null && b.sem[nS - 2] >= 3 ? vcel(varP(b.sem[nS - 1], b.sem[nS - 2])) : { t: "—" }] : []),
          { t: n0(b.proy), cls: nC ? "st" : "st corte" },
          { t: b.cuota ? n0(Math.round(b.cuota)) : "—" }, { t: b.cuota ? pc(b.proy / b.cuota) : "—", cls: "pill " + tono(b.cuota ? b.proy / b.cuota : null) },
          ...b.cer.slice().reverse().map(v => varC(b.proy, v, cls))], cls);
      };
      const total = { ...bloque(listas, cuotaEtapa(U, et, null)), obj: objHasta(U, et, null, mes, d1, dia, ct, A.recorte) };
      const filas = jerarquia(listas, (k, sb, p) => linea(k, { ...bloque(sb, segOk ? cuotaEtapa(U, et, p) : 0, segOk ? (parteEsperada(U, et, p, mes, ct, A) ?? parteTot) : parteTot, segOk ? p : null), obj: segOk ? objHasta(U, et, p, mes, d1, dia, ct, A.recorte) : 0 }),
        (sb) => sb.A.length, segOk && conCuotaE ? U : []).concat([linea("Total", total, "total")]);
      cuerpoT.replaceChildren(tabla("n ajusta", cab, filas));
      nota.textContent = (enMes ? (A.recorte ? "Avance hasta el fin del " + ddmm(mes, dia) + (A.porDias ? " (filtro de días). " : " (último día cerrado; el día en curso no entra hasta cerrar). ") : "Corte de " + { inst: "instaladas", vent: "ventas", pre: "preventas del SIG" }[et] + ": " + ddmm(mes, dia) + " " + hhmm(ct) + ". ") : "") +
        "Cuota de la etapa: instaladas, la cargada; ventas, instaladas ÷ 0.9; preventas, ventas ÷ la tasa de preventa a venta de cada canal en los 3 meses cerrados (" +
          Object.entries(tasaPreVenta()).map(([k, v]) => k + " " + pc(v)).join(", ") + "; sin SIG, sin cuota de preventas). Objetivo a la fecha: lo que toca de esa cuota " + (d1 > 1 ? "del " + ddmm(mes, d1) + " " : "") + "hasta el " + ddmm(mes, dia) + " según el reparto diario (ver día a día). " +
        "Proyección: lo que va del mes" + (enMes ? " (del día 1 al " + ddmm(mes, A.diaP) + ", el último día cerrado; el día en curso no entra)" : "") + " ÷ la parte de la cuota que la curva del objetivo esperaba hasta ese día, fila por fila (la misma curva del cumplimiento, que conoce los feriados y domingos de este mes); sin cuota, por cuánto creció el mes desde esa altura en " + cerrados.map(mcl).join(", ") + ". " +
        (enMes ? "Avance: los meses anteriores a la misma altura (del " + d1 + " al " + dia + " de cada mes, días calendario" + (!A.recorte ? ", hasta la misma hora" : ", días completos") + "). " : "") +
        "Los ratios del embudo (% rechazadas, % que llega a venta, % instaladas) están en el mismo selector de etapa. " +
        (nS ? "Proy. S1, S2…: la proyección como estaba al cierre de cada semana (de lunes a domingo; la primera empieza el día 1), con la misma cuenta; la última columna dice cuánto cambió la de la semana más reciente contra la anterior. " : "") +
        "Mes completo: la proyección contra cada mes cerrado completo" + (esI ? "; septiembre usa las ventas desde agosto para tener sus instaladas completas" : "") + ". Respeta los filtros de canal, jefe, supervisor y vendedor y el de días (del … al …); no el de hora.";
    };
    const nota = c("div", "pn-nota-in");
    // con una medida elegida no se avisa a las otras tarjetas: ellas siguen con la etapa que estaban mostrando
    sel.addEventListener("change", () => { etapaProy = sel.value; pintar(); if (alCambiar && !MEDIDAS[etapaProy]) alCambiar(etapaProy); });
    const barra = c("div", "pn-barra-sel"); barra.append(c("span", null, "Etapa "), sel);
    caja.append(barra, cuerpoT, nota);
    pintar();
    if (alCambiar) alCambiar(etapaProy);
    return tarjeta("Avance y proyección del mes", caja, null);
  }

  // ---------------------------------------------------------------- comparaciones: misma altura y mismo día de la semana
  const DL = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const DLP = ["domingos", "lunes", "martes", "miércoles", "jueves", "viernes", "sábados"];
  const varP = (a, b) => b ? (a - b) / b : null;
  const flecha = v => v === null || v === undefined || !isFinite(v) ? "—" : (v >= 0 ? "▲ " : "▼ ") + Math.abs(Math.round(v * 100)) + "%";
  const clsVar = v => v === null || v === undefined || !isFinite(v) ? "" : v >= 0.005 ? "ok" : v <= -0.005 ? "mal" : "";
  const vcel = v => ({ t: flecha(v), cls: clsVar(v) });
  const dcel = (a, b) => ({ t: sg(a - b), cls: a > b ? "ok" : a < b ? "mal" : "" });
  const n0r = x => x === null || x === undefined ? "—" : n0(Math.round(x));
  const ent = x => x === null || x === undefined ? null : Math.round(x);  // promedios en entero: la variación se calcula sobre lo que se ve
  const pad = h => String(h).padStart(2, "0");
  const evento = esV => esV ? (f => f.e !== 2 ? { m: f.vm, d: f.vd, min: f.vmin } : null) : (f => f.e === 0 && f.im ? { m: f.im, d: f.idd, min: f.imin } : null);
  const mesesDe = esV => S.meses.filter(m => esV ? X.B.meses_venta.includes(m) : instOk(m));
  function diaN(m, n) { let k = 0; const dm = diasMes(m); for (let d = 1; d <= dm; d++) if (esVenta(m, d) && ++k >= n) return d; return dm; }
  function altura(esV, esP, libre) {
    const ct = esP ? X.cp : esV ? X.cv : X.ci;
    if (libre && S.fechaPulso) {  // fecha elegida en el pulso: día completo, salvo que sea el día del corte
      const k = S.fechaPulso.slice(0, 7), d = +S.fechaPulso.slice(8, 10), esCorte = k === mk(ct.y, ct.m) && d === ct.d;
      const corte = esCorte ? ct : { ...ct, y: parte(k)[0], m: parte(k)[1], d, h: 23, mi: 59 };
      return { k, dia: d, lim: corte.h * 60 + corte.mi, n: nVenta(k, 1, d), parcial: esCorte && ct.h < 20, corte };
    }
    const k = mk(ct.y, ct.m);
    return { k, dia: ct.d, lim: ct.h * 60 + ct.mi, n: nVenta(k, 1, ct.d), parcial: ct.h < 20, corte: ct };
  }
  const antesDe = (e, L) => e.d < L.dia || (e.d === L.dia && e.min <= L.lim);
  function conclusiones(titulo, lineasTxt) {
    const s = c("section", "pn-card pn-lee");
    s.append(c("h3", null, titulo));
    const ul = c("ul");
    for (const l of lineasTxt.filter(Boolean)) { const li = c("li"); li.append(...l.map(p => typeof p === "string" ? document.createTextNode(p) : c("b", p.cls || null, p.b))); ul.append(li); }
    s.append(ul);
    return s;
  }
  function moverse(filas0) {  // el que más sube y el que más baja contra la referencia (con base de al menos 3)
    const ok = filas0.filter(x => x.ref >= 3 && x.v !== null && isFinite(x.v));
    if (ok.length < 2) return null;
    ok.sort((a, b) => b.v - a.v);
    const arriba = ok[0], abajo = ok[ok.length - 1];
    return [["Mejor: "], { b: arriba.k + " " + flecha(arriba.v), cls: clsVar(arriba.v) }, ["; peor: "], { b: abajo.k + " " + flecha(abajo.v), cls: clsVar(abajo.v) }, ["."]].flat();
  }

  // ---------------------------------------------------------------- página: proceso de punta a punta
  // Preventa (SIG) → validada → programada (cupo y cita) → instalada (Scord, por OS). Cada mes se mira a la misma altura:
  // las preventas registradas hasta el mismo momento del mes y lo que cada una había avanzado a ese momento.
  const PASOS_P = [["val", "pre", "Validación", "Validaciones"], ["prog", "val", "Programación (cupo y cita)", "Validaciones"],
    ["inst", "prog", "Instalación", "Agenda y Operaciones"], ["inst", "pre", "De punta a punta", ""]];
  const minMes = m => { const [y, mm] = parte(m); return (Date.UTC(y, mm - 1, 1) - Date.UTC(2026, 0, 1)) / 60000; };
  function etapasPre(lista, lim) {
    const r = { pre: 0, val: 0, prog: 0, inst: 0 };
    for (const f of lista) {
      r.pre++;
      const cu = f.tcu >= 0 && f.tcu <= lim;
      if ((f.tval >= 0 && f.tval <= lim) || cu) r.val++;
      if (cu) r.prog++;
      if (f.tin >= 0 && f.tin <= lim) r.inst++;
    }
    return r;
  }
  const tasaP = (r, p) => r[p[1]] ? r[p[0]] / r[p[1]] : null;
  const vpts = (a, b, fuerte) => a === null || b === null ? { t: "—" } :
    { t: (a - b >= 0 ? "▲ " : "▼ ") + Math.abs(Math.round((a - b) * 100)) + " pts", cls: (a - b >= 0.005 ? "ok" : a - b <= -0.005 ? "mal" : "") + (fuerte ? " pill" : "") };
  const mediana = v => { const s = v.filter(x => x !== null && isFinite(x)).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };
  const ETAPAS_P = [["pre", "Preventas"], ["val", "Validadas"], ["prog", "Programadas"], ["inst", "Instaladas"]];

  // ---------------------------------------------------------------- embudo diario: cada día de preventas y cómo va avanzando
  function embudoDiario(base, cnt, esVal, conOrd, inst) {
    const rech = f => f.ev === 3, rev = f => f.ev === 1 || f.ev === 2;
    const sinScord = f => esVal(f) && !conOrden(f);                    // validada que todavía no pasa a Scord (stand by o sin cupo)
    const porInst = f => conOrd(f) && !inst(f) && f.sc !== 2, anu = f => conOrd(f) && !inst(f) && f.sc === 2;   // anulada sin llegar a instalarse: así los estados no se pisan
    const prog = f => porInst(f) && f.ec === 1, sby = f => porInst(f) && f.ec === 2;   // con fecha de instalación / en espera
    const sinF = f => porInst(f) && f.ec !== 1 && f.ec !== 2;          // venta sin fecha de instalación: la que se quedó parada
    const camino = f => rev(f) || sinScord(f) || porInst(f);           // sigue viva: todavía puede terminar instalada
    const todo = () => true;
    // días calendario entre el registro de la preventa y su validación: un día recién registrado todavía puede subir
    const diasVal = f => f.tval >= 0 && f.tr >= 0 ? Math.floor(f.tval / 1440) - Math.floor(f.tr / 1440) : -1;
    const val0 = f => esVal(f) && diasVal(f) === 0, val1 = f => esVal(f) && diasVal(f) === 1;
    const val2 = f => esVal(f) && diasVal(f) >= 2, valSF = f => esVal(f) && diasVal(f) < 0;
    // lo mismo del lado del rechazo: el SIG no guarda la fecha del rechazo, así que vale la última vez que la mesa la tocó
    const diasRech = f => f.tul >= 0 && f.tr >= 0 ? Math.floor(f.tul / 1440) - Math.floor(f.tr / 1440) : -1;
    const rec0 = f => rech(f) && diasRech(f) === 0, rec1 = f => rech(f) && diasRech(f) === 1;
    const rec2 = f => rech(f) && diasRech(f) >= 2;
    const recAuto = f => rech(f) && diasRech(f) < 0 && /autom/i.test(f.mo || "");   // el sistema la cierra a las 24 h
    const recSF = f => rech(f) && diasRech(f) < 0 && !recAuto(f);
    // columnas como tabla dinámica: mes ▸ semana ▸ día, todo junto. Cada mes y cada semana se abre y se cierra con su +
    const porMes = new Map(), porSem = new Map(), porDia = new Map();
    const mete = (mp, k, f) => { if (!mp.has(k)) mp.set(k, []); mp.get(k).push(f); };
    for (const f of base) { mete(porMes, f.vm, f); mete(porSem, periodoDe(f.vm, f.vd, "sem"), f); mete(porDia, f.vm + "-" + pad(f.vd), f); }
    const meses = [...porMes.keys()].sort();
    const semAb = k => !!(S.perAb || {})["emb|" + k];
    const cols = [], r1 = [], r2 = [], r3 = [];
    let haySem = false, hayDia = false;
    for (const m of meses) {
      if (!mesAbierto(m)) { cols.push({ l: porMes.get(m), cls: "mesg" }); r1.push({ t: nombreMes(m), hasta: 1, mesTg: { m, ab: false }, cls: "mesg" }); continue; }
      haySem = true;
      const sems = [...porSem.keys()].filter(k => k.slice(0, 7) === m).sort();
      let span = 0;
      for (const k of sems) {
        if (!semAb(k)) { cols.push({ l: porSem.get(k), cls: "semg" }); r2.push({ t: rotP(k, "sem"), hasta: 2, perTg: { id: "emb|" + k, ab: false }, cls: "semg" }); span += 1; continue; }
        hayDia = true;
        const ds = [...new Set(porSem.get(k).map(f => f.vd))].sort((a, b) => a - b);
        for (const d of ds) { const dom = dow(m, d) === 0 ? "dom" : "";
          cols.push({ l: porDia.get(m + "-" + pad(d)), cls: dom, dia: true }); r3.push({ t: DS[dow(m, d)] + " " + pad(d), cls: dom }); }
        cols.push({ l: porSem.get(k), cls: "semg" }); r3.push({ t: "Total semana", cls: "semg" });
        r2.push({ t: rotP(k, "sem"), span: ds.length + 1, perTg: { id: "emb|" + k, ab: true }, cls: "semg" });
        span += ds.length + 1;
      }
      cols.push({ l: porMes.get(m), cls: "mesg" }); r2.push({ t: "Total " + nombreMes(m), hasta: 2, cls: "mesg" });
      r1.push({ t: nombreMes(m), span: span + 1, mesTg: { m, ab: true }, cls: "mesg" });
    }
    const nf = hayDia ? 3 : haySem ? 2 : 1;                            // cuántas filas tiene la cabecera
    const abajo = h => h.hasta ? { ...h, hasta: undefined, rows: nf - h.hasta + 1 } : h;   // la celda baja hasta la última fila
    const prim = "Mes, semana y día en que entró la preventa";
    const cab = [[{ t: prim, cls: "izq", rows: nf }, ...r1.map(abajo), { t: "Total", cls: "st", rows: nf }]];
    if (nf > 1) cab.push(r2.map(abajo));
    if (nf > 2) cab.push(r3);
    // cada fila: la cantidad y, debajo, el % sobre su propia base (preventas, validadas o ventas)
    const filas = [], OPC = new Map();
    // gr = { abre: "id" } en la fila madre y { de: "id" } en cada fila del desglose: así el desglose se abre con un + y,
    // mientras está cerrado, la tabla muestra solo las líneas gruesas (pedido de Luis, 19.12.2026).
    const grAb = id => !!(S.filAb || {})[id];
    const linea = (rot, fn, baseFn, rotBase, nivel, cls, soloPct, etq, gr) => {
      OPC.set(rot, { fn, baseFn: baseFn || todo, rotBase: rotBase || "las preventas" });
      if (gr && gr.de && !grAb(gr.de)) return;
      const act = S.detEmb === rot;
      const tg = gr && gr.abre ? { id: gr.abre, ab: grAb(gr.abre) } : undefined;
      if (soloPct) {   // la apertura de validadas y rechazadas va directo en % de las preventas, sin la cantidad (Luis, 14.12.2026)
        const bf = baseFn || todo;
        filas.push(fila([{ t: etq || rot + " (% de " + rotBase + ")", cls: "izq" + (act ? " pn-elegida" : ""), clic: () => { S.detEmb = act ? null : rot; pintar(); },
            tip: act ? "Cerrar el detalle" : "Ver el detalle de " + rot.toLowerCase(), filTg: tg },
          ...cols.map(cl => { const b = cnt(cl.l, bf); return { t: b && cnt(cl.l, fn) ? pc(cnt(cl.l, fn) / b) : "·", cls: cl.cls || "" }; }),
          { t: pc(cnt(base, bf) ? cnt(base, fn) / cnt(base, bf) : null), cls: "st" }], "sub n" + nivel + (nivel === 2 ? " sinneg" : "")));
        return;
      }
      filas.push(fila([{ t: rot, cls: "izq" + (act ? " pn-elegida" : ""), clic: () => { S.detEmb = act ? null : rot; pintar(); },
          tip: act ? "Cerrar el detalle" : "Ver el detalle de " + rot.toLowerCase(), filTg: tg },
        ...cols.map(cl => { const v = cnt(cl.l, fn); return { t: v ? n0(v) : "·", cls: cl.cls || "" }; }),
        { t: n0(cnt(base, fn)), cls: "st" }], cls || (nivel ? "sub n" + nivel : "n0")));
      if (!rotBase) return;
      filas.push(fila([{ t: "↳ % de " + rotBase, cls: "izq paso" },
        // la cantidad va arriba y el % aquí, también en las columnas de día (antes el % subía a la fila de la cantidad y esta quedaba en blanco)
        ...cols.map(cl => { const b = cnt(cl.l, baseFn); return { t: b ? pc(cnt(cl.l, fn) / b) : "·", cls: ((cl.cls || "") + " paso").trim() }; }),
        { t: pc(cnt(base, baseFn) ? cnt(base, fn) / cnt(base, baseFn) : null), cls: "st paso" }], nivel ? "n" + nivel : ""));
    };
    linea("Preventas", todo, todo, null, 0);
    // el total de lo resuelto (validadas + rechazadas) con la misma apertura por días, en % de las preventas
    const resuelta = f => esVal(f) || rech(f);
    linea("Resueltas: validadas + rechazadas", resuelta, todo, "las preventas", 1, undefined, true, "Validadas + rechazadas (% de las preventas)", { abre: "res" });
    linea("Resueltas, mismo día", f => (val0(f) || rec0(f)), todo, "las preventas", 2, undefined, true, "Mismo día", { de: "res" });
    linea("Resueltas, D+1", f => (val1(f) || rec1(f)), todo, "las preventas", 2, undefined, true, "D+1", { de: "res" });
    linea("Resueltas, D+2 o más", f => (val2(f) || rec2(f)), todo, "las preventas", 2, undefined, true, "D+2 o más", { de: "res" });
    if (cnt(base, recAuto)) linea("Resueltas, sin fecha: cierre automático", recAuto, todo, "las preventas", 2, undefined, true, "Sin fecha: cierre automático (no firmó)", { de: "res" });
    linea("Resueltas, sin fecha", f => (valSF(f) || recSF(f)), todo, "las preventas", 2, undefined, true, "Sin fecha", { de: "res" });
    linea("Validadas", esVal, todo, "las preventas", 1, undefined, true, undefined, { abre: "val" });
    // cuánto demoró en validarse: así se sabe si un día todavía puede mejorar
    linea("Validada el mismo día", val0, todo, "las preventas", 2, undefined, true, "Mismo día", { de: "val" });
    linea("Validada al día siguiente", val1, todo, "las preventas", 2, undefined, true, "D+1", { de: "val" });
    linea("Validada a los 2 días o más", val2, todo, "las preventas", 2, undefined, true, "D+2 o más", { de: "val" });
    if (cnt(base, valSF)) linea("Validada sin fecha anotada", valSF, todo, "las preventas", 2, undefined, true, "Sin fecha", { de: "val" });
    linea("Rechazadas", rech, todo, "las preventas", 1, undefined, true, undefined, { abre: "rec" });
    linea("Rechazada el mismo día", rec0, todo, "las preventas", 2, undefined, true, "Mismo día", { de: "rec" });
    linea("Rechazada al día siguiente", rec1, todo, "las preventas", 2, undefined, true, "D+1", { de: "rec" });
    linea("Rechazada a los 2 días o más", rec2, todo, "las preventas", 2, undefined, true, "D+2 o más", { de: "rec" });
    if (cnt(base, recAuto)) linea("Rechazo automático: el cliente no firmó", recAuto, todo, "las preventas", 2, undefined, true, "Sin fecha: cierre automático (no firmó)", { de: "rec" });
    if (cnt(base, recSF)) linea("Rechazada sin fecha anotada", recSF, todo, "las preventas", 2, undefined, true, "Sin fecha", { de: "rec" });
    linea("Aún en revisión", rev, todo, "las preventas", 1);
    linea("Ventas en Scord (con cupo y orden)", conOrd, null, null, 1);
    if (cnt(base, sinScord)) linea("Validadas que no llegaron a Scord", sinScord, null, null, 2);
    const noInst = f => conOrd(f) && !inst(f);
    linea("Instaladas", inst, conOrd, "las ventas", 1);
    linea("No instaladas", noInst, conOrd, "las ventas", 1);
    linea("Anuladas: la venta se cayó", anu, conOrd, "las ventas", 2, undefined, true, "Anuladas: la venta se cayó");
    linea("En espera (stand by): parada", sby, conOrd, "las ventas", 2, undefined, true, "En espera (stand by): parada", { abre: "sby" });
    // Por qué se quedó parada. Manda el motivo del backlog del SIG (Estado Histórico de OS, script 73), que es el único
    // catálogo del porqué; si la orden no está en el backlog se usa la última observación de la mesa, y recién al final
    // queda "sin motivo anotado" (corrección del 19.12.2026: antes todo salía de la observación y el grueso quedaba vacío).
    const grSby = new Map();
    const moSby = f => f.bk || f.uo || "Sin motivo anotado";
    for (const f of base) if (sby(f)) { const g = moSby(f); grSby.set(g, (grSby.get(g) || 0) + 1); }
    // los 8 motivos más frecuentes, uno por fila; la cola junta queda en "Otros motivos" para no llenar la tabla
    const ordSby = [...grSby].sort((a, b) => b[1] - a[1]), topSby = new Set(ordSby.slice(0, 8).map(x => x[0]));
    for (const [g] of ordSby.slice(0, 8))
      linea("Stand by · " + g, f => sby(f) && moSby(f) === g, conOrd, "las ventas", 3, undefined, true, g, { de: "sby" });
    if (ordSby.length > 8)
      linea("Stand by · Otros motivos", f => sby(f) && !topSby.has(moSby(f)), conOrd, "las ventas", 3, undefined, true, "Otros motivos", { de: "sby" });
    // de quién es la pelota: lo dice el backlog del SIG (Comercial, RDC o PEXT)
    const areas = new Map();
    for (const f of base) if (sby(f) && f.ba) areas.set(f.ba, (areas.get(f.ba) || 0) + 1);
    for (const [ar] of [...areas].sort((a, b) => b[1] - a[1]))
      linea("Stand by · área " + ar, f => sby(f) && f.ba === ar, conOrd, "las ventas", 3, undefined, true, "Área responsable: " + ar, { de: "sby" });
    linea("Programadas: con fecha para instalar", prog, conOrd, "las ventas", 2, undefined, true, "Programadas: con fecha para instalar");
    if (cnt(base, sinF)) linea("Otro estado", sinF, conOrd, "las ventas", 2, undefined, true, "Otro estado");
    // detalle de la fila elegida: se abre debajo, con las mismas columnas
    let detalle = null;
    if (S.detEmb && OPC.has(S.detEmb)) {
      const rot = S.detEmb, { fn: sel, baseFn: selB, rotBase: selR } = OPC.get(S.detEmb), sub = base.filter(sel), tot = sub.length;
      const nMo = sub.filter(f => f.mo).length, nUo = sub.filter(f => f.uo).length;
      const modo = nMo >= sub.length / 2 ? "mo" : nUo >= sub.length * 0.15 ? "uo" : "canal";
      const cat = modo === "mo" ? (f => f.gm || "Sin motivo") : modo === "uo" ? (f => f.gu || "Sin observación registrada") : (f => llave(f, "canal"));
      const cat2 = modo === "mo" ? (f => f.mo || "Sin motivo") : modo === "uo" ? (f => f.uo || "Sin observación registrada") : null;
      const grs = new Map();
      for (const f of sub) { const k = cat(f); if (!grs.has(k)) grs.set(k, []); grs.get(k).push(f); }
      const AB = S.detAb || {}, fd = [], cq = (l, fn2) => cnt(l, f => sel(f) && fn2(f));
      const filaDet = (rotD, fn2, nivel, tg) => {
        fd.push(fila([{ t: rotD, cls: "izq", clic: tg || undefined, tip: tg ? "Abrir o cerrar sus motivos" : undefined },
          ...cols.map(cl => { const v = cq(cl.l, fn2); return { t: v ? n0(v) : "·", cls: cl.cls || "" }; }),
          { t: n0(cq(base, fn2)), cls: "st" }], nivel ? "sub n" + nivel : "n0"));
        if (nivel) return;
        fd.push(fila([{ t: "↳ % de " + selR, cls: "izq paso" },
          ...cols.map(cl => { const b2 = cnt(cl.l, selB); return { t: b2 ? pc(cq(cl.l, fn2) / b2) : "·", cls: ((cl.cls || "") + " paso").trim() }; }),
          { t: pc(cnt(base, selB) ? cq(base, fn2) / cnt(base, selB) : null), cls: "st paso" }]));
      };
      // los grupos vienen cerrados: se abren con su + y solo muestran los motivos que pesan
      for (const [k, l] of [...grs].sort((a, b) => b[1].length - a[1].length)) {
        const abre = !!cat2 && new Set(l.map(cat2)).size > 1, ab = abre && !!AB[k];
        filaDet((abre ? (ab ? "− " : "+ ") : "") + k, f => cat(f) === k, 0,
          abre ? () => { S.detAb = { ...AB, [k]: !ab }; pintar(); } : null);
        if (!ab) continue;
        const m2 = new Map();
        for (const f of l) m2.set(cat2(f), (m2.get(cat2(f)) || 0) + 1);
        const ord2 = [...m2].sort((a, b) => b[1] - a[1]), piso = Math.max(3, Math.round(l.length * 0.02));
        const resto = ord2.filter(([, n]) => n < piso).map(([m2k]) => m2k);
        for (const [k2, n2] of ord2) if (n2 >= piso) filaDet(k2, f => cat(f) === k && cat2(f) === k2, 1);
        if (resto.length) { const rs = new Set(resto);
          filaDet("Otros " + n0(resto.length) + " motivos", f => cat(f) === k && rs.has(cat2(f)), 1); }
      }
      const comoT = { mo: ", por motivo", uo: ", por la última observación de la mesa", canal: ", por canal" }[modo];
      detalle = tarjeta("Detalle de " + rot.toLowerCase() + ": " + n0(tot) + comoT,
        [tabla("n pn-horiz sin-orden", cab, fd)], "Clic en un grupo para ver sus motivos; los que casi no pasan se juntan en Otros. Clic otra vez en la fila de arriba para cerrar el detalle.");
    }
    const tj = tarjeta("Embudo diario: cada día de preventas y hasta dónde llegó", [botonesMeses(meses), tabla("n pn-horiz sin-orden", cab, filas)],
      "Abre un mes con su + para ver sus semanas, y una semana para ver sus días. Cada % va sobre su propia base: validadas, rechazadas y en revisión suman las preventas; instaladas, por instalar y anuladas suman las ventas. Casi toda validada entra a Scord, por eso ese paso va solo con su cantidad. De las ventas: instaladas + no instaladas dan 100%, y debajo se abre en qué quedó cada una que no se instaló. En espera de un mes ya cerrado es una venta que se cayó y no se anuló en el sistema. Debajo de validadas y de rechazadas va en cuántos días respondió la mesa: en las validadas manda la fecha de validación y en las rechazadas la última vez que la mesa tocó la preventa, porque el SIG no guarda la fecha del rechazo. La fecha de validación recién está completa desde octubre. Clic en el nombre de una fila para abrir su detalle.");
    if (!detalle) return tj;
    const fr = document.createDocumentFragment(); fr.append(tj, detalle); return fr;
  }

  function pagProceso(cuerpo) {
    const ct = X.cp;
    if (!ct || !X.pre.length) { cuerpo.append(c("div", "vacio", "Sin datos del SIG.")); return; }
    const kc = mk(ct.y, ct.m), mes = S.mes, enCurso = mes === kc;
    const corte = X.B.corte_pre, off = corte - minMes(kc);
    const prev = X.mesesPre.filter(m => m < mes).slice(-3).reverse();
    const meses = [mes, ...prev];
    // misma altura que Meta y avance: el mismo día calendario del mes y hasta la misma hora
    const nA = enCurso ? ct.d : 0, limH = enCurso ? ct.h * 60 + ct.mi : 1440;   // día calendario y misma hora
    const alt = m => m === kc || !nA ? null : { dia: Math.min(ct.d, diasMes(m)), lim: limH };
    const limDe = m => !enCurso ? Infinity : alt(m) ? minMes(m) + (alt(m).dia - 1) * 1440 + Math.min(alt(m).lim, 1439) : minMes(m) + off;
    const dentro = (f, m) => !enCurso || (alt(m) ? antesDe({ d: f.vd, min: f.vmin }, alt(m)) : f.tr < minMes(m) + off);
    // días elegidos en el filtro (del mes base): los mismos números de día en cada mes anterior; el avance se mide a la misma altura
    const dNum = diasSet ? new Set([...diasSet].filter(k => k.startsWith(mes)).map(k => +k.slice(8, 10))) : null;
    const lista = m => X.pre.filter(f => f.vm === m && pasa(f.dim) && (!dNum || dNum.has(f.vd)) && okW(f.vw) && okHora(f.vmin) && dentro(f, m));
    const L = Object.fromEntries(meses.map(m => [m, lista(m)]));
    const R = Object.fromEntries(meses.map(m => [m, etapasPre(L[m], limDe(m))]));
    const a = R[mes], b = prev.length ? R[prev[0]] : null, nb = prev.length ? MESC[parte(prev[0])[1]].toLowerCase() : "";
    const rango = dNum && dNum.size ? (dNum.size === 1 ? "del día " + [...dNum][0] : "del " + Math.min(...dNum) + " al " + Math.max(...dNum)) : "";
    const alTxt = (rango ? "preventas " + rango + " · " : "") + (enCurso ? "avance al " + ddmm(kc, ct.d) + " " + hhmm(ct) : "mes completo");
    // indicadores
    const kp = c("div", "pn-kpis");
    kp.append(kpi("Preventas", n0(a.pre), b ? "vs " + nb + " " + flecha(varP(a.pre, b.pre)) : "", ""));
    PASOS_P.forEach((p, i) => {
      const t = tasaP(a, p), tb = b ? tasaP(b, p) : null, d = t !== null && tb !== null ? t - tb : null;
      kp.append(kpi(i === 3 ? "De 100 preventas, instaladas" : p[2], i === 3 ? (t === null ? "—" : String(Math.round(t * 100))) : pc(t),
        b && tb !== null ? nb + " " + (i === 3 ? Math.round(tb * 100) : pc(tb)) + (d === null ? "" : " · " + (d >= 0 ? "▲ " : "▼ ") + Math.abs(Math.round(d * 100)) + " pts") : "",
        d === null ? "" : d <= -0.02 ? "mal" : d >= 0.02 ? "ok" : "medio"));
    });
    cuerpo.append(kp);
    let peor = -1;
    if (b) { let mn = Infinity; [0, 1, 2].forEach(i => { const d = (tasaP(a, PASOS_P[i]) ?? 0) - (tasaP(b, PASOS_P[i]) ?? 0); if (d < mn) { mn = d; peor = i; } }); }
    const cabP = [[{ t: "Paso", cls: "izq" }, { t: MESC[parte(mes)[1]], cls: "st" }, ...prev.flatMap(m => [{ t: MESC[parte(m)[1]] }, { t: "Var. " + MESC[parte(m)[1]].toLowerCase() }])]];
    // etapas y, entre cada una, el % que pasa: la comparación se lee de arriba hacia abajo
    const filasP = [];
    ETAPAS_P.forEach(([k, nom], i) => {
      filasP.push(fila([{ t: nom, cls: "izq" }, { t: n0(a[k]), cls: "st" },
        ...prev.flatMap(m => [{ t: n0(R[m][k]), cls: "tenue" }, R[m][k] >= 3 ? vcel(varP(a[k], R[m][k])) : { t: "—" }])]));
      if (i < 3) { const p = PASOS_P[i];
        filasP.push(fila([{ t: "↳ % " + p[2].toLowerCase(), cls: "izq paso" }, { t: pc(tasaP(a, p)), cls: "st paso" },
          ...prev.flatMap((m, j) => [{ t: pc(tasaP(R[m], p)), cls: "tenue paso" }, vpts(tasaP(a, p), tasaP(R[m], p), i === peor && j === 0)])])); }
    });
    filasP.push(fila([{ t: "De 100 preventas, instaladas", cls: "izq" }, { t: String(Math.round((tasaP(a, PASOS_P[3]) || 0) * 100)), cls: "st" },
      ...prev.flatMap(m => [{ t: String(Math.round((tasaP(R[m], PASOS_P[3]) || 0) * 100)), cls: "tenue" }, vpts(tasaP(a, PASOS_P[3]), tasaP(R[m], PASOS_P[3]))])], "total"));
    cabP[0][0] = { t: "Etapa y % que pasa", cls: "izq" };
    // ---- el embudo nivel a nivel por día, semana o mes (mismo formato que Rechazos y Tiempo)
    if (!esJer()) S.seg = "canal";
    const base = X.pre.filter(f => pasa(f.dim) && S.meses.includes(f.vm) && f.vd >= S.d1 && f.vd <= S.d2 && okDia(f.vm, f.vd) && okW(f.vw) && okHora(f.vmin));
    if (!base.length) { cuerpo.append(c("div", "vacio", "No hay preventas con estos filtros.")); return; }
    const cnt = (l, fn) => { let n = 0; for (const f of l) if (fn(f)) n++; return n; };
    const enRev = f => f.ev === 1 || f.ev === 2, esVal = f => f.ev === 0, conOrd = f => esVal(f) && conOrden(f), inst = f => conOrd(f) && instPre(f);
    const qq = (x, y) => y ? x / y : null;
    // flujo de la selección: preventas → validadas → con cupo y orden en Scord → instaladas, y a dónde se va el que no pasa
    const PF = pasosPre(base);
    const flujo = c("div", "emb-flujo");
    const pasoF = (num, rot, n, sub, finF) => { const x = c("div", "emb-paso" + (finF ? " fin" : "")); x.append(c("small", null, num), c("b", null, n0(n)), c("span", null, rot), c("em", null, sub)); return x; };
    const flechaF = (p, tono, fugas) => { const x = c("div", "emb-flecha"); x.append(c("strong", "pasa " + tono, "pasa " + pc(p)), c("i", null, "→"));
      for (const [txt, n] of fugas) if (n) x.append(c("span", "fuga", "−" + n0(n) + " " + txt)); return x; };
    flujo.append(pasoF("1", "Preventas en el SIG", PF.reg, "registradas"),
      flechaF(qq(PF.val, PF.reg), tPaso(qq(PF.val, PF.reg), 0.7, 0.6), [["rechazadas", PF.rech], ["aún en revisión", PF.mesa]]),
      pasoF("2", "Validadas", PF.val, pc(qq(PF.val, PF.reg)) + " de las preventas"),
      flechaF(qq(PF.ord, PF.val), tPaso(qq(PF.ord, PF.val), 0.9, 0.8), [["en espera (stand by)", PF.sb], ["sin cupo", PF.sinCupo]]),
      pasoF("3", "Con cupo y orden en Scord", PF.ord, pc(qq(PF.ord, PF.reg)) + " de las preventas"),
      flechaF(qq(PF.ins, PF.ord), tPaso(qq(PF.ins, PF.ord), 0.9, 0.8), [["por instalar", PF.pend], ["anuladas", PF.anu]]),
      pasoF("4", "Instaladas", PF.ins, pc(qq(PF.ins, PF.reg)) + " de las preventas", true));
    // qué tasa se sigue en el tiempo
    const VIS = {
      punta: { nombre: "Instaladas", color: "#443F8F", den: "Preventas", fn: l => [cnt(l, inst), l.length],
               pend: l => cnt(l, f => enRev(f) || (esVal(f) && !instPre(f) && f.sc !== 2 && (f.sc === 1 || f.ec === 1))), txtPend: "preventas aún en camino (en revisión o por instalar)" },
      val: { nombre: "Validadas", color: "#1F9BB0", den: "Preventas", fn: l => [cnt(l, esVal), l.length], pend: l => cnt(l, enRev), txtPend: "preventas en revisión" },
      ord: { nombre: "Con cupo y orden", color: "#8F8BC9", den: "Validadas", fn: l => [cnt(l, conOrd), cnt(l, esVal)],
             pend: l => cnt(l, f => esVal(f) && !conOrden(f) && f.ec !== 2), txtPend: "validadas aún sin cupo" },
      ins: { nombre: "Instaladas", color: "#B88A0B", den: "Ventas con orden", fn: l => [cnt(l, inst), cnt(l, conOrd)],
             pend: l => cnt(l, f => conOrd(f) && !instPre(f) && f.sc !== 2), txtPend: "ventas por instalar" },
      rech: { nombre: "Rechazadas", color: "#C0392B", den: "Preventas", fn: l => [cnt(l, f => f.ev === 3), l.length],
              pend: l => cnt(l, enRev), txtPend: "preventas en revisión" } };
    const vistaP = VIS[S.vistaProc] && S.vistaProc !== "ord" ? S.vistaProc : "punta", V = VIS[vistaP];
    const selV = c("div", "pn-chips pn-vistas");
    for (const [k, txt] of [["punta", "De punta a punta"], ["val", "Validadas"], ["rech", "Rechazadas"], ["ins", "Instalación"]]) {
      const bt = c("button", vistaP === k ? "on" : "", txt); bt.type = "button";
      bt.addEventListener("click", () => { S.vistaProc = k; pintar(); });
      selV.append(bt);
    }
    const partesP = [{ nombre: "1 · Validación", fn: VIS.val.fn }, { nombre: "2 · Cupo y orden", fn: VIS.ord.fn }, { nombre: "3 · Instalación", fn: VIS.ins.fn }];
    const detalleP = [
      { nombre: "1 · Validadas, sobre las preventas", fn: VIS.val.fn, hijos: [
        { nombre: "Rechazadas", fn: l => [cnt(l, f => f.ev === 3), l.length] }, { nombre: "Aún en revisión", fn: l => [cnt(l, enRev), l.length] }] },
      { nombre: "2 · Con cupo y orden en Scord, sobre las validadas", fn: VIS.ord.fn, hijos: [
        { nombre: "En espera (stand by)", fn: l => [cnt(l, f => esVal(f) && !conOrden(f) && f.ec === 2), cnt(l, esVal)] },
        { nombre: "Sin cupo", fn: l => [cnt(l, f => esVal(f) && !conOrden(f) && f.ec !== 2), cnt(l, esVal)] }] },
      { nombre: "3 · Instaladas, sobre las ventas con orden", fn: VIS.ins.fn, hijos: [
        { nombre: "Por instalar", fn: l => [cnt(l, f => conOrd(f) && !instPre(f) && f.sc !== 2), cnt(l, conOrd)] },
        { nombre: "Anuladas en Scord", fn: l => [cnt(l, f => conOrd(f) && !instPre(f) && f.sc === 2), cnt(l, conOrd)] }] }];
    const TD = tendencia({ lista: base, dia: f => [f.vm, f.vd], corte: [mk(ct.y, ct.m), ct.d], principal: V, bajoBueno: vistaP === "rech", den: V.den,
      partes: vistaP === "punta" ? partesP : null, txtPartes: "cada paso sobre el anterior", pendientes: V.pend, txtPend: V.txtPend,
      detalle: detalleP, detalleEnOrden: true, nomDetalle: "Paso del embudo", casosDetalle: "Pasan", tituloDetalle: "El embudo nivel a nivel",
      totalDetalle: "De punta a punta: instaladas sobre las preventas", fnTotal: VIS.punta.fn,
      notaDetalle: "Cada fila es un paso del embudo: el % que pasa sobre el paso anterior en ese periodo y, debajo, a dónde se va el que no pasa (sobre la misma base). Rojo: peor que el promedio de ese mismo paso; verde: mejor. Haz clic en un canal, jefe, supervisor o vendedor en la tabla de arriba para ver solo su embudo." });
    const msP = S.meses.filter(m => X.mesesPre.includes(m));
    const perP = rangoTxt() ? " · " + rangoTxt() : msP.length > 1 ? " · preventas de " + MESC[parte(msP[0])[1]].toLowerCase() + " a " + MESC[parte(msP[msP.length - 1])[1]].toLowerCase() : msP.length ? " · preventas de " + nombreMes(msP[0]).toLowerCase() : "";
    const titV = { punta: "De 100 preventas, instaladas", val: "Validación: validadas sobre las preventas", ord: "Cupo y orden: validadas que pasan a Scord", rech: "Rechazo: rechazadas sobre las preventas", ins: "Instalación: ventas con orden que se instalan" }[vistaP];
    const porP = " por " + NOM_T[TD.gr][0];
    const ctrl = c("div", "pn-ctrl"); ctrl.append(selV, selGrupo());
    cuerpo.append(embudoDiario(base, cnt, esVal, conOrd, inst), tarjeta("El embudo de punta a punta" + perP, flujo, "Cada preventa en el paso al que llegó. Debajo de cada flecha, a dónde se fue la que no pasó."),
      conclusiones("Cómo viene: " + titV.toLowerCase() + porP, TD.leer),
      tarjeta(titV + porP + perP, [ctrl, TD.graf], ""),
      ...(TD.grafPartes ? [tarjeta("Cada paso del embudo" + porP, TD.grafPartes, "Cada línea: el % que pasa ese paso sobre el anterior. El tramo punteado del final todavía tiene preventas en camino: su % va a subir.")] : []),
      tarjeta(titV + porP + " · " + nomCol().toLowerCase(), [TD.botP, TD.tabla], ""));
    const topSB = topStandBy(base, perP);
    if (topSB) cuerpo.append(topSB);
  }

  // ---------------------------------------------------------------- página: por zona (departamento ▸ provincia ▸ distrito)
  // Preventas (SIG, por fecha de registro), ventas (Scord sin anuladas, por fecha de venta) e instaladas (Scord, por fecha de
  // instalación): cada una en su propia fecha. Scord y el SIG traen provincia y distrito; el departamento sale de la provincia
  // (script 38). Pedido de Luis, 09.12.2026.
  const MED_Z = [["pre", "Preventas", "#1F9BB0", "31, 155, 176", "Prev."], ["vent", "Ventas", "#E09B00", "248, 195, 44", "Vent."],
                 ["inst", "Instaladas", "#443F8F", "68, 63, 143", "Inst."]];
  const nodoZ = () => ({ hijos: new Map(), n: { pre: 0, vent: 0, inst: 0 }, p: { pre: new Map(), vent: new Map(), inst: new Map() } });
  function eventosZona() {
    const ok = (m, d, min, w) => S.meses.includes(m) && d >= S.d1 && d <= S.d2 && okDia(m, d) && okHora(min) && okW(w);
    const out = { pre: [], vent: [], inst: [] };
    for (const f of X.pre) if (pasa(f.dim) && ok(f.vm, f.vd, f.vmin, f.vw)) out.pre.push({ z: f.z, m: f.vm, d: f.vd });
    for (const f of X.filas) {
      if (!pasa(f.dim)) continue;
      if (f.e !== 2 && ok(f.vm, f.vd, f.vmin, f.vw)) out.vent.push({ z: f.z, m: f.vm, d: f.vd });
      if (f.e === 0 && f.im && ok(f.im, f.idd, f.imin, f.iw)) out.inst.push({ z: f.z, m: f.im, d: f.idd });
    }
    return out;
  }
  // árbol departamento ▸ provincia ▸ distrito con el total y el conteo por periodo de cada medida
  function arbolZona(E, perDe) {
    const raizZ = nodoZ();
    for (const [k] of MED_Z) for (const e of E[k]) {
      const p = perDe(e), sumar = x => { x.n[k]++; x.p[k].set(p, (x.p[k].get(p) || 0) + 1); };
      let nd = raizZ; sumar(nd);
      for (const nom of e.z) { if (!nd.hijos.has(nom)) nd.hijos.set(nom, nodoZ()); nd = nd.hijos.get(nom); sumar(nd); }
    }
    return raizZ;
  }
  // etapa de las tablas: una a la vez, como en Meta y avance (pedido de Luis, 09.12)
  const ET_Z = [["inst", "Instaladas"], ["vent", "Ventas"], ["pre", "Preventas"]];
  const corteEt = et => et === "inst" ? X.ci : et === "pre" ? X.cp : X.cv;
  function selEtZona(et) {
    const x = c("div", "pn-chips pn-vistas");
    x.append(c("span", "pn-chips-t", "Etapa"));
    for (const [k, txt] of ET_Z) {
      const b = c("button", et === k ? "on" : "", txt); b.type = "button";
      b.addEventListener("click", () => { S.zEt = k; pintar(); });
      x.append(b);
    }
    return x;
  }
  const filaArbol = (celdas, nivel, ab, cls) => fila(celdas, ((cls || "") + (cls === "total" ? "" : nivel ? " sub n" + nivel : " n0") + (ab ? " abierta" : "")).trim());
  // recorre departamento ▸ provincia ▸ distrito, del más grande al más chico; linea(nombre, nodo, nivel, id, hijos) devuelve si está abierto
  function recorrerZona(raizN, peso, linea) {
    const orden = m => [...m].sort((a, b) => peso(b[1]) - peso(a[1]) || a[0].localeCompare(b[0]));
    for (const [dep, a] of orden(raizN.hijos)) {
      if (!linea(dep, a, 0, "z › " + dep, true)) continue;
      for (const [prov, b] of orden(a.hijos)) {
        if (!linea(prov, b, 1, "z › " + dep + " › " + prov, true)) continue;
        for (const [dist, nd] of orden(b.hijos)) linea(dist, nd, 2, "z › " + dep + " › " + prov + " › " + dist, false);
      }
    }
  }
  // avance del mes por zona, igual que "Avance y proyección del mes" de Meta: meses anteriores a la misma altura, el mes completo
  // contra los meses cerrados y la proyección. Mira el mes entero (no los filtros de días ni hora); sí canal, jefe, supervisor y vendedor.
  function avanceZona(mes, et) {
    const esI = et === "inst", esP = et === "pre";
    const fuente = esP ? X.pre : X.filas, ev = esP ? (f => ({ m: f.vm, d: f.vd, min: f.vmin })) : evento(!esI);
    const disponibles = esI ? X.B.meses_inst : esP ? X.mesesPre : X.B.meses_venta;
    const cerrados = disponibles.filter(m => m < mes).slice(-3), ct = corteEt(et);
    const enMes = !!ct && mk(ct.y, ct.m) === mes, AM = alturaMes(mes, ct, enMes), { dia, d1 } = AM;
    // cada nodo guarda sus listas como Meta (A: ventana elegida, P: desde el día 1, C/H/Q por mes cerrado)
    const nodo = () => { const L = { hijos: new Map(), A: [], P: [] }; cerrados.forEach(m => { L["C" + m] = []; L["H" + m] = []; L["Q" + m] = []; }); return L; };
    const raizA = nodo();
    for (const f of fuente) {
      if (!f.dim || !f.z || !pasa(f.dim)) continue;
      const e = ev(f); if (!e || (e.m !== mes && !cerrados.includes(e.m))) continue;
      let nd = raizA; AM.repartir(e, f, nd);
      for (const nom of f.z) { if (!nd.hijos.has(nom)) nd.hijos.set(nom, nodo()); nd = nd.hijos.get(nom); AM.repartir(e, f, nd); }
    }
    const listasDe = nd => { const o = {}; for (const k in nd) if (k !== "hijos") o[k] = nd[k]; return o; };
    AM.fijarTotal(listasDe(raizA));
    const parteZ = parteEsperada(mes === X.B.mes ? unidades() : [], et, null, mes, ct, AM);   // la curva del total (las zonas no tienen cuota)
    const proyDe = nd => AM.proyectar(listasDe(nd), parteZ);
    const nC = cerrados.length, rec = cerrados.slice().reverse(), mc = m => MESC[parte(m)[1]], mcl = m => mc(m).toLowerCase();
    const totP = proyDe(raizA) || 1, nomEt = ET_Z.find(x => x[0] === et)[1].toLowerCase();
    const cab = [[{ t: "Departamento › provincia › distrito", cls: "izq", rows: 2 },
      { t: rotAvance(AM, mes, ct, "Avance"), span: 2 * nC + 1, cls: "st" },
      { t: "Mes completo (meses cerrados y " + (enMes ? "proyección" : "el mes") + ")", span: 2 * nC + 2, cls: "corte" }],
      [...cerrados.map(m => ({ t: mc(m) })), { t: mc(mes), cls: "st" }, ...rec.map(m => ({ t: "vs " + mcl(m) })),
        ...cerrados.map((m, i) => ({ t: mc(m), cls: i ? "" : "corte" })), { t: (enMes ? "Proy. " : "") + mcl(mes), cls: nC ? "st" : "st corte" },
        ...rec.map(m => ({ t: "vs " + mcl(m) })), { t: "% del total" }]];
    const varC = (a, v, tot) => v >= 3 || tot ? vcel(varP(a, v)) : { t: "—" };
    const filasA = [];
    const linea = (nom, nd, nivel, id, hijos, cls) => {
      const tot = cls === "total", ab = hijos && abierto(id), pr = proyDe(nd);
      const alt = cerrados.map(m => nd["H" + m].length), cer = cerrados.map(m => nd["C" + m].length);
      filasA.push(filaArbol([{ t: nom, cls: "izq", nodo: tot ? undefined : { id, nivel, hijos, ab } },
        ...alt.map(v => ({ t: n0(v), cls: "tenue" })), { t: n0(nd.A.length), cls: "st" }, ...alt.slice().reverse().map(v => varC(nd.A.length, v, tot)),
        ...cer.map((v, i) => ({ t: n0(v), cls: i ? "tenue" : "tenue corte" })), { t: n0(pr), cls: nC ? "st" : "st corte" },
        ...cer.slice().reverse().map(v => varC(pr, v, tot)), { t: pc(pr / totP) }], nivel, ab, cls));
      return ab;
    };
    recorrerZona(raizA, proyDe, linea);
    linea("Total", raizA, 0, "z › total", false, "total");
    const nota = (enMes ? (AM.recorte ? "Avance hasta el fin del " + ddmm(mes, dia) + (AM.porDias ? " (filtro de días). " : " (último día cerrado; el día en curso no entra hasta cerrar). ") : "Corte de " + nomEt + ": " + ddmm(mes, dia) + " " + hhmm(ct) + ". ") : "") +
      (enMes ? "Avance: los meses anteriores a la misma altura (del " + d1 + " al " + dia + " de cada mes, días calendario" + (!AM.recorte ? ", hasta la misma hora" : ", días completos") + "). " +
        "Proyección: lo que va del mes hasta el " + ddmm(mes, AM.diaP) + " (el último día cerrado; el día en curso no entra) ÷ la parte de la cuota que la curva del objetivo del total esperaba hasta ese día (la misma de Meta)." : "") +
      "Variación con 3 o más en el mes de comparación. Haz clic en el encabezado de una columna para ordenar. Respeta canal, jefe, supervisor, vendedor y el filtro de días (del … al …); no el de hora.";
    return { tabla: tabla("n ajusta", cab, filasA), nota };
  }
  // por periodo: los meses en columnas con su variación contra el mes anterior; + abre el mes en semanas o días
  function periodoZona(E, et, gr) {
    const sub = gr === "dia" ? "dia" : "sem", ct = corteEt(et), enCm = ct ? mk(ct.y, ct.m) : null;
    const nodo = () => ({ hijos: new Map(), n: 0, m: new Map(), s: new Map() });
    const raizP = nodo();
    for (const e of E[et]) {
      const ks = periodoDe(e.m, e.d, sub), sumar = nd => { nd.n++; nd.m.set(e.m, (nd.m.get(e.m) || 0) + 1); nd.s.set(ks, (nd.s.get(ks) || 0) + 1); };
      let nd = raizP; sumar(nd);
      for (const nom of e.z) { if (!nd.hijos.has(nom)) nd.hijos.set(nom, nodo()); nd = nd.hijos.get(nom); sumar(nd); }
    }
    const meses = [...raizP.m.keys()].sort(), AB = S.perAb || {}, abiertoZ = m => !!AB["Z|" + m];
    const subDe = m => [...raizP.s.keys()].filter(k => k.slice(0, 7) === m).sort();
    const cols = [], h1 = [], h2 = [], dos = meses.some(abiertoZ);
    meses.forEach((m, i) => {
      const enC = m === enCm, rot = nombreMes(m) + (enC ? "*" : "");
      if (abiertoZ(m)) {
        const ss = subDe(m);
        ss.forEach(k => { cols.push({ s: k }); h2.push({ t: sub === "sem" ? rotP(k, "sem").replace(" al ", "–") : ddmm(m, +k.slice(8, 10)), cls: sub === "dia" && dow(m, +k.slice(8, 10)) === 0 ? "dom" : "" }); });
        cols.push({ m, cls: "mesg" }); h2.push({ t: "Total", cls: "mesg" });
        h1.push({ t: rot, span: ss.length + 1, perTg: { id: "Z|" + m, ab: true }, cls: "mesg" });
      } else { cols.push({ m, cls: "mesg" }); h1.push({ t: rot, rows: dos ? 2 : 1, perTg: { id: "Z|" + m, ab: false }, cls: "mesg" }); }
      if (i > 0 && !enC) { cols.push({ v: m, prev: meses[i - 1] }); h1.push({ t: "vs " + MESC[parte(meses[i - 1])[1]].toLowerCase(), rows: dos ? 2 : 1 }); }
    });
    const ultCerr = meses.filter(m => m !== enCm).slice(-1)[0];
    const cab = [[{ t: "Departamento › provincia › distrito", cls: "izq", rows: dos ? 2 : 1 }, ...h1,
      { t: "Total", cls: "st", rows: dos ? 2 : 1 }, { t: "% del total", cls: "st", rows: dos ? 2 : 1 }]];
    if (dos) cab.push(h2);
    const L = MED_Z.find(x => x[0] === et), totN = raizP.n || 1, filasP = [];
    const linea = (nom, nd, nivel, id, hijos, cls) => {
      const tot = cls === "total", ab = hijos && abierto(id);
      const topeM = Math.max(1, ...meses.filter(m => m !== enCm).map(m => nd.m.get(m) || 0));
      const celdas = cols.map(col => {
        if (col.v) { const a = nd.m.get(col.v) || 0, b = nd.m.get(col.prev) || 0; return b >= 3 || tot ? vcel(varP(a, b)) : { t: "—", cls: "tenue" }; }
        if (col.s) { const v = nd.s.get(col.s) || 0; return { t: v ? n0(v) : "·", cls: v ? "" : "tenue" }; }
        const v = nd.m.get(col.m) || 0, enC = col.m === enCm;
        return { t: v ? n0(v) : "·", cls: ((v ? "" : "tenue") + " " + col.cls + (enC ? " tenue" : "")).trim(), bg: enC ? null : calor(v, topeM, L[3]) };
      });
      filasP.push(filaArbol([{ t: nom, cls: "izq", nodo: tot ? undefined : { id, nivel, hijos, ab } }, ...celdas,
        { t: n0(nd.n), cls: "st" }, { t: pc(nd.n / totN), cls: "st" }], nivel, ab, cls));
      return ab;
    };
    recorrerZona(raizP, nd => ultCerr ? nd.m.get(ultCerr) || 0 : nd.n, linea);
    linea("Total", raizP, 0, "z › total", false, "total");
    const tb = tabla("n pn-horiz", cab, filasP);
    requestAnimationFrame(() => { const w = tb.parentElement; if (w) w.scrollLeft = w.scrollWidth; });
    const bot = c("div", "pn-chips pn-vistas");
    for (const [ab, txt] of [[true, "+ Abrir meses"], [false, "− Cerrar meses"]]) {
      const b = c("button", meses.every(m => abiertoZ(m) === ab) ? "on" : "", txt); b.type = "button";
      b.addEventListener("click", () => { S.perAb = { ...(S.perAb || {}), ...Object.fromEntries(meses.map(m => ["Z|" + m, ab])) }; pintar(); });
      bot.append(b);
    }
    return { tabla: tb, bot, sub };
  }
  // lectura: Pareto de distritos, peso por provincia, y quién sube y quién baja en el último periodo cerrado
  function lecturaZona(raizZ, ks, lead, gr, enC, corta) {
    const L = MED_Z.find(m => m[0] === lead), nomL = L[1].toLowerCase(), leer = [];
    const nomN = n => n === 1 ? nomL.replace(/s$/, "") : nomL, deRef = t => t.startsWith("el ") ? "del " + t.slice(3) : "de " + t;
    const hojas = [];
    for (const [dep, a] of raizZ.hijos) for (const [prov, b] of a.hijos) for (const [dist, nd] of b.hijos) hojas.push({ dep, prov, dist, nd });
    const rep = contar(hojas, h => h.dist), nomH = h => h.dist + (rep.get(h.dist) > 1 ? " (" + h.prov + ")" : "");
    const tot = raizZ.n[lead], conL = hojas.filter(h => h.nd.n[lead] > 0).sort((x, y) => y.nd.n[lead] - x.nd.n[lead]);
    if (tot) {
      let acum = 0, n70 = 0;
      for (const h of conL) { acum += h.nd.n[lead]; n70++; if (acum >= 0.7 * tot) break; }
      leer.push([{ b: n0(n70) + " de " + n0(conL.length) + " distritos" }, " hacen el 70% de las " + nomL + " (" + n0(acum) + " de " + n0(tot) + "). Los que más pesan: ",
        ...conL.slice(0, 3).flatMap((h, i) => [i ? ", " : "", { b: nomH(h) }, " " + pc(h.nd.n[lead] / tot)]), "."]);
      const provs = [];
      for (const [, a] of raizZ.hijos) for (const [prov, b] of a.hijos) provs.push([prov, b.n[lead]]);
      provs.sort((x, y) => y[1] - x[1]);
      if (provs.length > 1) leer.push(["Por provincia: ", ...provs.filter(x => x[1]).slice(0, 5).flatMap(([prov, n], i) => [i ? ", " : "", { b: prov + " " + pc(n / tot) }]), " de las " + nomL + "."]);
    }
    // último periodo cerrado contra su referencia (día: el mismo día de la semana de hasta 4 semanas antes)
    const val = (nd, k) => nd.p[lead].get(k) || 0, dk = k => dow(k.slice(0, 7), +k.slice(8, 10));
    const cerr = ks.filter(k => k !== enC && !corta(k) && val(raizZ, k) > 0 && (gr !== "dia" || esVenta(k.slice(0, 7), +k.slice(8, 10))));
    if (cerr.length >= 2) {
      const u = cerr[cerr.length - 1], refKs = gr === "dia" ? cerr.filter(k => k < u && dk(k) === dk(u)).slice(-4) : [cerr[cerr.length - 2]];
      if (refKs.length) {
        const refTxt = gr !== "dia" ? rotP(refKs[0], gr, true) : refKs.length === 1 ? "el " + DL[dk(u)] + " anterior" : "el promedio de los " + refKs.length + " " + DLP[dk(u)] + " anteriores";
        const refDe = nd => Math.round(refKs.reduce((s2, k) => s2 + val(nd, k), 0) / refKs.length);
        const a = val(raizZ, u), b = refDe(raizZ), v = varP(a, b);
        const nd = k => finSem(k) - +k.slice(8, 10) + 1, dias = gr === "sem" && nd(u) !== nd(refKs[0]) ? " (" + nd(u) + " días contra " + nd(refKs[0]) + ": la semana que cruza el fin de mes se parte en dos)" : "";
        leer.push([cap(rotP(u, gr, true)) + ": ", { b: n0(a) + " " + nomN(a) }, " contra " + n0(b) + " " + deRef(refTxt) + " ", { b: flecha(v), cls: clsVar(v) }, dias + "."]);
        const MIN_Z = { dia: 3, sem: 10, mes: 30 }[gr];
        const xs = hojas.map(h => ({ h, a: val(h.nd, u), b: refDe(h.nd) })).filter(x => Math.max(x.a, x.b) >= MIN_Z).map(x => ({ ...x, d: x.a - x.b }));
        const suben = xs.filter(x => x.d > 0).sort((x, y) => y.d - x.d).slice(0, 2), bajan = xs.filter(x => x.d < 0).sort((x, y) => x.d - y.d).slice(0, 2);
        const txt = x => nomH(x.h) + " (" + n0(x.b) + " → " + n0(x.a) + ")";
        const frag = [];
        if (suben.length) frag.push("sube más ", ...suben.flatMap((x, i) => [i ? " y " : "", { b: txt(x), cls: "ok" }]));
        if (bajan.length) frag.push(frag.length ? "; baja más " : "baja más ", ...bajan.flatMap((x, i) => [i ? " y " : "", { b: txt(x), cls: "mal" }]));
        if (frag.length) leer.push(["Por distrito, contra " + refTxt + ": ", ...frag, " (distritos con " + MIN_Z + " o más " + nomL + " en alguno de los dos)."]);
      }
    }
    if (enC && ks.includes(enC)) leer.push([cap(rotP(enC, gr, true)) + " (en curso) va en ", { b: n0(val(raizZ, enC)) + " " + nomN(val(raizZ, enC)) }, "; todavía no es comparable."]);
    return leer;
  }
  function pagZona(cuerpo) {
    const E = eventosZona(), gr = grEf();
    if (!E.pre.length && !E.vent.length && !E.inst.length) { cuerpo.append(c("div", "vacio", "No hay preventas, ventas ni instaladas con estos filtros.")); return; }
    const et = S.zEt || "vent", lead = et, nomL = ET_Z.find(x => x[0] === et)[1];
    const perDe = e => periodoDe(e.m, e.d, gr), enC = periodoDe(mk(X.cv.y, X.cv.m), X.cv.d, gr);
    const corta = k => gr === "sem" && finSem(k) - +k.slice(8, 10) < 2;  // pedazo de semana de 1 o 2 días: no va al gráfico
    const ks = [...new Set(MED_Z.flatMap(([k]) => E[k].map(perDe)))].sort();
    const raizZ = arbolZona(E, perDe);
    const porN = " por " + NOM_T[gr][0];
    const hojas = [];
    for (const [, a] of raizZ.hijos) for (const [, b] of a.hijos) for (const [, nd] of b.hijos) hojas.push(nd.n[lead]);
    hojas.sort((x, y) => y - x);
    let acum = 0, n70 = 0;
    for (const v of hojas) { if (!v) break; acum += v; n70++; if (acum >= 0.7 * raizZ.n[lead]) break; }
    const kp = c("div", "pn-kpis");
    kp.append(...MED_Z.map(m => kpi(m[1], n0(raizZ.n[m[0]]), m[0] === "pre" ? "registradas en el SIG" : m[0] === "vent" ? "órdenes en Scord, sin anuladas" : "activadas en Scord")),
      kpi("Distritos con " + nomL.toLowerCase(), n0(hojas.filter(Boolean).length), n0(n70) + " hacen el 70%"));
    const ksG = ks.filter(k => !corta(k) && k !== enC);
    const graf = ksG.length < 2 ? c("div", "vacio", "Elige más días o meses para ver la tendencia.") :
      lineas(MED_Z.map(([k, nom, col]) => ({ vals: ksG.map(p => raizZ.p[k].get(p) || 0), color: col, nombre: nom, ancho: k === lead ? 2.8 : 1.8, rotular: k === lead })),
        ksG.map(k => gr === "sem" ? rotP(k, gr).replace(" al ", " al\n") : rotP(k, gr)), 240,
        { px: gr === "sem" ? Math.max(52, pxDia(ksG.length)) : pxDia(ksG.length), paso: ksG.length > 45 ? 2 : 1, nombres: ksG.map(k => cap(rotP(k, gr, true))) });
    const av = avanceZona(S.mes, et), pz = periodoZona(E, et, gr);
    const ctrlP = c("div", "pn-ctrl"); ctrlP.append(selEtZona(et), selGrupo(), pz.bot);
    cuerpo.append(kp,
      conclusiones("Dónde se vende" + porN, lecturaZona(raizZ, ks, lead, gr, enC, corta)),
      tarjeta("Avance y proyección del mes por departamento, provincia y distrito · " + nomL, [selEtZona(et), av.tabla], av.nota),
      tarjeta("Preventas, ventas e instaladas" + porN, [selGrupo(), graf], "Cada " + NOM_T[gr][0] + " con su propia fecha: preventas por registro en el SIG, ventas por fecha de venta en Scord (sin anuladas) e instaladas por fecha de activación. Los tres flujos no son las mismas órdenes: una instalada de hoy pudo venderse ayer. El " + NOM_T[gr][0] + " en curso no se grafica hasta cerrar" + (gr === "sem" ? "; la semana que cruza el fin de mes se parte en dos." : ".")),
      tarjeta(nomL + " por mes y por departamento, provincia y distrito", [ctrlP, pz.tabla],
        "Cada mes con su total y su variación contra el mes anterior (con 3 o más en ese mes). Usa + en un mes para ver sus " + (pz.sub === "dia" ? "días" : "semanas") + " (Agrupar por cambia entre semanas y días) y ▸ para abrir un departamento o una provincia. Haz clic en el encabezado de una columna para ordenar. El color marca, dentro de cada fila, los meses más altos. El departamento sale de la provincia (ni Scord ni el SIG lo traen). * en curso: sin variación (está en la tabla de avance)."));
  }

  // ---------------------------------------------------------------- página: pulso del día
  function diaAnterior(k, d) {
    let [y, m] = parte(k); let dd = d;
    for (let i = 0; i < 10; i++) {
      dd -= 1;
      if (dd < 1) { m -= 1; if (m < 1) { m = 12; y -= 1; } dd = diasMes(mk(y, m)); }
      if (esVenta(mk(y, m), dd)) return [mk(y, m), dd];
    }
    return [k, d - 1];
  }
  function curvaHora(lista, ev, n, hasta) {
    const h = Array(24).fill(0); for (const f of lista) h[Math.min(23, Math.floor(ev(f).min / 60))] += 1;
    let s = 0; return h.map((v, i) => { s += v; return hasta !== undefined && i > hasta ? null : Math.round(s / (n || 1)); });
  }
  function pagPulso(cuerpo) {
    const kp = c("div", "pn-kpis"), pila = c("div", "pn-pila"), graf = c("div", "pn-grid2 pareja"), leer = [];
    const txtAy = S.fechaPulso ? "Día anterior" : "Ayer";
    let fer = null;  // si el día mirado es feriado, se avisa: el promedio del mismo día de semana es solo referencia
    // en el orden del proceso: preventas (SIG) → ventas (Scord) → instaladas
    for (const tipo of [...(X.cp && X.pre.length ? ["P"] : []), "V", "I"]) {
      const esP = tipo === "P", esV = tipo !== "I", src = esP ? X.pre : X.filas;
      const a = altura(esV, esP, true), k = a.k, D = a.dia, ev = esP ? (f => ({ m: f.vm, d: f.vd, min: f.vmin })) : evento(esV);
      const lim = a.lim, hTxt = hhmm(a.corte), enLim = min => min <= lim && okHora(min);
      const hFrase = S.horas.length ? horasTxt() + (lim < 1439 ? " (al corte de las " + hTxt + ")" : "") : "hasta las " + hTxt;
      const [ka, da] = diaAnterior(k, D), wd = dow(k, D);
      if (FER.has(k + "-" + pad(D))) fer = ddmm(k, D);
      const comps = (esP ? X.mesesPre : esV ? X.B.meses_venta : X.B.meses_inst).filter(m => m < k && S.meses.includes(m)).reverse().slice(0, 3);  // los 3 meses anteriores, igual en las tres etapas
      // un domingo no es "día de venta" (esVenta los excluye): para comparar un domingo se usan los domingos de cada mes que no son
      // feriado y tuvieron al menos un registro; si no, los promedios de nov, oct y sep quedaban en blanco
      const conReg = wd === 0 ? new Set(src.map(f => { const e = ev(f); return e ? e.m + "|" + e.d : ""; })) : null;
      const sirve = (m, d) => wd === 0 ? !FER.has(m + "-" + String(d).padStart(2, "0")) && conReg.has(m + "|" + d) : esVenta(m, d);
      const diasC = comps.map(m => { const o = []; for (let d = 1; d <= diasMes(m); d++) if (dow(m, d) === wd && sirve(m, d)) o.push(d); return o; });
      const setC = diasC.map(x => new Set(x));
      const listas = { H: [], A: [] }, full = { H: [], A: [], S: [] };
      const [ks, ds] = (() => { let [y, m] = parte(k), d = D - 7; if (d < 1) { m -= 1; if (m < 1) { m = 12; y -= 1; } d += diasMes(mk(y, m)); } return [mk(y, m), d]; })();
      comps.forEach((_, i) => { listas["C" + i] = []; full["C" + i] = []; });
      for (const f of src) {
        if (!pasa(f.dim)) continue;
        const e = ev(f); if (!e) continue;
        let key = null;
        if (e.m === k && e.d === D) key = "H"; else if (e.m === ka && e.d === da) key = "A";
        else comps.forEach((m, i) => { if (e.m === m && setC[i].has(e.d)) key = "C" + i; });
        if (!key) continue;
        full[key].push(f); if (enLim(e.min)) listas[key].push(f);
      }
      for (const f of src) {
        if (!pasa(f.dim)) continue;
        const e = ev(f); if (e && e.m === ks && e.d === ds) full.S.push(f);
      }
      const conCuota = !esV && !esP && k === X.B.mes;
      let share = 1;
      if (conCuota && comps.length) { let t = 0, h = 0; for (const f of src) { const e = ev(f); if (!e || e.m !== comps[0]) continue; t++; if (enLim(e.min)) h++; } share = t ? h / t : 1; }
      const U = conCuota ? unidades() : [], nMes = nVenta(k, 1, diasMes(k));
      const objDe = path => objEtapa(U, "inst", path, k, D, D) * share;  // mismo reparto diario que Meta (feriado y domingo: 0)
      const nivel0 = [];
      // HC: vendedores con cuota del padrón + los que tuvieron movimiento en el mes (en CCI y Dealer la cuota es por socio)
      const hcMap = new Map();
      const llaveV = d => d.canal + "|" + d.sup + "|" + d.n;
      for (const u of X.B.unidades) if (u.nivel === "vendedor") hcMap.set(u.canal + "|" + u.sup + "|" + u.n, { n: u.n, canal: u.canal, jefe: u.jefe, sup: u.sup });
      const conPadron = new Set(X.B.unidades.filter(u => u.nivel === "vendedor").map(u => u.canal));  // Campo, Call center, Verticales: solo padrón
      for (const f of src) { const e = ev(f); if (e && e.m === k && !conPadron.has(f.dim.canal) && f.dim.n) hcMap.set(llaveV(f.dim), f.dim); }
      const hcLista = [...hcMap.values()].filter(d => pasa(d));
      const llaveD = (d, l) => l === "canal" ? d.canal : l === "jefe" ? d.jefe : l === "sup" ? d.sup : l === "vend" ? d.n : null;
      const conHoy = new Set(listas.H.map(f => llaveV(f.dim)));
      // 3 días sin registro: ni hoy (hasta la hora), ni en los 3 días de venta anteriores (completos)
      const [kb0, db0] = diaAnterior(ka, da), [kb, db] = diaAnterior(kb0, db0);  // 3 días de venta antes de hoy
      const con3 = new Set([...listas.H, ...full.A].map(f => llaveV(f.dim)));
      // la venta de un domingo o feriado dentro de ese tramo también cuenta (no todos venden, pero sí hay)
      const desde3 = kb + "-" + String(db).padStart(2, "0"), hasta3 = ka + "-" + String(da).padStart(2, "0");
      for (const f of src) { if (!pasa(f.dim)) continue; const e = ev(f); if (!e) continue;
        const kd = e.m + "-" + String(e.d).padStart(2, "0"); if (kd >= desde3 && kd < hasta3) con3.add(llaveV(f.dim)); }
      const hcDe = path => {
        if (path && !esJer()) return null;
        const g = path ? hcLista.filter(d => path.every(([l, v]) => llaveD(d, l) === v)) : hcLista;
        const con = g.filter(d => conHoy.has(llaveV(d))).length;
        return { hc: g.length, con, sin: g.length - con, sin3: g.filter(d => !con3.has(llaveV(d))).length };
      };
      const linea = (nombre, sb, path, cls) => {
        const h = sb.H.length, ay = sb.A.length;
        const hc = hcDe(path);
        const cel = [{ t: nombre, cls: "izq" }, { t: n0(h), cls: "st" }, { t: n0(ay) }, dcel(h, ay),
          { t: hc ? n0(hc.hc) : "—", cls: "hc" }, { t: hc ? n0(hc.sin) : "—", cls: hc && hc.sin ? "mal" : "" },
          { t: hc && hc.hc ? pc(hc.sin / hc.hc) : "—", cls: hc && hc.hc && hc.sin / hc.hc > 0.5 ? "mal" : "" },
          { t: hc ? n0(hc.sin3) : "—", cls: hc && hc.sin3 ? "mal" : "" },
          { t: hc && hc.hc ? pc(hc.sin3 / hc.hc) : "—" }];
        comps.forEach((m, i) => {
          const porDia = contar(sb["C" + i], f => ev(f).d);
          diasC[i].forEach(d => cel.push({ t: n0(porDia.get(d) || 0), cls: "tenue" }));
          const pr = diasC[i].length ? ent(sb["C" + i].length / diasC[i].length) : null;
          cel.push({ t: n0r(pr), cls: "st" }, pr ? vcel(varP(h, pr)) : { t: "—" });
        });
        if (conCuota) { const o = !path || esJer() ? ent(objDe(path)) : 0; cel.push({ t: o ? n0(o) : "—" }, { t: o ? pc(h / o) : "—", cls: "pill " + tono(o ? h / o : null) }); }
        if (path && path.length === 1) { const p0 = comps.length && diasC[0].length ? ent(sb.C0.length / diasC[0].length) : null;
          nivel0.push({ k: nombre, v: comps.length ? (p0 ? varP(h, p0) : null) : varP(h, ay), ref: comps.length ? (p0 || 0) : ay }); }
        return fila(cel, cls);
      };
      const filasT = jerarquia(listas, (kk, sb, p) => linea(kk, sb, p), sb => sb.H.length + sb.A.length / 1000).concat([linea("Total", listas, null, "total")]);
      const cab = [[{ t: nomCol(), cls: "izq" }, { t: ddmm(k, D), cls: "st" }, { t: ddmm(ka, da) }, { t: "Dif." },
        { t: "HC" }, { t: esP ? "HC s/preventa" : esV ? "HC s/venta" : "HC s/inst." }, { t: "%" },
        { t: "+3 días" }, { t: "%" },
        ...comps.flatMap((m, i) => [...diasC[i].map(d => ({ t: ddmm(m, d) })), { t: "Prom. " + MESC[parte(m)[1]].toLowerCase(), cls: "st" }, { t: "Var." }]),
        ...(conCuota ? [{ t: "Obj. a esta hora" }, { t: "% obj." }] : [])]];
      const nom = esP ? "Preventas" : esV ? "Ventas" : "Instaladas", H = listas.H.length, AY = listas.A.length;
      const proms = comps.map((m, i) => diasC[i].length ? ent(listas["C" + i].length / diasC[i].length) : null);
      kp.append(kpi(nom + " del " + ddmm(k, D), n0(H), txtAy + " " + n0(AY) + (comps.length ? " · " + DLP[wd] + " de " + MESL[parte(comps[0])[1]] + " " + n0r(proms[0]) : ""),
        clsVar(comps.length ? varP(H, proms[0]) : varP(H, AY))));
      const l1 = [nom + " del " + DL[wd] + " " + ddmm(k, D) + " " + hFrase + ": ", { b: n0(H) }, ". " + txtAy + " a esa hora: " + n0(AY) + " (", { b: sg(H - AY), cls: H > AY ? "ok" : H < AY ? "mal" : "" }, ")"];
      comps.forEach((m, i) => { l1.push("; los " + DLP[wd] + " de " + MESL[parte(m)[1]] + " iban " + n0r(proms[i]) + " (", { b: flecha(varP(H, proms[i])), cls: clsVar(varP(H, proms[i])) }, ")"); });
      l1.push(".");
      leer.push(l1);
      if (conCuota && !ent(objDe(null))) leer.push(["Sin objetivo de instaladas el " + ddmm(k, D) + ": en el reparto de la cuota es día sin instalación (domingo o feriado)."]);
      else if (conCuota) { const o = ent(objDe(null)); leer.push([(S.horas.length ? "Objetivo de instaladas en esas horas: " + n0r(o) + " (la cuota del día repartida según cómo se instala por hora). Vamos en " : lim >= 1439 ? "Objetivo de instaladas del día: " + n0r(o) + " (la cuota repartida en días de venta). Se hizo el " : "Objetivo de instaladas a esta hora: " + n0r(o) + " (la cuota del día repartida según cómo se instala por hora). Vamos en "), { b: pc(o ? H / o : null), cls: tono(o ? H / o : null) }, "."]); }
      const mv = moverse(nivel0); if (mv) leer.push([nom + " por " + nomSeg().toLowerCase() + (comps.length ? " contra los " + DLP[wd] + " de " + MESL[parte(comps[0])[1]] : " contra ayer") + ". ", ...mv]);
      pila.append(tarjeta(nom + (S.fechaPulso ? " del " + ddmm(k, D) + " contra el día anterior" : " de hoy contra ayer") + " y el mismo día de meses anteriores", tabla(esP ? "p" : esV ? "v" : "i", cab, filasT),
        (esP ? "Preventas: lo que entró al SIG para validarse, llegue o no a ser venta. " : "") + (S.horas.length ? "Solo lo registrado " + horasTxt() + ", también en los otros días." : "Todo hasta la misma hora (" + hTxt + ").") + " Promedio: los " + DLP[wd] + " de venta de cada mes. HC: padrón con cuota (CCI y Dealer: quien vendió en el mes). HC s/" + (esP ? "preventa" : esV ? "venta" : "inst.") + ": sin " + (esP ? "preventa" : esV ? "venta" : "instalación") + " el " + ddmm(k, D) + "; %: sobre el HC. +3 días: sin " + (esP ? "preventa" : esV ? "venta" : "instalación") + " del " + ddmm(kb, db) + " al " + ddmm(k, D) + " (3 días de venta y hoy; si vendió el domingo, cuenta)" + (conCuota ? "; objetivo a esta hora: cuota diaria por la parte del día que se instala hasta esa hora en " + MESL[parte(comps[0] || k)[1]] + "." : ".")));
      // la madrugada (antes de las 5 h) va junta en el primer punto, para que la suma cuadre con la tabla
      const H0 = 5, hh = Array.from({ length: 24 - H0 }, (_, i) => i + H0);
      const porHora = (l, n, hasta) => { const a = Array(24).fill(0); for (const f of l) a[Math.min(23, Math.floor(ev(f).min / 60))] += 1;
        const madrugada = a.slice(0, H0).reduce((x, y) => x + y, 0);
        return [madrugada / (n || 1), ...hh.map(i => hasta !== undefined && i > hasta ? null : a[i] / (n || 1))]; };
      const series = [{ vals: porHora(full.A, 1), color: "#C9C7DE", nombre: txtAy + " " + ddmm(ka, da), ancho: 1.6 },
        { vals: porHora(full.S, 1), color: "#5B7FD6", nombre: "Semana pasada " + ddmm(ks, ds), ancho: 1.6 },
        ...comps.map((m, i) => ({ vals: porHora(full["C" + i], diasC[i].length), color: i ? "#8F8BC9" : "#B88A0B", nombre: "Prom. " + DLP[wd] + " " + MESC[parte(m)[1]].toLowerCase(), guiones: "5 4", ancho: 1.8 })),
        { vals: porHora(full.H, 1, Math.floor((lim - 1) / 60)), color: esP ? "#1F9BB0" : esV ? "#E8892B" : "#2E2A62", nombre: (S.fechaPulso ? "Día " : "Hoy ") + ddmm(k, D), rotular: true, ancho: 3 }];
      pila.append(tarjeta(nom + " por hora · " + DL[wd] + " " + ddmm(k, D), lineas(series, ["Antes 5 h", ...hh.map(i => pad(i) + " h")], 280),
        "Cada punto: lo registrado en esa hora; el primero junta todo lo de antes de las 5 de la mañana. Promedios: los " + DLP[wd] + " de venta de cada mes."));
    }
    if (fer) leer.unshift([{ b: "El " + fer + " es feriado:" }, " se vende e instala menos que un día normal, así que la comparación con los mismos días de meses anteriores es solo referencia."]);
    cuerpo.append(kp, conclusiones("Lo que dice el día", leer), pila);
  }

  // ---------------------------------------------------------------- páginas: ventas e instalaciones (comparación de meses)
  function semanas(mes, a, b) {
    const out = []; let cur = null;
    for (let d = a; d <= b; d++) { if (!cur || dow(mes, d) === 1) { cur = { dias: [] }; out.push(cur); } cur.dias.push(d); }
    out.forEach((s, i) => { s.nombre = "S" + (i + 1); });
    return out;
  }
  function matrizDias(mes, esV) {
    const mirada = esV ? "vent" : "inst";
    const lista = esV ? ventas(mes) : insts(mes), dia = f => esV ? f.vd : f.idd;
    const corte = esV ? X.cv : X.ci, kc = mk(corte.y, corte.m);
    const parcialDia = kc === mes && corte.h < 20 ? corte.d : 0;
    const sem = semanas(mes, S.d1, Math.max(S.d1, ultimoDia(mes, esV)));
    const grupos = new Map();
    for (const f of lista) { const k = llave(f, S.seg); if (!grupos.has(k)) grupos.set(k, new Map()); const g = grupos.get(k); g.set(dia(f), (g.get(dia(f)) || 0) + 1); }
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
    const filasT = jerarquia({ L: lista }, (k, sb) => linea(k, contar(sb.L, dia), "", true), sb => sb.L.length).concat([linea("Total", contar(lista, dia), "total", false)]);
    return tabla(esV ? "v" : "i", [cab1, cab2], filasT);
  }
  function pagDiaria(cuerpo, mirada) {
    const esV = mirada === "vent", nom = esV ? "Ventas" : "Instaladas", meses = mesesDe(esV), ev = evento(esV);
    if (!meses.length) { cuerpo.append(tarjeta(nom, [], esV ? "Elige al menos un mes." : "Octubre no tiene instalaciones completas en la base: elige noviembre o diciembre.")); return; }
    const a = altura(esV), base = meses[meses.length - 1], enCurso = base === a.k;
    const L = {};
    for (const m of meses) L[m] = !enCurso ? { dia: 31, lim: 1440 } : m === a.k ? { dia: a.dia, lim: a.lim } : { dia: Math.min(a.dia, diasMes(m)), lim: a.lim };
    const listas = {};
    for (const m of meses) { listas["A" + m] = []; listas["C" + m] = []; }
    for (const f of X.filas) {
      if (!pasa(f.dim)) continue;
      const e = ev(f); if (!e || !L[e.m] || !okHora(e.min) || !okW(esV ? f.vw : f.iw) || !okDia(e.m, e.d)) continue;
      listas["C" + e.m].push(f); if (antesDe(e, L[e.m])) listas["A" + e.m].push(f);
    }
    const nMes = nVenta(base, 1, diasMes(base));
    const ultComp = enCurso ? (a.parcial ? a.dia - 1 : a.dia) : diasMes(base);
    const diasComp = nVenta(base, 1, ultComp), restan = enCurso ? nVenta(base, ultComp + 1, diasMes(base)) : 0;
    const conCuota = base === X.B.mes, U = conCuota ? unidades() : [];
    const cuotaDe = path => (path ? U.filter(u => cumple(u, path)) : U).reduce((s, u) => s + u.cuota, 0);
    const previos = meses.slice(0, -1).reverse();
    const nivel0 = [];
    const calc = (sb, path) => {
      const act = sb["A" + base].length;
      const comp = enCurso ? sb["A" + base].filter(f => ev(f).d <= ultComp).length : act;
      const ritmo = diasComp ? comp / diasComp : 0;
      const proy = enCurso ? Math.max(act, Math.round(comp + ritmo * restan)) : act;
      const cuota = conCuota && (!path || esJer()) ? cuotaDe(path) : 0;
      return { act, ritmo, proy, cuota, prev: previos.map(m => ({ alt: sb["A" + m].length, full: sb["C" + m].length })) };
    };
    const linea = (nombre, sb, path, cls) => {
      const r = calc(sb, path);
      if (path && path.length === 1 && previos.length) nivel0.push({ k: nombre, v: varP(r.act, r.prev[0].alt), ref: r.prev[0].alt });
      return fila([{ t: nombre, cls: "izq" }, { t: n0(r.act), cls: "st" }, { t: n0r(r.ritmo) },
        ...(enCurso ? [{ t: n0(r.proy) }] : []),
        ...(conCuota ? [{ t: r.cuota ? n0(r.cuota) : "—" }, { t: r.cuota ? pc(r.proy / r.cuota) : "—", cls: "pill " + tono(r.cuota ? r.proy / r.cuota : null) }] : []),
        ...r.prev.flatMap(p => [{ t: n0(p.alt) }, vcel(varP(r.act, p.alt)), ...(enCurso ? [{ t: n0(p.full) }] : [])])], cls);
    };
    const filasT = jerarquia(listas, (k, sb, p) => linea(k, sb, p), sb => sb["A" + base].length + sb["C" + (previos[0] || base)].length / 1e4).concat([linea("Total", listas, null, "total")]);
    const alTxt = enCurso ? "al " + ddmm(base, a.dia) : "mes completo";
    const nB = (enCurso ? 3 : 2) + (conCuota ? 2 : 0), nP = enCurso ? 3 : 2;
    const cab = [[{ t: nomCol(), cls: "izq", rows: 2 }, { t: nombreMes(base) + " · " + alTxt, span: nB, cls: "st" }, ...previos.map(m => ({ t: nombreMes(m) + (enCurso ? " · misma altura" : ""), span: nP }))],
      [{ t: enCurso ? "A la fecha" : "Total", cls: "st" }, { t: "Por día" }, ...(enCurso ? [{ t: "Proyección" }] : []), ...(conCuota ? [{ t: "Cuota" }, { t: "% proy." }] : []),
        ...previos.flatMap(() => [{ t: enCurso ? "A la fecha" : "Total" }, { t: "Var." }, ...(enCurso ? [{ t: "Mes completo" }] : [])])]];
    // lectura
    const T = calc(listas, null), leer = [];
    const mB = MESL[parte(base)[1]];
    leer.push([cap(mB) + (enCurso ? " lleva " : " cerró con "), { b: n0(T.act) }, " " + nom.toLowerCase() + (enCurso ? " en " + a.n + " días de venta (al " + ddmm(base, a.dia) + ")" : "") + ": ", { b: n0r(T.ritmo) + " por día" }, "."]);
    previos.forEach((m, i) => { const p = T.prev[i], v = varP(T.act, p.alt);
      leer.push([(enCurso ? "A la misma altura, " : "") + MESL[parte(m)[1]] + (enCurso ? " llevaba " : " cerró con ") + n0(p.alt) + ": ", { b: flecha(v), cls: clsVar(v) }, enCurso ? ". Cerró el mes con " + n0(p.full) + "." : "."]); });
    if (enCurso) {
      const l = ["Al ritmo de los días completos, " + mB + " cerraría con ", { b: n0(T.proy) }];
      if (previos.length) { const v = varP(T.proy, T.prev[0].full); l.push(" (", { b: flecha(v), cls: clsVar(v) }, " contra el cierre de " + MESL[parte(previos[0])[1]] + ")"); }
      l.push(".");
      leer.push(l);
    }
    if (conCuota && T.cuota) {
      const falta = Math.max(0, T.cuota - T.act), porDia = restan ? falta / restan : 0;
      leer.push(["La proyección es ", { b: pc(T.proy / T.cuota), cls: tono(T.proy / T.cuota) }, " de la cuota (" + n0(T.cuota) + "). Para llegar faltan " + n0(falta) + ": ", { b: n0r(porDia) + " por día" },
        " en los " + restan + " días de venta que quedan; hoy van " + n0r(T.ritmo) + " por día."]);
    }
    const mv = moverse(nivel0); if (mv) leer.push(["Por " + nomSeg().toLowerCase() + " contra " + MESL[parte(previos[0])[1]] + " a la misma altura. ", ...mv]);
    cuerpo.append(conclusiones("Lo que dicen las " + nom.toLowerCase(), leer));
    if (!esV) cuerpo.append(...ventaContraInstalacion());
    cuerpo.append(tarjeta(nom + " · comparación de meses" + (enCurso ? " a la misma altura" : ""), tabla(esV ? "v" : "i", cab, filasT),
      (enCurso ? "Misma altura: los primeros " + a.n + " días de venta de cada mes, a la misma hora del último día. Por día: promedio de los días completos. Proyección: ese ritmo por los días de venta que quedan." : "Meses completos.") +
      (S.horas.length ? " Solo lo registrado " + horasTxt() + " de cada día." : "") + (S.dows.length < 7 ? " Solo " + S.dows.map(w => DLP[w]).join(", ") + "." : "") +
      (esV ? " Ventas sin anuladas, por fecha de venta. La cuota es la de instaladas: la venta debe superarla para cubrir lo que no se instala." : " Instaladas por fecha de instalación.")));
    // gráfico por día de los meses elegidos
    const et = Array.from({ length: 31 }, (_, i) => String(i + 1));
    const COLM = ["#C9C7DE", "#8F8BC9", esV ? "#E8892B" : "#443F8F"];
    const series = meses.map((m, i) => {
      const cnt = contar(listas["C" + m], f => ev(f).d), ult = m === a.k ? ultComp : diasMes(m);
      return { vals: et.map((_, j) => j + 1 <= ult ? (cnt.get(j + 1) || 0) : null), color: m === base ? COLM[2] : i === meses.length - 2 ? COLM[1] : COLM[0],
               nombre: cap(MESL[parte(m)[1]]), punto: m === base, rotular: m === base, ancho: m === base ? 2.6 : 1.6 };
    });
    cuerpo.append(tarjeta(nom + " por día del mes", lineas(series, et, 260), enCurso && a.parcial ? "El día en curso no se grafica hasta cerrar." : null));
    // día por día del mes en curso, plegado
    const det = c("details", "pn-card pn-det");
    const sm = c("summary"); sm.append(c("h3", null, "Día por día · " + nombreMes(base)), c("span", "pn-nota", "Abrir"));
    const w = c("div", "pn-scroll"); w.append(matrizDias(base, esV));
    det.append(sm, w);
    cuerpo.append(det);
  }

  // ---- columnas por mes como en una tabla dinámica: el mes cerrado muestra su total; abierto, sus días y su total
  const mesAbierto = m => m in S.mesAb ? S.mesAb[m] : m === S.mes;
  function columnasMes(meses, diasDe) {
    const cols = [], r1 = [], r2 = [], subtotal = meses.length > 1;
    for (const m of meses) {
      const ds = mesAbierto(m) ? diasDe(m) : [];
      if (!ds.length) { cols.push({ m, cls: "mesg" }); r1.push({ t: nombreMes(m), rows: 2, mesTg: { m, ab: false }, cls: "mesg" }); continue; }
      for (const d of ds) { const dom = dow(m, d) === 0 ? "dom" : ""; cols.push({ m, d, cls: dom }); r2.push({ t: DS[dow(m, d)] + " " + ddmm(m, d), cls: dom }); }
      if (subtotal) { cols.push({ m, cls: "mesg" }); r2.push({ t: "Total " + nombreMes(m), cls: "mesg" }); }
      r1.push({ t: nombreMes(m), span: ds.length + (subtotal ? 1 : 0), mesTg: { m, ab: true }, cls: "mesg" });
    }
    return { cols, r1, r2 };
  }
  function cabMes(primera, pv, total) {
    const fin = total === false ? [] : [{ t: "Total", cls: "st", rows: pv.r2.length ? 2 : 0 }];
    if (!pv.r2.length) return [[{ t: primera, cls: "izq" }, ...pv.r1.map(h => ({ ...h, rows: 0 })), ...fin]];
    return [[{ t: primera, cls: "izq", rows: 2 }, ...pv.r1, ...fin], pv.r2];
  }
  function botonesMeses(meses) {
    const caja = c("div", "pn-chips pn-vistas");
    for (const [ab, txt] of [[true, "+ Abrir todos los meses"], [false, "− Cerrar todos los meses"]]) {
      const b = c("button", meses.every(m => mesAbierto(m) === ab) ? "on" : "", txt); b.type = "button";
      b.addEventListener("click", () => { S.mesAb = { ...S.mesAb, ...Object.fromEntries(meses.map(m => [m, ab])) }; pintar(); });
      caja.append(b);
    }
    return caja;
  }
  const pxDia = n => Math.max(30, Math.floor(1100 / Math.max(1, n)));  // ancho por día: siempre cabe el número

  // ---- venta contra instalación por día: cuánto de lo que se vende se instala cada día (pedido de gerencia, 05.12.2026)
  function ventaContraInstalacion() {
    const meses = S.meses.filter(m => X.B.meses_venta.includes(m) && instOk(m));
    if (!meses.length) return [];
    // cada mes llega hasta el último día con venta e instalación al corte
    const tope = m => { const [y, mm] = parte(m); return Math.min(X.cv.y === y && X.cv.m === mm ? X.cv.d : diasMes(m), X.ci.y === y && X.ci.m === mm ? X.ci.d : diasMes(m)); };
    const lim = new Map(meses.map(m => [m, tope(m)]));
    const ven = new Map(), ins = new Map(), vM = new Map(), iM = new Map(), suma = (mp, k) => mp.set(k, (mp.get(k) || 0) + 1);
    for (const f of X.filas) {
      if (!pasa(f.dim)) continue;
      if (f.e !== 2 && lim.has(f.vm) && f.vd <= lim.get(f.vm) && okDia(f.vm, f.vd) && okW(f.vw) && okHora(f.vmin)) { suma(ven, f.vm + "-" + pad(f.vd)); suma(vM, f.vm); }
      if (f.e === 0 && lim.has(f.im) && f.idd <= lim.get(f.im) && okDia(f.im, f.idd) && okW(f.iw) && okHora(f.imin)) { suma(ins, f.im + "-" + pad(f.idd)); suma(iM, f.im); }
    }
    const k = (m, d) => m + "-" + pad(d), V = (m, d) => ven.get(k(m, d)) || 0, I = (m, d) => ins.get(k(m, d)) || 0;
    const diasDe = m => { const o = []; for (let d = 1; d <= lim.get(m); d++) if (okDia(m, d) && okW(dow(m, d)) && (V(m, d) || I(m, d))) o.push(d); return o; };
    const todos = meses.flatMap(m => diasDe(m).map(d => [m, d]));
    if (!todos.length) return [];
    // acumulado dentro de cada mes
    const acV = new Map(), acI = new Map();
    for (const m of meses) { let a = 0, b = 0; for (const d of diasDe(m)) { a += V(m, d); b += I(m, d); acV.set(k(m, d), a); acI.set(k(m, d), b); } }
    const tR = p => p === null || !isFinite(p) ? "" : p >= 0.9 ? "ok" : p >= 0.7 ? "medio" : "mal";
    const r = (v, i) => v ? i / v : null;
    const pv = columnasMes(meses, diasDe), cols = pv.cols;
    const val = (cl, dia, mes) => cl.d ? dia(cl.m, cl.d) : mes(cl.m);
    const tV = meses.reduce((a, m) => a + (vM.get(m) || 0), 0), tI = meses.reduce((a, m) => a + (iM.get(m) || 0), 0);
    const cV = cl => val(cl, V, m => vM.get(m) || 0), cI = cl => val(cl, I, m => iM.get(m) || 0);
    const aV = cl => cl.d ? acV.get(k(cl.m, cl.d)) : vM.get(cl.m) || 0, aI = cl => cl.d ? acI.get(k(cl.m, cl.d)) : iM.get(cl.m) || 0;
    const num = (fn, tot) => [...cols.map(cl => ({ t: n0(fn(cl)), cls: cl.cls })), { t: tot === null ? "" : n0(tot), cls: "st" }];
    const pct = (fv, fi, tot) => [...cols.map(cl => { const p = r(fv(cl), fi(cl)); return { t: pc(p), cls: (cl.cls + " pill " + tR(p)).trim() }; }), tot === null ? { t: "" } : { t: pc(tot), cls: "st pill " + tR(tot) }];
    const filasR = [
      fila([{ t: "Vendidas", cls: "izq" }, ...num(cV, tV)]),
      fila([{ t: "Instaladas", cls: "izq" }, ...num(cI, tI)]),
      fila([{ t: "Instaladas ÷ vendidas", cls: "izq" }, ...pct(cV, cI, r(tV, tI))], "total"),
      fila([{ t: "Acumulado del mes: vendidas", cls: "izq" }, ...num(aV, null)]),
      fila([{ t: "Acumulado del mes: instaladas", cls: "izq" }, ...num(aI, null)]),
      fila([{ t: "Acumulado del mes: instaladas ÷ vendidas", cls: "izq" }, ...pct(aV, aI, null)])];
    // lectura: el último día completo del último mes elegido y el mes en lo que va
    const mB = meses[meses.length - 1], dB = diasDe(mB), [yB, mmB] = parte(mB);
    const mesActual = X.cv.y === yB && X.cv.m === mmB, enCurso = mesActual && X.cv.d === lim.get(mB);
    const dRef = dB.filter(d => !(enCurso && d === lim.get(mB)) && dow(mB, d) !== 0).pop();
    const leer = [];
    if (dRef) { const p = r(V(mB, dRef), I(mB, dRef));
      leer.push(["El " + DL[dow(mB, dRef)] + " " + ddmm(mB, dRef) + " se vendieron ", { b: n0(V(mB, dRef)) }, " y se instalaron ", { b: n0(I(mB, dRef)) }, ": ", { b: pc(p) + " de lo vendido", cls: tR(p) }, "."]); }
    const vB = vM.get(mB) || 0, iB = iM.get(mB) || 0;
    leer.push([(mesActual ? "En lo que va de " : "En ") + MESL[mmB] + ": ", { b: n0(vB) + " vendidas" }, " y ", { b: n0(iB) + " instaladas" }, " (", { b: pc(r(vB, iB)), cls: tR(r(vB, iB)) },
      "). La diferencia, " + n0(Math.max(0, vB - iB)) + ", es venta que sigue por instalar o que se cae."]);
    if (meses.length > 1) leer.push(["Por mes, instaladas ÷ vendidas: ", ...meses.flatMap((m, i) => { const p = r(vM.get(m) || 0, iM.get(m) || 0); return [i ? " · " : "", nombreMes(m) + " ", { b: pc(p), cls: tR(p) }]; }), "."]);
    const et = todos.map(([m, d]) => ddmm(m, d)), nombres = todos.map(([m, d]) => DS[dow(m, d)] + " " + ddmm(m, d));
    const op = { px: pxDia(todos.length), paso: todos.length > 45 ? 2 : 1, nombres };
    const gVol = lineas([{ vals: todos.map(([m, d]) => V(m, d)), color: "#E8B04B", nombre: "Vendidas", ancho: 2.4, punto: true, rotular: true },
      { vals: todos.map(([m, d]) => I(m, d)), color: "#443F8F", nombre: "Instaladas", ancho: 2.4, punto: true, rotular: true }], et, 250, op);
    const gPct = lineas([{ vals: todos.map(([m, d]) => V(m, d) ? Math.round(I(m, d) / V(m, d) * 100) : null), color: "#C0392B", nombre: "Instaladas ÷ vendidas del día", ancho: 2.2, punto: true, rotular: true },
      { vals: todos.map(([m, d]) => { const a = acV.get(k(m, d)); return a ? Math.round(acI.get(k(m, d)) / a * 100) : null; }), color: "#443F8F", nombre: "Acumulado del mes", ancho: 2, guiones: "5 4" }],
      et, 230, { ...op, ref: { v: 90, txt: "90%" }, fmt: v => Math.round(v) + "%" });
    return [conclusiones("Venta contra instalación", leer),
      tarjeta("Venta e instalación por día", [botonesMeses(meses), tabla("i pn-horiz", cabMes("Mes y día", pv), filasR)],
        "Vendidas: ventas registradas en Scord ese día, sin anuladas. Instaladas: lo que se instaló ese día, venga de la venta que venga. " +
        "Si el % queda debajo de 100%, crece lo que falta instalar. Verde desde 90%, ámbar desde 70%. Usa + y − en cada mes para ver sus días o solo su total."),
      tarjeta("Vendidas e instaladas por día", gVol, null),
      tarjeta("Instaladas ÷ vendidas", gPct, "Línea roja: cada día; línea punteada: acumulado del mes. Referencia de Operaciones: 90%.")];
  }

  // ---------------------------------------------------------------- página: efectividad (de la venta a la instalación)
  function barras2(items, nomA, nomB, colA, colB) {
    const W = Math.max(1100, items.length * 70), H = 250, P = { t: 34, b: 28 };
    const max = Math.max(1, ...items.flatMap(i => [i.a, i.b]));
    const gw = (W - 20) / items.length, bw = Math.min(22, gw * 0.32);
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, class: "pn-linea", role: "img" });
    const y = v => H - P.b - v / max * (H - P.t - P.b);
    svg.append(sv("line", { x1: 10, x2: W - 10, y1: H - P.b, y2: H - P.b, stroke: "#DAD9E8" }));
    items.forEach((it, i) => {
      const x0 = 10 + i * gw + gw / 2 - bw - 1;
      for (const [v, col, dx] of [[it.a, colA, 0], [it.b, colB, bw + 2]]) {
        svg.append(sv("rect", { x: x0 + dx, y: y(v), width: bw, height: Math.max(1, H - P.b - y(v)), rx: 3, fill: col }));
        const t = sv("text", { x: x0 + dx + bw / 2, y: y(v) - 4, class: "pn-bv" }); t.textContent = n0(v); svg.append(t);
      }
      if (it.txt) { const t = sv("text", { x: x0 + bw + 1, y: 14, class: "pn-bp " + (it.cls || "") }); t.textContent = it.txt; svg.append(t); }
      const l = sv("text", { x: x0 + bw + 1, y: H - 9, class: "pn-lx" }); l.textContent = it.lbl; svg.append(l);
    });
    const ley = c("div", "pn-ley");
    for (const [n, col] of [[nomA, colA], [nomB, colB]]) { const i = c("i"); i.style.background = col; const sp = c("span"); sp.append(i, document.createTextNode(n)); ley.append(sp); }
    const caja = c("div", "pn-grafico"), sc = c("div", "pn-scroll"); sc.append(svg); caja.append(ley, sc);
    return caja;
  }
  function pagEfect(cuerpo) {
    const meses = S.meses.filter(m => X.B.meses_venta.includes(m)), CD = X.B.caida_dias;
    const base = X.filas.filter(f => pasa(f.dim) && meses.includes(f.vm) && f.vd >= S.d1 && f.vd <= S.d2 && okDia(f.vm, f.vd) && okW(f.vw));
    const met = l => {
      const ing = l.length; let ins = 0, pen = 0, cai = 0, anu = 0, mad = 0, en3 = 0; const hs = [];
      for (const f of l) {
        const dd = diasDesde(f);
        if (f.e === 0) { ins++; if (f.ti >= f.tv) hs.push((f.ti - f.tv) / 60); } else if (f.e === 1) { if (dd > CD) cai++; else pen++; } else if (f.e === 2) anu++;
        if (dd >= 3) { mad++; if (f.e === 0 && f.ti >= f.tv && f.ti - f.tv <= 3 * 1440) en3++; }
      }
      hs.sort((a, b) => a - b);
      return { ing, ins, pen, cai, anu, pIns: ing ? ins / ing : null, p3: mad ? en3 / mad : null, pAnu: ing ? anu / ing : null, med: hs.length ? hs[Math.floor(hs.length / 2)] : null };
    };
    const t90 = p => p === null || p === undefined ? "" : p >= 0.9 ? "ok" : p >= 0.8 ? "medio" : "mal";
    const kp = c("div", "pn-kpis"), porMes = meses.map(m => [m, met(base.filter(f => f.vm === m))]);
    for (const [m, r] of porMes) kp.append(kpi("Vendido en " + nombreMes(m) + ": " + n0(r.ing), pc(r.pIns) + " instalado", pc(r.p3) + " en 3 días · " + n0(r.cai) + " caídas · " + pc(r.pAnu) + " anuladas", t90(r.pIns)));
    // lectura
    const leer = [];
    const T = met(base);
    leer.push(["De ", { b: n0(T.ing) }, " ventas registradas, se instaló el ", { b: pc(T.pIns), cls: t90(T.pIns) }, " (" + n0(T.ins) + "); " + n0(T.pen) + " siguen por instalar dentro de " + CD + " días, ",
      { b: n0(T.cai) + " caídas", cls: T.cai ? "mal" : "" }, " (más de " + CD + " días) y " + n0(T.anu) + " anuladas (" + pc(T.pAnu) + ")."]);
    leer.push(["Referencia de Operaciones: ", { b: "90%" }, " de lo vendido se instala. En 3 días se instala el ", { b: pc(T.p3), cls: t90(T.p3) }, " de las ventas con 3 días o más."]);
    if (porMes.length > 1) { const [m1, r1] = porMes[porMes.length - 2], [m2, r2] = porMes[porMes.length - 1];
      const d = r2.p3 !== null && r1.p3 !== null ? Math.round((r2.p3 - r1.p3) * 100) : null;
      if (d !== null) leer.push(["Instalado en 3 días: " + MESL[parte(m2)[1]] + " " + pc(r2.p3) + " contra " + MESL[parte(m1)[1]] + " " + pc(r1.p3) + " (", { b: (d >= 0 ? "+" : "") + d + " puntos", cls: d >= 0 ? "ok" : "mal" }, ")."]); }
    const nivel0 = [];
    // tabla
    const cols = meses.map(m => "M" + m), listas = { T: base };
    meses.forEach(m => { listas["M" + m] = base.filter(f => f.vm === m); });
    const linea = (nombre, sb, path, cls) => {
      const r = met(sb.T);
      if (path && path.length === 1) nivel0.push({ k: nombre, v: r.p3 === null ? null : r.p3 - 0.9, ref: r.ing });
      return fila([{ t: nombre, cls: "izq" }, { t: n0(r.ing), cls: "st" }, { t: n0(r.ins) }, { t: pc(r.pIns), cls: "pill " + t90(r.pIns) }, { t: pc(r.p3), cls: "pill " + t90(r.p3) },
        { t: n0(r.pen) }, { t: n0(r.cai), cls: r.cai ? "mal" : "" }, { t: n0(r.anu) }, { t: pc(r.pAnu) }, { t: r.med === null ? "—" : Math.round(r.med) + " h" },
        ...cols.map(k => { const rm = met(sb[k]); return { t: pc(rm.p3), cls: "pill " + t90(rm.p3) }; })], cls);
    };
    const filasT = jerarquia(listas, (k, sb, p) => linea(k, sb, p), sb => sb.T.length).concat([linea("Total", listas, null, "total")]);
    const peor = nivel0.filter(x => x.ref >= 20 && x.v !== null).sort((a, b) => a.v - b.v)[0];
    if (peor) leer.push(["Más lejos del 90% en 3 días: ", { b: peor.k + " (" + pc(peor.v + 0.9) + ")", cls: "mal" }, "."]);
    const cab = [[{ t: nomCol(), cls: "izq", rows: 2 }, { t: "Ventas registradas (" + meses.map(m => MESC[parte(m)[1]]).join(", ") + ")", span: 9 }, { t: "Instalado en 3 días por mes de venta", span: meses.length }],
      [{ t: "Vendidas", cls: "st" }, { t: "Instaladas" }, { t: "% instalado" }, { t: "En 3 días" }, { t: "Por instalar" }, { t: "Caídas" }, { t: "Anuladas" }, { t: "% anuladas" }, { t: "Tiempo típico" },
        ...meses.map(m => ({ t: nombreMes(m) }))]];
    // tendencia diaria por fecha de venta
    const porDia = new Map();
    for (const f of base) { const k = f.vm + "-" + pad(f.vd); if (!porDia.has(k)) porDia.set(k, []); porDia.get(k).push(f); }
    const dias = [...porDia.keys()].sort();
    const mets = dias.map(k => met(porDia.get(k)));
    const et = dias.map(k => k.slice(8, 10) + "." + k.slice(5, 7)), nombresD = dias.map(k => DS[dow(k.slice(0, 7), +k.slice(8, 10))] + " " + k.slice(8, 10) + "." + k.slice(5, 7));
    const paso = Math.max(1, Math.ceil(dias.length / 31));
    const gVol = lineas([{ vals: mets.map(r => r.ing), color: "#E8B04B", nombre: "Vendidas", ancho: 2.2 }, { vals: mets.map(r => r.ins), color: "#443F8F", nombre: "Instaladas (de esas ventas)", ancho: 2.2 }],
      et, 270, { px: pxDia(dias.length), paso: dias.length > 45 ? 2 : 1, nombres: nombresD });
    const madura = mets.map(r => r.p3 !== null);
    const pv = mets.flatMap(r => r.p3 === null ? [] : [r.pIns * 100, r.p3 * 100]);
    const minP = pv.length ? Math.max(0, Math.min(50, Math.floor((Math.min(...pv) - 5) / 10) * 10)) : 0;
    const gPct = lineas([{ vals: mets.map((r, i) => !madura[i] || r.pIns === null ? null : Math.round(r.pIns * 100)), color: "#443F8F", nombre: "% instalado", ancho: 2.2 },
      { vals: mets.map(r => r.p3 === null ? null : Math.round(r.p3 * 100)), color: "#1F9BB0", nombre: "% instalado en 3 días", ancho: 1.8, guiones: "5 4" }],
      et, 260, { px: pxDia(dias.length), paso: dias.length > 45 ? 2 : 1, nombres: nombresD, max: 100, min: minP, ref: { v: 90, txt: "90%" }, fmt: v => Math.round(v) + "%" });
    cuerpo.append(kp, conclusiones("Lo que dice la efectividad", leer),
      tarjeta("Vendido contra instalado por día de venta", gVol, "Cada punto es un día de venta; pasa el cursor para ver el detalle. Los días recientes aún tienen ventas por instalar."),
      tarjeta("% instalado por día de venta", gPct, "Línea verde: referencia de Operaciones (90%). Solo días de venta con 3 días o más de antigüedad: los más recientes aún se están instalando."),
      tarjeta("Efectividad por " + nomSeg().toLowerCase(), tabla("n", cab, filasT),
        "Vendidas: todas las órdenes registradas (incluye anuladas). En 3 días: instaladas dentro de las 72 horas de la venta, sobre las ventas con 3 días o más. Verde desde 90%, ámbar desde 80%."));
  }

  // ---------------------------------------------------------------- tendencia por día, semana o mes (pedido de Luis, 08.12.2026)
  // La semana va de lunes a domingo y no se corta en el borde del mes. Una tasa con menos de MIN_T casos no se grafica.
  const GRUPOS_T = [["dia", "Día"], ["sem", "Semana"], ["mes", "Mes"]];
  const NOM_T = { dia: ["día", "días"], sem: ["semana", "semanas"], mes: ["mes", "meses"] };
  const MIN_T = 10;
  // sin elección: por día si se miran hasta 2 meses; con más, por semana (un año por día no se lee)
  const grEf = () => S.grT || (S.meses.length > 2 ? "sem" : "dia");
  const utcDe = (m, d) => { const [y, mm] = parte(m); return new Date(Date.UTC(y, mm - 1, d)); };
  const kDia = dt => dt.toISOString().slice(0, 10);
  function periodoDe(m, d, gr) {
    if (gr === "mes") return m;
    if (gr === "dia") return m + "-" + pad(d);
    const dt = utcDe(m, d); dt.setUTCDate(dt.getUTCDate() - (dt.getUTCDay() + 6) % 7);  // lunes de su semana
    const k = kDia(dt); return k.slice(0, 7) === m ? k : m + "-01";  // si el lunes cae en el mes anterior, la semana empieza el 1
  }
  // último día de la semana que empieza en k: el domingo, o el último día del mes si el mes termina antes
  function finSem(k) { const m = k.slice(0, 7), d = +k.slice(8, 10), w = (dow(m, d) + 6) % 7; return Math.min(d + 6 - w, diasMes(m)); }
  function rotP(k, gr, largo) {
    if (gr === "mes") return largo ? MESL[parte(k)[1]] : nombreMes(k);
    const m = k.slice(0, 7), d = +k.slice(8, 10);
    if (gr === "dia") return largo ? "el " + DL[dow(m, d)] + " " + ddmm(m, d) : ddmm(m, d);
    const fin = finSem(k);
    return (largo ? "la semana del " : "") + ddmm(m, d) + " al " + ddmm(m, fin);
  }
  function selGrupo() {
    const caja = c("div", "pn-chips pn-vistas");
    caja.append(c("span", "pn-chips-t", "Agrupar por"));
    for (const [k, txt] of GRUPOS_T) {
      const b = c("button", grEf() === k ? "on" : "", txt); b.type = "button";
      b.addEventListener("click", () => { S.grT = k; pintar(); });
      caja.append(b);
    }
    return caja;
  }
  // color de la celda contra la tasa de todo el periodo: rojo si está peor, verde si está mejor (más intenso, más lejos)
  function tonoT(p, ref, bajoBueno, escala = 0.15, umbral = 0.01) {
    if (p === null || ref === null) return null;
    const d = (p - ref) * (bajoBueno ? 1 : -1);
    if (Math.abs(d) < umbral) return null;
    const a = Math.min(0.5, 0.08 + Math.abs(d) / escala * 0.42).toFixed(2);
    return d > 0 ? `rgba(192, 57, 43, ${a})` : `rgba(30, 158, 90, ${a})`;
  }
  /* op: lista (ya filtrada), dia: f => [mes, día], corte: [mes, día] del corte (ese periodo va como "en curso"),
     principal: { nombre, color, fn: l => [casos, base] }, bajoBueno, den (rótulo de la base), extras: más líneas del gráfico,
     partes: componentes del indicador (motivos, plazos) para decir qué movió la tasa, pendientes: l => casos aún sin resultado */
  function tendencia(op) {
    const fv = op.fmt || pc, prom = !!op.promedio;  // prom: el valor es un promedio (suma ÷ casos), no una tasa
    const tono2 = (p, r) => tonoT(p, r, op.bajoBueno, op.escalaT, op.umbralT);
    const gr = grEf(), grupos = new Map();
    for (const f of op.lista) { const [m, d] = op.dia(f); const k = periodoDe(m, d, gr); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(f); }
    const ks = [...grupos.keys()].sort();
    const enC = op.corte ? periodoDe(op.corte[0], op.corte[1], gr) : null;
    const tasa = (l, fn, min = MIN_T) => { const [a, b] = fn(l); return b >= min ? a / b : null; };
    const pr = op.principal, malo = d => op.bajoBueno ? d > 0 : d < 0;
    // un periodo se lee cuando menos del 10% de sus casos sigue sin resultado (en revisión): antes, su tasa sale baja
    const maduro = k => { if (!op.pendientes) return true; const l = grupos.get(k), y = pr.fn(l)[1]; return !y || op.pendientes(l) / y < 0.1; };
    const [aT, bT] = pr.fn(op.lista), ref = bT ? aT / bT : null;
    // gráfico de la tasa por periodo
    const pct = (l, fn) => { const t = tasa(l, fn); return t === null ? null : Math.round(t * 100); };  // entero: igual que el texto
    const corta = k => gr === "sem" && finSem(k) - +k.slice(8, 10) < 2;  // pedazo de semana de 1 o 2 días (cruce de mes): se ve en la tabla, no en el gráfico
    const enG = k => maduro(k) && !corta(k) && (k !== enC || gr === "mes");  // va en el gráfico
    // el gráfico llega hasta el último periodo que se puede leer: sin columnas vacías a la derecha
    let fin = ks.length; while (fin > 0 && !enG(ks[fin - 1])) fin--;
    const cola = ks.slice(fin).filter(k => !corta(k));   // los últimos periodos: aún no se leen, pero la línea sigue hasta hoy
    const ksG = [...ks.slice(0, fin), ...cola];
    const et = ksG.map(k => (gr === "sem" ? rotP(k, gr).replace(" al ", " al\n") : rotP(k, gr)) + (k === enC ? "*" : !maduro(k) ? "°" : "")),
      nombres = ksG.map(k => cap(rotP(k, gr, true)) + (k === enC ? " (en curso)" : "") + " · " + n0(pr.fn(grupos.get(k))[1]) + " " + op.den.toLowerCase());
    // escala ajustada a lo que se mueve (no desde 0): unos puntos de aire arriba y abajo
    const escala = series => { const v = series.flatMap(x => x.vals).filter(x => x !== null);
      if (!v.length) return {}; const lo = Math.min(...v), hi = Math.max(...v), aire = Math.max(2, (hi - lo) * 0.25);
      return { min: Math.max(0, Math.floor(lo - aire)), max: Math.min(100, Math.ceil(hi + aire)) }; };
    const opG = { px: gr === "sem" ? Math.max(52, pxDia(ksG.length)) : pxDia(ksG.length), paso: ksG.length > 45 ? 2 : 1, nombres, fmt: v => Math.round(v) + "%" };
    const vPr = ksG.map(k => pct(grupos.get(k), pr.fn));
    const sPr = [{ vals: vPr.map((v, i) => i < fin ? v : null), color: pr.color, nombre: pr.nombre, ancho: 2.8, rotular: true }];
    if (cola.length) sPr.push({ vals: vPr.map((v, i) => i >= fin - 1 ? v : null), desde: fin, color: pr.color, nombre: pr.nombre, cola: true, ancho: 2.8, guiones: "5 5", rotular: true });
    const graf = lineas(sPr, et, 240, { ...opG, ...escala(sPr) });
    const PAL = ["#C0392B", "#E09B00", "#443F8F", "#1F9BB0", "#8F8BC9", "#B88A0B"];
    const sPa = (op.partes || []).flatMap((s2, i) => { const vv = ksG.map(k => pct(grupos.get(k), s2.fn)), col = PAL[i % PAL.length], an = i ? 1.8 : 2.4;
      const uno = [{ vals: vv.map((v, j) => j < fin ? v : null), color: col, nombre: s2.nombre, ancho: an }];
      if (cola.length) uno.push({ vals: vv.map((v, j) => j >= fin - 1 ? v : null), desde: fin, color: col, nombre: s2.nombre, cola: true, ancho: an, guiones: "5 5" });
      return uno; });
    const grafPartes = sPa.length ? lineas(sPa, et, 260, { ...opG, ...escala(sPa) }) : null;
    // ---- columnas como tabla dinámica: mes ▸ semana ▸ día (+ abre, − cierra)
    const diaK = f => { const [m, d] = op.dia(f); return m + "-" + pad(d); };
    const AB = S.perAb || {};
    const mesDeK = k => { if (gr === "mes") return k; if (gr === "dia" || gr === "sem") return k.slice(0, 7);
      return k; };  // la semana ya viene partida en su mes (periodoDe)
    const abiertoP = k => gr !== "dia" && !!AB[gr + "|" + k];
    const abiertoM = m => gr === "mes" || AB["M|" + m] !== false;
    const mesesT = [...new Set(ks.map(mesDeK))], ksDe = new Map(mesesT.map(m => [m, ks.filter(k => mesDeK(k) === m)]));
    const diasDeP = new Map(ks.filter(k => abiertoP(k) && abiertoM(mesDeK(k))).map(k => [k, [...new Set(grupos.get(k).map(diaK))].sort()]));
    const cols = [];  // cada columna: los periodos que junta y, si es un día, cuál
    for (const m of mesesT) {
      if (!abiertoM(m)) { cols.push({ ks: ksDe.get(m), cls: "mesg" }); continue; }
      for (const k of ksDe.get(m)) {
        if (diasDeP.has(k)) { for (const dk2 of diasDeP.get(k)) cols.push({ ks: [k], dia: dk2 }); cols.push({ ks: [k], cls: "mesg" }); }
        else cols.push({ ks: [k] });
      }
    }
    const den = op.den.toLowerCase();
    const madL = l => { if (!op.pendientes) return true; const y = pr.fn(l)[1]; return !y || op.pendientes(l) / y < 0.1; };
    const verQ = !!S.verQ;
    const celdaT = (l, fn, refR, minN) => {
      const [x, y] = fn(l), p = y ? x / y : null, md = madL(l), vale = y >= minN && md;
      if (!y) return { t: "·", cls: "tenue" };
      const tip = (prom ? fv(p) + " en promedio, " + n0(y) + " " + den : n0(x) + " de " + n0(y) + " " + den + " (" + fv(p) + ")") + (md ? "" : " (aún en revisión)");
      // en cantidad (Q): el número de casos; el color sigue marcando si la tasa está peor o mejor que su promedio
      return verQ ? { t: (prom ? y : x) ? n0(prom ? y : x) : "·", cls: vale ? "" : "tenue", bg: vale && x ? tono2(p, refR) : null, tip }
                  : { t: fv(p), cls: vale ? "" : "tenue", bg: vale ? tono2(p, refR) : null, tip };
    };
    const filaCeldas = (get, fn, refR) => cols.map(col => {
      let l = col.ks.flatMap(get); if (col.dia) l = l.filter(f => diaK(f) === col.dia);
      const cel = celdaT(l, fn, refR, col.dia ? MIN_T : 5);
      return col.cls ? { ...cel, cls: ((cel.cls || "") + " " + col.cls).trim() } : cel;
    });
    const rotK = k => rotP(k, gr) + (k === enC ? "*" : !maduro(k) ? "°" : "");
    const conMes = gr !== "mes", conDias = diasDeP.size > 0, nF = (conMes ? 1 : 0) + 1 + (conDias ? 1 : 0);
    const h1 = [], h2 = [], h3 = [];
    for (const m of mesesT) {
      const n = ksDe.get(m).reduce((s2, k) => s2 + (diasDeP.has(k) ? diasDeP.get(k).length + 1 : 1), 0);
      if (conMes) {
        if (!abiertoM(m)) { h1.push({ t: nombreMes(m), rows: nF, perTg: { id: "M|" + m, ab: false }, cls: "mesg" }); continue; }
        h1.push({ t: nombreMes(m), span: n, perTg: { id: "M|" + m, ab: true }, cls: "mesg" });
      }
      for (const k of ksDe.get(m)) {
        const tgk = gr === "dia" ? null : { id: gr + "|" + k, ab: diasDeP.has(k) };
        if (diasDeP.has(k)) {
          h2.push({ t: rotK(k), span: diasDeP.get(k).length + 1, perTg: tgk });
          h3.push(...diasDeP.get(k).map(dk2 => { const mm = dk2.slice(0, 7), d = +dk2.slice(8, 10); return { t: ddmm(mm, d), cls: dow(mm, d) === 0 ? "dom" : "" }; }), { t: "Total", cls: "mesg" });
        } else h2.push({ t: rotK(k), rows: conDias ? 2 : 1, perTg: tgk });
      }
    }
    const cabT = (primera, segunda) => {
      const lead = [{ t: primera, cls: "izq", rows: nF }, { t: segunda, cls: "st", rows: nF }], fin = [{ t: "Total", cls: "st", rows: nF }];
      const out = conMes ? [[...lead, ...h1, ...fin], h2] : [[...lead, ...h2, ...fin]];
      if (conDias) out.push(h3);
      return out.filter(r => r.length);
    };
    // tabla de arriba: canal › jefe › supervisor › vendedor; un clic en el nombre elige la fila para el detalle de abajo
    const listas = Object.fromEntries(ks.map(k => ["P" + k, grupos.get(k)]));
    const selT = op.detalle && S.selT && S.selT.pag === S.pag ? S.selT : null;
    const linea = (nombre, sb, path, cls) => {
      const tot = ks.flatMap(k => sb["P" + k]), [a, b] = pr.fn(tot), pt = b ? a / b : null;
      const id = path ? path.map(x => x[1]).join(" › ") : null;
      return fila([{ t: nombre, cls: "izq", sel: op.detalle ? { id, path } : null }, { t: n0(b), cls: "st" }, ...filaCeldas(k => sb["P" + k], pr.fn, ref),
        { t: verQ ? n0(prom ? b : a) : fv(pt), cls: "st", bg: b >= 5 && path ? tono2(pt, ref) : null, tip: n0(a) + " de " + n0(b) + " (" + fv(pt) + ")" }],
        ((cls || "") + (selT && id === selT.id ? " elegida" : "")).trim());
    };
    const filasT = jerarquia(listas, (k, sb, p) => linea(k, sb, p), sb => ks.reduce((s2, k) => s2 + sb["P" + k].length, 0)).concat([linea("Total", listas, null, "total")]);
    const tb = tabla("n pn-horiz", cabT(nomCol(), op.den), filasT);
    // abrir o cerrar todos a la vez
    const selQ = () => { const x = c("div", "pn-chips pn-vistas"); x.append(c("span", "pn-chips-t", "Ver en"));
      for (const [q, txt] of [[false, "%"], [true, "Cantidad"]]) {
        const b = c("button", verQ === q ? "on" : "", txt); b.type = "button";
        b.addEventListener("click", () => { S.verQ = q; pintar(); });
        x.append(b);
      }
      return x; };
    const botP = selQ();
    botP.append(c("span", "pn-chips-t", " "));
    if (gr !== "dia") for (const [ab, txt] of [[true, "+ Abrir días"], [false, "− Cerrar días"]]) {
      const b = c("button", ks.every(k => diasDeP.has(k) === ab) ? "on" : "", txt); b.type = "button";
      b.addEventListener("click", () => { S.perAb = { ...(S.perAb || {}), ...Object.fromEntries(ks.map(k => [gr + "|" + k, ab])) }; pintar(); });
      botP.append(b);
    }
    if (conMes) for (const [ab, txt] of [[true, "+ Abrir meses"], [false, "− Cerrar meses"]]) {
      const b = c("button", mesesT.every(m => abiertoM(m) === ab) ? "on" : "", txt); b.type = "button";
      b.addEventListener("click", () => { S.perAb = { ...(S.perAb || {}), ...Object.fromEntries(mesesT.map(m => ["M|" + m, ab])) }; pintar(); });
      botP.append(b);
    }
    requestAnimationFrame(() => { const w = tb.parentElement; if (w) w.scrollLeft = w.scrollWidth; });  // lo más reciente a la vista
    // tabla de abajo: el detalle (motivos) por periodo, de toda la selección o de la fila elegida arriba
    let tbDet = null, titDet = "", notaDet = "";
    if (op.detalle) {
      const enSelF = f => !selT || selT.path.every(([lv, v]) => llave(f, lv) === v);
      const getS = k => grupos.get(k).filter(enSelF), todoS = ks.flatMap(getS);
      const filasD = [];
      const filaD = (rot, fn, nivel, id, hijos, cls) => {
        const [a, b] = fn(todoS), rr = b ? a / b : null, ab = hijos && abierto(id);
        filasD.push(fila([{ t: rot, cls: "izq", nodo: cls === "total" ? undefined : { id, nivel, hijos, ab } }, { t: n0(a), cls: "st" }, ...filaCeldas(getS, fn, rr),
          { t: verQ ? n0(a) : fv(rr), cls: "st", tip: n0(a) + " de " + n0(b) + " " + den + " (" + fv(rr) + ")" }], ((cls || "") + (cls === "total" ? "" : nivel ? " sub n" + nivel : " n0") + (ab ? " abierta" : "")).trim()));
        return ab;
      };
      const pesoD = x => x.fn(todoS)[0];
      for (const g of [...op.detalle].filter(g2 => pesoD(g2) > 0).sort((x, y) => op.detalleEnOrden ? 0 : pesoD(y) - pesoD(x))) {
        const hijos = (g.hijos || []).filter(h => pesoD(h) > 0).sort((x, y) => pesoD(y) - pesoD(x));
        if (filaD(g.nombre, g.fn, 0, "det › " + g.nombre, hijos.length > 0)) for (const h of hijos) {
          const nietos = (h.hijos || []).filter(n => pesoD(n) > 0).sort((x, y) => pesoD(y) - pesoD(x)), idh = "det › " + g.nombre + " › " + h.nombre;
          if (filaD(h.nombre, h.fn, 1, idh, nietos.length > 0)) for (const n of nietos) filaD(n.nombre, n.fn, 2, idh + " › " + n.nombre, false);
        }
      }
      filaD(op.totalDetalle || "Total " + pr.nombre.toLowerCase(), op.fnTotal || pr.fn, 0, "det › total", false, "total");
      tbDet = tabla("n pn-horiz pn-mot", cabT(op.nomDetalle || "Motivo", op.casosDetalle || "Casos"), filasD);
      requestAnimationFrame(() => { const w = tbDet.parentElement; if (w) w.scrollLeft = w.scrollWidth; });
      titDet = (op.tituloDetalle || "Por qué") + " por " + NOM_T[gr][0] + " · " + (selT ? selT.id : "todos");
      notaDet = op.notaDetalle ? op.notaDetalle : (verQ ? "Cada celda: cuántas " + den + " tuvieron ese motivo en el " + NOM_T[gr][0] + " (los motivos suman el total; el color sigue la tasa)." : "Cada celda: " + den + " con ese motivo sobre todas las " + den + " del " + NOM_T[gr][0] + " (los motivos suman el total).") + " Rojo: más alto que el promedio de ese mismo motivo; verde: más bajo. " +
        "Dentro de un motivo, las reglas de admisión que marcó el SIG: una preventa puede tener varias, por eso no suman el motivo. " + (selT ? "Mirando solo " + selT.id + ": haz clic en Total, en la tabla de arriba, para volver a ver todo." : "Haz clic en el nombre de un canal, jefe, supervisor o vendedor en la tabla de arriba para ver solo sus motivos.");
    }
    // lectura: el último periodo cerrado y maduro contra su referencia (día: el mismo día de la semana de las 4 semanas anteriores)
    const leer = [], val = k => tasa(grupos.get(k), pr.fn), nomP = NOM_T[gr], art = { dia: ["los", "últimos"], sem: ["las", "últimas"], mes: ["los", "últimos"] }[gr];
    const dk = k => dow(k.slice(0, 7), +k.slice(8, 10));
    const esDV = k => gr !== "dia" || esVenta(k.slice(0, 7), +k.slice(8, 10));
    const cerr = ks.filter(k => k !== enC && val(k) !== null && maduro(k) && esDV(k) && (gr !== "sem" || finSem(k) - +k.slice(8, 10) >= 2));
    const pond = kk => { let a = 0, b = 0; for (const k of kk) { const [x, y] = pr.fn(grupos.get(k)); a += x; b += y; } return b ? a / b : null; };
    const pts = d => { const n = Math.abs(Math.round(d * 100)); return n + (n === 1 ? " pt" : " pts"); };
    let u = null, refKs = [], refTxt = "";
    if (cerr.length) {
      u = cerr[cerr.length - 1];
      refKs = gr === "dia" ? cerr.filter(k => k < u && dk(k) === dk(u)).slice(-4) : cerr.length > 1 ? [cerr[cerr.length - 2]] : [];
      refTxt = !refKs.length ? "" : gr !== "dia" ? rotP(refKs[0], gr, true) : refKs.length === 1 ? "el " + DL[dk(u)] + " anterior" : "los " + refKs.length + " " + DLP[dk(u)] + " anteriores";
      const refL = refKs.flatMap(k => grupos.get(k)), vRef = refKs.length ? tasa(refL, pr.fn, 1) : null, [nu, du] = pr.fn(grupos.get(u));
      const l = [cap(rotP(u, gr, true)) + ", " + pr.nombre.toLowerCase() + ": ", { b: fv(val(u)) }, " (" + n0(nu) + " de " + n0(du) + " " + den + ")"];
      if (vRef !== null) { const d = val(u) - vRef; l.push(Math.abs(d) < 0.005 ? "; igual que " : d > 0 ? "; sube " : "; baja ", ...(Math.abs(d) < 0.005 ? [] : [{ b: pts(d), cls: malo(d) ? "mal" : "ok" }, " contra "]), refTxt + " (" + fv(vRef) + ")"); }
      const prevs = gr === "dia" ? [] : cerr.slice(-5, -1);
      if (prevs.length >= 2) l.push("; promedio de " + art[0] + " " + prevs.length + " " + nomP[1] + " anteriores: " + fv(pond(prevs)));
      l.push(".");
      leer.push(l);
      // dirección: primera mitad contra segunda mitad de una ventana reciente
      const vent = cerr.slice(-({ dia: 20, sem: 8, mes: 6 }[gr]));
      if (vent.length >= 4) {
        const h = Math.floor(vent.length / 2), r1 = pond(vent.slice(0, h)), r2 = pond(vent.slice(vent.length - h)), d = r2 - r1;
        const rango = gr === "sem" ? "semanas del " + rotP(vent[0], "dia") + " al " + rotP(vent[vent.length - 1], "dia") : gr === "dia" ? "del " + rotP(vent[0], gr) + " al " + rotP(vent[vent.length - 1], gr) : "de " + rotP(vent[0], gr, true) + " a " + rotP(vent[vent.length - 1], gr, true);
        leer.push(["En " + art[0] + " " + art[1] + " " + vent.length + " " + (gr === "dia" ? (op.diasTxt || "días de venta") : nomP[1]) + " (" + rango + "): ",
          Math.abs(d) < 0.01 ? { b: "estable en " + fv(r2) } : { b: (d > 0 ? "sube" : "baja") + " de " + fv(r1) + " a " + fv(r2), cls: malo(d) ? "mal" : "ok" },
          " (primera mitad contra la segunda)."]);
      }
      if (vRef !== null && op.partes) {  // qué parte del indicador explica el cambio
        const xs = op.partes.map(s => { const p1 = tasa(grupos.get(u), s.fn, 1), p0 = tasa(refL, s.fn, 1); return { s, p1, p0, d: p1 === null || p0 === null ? 0 : p1 - p0 }; })
          .filter(x => Math.abs(x.d) >= 0.01).sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
        if (xs.length) leer.push(["Lo que más se movió contra " + refTxt + ": ", ...xs.slice(0, 2).flatMap((x, i) => [i ? "; " : "", { b: x.s.nombre + " " + fv(x.p0) + " → " + fv(x.p1), cls: malo(x.d) ? "mal" : "ok" }]), " (" + (op.txtPartes || "% sobre " + den) + ")."]);
      }
      if (vRef !== null) {  // quién se movió más en el nivel elegido (con base suficiente en los dos)
        const porK = lst => { const m = new Map(); for (const f of lst) { const kk = llave(f, S.seg); if (!m.has(kk)) m.set(kk, []); m.get(kk).push(f); } return m; };
        const mu = porK(grupos.get(u)), ma = porK(refL), MIN_U = gr === "dia" ? 10 : 20;
        const xs = [...mu].filter(([kk, l]) => ma.has(kk) && pr.fn(l)[1] >= MIN_U && pr.fn(ma.get(kk))[1] >= MIN_U)
          .map(([kk, l]) => { const p1 = tasa(l, pr.fn, 1), p0 = tasa(ma.get(kk), pr.fn, 1); return { kk, p1, p0, d: p1 - p0 }; }).sort((x, y) => (op.bajoBueno ? y.d - x.d : x.d - y.d));
        if (xs.length >= 2) {
          const peor = xs[0], mejor = xs[xs.length - 1], frag = [];
          if (malo(peor.d) && Math.abs(peor.d) >= 0.01) frag.push("empeora más ", { b: peor.kk + " (" + fv(peor.p0) + " → " + fv(peor.p1) + ")", cls: "mal" });
          if (!malo(mejor.d) && Math.abs(mejor.d) >= 0.01) frag.push(frag.length ? "; mejora más " : "mejora más ", { b: mejor.kk + " (" + fv(mejor.p0) + " → " + fv(mejor.p1) + ")", cls: "ok" });
          if (frag.length) leer.push(["Por " + nomSeg().toLowerCase() + " contra " + refTxt + ": ", ...frag, " (con " + MIN_U + " o más " + den + " en los dos)."]);
        }
      }
      // periodos posteriores que aún no se pueden leer
      const verdes = ks.filter(k => k > u && k !== enC && !maduro(k));
      if (verdes.length) leer.push([cap(verdes.length === 1 ? rotP(verdes[0], gr, true) : art[0] + " " + verdes.length + " " + nomP[1] + " siguientes (hasta " + rotP(verdes[verdes.length - 1], gr, true) + ")") + " todavía ",
        { b: verdes.length === 1 ? "no se lee" : "no se leen", cls: "medio" }, ": más del 10% de sus " + den + " sigue en camino y su tasa todavía va a subir."]);
    }
    if (enC && grupos.has(enC)) {
      const lc = grupos.get(enC), [x, y] = pr.fn(lc), pe = op.pendientes ? op.pendientes(lc) : 0;
      leer.push([cap(rotP(enC, gr, true)) + " (en curso) va en ", { b: y ? fv(x / y) : "—" }, " con " + n0(y) + " " + den + (pe ? "; " + n0(pe) + " " + op.txtPend + ", así que todavía no es comparable." : ".")]);
    }
    const ESE = { dia: ["ese", "el"], sem: ["esa", "la"], mes: ["ese", "el"] }[gr];
    const nota = "Cada " + nomP[0] + ": " + pr.nombre.toLowerCase() + " sobre las " + den + " de " + ESE[0] + " " + nomP[0] + (gr === "sem" ? " (lunes a domingo; la semana que cruza el fin de mes se parte en dos, una en cada mes)" : "") +
      ". Sin punto si hay menos de " + MIN_T + (op.pendientes ? " o si más del 10% sigue en revisión" : "") + ". La escala empieza donde empiezan los datos, para que se vea cuánto se mueve" + (gr === "mes" ? ". * en curso." : "; " + ESE[1] + " " + NOM_T[gr][0] + " en curso no se grafica hasta cerrar.");
    const notaT = (gr === "dia" ? "" : "Usa + en cada " + nomP[0] + " para ver sus días y − para volver a su total. ") + (verQ ? "Cada celda: cuántos casos hubo en el " + nomP[0] + " (pasa el cursor para ver el %); el color sigue la tasa." : "Cada celda: % del " + nomP[0] + " (pasa el cursor para ver los casos).") + " Rojo: peor que el total del periodo elegido (" + fv(ref) + "); verde: mejor. Gris: menos de 5 " + den + (op.pendientes ? " o más del 10% aún en revisión (°)" : "") + ". * en curso.";
    return { graf, grafPartes, tabla: tb, botP, selQ, tbDet, titDet, notaDet, leer, nota, notaT, ref, gr, u, refKs, grupos, refTxt };
  }

  // ---------------------------------------------------------------- página: embudo de validación (preevaluaciones)
  const EV_TXT = ["Validada", "Observada", "Sin revisar", "Rechazada"];
  const instPre = f => f.ev === 0 && (f.sc === 0 || f.ec === 0);
  function medirPre(l) {
    const r = { reg: l.length, val: 0, obs: 0, srev: 0, rech: 0, inst: 0, sb: 0, anu: 0, sinFirma: 0, rechSinFirma: 0 };
    const mejor = new Map();  // mejor resultado de cada cliente: 4 instalada, 3 validada, 2 en la mesa, 1 rechazada
    for (const f of l) {
      if (f.ev === 0) r.val++; else if (f.ev === 1) r.obs++; else if (f.ev === 2) r.srev++; else r.rech++;
      const ins = instPre(f);
      if (ins) r.inst++;
      else if (f.ev === 0 && f.sc === 2) r.anu++;
      else if (f.ev === 0 && f.ec === 2) r.sb++;
      if (f.ev === 2 && !f.fi) r.sinFirma++;
      if (f.ev === 3 && !f.fi) r.rechSinFirma++;
      const nivel = ins ? 4 : f.ev === 0 ? 3 : f.ev === 3 ? 1 : 2;
      mejor.set(f.cl, Math.max(mejor.get(f.cl) || 0, nivel));
    }
    r.cli = mejor.size;
    let cr = 0, ci = 0; for (const v of mejor.values()) { if (v === 1) cr++; if (v === 4) ci++; }
    r.pVal = r.reg ? r.val / r.reg : null; r.pRech = r.reg ? r.rech / r.reg : null; r.pInst = r.reg ? r.inst / r.reg : null;
    r.pRechCli = r.cli ? cr / r.cli : null; r.pInstCli = r.cli ? ci / r.cli : null;
    return r;
  }
  const conOrden = f => f.ev === 0 && (instPre(f) || f.sc === 1 || f.sc === 2 || (f.sc === 3 && f.ec === 1));  // validada con cupo y orden
  function pasosPre(l) {
    const reg = l.length, val = l.filter(f => f.ev === 0), ord = val.filter(conOrden), ins = ord.filter(instPre);
    return { reg, val: val.length, ord: ord.length, ins: ins.length,
             rech: l.filter(f => f.ev === 3).length, mesa: l.filter(f => f.ev === 1 || f.ev === 2).length,
             sb: val.filter(f => !conOrden(f) && f.ec === 2).length, sinCupo: val.filter(f => !conOrden(f) && f.ec !== 2).length,
             pend: ord.filter(f => !instPre(f) && f.sc !== 2).length, anu: ord.filter(f => !instPre(f) && f.sc === 2).length };
  }
  const tPaso = (p, ok, medio) => p === null || !isFinite(p) ? "" : p >= ok ? "ok" : p >= medio ? "medio" : "mal";
  const tRech = p => p === null ? "" : p <= 0.25 ? "ok" : p <= 0.35 ? "medio" : "mal";
  const tInst = p => p === null ? "" : p >= 0.65 ? "ok" : p >= 0.55 ? "medio" : "mal";
  // ---------------------------------------------------------------- rechazos y observaciones: selector de vistas y validación con IA
  // los canales donde la IA ya validó alguna preventa. Sale de la data y no de una lista fija, porque se va prendiendo
  // canal por canal: empezó en Verticales (agosto), siguió Call center y CCI (octubre) y entró a Campo el 15.12.2026.
  const canalesIA = () => X.B.orden_canales.filter(ca => X.pre.some(f => f.va === 1 && f.dim.canal === ca));
  const lista = xs => xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " y " + xs[xs.length - 1];

  // ---------------------------------------------------------------- quién deja más preventas en stand by (Luis, 19.12.2026)
  // Va al pie del Funnel y de Rechazos, con las mismas columnas de mes y día de esas vistas, pero ordenado de mayor a menor:
  // así se ve de una quién concentra el stand by. El motivo y el área responsable salen del backlog del SIG (script 73).
  const NIV_SB = [["canal", "Canal", f => f.dim.canal], ["jefe", "Jefe", f => f.dim.jefe],
                  ["sup", "Supervisor", f => f.dim.sup], ["vend", "Vendedor", f => f.dim.n]];
  const TOPE_SB = 20;
  const SIN_VEND = "Sin vendedor: la registró el supervisor";
  function topStandBy(base, per) {
    const sby = f => conOrden(f) && !instPre(f) && f.sc !== 2 && f.ec === 2;
    if (!base.some(sby)) return null;
    // columnas: los mismos meses y días del resto de la página (el mes se abre y se cierra con el mismo botón)
    const porDia = new Map(), porMes = new Map();
    for (const f of base) {
      const k = f.vm + "-" + pad(f.vd);
      if (!porDia.has(k)) porDia.set(k, []);
      porDia.get(k).push(f);
      if (!porMes.has(f.vm)) porMes.set(f.vm, []);
      porMes.get(f.vm).push(f);
    }
    const ms = [...porMes.keys()].sort();
    const pv = columnasMes(ms, m => [...porDia.keys()].filter(k => k.startsWith(m)).map(k => +k.slice(8, 10)).sort((a, b) => a - b));
    const cols = pv.cols.map(cl => ({ ...cl, l: (cl.d ? porDia.get(cl.m + "-" + pad(cl.d)) : porMes.get(cl.m)) || [] }));
    const colDe = new Map();   // a qué columnas de día y de mes cae cada preventa, para contar rápido por fila
    cols.forEach((cl, i) => { for (const f of cl.l) { if (!colDe.has(f)) colDe.set(f, []); colDe.get(f).push(i); } });
    const valsDe = l => { const v = cols.map(() => 0); for (const f of l) for (const i of colDe.get(f) || []) v[i]++; return v; };
    const princ = (l, campo) => {
      const m = new Map();
      for (const f of l) if (f[campo]) m.set(f[campo], (m.get(f[campo]) || 0) + 1);
      const x = [...m].sort((a, b) => b[1] - a[1])[0];
      return x ? x[0] + " · " + n0(x[1]) : "Sin dato en el backlog";
    };
    // color solo en las columnas de día; el máximo de cada grupo de hermanos manda, para que un día suelto no pinte todo
    const linea = (nom, vals, sb, ord, cls, maxDia, nodo) => {
      const tasa = ord ? sb.length / ord : null;
      return fila([{ t: nom, cls: "izq", ...(nodo ? { nodo } : {}) },
        ...vals.map((v, i) => ({ t: v ? n0(v) : "·", cls: cols[i].cls || "", bg: v && cols[i].d && maxDia ? calor(Math.min(v, maxDia), maxDia, "192, 57, 43") : null })),
        { t: n0(sb.length), cls: "st" }, { t: ord ? n0(ord) : "·" },
        { t: pc(tasa), cls: "pill " + (tasa === null ? "" : tasa >= 0.15 ? "mal" : tasa >= 0.08 ? "medio" : "ok") },
        { t: princ(sb, "bk"), cls: "izq tenue" }, { t: princ(sb, "ba"), cls: "izq tenue" }], cls);
    };
    // desplegable canal ▸ jefe ▸ supervisor ▸ vendedor (Luis, 21.12.2026), como la matriz de arriba y no con botones.
    // El id lleva "sb ›" delante para que abrir un canal aquí no abra el mismo canal en la otra tabla.
    const filas = [];
    const rec = (sub, path, k) => {
      const [, , de] = NIV_SB[k], grupos = new Map();
      for (const f of sub) { const key = de(f) || (k === NIV_SB.length - 1 ? SIN_VEND : "Sin dato"); if (!grupos.has(key)) grupos.set(key, []); grupos.get(key).push(f); }
      const items = [...grupos].map(([key, l]) => ({ key, l, sb: l.filter(sby), ord: l.filter(conOrden).length }))
        .filter(it => it.sb.length).sort((a, b) => b.sb.length - a.sb.length || String(a.key).localeCompare(String(b.key)));
      const top = items.slice(0, TOPE_SB), resto = items.slice(TOPE_SB);
      const vals = new Map(top.map(it => [it.key, valsDe(it.sb)]));
      const maxDia = Math.max(1, ...cols.map((cl, i) => cl.d ? Math.max(0, ...top.map(it => vals.get(it.key)[i])) : 0));
      for (const it of top) {
        const id = ["sb", ...path, it.key].join(" › "), hijos = k < NIV_SB.length - 1, ab = hijos && abierto(id);
        filas.push(linea(it.key, vals.get(it.key), it.sb, it.ord, ((k ? "sub n" + k : "n0") + (ab ? " abierta" : "")), maxDia, { id, nivel: k, hijos, ab }));
        if (ab) rec(it.l, [...path, it.key], k + 1);
      }
      if (resto.length) {
        const sbR = resto.flatMap(it => it.sb);
        filas.push(linea("Los demás (" + resto.length + ")", valsDe(sbR), sbR, resto.reduce((a, it) => a + it.ord, 0), "tenue" + (k ? " sub n" + k : ""), maxDia));
      }
    };
    rec(base, [], 0);
    filas.push(linea("Total", cols.map(cl => cl.l.filter(sby).length), base.filter(sby), base.filter(conOrden).length, "total", 0));
    const cab = cabMes(NIV_SB.map(x => x[1]).join(" › "), pv), rows2 = pv.r2.length ? 2 : 0;
    cab[0].push({ t: "Ventas con orden", rows: rows2 }, { t: "% en stand by", rows: rows2 },
      { t: "Motivo principal", cls: "izq", rows: rows2 }, { t: "Área responsable", cls: "izq", rows: rows2 });
    const ctrl = c("div", "pn-ctrl"); ctrl.append(botonesMeses(ms));
    return tarjeta("Quién deja más preventas en stand by" + (per || ""), [ctrl, tabla("n", cab, filas)],
      "Stand by: la preventa ya tiene su orden, no está instalada ni anulada, y el SIG la dejó en espera. Cada columna es el día en que entró la preventa. "
      + "Se abre con el triángulo: canal, jefe, supervisor y vendedor, de mayor a menor stand by. El % va sobre las ventas con orden de esa misma fila. "
      + "Motivo y área salen del backlog del SIG. En cada nivel se listan los " + TOPE_SB + " primeros y el resto va junto.");
  }

  function selectorEmb(vista) {
    const sel = c("div", "pn-chips pn-vistas");
    for (const [k, txt] of [["rech", "Por qué se rechaza"], ["obs", "Por qué se observa"], ["exc", "Excepciones"], ["ia", "Validación con IA"]]) {
      const b = c("button", vista === k ? "on" : "", txt); b.type = "button";
      b.addEventListener("click", () => { S.vistaEmb = k; pintar(); });
      sel.append(b);
    }
    return sel;
  }
  function cuerpoIA(cuerpo, base, INF, GR, selector) {
    const CIA = canalesIA(), txtCIA = lista(CIA);
    const baseIA = base.filter(f => CIA.includes(f.dim.canal));
    if (!baseIA.length) { cuerpo.append(selector, c("div", "vacio", "La IA valida en " + txtCIA + ": no hay preventas de esos canales con estos filtros.")); return; }
    const motIA = X.B.motivos_ia || [];
    const cnt = (l, fn) => l.filter(fn).length;
    const esIA = f => f.va === 1, validada = f => f.va > 0, obsIA = f => f.oi > 0, obsGen = f => f.mo && !INF.has(f.mo), gmOf = f => f.gm || "Otros";
    const enRev = l => cnt(l, f => f.ev === 1 || f.ev === 2);
    const quien = l => [cnt(l, esIA), cnt(l, validada)];
    const porMot = motIA.map((m, i) => [m, i, cnt(baseIA, f => f.oi & (1 << i))]).filter(x => x[2]).sort((a, b) => b[2] - a[2]);
    const fnMot = i => l => [cnt(l, f => f.oi & (1 << i)), l.length];
    const grs = GR.filter(g => base.some(f => obsGen(f) && gmOf(f) === g));
    const ct = X.cp, corte = ct ? [mk(ct.y, ct.m), ct.d] : null;
    const ponIA = s => typeof s === "string" ? s.replace(/\bia\b/g, "IA") : s && s.b ? { ...s, b: ponIA(s.b) } : s;  // el título baja a minúsculas y "IA" pierde su forma
    const comun = { dia: f => [f.vm, f.vd], corte, den: "Preventas", pendientes: enRev, txtPend: "preventas en revisión" };
    // 1 · ratios: cuánto resuelve la IA y cuánto una persona
    const TQ = tendencia({ ...comun, lista: baseIA, principal: { nombre: "Aprobadas por la IA", color: "#1F9BB0", den: "Validadas", fn: quien }, bajoBueno: false, den: "Validadas", pendientes: null,
      partes: CIA.filter(ca => baseIA.some(f => f.dim.canal === ca))  // con un canal filtrado no se pintan las líneas vacías de los otros
        .map(ca => ({ nombre: ca, fn: l => quien(l.filter(f => f.dim.canal === ca)) })), txtPartes: "por canal" });
    TQ.leer.forEach((ln, i) => { TQ.leer[i] = ln.map(ponIA); });
    const fuera = X.B.orden_canales.filter(ca => ca !== "Otros" && !CIA.includes(ca) && X.pre.some(f => f.dim.canal === ca));
    TQ.leer.push(["La IA valida en " + txtCIA + (fuera.length ? "; " + lista(fuera) + " pasa siempre por una validadora, por eso no entra en estas cifras" : "") + "."]);
    // 2 · motivos por los que observa la IA
    const TI = tendencia({ ...comun, lista: baseIA, principal: { nombre: "Observadas por la IA", color: "#E09B00", den: "Preventas", fn: l => [cnt(l, obsIA), l.length] }, bajoBueno: true,
      partes: porMot.slice(0, 5).map(([m, i]) => ({ nombre: m, fn: fnMot(i) })), txtPartes: "cada motivo sobre las preventas",
      detalle: porMot.map(([m, i]) => ({ nombre: m, fn: fnMot(i) })), nomDetalle: "Motivo de la IA", casosDetalle: "Observadas por la IA", tituloDetalle: "Por qué observa la IA",
      notaDetalle: "Cada fila: el % sobre las preventas de " + txtCIA + " en ese periodo. Rojo: peor que el promedio de esa fila; verde: mejor. Mira qué motivo viene creciendo." });
    TI.leer.forEach((ln, i) => { TI.leer[i] = ln.map(ponIA); });
    if (porMot.length) TI.leer.push(["Motivo principal de la IA: ", { b: porMot[0][0] + " (" + n0(porMot[0][2]) + ", " + pc(porMot[0][2] / Math.max(1, cnt(baseIA, obsIA))) + " de lo que observa)" }, "."]);
    // 3 · motivos en general (IA y validadoras)
    const TG = tendencia({ ...comun, lista: base, principal: { nombre: "Con observación", color: "#C0392B", den: "Preventas", fn: l => [cnt(l, obsGen), l.length] }, bajoBueno: true,
      detalle: grs.map(g => ({ nombre: g, fn: l => [cnt(l, f => obsGen(f) && gmOf(f) === g), l.length],
        hijos: [...new Set(base.filter(f => obsGen(f) && gmOf(f) === g).map(f => f.mo))].map(m => ({ nombre: m, fn: l => [cnt(l, f => obsGen(f) && f.mo === m), l.length] })) })),
      nomDetalle: "Motivo", casosDetalle: "Observadas", tituloDetalle: "Por qué se observa, la IA y las validadoras juntas",
      notaDetalle: "Cada fila: el % sobre las preventas de todos los canales en ese periodo. Rojo: peor que el promedio de esa fila; verde: mejor. Abre un grupo para ver sus motivos." });
    const [aI, vI] = quien(baseIA), nObs = cnt(baseIA, obsIA);
    const kp = c("div", "pn-kpis");
    kp.append(kpi("Aprobadas por la IA", pc(vI ? aI / vI : null), n0(aI) + " de " + n0(vI) + " validadas"),
      kpi("Aprobadas por una persona", pc(vI ? (vI - aI) / vI : null), n0(vI - aI) + " validadas"),
      kpi("Observadas por la IA", n0(nObs), pc(baseIA.length ? nObs / baseIA.length : null) + " de las preventas"));
    const msP = S.meses.filter(m => X.mesesPre.includes(m));
    const perP = rangoTxt() ? " · " + rangoTxt() : msP.length > 1 ? " · preventas de " + MESC[parte(msP[0])[1]].toLowerCase() + " a " + MESC[parte(msP[msP.length - 1])[1]].toLowerCase() : msP.length ? " · preventas de " + nombreMes(msP[0]).toLowerCase() : "";
    const porP = " por " + NOM_T[TQ.gr][0];
    const ctrl = c("div", "pn-ctrl"); ctrl.append(selector, selGrupo());
    cuerpo.append(kp, conclusiones("Cómo viene la IA" + porP, TQ.leer),
      tarjeta("Validadas que aprobó la IA, sin una persona" + porP + perP, [ctrl, TQ.graf], TQ.nota + " La IA es el usuario automático del SIG."),
      ...(TQ.grafPartes ? [tarjeta("Aprobadas por la IA, por canal" + porP, TQ.grafPartes, "Cada línea: % de las validadas de ese canal que aprobó la IA.")] : []),
      tarjeta("Validadas que aprobó la IA" + porP + " · " + nomCol().toLowerCase(), [TQ.botP, TQ.tabla], TQ.notaT),
      conclusiones("Por qué observa la IA" + porP, TI.leer),
      ...(TI.grafPartes ? [tarjeta("Motivos de la IA" + porP + perP, TI.grafPartes, "Cada línea: preventas con ese motivo sobre las preventas del periodo (los cinco motivos más frecuentes). El motivo se saca del comentario que escribe la IA al observar.")] : []),
      tarjeta(TI.titDet, [TI.selQ(), TI.tbDet], TI.notaDet),
      tarjeta(TG.titDet, [TG.selQ(), TG.tbDet], TG.notaDet));
  }

  function pagEmbudo(cuerpo) {
    if (!X.pre.length) { cuerpo.append(c("div", "vacio", "Aún no hay datos de la mesa de validación. Pega el archivo en Info ZaaZ/Preevaluaciones.")); return; }
    if (!esJer()) S.seg = "canal";
    const base = X.pre.filter(f => pasa(f.dim) && S.meses.includes(f.vm) && f.vd >= S.d1 && f.vd <= S.d2 && okDia(f.vm, f.vd) && okW(f.vw) && okHora(f.vmin));
    if (!base.length) { cuerpo.append(c("div", "vacio", "No hay preventas con estos filtros.")); return; }
    const T = medirPre(base);
    const P = pasosPre(base), q = (a, b) => b ? a / b : null;
    const flujo = c("div", "emb-flujo");
    const paso = (num, rot, n, sub, fin) => { const x = c("div", "emb-paso" + (fin ? " fin" : "")); x.append(c("small", null, num), c("b", null, n0(n)), c("span", null, rot), c("em", null, sub)); return x; };
    const flecha = (pasa, tono, fugas) => {
      const x = c("div", "emb-flecha"); x.append(c("strong", "pasa " + tono, "pasa " + pc(pasa)), c("i", null, "→"));
      for (const [txt, n] of fugas) if (n) x.append(c("span", "fuga", "−" + n0(n) + " " + txt));
      return x;
    };
    flujo.append(paso("1", "Preventas que entran al SIG", P.reg, n0(T.cli) + " clientes"),
      flecha(q(P.val, P.reg), tPaso(q(P.val, P.reg), 0.7, 0.6), [["rechazadas", P.rech], ["aún en revisión", P.mesa]]),
      paso("2", "Preventas validadas", P.val, pc(q(P.val, P.reg)) + " de las preventas"),
      flecha(q(P.ord, P.val), tPaso(q(P.ord, P.val), 0.9, 0.8), [["en espera (stand by)", P.sb], ["sin cupo", P.sinCupo]]),
      paso("3", "Ventas en Scord", P.ord, pc(q(P.ord, P.reg)) + " de las preventas"),
      flecha(q(P.ins, P.ord), tPaso(q(P.ins, P.ord), 0.9, 0.8), [["por instalar", P.pend], ["anuladas", P.anu]]),
      paso("4", "Instaladas", P.ins, pc(q(P.ins, P.reg)) + " de las preventas", true));
    const kp = c("div", "pn-kpis");
    kp.append(kpi("Ventas registradas", n0(T.reg), n0(T.cli) + " clientes"),
      kpi("Validadas", pc(T.pVal), n0(T.val) + " ventas", tInst(T.pVal)),
      kpi("Observadas", n0(T.obs), "por corregir", T.obs ? "medio" : ""),
      kpi("Sin revisar", n0(T.srev), n0(T.sinFirma) + " sin firma del cliente", T.srev ? "medio" : ""),
      kpi("Rechazadas", pc(T.pRech), pc(T.pRechCli) + " de los clientes", tRech(T.pRech)),
      kpi("Instaladas", pc(T.pInst), pc(T.pInstCli) + " de los clientes", tInst(T.pInst)));
    // motivos
    const mot = new Map();
    for (const f of base) { if (!f.mo) continue; if (!mot.has(f.mo)) mot.set(f.mo, { obs: 0, rech: 0, val: 0, n: 0 }); const m = mot.get(f.mo); m.n++; if (f.ev === 1) m.obs++; else if (f.ev === 3) m.rech++; else if (f.ev === 0) m.val++; }
    const motOrd = [...mot].sort((a, b) => b[1].n - a[1].n);
    const leer = [];
    leer.push(["De ", { b: n0(T.reg) }, " preventas (" + n0(T.cli) + " clientes) se validó el ", { b: pc(T.pVal), cls: tInst(T.pVal) }, " y se instaló el ", { b: pc(T.pInst), cls: tInst(T.pInst) },
      " (" + pc(T.pInstCli) + " de los clientes: un mismo cliente puede tener más de una preventa)."]);
    leer.push(["Rechazadas: ", { b: n0(T.rech) + " (" + pc(T.pRech) + ")", cls: tRech(T.pRech) }, "; ", { b: n0(T.rechSinFirma) }, " de ellas porque el cliente no firmó el contrato."]);
    if (T.obs || T.srev) leer.push(["Aún en revisión: ", { b: n0(T.obs) + " observadas", cls: T.obs ? "mal" : "" }, " que el vendedor debe corregir y ", { b: n0(T.srev) + " sin revisar" },
      " (" + n0(T.sinFirma) + " esperan la firma del cliente)."]);
    if (P.sb + P.sinCupo + P.pend + P.anu) leer.push(["Validadas que aún no se instalan: ", { b: n0(P.sb) + " en espera (stand by)", cls: P.sb ? "mal" : "" }, " y " + n0(P.sinCupo) + " sin cupo, antes de pasar a Scord; ya como ventas en Scord, ",
      { b: n0(P.pend) + " por instalar" }, " y " + n0(P.anu) + " anuladas."]);
    if (motOrd.length) leer.push(["Motivo más frecuente: ", { b: motOrd[0][0] + " (" + n0(motOrd[0][1].n) + ")" }, "."]);
    // tabla por canal, jefe, supervisor y vendedor: tres vistas (embudo, por qué se rechaza, por qué se observa)
    const listas = { T: base };
    const INF = new Set(["Rechazo automático: el cliente no firmó", "El cliente no firmó el contrato", "Rechazada sin motivo anotado", "Espera la firma del cliente"]);
    const GR = ["Cliente no completó", "Llenado y documentos", "Duplicados y coincidencias", "Política y riesgo", "Sin motivo anotado", "Otros"];
    const vista = S.vistaEmb === "embudo" || !S.vistaEmb ? "rech" : S.vistaEmb;  // el embudo vive en Proceso de punta a punta
    if (vista === "ia") { cuerpoIA(cuerpo, base, INF, GR, selectorEmb(vista)); return; }
    const GX = ["Recibo de servicio", "Dirección con cliente activo o deuda", "Firma e identidad", "Servicio adicional", "Cobertura y vivienda", "Otros"];
    const conExc = l => l.filter(f => f.xe);
    const delGrupo = (l, g) => vista === "rech" ? l.filter(f => f.ev === 3 && (f.gm || "Sin motivo anotado") === g).length
                                               : l.filter(f => f.mo && !INF.has(f.mo) && (f.gm || "Otros") === g).length;
    const gruposV = vista === "exc" ? GX.filter(g => base.some(f => f.gx === g)) : GR.filter(g => base.some(f => vista === "rech" ? f.ev === 3 && (f.gm || "Sin motivo anotado") === g : f.mo && !INF.has(f.mo) && (f.gm || "Otros") === g));
    // máximo de cada columna (tasa sobre las ventas de la fila) para el color, entre filas con 20 o más ventas
    const maxTasa = {};
    if (vista !== "embudo") {
      const porJefeSup = new Map();
      for (const f of base) for (const k of ["c|" + f.dim.canal, "j|" + f.dim.jefe, "s|" + f.dim.sup, "v|" + f.dim.n]) { if (!porJefeSup.has(k)) porJefeSup.set(k, []); porJefeSup.get(k).push(f); }
      for (const g of gruposV) maxTasa[g] = Math.max(0.0001, ...[...porJefeSup.values()].filter(l => l.length >= 20).map(l => (vista === "exc" ? l.filter(f => f.gx === g).length : delGrupo(l, g)) / l.length));
      maxTasa.__exc = Math.max(0.0001, ...[...porJefeSup.values()].filter(l => l.length >= 20).map(l => conExc(l).length / l.length));
    }
    const RGB_V = vista === "rech" ? "192, 57, 43" : "224, 155, 0";
    const linea = (nombre, sb, path, cls) => {
      const r = medirPre(sb.T);
      // ventas del SIG que llegaron a Scord (tienen orden) y cómo terminaron allá
      const enScord = l => l.filter(f => f.sc !== 3);
      const scord = l => { const e = enScord(l); return { n: e.length, ins: e.filter(f => f.sc === 0).length, pend: e.filter(f => f.sc === 1).length, anu: e.filter(f => f.sc === 2).length }; };
      const np = (n, base) => n ? n0(n) + " · " + pc(base ? n / base : null) : "·";
      if (vista === "embudo") {
        const x = pasosPre(sb.T), qq = (a, b) => b ? a / b : null, np2 = (n, b) => n0(n) + " · " + pc(qq(n, b));
        return fila([{ t: nombre, cls: "izq" }, { t: n0(x.reg), cls: "st" },
          { t: np2(x.val, x.reg), cls: "pill " + tPaso(qq(x.val, x.reg), 0.7, 0.6) }, { t: np2(x.ord, x.val), cls: "pill " + tPaso(qq(x.ord, x.val), 0.9, 0.8) },
          { t: np2(x.ins, x.ord), cls: "pill " + tPaso(qq(x.ins, x.ord), 0.9, 0.8) }, { t: pc(qq(x.ins, x.reg)), cls: "st pill " + tInst(qq(x.ins, x.reg)) }], cls);
      }
      if (vista === "exc") {
        const ex = conExc(sb.T), sinEx = sb.T.filter(f => !f.xe), a = scord(ex), b = scord(sinEx);
        const pIns = a.n ? a.ins / a.n : null, pInsSin = b.n ? b.ins / b.n : null;
        return fila([{ t: nombre, cls: "izq" }, { t: n0(r.reg), cls: "st" },
          { t: np(ex.length, r.reg), bg: ex.length && r.reg >= 5 ? calor(Math.min(ex.length / r.reg, maxTasa.__exc), maxTasa.__exc, "68, 63, 143") : null },
          { t: a.n ? n0(a.n) : "·" }, { t: np(a.ins, a.n), cls: a.n ? "pill " + tInst(pIns) : "" }, { t: np(a.pend, a.n) }, { t: np(a.anu, a.n), cls: a.anu ? "mal" : "" },
          { t: pc(pInsSin), cls: "tenue" }], cls);
      }
      const tot = vista === "rech" ? r.rech : sb.T.filter(f => f.mo && !INF.has(f.mo)).length;
      const celdas = gruposV.map(g => {
        const n = delGrupo(sb.T, g), tasa = r.reg ? n / r.reg : 0;
        return { t: n ? n0(n) + " · " + pc(tasa) : "·", bg: n && r.reg >= 5 ? calor(Math.min(tasa, maxTasa[g]), maxTasa[g], RGB_V) : null };
      });
      return fila([{ t: nombre, cls: "izq" }, { t: n0(r.reg), cls: "st" }, { t: n0(tot) }, { t: pc(r.reg ? tot / r.reg : null), cls: "pill " + (vista === "rech" ? tRech(r.reg ? tot / r.reg : null) : "") }, ...celdas], cls);
    };
    const filasT = jerarquia(listas, (k, sb, p) => linea(k, sb, p), sb => sb.T.length).concat([linea("Total", listas, null, "total")]);
    const cab = vista === "exc"
      ? [[{ t: nomCol(), cls: "izq", rows: 2 }, { t: "Preventas", cls: "st", rows: 2 }, { t: "SIG", span: 1 }, { t: "Scord: cómo terminan", span: 4 }, { t: "Para comparar", span: 1 }],
         [{ t: "Con excepción · % de sus preventas" }, { t: "Pasaron a Scord (ventas)" }, { t: "Instaladas" }, { t: "Por instalar" }, { t: "Anuladas" }, { t: "% instaladas sin excepción" }]]
      : vista === "embudo"
      ? [[{ t: nomCol(), cls: "izq", rows: 2 }, { t: "1 · SIG", cls: "st" }, { t: "2 · SIG" }, { t: "3 · Scord" }, { t: "4 · Scord" }, { t: "De punta a punta", cls: "st" }],
         [{ t: "Preventas", cls: "st" }, { t: "Validadas · % que pasa" }, { t: "Ventas en Scord · % que pasa" }, { t: "Instaladas · % que pasa" }, { t: "Instaladas ÷ preventas", cls: "st" }]]
      : [[{ t: nomCol(), cls: "izq", rows: 2 }, { t: "Preventas", cls: "st", rows: 2 }, { t: vista === "rech" ? "Rechazadas" : "Con observación", rows: 2 }, { t: "%", rows: 2 },
          { t: vista === "rech" ? "Por qué se rechaza (preventas · % del total de la fila)" : "Por qué se observa, aunque después pase (preventas · % del total de la fila)", span: gruposV.length }],
         gruposV.map(g => ({ t: g }))];
    const selector = selectorEmb(vista);
    // quién concentra más: jefe y supervisor con la tasa más alta en el grupo principal (con 30 o más ventas)
    const peorDe = (nivel, g, esRech) => {
      const m = new Map();
      for (const f of base) { const k = nivel === "jefe" ? f.dim.jefe : f.dim.sup; if (!m.has(k)) m.set(k, []); m.get(k).push(f); }
      const xs = [...m].filter(([, l]) => l.length >= 30).map(([k, l]) => [k, (esRech ? l.filter(f => f.ev === 3 && (f.gm || "Sin motivo anotado") === g) : l.filter(f => f.mo && !INF.has(f.mo) && (f.gm || "Otros") === g)).length, l.length]);
      return xs.sort((a, b) => b[1] / b[2] - a[1] / a[2])[0];
    };
    {
      const ex = conExc(base), exS = ex.filter(f => f.sc !== 3), sinS = base.filter(f => !f.xe && f.sc !== 3);
      const pI = l => l.length ? l.filter(f => f.sc === 0).length / l.length : null, pA = l => l.length ? l.filter(f => f.sc === 2).length / l.length : null;
      if (ex.length) leer.push(["Preventas aprobadas con excepción en el SIG: ", { b: n0(ex.length) }, "; pasaron a Scord como venta ", n0(exS.length), ". De esas ventas se instaló el ", { b: pc(pI(exS)), cls: tInst(pI(exS)) },
        " y se anuló el ", { b: pc(pA(exS)), cls: pA(exS) > pA(sinS) ? "mal" : "" }, " (sin excepción: " + pc(pI(sinS)) + " instaladas y " + pc(pA(sinS)) + " anuladas)."]);
      const m = new Map();
      for (const f of base) { if (!m.has(f.dim.jefe)) m.set(f.dim.jefe, []); m.get(f.dim.jefe).push(f); }
      const xs = [...m].filter(([, l]) => l.length >= 30 && conExc(l).length >= 10).map(([k, l]) => [k, conExc(l), l]).sort((a, b) => b[1].length / b[2].length - a[1].length / a[2].length);
      if (xs.length) { const [k, e, l] = xs[0], eS = e.filter(f => f.sc !== 3), sS = l.filter(f => !f.xe && f.sc !== 3);
        leer.push(["Jefe con más excepciones: ", { b: k + " (" + pc(e.length / l.length) + " de sus preventas)", cls: "medio" }, "; de las que pasaron a Scord se instaló el " + pc(pI(eS)) + " (sin excepción: " + pc(pI(sS)) + ")."]); }
    }
    const pj = peorDe("jefe", "Cliente no completó", true), pjo = peorDe("jefe", "Llenado y documentos", false);
    if (pj) leer.push(["Más rechazos porque el cliente no completó: ", { b: pj[0] + " (" + n0(pj[1]) + ", " + pc(pj[1] / pj[2]) + " de sus preventas)", cls: "mal" }, "."]);
    if (pjo) leer.push(["Más observaciones por llenado y documentos: ", { b: pjo[0] + " (" + n0(pjo[1]) + ", " + pc(pjo[1] / pjo[2]) + " de sus preventas)", cls: "medio" }, "."]);
    // día a día: meses anteriores agrupados + días del mes en curso, o todos los días
    const porDia = new Map();
    for (const f of base) { const k = f.vm + "-" + pad(f.vd); if (!porDia.has(k)) porDia.set(k, []); porDia.get(k).push(f); }
    const dias = [...porDia.keys()].sort(), mets = dias.map(k => medirPre(porDia.get(k)));
    const domingo = k => dow(k.slice(0, 7), +k.slice(8, 10)) === 0;
    const rotDia = k => DS[dow(k.slice(0, 7), +k.slice(8, 10))] + " " + k.slice(8, 10) + "." + k.slice(5, 7);
    const porMesE = new Map();
    for (const f of base) { if (!porMesE.has(f.vm)) porMesE.set(f.vm, []); porMesE.get(f.vm).push(f); }
    const mesesE = [...porMesE.keys()].sort();
    const pvE = columnasMes(mesesE, m => dias.filter(k => k.startsWith(m)).map(k => +k.slice(8, 10)));
    const cols = pvE.cols.map(cl => ({ ...cl, l: cl.d ? porDia.get(cl.m + "-" + pad(cl.d)) || [] : porMesE.get(cl.m) }));
    const mc = cols.map(cl => medirPre(cl.l));
    const clsC = i => cols[i].cls ? cols[i].cls + " " : "";
    const cabD = cabMes("Mes y día de ingreso al SIG", pvE);
    const filaD = (rot, fn, fmt, clsFn) => fila([{ t: rot, cls: "izq" }, ...mc.map((r, i) => ({ t: fmt(fn(r)), cls: (clsC(i) + (clsFn ? clsFn(fn(r)) : "")).trim() })), { t: fmt(fn(T)), cls: "st" }]);
    // fila desplegable genérica: cuenta por columna con un filtro; devuelve [fila, abierta, total]
    const nodoFila = (rot, nivel, id, hijos, fn, ref) => {
      const vals = cols.map(cl => cl.l.filter(fn).length), tot = base.filter(fn).length, ab = hijos && abierto(id);
      const fl = fila([{ t: rot, cls: "izq", nodo: { id, nivel, hijos, ab } }, ...vals.map((v, i) => ({ t: v ? n0(v) : "·", cls: clsC(i).trim() })),
        { t: n0(tot) + (ref ? " · " + pc(tot / ref) : ""), cls: "st" }], (nivel ? "sub n" + nivel : "n0") + (ab ? " abierta" : ""));
      return [fl, ab, tot];
    };
    // observadas, sin revisar y rechazadas: estado ▸ grupo de motivo ▸ motivo
    const desplegable = (rot, ev, id) => {
      const out = [], gm = f => f.gm || "Sin motivo anotado", mo = f => f.mo || "Sin motivo anotado";
      const [f0, ab0, tot0] = nodoFila(rot, 0, id, true, f => f.ev === ev);
      out.push(f0);
      if (!ab0) return out;
      const grupos = new Map();
      for (const f of base) if (f.ev === ev) grupos.set(gm(f), (grupos.get(gm(f)) || 0) + 1);
      for (const [g] of [...grupos].sort((a, b) => b[1] - a[1])) {
        const idg = id + " › " + g;
        const [f1, ab1, tot1] = nodoFila(g, 1, idg, true, f => f.ev === ev && gm(f) === g, tot0);
        out.push(f1);
        if (!ab1) continue;
        const mots = new Map();
        for (const f of base) if (f.ev === ev && gm(f) === g) mots.set(mo(f), (mots.get(mo(f)) || 0) + 1);
        for (const [m] of [...mots].sort((a, b) => b[1] - a[1])) out.push(nodoFila(m, 2, idg + " › " + m, false, f => f.ev === ev && gm(f) === g && mo(f) === m, tot1)[0]);
      }
      return out;
    };
    // validadas: qué pasó después (instalada, programada, stand by, anulada, sin cupo) y si pasó por una observación antes
    const obsAntes = f => f.ev === 0 && f.mo && !INF.has(f.mo);
    const estVal = f => instPre(f) ? "Instaladas" : f.sc === 2 ? "Anuladas en Scord" : f.ec === 2 ? "Stand by" : f.ec === 1 ? "Programadas para instalar" : "Sin cupo";
    const desplegableVal = () => {
      const out = [], id = "dia › Validadas";
      const [f0, ab0, tot0] = nodoFila("Validadas", 0, id, true, f => f.ev === 0);
      out.push(f0);
      if (!ab0) return out;
      for (const e of ["Instaladas", "Programadas para instalar", "Stand by", "Anuladas en Scord", "Sin cupo"]) {
        const fe = f => f.ev === 0 && estVal(f) === e;
        if (!base.some(fe)) continue;
        const ide = id + " › " + e;
        const [f1, ab1, tot1] = nodoFila(e, 1, ide, true, fe, tot0);
        out.push(f1);
        if (!ab1) continue;
        out.push(nodoFila("Validadas a la primera", 2, ide + " › directo", false, f => fe(f) && !obsAntes(f), tot1)[0]);
        // la mesa las devolvió por algo (el motivo anotado), el vendedor lo corrigió y luego se validaron
        const idc = ide + " › corregida", fc = f => fe(f) && obsAntes(f);
        const [f2, ab2, tot2] = nodoFila("Validadas después de corregir lo que pidió la mesa", 2, idc, base.some(fc), fc, tot1);
        out.push(f2);
        if (ab2) {
          const mots = new Map();
          for (const f of base) if (fc(f)) mots.set(f.mo, (mots.get(f.mo) || 0) + 1);
          for (const [m] of [...mots].sort((x, y) => y[1] - x[1])) out.push(nodoFila("Se corrigió: " + m, 3, idc + " › " + m, false, f => fc(f) && f.mo === m, tot2)[0]);
        }
      }
      return out;
    };
    const desplegableExc = () => {
      const out = [], id = "dia › Excepciones";
      const [f0, ab0, tot0] = nodoFila("Con excepción", 0, id, true, f => !!f.xe);
      out.push(f0);
      if (!ab0) return out;
      const grupos = new Map();
      for (const f of base) if (f.xe) grupos.set(f.gx, (grupos.get(f.gx) || 0) + 1);
      for (const [g] of [...grupos].sort((a, b) => b[1] - a[1])) {
        const idg = id + " › " + g;
        const [f1, ab1, tot1] = nodoFila(g, 1, idg, true, f => f.xe && f.gx === g, tot0);
        out.push(f1);
        if (!ab1) continue;
        const tipos = new Map();
        for (const f of base) if (f.xe && f.gx === g) tipos.set(f.xe, (tipos.get(f.xe) || 0) + 1);
        for (const [x] of [...tipos].sort((a, b) => b[1] - a[1])) out.push(nodoFila(x, 2, idg + " › " + x, false, f => f.xe === x, tot1)[0]);
      }
      return out;
    };
    const filasD = [filaD("Preventas", r => r.reg, n0), ...desplegableVal(), filaD("% validadas", r => r.pVal, pc, p => "pill " + tInst(p)),
      ...desplegable("Observadas", 1, "dia › Observadas"), ...desplegable("Sin revisar", 2, "dia › Sin revisar"), ...desplegable("Rechazadas", 3, "dia › Rechazadas"),
      filaD("% rechazo", r => r.pRech, pc, p => "pill " + tRech(p)), filaD("% instaladas", r => r.pInst, pc, p => "pill " + tInst(p)), ...desplegableExc()];
    const selDia = botonesMeses(mesesE);
    const et = dias.map(k => k.slice(8, 10) + "." + k.slice(5, 7)), nombresD = dias.map(k => DS[dow(k.slice(0, 7), +k.slice(8, 10))] + " " + k.slice(8, 10) + "." + k.slice(5, 7));
    const g = lineas([{ vals: mets.map(r => r.reg), color: "#E8B04B", nombre: "Preventas", ancho: 2.2 }, { vals: mets.map(r => r.val), color: "#443F8F", nombre: "Validadas", ancho: 2.2 },
      { vals: mets.map(r => r.inst), color: "#1F9BB0", nombre: "Instaladas", ancho: 1.8, guiones: "5 4" }], et, 260,
      { px: pxDia(dias.length), paso: dias.length > 45 ? 2 : 1, nombres: nombresD });
    // por qué se rechaza y por qué se observa: barras por grupo con su motivo principal
    const INFERIDOS = new Set(["Rechazo automático: el cliente no firmó", "El cliente no firmó el contrato", "Rechazada sin motivo anotado", "Espera la firma del cliente"]);
    const barras = (lista, titulo, color) => {
      const caja = c("div", "pn-barras");
      caja.append(c("h4", null, titulo + " · " + n0(lista.length)));
      const grupos = new Map();
      for (const f of lista) { const g = f.gm || "Sin motivo anotado"; if (!grupos.has(g)) grupos.set(g, new Map()); const m = grupos.get(g); const k = f.mo || "Sin motivo anotado"; m.set(k, (m.get(k) || 0) + 1); }
      const filasG = [...grupos].map(([g, m]) => [g, [...m.values()].reduce((a, b) => a + b, 0), [...m].sort((a, b) => b[1] - a[1])]).sort((a, b) => b[1] - a[1]);
      const max = filasG.length ? filasG[0][1] : 1;
      for (const [g, n, mots] of filasG) {
        const fl = c("div", "pn-barra");
        const pista = c("div", "pn-barra-pista"), relleno = c("div", "pn-barra-relleno");
        relleno.style.width = Math.max(2, n / max * 100) + "%"; relleno.style.background = color;
        pista.append(relleno);
        const top = mots.slice(0, 2).map(([m, k]) => m + " (" + n0(k) + ")").join(" · ");
        fl.append(c("span", "pn-barra-g", g), pista, c("b", "pn-barra-v", n0(n) + " · " + pc(lista.length ? n / lista.length : null)), c("span", "pn-barra-m", top));
        caja.append(fl);
      }
      return caja;
    };
    const motivosCaja = c("div", "pn-barras-2");
    motivosCaja.append(barras(base.filter(f => f.ev === 3), "Por qué se rechaza", "#C0392B"),
      barras(base.filter(f => f.mo && !INFERIDOS.has(f.mo)), "Por qué se observa (aunque después pase)", "#E09B00"));
    const msP = S.meses.filter(m => X.mesesPre.includes(m)), perP = rangoTxt() ? " · " + rangoTxt() : msP.length > 1 ? " · preventas de " + MESC[parte(msP[0])[1]].toLowerCase() + " a " + MESC[parte(msP[msP.length - 1])[1]].toLowerCase() + (diasSet ? " (días elegidos)" : "") : msP.length ? " · preventas de " + nombreMes(msP[0]).toLowerCase() + (diasSet ? " (días elegidos)" : "") : "";
    // tendencia: cómo viene la tasa por día, semana o mes, y quién la mueve
    const PRIN = {
      rech: { nombre: "Rechazo", color: "#C0392B", fn: l => [l.filter(f => f.ev === 3).length, l.length] },
      obs: { nombre: "Con observación", color: "#E09B00", fn: l => [l.filter(f => f.mo && !INF.has(f.mo)).length, l.length] },
      exc: { nombre: "Con excepción", color: "#443F8F", fn: l => [l.filter(f => f.xe && instPre(f)).length, l.filter(instPre).length] } }[vista];
    const partes = vista === "exc" ? gruposV.map(g => ({ nombre: g, fn: l => [l.filter(f => f.gx === g && instPre(f)).length, l.filter(instPre).length] }))
                                   : gruposV.map(g => ({ nombre: g, fn: l => [delGrupo(l, g), l.length] }));
    const enRev = l => l.filter(f => f.ev === 1 || f.ev === 2).length;
    // detalle de abajo: grupo de motivo ▸ motivo
    const detDe = (filtro, grupoDe, motivoDe, den = l => l.length) => { const m = new Map();
      for (const f of base) if (filtro(f)) { const g = grupoDe(f); if (!m.has(g)) m.set(g, new Set()); m.get(g).add(motivoDe(f)); }
      return [...m].map(([g, ms]) => ({ nombre: g, fn: l => [l.filter(f => filtro(f) && grupoDe(f) === g).length, den(l)],
        hijos: [...ms].map(mo => { const enMo = f => filtro(f) && grupoDe(f) === g && motivoDe(f) === mo;
          // reglas de admisión que el SIG anotó (una preventa puede tener varias: no suman el motivo)
          const rgs = (X.B.reglas_pre || []).map((r, i) => [r, 2 ** i]).filter(([, b2]) => base.some(f => enMo(f) && (f.rg & b2)));
          return { nombre: mo, fn: l => [l.filter(enMo).length, den(l)],
                   hijos: rgs.map(([r, b2]) => ({ nombre: "Regla: " + r, fn: l => [l.filter(f => enMo(f) && (f.rg & b2)).length, den(l)] })) }; }) })); };
    const detalle = vista === "rech" ? detDe(f => f.ev === 3, f => f.gm || "Sin motivo anotado", f => f.mo || "Sin motivo anotado")
      : vista === "obs" ? detDe(f => f.mo && !INF.has(f.mo), f => f.gm || "Otros", f => f.mo) : detDe(f => !!f.xe && instPre(f), f => f.gx, f => f.xe, l => l.filter(instPre).length);
    const TD = tendencia({ detalle, nomDetalle: vista === "exc" ? "Excepción" : "Motivo", casosDetalle: vista === "rech" ? "Rechazadas" : vista === "obs" ? "Observadas" : "Con excepción",
      tituloDetalle: vista === "rech" ? "Por qué se rechaza" : vista === "obs" ? "Por qué se observa" : "Qué excepción se aprueba", lista: base, dia: f => [f.vm, f.vd], corte: X.cp ? [mk(X.cp.y, X.cp.m), X.cp.d] : null, principal: PRIN, bajoBueno: true, den: vista === "exc" ? "Instaladas" : "Preventas",
      extras: vista === "rech" ? [{ nombre: "Validadas", color: "#443F8F", fn: l => [l.filter(f => f.ev === 0).length, l.length] }, { nombre: "Aún en revisión", color: "#8F8BC9", guiones: "5 4", fn: l => [enRev(l), l.length] }] : [],
      partes, pendientes: vista === "rech" ? enRev : null, txtPend: "preventas en revisión" });
    const nomV = PRIN.nombre.toLowerCase(), porP = " por " + NOM_T[TD.gr][0];
    const ctrl = c("div", "pn-ctrl"); ctrl.append(selector, selGrupo());
    const perV = vista === "exc" ? perP.replace("preventas", "instaladas") : perP;   // en excepciones el universo son las instaladas
    cuerpo.append(conclusiones("Cómo viene: " + nomV + perV, TD.leer),
      tarjeta(cap(nomV) + porP + perV, [ctrl, TD.graf], TD.nota + (vista === "rech" ? " Las preventas de los últimos días todavía se están revisando: su rechazo puede subir." : "")),
      ...(TD.grafPartes ? [tarjeta((vista === "rech" ? "Por qué se rechaza" : vista === "obs" ? "Por qué se observa" : "Qué excepción se aprueba") + porP, TD.grafPartes, vista === "exc" ? "Cada línea: instaladas con esa excepción sobre las instaladas del " + NOM_T[TD.gr][0] + "." : "Cada línea: preventas con ese motivo sobre las preventas del " + NOM_T[TD.gr][0] + ".")] : []),
      tarjeta(cap(nomV) + porP + " · " + nomCol().toLowerCase(), [TD.botP, TD.tabla], TD.notaT + " Haz clic en un nombre para ver abajo sus motivos."),
      tarjeta(TD.titDet, [TD.selQ(), TD.tbDet], TD.notaDet));
    cuerpo.append(tarjeta("Por qué se rechaza y por qué se observa" + perP, motivosCaja, "Motivos de la mesa agrupados por cercanía. Rechazadas sin motivo anotado: si el cliente no firmó, el motivo es la firma (el sistema las rechaza solo); si firmó, quedan como sin motivo anotado. Debajo de cada barra, sus dos motivos principales."));
    const topSB = topStandBy(base, perP);
    if (topSB) cuerpo.append(topSB);
  }

  // ---------------------------------------------------------------- página: tiempo de instalación
  const PLAZOS = [[0, 24, "Menos de 24 h"], [24, 48, "24 a 48 h"], [48, 1e9, "Más de 48 h"]];
  const horasDe = f => (f.ti - f.tv) / 60;
  function medirTiempo(l) {
    const hs = l.map(horasDe).filter(h => h >= 0).sort((a, b) => a - b);
    const n = hs.length, cnt = PLAZOS.map(([a, b]) => hs.filter(h => h >= a && h < b).length);
    return { n, cnt, pct: cnt.map(x => n ? x / n : null), med: n ? hs[Math.floor(n / 2)] : null };
  }
  const puntos = (a, b) => a === null || b === null || a === undefined || b === undefined ? null : Math.round((a - b) * 100);
  const pcel = (p, bueno) => p === null ? { t: "—" } : { t: (p > 0 ? "+" : "") + p + " pts", cls: p === 0 ? "" : (p > 0) === bueno ? "ok" : "mal" };
  // ---- distribución de horas: histograma, curva suavizada y marcas de Q1, mediana, media y Q3 (pedido de Luis, 08.12.2026)
  function campana(vals, fmtH, quien = "instalaciones") {
    const v = vals.filter(x => x !== null && isFinite(x)).sort((a, b) => a - b), n = v.length;
    if (n < 10) return c("div", "vacio", "Muy pocas " + quien + " para ver la distribución.");
    const q = p => { const i = (n - 1) * p, a = Math.floor(i), b = Math.ceil(i); return v[a] + (v[b] - v[a]) * (i - a); };
    const Q1 = q(0.25), MED = q(0.5), Q3 = q(0.75), MEDIA = v.reduce((a, b) => a + b, 0) / n, P95 = q(0.95), P99 = q(0.99);
    const bw = P95 <= 48 ? 2 : P95 <= 120 ? 4 : 8;  // ancho de cada barra en horas
    const lo = Math.floor(Math.min(0, q(0.01)) / bw) * bw, hi = Math.ceil(P95 / bw) * bw, nb = Math.max(1, Math.round((hi - lo) / bw));  // hasta el 95%: lo demás va en una barra al final
    const cnt = Array(nb).fill(0); let fuera = 0;
    for (const x of v) { if (x >= hi) { fuera++; continue; } cnt[Math.max(0, Math.min(nb - 1, Math.floor((x - lo) / bw)))]++; }
    // curva: densidad suavizada (núcleo gaussiano, ancho de Silverman) en la misma escala de las barras
    const dentro = v.filter(x => x >= lo && x < hi), m = dentro.reduce((a, b) => a + b, 0) / dentro.length;
    const sd = Math.sqrt(dentro.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, dentro.length - 1)) || 1;
    const h = Math.max(bw / 2, 1.06 * sd * Math.pow(dentro.length, -0.2)), K = 160;
    const curva = Array.from({ length: K + 1 }, (_, i) => { const x = lo + (hi - lo) * i / K; let d = 0;
      for (const y of dentro) { const z = (x - y) / h; if (z > -4 && z < 4) d += Math.exp(-0.5 * z * z); }
      return [x, d / (h * Math.sqrt(2 * Math.PI)) * bw]; });
    const W = 1100, H = 320, P = { l: 30, r: 20, t: 74, b: 34 };
    const ymax = Math.max(...cnt, fuera, ...curva.map(c2 => c2[1])) * 1.1 || 1;
    const hiE = hi + bw * 1.5;  // espacio para la barra de la cola
    const X = x => P.l + (x - lo) / (hiE - lo) * (W - P.l - P.r), Y = y => H - P.b - y / ymax * (H - P.t - P.b);
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, class: "pn-linea", role: "img" });
    svg.append(sv("line", { x1: P.l, x2: W - P.r, y1: H - P.b, y2: H - P.b, stroke: "#DAD9E8" }));
    cnt.forEach((k, i) => {
      const x0 = X(lo + i * bw), x1 = X(lo + (i + 1) * bw), r = sv("rect", { x: x0 + 1, y: Y(k), width: Math.max(1, x1 - x0 - 2), height: H - P.b - Y(k), fill: "#C9C7E3", rx: 2 });
      const ti = sv("title", {}); ti.textContent = (lo + i * bw) + " a " + (lo + (i + 1) * bw) + " h: " + n0(k) + " " + quien + " (" + pc(k / n) + ")"; r.append(ti); svg.append(r);
      if (k) { const t = sv("text", { x: (x0 + x1) / 2, y: Y(k) - 4, class: "pn-lx" }); t.textContent = n0(k); svg.append(t); }
    });
    if (fuera) {  // la cola: todo lo que pasa del 95%
      const x0 = X(hi + bw * 0.4), x1 = X(hiE), r = sv("rect", { x: x0, y: Y(fuera), width: x1 - x0, height: H - P.b - Y(fuera), fill: "#E8B04B", rx: 2 });
      const ti = sv("title", {}); ti.textContent = "Más de " + hi + " h: " + n0(fuera) + " " + quien + " (" + pc(fuera / n) + ")"; r.append(ti); svg.append(r);
      const t = sv("text", { x: (x0 + x1) / 2, y: Y(fuera) - 4, class: "pn-lx" }); t.textContent = n0(fuera); svg.append(t);
      const t2 = sv("text", { x: (x0 + x1) / 2, y: H - 12, class: "pn-lx" }); t2.textContent = "+" + hi + " h"; svg.append(t2);
    }
    svg.append(sv("path", { d: curva.map(([x, y], i) => (i ? "L" : "M") + X(x).toFixed(1) + "," + Y(y).toFixed(1)).join(" "), fill: "none", stroke: "#443F8F", "stroke-width": 2.4 }));
    // marcas, en filas para que no se encimen
    const marcas = [["Q1", Q1, "#8F8BC9"], ["Mediana", MED, "#2E2A62"], ["Media", MEDIA, "#B88A0B"], ["Q3", Q3, "#8F8BC9"]].sort((a, b) => a[1] - b[1]);
    let ultX = -1e9, fila = 0;
    for (const [nom, val, col] of marcas) {
      const x = X(Math.max(lo, Math.min(hi, val)));
      fila = x - ultX < 120 ? (fila + 1) % 3 : 0; ultX = x;
      svg.append(sv("line", { x1: x, x2: x, y1: P.t - 6 - fila * 0, y2: H - P.b, stroke: col, "stroke-width": nom === "Mediana" || nom === "Media" ? 2 : 1.5, "stroke-dasharray": nom === "Media" ? "6 4" : nom.startsWith("Q") ? "3 3" : "" }));
      const t = sv("text", { x, y: 16 + fila * 18, class: "pn-lv" }); t.style.fill = col; t.textContent = nom + " " + fmtH(val); svg.append(t);
    }
    for (let x = lo; x < hi; x += bw * (nb > 30 ? 4 : nb > 15 ? 2 : 1)) { const t = sv("text", { x: X(x), y: H - 12, class: "pn-lx" }); t.textContent = x + " h"; svg.append(t); }
    const caja = c("div", "pn-grafico"), ley = c("div", "pn-ley");
    for (const [nom, col] of [[cap(quien) + " por tramo de " + bw + " h", "#C9C7E3"], ["Más de " + hi + " h, juntos", "#E8B04B"], ["Curva de la distribución", "#443F8F"], ["Mediana", "#2E2A62"], ["Media", "#B88A0B"], ["Q1 y Q3", "#8F8BC9"]]) {
      const i = c("i"); i.style.background = col; const sp = c("span"); sp.append(i, document.createTextNode(nom)); ley.append(sp); }
    const sc = c("div", "pn-scroll"); sc.append(svg); caja.append(ley, sc);
    const leer = [["De " + n0(n) + " " + quien + ": la mitad del medio tarda entre ", { b: fmtH(Q1) }, " (Q1) y ", { b: fmtH(Q3) }, " (Q3); la mediana es ", { b: fmtH(MED) }, " y la media ", { b: fmtH(MEDIA), cls: MEDIA - MED > 6 ? "medio" : "" }, "."],
      [MEDIA > MED ? "La media queda a la derecha de la mediana: la cola de casos largos la empuja hacia arriba. " : "La media y la mediana están cerca: no hay una cola larga que mueva el promedio. ",
        "El 5% más lento pasa de ", { b: fmtH(P95) }, (fuera ? "; los " + n0(fuera) + " casos de más de " + hi + " h van juntos en la barra naranja del final." : ".")]];
    return [conclusiones("La forma de los tiempos", leer), caja];
  }

  // ---- tiempos por etapa: todas las preventas que pasaron por cada paso, se hayan instalado o no
  // el flujo: desde el registro la preventa se valida directo (A) o pasa por una observación, se corrige y se valida (B)
  const obsF = f => f.tobs >= 0 && f.tobs >= f.tr;
  const ETAPAS_T = [
    ["val", "1. Registro → validación (los dos caminos)", "validadas", f => f.tval >= f.tr && f.tr >= 0 ? (f.tval - f.tr) / 60 : null, 0],
    ["dir", "A. Validada directa, sin observación", "validadas a la primera", f => f.tval >= f.tr && f.tr >= 0 && !obsF(f) ? (f.tval - f.tr) / 60 : null, 1],
    ["obs", "B1. Registro → observación de la mesa", "observadas", f => obsF(f) ? (f.tobs - f.tr) / 60 : null, 1],
    ["corr", "B2. Observación → validación (corrige y se revisa de nuevo)", "observadas y luego validadas", f => obsF(f) && f.tval >= f.tobs ? (f.tval - f.tobs) / 60 : null, 1],
    ["cupo", "2. Validación → cupo asignado", "con cupo", f => f.tcu >= f.tval && f.tval >= 0 ? (f.tcu - f.tval) / 60 : null, 0],
    ["cita", "3. Cupo → cita programada", "con cita", f => f.tci >= f.tcu && f.tcu >= 0 ? (f.tci - f.tcu) / 60 : null, 0],
    ["inst", "4. Cita → instalación", "instaladas", f => f.tin >= 0 && f.tci >= 0 && f.tin - f.tci >= -1440 ? (f.tin - f.tci) / 60 : null, 0],
    ["total", "Registro → instalación (punta a punta)", "instaladas", f => f.tin >= f.tr && f.tr >= 0 ? (f.tin - f.tr) / 60 : null, 0]];
  function tiemposEtapa() {
    const fmtH = v => v === null || v === undefined || !isFinite(v) ? "—" : (Math.abs(v) < 10 ? v.toFixed(1) : n0(Math.round(v))) + " h";
    const selC = S.selT && S.selT.pag === S.pag ? S.selT : null;
    const base = X.pre.filter(f => pasa(f.dim) && S.meses.includes(f.vm) && f.vd >= S.d1 && f.vd <= S.d2 && okDia(f.vm, f.vd) && okW(f.vw) && okHora(f.vmin) &&
      (!selC || selC.path.every(([lv, val]) => llave(f, lv) === val)));
    if (!base.length) return [];
    const et = S.etapaT || "val";
    const q = (v, p2) => { const i = (v.length - 1) * p2, a = Math.floor(i), b = Math.ceil(i); return v[a] + (v[b] - v[a]) * (i - a); };
    const filas = ETAPAS_T.map(([k, nom, quienes, fn, sub]) => {
      const v = base.map(fn).filter(x => x !== null).sort((a, b) => a - b), n = v.length;
      const cel = n ? [q(v, 0.25), q(v, 0.5), v.reduce((a, b) => a + b, 0) / n, q(v, 0.75), q(v, 0.95)] : [null, null, null, null, null];
      return fila([{ t: (sub ? "   " : "") + nom, cls: "izq" + (sub ? " paso" : "") }, { t: n0(n) + " " + quienes, cls: "st" }, ...cel.map((x, i) => ({ t: fmtH(x), cls: i === 1 ? "st" : i === 2 && n && cel[2] - cel[1] > 6 ? "medio" : "" }))],
        ((sub ? "sub n1" : k === "total" ? "total" : "n0") + (k === et ? " elegida" : "")).trim());
    });
    const cab = [[{ t: "Etapa", cls: "izq" }, { t: "Preventas que la pasaron", cls: "st" }, { t: "Q1 (25%)" }, { t: "Mediana", cls: "st" }, { t: "Media" }, { t: "Q3 (75%)" }, { t: "El 5% más lento, desde" }]];
    const sel = c("div", "pn-chips pn-vistas"); sel.append(c("span", "pn-chips-t", "Ver la forma de"));
    for (const [k, nom] of ETAPAS_T) { const b = c("button", et === k ? "on" : "", nom); b.type = "button"; b.addEventListener("click", () => { S.etapaT = k; pintar(); }); sel.append(b); }
    const [, nomE, , fnE] = ETAPAS_T.find(x => x[0] === et);
    const forma = [].concat(campana(base.map(fnE), fmtH, "preventas"));
    const msP = S.meses.filter(m => X.mesesPre.includes(m));
    const per = msP.length > 1 ? "preventas de " + MESC[parte(msP[0])[1]].toLowerCase() + " a " + MESC[parte(msP[msP.length - 1])[1]].toLowerCase() : msP.length ? "preventas de " + nombreMes(msP[0]).toLowerCase() : "";
    return [tarjeta("Tiempos por etapa · " + per + (rangoTxt() ? ", " + rangoTxt() : "") + (selC ? " · " + selC.id : ""), [tabla("n", cab, filas), sel, ...forma],
      "Cada etapa con todas las preventas que la pasaron, se hayan instalado o no (por eso cada fila tiene su propia cantidad). Se toman las preventas registradas en los meses y días del filtro. " +
      "Desde el registro hay dos caminos: A, la mesa la valida directo; B, la observa (B1), el vendedor corrige y se valida (B2). La fila 1 junta los dos; las que el SIG observó después de validarlas no entran ni en A ni en B2. La fecha de observación es la que guarda el SIG (la última, si se observó más de una vez). Cupo → cita: la cita puede ser futura (preventas aún por instalar). Cita → instalación: negativo si se instaló antes de que empiece su horario. " +
      "Horas reloj. Media en ámbar: la cola de casos largos la aleja de la mediana. Abajo, la forma de la etapa elegida (" + nomE.toLowerCase() + ").")];
  }

  // promedio de horas hasta la instalación, mirado desde tres puntos de partida (pedido de Luis, 08.12.2026)
  const MIRADAS_H = [["pre", "Preventa en el SIG → instalación"], ["cupo", "Cupo asignado → instalación"], ["prog", "Programación (cita) → instalación"], ["scord", "Venta en Scord → instalación"]];
  function tablaHoras(meses) {
    const mir = S.miradaH || "pre", mesOk = m => meses.includes(m);
    const diaMin = t => { const a = fh(t); return [mk(a.y, a.m), a.d, a.h * 60 + a.mi, dow(mk(a.y, a.m), a.d)]; };
    let lista;
    if (mir === "scord") lista = meses.flatMap(m => insts(m)).filter(f => f.ti >= f.tv).map(f => ({ dim: f.dim, h: (f.ti - f.tv) / 60, fi: [f.im, f.idd] }));
    else lista = X.pre.filter(f => f.tin >= 0 && pasa(f.dim)).map(f => {
        const [m, d, mi, w] = diaMin(f.tin), desde = mir === "pre" ? f.tr : mir === "cupo" ? f.tcu : f.tci;
        // tramos del recorrido (horas), cuando las dos fechas existen y van en orden
        const tramo = (a, b, min = 0) => a >= 0 && b >= 0 && b - a >= min * 60 ? (b - a) / 60 : null;
        return { dim: f.dim, h: desde >= 0 ? (f.tin - desde) / 60 : null, fi: [m, d], ok: mesOk(m) && d >= S.d1 && d <= S.d2 && okDia(m, d) && okW(w) && okHora(mi),
                 hv: tramo(f.tr, f.tval), hc: tramo(f.tval, f.tcu), hci: tramo(f.tcu, f.tci), hi: tramo(f.tci, f.tin, -24) };
      }).filter(x => x.ok && x.h !== null && x.h >= (mir === "prog" ? -24 : 0));
    const sel = c("div", "pn-chips pn-vistas"); sel.append(c("span", "pn-chips-t", "Desde"));
    for (const [k, txt] of MIRADAS_H) { const b = c("button", mir === k ? "on" : "", txt); b.type = "button"; b.addEventListener("click", () => { S.miradaH = k; pintar(); }); sel.append(b); }
    if (!lista.length) return [tarjeta("Horas hasta la instalación", [sel], "Sin instalaciones con estas fechas.")];
    // medida: mediana (lo típico, no la mueven los casos extremos) o promedio
    const medida = S.medidaH || "med", medianaDe = v => { const o = [...v].sort((a, b) => a - b), n = o.length; return n ? (n % 2 ? o[(n - 1) / 2] : (o[n / 2 - 1] + o[n / 2]) / 2) : null; };
    const valor = (l, k) => { const v = l.map(x => x[k]).filter(x => x !== null && x !== undefined); if (!v.length) return [0, 0];
      return [(medida === "med" ? medianaDe(v) : v.reduce((a, b) => a + b, 0) / v.length) * v.length, v.length]; };
    const selM = c("div", "pn-chips pn-vistas"); selM.append(c("span", "pn-chips-t", "Medida"));
    for (const [k, txt] of [["med", "Mediana (lo típico)"], ["prom", "Promedio"]]) { const b = c("button", medida === k ? "on" : "", txt); b.type = "button"; b.addEventListener("click", () => { S.medidaH = k; pintar(); }); selM.append(b); }
    const fmtH = v => v === null || v === undefined || !isFinite(v) ? "—" : (Math.abs(v) < 10 ? v.toFixed(1) : n0(Math.round(v))) + " h";
    const TRAMOS = mir === "pre" ? [["hv", "Registro → validación en la mesa"], ["hc", "Validación → cupo asignado"], ["hci", "Cupo → cita programada"], ["hi", "Cita → instalación"]]
      : mir === "cupo" ? [["hci", "Cupo → cita programada"], ["hi", "Cita → instalación"]] : [];
    const nomMed = medida === "med" ? "Horas típicas (mediana)" : "Horas promedio";
    const TH = tendencia({ lista, dia: x => x.fi, corte: [mk(X.ci.y, X.ci.m), X.ci.d], bajoBueno: true, den: "Instaladas", diasTxt: "días hábiles",
      promedio: true, fmt: fmtH, escalaT: 12, umbralT: 1,
      principal: { nombre: nomMed, color: "#2E2A62", fn: l => valor(l, "h") }, partes: null,
      ...(TRAMOS.length ? { detalle: TRAMOS.map(([k, nom]) => ({ nombre: nom, fn: l => valor(l, k) })), detalleEnOrden: true, nomDetalle: "Tramo", casosDetalle: "Instaladas",
        tituloDetalle: "En qué se va el tiempo", totalDetalle: "De punta a punta",
        notaDetalle: "Cada celda: " + (medida === "med" ? "la mediana" : "el promedio") + " de horas de ese tramo en las instalaciones del periodo. " +
          (medida === "med" ? "Las medianas de los tramos no suman la de punta a punta (cada una es el caso típico de su tramo). " : "") +
          "Rojo: más que el mismo tramo en todo el periodo elegido; verde: menos. Haz clic en un canal, jefe, supervisor o vendedor arriba para ver solo sus tramos." } : {}) });
    // lectura: lo típico contra el promedio y los casos que lo inflan
    const leerH = [], uK = TH.u, lu = uK ? TH.grupos.get(uK) : lista, hs = lu.map(x => x.h);
    if (hs.length) {
      const md = medianaDe(hs), pm = hs.reduce((a, b) => a + b, 0) / hs.length, n72 = hs.filter(x => x >= 72).length, n7 = hs.filter(x => x > 168).length;
      const sin7 = hs.filter(x => x <= 168), pm7 = sin7.length ? sin7.reduce((a, b) => a + b, 0) / sin7.length : null;
      leerH.push([cap(uK ? rotP(uK, TH.gr, true) : "en el periodo elegido") + ": la mitad se instala en menos de ", { b: fmtH(md) }, " y el promedio es ", { b: fmtH(pm), cls: pm - md > 6 ? "medio" : "" },
        ". Lo suben " + n0(n72) + " instalaciones (" + pc(n72 / hs.length) + ") que pasan de 72 h, " + n0(n7) + " de ellas de más de 7 días" + (pm7 !== null && n7 ? "; sin esas " + n0(n7) + ", el promedio es " + fmtH(pm7) : "") + "."]);
      if (TRAMOS.length) {
        const tr = TRAMOS.map(([k, nom]) => { const v = lu.map(x => x[k]).filter(x => x !== null && x !== undefined); return [nom, v.length ? medianaDe(v) : null]; }).filter(x => x[1] !== null);
        const mayor = [...tr].sort((a, b) => b[1] - a[1])[0];
        if (tr.length) leerH.push(["En qué se va el tiempo (típico): ", ...tr.flatMap(([nom, v], i) => [i ? " · " : "", nom + " ", { b: fmtH(v), cls: mayor && nom === mayor[0] ? "mal" : "" }]),
          ". El tramo más largo es ", { b: mayor[0].toLowerCase() }, "."]);
      }
    }
    // la resta de cada mirada, con el campo exacto de cada sistema
    const INST = { t: "Instalación", d: "Scord, de la orden de la preventa: Fecha Ejecucion + Hora Ejecucion" };
    const F = {
      pre: [INST, { t: "Registro de la preventa", d: "SIG: FECHA DE REGISTRO VENTA" }, "Todo el recorrido: validación en la mesa, espera del cupo, de la cita y de Operaciones."],
      cupo: [INST, { t: "Registro del cupo", d: "SIG: FECHA DE REGISTRO CUPO (cuando la preventa validada recibe su cupo)" }, "La espera de agenda y de Operaciones."],
      prog: [INST, { t: "Cita", d: "SIG: FECHA PROGRAMACIÓN FINAL + hora en que empieza el HORARIO PROGRAMADO" }, "Si se instala a la hora citada. Negativo: se instaló antes de que empiece su horario. Fuera las instaladas más de un día antes de su cita (cita mal cargada)."],
      scord: [{ t: "Instalación", d: "Scord: Fecha Ejecucion + Hora Ejecucion" }, { t: "Venta en Scord", d: "Scord: Fecha Ing. + Hora Ing." }, "Solo el tramo de Operaciones, desde que la venta llega a Scord."] }[mir];
    const formula = c("div", "pn-formula");
    const tx = (cls, a, b) => { const x = c("span", cls); x.append(c("b", null, a), c("small", null, b)); return x; };
    formula.append(c("span", "pn-f-et", "Horas ="), tx("pn-f-t", F[0].t, F[0].d), c("span", "pn-f-op", "−"), tx("pn-f-t", F[1].t, F[1].d), c("span", "pn-f-nota", F[2]));
    return [conclusiones("Cuánto se demora de verdad", leerH),
      tarjeta(nomMed + " hasta la instalación por " + NOM_T[TH.gr][0] + " · " + nomCol().toLowerCase(), [sel, formula, selM, TH.botP, TH.tabla],
        "Horas reloj (cuentan noches, domingos y feriados), " + (medida === "med" ? "mediana (la mitad tarda menos)" : "promedio") + " de las instalaciones de cada periodo, por la fecha de instalación. Rojo: más horas que el periodo elegido completo (" + fmtH(TH.ref) + "); verde: menos. En Cantidad, cuántas instalaciones hay detrás de cada valor." +
        (TRAMOS.length ? " Haz clic en un nombre para ver abajo sus tramos." : "")),
      (() => { const selC = S.selT && S.selT.pag === S.pag ? S.selT : null;
        const vs = lista.filter(x => !selC || selC.path.every(([lv, val]) => llave(x, lv) === val)).map(x => x.h);
        const [lee, graf] = [].concat(campana(vs, fmtH));
        return tarjeta("Cómo se reparten los tiempos" + (selC ? " · " + selC.id : " · todos"), graf ? [lee, graf] : [lee],
          "Cada barra: cuántas instalaciones tardaron ese tramo de horas (pasa el cursor para ver el %); la barra naranja junta la cola más lenta (desde donde empieza el 5% más lento). La curva suaviza la forma. Q1: el 25% más rápido tarda menos que esto; Q3: el 75% tarda menos. Usa los filtros de meses o haz clic en una fila de la tabla para ver otro grupo."); })(),
      ...tiemposEtapa(),
      ...(TH.tbDet ? [tarjeta(TH.titDet, [TH.selQ(), TH.tbDet], TH.notaDet)] : [])];
  }
  function pagTiempo(cuerpo) {
    const meses = X.B.meses_inst.filter(m => S.meses.includes(m));
    if (!meses.length) { cuerpo.append(tarjeta("Tiempo de instalación", [], "Octubre no tiene instalaciones completas en la base: elige noviembre o diciembre.")); return; }
    const base = meses[meses.length - 1], ant = meses.length > 1 ? meses[meses.length - 2] : null;
    const listas = {}; meses.forEach(m => { listas["M" + m] = insts(m); });
    const R = meses.map(m => medirTiempo(listas["M" + m])), rB = R[R.length - 1], rA = ant ? R[R.length - 2] : null;
    const kp = c("div", "pn-kpis");
    kp.append(
      kpi("Instaladas en menos de 24 h · " + nombreMes(base), pc(rB.pct[0]), n0(rB.cnt[0]) + " de " + n0(rB.n) + (rA ? " · " + nombreMes(ant) + " " + pc(rA.pct[0]) : ""), rA ? (rB.pct[0] >= rA.pct[0] ? "ok" : "mal") : ""),
      kpi("Más de 48 h · " + nombreMes(base), pc(rB.pct[2]), n0(rB.cnt[2]) + " instalaciones" + (rA ? " · " + nombreMes(ant) + " " + pc(rA.pct[2]) : ""), rA ? (rB.pct[2] <= rA.pct[2] ? "ok" : "mal") : ""),
      kpi("Tiempo típico · " + nombreMes(base), rB.med === null ? "—" : Math.round(rB.med) + " h", "La mitad se instala en menos de ese tiempo" + (rA && rA.med !== null ? " · " + nombreMes(ant) + " " + Math.round(rA.med) + " h" : ""), ""));
    const leer = [[cap(MESL[parte(base)[1]]) + ": de " + n0(rB.n) + " instalaciones, ", { b: pc(rB.pct[0]) }, " se hizo en menos de 24 horas desde la venta, " + pc(rB.pct[1]) + " entre 24 y 48 horas y ",
      { b: pc(rB.pct[2]), cls: "mal" }, " tardó más de 48 horas."]];
    if (rA) { const p = puntos(rB.pct[0], rA.pct[0]);
      leer.push(["Contra " + MESL[parte(ant)[1]] + " (" + pc(rA.pct[0]) + " en menos de 24 h): ", { b: (p > 0 ? "+" : "") + p + " puntos", cls: p >= 0 ? "ok" : "mal" }, ". Tiempo típico " +
        (rB.med === null ? "—" : Math.round(rB.med) + " h") + " contra " + (rA.med === null ? "—" : Math.round(rA.med) + " h") + "."]); }
    const nivel0 = [];
    const linea = (nombre, sb, path, cls) => {
      const r = meses.map(m => medirTiempo(sb["M" + m])), b = r[r.length - 1], a = ant ? r[r.length - 2] : null;
      if (path && path.length === 1 && a) nivel0.push({ k: nombre, v: puntos(b.pct[0], a.pct[0]), ref: b.n });
      return fila([{ t: nombre, cls: "izq" }, { t: n0(b.n), cls: "st" },
        ...b.pct.map((p, i) => ({ t: pc(p), cls: i === 0 ? "pill " + (p === null ? "" : p >= 0.6 ? "ok" : p >= 0.45 ? "medio" : "mal") : i === 2 && p !== null && p > 0.2 ? "mal" : "" })),
        { t: b.med === null ? "—" : Math.round(b.med) + " h" },
        ...(a ? [{ t: pc(a.pct[0]), cls: "tenue" }, pcel(puntos(b.pct[0], a.pct[0]), true), { t: a.med === null ? "—" : Math.round(a.med) + " h", cls: "tenue" }] : [])], cls);
    };
    const filasT = jerarquia(listas, (k, sb, p) => linea(k, sb, p), sb => sb["M" + base].length).concat([linea("Total", listas, null, "total")]);
    const cab = [[{ t: nomCol(), cls: "izq", rows: 2 }, { t: nombreMes(base), span: 5, cls: "st" }, ...(ant ? [{ t: nombreMes(ant), span: 3 }] : [])],
      [{ t: "Instaladas", cls: "st" }, ...PLAZOS.map(p => ({ t: p[2] })), { t: "Tiempo típico" }, ...(ant ? [{ t: "Menos de 24 h" }, { t: "Var." }, { t: "Tiempo típico" }] : [])]];
    const peor = nivel0.filter(x => x.ref >= 10).sort((x, y) => (x.v ?? 0) - (y.v ?? 0))[0];
    if (peor && peor.v !== null && peor.v < 0) leer.push(["Más se demoró contra " + MESL[parte(ant)[1]] + ": ", { b: peor.k + " " + peor.v + " pts", cls: "mal" }, " en lo instalado en menos de 24 h."]);
    // tendencia por día, semana o mes de instalación
    const conH = l => l.filter(f => horasDe(f) >= 0), enP = (l, a, b) => conH(l).filter(f => horasDe(f) >= a && horasDe(f) < b).length;
    const todas = meses.flatMap(m => listas["M" + m]);
    const TD = tendencia({ lista: todas, dia: f => [f.im, f.idd], corte: [mk(X.ci.y, X.ci.m), X.ci.d], bajoBueno: false, den: "Instaladas", diasTxt: "días hábiles",
      principal: { nombre: "Instaladas en menos de 24 h", color: "#443F8F", fn: l => [enP(l, 0, 24), conH(l).length] },
      partes: [{ nombre: "24 a 48 h", fn: l => [enP(l, 24, 48), conH(l).length] }, { nombre: "Más de 48 h", fn: l => [enP(l, 48, 1e9), conH(l).length] }] });
    // tiempo típico (mediana de horas) por periodo, en su propio gráfico: otra unidad
    const grT = TD.gr, porPer = new Map();
    for (const f of todas) { const k = periodoDe(f.im, f.idd, grT); if (!porPer.has(k)) porPer.set(k, []); porPer.get(k).push(f); }
    const ksT = [...porPer.keys()].sort(), enCT = periodoDe(mk(X.ci.y, X.ci.m), X.ci.d, grT);
    const medH = ksT.map(k => { const r = medirTiempo(porPer.get(k)); return r.n >= MIN_T && (k !== enCT || grT === "mes") ? Math.round(r.med) : null; });
    const gMed = lineas([{ vals: medH, color: "#2E2A62", nombre: "Tiempo típico (horas)", ancho: 2.6, rotular: true }], ksT.map(k => (grT === "sem" ? rotP(k, grT).replace(" al ", " al\n") : rotP(k, grT)) + (k === enCT ? "*" : "")), 220,
      { px: grT === "sem" ? Math.max(52, pxDia(ksT.length)) : pxDia(ksT.length), paso: ksT.length > 45 ? 2 : 1, nombres: ksT.map(k => cap(rotP(k, grT, true))), fmt: v => Math.round(v) + " h" });
    if (TD.u && TD.refKs.length) {  // mismo periodo y misma referencia que la lectura de arriba
      const mu = medirTiempo(TD.grupos.get(TD.u)).med, ma = medirTiempo(TD.refKs.flatMap(k => TD.grupos.get(k))).med;
      if (mu !== null && ma !== null) { const d = mu - ma;
        TD.leer.splice(1, 0, ["Tiempo típico " + rotP(TD.u, grT, true) + ": ", { b: Math.round(mu) + " h", cls: d > 1 ? "mal" : d < -1 ? "ok" : "" }, " contra " + Math.round(ma) + " h " + TD.refTxt + " (la mitad se instala en menos de ese tiempo)."]); }
    }
    const porP = " por " + NOM_T[grT][0];
    cuerpo.append(kp, conclusiones("Cómo viene el tiempo de instalación", [...TD.leer, ...leer]),
      tarjeta("Instaladas en menos de 24 h" + porP, [selGrupo(), TD.graf], TD.nota + " Se cuenta por fecha de instalación: de lo instalado ese " + NOM_T[grT][0] + ", cuánto tardó desde la venta."),
      ...(TD.grafPartes ? [tarjeta("Lo que tarda más de 24 h" + porP, TD.grafPartes, "Cada línea: instaladas en ese plazo sobre las instaladas del " + NOM_T[grT][0] + ".")] : []),
      tarjeta("Tiempo típico de instalación" + porP, gMed, "Mediana de horas entre el registro de la venta y la instalación."),
      tarjeta("Instaladas en menos de 24 h" + porP + " · " + nomCol().toLowerCase(), [TD.botP, TD.tabla], TD.notaT),
      ...tablaHoras(meses));
  }

  // ---------------------------------------------------------------- página: por instalar
  function pagBacklog(cuerpo) {
    const CD = X.B.caida_dias;
    const BK = backlog().map(f => ({ ...f, dias: diasDesde(f) }));
    const enPlazo = l => l.filter(f => f.dias <= CD), caidas = l => l.filter(f => f.dias > CD);
    const tramo = f => TRAMOS.findIndex(([a, b]) => f.dias >= a && f.dias <= b);
    const tramos = l => { const a = TRAMOS.map(() => 0); for (const f of l) a[tramo(f)] += 1; return a; };
    const nivel0 = [];
    const linea = (nombre, l, path, cls) => {
      const t = tramos(l), p = t[0] + t[1], q = t[2] + t[3] + t[4], tot = p + q;
      if (path && path.length === 1) nivel0.push({ k: nombre, q, tot });
      return fila([{ t: nombre, cls: "izq" }, { t: n0(tot), cls: "st" },
        { t: t[0] ? n0(t[0]) : "" }, { t: t[1] ? n0(t[1]) : "" }, { t: n0(p), cls: "st ok" },
        { t: t[2] ? n0(t[2]) : "" }, { t: t[3] ? n0(t[3]) : "" }, { t: t[4] ? n0(t[4]) : "", cls: t[4] ? "mal" : "" }, { t: n0(q), cls: "st" + (q ? " mal" : "") },
        { t: tot ? pc(q / tot) : "—", cls: "pill " + (tot ? (q / tot > 0.5 ? "mal" : q / tot > 0.25 ? "medio" : "ok") : "") }], cls);
    };
    const filasT = jerarquia({ B: BK }, (k, sb, p) => linea(k, sb.B, p), sb => sb.B.length).concat([linea("Total", BK, null, "total")]);
    const cab = [[{ t: nomCol(), cls: "izq", rows: 2 }, { t: "Total sin instalar", rows: 2, cls: "st" }, { t: "En plazo (hasta " + CD + " días)", span: 3 },
      { t: "Caídas (más de " + CD + " días)", span: 4 }, { t: "% caídas", rows: 2 }],
      [{ t: "0 a 3 días" }, { t: "4 a 7 días" }, { t: "Subtotal", cls: "st" }, { t: "8 a 15 días" }, { t: "16 a 30 días" }, { t: "Más de 30 días" }, { t: "Subtotal", cls: "st" }]];
    const P = enPlazo(BK).length, Q = caidas(BK).length, M30 = BK.filter(f => f.dias > 30).length;
    const kp = c("div", "pn-kpis");
    kp.append(kpi("Ventas sin instalar", n0(BK.length), "Registradas y aún no instaladas, al " + ddmm(mk(X.cv.y, X.cv.m), X.cv.d), ""),
      kpi("En plazo", n0(P), "Hasta " + CD + " días desde la venta: todavía se pueden instalar", "ok"),
      kpi("Caídas", n0(Q), pc(BK.length ? Q / BK.length : null) + " de lo pendiente · más de " + CD + " días", "mal"),
      kpi("Más de 30 días", n0(M30), "Difícil que se instalen: revisar o anular", M30 ? "mal" : ""));
    const top = [...nivel0].sort((a, b) => b.q - a.q).filter(x => x.q);
    const leer = [["Hay ", { b: n0(BK.length) }, " ventas sin instalar: ", { b: n0(P) + " en plazo", cls: "ok" }, " (hasta " + CD + " días) y ", { b: n0(Q) + " caídas", cls: "mal" },
      " (" + pc(BK.length ? Q / BK.length : null) + "), de las que " + n0(M30) + " llevan más de 30 días."]];
    if (top.length) leer.push(["Dónde están las caídas: " + top.slice(0, 3).map(x => x.k + " " + n0(x.q) + " (" + pc(x.q / x.tot) + " de lo suyo)").join(", ") + "."]);
    leer.push(["Una venta caída es la que lleva más de " + CD + " días registrada sin instalarse."]);
    cuerpo.append(kp, conclusiones("Lo que dicen las ventas sin instalar", leer),
      tarjeta("Ventas sin instalar por " + nomSeg().toLowerCase() + " y antigüedad", tabla("n", cab, filasT), "Días desde la venta hasta hoy. No depende del filtro de fechas."));
    const lista = [...BK].sort((a, b) => b.dias - a.dias).slice(0, 80);
    const cab2 = [[{ t: "Código", cls: "izq" }, { t: "Venta" }, { t: "Días" }, { t: "Canal", cls: "izq" }, { t: "Supervisor", cls: "izq" }, { t: "Vendedor", cls: "izq" }, { t: "Distrito", cls: "izq" }, { t: "Red" }]];
    const filas2 = lista.map(f => { const a = fh(f.tv); return fila([{ t: f.c, cls: "izq" }, { t: ddmm(mk(a.y, a.m), a.d) }, { t: n0(f.dias), cls: f.dias > CD ? "mal" : "" },
      { t: f.dim.canal, cls: "izq" }, { t: f.dim.sup, cls: "izq" }, { t: f.dim.n || f.dim.sup, cls: "izq" }, { t: f.d, cls: "izq" }, { t: f.red }]); });
    const det = c("details", "pn-card pn-det");
    const sm = c("summary"); sm.append(c("h3", null, "Las " + lista.length + " más antiguas (con código)"), c("span", "pn-nota", "Abrir"));
    const w = c("div", "pn-scroll"); w.append(tabla("n", cab2, filas2)); det.append(sm, w);
    cuerpo.append(det);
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
      "ARPU de lista con el precio de la oferta de diciembre. El plan se registra al instalar: las ventas que aún no se instalan salen como «Sin plan aún»." + (sinPrecio.filter(x => !/^Sin plan/.test(x)).length ? " Sin precio cargado (no entran en el ARPU): " + sinPrecio.filter(x => !/^Sin plan/.test(x)).join(", ") + "." : "")));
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
  // rango de fechas: dos cajas, desde y hasta; al cambiar fijan los meses y los días del filtro (pedido de Luis, 08.12.2026)
  const rangoTxt = () => S.rangoD ? "días " + S.rangoD[0] + " al " + S.rangoD[1] + " de cada mes" : null;
  // días por número: "del 1 al 8" vale para cada mes elegido (pedido de Luis, 08.12.2026)
  function diasDelRango(meses) {
    const [a, b] = S.rangoD, out = [], corte = mk(X.cv.y, X.cv.m);
    for (const m of meses) { const tope = m === corte ? X.cv.d : diasMes(m); for (let d = a; d <= Math.min(b, tope); d++) out.push(m + "-" + pad(d)); }
    return out;
  }
  function rangoDias() {
    const w = c("div", "pn-f pn-rango");
    const caja = v => { const x = c("input"); x.type = "number"; x.min = 1; x.max = 31; x.step = 1; x.value = v; x.inputMode = "numeric"; return x; };
    const [v1, v2] = S.rangoD || [1, 31], a = caja(v1), b = caja(v2);
    const aplicar = () => {
      let d1 = Math.round(+a.value || 1), d2 = Math.round(+b.value || 31);
      d1 = Math.min(31, Math.max(1, d1)); d2 = Math.min(31, Math.max(1, d2));
      if (d1 > d2) [d1, d2] = [d2, d1];
      S.rangoD = d1 === 1 && d2 === 31 ? null : [d1, d2];
      S.diasSel = S.rangoD ? diasDelRango(S.meses) : [];
      pintar();
    };
    a.addEventListener("change", aplicar); b.addEventListener("change", aplicar);
    const f = c("div", "pn-rango-f"); f.append(a, c("span", null, "al"), b);
    w.append(c("span", null, "Días del"), f);
    return w;
  }
  // lista desplegable con casillas: vacía = todos; opciones [valor, texto, grupo?]; los grupos llevan su propia casilla
  function multi(id, rot, sel, opciones, onCambio) {
    const w = c("div", "pn-f pn-multi"), ab = S.multiAb === id;
    const texto = v => (opciones.find(o => o[0] === v) || [v, String(v)])[1];
    const resumen = !sel.length ? "Todos" : sel.length === 1 ? texto(sel[0]) : sel.length + " seleccionados";
    const b = c("button", "pn-multi-b" + (sel.length ? " con" : ""), resumen); b.type = "button"; b.setAttribute("aria-expanded", String(ab)); b.setAttribute("aria-haspopup", "listbox");
    b.addEventListener("click", () => { S.multiAb = ab ? null : id; S.multiQ = ""; pintarFiltros(); });
    w.append(c("span", null, rot), b);
    if (!ab) return w;
    const pan = c("div", "pn-multi-p"); pan.setAttribute("role", "listbox"); pan.setAttribute("aria-multiselectable", "true");
    const casilla = (txt, marcada, alCambiar, cls) => {
      const l = c("label", "pn-multi-o " + (cls || "")), i = c("input"); i.type = "checkbox"; i.checked = marcada;
      i.addEventListener("change", () => alCambiar(i.checked)); l.append(i, c("span", null, txt)); return l;
    };
    const fijar = v => onCambio(v.length >= opciones.length ? [] : v);
    let buscar = null;
    if (opciones.length > 12) {
      buscar = c("input", "pn-multi-q"); buscar.type = "search"; buscar.placeholder = "Buscar…"; buscar.value = S.multiQ || ""; buscar.setAttribute("aria-label", "Buscar en " + rot);
      pan.append(buscar);
    }
    pan.append(casilla("Todos", !sel.length, si => { if (si) onCambio([]); else pintarFiltros(); }, "todos"));
    const filasO = [];
    let grupo = null;
    for (const [v, t, g] of opciones) {
      if (g && g !== grupo) {
        grupo = g;
        const deG = opciones.filter(o => o[2] === g).map(o => o[0]);
        const todosG = deG.every(x => sel.includes(x));
        pan.append(casilla(g, todosG, si => fijar(si ? [...new Set([...sel, ...deG])] : sel.filter(x => !deG.includes(x))), "grupo"));
      }
      const l = casilla(t, sel.includes(v), si => fijar(si ? [...sel, v] : sel.filter(x => x !== v)), g ? "sub" : "");
      l.dataset.q = String(t).toLowerCase(); filasO.push(l); pan.append(l);
    }
    if (buscar) {
      const filtrar = () => { const q = buscar.value.trim().toLowerCase(); S.multiQ = buscar.value; for (const l of filasO) l.hidden = !!q && !l.dataset.q.includes(q); };
      buscar.addEventListener("input", filtrar); filtrar();
    }
    pan.addEventListener("scroll", () => { S.multiScroll = pan.scrollTop; });
    requestAnimationFrame(() => { pan.scrollTop = S.multiScroll || 0; if (buscar && S.multiQ) buscar.focus(); });
    w.append(pan);
    return w;
  }
  const unicos = arr => [...new Set(arr)].filter(Boolean).sort((a, b) => a.localeCompare(b));
  function botonesArbol() {
    if (S.pag !== "zona" && (SIN_SEG.has(S.pag) || !esJer() || S.seg === "vend")) return [];  // en Por zona abren el árbol de lugares
    const caja = c("div", "pn-arbol");
    const ab = c("button", null, "Abrir todo"); ab.type = "button";
    ab.addEventListener("click", () => { S.todo = true; S.cerrados.clear(); pintar(); });
    const ce = c("button", null, "Cerrar todo"); ce.type = "button";
    ce.addEventListener("click", () => { S.todo = false; S.abiertos.clear(); S.cerrados.clear(); pintar(); });
    caja.append(ab, ce);
    return [caja];
  }
  function pintarFiltros() {
    // en el mes en curso, los filtros solo listan a quienes siguen (padrón o movimiento este mes)
    const D = S.pag === "pulso" || S.mes === X.B.mes ? X.dims.filter(d => vigentes().vends.has(d.canal + "|" + d.n)) : X.dims;
    // cascada: cada nivel solo ofrece lo que cabe en lo elegido arriba
    S.canal = S.canal.filter(k => D.some(d => d.canal === k));
    const enC = D.filter(d => enSel(S.canal, d.canal));
    S.jefe = S.jefe.filter(k => enC.some(d => d.jefe === k));
    const enJ = enC.filter(d => enSel(S.jefe, d.jefe));
    S.sup = S.sup.filter(k => enJ.some(d => d.sup === k));
    const enS = enJ.filter(d => enSel(S.sup, d.sup));
    S.vend = S.vend.filter(k => enS.some(d => d.n === k));
    const canales = X.B.orden_canales.filter(k => D.some(d => d.canal === k));
    const disp = S.pag === "embudo" || S.pag === "zona" ? [...new Set([...X.B.meses_venta, ...X.mesesPre])].sort() : X.B.meses_venta;
    const selMes = S.meses.filter(m => disp.includes(m));
    // días con fecha (día y mes), agrupados por mes, hasta el corte
    const mesCorte = mk(X.cv.y, X.cv.m), opDias = [];
    for (const m of S.meses) { const tope = m === mesCorte ? X.cv.d : m > mesCorte ? 0 : diasMes(m); for (let d = 1; d <= tope; d++) opDias.push([m + "-" + pad(d), DS[dow(m, d)] + " " + ddmm(m, d), nombreMes(m)]); }
    const horas = Array.from({ length: 24 }, (_, i) => [i, pad2(i) + ":00 a " + pad2(i) + ":59"]);
    const reset = c("button", "pn-limpiar", "Limpiar"); reset.type = "button";
    reset.addEventListener("click", () => { Object.assign(S, { red: [], canal: [], jefe: [], sup: [], vend: [], diasSel: [], rangoD: null, fechaPulso: null, horas: [], dows: [0, 1, 2, 3, 4, 5, 6], multiAb: null }); pintar(); });
    const lista = arr => arr.map(k => [k, k]);
    // el seguimiento del acelerador no obedece los filtros a propósito (el grupo es fijo y la comparación tiene que ser la
    // misma todos los días): se ocultan para que nadie los mueva esperando que cambie el cuadro
    if (S.pag === "bono") { filtrosEl.replaceChildren(); return; }
    filtrosEl.replaceChildren(
      multi("red", "Red", S.red, [["Fiberlux", "Fiberlux"], ["Pangea", "Pangea"]], v => { S.red = v.length === 2 ? [] : v; pintar(); }),
      ...(S.pag === "pulso" ? [] : [rangoDias()]),
      multi("meses", "Meses", selMes.length === disp.length ? [] : selMes, disp.map(m => [m, nombreMes(m)]),
        v => { S.meses = (v.length ? v : disp).slice().sort(); S.mes = S.meses[S.meses.length - 1]; pintar(); }),
      S.pag === "pulso"
        ? select("Fecha", S.fechaPulso || "", opDias.filter(o => opDias.length).slice().reverse().map(o => [o[0], o[1]]), "Último día (al corte)", v => { S.fechaPulso = v || null; pintar(); })
        : multi("dias", "Días", S.diasSel, opDias, v => { S.rangoD = null; S.diasSel = v.slice().sort(); pintar(); }),
      ...(S.pag === "pulso" ? [] : [multi("dows", "Día de la semana", S.dows.length === 7 ? [] : S.dows, [1, 2, 3, 4, 5, 6, 0].map(w => [w, cap(DL[w])]),
        v => { S.dows = v.length ? v : [0, 1, 2, 3, 4, 5, 6]; pintar(); })]),
      multi("horas", "Hora", S.horas, horas, v => { S.horas = v.slice().sort((a, b) => a - b); pintar(); }),
      multi("canal", "Canal", S.canal, lista(canales), v => { S.canal = v; pintar(); }),
      multi("jefe", "Jefe", S.jefe, lista(unicos(enC.map(d => d.jefe))), v => { S.jefe = v; pintar(); }),
      multi("sup", "Supervisor", S.sup, lista(unicos(enJ.map(d => d.sup))), v => { S.sup = v; pintar(); }),
      multi("vend", "Vendedor", S.vend, lista(unicos(enS.map(d => d.n).filter(Boolean))), v => { S.vend = v; pintar(); }),
      select("Ver por", S.seg, SEGS, null, v => { S.seg = v; pintar(); }, SIN_SEG.has(S.pag) ? "oculto" : ""),
      ...botonesArbol(), reset);
  }
  // ----------------------------------------------------------------- Acelerador de los mejores (seguimiento, solo gerencia)
  // Responde una sola pregunta: desde que arrancó el bono, ¿al grupo le cambió el ritmo más que al resto de Campo?
  // Se mide la venta y no la instalación, porque la instalación llega días después y los días nuevos todavía no maduraron.
  // El día en curso no entra: se mira hasta el último día cerrado, igual que la proyección. No depende de los filtros de
  // arriba a propósito: el grupo es fijo y la comparación tiene que ser siempre la misma para que se pueda seguir día a día.
  function pagBono(cuerpo) {
    const G = X.B.bono_grupo, mes = X.B.mes, dIni = +String(G.desde).slice(8, 10);
    const enG = new Set(G.n);
    const campo = X.B.unidades.filter(u => u.nivel === "vendedor" && u.canal === "Campo" && u.n);
    const nombresCampo = new Set(campo.map(u => u.n));
    const nG = campo.filter(u => enG.has(u.n)).length, nR = campo.length - nG;
    const fuera = G.n.filter(n => !nombresCampo.has(n));
    const ct = X.cv, enMes = !!ct && mk(ct.y, ct.m) === mes, dm = diasMes(mes);
    const ult = enMes ? (ct.h < 20 && ct.d > 1 ? ct.d - 1 : ct.d) : dm;
    if (!nG || dIni < 2) { cuerpo.append(c("div", "vacio", "Todavía no hay con qué comparar el grupo.")); return; }
    const serie = quien => { const v = new Array(dm + 2).fill(0);
      for (const f of X.filas) if (f.e !== 2 && f.vm === mes && f.vd <= dm && quien(f.dim.n)) v[f.vd]++;
      return v; };
    const sG = serie(n => enG.has(n)), sR = serie(n => n && !enG.has(n) && nombresCampo.has(n));
    const suma = (v, a, b) => { let s = 0; for (let d = a; d <= b; d++) s += v[d]; return s; };
    const W1 = [1, dIni - 1], W2 = [dIni, ult];                      // antes y desde que arrancó, los dos hasta día cerrado
    const dv = w => nVenta(mes, w[0], w[1]);                         // días de venta: ya descuenta domingos y feriados
    const ritmo = (v, w, n) => dv(w) && n ? suma(v, w[0], w[1]) / dv(w) / n : null;
    const rG1 = ritmo(sG, W1, nG), rG2 = ritmo(sG, W2, nG), rR1 = ritmo(sR, W1, nR), rR2 = ritmo(sR, W2, nR);
    const varG = rG1 ? rG2 / rG1 - 1 : null, varR = rR1 ? rR2 / rR1 - 1 : null;
    // si al grupo le hubiera pasado lo mismo que al resto, ¿cuántas ventas habría hecho? la diferencia con lo real es el efecto
    const esp = rG1 !== null && rR1 ? rG1 * (rR2 / rR1) * dv(W2) * nG : null;
    const real = suma(sG, W2[0], W2[1]);
    const z = esp ? (real - esp) / Math.sqrt(esp) : null;
    const claro = z !== null && Math.abs(z) >= 2;
    const dif = varG !== null && varR !== null ? varG - varR : null;
    const n2 = v => v === null ? "—" : v.toFixed(2);
    const vp = v => v === null ? "—" : (v >= 0 ? "+" : "") + Math.round(v * 100) + "%";
    const kp = c("div", "pn-kpis");
    kp.append(
      kpi("Los " + nG + " del acelerador", n2(rG2), "ventas por persona al día, antes " + n2(rG1) + " (" + vp(varG) + ")", ""),
      kpi("Resto de Campo (" + nR + ")", n2(rR2), "ventas por persona al día, antes " + n2(rR1) + " (" + vp(varR) + ")", ""),
      kpi("Diferencia entre los dos", vp(dif), claro ? "se distingue del azar" : "todavía entra dentro del azar",
        !claro ? "" : dif > 0 ? "ok" : "mal"));
    cuerpo.append(kp);
    const leer = [];
    leer.push(["El bono arrancó el " + ddmm(mes, dIni) + " y paga S/ " + n0(G.bono) + " por cada venta sobre la meta de cada asesor. " +
      "Aquí se mira solo si le cambió el ritmo al grupo, no lo que cada uno lleva ganado."]);
    leer.push([claro
      ? "El grupo " + (dif > 0 ? "subió" : "bajó") + " " + vp(dif) + " respecto del resto de Campo, y la diferencia ya es más grande de lo que explicaría el azar."
      : "Con " + dv(W2) + " " + (dv(W2) === 1 ? "día" : "días") + " de venta y " + n0(real) + " ventas del grupo, la diferencia todavía entra dentro de lo que explica el azar. " +
        "Hace falta dejar correr más días antes de leerla como un efecto del bono."]);
    leer.push(["Los " + nG + " entraron por ser los que más vendían, así que venían de su mejor momento: el que viene arriba tiende a bajar " +
      "aunque no pase nada. Eso juega en contra del grupo en esta comparación."]);
    if (fuera.length) leer.push([fuera.length + " del grupo ya no están en la lista de cuotas de Campo, así que no entran en la cuenta: " + fuera.join(", ") + "."]);
    cuerpo.append(conclusiones("Lo que dice el acelerador", leer));
    const dias = []; for (let d = 1; d <= ult; d++) if (esVenta(mes, d)) dias.push(d);
    const et = dias.map(d => ddmm(mes, d) + (d === dIni ? "\narranca" : ""));
    cuerpo.append(tarjeta("Ventas por persona al día", lineas([
      { vals: dias.map(d => sG[d] / nG), color: "#443F8F", nombre: "Los " + nG + " del acelerador", ancho: 2.5, punto: true },
      { vals: dias.map(d => sR[d] / nR), color: "#8F8BC9", nombre: "Resto de Campo", ancho: 2, punto: true }],
      et, 260, { fmt: v => v.toFixed(2) }),
      "Cada línea es la venta de ese día dividida entre las personas de su grupo, así los dos se comparan pese a ser de distinto tamaño. " +
      "Solo días de venta: sin domingos ni feriados. El " + ddmm(mes, ult) + " es el último día cerrado; el día en curso no entra."));
    const cab = [[{ t: "", cls: "izq" }, { t: "Los " + nG + " del acelerador" }, { t: "Resto de Campo (" + nR + ")" }]];
    const filas = [
      fila([{ t: "Días de venta del " + ddmm(mes, W1[0]) + " al " + ddmm(mes, W1[1]), cls: "izq" }, { t: n0(dv(W1)) }, { t: n0(dv(W1)) }]),
      fila([{ t: "Ventas en esos días", cls: "izq" }, { t: n0(suma(sG, W1[0], W1[1])) }, { t: n0(suma(sR, W1[0], W1[1])) }]),
      fila([{ t: "Por persona al día", cls: "izq" }, { t: n2(rG1), cls: "st" }, { t: n2(rR1), cls: "st" }]),
      fila([{ t: "Días de venta del " + ddmm(mes, W2[0]) + " al " + ddmm(mes, W2[1]), cls: "izq" }, { t: n0(dv(W2)) }, { t: n0(dv(W2)) }], "corte"),
      fila([{ t: "Ventas en esos días", cls: "izq" }, { t: n0(real) }, { t: n0(suma(sR, W2[0], W2[1])) }]),
      fila([{ t: "Por persona al día", cls: "izq" }, { t: n2(rG2), cls: "st" }, { t: n2(rR2), cls: "st" }]),
      fila([{ t: "Variación", cls: "izq" }, { t: vp(varG), cls: "pill " + (varG > 0 ? "ok" : "mal") }, { t: vp(varR), cls: "pill " + (varR > 0 ? "ok" : "mal") }], "total")];
    cuerpo.append(tarjeta("Antes y desde que arrancó", tabla("n", cab, filas),
      "Venta registrada, sin anuladas, por fecha de ingreso de la orden. No depende de los filtros de arriba: el grupo es fijo y la " +
      "comparación tiene que ser la misma todos los días. " + (esp ? "Si al grupo le hubiera pasado lo mismo que al resto, habría hecho " +
      n0(Math.round(esp)) + " ventas desde el " + ddmm(mes, dIni) + "; hizo " + n0(real) + "." : "")));
  }

  function pintar() {
    // filtro Red (Luis, 29.12.2026): Fiberlux o Pangea en todo el panel. Ventas e instaladas por el plano de la orden;
    // preventas por el plano de su orden o, si no tiene, el del SIG. La cuota y el objetivo no se parten por red.
    X.filas = S.red.length ? X.filasT.filter(f => S.red.includes(f.red)) : X.filasT;
    X.pre = S.red.length ? X.preT.filter(f => S.red.includes(f.red)) : X.preT;
    if (S.rangoD) S.diasSel = diasDelRango(S.meses);
    S.diasSel = S.diasSel.filter(k => S.meses.includes(k.slice(0, 7)));
    if (S.fechaPulso && !S.meses.includes(S.fechaPulso.slice(0, 7))) S.fechaPulso = null;
    diasSet = S.diasSel.length ? new Set(S.diasSel) : null;
    if (diasSet) { const ds = S.diasSel.map(k => +k.slice(8, 10)); S.d1 = Math.min(...ds); S.d2 = Math.max(...ds); } else { S.d1 = 1; S.d2 = 31; }
    if (S.d2 > Math.max(...S.meses.map(diasMes))) S.d2 = Math.max(...S.meses.map(diasMes));
    pintarFiltros();
    for (const b of raiz.querySelectorAll(".pn-pag")) b.classList.toggle("on", b.dataset.p === S.pag);
    if (PAG_OCULTAS.has(S.pag)) S.pag = "meta";
    const pag = PAGINAS.find(p => p[0] === S.pag);
    subtitulo.textContent = pag[1];
    cuerpo.replaceChildren();
    if (S.red.length === 1) cuerpo.append(c("p", "pn-nota", "Solo " + S.red[0] + ". La cuota y el objetivo siguen siendo del total: no se parten por red."));
    const fn = { pulso: pagPulso, meta: pagMeta, venta: x => pagDiaria(x, "vent"), inst: x => pagDiaria(x, "inst"), efect: pagEfect, proceso: pagProceso, embudo: pagEmbudo, tiempo: pagTiempo, zona: pagZona, backlog: pagBacklog, planes: pagPlanes, bono: pagBono }[S.pag];
    try { fn(cuerpo); } catch (e) { console.error(e); cuerpo.append(c("div", "vacio", "No se pudo armar esta página. Intenta con otros filtros.")); }
    requestAnimationFrame(fijarCabeceras);
  }

  // cada fila del encabezado se queda pegada arriba, debajo de la barra de filtros y una debajo de la otra
  function fijarCabeceras() {
    const barra = raiz.querySelector(".pn-filtros");
    const alto = barra ? Math.round(barra.getBoundingClientRect().height) + 4 : 0;
    // si la tabla vive dentro de una caja que ya tiene su propio desplazamiento, el encabezado se pega a esa caja (desde 0)
    const caja = el => { let p = el.parentElement;
      while (p && p !== document.body) { const o = getComputedStyle(p).overflowY;
        if (o === "auto" || o === "scroll") return p; p = p.parentElement; }
      return null; };
    for (const t of raiz.querySelectorAll("table.pn-mx")) {
      if (!t.tHead) continue;
      let acc = caja(t) ? 0 : alto;
      for (const tr of t.tHead.rows) {
        for (const th of tr.cells) th.style.top = acc + "px";
        acc += Math.round(tr.getBoundingClientRect().height);
      }
    }
  }

  async function vistaTablero() {
    app.replaceChildren(c("div", "vacio", "Cargando el tablero…"));
    lado.replaceChildren();
    let B = null;
    try { B = await cargar(); } catch (e) { B = null; }
    if (!B) { app.replaceChildren(c("div", "vacio", "No pudimos cargar el tablero. Intenta otra vez en un momento.")); return; }
    X = preparar(B);
    S = { pag: "pulso", mes: B.mes, meses: [...new Set([...B.meses_venta, ...X.mesesPre])].sort(), horas: [], dows: [0, 1, 2, 3, 4, 5, 6], d1: 1, d2: 31, diasSel: [], fechaPulso: null, red: [], canal: [], jefe: [], sup: [], vend: [], multiAb: null, mesAb: {}, seg: "canal", modo: "dia", mirada: "vent", vistaEmb: "rech", grT: null, vistaDia: "agrupado", abiertos: new Set(), cerrados: new Set(), todo: false };
    raiz = c("div", "pn");
    if (!window.__pnMultiCerrar) {  // un clic fuera de la lista o Esc la cierra
      window.__pnMultiCerrar = true;
      document.addEventListener("click", e => { if (S && S.multiAb && !(e.target.closest && e.target.closest(".pn-multi"))) { S.multiAb = null; pintarFiltros(); } });
      document.addEventListener("keydown", e => { if (e.key === "Escape" && S && S.multiAb) { S.multiAb = null; pintarFiltros(); } });
    }
    const nav = c("nav", "pn-nav");
    const logo = c("img", "pn-logo"); logo.src = "logo-alcanzaaz.png"; logo.alt = "AlcanZAAZ";
    const menu = c("div", "pn-menu");
    for (const [id, txt, ico, corto] of PAGINAS) {
      if (PAG_OCULTAS.has(id) || (id === "bono" && !(X && X.B && X.B.bono_grupo))) continue;
      const b = c("button", "pn-pag"); b.type = "button"; b.dataset.p = id; b.title = txt; b.append(icono(ico), c("span", null, corto || txt));
      b.addEventListener("click", () => { S.pag = id; pintar(); window.scrollTo({ top: 0 }); });
      menu.append(b);
    }
    const volver = c("button", "pn-pag pn-volver"); volver.type = "button"; volver.append(icono("personas"), c("span", null, "Ver equipos")); volver.addEventListener("click", volverEquipos);
    if (typeof datosEquipo !== "undefined" && datosEquipo && datosEquipo.solo_tablero) volver.style.display = "none";   // sin vista de equipos
    const sal = c("button", "pn-pag"); sal.type = "button"; sal.append(icono("candado"), c("span", null, "Salir")); sal.addEventListener("click", salir);
    nav.append(logo, menu, c("div", "pn-esp"), volver, sal);
    const main = c("div", "pn-main");
    const head = c("div", "pn-head");
    const tit = c("div");
    subtitulo = c("p");
    tit.append(c("h1", null, "Informe de gestión comercial"), subtitulo);
    const act = c("div", "pn-act");
    act.append(c("span", null, "Actualizado al"), c("b", null, "Ventas " + ddmm(mk(X.cv.y, X.cv.m), X.cv.d) + " " + hhmm(X.cv)),
      c("b", null, "Instaladas " + ddmm(mk(X.ci.y, X.ci.m), X.ci.d) + " " + hhmm(X.ci)),
      ...(X.cp ? [c("b", null, "Mesa " + ddmm(mk(X.cp.y, X.cp.m), X.cp.d) + " " + hhmm(X.cp))] : []));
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
