// ------------------------------------------------------------------------------------- aviso del incentivo vigente (02.01.2027)
// Luis: "un recordatorio del inicio de mes y el incentivo que tiene cada uno, y un botón de leído para saber que están
// viendo el incentivo, en los 3 canales". Y: "solo el incentivo de la semana 1; no comuniques más aceleradores, solo el
// que está corriendo, que no sepan cómo serán las próximas semanas, ya que puede ir cambiando".
// Sale al vendedor (Terreno, Verticales y Call directo) cada vez que entra hasta que toca "Leído": su cuota del mes, el
// incentivo de la semana en curso (meta, montos por plan y día de cobro) y su comisión. El "Leído" se guarda en Supabase
// por semana (convocatoria_respuestas, evento "aviso-AAAA-MM-sN", respuesta "leido"): cada semana nueva vuelve a salir.
// Gerencia, jefes y supervisores ven quién lo leyó en la pestaña "Aviso del mes" (vistaEquipo).
const AvisoMes = (() => {
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const sol = v => soles(v).replace(" ", "\u00a0");   // "S/ 32" nunca se parte en dos líneas
  const fecha = iso => new Date(iso + "T12:00:00");
  const diaMes = iso => fecha(iso).getDate();
  const diaLargo = iso => DIAS[fecha(iso).getDay()] + " " + diaMes(iso) + " de " + MESES[fecha(iso).getMonth()];
  const inst = n => n + (n === 1 ? " instalada" : " instaladas");
  const hoyIsoLima = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });

  // semana en curso del incentivo (la de hoy; antes de empezar, la primera); null si ya terminó
  function semanaVigente(x) {
    if (!x || !x.semanas || !x.semanas.length) return null;
    const hoy = hoyIsoLima();
    if (hoy > x.semanas[x.semanas.length - 1].hasta) return null;
    const i = Math.max(0, x.semanas.findIndex(s => hoy <= s.hasta));
    return { i, n: i + 1, s: x.semanas[i] };
  }
  const evento = (mesIso, n) => "aviso-" + mesIso + "-s" + n;

  function tarjeta(ico, titulo) {
    const c = el("div", "inc-hoy-t aviso-t");
    const h = el("div", "inc-hoy-h");
    h.append(icono(ico), el("b", null, titulo));
    c.append(h);
    return c;
  }

  function cuota(d, mes) {
    const c = tarjeta("diana", "Tu cuota de " + mes);
    const fila = el("div", "aviso-cuota");
    fila.append(el("b", null, String(d.vendedor.cuota)), el("span", null, "instaladas en el mes"));
    c.append(fila);
    return c;
  }

  function semanal(d, w) {
    const x = d.semanal, c = tarjeta("rayo", "Tu incentivo de esta semana");
    c.append(el("p", "aviso-fechas", "Del " + diaLargo(w.s.desde) + " al " + diaLargo(w.s.hasta)));
    c.append(el("p", "aviso-grande", "Tu meta es " + inst(x.meta) + "."));
    c.append(el("p", null, "Desde la " + (x.meta + 1) + ".ª instalada, cada una te paga según el plan:"));
    const montos = el("div", "aviso-montos");
    x.planes.forEach((p, j) => {
      const m = el("div", "aviso-monto");
      m.append(el("b", null, sol(x.unitarios[j])), el("span", null, "plan " + p.replace("S/ ", "S/\u00a0")));
      montos.append(m);
    });
    c.append(montos, el("p", "aviso-fiber", "+ " + sol(x.fiberlux) + " por cada una si es Fiberlux"));
    const cobro = el("div", "aviso-sem");
    cobro.append(el("b", null, "Cobras el " + diaLargo(w.s.pago)), el("span", null, "aparte de tu comisión"));
    c.append(cobro);
    return c;
  }

  function textoComision(co) {
    if (co.esquema === "Call directo") {
      const p = co.tabla.pagos, tope = Math.max(...p.map(f => f[f.length - 1]));
      return ["Desde tu " + co.siguiente.en + ".ª instalación del mes cobras de " + sol(co.siguiente.rango[0]) + " a " + sol(co.siguiente.rango[1]) +
        " por cada una, según el plan.", "Mientras más instalas, más te paga cada una: hasta " + sol(tope) + " desde la " + co.tabla.desde[co.tabla.desde.length - 1] + ".ª."];
    }
    const t = co.tabla, primero = t[0], ultimo = t[t.length - 1];
    const escala = "desde la " + primero[0] + ".ª instalada del mes cobras " + sol(primero[1]) + " por cada una, y sube hasta " + sol(ultimo[1]) + " desde la " + ultimo[0] + ".ª.";
    const l = co.nuevo
      ? ["Tus dos primeros meses: " + sol(co.unit) + " por cada venta hasta la 7.ª.", "Con la 8.ª pasas a tu fijo de " + sol(co.siguiente.fijo) + " y a la escala: " + escala]
      : [escala.charAt(0).toUpperCase() + escala.slice(1)];
    if (co.min_semana) l.push("Instala al menos " + co.min_semana + " cada semana para cobrarla completa.");
    return l;
  }

  function comision(d, mes) {
    const c = tarjeta("trofeo", "Tu comisión de " + mes);
    textoComision(d.vendedor.comision).forEach((l, i) => c.append(el("p", i ? null : "aviso-grande", l)));
    return c;
  }

  function armar(d, w, mes, ev) {
    const fondo = el("div", "modal inc-hoy");
    fondo.id = "aviso-mes";
    const caja = el("div", "modal-caja inc-hoy-caja aviso-caja");
    const nombre = String(d.vendedor.nombre || "").split(" ")[0];
    const estado = el("p", "aviso-estado");
    const bt = el("button", "inv-si aviso-leido", "Leído ✓");
    bt.type = "button";
    bt.addEventListener("click", async () => {
      bt.disabled = true;
      estado.textContent = "";
      const ok = await llamarBuzon(d, "responder_convocatoria", { p_usuario: d.yo.usuario, p_firma: d.yo.firma, p_evento: ev,
        p_respuesta: "leido", p_dispositivo: esCelular() ? "celular" : "computadora" });
      if (ok !== true) {
        estado.textContent = "No pudimos guardarlo. Revisa tu conexión y toca Leído otra vez.";
        bt.disabled = false;
        return;
      }
      try { localStorage.setItem("aviso-leido-" + d.yo.usuario + "-" + ev, "1"); } catch (e) { /* nada */ }
      fondo.remove();
    });
    caja.append(el("div", "aviso-cinta", w.n === 1 ? "Arrancamos " + mes : "Semana " + w.n + " de " + mes),
      el("h3", null, nombre + ", esto es lo que juegas " + (w.n === 1 ? "este mes" : "esta semana")),
      cuota(d, mes), semanal(d, w), comision(d, mes), bt, estado,
      el("p", "aviso-pie", "Toca Leído para confirmarnos que ya viste tu incentivo. Todo el detalle sigue en tu AlcanZAAZ."));
    fondo.append(caja);   // sin cerrar al tocar fuera: solo se cierra con Leído
    return fondo;
  }

  // al entrar: si la persona aún no lo leyó (se pregunta al servidor), sale antes de "Tus incentivos de hoy"
  async function mostrar(d) {
    if (d.tipo !== "vendedor" || !d.vendedor || !d.vendedor.comision || !d.esquema || !d.yo || !d.buzon) return;
    const w = semanaVigente(d.semanal);
    if (!w) return;
    const mesIso = d.semanal.desde.slice(0, 7), ev = evento(mesIso, w.n), local = "aviso-leido-" + d.yo.usuario + "-" + ev;
    try { if (localStorage.getItem(local)) return; } catch (e) { /* sin almacenamiento: se pregunta al servidor */ }
    document.body.classList.add("aviso-espera");   // "Tus incentivos de hoy" espera a que esto se resuelva
    try {
      const ya = await llamarBuzon(d, "mi_convocatoria", { p_usuario: d.yo.usuario, p_firma: d.yo.firma, p_evento: ev });
      if (ya === "leido") { try { localStorage.setItem(local, "1"); } catch (e) { /* nada */ } return; }
      const fondo = armar(d, w, MESES[Number(mesIso.slice(5, 7)) - 1], ev);
      const poner = () => { if (document.getElementById("inv-modal")) { setTimeout(poner, 1500); return; } if (!document.getElementById("aviso-mes")) document.body.append(fondo); };
      poner();
    } finally {
      document.body.classList.remove("aviso-espera");
    }
  }

  // ------------------------------------------------------------------ gerencia, jefes y supervisores: quién lo leyó
  // mes del paquete ("Enero 2027") y semana vigente de la cabecera del incentivo del equipo
  function eventoEquipo(d) {
    const b = d.semanal_equipo, w = semanaVigente(b);
    if (!w || !b.desde) return null;
    return { ev: evento(b.desde.slice(0, 7), w.n), w };
  }
  function disponible(d) { return !!((d.lector || d.equipo) && d.esquema && eventoEquipo(d)); }
  async function leer(d) {
    const e = eventoEquipo(d);
    if (!e) return null;
    return d.lector ? llamarBuzon(d, "leer_convocatoria", { p_evento: e.ev, p_token: d.lector })
      : d.equipo ? llamarBuzon(d, "leer_convocatoria", { p_evento: e.ev, p_usuarios: d.equipo.usuarios, p_firma: d.equipo.firma }) : null;
  }

  function vistaEquipo(d, p, alActualizar) {
    const e = eventoEquipo(d), caja = el("div", "conv aviso-eq");
    const leidos = new Map((p.respuestas || []).filter(r => r.respuesta === "leido").map(r => [r.usuario, r]));
    const canal = new Map((d.vendedores || []).map(v => [v.nombre, v.canal]));
    const lista = (d.directorio || []).filter(x => x.tipo === "Vendedor").map(x => ({ ...x, canal: canal.get(x.nombre) || "", r: leidos.get(x.usuario) }));
    const resumen = el("div", "conv-resumen");
    for (const c of [...new Set(lista.map(x => x.canal))].sort()) {
      const g = lista.filter(x => x.canal === c), si = g.filter(x => x.r).length;
      const t = el("div", "conv-tarjeta");
      t.append(el("b", null, (c || "Vendedores") + " · " + g.length), el("span", "conv-si", si + " lo leyeron"), el("span", "conv-pend", (g.length - si) + " pendientes"));
      resumen.append(t);
    }
    lista.sort((a, b) => (!!a.r - !!b.r) || a.supervisor.localeCompare(b.supervisor) || a.nombre.localeCompare(b.nombre));
    const filas = lista.map(x => {
      const f = el("tr");
      f.append(td(x.nombre), td(x.canal), td(x.supervisor), td(x.jefe), td(x.r ? "Leído" : "Pendiente", x.r ? "conv-si" : "conv-pend"),
        td(x.r ? fmtFecha(x.r.creado) : "—"));
      return f;
    });
    const act = el("button", "avs-ver", "Actualizar");
    act.type = "button";
    act.addEventListener("click", alActualizar);
    const total = lista.filter(x => x.r).length;
    caja.append(el("div", "nota", "Aviso del incentivo de la semana " + e.w.n + " (del " + diaMes(e.w.s.desde) + " al " + diaMes(e.w.s.hasta) + "): " +
      total + " de " + lista.length + " vendedores tocaron Leído. Sale al entrar a su AlcanZAAZ hasta que lo leen; hora de Lima."), resumen,
      tablaSimple([["Vendedor"], ["Canal"], ["Supervisor"], ["Jefe"], ["Aviso"], ["Fecha"]], filas), act);
    return caja;
  }

  return { mostrar, disponible, leer, vistaEquipo };
})();
