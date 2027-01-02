// ------------------------------------------------------------------------------------- incentivos en juego (29.12.2026)
// Luis: "en la vista de gerencia, 3 secciones para los 3 incentivos que están en juego: alcances y avances, el de inicio
// de mes, el de quincena y el de los planos", con la apertura jefe › supervisor › vendedor como la de inicio de mes, y
// "que cada día salga un recordatorio del incentivo de cada uno y qué tan cerca están de lograrlo".
// Usa los mismos datos que ya trae el paquete: vendedores (niveles), bono_equipo (los mejores) y acelerador_equipo (planos).
// Gerencia, jefes y supervisores ven las tres secciones con su alcance; el vendedor ve una vez al día "Tus incentivos de hoy".
const Incentivos = (() => {
  const sinTilde = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
  // "APELLIDO1 APELLIDO2, NOMBRES" (acelerador) y "Nombre Apellido" (padrón) quedan como "nombre apellido1"
  const clave = n => {
    const s = String(n || "");
    if (s.includes(",")) { const [ap, no] = s.split(","); return sinTilde(no.trim().split(/\s+/)[0] + " " + ap.trim().split(/\s+/)[0]); }
    return sinTilde(s);
  };
  const corto = n => String(n || "").includes(",") ? nombreAc(n) : n;
  const primerNombre = n => corto(n).split(" ")[0];
  const WEB = "https://luisum2600-beep.github.io/alcanzaaz/";

  // "31.12" ya pasó? (el año no viene: diciembre visto desde enero es del año anterior)
  function terminado(ddmm) {
    if (!ddmm) return false;
    const [dd, mm] = ddmm.split(".").map(Number);
    const hoy = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Lima" }));
    let y = hoy.getFullYear();
    if (mm - (hoy.getMonth() + 1) > 6) y--;
    else if ((hoy.getMonth() + 1) - mm > 6) y++;   // enero visto desde diciembre es del año siguiente
    return hoy > new Date(y, mm - 1, dd, 23, 59, 59);
  }

  // ------------------------------------------------------------------ cada incentivo: alcance, avance y columnas
  // Cada fila de vendedor lleva: nombre, supervisor, jefe, gana (bool), cerca (bool), monto y las celdas de su incentivo.
  function defNiveles(d) {
    const filas = (d.vendedores || []).map(v => {
      const sobre = v.instalaciones > v.cuota, falta = Math.max(0, v.cuota + 1 - v.instalaciones);
      return { nombre: v.nombre, supervisor: v.supervisor, jefe: v.jefe, gana: sobre, cerca: !sobre && falta <= 2,
        monto: v.ganado_total || 0, fib: sobre && v.cumple_fiberlux, inst: v.instalaciones, cuota: v.cuota, falta,
        nivel: (esVert(v) ? "G" : "N") + v.nivel, unitario: v.unitario, pctF: v.instalaciones ? v.pct_fiberlux : null, v };
    });
    return {
      id: "niveles", corto: "inicio de mes", titulo: "Acelerador de inicio de mes", ico: "trofeo",
      cuando: d.mes, alcance: "Todos los vendedores con cuota. Cada instalada sobre su cuota paga S/ 20 a S/ 50 según su nivel, más S/ 20 si es del plan de S/ 99. 8 de cada 10 tienen que ser Fiberlux. Se paga la primera semana del mes siguiente.",
      filas, kpiGana: "pasaron su cuota", kpiCerca: "a 1 o 2 instaladas de su cuota",
      extraKpi: l => [l.filter(x => x.fib).length + " de " + l.filter(x => x.gana).length, "de los que pasaron cumplen Fiberlux"],
      cols: [["Instaladas / cuota", l => sum(l, "inst") + " / " + sum(l, "cuota"), x => x.inst + " / " + x.cuota],
        ["Le falta", null, x => x.gana ? "pasó" : x.falta],
        ["Nivel", null, x => x.nivel + " · " + soles(x.unitario)],
        ["Fiberlux", l => l.filter(x => x.fib).length + " de " + l.filter(x => x.gana).length + " cumplen", x => x.pctF == null ? "—" : pct(x.pctF), x => x.gana && !x.fib ? "mal" : ""]],
      montoRot: "Lleva",
    };
  }

  function defMejores(d) {
    const b = d.bono_equipo;
    if (!b) return null;
    const filas = b.asesores.map(a => ({ nombre: a.nombre, supervisor: a.supervisor, jefe: a.jefe, gana: a.extra > 0,
      cerca: !a.extra && a.faltan <= 2, monto: a.ganado || 0, meta: a.meta, lleva: a.lleva, extra: a.extra, falta: a.faltan }));
    return {
      id: "mejores", corto: "los mejores", titulo: b.titulo + " (quincena)", ico: "fuego", fin: b.hasta,
      cuando: "Del " + b.desde + " al " + b.hasta, alcance: "Los " + filas.length + " invitados a la reunión del 14.12. Cada instalada que pasa su meta personal paga " + soles(b.bono) + ". Se paga en enero; cada venta se paga una sola vez (no se suma al de inicio de mes). 8 de cada 10 tienen que ser Fiberlux.",
      filas, kpiGana: "pasaron su meta", kpiCerca: "a 1 o 2 instaladas de su meta",
      extraKpi: l => [sum(l, "lleva") + " / " + sum(l, "meta"), "instaladas contra la suma de metas"],
      cols: [["Lleva / meta", l => sum(l, "lleva") + " / " + sum(l, "meta"), x => x.lleva + " / " + x.meta],
        ["Le falta", null, x => x.gana ? "pasó" : x.falta],
        ["Sobre la meta", l => sum(l, "extra"), x => x.extra || "—"]],
      montoRot: "Ganado",
    };
  }

  function defPlanos(d) {
    const b = d.acelerador_equipo;
    if (!b || !b.vendedores || !b.vendedores.length) return null;
    const tot = v => Object.values(v.dias || {}).reduce((a, x) => a.map((y, i) => y + (x[i] || 0)), [0, 0, 0, 0]);
    const filas = b.vendedores.map(v => {
      const s = tot(v);
      return { nombre: v.nombre, supervisor: v.supervisor, jefe: v.jefe, gana: (v.instaladas || 0) > 0,
        cerca: !(v.instaladas > 0) && (s[0] > 0 || s[2] > 0), monto: v.hasta || 0, pre: s[0], ven: s[2], ins: v.instaladas || 0,
        planos: (v.planos || []).map(q => q.id), v };
    });
    return {
      id: "planos", corto: "planos, hasta", titulo: "Acelerador de fin de año (planos)", ico: "rayo", fin: b.hasta,
      cuando: "Del " + b.desde + " al " + b.hasta, alcance: "Los " + filas.length + " vendedores con más horas de ubicación, cada uno con 3 planos nuevos cerca de donde vende. S/ 20 (500 Mbps) o S/ 40 (1000 Mbps o más) por instalada en sus planos, por Yape al cierre del día, con Traccar encendido toda la jornada. Suma a los otros dos.",
      filas, kpiGana: "con instalada en sus planos", kpiCerca: "con preventa o venta en sus planos, aún sin instalada",
      extraKpi: l => [sum(l, "pre") + " · " + sum(l, "ven"), "preventas · ventas en sus planos"],
      cols: [["Preventas", l => sum(l, "pre"), x => x.pre || "—"], ["Ventas", l => sum(l, "ven"), x => x.ven || "—"],
        ["Instaladas", l => sum(l, "ins"), x => x.ins || "—"]],
      montoRot: "Lleva hasta", mapaAbajo: true,
    };
  }

  // Bono diario de fin de año (30.12.2026, Luis: "adicional a todo", Terreno y Verticales): por día de venta, 2 instaladas
  // pagan S/ 50 y cada una más del mismo día S/ 30; cuentan las ventas del 30 y del 31 que se instalen hasta el 04.01.
  const pagoDia = (b, n) => n < b.minimo ? 0 : b.base + b.adicional * (n - b.minimo);
  const hoyIso = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
  const ddmm = iso => String(iso).slice(8, 10) + "." + String(iso).slice(5, 7);
  const vi = (v, dia) => (v.por_dia && v.por_dia[dia]) || [0, 0];
  const alcanceDia = b => "Terreno y Verticales. Cada día que hagan " + b.minimo + " ventas o más: " + soles(b.base) + " con " + b.minimo +
    " y " + soles(b.adicional) + " por cada venta más del mismo día. Cuentan las ventas del " + b.dias.map(ddmm).join(" y del ") +
    " que se instalen hasta el " + ddmm(b.inst_hasta) + ", cada día por separado. Se paga por Yape y es adicional a todo. Antes de pagar se revisan las ventas agrupadas.";

  function defDia(d) {
    const b = d.bono_dia_equipo;
    if (!b || !b.vendedores || !b.vendedores.length) return null;
    const [d1, d2] = b.dias;
    const filas = b.vendedores.map(v => ({ nombre: v.nombre, supervisor: v.supervisor, jefe: v.jefe, gana: v.ganado > 0,
      cerca: !(v.ganado > 0) && (v.hasta > 0 || b.dias.some(x => vi(v, x)[0] === 1)), monto: v.ganado || 0, hasta: v.hasta || 0,
      ven: v.ventas || 0, ins: v.instaladas || 0, a: vi(v, d1), b: vi(v, d2) }));
    const vxi = (l, k) => l.reduce((s, x) => s + x[k][0], 0) + " · " + l.reduce((s, x) => s + x[k][1], 0);
    return {
      id: "dia", corto: "diario", titulo: b.titulo, ico: "regalo", fin: ddmm(d2),
      cuando: ddmm(d1) + " y " + ddmm(d2), alcance: alcanceDia(b),
      filas, kpiGana: "ya ganan (" + b.minimo + " instaladas en un día)", kpiCerca: "con 1 venta en el día o con ventas por instalar",
      extraKpi: l => [sum(l, "ven") + " · " + sum(l, "ins"), "ventas · ya instaladas"],
      cols: [[ddmm(d1) + " ventas · inst.", l => vxi(l, "a"), x => x.a[0] ? x.a[0] + " · " + x.a[1] : "—"],
        [ddmm(d2) + " ventas · inst.", l => vxi(l, "b"), x => x.b[0] ? x.b[0] + " · " + x.b[1] : "—"],
        ["Si se instalan todas", l => soles(sum(l, "hasta")), x => x.hasta ? soles(x.hasta) : "—"]],
      montoRot: "Ganado",
    };
  }
  // Incentivo semanal de enero 2027 (Luis, 30 y 31.12.2026; deck "Incentivo semanal Enero 2027-Gerencia Comercial"):
  // Terreno, Verticales y Call directo; meta de instaladas por semana según el grupo; cada instalada sobre la meta paga
  // por grupo y plan, S/ 10 más si es Fiberlux. Los datos los arma agregar_semanal del script 36 (semanal_equipo).
  const grupoTxt = v => (v.canal === "Call directo" ? "Call" : v.canal) + " " + v.grupo;
  const semanaDe = b => {
    const hoy = hoyIso();
    const i = b.semanas.findIndex(s => hoy <= s.hasta);
    return { i: i < 0 ? b.semanas.length - 1 : i, empezo: hoy >= b.desde };
  };
  function montosSemanal(b) {
    const vistos = new Map();
    for (const v of b.vendedores) {
      const k = grupoTxt(v), x = vistos.get(k) || { u: v.unitarios, metas: new Set() };
      x.metas.add(v.meta); vistos.set(k, x);
    }
    const orden = k => ["Terreno", "Verticales", "Call"].indexOf(k.split(" ")[0]) * 1000 + k.split(" ")[1].charCodeAt(0);
    return [...vistos.entries()].sort((a, b) => orden(a[0]) - orden(b[0])).map(([k, x]) => {
      const m = [...x.metas].sort((a, b) => a - b);
      return k + " S/ " + x.u.join(" · ") + " (meta " + (m.length > 1 ? m[0] + " a " + m[m.length - 1] : m[0]) + ")";
    }).join("; ");
  }
  function defSemanal(d) {
    const b = d.semanal_equipo;
    if (!b || !b.vendedores || !b.vendedores.length) return null;
    const { i, empezo } = semanaDe(b), s = b.semanas[i], n = i + 1;
    const filas = b.vendedores.map(v => {
      const [ins, pasan, monto] = v.semanas[i] || [0, 0, 0], falta = Math.max(0, v.meta + 1 - ins);
      return { nombre: v.nombre, supervisor: v.supervisor, jefe: v.jefe, gana: pasan > 0, cerca: !(pasan > 0) && falta <= 2,
        monto: v.ganado || 0, ins, meta: v.meta, pasan, sem: monto, falta, grupo: grupoTxt(v) };
    });
    return {
      id: "semanal", corto: "semanal", titulo: b.titulo, ico: "diana", fin: ddmm(b.hasta),
      cuando: empezo ? "Semana " + n + " · " + ddmm(s.desde) + " al " + ddmm(s.hasta) : "Empieza el " + ddmm(b.desde),
      // Luis, 02.01.2027: solo se comunica la semana que está corriendo; las siguientes pueden cambiar
      alcance: "Terreno, Verticales y Call directo, cada uno en su grupo según su cuota de enero. Semana " + n + ": del " + ddmm(s.desde) + " al " + ddmm(s.hasta) +
        " por fecha de instalación, con una meta de instaladas; cada instalada que pasa la meta paga según el grupo y el plan (" +
        b.planes.join(" · ") + ") y " + soles(b.fiberlux) + " más si es Fiberlux. Se paga el " + ddmm(s.pago) + ". " +
        "Al mes 3 se revierte el 100% de lo pagado por cada venta cuyo cliente no pagó 2 recibos; las ventas agrupadas no suman. Es adicional a la comisión. " +
        "Montos por plan: " + montosSemanal(b) + ".",
      filas, kpiGana: "pasan su meta en la semana " + n, kpiCerca: "a 1 o 2 instaladas de pasar su meta",
      extraKpi: l => [sum(l, "ins") + " / " + sum(l, "meta"), "instaladas de la semana " + n + " contra la suma de metas"],
      cols: [["Grupo · meta", null, x => x.grupo + " · " + x.meta],
        ["Semana " + n + ": inst. / meta", l => sum(l, "ins") + " / " + sum(l, "meta"), x => x.ins + " / " + x.meta],
        ["Le falta", null, x => x.gana ? "pasó" : x.falta],
        ["Pasan la meta", l => sum(l, "pasan") || "—", x => x.pasan || "—"],
        ["Semana " + n + " paga", l => soles(sum(l, "sem")), x => x.sem ? soles(x.sem) : "—"]],
      montoRot: "Ganado en enero",
    };
  }
  function lineaSemanal(b, v) {   // b = cabecera (fechas de las semanas), v = el vendedor
    const { i, empezo } = semanaDe(b), r = "Incentivo de esta semana: ";
    const u = "S/ " + v.unitarios[0] + " a S/ " + v.unitarios[2] + " según el plan (" + soles(b.fiberlux) + " más si es Fiberlux)";
    if (!empezo) return r + "desde el " + ddmm(b.desde) + ", tu meta es " + v.meta + " instaladas; cada una que la pase te paga " + u + ".";
    const [ins, pasan, monto] = v.semanas[i] || [0, 0, 0];
    const antes = v.ganado - monto > 0 ? " En las semanas anteriores ya ganaste " + soles(v.ganado - monto) + "." : "";
    if (pasan > 0) return r + "esta semana llevas " + ins + " instaladas y pasaste tu meta de " + v.meta + ": vas " + soles(monto) + "; cada una más te paga " + u + "." + antes;
    const f = v.meta + 1 - ins;
    return r + "esta semana llevas " + ins + " de tu meta de " + v.meta + "; con " + f + (f === 1 ? " instalada más" : " instaladas más") + " ya cobras " + u + "." + antes;
  }

  // franja del vendedor dentro de su ficha (31.12.2026, Luis: "ellos deben ver su cuota en AlcanZAAZ y desde ahí saber
  // su acelerador"; el flyer de Call ya no dice "tu meta es tu cuota ÷ 4"). Su meta de la semana, cuánto lleva y cuánto paga
  // cada instalada que la pasa. Datos: semanal del paquete (agregar_semanal del script 36; avance = [inst, pasan, S/, fiberlux]).
  function bloqueSemanal(d) {
    const x = d.semanal;
    if (!x || d.tipo !== "vendedor" || !x.avance || !x.semanas || terminado(ddmm(x.hasta))) return null;
    const { i, empezo } = semanaDe(x), s = x.semanas[i], n = i + 1;
    const [ins, pasan, monto] = empezo ? (x.avance[i] || [0, 0, 0]) : [0, 0, 0];
    const f = x.meta + 1 - ins, inst = k => k + (k === 1 ? " instalada" : " instaladas");
    const caja = bloque("ancha bono-top semanal-v");
    caja.append(el("div", "bono-cinta", "Incentivo de la semana · " + (empezo ? "semana " + n + " · del " + ddmm(s.desde) + " al " + ddmm(s.hasta) : "empieza el " + ddmm(x.desde))));
    const fila = el("div", "xp-cab");
    const tit = !empezo ? "Tu meta de la semana: " + inst(x.meta)
      : pasan > 0 ? "¡Pasaste tu meta! Esta semana vas " + soles(monto)
      : "Con " + f + (f === 1 ? " instalada más" : " instaladas más") + " empiezas a cobrar";
    fila.append(el("div", "xp-titulo", tit), el("div", "xp-cuenta", empezo ? ins + " / " + x.meta : "meta " + x.meta));
    caja.append(fila);
    if (empezo) caja.append(barraXP(ins, x.meta + 1, pasan > 0 ? "lleno" : ""));
    const pago = x.planes.map((p, j) => soles(x.unitarios[j]) + " (plan " + p + ")");
    caja.append(el("div", "xp-nota", "Desde la " + (x.meta + 1) + ".ª instalada de la semana, cada una te paga " + pago.slice(0, -1).join(", ") +
      " o " + pago[pago.length - 1] + ", y " + soles(x.fiberlux) + " más si es Fiberlux."));
    const antes = x.avance.slice(0, empezo ? i : 0).map((a, j) => a[2] ? "semana " + (j + 1) + ": " + soles(a[2]) : null).filter(Boolean);
    caja.append(el("div", "xp-nota", "Cuentan las instaladas del " + ddmm(s.desde) + " al " + ddmm(s.hasta) + ". Cobras el lunes " +
      ddmm(s.pago) + ", aparte de tu comisión." + (antes.length ? " Ya ganaste " + antes.join(" · ") + "." : "")));
    return caja;
  }

  function lineaDia(b) {
    const hoy = hoyIso(), r = "Bono diario de fin de año: ";
    if (b.dias.includes(hoy)) {
      const [n, i] = vi(b, hoy);
      const sig = n < b.minimo ? "Con " + (b.minimo - n) + (b.minimo - n === 1 ? " venta más" : " ventas más") + " hoy llegas a " + soles(b.base)
        : "Vas por " + soles(pagoDia(b, n)) + " si se instalan; la próxima de hoy suma " + soles(b.adicional);
      const prev = b.dias.filter(x => x < hoy).map(x => vi(b, x)[1] >= b.minimo ? " Del " + ddmm(x) + " ya ganaste " + soles(pagoDia(b, vi(b, x)[1])) + "." : "").join("");
      return r + "hoy llevas " + n + (n === 1 ? " venta" : " ventas") + (i ? " (" + i + " ya instalada" + (i === 1 ? "" : "s") + ")" : "") + ". " + sig + "." + prev;
    }
    if (b.ganado || b.hasta) {
      return r + (b.ganado ? "ya ganaste " + soles(b.ganado) + " con tus ventas instaladas" : "aún no tienes " + b.minimo + " instaladas de un mismo día") +
        (b.hasta > b.ganado ? "; llegas a " + soles(b.hasta) + " si se instalan las que faltan hasta el " + ddmm(b.inst_hasta) : "") + ". Te pagamos por Yape.";
    }
    return r + "cada día que hagas " + b.minimo + " ventas ganas " + soles(b.base) + " y " + soles(b.adicional) + " por cada una más.";
  }

  // bloque del vendedor en su AlcanZAAZ, arriba de su avance
  function bloqueDia(d) {
    const x = d.bono_dia;
    if (!x || d.tipo !== "vendedor") return null;
    const hoy = hoyIso(), enJuego = x.dias.includes(hoy);
    if (!enJuego && !x.ventas && hoy > x.dias[x.dias.length - 1]) return null;
    const caja = bloque("ancha bono-top bono-dia");
    const fila = el("div", "xp-cab");
    const nHoy = enJuego ? vi(x, hoy)[0] : 0;
    const tit = enJuego ? (nHoy >= x.minimo ? "¡Hoy vas por " + soles(pagoDia(x, nHoy)) + " si se instalan!" : nHoy ? "¡1 venta más hoy y llegas a " + soles(x.base) + "!" : "Hoy, con " + x.minimo + " ventas ganas " + soles(x.base))
      : x.ganado ? "¡Ganaste " + soles(x.ganado) + "!" : "Tus ventas del " + x.dias.map(ddmm).join(" y ");
    fila.append(el("div", "xp-titulo", tit), el("div", "xp-cuenta", enJuego ? nHoy + " / " + x.minimo : soles(x.ganado)));
    caja.append(el("div", "bono-cinta", x.titulo + " · " + x.dias.map(ddmm).join(" y ") + " de diciembre"), fila);
    if (enJuego) caja.append(barraXP(nHoy, x.minimo, nHoy >= x.minimo ? "lleno" : ""));
    caja.append(el("div", "xp-nota", x.dias.map(dia => { const [n, i] = vi(x, dia); return ddmm(dia) + ": " + n + (n === 1 ? " venta" : " ventas") + ", " + i + " instalada" + (i === 1 ? "" : "s") + (pagoDia(x, i) ? " = " + soles(pagoDia(x, i)) : ""); }).join(" · ")));
    const stats = el("div", "stats");
    for (const [n, r] of [[x.ventas, "ventas del " + x.dias.map(ddmm).join(" y ")], [soles(x.ganado), "ganado (ya instaladas)"], [soles(x.hasta), "si se instalan todas"]]) {
      const s = el("div"); s.append(el("b", null, String(n)), el("span", null, r)); stats.append(s);
    }
    const reglas = el("ul", "bono-reglas");
    for (const r of [x.minimo + " ventas en el día: " + soles(x.base) + ". Cada venta más del mismo día: +" + soles(x.adicional) + ".",
      "Cuentan las ventas del " + x.dias.map(ddmm).join(" y del ") + ", cada día por separado. Puedes ganar los dos días.",
      "Suman las que se instalen hasta el " + ddmm(x.inst_hasta) + ". Una venta por cliente y con contrato firmado.",
      "Antes de pagar revisamos las ventas agrupadas: las pasadas entre compañeros o juntadas para llegar al bono no suman.",
      "Te pagamos por Yape. Es adicional a tu comisión y a los otros incentivos."]) reglas.append(el("li", null, r));
    caja.append(stats, reglas);
    return caja;
  }

  const sum = (l, k) => l.reduce((s, x) => s + (x[k] || 0), 0);

  // ------------------------------------------------------------------ apertura jefe › supervisor › vendedor
  function arbol(d, def, mensajes) {
    const jefeDeSup = {};
    for (const s of d.supervisores || []) jefeDeSup[s.supervisor] = s.jefe;
    const jefe = x => x.jefe || jefeDeSup[x.supervisor] || "Sin jefe";
    const grupos = new Map();
    for (const x of def.filas) {
      const j = jefe(x), s = x.supervisor || "Sin supervisor";
      if (!grupos.has(j)) grupos.set(j, new Map());
      const g = grupos.get(j);
      if (!g.has(s)) g.set(s, []);
      g.get(s).push(x);
    }
    const conJefes = grupos.size > 1, conSup = [...grupos.values()].some(g => g.size > 1) || conJefes;
    const cab = [["", "izq"], ["Participan", "c"], ["Ya ganan", "c"], ["Cerca", "c"]].concat(def.cols.map(c => [c[0], "c"]))
      .concat([[def.montoRot, "c"], ["", "c"]]);
    const filas = [];
    const ordenV = (a, b) => (b.gana - a.gana) || (b.monto - a.monto) || (b.cerca - a.cerca) || String(a.nombre).localeCompare(b.nombre);
    const ordenG = (a, b) => (sum(b[1], "monto") - sum(a[1], "monto")) || (b[1].filter(x => x.gana).length - a[1].filter(x => x.gana).length) || a[0].localeCompare(b[0]);
    const filaGrupo = (nombre, lista, nivel, padre, waTxt) => {
      const f = el("tr", "inc-g inc-n" + nivel);
      if (padre) { f.dataset.padre = padre; f.hidden = true; }
      const id = (padre || "") + "|" + nombre;
      f.dataset.id = id;
      const bt = el("button", "inc-tg", "▸ " + nombre);
      bt.type = "button";
      bt.addEventListener("click", () => alternar(f, bt));
      const g = lista.filter(x => x.gana).length, c = lista.filter(x => x.cerca).length;
      f.append(td(bt, "izq"), td(lista.length, "c"), td(g || "—", "c" + (g ? " fuerte" : "")), td(c || "—", "c"),
        ...def.cols.map(col => td(col[1] ? col[1](lista) : "", "c")), td(soles(sum(lista, "monto")), "c fuerte"), td(waTxt ? wa(waTxt, "Equipo") : "", "c"));
      filas.push(f);
      return id;
    };
    const filaVend = (x, padre) => {
      const f = el("tr", "inc-v" + (x.gana ? " inc-gana" : x.cerca ? " inc-cerca" : ""));
      f.dataset.padre = padre; f.hidden = conSup;
      const quien = el("div", "inc-quien");
      quien.append(el("b", null, corto(x.nombre)));
      if (def.id === "planos" && x.planos.length) quien.append(el("small", null, x.planos.join(" · ")));
      f.append(td(quien, "izq"), td("", "c"), td(x.gana ? "✓" : "", "c fuerte"), td(x.cerca ? "●" : "", "c inc-punto"),
        ...def.cols.map(col => td(col[2](x), "c " + (col[3] ? col[3](x) : ""))), td(x.monto ? soles(x.monto) : "—", "c"),
        td(wa(mensajes(x), "Recordar"), "c"));
      filas.push(f);
    };
    const jefes = [...grupos.entries()].map(([j, g]) => [j, [...g.values()].flat(), g]).sort(ordenG);
    for (const [j, todos, g] of jefes) {
      const pj = conJefes ? filaGrupo(j, todos, 0, null) : null;
      const sups = [...g.entries()].sort(ordenG);
      for (const [s, lista] of sups) {
        const ps = conSup ? filaGrupo(s, lista, 1, pj, mensajeEquipo(def, lista)) : null;
        lista.slice().sort(ordenV).forEach(x => filaVend(x, ps || ""));
      }
    }
    const tot = el("tr", "total");
    const l = def.filas;
    tot.append(td("Total"), td(l.length, "c"), td(l.filter(x => x.gana).length, "c fuerte"), td(l.filter(x => x.cerca).length, "c"),
      ...def.cols.map(col => td(col[1] ? col[1](l) : "", "c")), td(soles(sum(l, "monto")), "c fuerte"), td("", "c"));
    filas.push(tot);
    const t = tablaSimple(cab, filas);
    t.classList.add("inc-tabla");
    if (!conSup) t.classList.add("inc-sola");
    const w = el("div", "inc-tabla-w");
    w.append(t);
    return w;

    function alternar(f, bt) {
      const abrir = bt.textContent.startsWith("▸");
      bt.textContent = (abrir ? "▾ " : "▸ ") + bt.textContent.slice(2);
      const tb = f.parentNode, id = f.dataset.id;
      const hijos = r => [...tb.querySelectorAll("tr")].filter(x => x.dataset.padre === r);
      const cerrar = r => { for (const h of hijos(r)) { h.hidden = true; const b = h.querySelector(".inc-tg"); if (b) { b.textContent = "▸ " + b.textContent.slice(2); cerrar(h.dataset.id); } } };
      if (abrir) for (const h of hijos(id)) h.hidden = false; else cerrar(id);
    }
  }

  function wa(texto, rot) {
    const a = el("a", "inc-wa", rot);
    a.href = "https://wa.me/?text=" + encodeURIComponent(texto);
    a.target = "_blank"; a.rel = "noopener";
    a.title = "Abrir WhatsApp con el recordatorio de hoy";
    return a;
  }

  // ------------------------------------------------------------------ textos de qué tan cerca está cada uno
  // Animan, no reclaman (Luis): lo que falta y cuánto paga; nada de montos que aún no están cerrados.
  function lineaNiveles(v, d) {
    const meta = esVert(v) ? "tu meta" : "tu cuota";
    if (v.instalaciones <= v.cuota) {
      const f = v.cuota + 1 - v.instalaciones;
      return "Acelerador de inicio de mes: llevas " + v.instalaciones + " de " + v.cuota + ". Te " + (f === 1 ? "falta 1 instalada" : "faltan " + f + " instaladas") +
        " para pasar " + meta + "; desde ahí cada una te paga " + soles(v.unitario) + ".";
    }
    let t = "Acelerador de inicio de mes: ¡ya pasaste " + meta + "! Llevas " + (v.instalaciones - v.cuota) + " sobre ella (" + soles(v.ganado_total) + ").";
    if (!v.cumple_fiberlux) t += " Para cobrarlo, 8 de cada 10 tienen que ser Fiberlux: hoy vas en " + pct(v.pct_fiberlux) + ".";
    return t;
  }
  function lineaMejores(b) {
    if (b.extra > 0) return "Acelerador de los mejores: ¡pasaste tu meta! Llevas " + b.lleva + " de " + b.meta + " y " + soles(b.ganado) + " ganados. Cada instalada más suma " + soles(b.bono) + ".";
    return "Acelerador de los mejores: llevas " + b.lleva + " de tu meta de " + b.meta + ". Te " + (b.faltan === 1 ? "falta 1 instalada" : "faltan " + b.faltan + " instaladas") +
      " para empezar a cobrar " + soles(b.bono) + " por cada una, hasta el " + b.hasta + ".";
  }
  function lineaPlanos(ins, hasta) {
    return "Acelerador de fin de año: vende en tus 3 planos" + (hasta ? " hasta el " + hasta : "") + ". " +
      (ins ? "Ya llevas " + ins + (ins === 1 ? " instalada" : " instaladas") + " en ellos. " : "") + "S/ 20 o S/ 40 por instalada, por Yape al cierre del día, con Traccar encendido.";
  }

  // un mensaje por vendedor con todos los incentivos en los que está (lo arma su supervisor desde la tabla)
  function indice(d) {
    const ix = { niveles: new Map(), mejores: new Map(), planos: new Map(), dia: new Map(), semanal: new Map() };
    for (const v of d.vendedores || []) ix.niveles.set(clave(v.nombre), v);
    for (const a of (d.bono_equipo && d.bono_equipo.asesores) || []) ix.mejores.set(clave(a.nombre), a);
    for (const v of (d.acelerador_equipo && d.acelerador_equipo.vendedores) || []) ix.planos.set(clave(v.nombre), v);
    for (const v of (d.bono_dia_equipo && d.bono_dia_equipo.vendedores) || []) ix.dia.set(clave(v.nombre), v);
    for (const v of (d.semanal_equipo && d.semanal_equipo.vendedores) || []) ix.semanal.set(clave(v.nombre), v);
    return ix;
  }
  function mensajeVendedor(d, ix, nombre) {
    const k = clave(nombre), lineas = [];
    const v = ix.niveles.get(k), a = ix.mejores.get(k), p = ix.planos.get(k), be = d.bono_equipo, ae = d.acelerador_equipo;
    const bd = ix.dia.get(k), de = d.bono_dia_equipo;
    if (bd && (!terminado(ddmm(de.dias[de.dias.length - 1])) || bd.ganado || bd.hasta)) lineas.push(lineaDia({ ...de, ...bd }));
    const sm = ix.semanal.get(k), se = d.semanal_equipo;
    if (sm && !terminado(ddmm(se.hasta))) lineas.push(lineaSemanal(se, sm));
    if (v) lineas.push(lineaNiveles(v, d));
    if (a && !terminado(be.hasta)) lineas.push(lineaMejores({ ...a, bono: be.bono, hasta: be.hasta }));
    if (p && !terminado(ae.hasta)) {
      lineas.push(lineaPlanos(p.instaladas || 0, ae.hasta));
      for (const [i, q] of (p.planos || []).entries()) lineas.push("   " + (i + 1) + ". " + q.id + " · " + q.distrito + " " + mapaPlanoAc(q));
    }
    return "Buen día, " + primerNombre(nombre) + " 👋\n\nAsí vas hoy con tus incentivos:\n\n" + lineas.map(x => x.startsWith("   ") ? x : "• " + x).join("\n") +
      "\n\n¡Vamos por más! Mira tu avance en tu AlcanZAAZ: " + WEB;
  }
  function mensajeEquipo(def, lista) {
    const cerca = lista.filter(x => x.cerca), gana = lista.filter(x => x.gana);
    const nom = xs => xs.map(x => corto(x.nombre)).join(", ");
    return "Buen día, equipo 👋\n\n" + def.titulo + " (" + def.cuando.toLowerCase() + "):\n" +
      (gana.length ? "✅ Ya ganan: " + nom(gana) + "\n" : "") +
      (cerca.length ? "🔥 Están muy cerca: " + nom(cerca) + "\n" : "") +
      "\nCada uno ve cuánto le falta en su AlcanZAAZ: " + WEB;
  }

  // ------------------------------------------------------------------ vista de gerencia, jefes y supervisores
  function seccion(d, def, ix) {
    const s = el("div", "inc-sec inc-" + def.id);
    const cab = el("div", "inc-cab");
    const t = el("h3");
    t.append(icono(def.ico), document.createTextNode(def.titulo));
    const fin = def.fin && terminado(def.fin);
    cab.append(t, el("span", "chip" + (fin ? "" : " bien"), fin ? "Terminó el " + def.fin : def.cuando));
    const l = def.filas;
    const kp = el("div", "ac-kpis inc-kpis");
    const k = (v, r, cls) => { const x = el("div", "ac-kpi" + (cls ? " " + cls : "")); x.append(el("b", null, v), el("span", null, r)); return x; };
    const [ev, er] = def.extraKpi(l);
    kp.append(k(String(l.length), "participan"), k(l.filter(x => x.gana).length + " de " + l.length, def.kpiGana, "k-ins"),
      k(String(l.filter(x => x.cerca).length), def.kpiCerca, "k-pre"), k(ev, er), k(soles(sum(l, "monto")), def.montoRot.toLowerCase()));
    s.append(cab, el("p", "nota inc-alcance", def.alcance), kp, arbol(d, def, x => mensajeVendedor(d, ix, x.nombre)));
    return s;
  }

  function bloqueEquipo(d) {
    const defs = [defDia(d), d.esquema ? null : defNiveles(d), defMejores(d), defPlanos(d), defSemanal(d)].filter(x => x && x.filas.length)
      .map((x, j) => [x, j]).sort((a, b) => (terminado(a[0].fin) - terminado(b[0].fin)) || a[1] - b[1]).map(x => x[0]);
    if (!defs.length) return null;
    const ix = indice(d);
    const caja = bloque("ancha incentivos", "Incentivos en juego", "regalo");
    const total = defs.reduce((s, x) => s + sum(x.filas, "monto"), 0);
    const partes = defs.map(x => x.corto + " " + soles(sum(x.filas, "monto")));
    const enVarios = [...ix.niveles.keys()].filter(k => ix.mejores.has(k) && ix.planos.has(k)).length;
    caja.append(el("div", "inc-total", "Llevan " + soles(total) + " entre los " + defs.length + " incentivos: " + partes.join(" · ")),
      el("div", "nota", "Ya ganan = pasaron su cuota o meta (o tienen instalada en sus planos). Cerca = a 1 o 2 instaladas de lograrlo. " +
        (enVarios ? enVarios + " vendedores están en el de inicio de mes, el de los mejores y el de planos. " : "") + "Toca ▸ para abrir de jefe a supervisor y a vendedor; " +
        "\"Recordar\" abre WhatsApp con el mensaje de hoy de esa persona, con todos sus incentivos y cuánto le falta."));
    for (const def of defs) caja.append(seccion(d, def, ix));
    return caja;
  }

  // ------------------------------------------------------------------ recordatorio del día para el vendedor
  // Una vez al día, al entrar: en qué incentivos está y qué tan cerca está de cada uno.
  function recordatorioVendedor(d) {
    const v = d.vendedor;
    if (!v || d.tipo !== "vendedor") return;
    const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
    const llave = "inc-hoy-" + ((d.yo && d.yo.usuario) || v.nombre);
    try { if (localStorage.getItem(llave) === hoy) return; } catch (e) { /* sin almacenamiento: se muestra igual */ }
    const tarjetas = [];
    const tarjeta = (ico, titulo, linea, valor, total, ok) => {
      const c = el("div", "inc-hoy-t" + (ok ? " ok" : ""));
      const h = el("div", "inc-hoy-h");
      h.append(icono(ico), el("b", null, titulo));
      const txt = linea.replace(/^[^:]+: /, "");
      c.append(h, el("p", null, txt.charAt(0).toUpperCase() + txt.slice(1)));
      if (total) c.append(barraXP(valor, total, ok ? "lleno fino" : "fino"));
      return c;
    };
    const bd = d.bono_dia;
    if (bd && (bd.dias.includes(hoy) || ((bd.ganado || bd.hasta) && !terminado(ddmm(bd.inst_hasta))))) {
      const nh = bd.dias.includes(hoy) ? vi(bd, hoy)[0] : 0;
      tarjetas.push(tarjeta("regalo", bd.titulo, lineaDia(bd), nh, bd.dias.includes(hoy) ? bd.minimo : 0, bd.ganado > 0 || nh >= bd.minimo));
    }
    const sx = d.semanal;
    if (sx && sx.avance && sx.semanas && !terminado(ddmm(sx.hasta))) {
      const { i, empezo } = semanaDe(sx), [si, sp] = empezo ? (sx.avance[i] || [0, 0]) : [0, 0];
      tarjetas.push(tarjeta("diana", "Incentivo de esta semana", lineaSemanal(sx, { ...sx, semanas: sx.avance, ganado: sx.ganado || 0 }), si, empezo ? sx.meta + 1 : 0, sp > 0));
    }
    if (d.esquema) {   // desde enero 2027: la comisión del mes en lugar del acelerador de niveles (comision.js)
      const c = v.comision, lc = typeof Comision !== "undefined" ? Comision.lineaComision(d) : null;
      if (c && lc) tarjetas.push(tarjeta("trofeo", "Tu comisión del mes", lc, c.inst, c.siguiente && c.siguiente.en ? c.siguiente.en : 0, c.total > 0));
    } else {
      const sobre = v.instalaciones > v.cuota;
      tarjetas.push(tarjeta("trofeo", "Acelerador de inicio de mes", lineaNiveles(v, d), v.instalaciones, v.cuota + 1, sobre));
    }
    const b = d.bono;
    if (b && !terminado(b.hasta)) tarjetas.push(tarjeta("fuego", "Acelerador de los mejores", lineaMejores(b), b.lleva, b.meta + 1, b.extra > 0));
    const a = d.acelerador;
    if (a && a.hasta && !terminado(ddmmIso(a.hasta))) {
      const ins = (a.instaladas || []).length;
      tarjetas.push(tarjeta("rayo", "Acelerador de fin de año", lineaPlanos(ins, ddmmIso(a.hasta)), 0, 0, ins > 0));
    }
    const fondo = el("div", "modal inc-hoy");
    fondo.id = "inc-hoy";
    const caja = el("div", "modal-caja inc-hoy-caja");
    const cerrar = () => { try { localStorage.setItem(llave, hoy); } catch (e) { /* nada */ } fondo.remove(); };
    const bt = el("button", "inv-si", "¡A vender!");
    bt.type = "button";
    bt.addEventListener("click", cerrar);
    fondo.addEventListener("click", e => { if (e.target === fondo) cerrar(); });
    caja.append(el("h3", null, "Tus incentivos de hoy"), el("p", "inc-hoy-sub", "Así vas, " + primerNombre(v.nombre) + ". Cada instalada te acerca."), ...tarjetas, bt);
    fondo.append(caja);
    // si hay una invitación abierta, espera a que se cierre
    // si hay una invitación o el aviso de cierre de mes abiertos, espera a que se cierren
    const mostrarlo = () => { if (document.getElementById("inv-modal") || document.getElementById("inc-cierre") || document.getElementById("aviso-mes") || document.body.classList.contains("aviso-espera")) { setTimeout(mostrarlo, 1500); return; } if (!document.getElementById("inc-hoy")) document.body.append(fondo); };
    setTimeout(mostrarlo, 1200);
  }
  const ddmmIso = iso => String(iso).slice(8, 10) + "." + String(iso).slice(5, 7);

  // ------------------------------------------------------------------ cierre de mes (31.12.2026)
  // Luis: "una alerta a todos los vendedores que estaban cerca de llegar a su cuota, que al ingresar a su AlcanZAAZ le
  // salga qué tan cerca están para cuota y/o aceleradores". Sale los dos últimos días del mes a quien está a 1, 2 o 3
  // instaladas de su cuota, o ya la cumplió y está a 1 o 2 de empezar a cobrar el acelerador. El último día la cuota solo
  // se mueve con lo que se instala: por eso el aviso nombra sus programadas pendientes.
  const CERCA_CUOTA = 3, CERCA_ACEL = 2, DIAS_AVISO = 2;
  const ahoraLima = () => new Date(new Date().toLocaleString("en-US", { timeZone: "America/Lima" }));
  const instTxt = n => n === 1 ? "1 instalada" : n + " instaladas";

  function estadoCierre(d) {
    const v = d.vendedor;
    if (!v || d.tipo !== "vendedor" || d.pendiente) return null;
    const hoy = ahoraLima();
    const mesHoy = hoy.toLocaleString("es-PE", { month: "long" }).toLowerCase();
    if (!String(d.mes || "").toLowerCase().startsWith(mesHoy)) return null;   // el paquete ya es del mes siguiente
    const quedan = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate() - hoy.getDate() + 1;   // incluye hoy
    if (quedan > DIAS_AVISO) return null;
    const cuotaMes = v.cuota_mes || v.cuota;
    const fCuota = cuotaMes - v.instalaciones, fAcel = v.cuota + 1 - v.instalaciones;
    const cercaCuota = fCuota >= 1 && fCuota <= CERCA_CUOTA;
    const cercaAcel = !d.esquema && fCuota <= 0 && fAcel >= 1 && fAcel <= CERCA_ACEL;
    if (!cercaCuota && !cercaAcel) return null;
    const hoyDdmm = String(hoy.getDate()).padStart(2, "0") + "." + String(hoy.getMonth() + 1).padStart(2, "0");
    const pend = (v.programadas || []).filter(x => x.pendiente);
    return { v, quedan, cuotaMes, fCuota, fAcel, cercaCuota, pend, pendHoy: pend.filter(x => x.programada === hoyDdmm).length,
      mes: String(d.mes).split(" ")[0].toLowerCase() };
  }

  // textos: lo que falta, con qué se logra y cuánto paga lo que viene; animan, no reclaman
  function textosCierre(d, e) {
    const v = e.v, cuando = e.quedan === 1 ? "Hoy" : "Mañana", hasta = e.quedan === 1 ? "hoy" : "hoy o mañana";
    const titulo = cuando + " cierra " + e.mes;
    const grande = e.cercaCuota ? "Te " + (e.fCuota === 1 ? "falta 1 instalada" : "faltan " + e.fCuota + " instaladas") + " para tu cuota"
      : "¡Ya cumpliste tu cuota! Con " + instTxt(e.fAcel) + " más empiezas a cobrar tu acelerador";
    const cuenta = e.cercaCuota ? [v.instalaciones, e.cuotaMes] : [v.instalaciones, v.cuota + 1];
    const lineas = [];
    if (e.pend.length) {
      lineas.push("Tienes " + e.pend.length + (e.pend.length === 1 ? " programada" : " programadas") + " por instalar" +
        (e.pendHoy ? " (" + e.pendHoy + " para hoy)" : "") + ". Llama a tus clientes para que estén en casa y, si alguna se cae, pide a tu supervisor reprogramarla " + hasta + "." +
        (e.cercaCuota && e.pend.length >= e.fCuota ? " Con ellas llegas a tu cuota." : ""));
    } else {
      lineas.push("Para " + e.mes + " cuentan las que se instalen " + hasta + ". Revisa con tu supervisor si alguna venta de estos días puede instalarse a tiempo.");
    }
    lineas.push(e.cercaCuota ? "Y desde la instalada " + (v.cuota + 1) + ", cada una te paga " + soles(v.unitario) + " con el acelerador de inicio de mes."
      : "Desde la instalada " + (v.cuota + 1) + ", cada una te paga " + soles(v.unitario) + "." +
        (v.cumple_fiberlux ? "" : " Para cobrarlo, 8 de cada 10 tienen que ser Fiberlux: hoy vas en " + pct(v.pct_fiberlux) + "."));
    const bd = d.bono_dia, hoyI = hoyIso();
    if (bd && bd.dias.includes(hoyI)) lineas.push("Además, hoy corre el bono diario: con " + bd.minimo + " ventas hoy ganas " + soles(bd.base) +
      ", y cuentan si se instalan hasta el " + ddmm(bd.inst_hasta) + ".");
    return { titulo, grande, cuenta, lineas };
  }

  function abrirProgramadas() {
    const p = document.querySelector(".prog-det");
    if (!p) return;
    p.open = true;
    p.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // franja fija arriba de su avance, mientras dure el cierre
  function bloqueCierre(d) {
    const e = estadoCierre(d);
    if (!e) return null;
    const t = textosCierre(d, e);
    const caja = bloque("ancha bono-top cierre-mes");
    const fila = el("div", "xp-cab");
    fila.append(el("div", "xp-titulo", t.grande), el("div", "xp-cuenta", t.cuenta[0] + " / " + t.cuenta[1]));
    caja.append(el("div", "bono-cinta", t.titulo), fila, barraXP(t.cuenta[0], t.cuenta[1], ""));
    for (const l of t.lineas) caja.append(el("div", "xp-nota", l));
    if (e.pend.length) {
      const b = el("button", "cierre-ver", "Ver mis programadas");
      b.type = "button";
      b.addEventListener("click", abrirProgramadas);
      caja.append(b);
    }
    return caja;
  }

  // ventana al entrar, una vez al día, antes de "Tus incentivos de hoy"
  function alertaCierre(d) {
    const e = estadoCierre(d);
    if (!e) return;
    const hoy = hoyIso(), llave = "inc-cierre-" + ((d.yo && d.yo.usuario) || e.v.nombre);
    try { if (localStorage.getItem(llave) === hoy) return; } catch (err) { /* sin almacenamiento: se muestra igual */ }
    const t = textosCierre(d, e);
    const fondo = el("div", "modal inc-hoy");
    fondo.id = "inc-cierre";
    const caja = el("div", "modal-caja inc-hoy-caja");
    const cerrar = () => { try { localStorage.setItem(llave, hoy); } catch (err) { /* nada */ } fondo.remove(); };
    const tj = el("div", "inc-hoy-t");
    const h = el("div", "inc-hoy-h");
    h.append(icono("trofeo"), el("b", null, t.grande));
    tj.append(h, barraXP(t.cuenta[0], t.cuenta[1], "fino"), el("p", "cierre-cuenta", e.cercaCuota ? "Llevas " + t.cuenta[0] + " de " + t.cuenta[1] : "Llevas " + t.cuenta[0] + " · la " + t.cuenta[1] + " ya te paga"));
    const notas = t.lineas.map(l => el("p", "cierre-linea", l));
    const botones = [];
    if (e.pend.length) {
      const bp = el("button", "inv-si", "Ver mis programadas");
      bp.type = "button";
      bp.addEventListener("click", () => { cerrar(); abrirProgramadas(); });
      botones.push(bp);
    }
    const bt = el("button", e.pend.length ? "cierre-luego" : "inv-si", "¡Vamos!");
    bt.type = "button";
    bt.addEventListener("click", cerrar);
    botones.push(bt);
    fondo.addEventListener("click", ev => { if (ev.target === fondo) cerrar(); });
    caja.append(el("h3", null, t.titulo), el("p", "inc-hoy-sub", primerNombre(e.v.nombre) + ", estás muy cerca."), tj, ...notas, ...botones);
    fondo.append(caja);
    const mostrarlo = () => { if (document.getElementById("inv-modal")) { setTimeout(mostrarlo, 1500); return; } if (!document.getElementById("inc-cierre")) document.body.append(fondo); };
    setTimeout(mostrarlo, 900);
  }

  return { bloqueEquipo, recordatorioVendedor, bloqueDia, bloqueCierre, alertaCierre, bloqueSemanal };
})();
