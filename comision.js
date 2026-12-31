// ------------------------------------------------------------------------------------- vista del vendedor desde enero 2027
// Luis, 31.12.2026: "desde mañana AlcanZAAZ cambia a los nuevos aceleradores; arriba un mes (diciembre como foto y un botón
// que cambie a enero), arriba cómo va su acelerador y abajo cómo va con las comisiones, ya que hay nuevo esquema".
// La comisión es un estimado con lo instalado (Luis: "tramo y soles estimados", los tres canales); la calcula
// comision_mes del script 36 (vendedor.comision). El incentivo semanal va dentro de la ficha (Incentivos.bloqueSemanal).
const Comision = (() => {
  const inst = n => n + (n === 1 ? " instalada" : " instaladas");
  const ins2 = n => n + (n === 1 ? " instalación" : " instalaciones");
  const nombreMes = d => String(d.mes || "").split(" ")[0].toLowerCase();

  // ------------------------------------------------------------------ la escala, como fila de tramos
  function tramosEscala(c) {
    const fila = el("div", "esc-tramos");
    fila.style.gridTemplateColumns = "repeat(" + c.tabla.length + ", minmax(0, 1fr))";   // todos los tramos en una sola fila
    c.tabla.forEach(([desde, monto], i) => {
      const hasta = i + 1 < c.tabla.length ? c.tabla[i + 1][0] - 1 : null;
      const rot = hasta === null ? desde + " o más" : hasta === desde ? String(desde) : desde + " a " + hasta;
      const en = c.inst >= desde && (hasta === null || c.inst <= hasta) && !(c.nuevo && c.inst <= 7);
      const t = el("div", "esc-t" + (en ? " en" : c.inst > (hasta || 1e9) ? " paso" : ""));
      t.append(el("b", null, soles(monto)), el("span", null, rot));
      fila.append(t);
    });
    return fila;
  }

  function tablaCall(c) {
    const t = el("table", "esc-call");
    const cab = el("tr");
    cab.append(el("th", null, "Plan"));
    const tramo = c.tabla.desde.reduce((k, d, i) => (c.inst >= d ? i : k), 0);
    c.tabla.desde.forEach((d, i) => {
      const hasta = i + 1 < c.tabla.desde.length ? c.tabla.desde[i + 1] - 1 : null;
      cab.append(el("th", i === tramo ? "en" : null, hasta === null ? d + "+" : d + " a " + hasta));
    });
    t.append(cab);
    c.tabla.precios.forEach((p, j) => {
      const tr = el("tr");
      tr.append(el("td", null, p));
      c.tabla.pagos[j].forEach((v, i) => tr.append(el("td", i === tramo ? "en" : null, v ? soles(v) : "—")));
      t.append(tr);
    });
    return t;
  }

  // ------------------------------------------------------------------ bloque de comisión
  function titulo(c) {
    if (c.esquema === "Call directo") {
      if (!c.total) return "Desde tu " + (c.siguiente ? c.siguiente.en : 20) + ".ª instalación del mes ya cobras";
      return "Vas " + soles(c.total);
    }
    if (c.nuevo && c.inst <= 7) return c.inst ? "Vas " + soles(c.total) : "Cada venta te paga " + soles(c.unit);
    if (!c.total) return "Desde la " + (c.siguiente ? c.siguiente.en : 9) + ".ª instalada ya cobras";
    return "Vas " + soles(c.total);
  }

  function lineas(c) {
    const l = [];
    if (c.esquema === "Call directo") {
      if (c.total) l.push("Con " + ins2(c.inst) + ", cada una te paga de " + soles(c.rango[0]) + " a " + soles(c.rango[1]) + " según el plan.");
      if (c.siguiente) l.push("Con " + c.siguiente.en + " subes a " + soles(c.siguiente.rango[0]) + " a " + soles(c.siguiente.rango[1]) + " por cada una" +
        (c.siguiente.en - c.inst > 0 ? ": te faltan " + (c.siguiente.en - c.inst) + "." : "."));
      return l;
    }
    if (c.nuevo && c.inst <= 7) {
      l.push("Tus dos primeros meses: " + soles(c.unit) + " por cada venta hasta la 7.ª.");
      l.push("Con la 8.ª pasas a tu fijo de " + soles(c.siguiente.fijo) + " y a esta escala" + (8 - c.inst > 0 ? ": te faltan " + (8 - c.inst) + "." : "."));
      return l;
    }
    if (c.total) l.push("Con " + inst(c.inst) + ", cada una te paga " + soles(c.unit) + ".");
    if (c.fijo) l.push("Ya tienes tu fijo de " + soles(c.fijo) + ", aparte de esto.");
    if (c.siguiente) {
      const f = c.siguiente.en - c.inst;
      l.push((c.total ? "Con " + c.siguiente.en + " subes a " : "Con " + c.siguiente.en + " cada una te paga ") + soles(c.siguiente.monto) +
        " por cada una (" + soles(c.siguiente.total) + ")" + (f > 0 ? ": te " + (f === 1 ? "falta 1" : "faltan " + f) + "." : "."));
    } else if (c.total) l.push("Estás en el tramo más alto: cada instalada más suma " + soles(c.unit) + ".");
    return l;
  }

  function semanas(c, cuota) {
    if (!c.semanas) return null;
    const caja = el("div", "esc-sem");
    caja.append(el("div", "esc-sem-t", "Mínimo " + c.min_semana + " instaladas cada semana para cobrar el monto completo"));
    const fila = el("div", "esc-sem-fila");
    for (const s of c.semanas) {
      const ok = s.inst >= c.min_semana, cls = !s.empezo ? "fut" : ok ? "ok" : s.cerrada ? "mal" : "va";
      const p = el("div", "esc-s " + cls);
      p.append(el("b", null, s.empezo ? s.inst + " / " + c.min_semana : "—"), el("span", null, s.desde + " al " + s.hasta));
      fila.append(p);
    }
    caja.append(fila);
    if (c.mitad) caja.append(el("div", "esc-sem-n mal", "Una semana no llegó a " + c.min_semana + ": por ahora vas al 50%. Si llegas a tu cuota (" + cuota + ") recuperas el 100%."));
    else {
      const actual = c.semanas.find(s => s.empezo && !s.cerrada);
      if (actual && actual.inst < c.min_semana) caja.append(el("div", "esc-sem-n", "Esta semana te " + (c.min_semana - actual.inst === 1 ? "falta 1 instalada" : "faltan " + (c.min_semana - actual.inst) + " instaladas") + " para cumplir el mínimo."));
    }
    return caja;
  }

  function bloqueComision(d) {
    const c = d.vendedor.comision;
    if (!c) return null;
    const caja = bloque("ancha com-bloque v27b", "Tu comisión de " + nombreMes(d) + " · estimada", "regalo");
    const cab = el("div", "xp-cab");
    cab.append(el("div", "xp-titulo", titulo(c)), el("div", "xp-cuenta", ins2(c.inst)));
    caja.append(cab);
    for (const t of lineas(c)) caja.append(el("div", "xp-nota", t));
    if (c.esquema === "Call directo") caja.append(tablaCall(c)); else caja.append(tramosEscala(c));
    const sm = semanas(c, d.vendedor.cuota_mes);
    if (sm) caja.append(sm);
    caja.append(el("div", "nota", "Es un estimado con lo instalado hasta hoy; se confirma con tus clientes activos. " + c.pago));
    return caja;
  }

  // ------------------------------------------------------------------ cuota del mes
  function bloqueCuota(d) {
    const v = d.vendedor, cuota = v.cuota_mes, falta = Math.max(0, cuota - v.instalaciones);
    const caja = bloque("ancha xp-bloque v27b");
    const fila = el("div", "xp-cab");
    fila.append(el("div", "xp-titulo", falta ? "Te " + (falta === 1 ? "falta 1 instalada" : "faltan " + falta + " instaladas") + " para tu cuota" : "¡Cumpliste tu cuota de " + nombreMes(d) + "!"),
      el("div", "xp-cuenta", v.instalaciones + " / " + cuota));
    caja.append(el("div", "bono-cinta", "Tu cuota de " + nombreMes(d)), fila, barraXP(v.instalaciones, cuota, falta ? "" : "lleno"));
    const stats = el("div", "stats");
    const cierre = v.escenarios && v.escenarios[0] ? v.escenarios[0].cierre : null;
    for (const [n, t] of [[v.instalaciones, "instaladas"], [cuota, "tu cuota"], [cierre == null ? "—" : cierre, "cierras a tu ritmo"]]) {
      const s = el("div"); s.append(el("b", null, String(n)), el("span", null, t)); stats.append(s);
    }
    caja.append(stats);
    const quedan = d.dias_restantes || v.dias_restantes || 0;   // días de venta que quedan (lunes a sábado sin feriados)
    if (falta && quedan) caja.append(el("div", "xp-nota", "Para llegar: " + Math.ceil(falta / quedan * 6) + " por semana en lo que queda del mes."));
    return caja;
  }

  // ------------------------------------------------------------------ la vista completa
  function vistaVendedor(d) {
    const v = d.vendedor, nodos = [];
    const jug = bloque("jugador ancha");
    const quien = el("div", "quien");
    quien.append(el("div", "hola", "Hola, " + v.nombre), el("div", "sub", (v.supervisor && v.supervisor !== "Sin Supervisor" ? "Equipo de " + v.supervisor + " · " : "") + d.mes));
    if (d.dia_corte && v.hoy !== undefined) {
      const dif = v.hoy - v.ayer_hora;
      const lh = el("div", "hoy-linea " + (dif > 0 ? "ok" : dif < 0 ? "mal" : ""));
      lh.append(el("b", null, "El " + d.dia_corte + " hasta las " + d.hora_corte + ": " + ins2(v.hoy)),
        document.createTextNode(" · el " + d.dia_ayer + " a esa hora: " + v.ayer_hora));
      quien.append(lh);
    }
    const ct = el("div", "nivel-ficha");
    const tx = el("div");
    tx.append(el("b", null, "Cuota de " + nombreMes(d) + ": " + v.cuota_mes), el("span", null, v.canal === "Verticales" ? "Verticales" : v.canal === "Call directo" ? "Call directo" : "Terreno"));
    ct.append(tx);
    jug.append(quien, ct);
    const cierre = typeof Incentivos !== "undefined" && Incentivos.bloqueCierre ? Incentivos.bloqueCierre(d) : null;
    if (cierre) jug.append(cierre);
    const sem = typeof Incentivos !== "undefined" && Incentivos.bloqueSemanal ? Incentivos.bloqueSemanal(d) : null;
    if (sem) jug.append(sem);
    nodos.push(jug);
    // el bono diario de fin de año solo mientras cuentan sus instalaciones (hasta el 04.01)
    const hoyIso = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
    const diaVigente = d.bono_dia && (!d.bono_dia.inst_hasta || d.bono_dia.inst_hasta >= hoyIso);
    const bonoDia = diaVigente && typeof Incentivos !== "undefined" && Incentivos.bloqueDia ? Incentivos.bloqueDia(d) : null;
    if (bonoDia) nodos.push(bonoDia);
    if (d.pendiente) nodos.push(el("div", "aviso ancha", "Tu avance de " + nombreMes(d) + " se carga apenas llegue la primera instalación del mes. Tu cuota ya está lista."));
    nodos.push(bloqueCuota(d));
    const com = bloqueComision(d);
    if (com) nodos.push(com);
    const bp = bloqueProgramadas(d, v);
    if (bp) nodos.push(bp);
    nodos.push(bloqueVentas(d, v));
    nodos.push(pie(d));
    app.replaceChildren(...nodos);
  }

  // columna derecha (en el celular, botón): la escala completa
  function panelEscala(d) {
    const c = d.vendedor && d.vendedor.comision;
    const caja = bloque("niveles-panel", "Tu escala de comisión", "trofeo");
    if (!c) return caja;
    if (c.esquema === "Call directo") {
      caja.append(el("div", "nota", "Pago por cada instalación del mes, según cuántas llevas y el precio del plan."), tablaCall(c));
    } else {
      caja.append(el("div", "nota", "Monto por cada instalada del mes, para todas las del mes, según cuántas llevas. De la 1.ª a la 8.ª, tu fijo."));
      const t = el("table", "esc-call");
      const cab = el("tr"); cab.append(el("th", null, "Instaladas"), el("th", null, "Cada una paga")); t.append(cab);
      c.tabla.forEach(([desde, monto], i) => {
        const hasta = i + 1 < c.tabla.length ? c.tabla[i + 1][0] - 1 : null;
        const en = c.inst >= desde && (hasta === null || c.inst <= hasta);
        const tr = el("tr", en ? "en" : null);
        tr.append(el("td", null, hasta === null ? desde + " o más" : hasta === desde ? String(desde) : desde + " a " + hasta), el("td", null, soles(monto)));
        t.append(tr);
      });
      caja.append(t);
      if (c.nuevo) caja.append(el("div", "nota", "Si recién entras: tus dos primeros meses, S/ 120 por venta hasta la 7.ª; desde la 8.ª, tu fijo y esta escala."));
      if (c.semanas) caja.append(el("div", "nota", "Mínimo 2 instaladas cada semana para el monto completo; si no, 50%. Si llegas a tu cuota, recuperas el 100%."));
    }
    caja.append(el("div", "nota", c.pago));
    return caja;
  }

  function lineaComision(d) {
    const c = d.vendedor && d.vendedor.comision;
    if (!c) return null;
    const ls = lineas(c);
    return "Tu comisión: " + titulo(c).replace(/^Vas /, "vas ") + ". " + (ls[ls.length - 1] || "");
  }

  return { vistaVendedor, panelEscala, lineaComision };
})();
