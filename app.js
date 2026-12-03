"use strict";
const app = document.getElementById("app");
const lado = document.getElementById("lado");
const soles = v => "S/ " + Math.round(v).toLocaleString("es-PE");
const pct = v => Math.round(v * 100) + "%";
const ventas = n => n === 1 ? "1 venta" : n + " ventas";
const MEDALLA = { 1: ["Oro", "oro"], 2: ["Plata", "plata"], 3: ["Bronce", "bronce"], 4: ["Base", "base"] };

function el(tag, cls, texto) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (texto !== undefined && texto !== null) e.textContent = texto;
  return e;
}

// íconos de Material Icons (Apache 2.0) como SVG en línea
const ICONOS = {
  trofeo: "M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z",
  candado: "M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6z",
  estrella: "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
  fuego: "M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z",
  escudo: "M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z",
  rayo: "M7 2v11h3v9l7-12h-4l4-8z",
  sube: "M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z",
  regalo: "M20 6h-2.18c.11-.31.18-.65.18-1 0-1.66-1.34-3-3-3-1.05 0-1.96.54-2.5 1.35l-.5.67-.5-.68C10.96 2.54 10.05 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-5-2c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zM9 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm11 15H4v-2h16v2zm0-5H4V8h5.08L7 10.83 8.62 12 11 8.76l1-1.36 1 1.36L15.38 12 17 10.83 14.92 8H20v6z",
  diana: "M12 2C6.49 2 2 6.49 2 12s4.49 10 10 10 10-4.49 10-10S17.51 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3-8c0 1.66-1.34 3-3 3s-3-1.34-3-3 1.34-3 3-3 3 1.34 3 3z",
};
function icono(nombre, cls) {
  const ns = "http://www.w3.org/2000/svg";
  const s = document.createElementNS(ns, "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("class", "ico" + (cls ? " " + cls : ""));
  s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(ns, "path");
  p.setAttribute("d", ICONOS[nombre]);
  s.append(p);
  return s;
}
function bloque(cls, titulo, ico) {
  const c = el("section", "bloque" + (cls ? " " + cls : ""));
  if (titulo) {
    const h = el("h2");
    if (ico) h.append(icono(ico));
    h.append(document.createTextNode(titulo));
    c.append(h);
  }
  return c;
}

// ------------------------------------------------------------------------------------- ingreso y datos cifrados
function b64(s) { return Uint8Array.from(atob(s), c => c.charCodeAt(0)); }
function aB64(u8) { return btoa(String.fromCharCode(...u8)); }
const GUARDADO = "alcanzaaz_sesion";
function leerSesion() { try { return JSON.parse(localStorage.getItem(GUARDADO)); } catch (e) { return null; } }
function guardarSesion(s) { try { localStorage.setItem(GUARDADO, JSON.stringify(s)); } catch (e) { /* sin almacenamiento: se pide cada vez */ } }
function salir() { try { localStorage.removeItem(GUARDADO); } catch (e) { /* nada que borrar */ } lado.replaceChildren(); document.getElementById("salir").hidden = true; login(); }

// la llave sale del usuario y la clave; el archivo se llama con su SHA-256 (igual que el script que publica)
async function llaveDe(usuario, clave) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(clave.toUpperCase()), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", iterations: 310000,
    salt: new TextEncoder().encode("alcanzaaz:" + usuario.toLowerCase()) }, base, 256);
  return new Uint8Array(bits);
}

async function abrir(llave) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", llave));
  const id = Array.from(hash, b => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
  const r = await fetch("data/" + id + ".json", { cache: "no-store" });
  if (!r.ok) return null;
  const sobre = await r.json();
  const k = await crypto.subtle.importKey("raw", llave, "AES-GCM", false, ["decrypt"]);
  const plano = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(sobre.n) }, k, b64(sobre.c));
  return JSON.parse(new TextDecoder().decode(plano));
}

function login(error) {
  const f = el("form", "login");
  const t = el("div", "login-titulo");
  t.append(icono("trofeo"), el("span", null, "Entra a tu partida"));
  f.append(t, el("div", "login-sub", "Tu usuario es tu DNI. La clave te la da tu supervisor."));
  const u = el("input"); u.name = "u"; u.placeholder = "DNI o usuario"; u.autocomplete = "username"; u.required = true;
  const c = el("input"); c.name = "c"; c.type = "password"; c.placeholder = "Clave"; c.autocomplete = "current-password"; c.required = true;
  const b = el("button", null, "Jugar"); b.type = "submit";
  f.append(u, c, b);
  if (error) f.append(el("div", "error", error));
  f.addEventListener("submit", async ev => {
    ev.preventDefault();
    b.disabled = true; b.textContent = "Entrando…";
    try {
      const llave = await llaveDe(u.value.trim().replace(/\s+/g, ""), c.value.trim());
      const d = await abrir(llave);
      if (!d) return login("Usuario o clave incorrectos. Revisa con tu supervisor.");
      guardarSesion({ k: aB64(llave) });
      mostrar(d);
    } catch (e) {
      login("No pudimos abrir tu partida. Intenta otra vez.");
    }
  });
  app.replaceChildren(f);
}

async function cargar() {
  const s = leerSesion();
  if (!s || !s.k) return login();
  try {
    const d = await abrir(b64(s.k));
    if (!d) return salir();
    mostrar(d);
  } catch (e) {
    salir();
  }
}

// ------------------------------------------------------------------------------------- piezas comunes
function barraXP(valor, total, cls) {
  const b = el("div", "xp" + (cls ? " " + cls : ""));
  const i = el("i");
  i.style.setProperty("--p", Math.min(1, total ? valor / total : 0));
  b.append(i);
  return b;
}

function medalla(n, grande) {
  const [nombre, cls] = MEDALLA[n];
  const m = el("div", "medalla " + cls + (grande ? " grande" : ""));
  m.append(icono("trofeo"), el("b", null, String(n)));
  m.title = "Nivel " + n + " · " + nombre;
  return m;
}

function racha(serie) {
  // días seguidos con al menos una instalación, contando hacia atrás desde el último día; un domingo sin venta no corta
  let n = 0;
  for (let i = serie.length - 1; i >= 0; i--) {
    if (serie[i].n > 0) n++;
    else if (!serie[i].dom) break;
  }
  return n;
}

function logros(v) {
  const r = racha(v.serie);
  return [
    ["fuego", "Racha de 3 días", r >= 3, r + (r === 1 ? " día seguido" : " días seguidos") + " vendiendo"],
    ["rayo", "Semana de 5", v.sem_act >= 5, v.sem_act + " de 5 esta semana"],
    ["escudo", "Fibra pura", v.instalaciones > 0 && v.cumple_fiberlux, pct(v.pct_fiberlux) + " Fiberlux"],
    ["trofeo", "Cuota cumplida", v.instalaciones >= v.cuota, v.instalaciones + " de " + v.cuota],
    ["estrella", "Plan estrella", v.plan99 > 0, ventas(v.plan99) + " del plan de S/ 99"],
    ["sube", "Mejor que la semana pasada", v.sem_act > v.sem_ant, v.sem_act + " vs " + v.sem_ant],
  ];
}

// ------------------------------------------------------------------------------------- vista del vendedor
function vistaVendedor(d) {
  const v = d.vendedor, R = d.reglas;
  const [nombreMedalla] = MEDALLA[v.nivel];
  const nodos = [];

  // ficha del jugador
  const jug = bloque("jugador ancha");
  const quien = el("div", "quien");
  quien.append(el("div", "hola", "Hola, " + v.nombre), el("div", "sub", "Equipo de " + v.supervisor + " · " + d.mes));
  const nivel = el("div", "nivel-ficha");
  const tn = el("div");
  tn.append(el("b", null, "Nivel " + v.nivel + " · " + nombreMedalla), el("span", null, soles(v.unitario) + " por cada venta sobre tu cuota"));
  nivel.append(medalla(v.nivel, true), tn);
  jug.append(quien, nivel);
  nodos.push(jug);
  if (d.pendiente) nodos.push(el("div", "aviso ancha", "Tu avance de " + d.mes.toLowerCase() + " se carga apenas llegue el primer reporte de instalaciones. Tu cuota y tu nivel ya están listos."));

  // barra de experiencia hacia la cuota
  const xp = bloque("ancha xp-bloque");
  const fila = el("div", "xp-cab");
  const activo = v.instalaciones > v.cuota;
  fila.append(el("div", "xp-titulo", activo ? "¡Bono activo!" : v.faltan > 0 ? "¡" + v.faltan + " más y desbloqueas tu pago!" : "¡Cuota cumplida! La próxima ya paga"),
    el("div", "xp-cuenta", v.instalaciones + " / " + v.cuota));
  xp.append(fila, barraXP(v.instalaciones, v.cuota, activo ? "lleno" : ""));
  xp.append(el("div", "xp-nota", activo ? "Cada venta te está pagando " + soles(v.unitario) + ". Llevas " + soles(v.ganado_total) + "."
    : "Desde la venta número " + (v.cuota + 1) + ", cada una te paga " + soles(v.unitario) + "."));
  const stats = el("div", "stats");
  for (const [n, t] of [[v.instalaciones, "instalaciones"], [soles(v.ganado_total), "ganado"], [v.escenarios[0].cierre, "cierras a tu ritmo"]]) {
    const s = el("div"); s.append(el("b", null, String(n)), el("span", null, t)); stats.append(s);
  }
  xp.append(stats);
  nodos.push(xp);

  // premios en juego
  const pr = bloque("premios", "Premios en juego", "regalo");
  const cierre = v.escenarios[0].cierre, base = Math.max(cierre, v.cuota);
  const semanas = Math.max(1, Math.round(d.dias_restantes / 6));
  const cofres = el("div", "cofres");
  [base + 2, base + 5, base + 10].forEach((c, i) => {
    const abierto = v.instalaciones >= c;
    const cf = el("div", "cofre" + (abierto ? " abierto" : "") + (i === 2 ? " mayor" : ""));
    cf.append(icono(abierto ? "estrella" : "candado"), el("b", null, soles((c - v.cuota) * v.unitario)), el("span", null, "si cierras en " + c),
      el("small", null, abierto ? "¡ganado!" : d.dias_restantes ? "+" + ventas(Math.ceil((c - cierre) / semanas)) + " por semana" : ""));
    cofres.append(cf);
  });
  pr.append(cofres, el("div", "nota", "A tu ritmo (" + v.ritmo.toFixed(1).replace(".", ",") + " por día de venta) cierras en " + cierre +
    (cierre > v.cuota ? " y cobras " + soles(v.escenarios[0].ganas) + "." : ": te faltarían " + (v.cuota + 1 - cierre) + " para empezar a ganar.")));
  nodos.push(pr);

  // misiones
  const mi = bloque("misiones", "Misiones", "diana");
  const objetivo = v.sem_act + v.meta_semana;
  const m1 = el("div", "mision");
  m1.append(el("div", "mision-cab", "Esta semana"), el("div", "mision-num", v.sem_act + " / " + Math.max(objetivo, v.sem_act)),
    barraXP(v.sem_act, Math.max(1, objetivo)), el("div", "mision-txt", v.faltan === 0 ? "Ya pasaste tu cuota: cada venta suma." :
      v.meta_semana ? "Te " + (v.meta_semana === 1 ? "falta 1" : "faltan " + v.meta_semana) + " hasta el sábado para ir en línea con tu cuota." : "¡Misión de la semana cumplida!"));
  const m2 = el("div", "mision");
  m2.append(el("div", "mision-cab", "Cada día de venta"), el("div", "mision-num", v.faltan ? v.por_dia.toFixed(1).replace(".", ",") : "Listo"),
    el("div", "mision-txt", v.faltan ? "instalaciones por día para llegar a tu cuota. Quedan " + d.dias_restantes + " días de venta." : "Tu cuota ya está cumplida."));
  const mg = el("div", "misiones-grid");
  mg.append(m1, m2);
  mi.append(mg);
  nodos.push(mi);

  // logros
  const lo = bloque("ancha logros-bloque", "Logros", "estrella");
  const lista = logros(v);
  lo.append(el("div", "nota", lista.filter(x => x[2]).length + " de " + lista.length + " desbloqueados"));
  const gr = el("div", "logros");
  for (const [ico, nombre, ok, detalle] of lista) {
    const g = el("div", "logro" + (ok ? " ok" : ""));
    g.append(icono(ok ? ico : "candado"), el("b", null, nombre), el("span", null, detalle));
    gr.append(g);
  }
  lo.append(gr);
  nodos.push(lo);

  // historial de 14 días
  const hi = bloque("historial", "Tus últimos 14 días" + (d.pendiente ? " (hasta el " + d.fin_serie + ")" : ""), "sube");
  const max = Math.max(1, ...v.serie.map(x => x.n));
  const graf = el("div", "barras");
  for (const x of v.serie) {
    const col = el("div", "col" + (x.dom ? " dom" : "") + (x.n ? " con" : ""));
    const b = el("i"); b.style.setProperty("--h", x.n / max);
    col.append(el("small", null, x.n ? String(x.n) : ""), b, el("span", null, x.d));
    graf.append(col);
  }
  const dif = v.sem_act - v.sem_ant;
  hi.append(graf, el("div", "comparacion " + (dif >= 0 ? "bien" : "baja"), "Esta semana " + v.sem_act + ", la pasada " + v.sem_ant + " a la misma altura: " +
    (dif > 0 ? "vas +" + dif + ". ¡Sigue así!" : dif === 0 ? "vas igual. Una más y la superas." : "vas " + dif + ". Todavía puedes recuperarla.")));
  nodos.push(hi);

  // regla del 80%
  const re = bloque("regla" + (v.instalaciones && !v.cumple_fiberlux ? " peligro" : ""), "Regla del juego: " + pct(R.min_fiberlux) + " Fiberlux", "escudo");
  let txt;
  if (!v.instalaciones) txt = "Para cobrar el acelerador, al menos " + pct(R.min_fiberlux) + " de tu venta del mes tiene que ser Fiberlux.";
  else if (v.cumple_fiberlux) txt = "Vas con " + pct(v.pct_fiberlux) + " Fiberlux: tu pago está protegido.";
  else txt = "Vas con " + pct(v.pct_fiberlux) + " Fiberlux. " + (v.ganado_total ? "Si no llegas al " + pct(R.min_fiberlux) + ", pierdes tus " + soles(v.ganado_total) + ". " : "") +
    (v.faltan_fiberlux === 1 ? "Tu próxima venta tiene que ser Fiberlux." : "Tus próximas " + v.faltan_fiberlux + " ventas tienen que ser Fiberlux.");
  const medidor = el("div", "medidor");
  const relleno = el("i"); relleno.style.setProperty("--p", v.pct_fiberlux);
  const marca = el("u"); marca.style.left = R.min_fiberlux * 100 + "%";
  medidor.append(relleno, marca);
  re.append(el("div", "regla-txt", txt), medidor,
    el("div", "nota", "Bonus: cada plan de S/ 99 te suma " + soles(R.extra_plan99) + ". Llevas " + ventas(v.plan99) + " (" + soles(v.ganado_plan99) + ")."));
  nodos.push(re);

  nodos.push(pie(d));
  app.replaceChildren(...nodos);
}

function pie(d) {
  const f = document.createDocumentFragment();
  for (const t of d.avisos) f.append(el("div", "info ancha", t));
  f.append(el("div", "pie ancha", d.pendiente ? "Aún sin instalaciones del mes cargadas." : "Instalaciones por fecha de instalación, actualizado al " + d.actualizado + "."));
  return f;
}

// ------------------------------------------------------------------------------------- vista del supervisor y gerencia
function vistaEquipo(d) {
  const nodos = [];
  const cab = bloque("jugador ancha");
  const quien = el("div", "quien");
  quien.append(el("div", "hola", d.nombre), el("div", "sub", d.mes + " · " + d.vendedores.length + " vendedores"));
  cab.append(quien);
  nodos.push(cab);
  if (d.pendiente) nodos.push(el("div", "aviso ancha", "El avance de " + d.mes.toLowerCase() + " se carga apenas llegue el primer reporte de instalaciones."));
  const t = d.total, dif = t.sem_act - t.sem_ant;
  const xp = bloque("ancha xp-bloque");
  const fila = el("div", "xp-cab");
  fila.append(el("div", "xp-titulo", "Avance del equipo"), el("div", "xp-cuenta", t.instalaciones + " / " + t.cuota));
  xp.append(fila, barraXP(t.instalaciones, t.cuota));
  const stats = el("div", "stats");
  for (const [n, txt] of [[t.ganando + " / " + d.vendedores.length, "ya cobran acelerador"], [t.cumplen_fiberlux + " / " + d.vendedores.length, "cumplen " + pct(d.reglas.min_fiberlux) + " Fiberlux"],
                          [(dif >= 0 ? "+" : "") + dif, "esta semana vs la pasada"]]) {
    const s = el("div"); s.append(el("b", null, String(n)), el("span", null, txt)); stats.append(s);
  }
  xp.append(stats);
  nodos.push(xp);

  const tb = bloque("ancha tabla", "Tabla de posiciones", "trofeo");
  const lista = el("div", "posiciones");
  d.vendedores.forEach((v, i) => {
    const f = el("div", "posicion");
    const ds = v.sem_act - v.sem_ant;
    const nombre = el("div", "pos-nombre");
    nombre.append(el("b", null, v.nombre), barraXP(v.instalaciones, v.cuota, v.instalaciones > v.cuota ? "lleno fino" : "fino"));
    f.append(el("div", "pos-n", String(i + 1)), medalla(v.nivel), nombre,
      el("div", "pos-dato", v.instalaciones + "/" + v.cuota),
      el("div", "pos-dato " + (v.faltan ? "" : "ok"), v.faltan ? "faltan " + v.faltan : "ganando"),
      el("div", "pos-dato " + (ds >= 0 ? "ok" : "mal"), (ds > 0 ? "+" : "") + ds + " sem."),
      el("div", "pos-dato " + (v.instalaciones ? (v.cumple_fiberlux ? "ok" : "mal") : ""), pct(v.pct_fiberlux) + " Fx"),
      el("div", "pos-plata", soles(v.ganado_total)));
    lista.append(f);
  });
  tb.append(lista);
  nodos.push(tb);
  nodos.push(pie(d));
  app.replaceChildren(...nodos);
}

// ------------------------------------------------------------------------------------- oferta y niveles
function mostrar(d) {
  if (d.tipo === "vendedor") vistaVendedor(d); else vistaEquipo(d);
  const nivel = d.tipo === "vendedor" ? d.vendedor.nivel : null;
  // en el celular: dos botones que abren la oferta y los niveles; en la computadora van en la columna derecha
  const botones = el("div", "botones-info ancha");
  for (const [txt, fn] of [["Power-up del mes", () => panelOferta(d)], ["Tabla de niveles", () => panelNiveles(d, nivel)]]) {
    const b = el("button", "late", txt);
    b.addEventListener("click", () => abrirModal(fn()));
    botones.append(b);
  }
  app.insertBefore(botones, app.children[1] || null);
  lado.replaceChildren(panelOferta(d), panelNiveles(d, nivel));
  const s = document.getElementById("salir");
  s.hidden = false;
  s.onclick = salir;
}

function panelOferta(d) {
  const o = d.oferta, c = bloque("panel", "Power-up del mes", "rayo");
  c.append(el("div", "panel-titulo", o.titulo), el("div", "etiqueta late", "Vence: " + o.vigencia.toLowerCase().replace("hasta el ", "")));
  const t = el("table", "mini"), cab = el("tr");
  for (const h of ["Plan", "Precio", "Con 50%", "Meses"]) cab.append(el("th", null, h));
  t.append(cab);
  for (const [plan, fp, pp, meses, bono] of o.planes) {
    const f = el("tr"), celda = el("td");
    celda.append(el("span", null, plan));
    if (bono) celda.append(el("small", null, bono));
    f.append(celda, el("td", null, "S/ " + Number(fp).toFixed(1)), el("td", "fuerte", "S/ " + Number(pp).toFixed(1)), el("td", null, String(meses)));
    t.append(f);
  }
  c.append(t, el("div", "nota", o.vigencia + ". Siempre dile al cliente la fecha de fin."), el("div", "cupon", "Cupón: " + o.cupon));
  return c;
}

function panelNiveles(d, nivel) {
  const c = bloque("panel", "Tabla de niveles", "trofeo");
  for (const n of d.niveles) {
    const f = el("div", "nivel" + (n.nivel === nivel ? " tuyo late" : ""));
    const rango = n.desde && n.hasta ? n.desde + " a " + n.hasta : n.desde ? n.desde + " o más" : "hasta " + n.hasta;
    const izq = el("div", "nivel-izq");
    const txt = el("div");
    txt.append(el("b", null, "Nivel " + n.nivel + " · " + MEDALLA[n.nivel][0]), el("span", null, "cuota de " + rango + (n.nivel === nivel ? " · tú estás aquí" : "")));
    izq.append(medalla(n.nivel), txt);
    f.append(izq, el("div", "monto", soles(n.unitario)));
    c.append(f);
  }
  c.append(el("div", "nota", "Pago por cada venta sobre tu cuota. Bonus: " + soles(d.reglas.extra_plan99) + " por cada plan de S/ 99. Se cobra si al menos " +
    pct(d.reglas.min_fiberlux) + " de tu venta del mes es Fiberlux."));
  return c;
}

function abrirModal(contenido) {
  const fondo = el("div", "modal");
  const caja = el("div", "modal-caja");
  const cerrar = el("button", "cerrar", "Cerrar");
  const fin = () => { fondo.remove(); document.removeEventListener("keydown", tecla); };
  const tecla = ev => { if (ev.key === "Escape") fin(); };
  cerrar.addEventListener("click", fin);
  fondo.addEventListener("click", ev => { if (ev.target === fondo) fin(); });
  document.addEventListener("keydown", tecla);
  caja.append(contenido, cerrar);
  fondo.append(caja);
  document.body.append(fondo);
  cerrar.focus();
}

cargar();
