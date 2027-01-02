// ------------------------------------------------------------------------------------- aviso del incentivo vigente (02.01.2027)
// Luis: "un recordatorio del inicio de mes y el incentivo que tiene cada uno, y un botón de leído para saber que están
// viendo el incentivo, en los 3 canales". Y: "solo el incentivo de la semana 1; no comuniques más aceleradores, solo el
// que está corriendo, que no sepan cómo serán las próximas semanas, ya que puede ir cambiando".
// Sale al vendedor (Terreno, Verticales y Call directo) al entrar hasta que toca "Leído": su cuota del mes, el
// incentivo de la semana en curso (meta, montos por plan y día de cobro) y su comisión. Luis, 02.01.2027: "debe mostrarse
// cada día la primera vez que entren y hay que medirlo así como medimos adherencia": el "Leído" se guarda por día
// (convocatoria_respuestas, evento "aviso-AAAA-MM-DD", respuesta "leido"), así que cada día vuelve a salir.
// Gerencia, jefes y supervisores lo ven día por día en la pestaña "Aviso diario" (leer_avisos + ingresos del panel).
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
  const eventoHoy = () => "aviso-" + hoyIsoLima();
  const INICIO = "2027-01-02";   // primer día del aviso diario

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
    const mesIso = d.semanal.desde.slice(0, 7), ev = eventoHoy(), local = "aviso-leido-" + d.yo.usuario + "-" + ev;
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

  // ------------------------------------------------------------------ gerencia, jefes y supervisores: quién lo leyó, día por día
  // Como la adherencia: ✓ tocó Leído ese día · ✗ entró a su AlcanZAAZ y no lo leyó · · no entró.
  function disponible(d) { return !!((d.lector || d.equipo) && d.esquema && semanaVigente(d.semanal_equipo)); }
  const desdeMes = () => { const h = hoyIsoLima(); return [INICIO, h.slice(0, 8) + "01"].sort()[1]; };
  async function leer(d, forzar) {
    const desde = desdeMes();
    const av = d.lector ? llamarBuzon(d, "leer_avisos", { p_desde: desde, p_token: d.lector })
      : d.equipo ? llamarBuzon(d, "leer_avisos", { p_desde: desde, p_usuarios: d.equipo.usuarios, p_firma: d.equipo.firma }) : null;
    const [a, panel] = await Promise.all([av, leerPanel(d, forzar).catch(() => null)]);
    return a ? { ...a, desde, ingresos: (panel && panel.ingresos) || [] } : null;
  }

  function vistaEquipo(d, p, alActualizar) {
    const w = semanaVigente(d.semanal_equipo), hoy = hoyIsoLima();
    const dias = [];
    for (let t = new Date(p.desde + "T12:00:00Z"); t.toISOString().slice(0, 10) <= hoy && dias.length < 62; t = new Date(t.getTime() + 86400000)) dias.push(t.toISOString().slice(0, 10));
    const leyo = new Map(), entro = new Map();
    for (const r of p.leidos || []) { if (!leyo.has(r.usuario)) leyo.set(r.usuario, new Map()); leyo.get(r.usuario).set(r.dia, r.hora); }
    for (const x of p.ingresos || []) entro.set(x.usuario, new Set(x.dias || []));
    const canal = new Map((d.vendedores || []).map(v => [v.nombre, v.canal]));
    const dir = d.directorio || [];
    const vend = dir.filter(x => x.tipo === "Vendedor").map(x => ({ ...x, canal: canal.get(x.nombre) || "" }));
    const soloEquipo = !dir.some(x => x.tipo === "Jefe") && dir.filter(x => x.tipo === "Supervisor").length <= 1;
    const leyoDia = (x, dia) => (leyo.get(x.usuario) || new Map()).get(dia);
    const entroDia = (x, dia) => (entro.get(x.usuario) || new Set()).has(dia);
    const nLeidos = x => dias.filter(dia => leyoDia(x, dia)).length;
    const domingo = f => new Date(f + "T12:00:00Z").getUTCDay() === 0;
    const DSEM = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"];
    const caja = el("div", "conv aviso-eq adherencia");

    // hoy, por canal
    const resumen = el("div", "conv-resumen");
    for (const c of [...new Set(vend.map(x => x.canal))].sort()) {
      const g = vend.filter(x => x.canal === c), si = g.filter(x => leyoDia(x, hoy)).length;
      const sinLeer = g.filter(x => !leyoDia(x, hoy) && entroDia(x, hoy)).length;
      const t = el("div", "conv-tarjeta");
      t.append(el("b", null, (c || "Vendedores") + " · " + g.length), el("span", "conv-si", si + " lo leyeron hoy"),
        el("span", "conv-pend", sinLeer + " entraron y no lo leyeron"));
      resumen.append(t);
    }

    const celdaVend = (x, dia) => {
      const h = leyoDia(x, dia);
      if (h) { const c = td("✓", "c dia ok"); c.title = "Leído a las " + h; return c; }
      if (entroDia(x, dia)) { const c = td("✗", "c dia mal"); c.title = "Entró y no tocó Leído"; return c; }
      return td("·", "c dia tenue");
    };
    const filaVend = (x, nivel) => {
      const f = el("tr", "vend-fila"), n = nLeidos(x), nom = td(x.nombre);
      nom.style.paddingLeft = (10 + nivel * 20) + "px";
      f.append(nom, td(x.canal, "tenue"), ...dias.map(dia => celdaVend(x, dia)), td(n + " de " + dias.length, "c " + (n ? "" : "mal")));
      return f;
    };
    const orden = (a, b) => nLeidos(a) - nLeidos(b) || a.nombre.localeCompare(b.nombre);
    const filas = [];
    if (soloEquipo) {
      for (const x of [...vend].sort(orden)) filas.push(filaVend(x, 0));
    } else {
      const porSup = new Map();
      for (const x of vend) { const k = x.supervisor || "Sin supervisor"; if (!porSup.has(k)) porSup.set(k, []); porSup.get(k).push(x); }
      const tasaHoy = g => g.filter(x => leyoDia(x, hoy)).length / g.length;
      for (const [sup, g] of [...porSup.entries()].sort((a, b) => tasaHoy(a[1]) - tasaHoy(b[1]) || a[0].localeCompare(b[0]))) {
        const fs = el("tr", "sup-fila"), hijos = [...g].sort(orden).map(x => { const f = filaVend(x, 1); f.hidden = true; return f; });
        const bt = el("button", "desplegar", "▸ " + sup + " · " + g.length);
        bt.type = "button";
        bt.addEventListener("click", () => {
          const ab = bt.textContent.startsWith("▸");
          bt.textContent = (ab ? "▾ " : "▸ ") + sup + " · " + g.length;
          for (const f of hijos) f.hidden = !ab;
        });
        fs.append(td(bt), td([...new Set(g.map(x => x.canal))].join(" · "), "tenue"), ...dias.map(dia => {
          const k = g.filter(x => leyoDia(x, dia)).length;
          if (domingo(dia) && !k) return td("·", "c dia tenue");
          return td(k + "/" + g.length, "c dia " + (k === g.length ? "ok" : k / g.length >= 0.7 ? "" : "mal"));
        }), td(""));
        filas.push(fs, ...hijos);
      }
    }
    const cab = [[soloEquipo ? "Vendedor" : "Supervisor › vendedor"], ["Canal"],
      ...dias.map(f => [DSEM[new Date(f + "T12:00:00Z").getUTCDay()] + " " + f.slice(8, 10) + "." + f.slice(5, 7), "c"]), ["Días leídos", "c"]];
    const envolver = t => { const x = el("div", "tab-scroll"); x.append(t); return x; };
    const act = el("button", "avs-ver", "Actualizar");
    act.type = "button";
    act.addEventListener("click", alActualizar);
    const si = vend.filter(x => leyoDia(x, hoy)).length;
    caja.append(el("div", "nota", "Aviso del incentivo" + (w ? " de la semana " + w.n + " (del " + diaMes(w.s.desde) + " al " + diaMes(w.s.hasta) + ")" : "") +
      ": hoy " + si + " de " + vend.length + " vendedores tocaron Leído. Sale cada día la primera vez que entran a su AlcanZAAZ, hasta que lo leen. " +
      "Por día: ✓ tocó Leído (el mouse muestra la hora) · ✗ entró y no lo leyó · · no entró. Hora de Lima."), resumen,
      envolver(tablaSimple(cab, filas)), act);
    return caja;
  }

  return { mostrar, disponible, leer, vistaEquipo };
})();
