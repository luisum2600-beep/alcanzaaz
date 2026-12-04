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
  chat: "M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z",
  recibo: "M18 17H6v-2h12v2zm0-4H6v-2h12v2zm0-4H6V7h12v2zM3 22l1.5-1.5L6 22l1.5-1.5L9 22l1.5-1.5L12 22l1.5-1.5L15 22l1.5-1.5L18 22l1.5-1.5L21 22V2l-1.5 1.5L18 2l-1.5 1.5L15 2l-1.5 1.5L12 2l-1.5 1.5L9 2 7.5 3.5 6 2 4.5 3.5 3 2v20z",
  personas: "M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z",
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
function salir() { try { localStorage.removeItem(GUARDADO); } catch (e) { /* nada que borrar */ } lado.replaceChildren(); document.getElementById("salir").hidden = true; llaveActual = null; document.body.classList.remove("en-tablero"); const bt = document.getElementById("btn-tablero"); if (bt) bt.remove(); const ac = document.getElementById("actualizado"); if (ac) ac.remove(); const bz = document.getElementById("buzon-btn"); if (bz) bz.remove(); panelCache = null; login(); }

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
  document.body.classList.add("en-login");
  const portada = el("section", "entrada");

  const hero = el("div", "entrada-hero");
  const h1 = el("h1", "entrada-titulo");
  h1.append(document.createTextNode("Cada venta te acerca a "), el("span", null, "tu premio"), document.createTextNode("."));
  hero.append(h1, el("p", "entrada-texto", "Mira tu avance del mes, cuánto te falta para tu cuota y cuánto vas ganando con el acelerador."));
  const meds = el("div", "entrada-medallas");
  for (const n of [1, 2, 3, 4]) {
    const m = el("div", "entrada-medalla");
    m.append(medalla(n, true), el("span", null, MEDALLA[n][0]));
    meds.append(m);
  }
  hero.append(meds);

  const f = el("form", "login");
  const t = el("div", "login-titulo");
  t.append(icono("trofeo"), el("span", null, "Entra a tu partida"));
  f.append(t, el("div", "login-sub", "Tu usuario y tu clave son tu DNI."));
  const lu = el("label", "campo"), lc = el("label", "campo");
  const u = el("input"); u.name = "u"; u.placeholder = "Tu DNI"; u.autocomplete = "username"; u.required = true; u.autocapitalize = "none"; u.spellcheck = false;
  const c = el("input"); c.name = "c"; c.type = "password"; c.placeholder = "Tu DNI"; c.autocomplete = "current-password"; c.required = true; c.autocapitalize = "characters";
  const ver = el("button", "ver", "Ver"); ver.type = "button";
  ver.addEventListener("click", () => { const oculto = c.type === "password"; c.type = oculto ? "text" : "password"; ver.textContent = oculto ? "Ocultar" : "Ver"; });
  const caja = el("div", "clave-caja"); caja.append(c, ver);
  lu.append(el("span", null, "Usuario"), u);
  lc.append(el("span", null, "Clave"), caja);
  const b = el("button", "jugar", "Jugar"); b.type = "submit";
  f.append(lu, lc, b);
  if (error) f.append(el("div", "error", error));
  f.append(el("div", "login-pie", "¿Problemas para entrar? Avísale a tu supervisor."));
  f.addEventListener("submit", async ev => {
    ev.preventDefault();
    b.disabled = true; b.textContent = "Entrando…";
    try {
      // el DNI vale con o sin ceros a la izquierda (el script publica el número sin ceros)
      const usuario = u.value.trim().replace(/\s+/g, "").replace(/^0+(?=\d)/, "");
      const clave = c.value.trim().replace(/\s+/g, "");
      const llave = await llaveDe(usuario, /^\d+$/.test(clave) ? clave.replace(/^0+(?=\d)/, "") : clave);
      const d = await abrir(llave);
      if (!d) return login("Usuario o clave incorrectos. Revisa con tu supervisor.");
      guardarSesion({ k: aB64(llave) });
      llaveActual = llave;
      mostrar(d);
    } catch (e) {
      login("No pudimos abrir tu partida. Intenta otra vez.");
    }
  });
  portada.append(hero, f);
  app.replaceChildren(portada);
  u.focus();
}

async function cargar() {
  const s = leerSesion();
  if (!s || !s.k) return login();
  try {
    llaveActual = b64(s.k);
    const d = await abrir(llaveActual);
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
    ["escudo", "Fiberlux", v.instalaciones > 0 && v.cumple_fiberlux, pct(v.pct_fiberlux) + " Fiberlux"],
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
  tn.append(el("b", null, nombreNivel(d.canal, v.nivel)), el("span", null, soles(v.unitario) + " por cada venta sobre tu cuota"));
  nivel.append(medalla(v.nivel, true), tn);
  if (d.dia_corte && v.hoy !== undefined) {
    const dif = v.hoy - v.ayer_hora;
    const lh = el("div", "hoy-linea " + (dif > 0 ? "ok" : dif < 0 ? "mal" : ""));
    lh.append(el("b", null, "El " + d.dia_corte + " hasta las " + d.hora_corte + ": " + v.hoy + (v.hoy === 1 ? " instalación" : " instalaciones")),
      document.createTextNode(" · el " + d.dia_ayer + " a esa hora: " + v.ayer_hora));
    quien.append(lh);
  }
  jug.append(quien, proximoNivel(d, v), nivel);
  nodos.push(jug);
  if (d.pendiente) nodos.push(el("div", "aviso ancha", "Tu avance de " + d.mes.toLowerCase() + " se carga apenas llegue el primer reporte de instalaciones. Tu cuota y tu nivel ya están listos."));

  // barra de experiencia hacia la cuota
  const xp = bloque("ancha xp-bloque");
  const fila = el("div", "xp-cab");
  const activo = v.instalaciones > v.cuota;
  fila.append(el("div", "xp-titulo", activo ? "¡Bono activo!" : v.faltan > 0 ? "¡" + v.faltan + " más y desbloqueas tu acelerador!" : "¡Cuota cumplida! La próxima ya paga"),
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
  const hechasSemana = v.sem_mes !== undefined ? v.sem_mes : v.sem_act;
  const objetivo = hechasSemana + (v.meta_semana || 0);
  const m1 = el("div", "mision");
  m1.append(el("div", "mision-cab", "Esta semana"), el("div", "mision-num", hechasSemana + " / " + Math.max(objetivo, hechasSemana)),
    barraXP(hechasSemana, Math.max(1, objetivo)), el("div", "mision-txt", v.faltan === 0 ? "Ya pasaste tu cuota: cada venta suma." :
      v.meta_semana ? "Te " + (v.meta_semana === 1 ? "falta 1" : "faltan " + v.meta_semana) + " hasta el sábado para ir en línea con tu cuota." : "¡Misión de la semana cumplida!"));
  const m2 = el("div", "mision");
  const quedan = v.dias_restantes !== undefined ? v.dias_restantes : d.dias_restantes;
  m2.append(el("div", "mision-cab", "Para llegar a tu cuota"),
    el("div", "mision-num", v.faltan ? (v.por_semana || 0) + " por semana" : "¡Lograda!"),
    el("div", "mision-txt", v.faltan ? "Te " + (v.faltan === 1 ? "falta 1" : "faltan " + v.faltan) + " y " + (quedan === 1 ? "queda 1 día" : "quedan " + quedan + " días") + " de venta en el mes."
      : "Cada venta más te paga " + soles(v.unitario) + "."));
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
    el("div", "nota", "Bonus: cada plan de S/ 99 sobre tu cuota te suma " + soles(R.extra_plan99) + " más. Llevas " + ventas(v.plan99_extra || 0) + " (" + soles(v.ganado_plan99) + ")."));
  nodos.push(re);
  nodos.push(bloqueVentas(d, v));

  nodos.push(pie(d));
  app.replaceChildren(...nodos);
}

function pie(d) {
  const f = document.createDocumentFragment();
  for (const t of d.avisos) f.append(el("div", "info ancha", t));
  f.append(el("div", "pie ancha", d.pendiente ? "Aún sin instalaciones del mes cargadas." : "Instalaciones por fecha de instalación, actualizado al " + (d.ultima_instalacion || d.actualizado) + "."));
  return f;
}

// ------------------------------------------------------------------------------------- vista del supervisor y gerencia
function anillo(hechas, total) {
  const ns = "http://www.w3.org/2000/svg", r = 52, largo = 2 * Math.PI * r;
  const p = total ? Math.min(1, hechas / total) : 0;
  const caja = el("div", "anillo");
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 120 120");
  svg.setAttribute("aria-hidden", "true");
  for (const [cls, dash] of [["fondo", largo], ["valor", largo * p]]) {
    const c = document.createElementNS(ns, "circle");
    c.setAttribute("cx", "60"); c.setAttribute("cy", "60"); c.setAttribute("r", String(r));
    c.setAttribute("class", cls); c.setAttribute("stroke-dasharray", dash + " " + largo);
    svg.append(c);
  }
  const centro = el("div", "anillo-centro");
  centro.append(el("b", null, pct(p)), el("span", null, hechas + " de " + total));
  caja.append(svg, centro);
  return caja;
}

function iniciales(nombre) {
  return nombre.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join("").toUpperCase();
}

function chip(texto, cls) { return el("span", "chip " + (cls || ""), texto); }

function chipSemana(act, ant) {
  const ds = act - ant;
  return chip("Semana " + act + (ds ? " (" + (ds > 0 ? "+" : "") + ds + ")" : ""), ds > 0 ? "bien" : ds < 0 ? "mal" : "");
}

function mezclaNiveles(vendedores) {
  const caja = el("div", "mezcla");
  const soloVert = vendedores.length && vendedores.every(esVert);
  const lista = soloVert ? vendedores : vendedores.filter(v => !esVert(v));
  for (const n of soloVert ? [1, 2] : [1, 2, 3, 4]) {
    const k = lista.filter(v => v.nivel === n).length;
    const m = el("div", "mezcla-item");
    const t = el("div");
    t.append(el("b", null, String(k)), el("span", null, soloVert ? "Grupo " + n : MEDALLA[n][0]));
    m.append(medalla(n), t);
    caja.append(m);
  }
  return caja;
}

function resumenEquipo(d) {
  const t = d.total, n = d.vendedores.length, dif = t.sem_act - t.sem_ant;
  const ganado = d.vendedores.reduce((a, v) => a + v.ganado_total, 0);
  const b = bloque("ancha xp-bloque resumen-equipo");
  const izq = el("div", "resumen-anillo");
  const txt = el("div");
  txt.append(el("div", "xp-titulo", "Avance del equipo"), el("div", "xp-nota", "Instalaciones del mes frente a la cuota de " + t.cuota + "."));
  izq.append(anillo(t.instalaciones, t.cuota), txt);
  const kpis = el("div", "kpis");
  const lista = [
    ["trofeo", t.ganando + " de " + n, "ya cobran acelerador"],
    ["escudo", d.pendiente ? "—" : t.cumplen_fiberlux + " de " + n, "cumplen el " + pct(d.reglas.min_fiberlux) + " Fiberlux"],
    d.pendiente ? ["diana", String(t.cuota), "instalaciones de cuota en el mes"] : ["sube", (dif > 0 ? "+" : "") + dif, "esta semana vs la pasada"],
    ["regalo", soles(ganado), "acelerador ganado"],
  ];
  if (d.dia_corte && t.hoy !== undefined) {
    const dif = t.hoy - t.ayer_hora;
    lista.unshift(["rayo", t.hoy + " (" + (dif >= 0 ? "+" : "") + dif + ")", "el " + d.dia_corte + " hasta las " + d.hora_corte + " · el " + d.dia_ayer + " a esa hora: " + t.ayer_hora]);
  }
  for (const [ico, num, lbl] of lista) {
    const k = el("div", "kpi");
    const ic = el("div", "kpi-ico");
    ic.append(icono(ico));
    const tx = el("div");
    tx.append(el("b", null, num), el("span", null, lbl));
    k.append(ic, tx);
    kpis.append(k);
  }
  b.append(izq, kpis);
  return b;
}

function filaJugador(v, i, d, conSup) {
  const top = v.instalaciones && i < 3;
  const f = el("div", "jugador-fila" + (top ? " podio p" + (i + 1) : ""));
  f.append(el("div", "rank", v.instalaciones ? String(i + 1) : "·"));
  const quien = el("div", "quien-fila");
  const tx = el("div");
  tx.append(el("b", null, v.nombre),
    el("small", null, (conSup ? v.supervisor + " · " : "") + (esVert(v) ? "Grupo " : "Nivel ") + v.nivel + " · " + soles(v.unitario) + " por venta"));
  quien.append(el("div", "avatar " + MEDALLA[v.nivel][1], iniciales(v.nombre)), tx);
  const prog = el("div", "progreso");
  const cab = el("div", "progreso-cab");
  cab.append(el("b", null, v.instalaciones + " / " + v.cuota), el("span", null, v.faltan ? "le faltan " + v.faltan : "cuota cumplida"));
  prog.append(cab, barraXP(v.instalaciones, v.cuota, v.instalaciones >= v.cuota ? "lleno fino" : "fino"));
  const datos = el("div", "datos");
  if (!d.pendiente) datos.append(chipSemana(v.sem_act, v.sem_ant));
  datos.append(v.instalaciones ? chip("Fiberlux " + pct(v.pct_fiberlux), v.cumple_fiberlux ? "bien" : "mal") : chip("Fiberlux —"));
  if (v.plan99) datos.append(chip("S/ 99: " + v.plan99, "oro"));
  f.append(quien, prog, datos, el("div", "monto-fila", soles(v.ganado_total)));
  return f;
}

// tarjetas de jefes o supervisores: avance hacia la cuota, quiénes cobran, Fiberlux y semana; al hacer clic se baja un nivel
function tarjetasGrupo(d, lista, nombreDe, subDe, verTxt, alElegir) {
  const g = el("div", "sup-grid");
  lista.forEach((s, i) => {
    const c = el("button", "sup-card");
    c.type = "button";
    const cab = el("div", "sup-cab");
    const tx = el("div");
    tx.append(el("b", null, nombreDe(s)), el("small", null, subDe(s)));
    cab.append(el("div", "rank", s.instalaciones ? String(i + 1) : "·"), tx, el("div", "monto-fila", soles(s.ganado)));
    const prog = el("div", "progreso");
    const pc = el("div", "progreso-cab");
    pc.append(el("b", null, s.instalaciones + " / " + s.cuota), el("span", null, pct(s.cuota ? s.instalaciones / s.cuota : 0) + " de la cuota"));
    prog.append(pc, barraXP(s.instalaciones, s.cuota, "fino"));
    const datos = el("div", "datos");
    datos.append(chip(s.ganando + " de " + s.vendedores + " cobran", s.ganando ? "bien" : ""),
      chip("Fiberlux " + (d.pendiente ? "—" : s.cumplen_fiberlux + " de " + s.vendedores)));
    if (!d.pendiente) datos.append(chipSemana(s.sem_act, s.sem_ant));
    c.append(cab, prog, datos, el("div", "sup-ver", verTxt));
    c.addEventListener("click", () => alElegir(nombreDe(s)));
    g.append(c);
  });
  return g;
}

function vistaEquipo(d) {
  const nodos = [];
  const cab = bloque("jugador ancha equipo-cab");
  const quien = el("div", "quien");
  const sub = d.mes + " · " + (d.supervisores && d.supervisores.length ? d.supervisores.length + " supervisores · " : "") + d.vendedores.length + " vendedores";
  quien.append(el("div", "hola", d.nombre), el("div", "sub", sub));
  cab.append(quien, mezclaNiveles(d.vendedores));
  nodos.push(cab);
  if (d.pendiente) {
    nodos.push(el("div", "aviso ancha", "El avance de " + d.mes.toLowerCase() + " se carga apenas llegue el primer reporte de instalaciones. Las cuotas y los niveles ya están listos."));
  }
  nodos.push(resumenEquipo(d));

  const tb = bloque("ancha tabla", "Tabla de posiciones", "trofeo");
  const h2 = tb.querySelector("h2");
  const caja = el("div", "posiciones");
  if (d.supervisores && d.supervisores.length) {
    // gerencia baja de jefe a supervisor a vendedor y ve la adherencia y las consultas; el jefe, de supervisor a vendedor
    const conJefes = d.jefes && d.jefes.length;
    const pest = el("div", "pestanas");
    const filtroChip = el("button", "filtro-chip");
    filtroChip.type = "button";
    filtroChip.hidden = true;
    const orden = el("select", "orden-sel");
    orden.title = "Ordenar";
    for (const [k, txt] of [["avance", "Ordenar: avance"], ["instalaciones", "Ordenar: instalaciones"], ["ganado", "Ordenar: ganado"], ["nombre", "Ordenar: nombre"]]) {
      const o = el("option", null, txt); o.value = k; orden.append(o);
    }
    let actual = conJefes ? "jefe" : "supervisor", filtroActual = null;
    const pintar = (clave, filtro) => {
      actual = clave; filtroActual = filtro || null;
      orden.hidden = !(clave === "jefe" || clave === "supervisor");
      let vista;
      if (clave === "jefe") {
        vista = tarjetasGrupo(d, ordenarGrupos(d.jefes, orden.value), s => s.jefe, s => s.supervisores + " supervisores · " + s.vendedores + " vendedores",
          "Ver sus supervisores", nombre => pintar("supervisor", nombre));
      } else if (clave === "supervisor") {
        const lista = ordenarGrupos(d.supervisores.filter(s => !filtro || s.jefe === filtro), orden.value);
        vista = tarjetasGrupo(d, lista, s => s.supervisor, s => (conJefes && !filtro ? "Jefatura de " + s.jefe + " · " : "") + s.vendedores + " vendedores",
          "Ver su equipo", nombre => pintar("vendedor", nombre));
      } else if (clave === "adherencia" || clave === "consultas") {
        vista = el("div", "vacio", "Cargando…");
        const pedir = forzar => leerPanel(d, forzar).then(p => {
          if (actual !== clave) return;
          caja.replaceChildren(!p ? el("div", "vacio", "No pudimos cargar la información. Intenta en un momento.")
            : clave === "adherencia" ? vistaAdherencia(d, p, () => pedir(true)) : vistaConsultas(d, p, () => pedir(true)));
        });
        pedir(false);
      } else {
        vista = listaJugadores(d, filtro);
      }
      caja.replaceChildren(vista);
      caja.scrollTop = 0;
      for (const b of pest.children) b.classList.toggle("activa", b.dataset.k === clave);
      filtroChip.hidden = !filtro;
      filtroChip.textContent = filtro ? (clave === "supervisor" ? "Jefatura de " : "Equipo de ") + filtro + "  ✕" : "";
    };
    filtroChip.addEventListener("click", () => pintar(actual));
    orden.addEventListener("change", () => pintar(actual, filtroActual));
    const opciones = (conJefes ? [["jefe", "Por jefe"]] : []).concat([["supervisor", "Por supervisor"], ["vendedor", "Por vendedor"]])
      .concat(d.lector ? [["adherencia", "Adherencia"], ["consultas", "Consultas"]] : []);
    for (const [k, txt] of opciones) {
      const b = el("button", null, txt);
      b.type = "button";
      b.dataset.k = k;
      b.addEventListener("click", () => pintar(k));
      pest.append(b);
    }
    h2.append(filtroChip, orden, pest);
    tb.append(caja);
    pintar(actual);
  } else {
    caja.append(listaJugadores(d));
    tb.append(caja);
  }
  nodos.push(tb);
  nodos.push(pie(d));
  app.replaceChildren(...nodos);
}

// ------------------------------------------------------------------------------------- oferta y niveles
function mostrar(d, ops) {
  document.body.classList.remove("en-login");
  document.body.classList.remove("en-tablero");
  if (!(ops && ops.sinRegistro)) registrarIngreso(d);
  botonBuzon(d);
  botonTablero(d);
  if (d.tipo === "vendedor") vistaVendedor(d); else vistaEquipo(d);
  const nivel = d.tipo === "vendedor" ? d.vendedor.nivel : null;
  // en el celular: dos botones que abren la oferta y los niveles; en la computadora van en la columna derecha
  const botones = el("div", "botones-info ancha");
  const opciones = (d.oferta ? [["Power-up del mes", () => panelOferta(d)]] : []).concat([["Tabla de niveles", () => panelNiveles(d, nivel)]]);
  for (const [txt, fn] of opciones) {
    const b = el("button", "late", txt);
    b.addEventListener("click", () => abrirModal(fn()));
    botones.append(b);
  }
  app.insertBefore(botones, app.children[1] || null);
  lado.replaceChildren(...(d.oferta ? [panelOferta(d)] : []), panelNiveles(d, nivel));
  if (d.canal === "Verticales") { aMeta(app); aMeta(lado); }
  const der = document.querySelector("header .der");
  const viejo = document.getElementById("actualizado");
  if (viejo) viejo.remove();
  if (der && d.ultima_instalacion) {
    const p = el("div", "actualizado");
    p.id = "actualizado";
    p.title = "Fecha y hora de la última instalación registrada";
    p.append(el("span", null, "Actualizado al "), el("b", null, d.ultima_instalacion));
    der.prepend(p);
  }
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
    txt.append(el("b", null, nombreNivel(d.canal, n.nivel)),
      el("span", null, (d.canal === "Verticales" ? "meta de " + n.meta + " instalaciones" : "cuota de " + rango) + (n.nivel === nivel ? " · tú estás aquí" : "")));
    izq.append(medalla(n.nivel), txt);
    f.append(izq, el("div", "monto", soles(n.unitario)));
    c.append(f);
  }
  c.append(el("div", "nota", "Pago por cada venta sobre tu cuota. Bonus: " + soles(d.reglas.extra_plan99) + " por cada plan de S/ 99 sobre tu cuota. Se cobra si al menos " +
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

// ------------------------------------------------------------------------------------- próximo nivel (subida potencial)
// El nivel del mes sale de la cuota y no cambia el unitario de este mes; esto solo muestra cuánto vender para poder subir.
function proximoNivel(d, v) {
  const caja = el("div", "sube-nivel");
  if (v.nivel <= 1) {
    caja.classList.add("tope");
    caja.append(icono("estrella"), el("span", null, "Estás en el nivel más alto. ¡Defiéndelo!"));
    return caja;
  }
  const sig = (d.niveles || []).find(n => n.nivel === v.nivel - 1);
  if (!sig || !sig.desde) return caja;
  const falta = Math.max(0, sig.desde - v.instalaciones);
  const tx = el("div", "sube-txt");
  const linea = el("div");
  if (falta) {
    linea.append(el("b", null, "Próximo nivel: " + nombreCorto(d.canal, sig.nivel)), document.createTextNode(" · con " + sig.desde +
      " instalaciones este mes podrías subir de nivel. Te faltan " + falta + "."));
  } else {
    linea.append(el("b", null, "¡Ya alcanzas el nivel " + nombreCorto(d.canal, sig.nivel) + "!"), document.createTextNode(" Con " + v.instalaciones +
      " instalaciones este mes podrías subir de nivel."));
  }
  tx.append(linea, barraXP(v.instalaciones, sig.desde, falta ? "fino" : "lleno fino"));
  caja.append(medalla(sig.nivel), tx);
  return caja;
}

// ------------------------------------------------------------------------------------- detalle de ventas instaladas
const fmtSoles1 = x => (x === null || x === undefined) ? "—" : "S/ " + Number(x).toFixed(1);

function bloqueVentas(d, v) {
  const lista = v.ventas || [];
  const det = el("details", "bloque ancha ventas-det");
  const sum = el("summary");
  const tit = el("span", "ventas-tit");
  tit.append(icono("recibo"), el("span", null, "Mis ventas instaladas en " + d.mes.split(" ")[0].toLowerCase()));
  sum.append(tit, el("span", "chip " + (lista.length ? "bien" : ""), lista.length + (lista.length === 1 ? " instalación" : " instalaciones")),
    el("span", "ventas-ver", lista.length ? "Ver detalle" : "Aún sin instalaciones"));
  det.append(sum);
  if (!lista.length) {
    det.append(el("div", "nota", "Aquí verás cada instalación del mes con su fecha, hora, código, plan y precio, apenas llegue el primer reporte."));
    return det;
  }
  const caja = el("div", "ventas-caja");
  const t = el("table", "tabla-simple");
  const cab = el("tr");
  for (const [h, c] of [["Fecha", "c"], ["Hora", "c"], ["Código de venta", "c"], ["Plan", ""], ["Red", "c"], ["ARPU", "c"], ["Bono plan S/ 99", "c"]]) {
    cab.append(el("th", c || null, h));
  }
  const thead = el("thead"); thead.append(cab);
  const tbody = el("tbody");
  for (const x of lista) {
    const f = el("tr");
    f.append(el("td", "c", x.fecha), el("td", "c", x.hora || "—"), el("td", "c mono", x.codigo), el("td", null, x.plan || "—"),
      el("td", "c", x.red), el("td", "c fuerte", fmtSoles1(x.arpu)),
      el("td", "c " + (x.bono99 ? "ok" : "tenue"), x.bono99 ? "+ " + soles(d.reglas.extra_plan99) : x.plan99 ? "Dentro de tu cuota" : "—"));
    if (x.bono99) f.classList.add("plan99");
    tbody.append(f);
  }
  t.append(thead, tbody);
  const conPrecio = lista.filter(x => x.arpu !== null && x.arpu !== undefined);
  const prom = k => conPrecio.length ? conPrecio.reduce((a, x) => a + x[k], 0) / conPrecio.length : null;
  const n99 = lista.filter(x => x.bono99).length;
  const bono = el("div", "bono99");
  bono.append(el("b", null, "Plan de S/ 99 (1000 Mbps) sobre tu cuota: "), document.createTextNode(n99 + (n99 === 1 ? " venta" : " ventas") + " × " +
    soles(d.reglas.extra_plan99) + " = "), el("b", null, soles(n99 * d.reglas.extra_plan99) + " extra"));
  caja.append(bono, t, el("div", "nota", "Todo por fecha de instalación. ARPU de lista promedio: " + fmtSoles1(prom("arpu")) + "."));
  det.append(caja);
  return det;
}

// ------------------------------------------------------------------------------------- orden de la tabla de vendedores
const ORDENES = {
  nombre: v => v.nombre.toLowerCase(),
  avance: v => v.cuota ? v.instalaciones / v.cuota : 0,
  semana: v => v.sem_act,
  fiberlux: v => v.instalaciones ? v.pct_fiberlux : -1,
  ganado: v => v.ganado_total,
};

function listaJugadores(d, filtro) {
  const conSup = d.alcance && d.alcance !== "supervisor";
  let base = d.vendedores.map((v, i) => [v, i]).filter(([v]) => !filtro || v.supervisor === filtro);
  if (d.pendiente) base = [...base].sort(([a], [b]) => a.nivel - b.nivel || b.cuota - a.cuota);
  const estado = { clave: null, asc: false };
  const caja = el("div", "jugadores");
  const cab = el("div", "jugador-cab");
  const botones = [];
  const boton = (txt, clave) => {
    const b = el("button", "orden", txt);
    b.type = "button";
    b.dataset.k = clave;
    b.title = "Ordenar por " + txt.toLowerCase();
    b.addEventListener("click", () => {
      if (estado.clave === clave) estado.asc = !estado.asc; else { estado.clave = clave; estado.asc = clave === "nombre"; }
      pintar();
    });
    botones.push(b);
    return b;
  };
  const datos = el("div", "c");
  if (!d.pendiente) datos.append(boton("Semana", "semana"), document.createTextNode(" · "));
  datos.append(boton("Fiberlux", "fiberlux"));
  const ganado = el("div", "c"); ganado.append(boton("Ganado", "ganado"));
  const vend = el("div"); vend.append(boton("Vendedor", "nombre"));
  const av = el("div"); av.append(boton("Instalaciones vs cuota", "avance"));
  const rank = el("div", "rank"); rank.append(boton("#", "rank"));
  cab.append(rank, vend, av, datos, ganado);
  const filas = el("div", "jugadores-filas");
  const pintar = () => {
    let orden = base;
    if (estado.clave && estado.clave !== "rank") {
      const f = ORDENES[estado.clave];
      orden = [...base].sort(([a], [b]) => {
        const x = f(a), y = f(b);
        return (x < y ? -1 : x > y ? 1 : 0) * (estado.asc ? 1 : -1);
      });
    } else if (estado.clave === "rank" && estado.asc === true) {
      orden = [...base].reverse();
    }
    filas.replaceChildren(...orden.map(([v, i]) => filaJugador(v, d.pendiente ? base.findIndex(([w]) => w === v) : i, d, conSup)));
    for (const b of botones) {
      b.classList.toggle("activo", b.dataset.k === estado.clave);
      b.dataset.dir = b.dataset.k === estado.clave ? (estado.asc ? "▲" : "▼") : "";
    }
  };
  caja.append(cab, filas);
  pintar();
  return caja;
}

function ordenarGrupos(lista, clave) {
  const f = {
    avance: s => s.cuota ? s.instalaciones / s.cuota : 0, instalaciones: s => s.instalaciones, ganado: s => s.ganado,
    nombre: s => (s.supervisor || s.jefe || "").toLowerCase(),
  }[clave];
  if (!f) return lista;
  return [...lista].sort((a, b) => { const x = f(a), y = f(b); return clave === "nombre" ? (x < y ? -1 : x > y ? 1 : 0) : y - x; });
}

// ------------------------------------------------------------------------------------- buzón y adherencia (Supabase)
// Si Supabase no responde en 6 segundos, se abandona sin molestar: el tablero nunca depende de esto.
async function llamarBuzon(d, fn, cuerpo) {
  if (!d.buzon) return null;
  const ctl = new AbortController();
  const reloj = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(d.buzon.url + "/rest/v1/rpc/" + fn, {
      method: "POST", headers: { apikey: d.buzon.llave, "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo), signal: ctl.signal,
    });
    if (!r.ok) return null;
    const txt = await r.text();
    return txt ? JSON.parse(txt) : true;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(reloj);
  }
}

const esCelular = () => window.matchMedia("(max-width: 700px)").matches || /Mobi|Android|iPhone/i.test(navigator.userAgent);

function registrarIngreso(d) {
  if (!d.yo) return;
  llamarBuzon(d, "registrar_ingreso", { p_usuario: d.yo.usuario, p_firma: d.yo.firma, p_dispositivo: esCelular() ? "celular" : "computadora" });
}

const TEMAS = [["cuota", "Mi cuota o mi nivel"], ["pago", "Mi pago o el acelerador"], ["instalacion", "Una venta o instalación"],
               ["web", "La web AlcanZAAZ"], ["otro", "Otro tema"]];

function botonBuzon(d) {
  const viejo = document.getElementById("buzon-btn");
  if (viejo) viejo.remove();
  if (!d.yo || !d.buzon || d.lector) return;
  const b = el("button", "buzon-btn");
  b.id = "buzon-btn";
  b.type = "button";
  b.append(icono("chat"), el("span", null, "¿Tienes una duda?"));
  b.addEventListener("click", () => abrirModal(formularioBuzon(d)));
  const der = document.querySelector("header .der");
  if (der) der.prepend(b); else document.body.append(b);
}

function formularioBuzon(d) {
  const f = el("form", "buzon-form");
  const tit = el("div", "panel-titulo"); tit.textContent = "Buzón de consultas";
  f.append(tit, el("div", "nota", "Escríbenos tu duda. Llega al área comercial con tu nombre y tu equipo."));
  const temas = el("div", "temas");
  let tema = "cuota";
  for (const [k, txt] of TEMAS) {
    const b = el("button", "tema" + (k === tema ? " activo" : ""), txt);
    b.type = "button";
    b.addEventListener("click", () => { tema = k; for (const x of temas.children) x.classList.toggle("activo", x === b); });
    temas.append(b);
  }
  const txt = el("textarea");
  txt.maxLength = 1000; txt.rows = 5; txt.placeholder = "Cuéntanos tu duda…"; txt.required = true;
  const cuenta = el("div", "cuenta", "0 / 1000");
  txt.addEventListener("input", () => { cuenta.textContent = txt.value.length + " / 1000"; });
  const enviar = el("button", "jugar", "Enviar consulta"); enviar.type = "submit";
  const msj = el("div", "buzon-msj");
  f.append(temas, txt, cuenta, enviar, msj);
  f.addEventListener("submit", async ev => {
    ev.preventDefault();
    const m = txt.value.trim();
    if (m.length < 3) { msj.className = "buzon-msj mal"; msj.textContent = "Escribe un poco más para entender tu duda."; return; }
    enviar.disabled = true; enviar.textContent = "Enviando…";
    const r = await llamarBuzon(d, "enviar_consulta", { p_usuario: d.yo.usuario, p_firma: d.yo.firma, p_tema: tema, p_mensaje: m });
    enviar.disabled = false; enviar.textContent = "Enviar consulta";
    if (r === "ok") { msj.className = "buzon-msj ok"; msj.textContent = "¡Listo! Tu consulta llegó. Te responderán por tu supervisor o el área comercial."; txt.value = ""; cuenta.textContent = "0 / 1000"; }
    else if (r === "limite") { msj.className = "buzon-msj mal"; msj.textContent = "Ya enviaste 10 consultas hoy. Mañana puedes enviar más."; }
    else { msj.className = "buzon-msj mal"; msj.textContent = "No pudimos enviarla. Revisa tu conexión e intenta otra vez."; }
  });
  return f;
}

let panelCache = null;
async function leerPanel(d, forzar) {
  if (!panelCache || forzar) panelCache = await llamarBuzon(d, "leer_panel", { p_token: d.lector });
  return panelCache;
}

const fmtFecha = iso => iso ? new Date(iso).toLocaleString("es-PE", { timeZone: "America/Lima", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";

function tablaSimple(cabeceras, filas) {
  const t = el("table", "tabla-simple");
  const thead = el("thead"), tr = el("tr");
  for (const [h, c] of cabeceras) tr.append(el("th", c || null, h));
  thead.append(tr);
  const tbody = el("tbody");
  for (const f of filas) tbody.append(f);
  t.append(thead, tbody);
  return t;
}

function td(contenido, cls) {
  const c = el("td", cls || null);
  if (contenido instanceof Node) c.append(contenido); else c.textContent = String(contenido);
  return c;
}

function vistaAdherencia(d, p, alActualizar) {
  const ing = new Map((p.ingresos || []).map(x => [x.usuario, x]));
  const dir = d.directorio || [];
  const vend = dir.filter(x => x.tipo === "Vendedor"), sups = dir.filter(x => x.tipo === "Supervisor"), jefes = dir.filter(x => x.tipo === "Jefe");
  const entro = x => ing.has(x.usuario);
  const semana = x => (ing.get(x.usuario) || {}).semana > 0;
  const caja = el("div", "adherencia");
  const top = el("div", "adh-top");
  const kpis = el("div", "kpis");
  for (const [ico, num, lbl] of [["personas", vend.filter(entro).length + " de " + vend.length, "vendedores ya entraron"],
                                 ["sube", vend.filter(semana).length + " de " + vend.length, "entraron en los últimos 7 días"],
                                 ["escudo", sups.filter(entro).length + " de " + sups.length, "supervisores entraron"],
                                 ["trofeo", jefes.filter(entro).length + " de " + jefes.length, "jefes entraron"]]) {
    const k = el("div", "kpi"), ic = el("div", "kpi-ico"), tx = el("div");
    ic.append(icono(ico)); tx.append(el("b", null, num), el("span", null, lbl)); k.append(ic, tx); kpis.append(k);
  }
  const act = el("button", "orden refrescar", "Actualizar"); act.type = "button"; act.addEventListener("click", alActualizar);
  top.append(kpis, act);
  caja.append(top);

  // por jefe, con sus supervisores desplegables; de menor a mayor adherencia, para saber a quién empujar
  const jefesDir = dir.filter(x => x.tipo === "Jefe");
  const barraAdh = (k, n) => {
    const b = el("div", "avance");
    b.append(el("span", null, k + " de " + n + " · " + pct(n ? k / n : 0)), barraXP(k, n, k === n ? "lleno fino" : "fino"));
    return b;
  };
  const entroTxt = x => x && entro(x) ? "Sí · " + fmtFecha(ing.get(x.usuario).ultimo) : "Aún no";
  const porJefe = new Map();
  for (const v of vend) { if (!porJefe.has(v.jefe)) porJefe.set(v.jefe, []); porJefe.get(v.jefe).push(v); }
  const filasAdh = [];
  const ordenJefes = [...porJefe.entries()].map(([jefe, vs]) => ({ jefe, vs, k: vs.filter(entro).length }))
    .sort((a, b) => a.k / a.vs.length - b.k / b.vs.length || b.vs.length - a.vs.length);
  for (const g of ordenJefes) {
    const persona = jefesDir.find(x => x.jefe === g.jefe);
    const fj = el("tr", "jefe-fila");
    const abrir = el("button", "desplegar", "▸ " + g.jefe);
    abrir.type = "button";
    abrir.setAttribute("aria-expanded", "false");
    fj.append(td(abrir), td(""), td(barraAdh(g.k, g.vs.length)), td(String(g.vs.length - g.k), "c " + (g.vs.length - g.k ? "mal" : "ok")),
      td(entroTxt(persona), "c " + (persona && entro(persona) ? "ok" : "mal")));
    filasAdh.push(fj);
    const subs = [];
    const porSup = new Map();
    for (const v of g.vs) { if (!porSup.has(v.supervisor)) porSup.set(v.supervisor, []); porSup.get(v.supervisor).push(v); }
    [...porSup.entries()].map(([sup, vs]) => ({ sup, vs, k: vs.filter(entro).length }))
      .sort((a, b) => a.k / a.vs.length - b.k / b.vs.length || b.vs.length - a.vs.length)
      .forEach(s => {
        const persona = sups.find(x => x.supervisor === s.sup);
        const f = el("tr", "sup-fila");
        f.hidden = true;
        f.append(td(g.jefe, "tenue"), td(s.sup), td(barraAdh(s.k, s.vs.length)), td(String(s.vs.length - s.k), "c " + (s.vs.length - s.k ? "mal" : "ok")),
          td(entroTxt(persona), "c " + (persona && entro(persona) ? "ok" : "mal")));
        subs.push(f);
        filasAdh.push(f);
      });
    abrir.addEventListener("click", () => {
      const abierto = abrir.getAttribute("aria-expanded") === "true";
      abrir.setAttribute("aria-expanded", String(!abierto));
      abrir.textContent = (abierto ? "▸ " : "▾ ") + g.jefe;
      for (const f of subs) f.hidden = abierto;
    });
  }
  caja.append(el("h3", "adh-sub", "Por jefe y supervisor · clic en el jefe para ver sus supervisores"),
    tablaSimple([["Jefe"], ["Supervisor"], ["Vendedores que entraron", "c"], ["Nunca entraron", "c"], ["¿Entró?", "c"]], filasAdh));

  // vendedores: primero los que nunca entraron
  const filasV = [...vend].sort((a, b) => (entro(a) - entro(b)) || a.supervisor.localeCompare(b.supervisor) || a.nombre.localeCompare(b.nombre)).map(v => {
    const x = ing.get(v.usuario);
    const f = el("tr", x ? null : "nunca");
    f.append(td(v.nombre), td(v.supervisor, "tenue"), td(x ? String(x.veces) : "0", "c"), td(x ? String(x.semana) : "0", "c"),
      td(x ? fmtFecha(x.ultimo) : "Nunca entró", "c " + (x ? "" : "mal")), td(x ? (x.dispositivo === "celular" ? "Celular" : "Computadora") : "—", "c tenue"));
    return f;
  });
  caja.append(el("h3", "adh-sub", "Vendedores"), tablaSimple([["Vendedor"], ["Supervisor"], ["Ingresos", "c"], ["Últimos 7 días", "c"], ["Último ingreso", "c"], ["Equipo", "c"]], filasV));
  caja.append(el("div", "nota", "Un ingreso cuenta una vez cada 20 minutos. Hora de Lima."));
  return caja;
}

function vistaConsultas(d, p, alActualizar) {
  const dir = new Map((d.directorio || []).map(x => [x.usuario, x]));
  const temas = Object.fromEntries(TEMAS);
  const lista = (p.consultas || []).filter(c => dir.has(c.usuario));
  const caja = el("div", "consultas");
  const top = el("div", "adh-top");
  top.append(el("div", "nota", lista.length ? lista.length + (lista.length === 1 ? " consulta" : " consultas") + ", de la más reciente a la más antigua." : "Aún no hay consultas."));
  const act = el("button", "orden refrescar", "Actualizar"); act.type = "button"; act.addEventListener("click", alActualizar);
  top.append(act);
  caja.append(top);
  for (const c of lista) {
    const q = dir.get(c.usuario);
    const card = el("div", "consulta");
    const cab = el("div", "consulta-cab");
    const quien = el("div");
    quien.append(el("b", null, q.nombre), el("small", null, q.tipo + (q.tipo === "Vendedor" ? " · equipo de " + q.supervisor : q.tipo === "Supervisor" ? " · jefatura de " + q.jefe : "")));
    cab.append(quien, chip(temas[c.tema] || c.tema), el("span", "consulta-fecha", fmtFecha(c.creado)));
    card.append(cab, el("p", "consulta-txt", c.mensaje));
    caja.append(card);
  }
  return caja;
}

// ------------------------------------------------------------------------------------- canales: Campo (niveles y cuota) y Verticales (grupos y meta)
const esVert = x => !!x && x.canal === "Verticales";
const nombreNivel = (canal, n) => canal === "Verticales" ? "Grupo " + n : "Nivel " + n + " · " + MEDALLA[n][0];
const nombreCorto = (canal, n) => canal === "Verticales" ? "Grupo " + n : MEDALLA[n][0];

// En Verticales los textos hablan de meta y grupo: se cambian las palabras en los nodos de texto ya pintados.
function aMeta(raiz) {
  const cambios = [[/\bcuotas\b/g, "metas"], [/\bcuota\b/g, "meta"], [/\bCuota\b/g, "Meta"], [/\bniveles\b/g, "grupos"],
                   [/\bnivel\b/g, "grupo"], [/\bNivel\b/g, "Grupo"]];
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    let t = n.nodeValue;
    for (const [r, x] of cambios) t = t.replace(r, x);
    if (t !== n.nodeValue) n.nodeValue = t;
  }
}


// ------------------------------------------------------------------------------------- tablero de venta (solo gerencia) · estilo BI
let llaveActual = null;
const n0 = x => (x === null || x === undefined) ? "—" : Number(x).toLocaleString("es-PE");
const pctS = x => (x === null || x === undefined) ? "—" : (x > 0 ? "+" : "") + Math.round(x * 100) + "%";
const pct0 = x => (x === null || x === undefined) ? "—" : Math.round(x * 100) + "%";
const MESES_TXT = { "01": "enero", "02": "febrero", "03": "marzo", "04": "abril", "05": "mayo", "06": "junio", "07": "julio",
                    "08": "agosto", "09": "septiembre", "10": "octubre", "11": "noviembre", "12": "diciembre" };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const COLOR_CANAL = { "Campo": "#443F8F", "Call center": "#1F9BB0", "CCI": "#E8892B", "Verticales": "#8F8BC9", "Dealer": "#C9487A", "Otros": "#A3A1B8", "Total": "#443F8F" };
const NS = "http://www.w3.org/2000/svg";
const sv = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };

async function abrirTablero() {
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
  const plano = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(sobre.n) }, k, b64(sobre.c));
  return JSON.parse(new TextDecoder().decode(plano));
}

let datosEquipo = null;
function botonTablero(d) {
  const viejo = document.getElementById("btn-tablero");
  if (viejo) viejo.remove();
  if (!d.lector) return;
  datosEquipo = d;
  const der = document.querySelector("header .der");
  const b = el("button", "salir-top tablero-btn", "Tablero de venta");
  b.id = "btn-tablero";
  b.type = "button";
  b.addEventListener("click", () => { document.body.classList.add("en-tablero"); vistaTablero(); });
  if (der) der.prepend(b);
}

function volverEquipos() {
  document.body.classList.remove("en-tablero");
  if (datosEquipo) mostrar(datosEquipo, { sinRegistro: true });
}

// ---- gráficos SVG
function curva(pts) {  // línea suave (Catmull-Rom a Bézier)
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

let idGrad = 0;
function areaChart({ series, etiquetas, alto = 240, ancho = 720, marcasX, finEtiqueta = true, ejeY = true }) {
  const P = { l: ejeY ? 40 : 6, r: finEtiqueta ? 96 : 8, t: 14, b: 26 };
  const n = etiquetas.length;
  const maxY = Math.max(1, ...series.flatMap(s => s.vals.filter(v => v !== null && v !== undefined)));
  const top = Math.pow(10, Math.floor(Math.log10(maxY)));
  const maxR = Math.max(4, Math.ceil(maxY / top * 2) * top / 2 || 1);
  const x = i => P.l + (n > 1 ? i / (n - 1) : 0) * (ancho - P.l - P.r), y = v => alto - P.b - (v / maxR) * (alto - P.t - P.b);
  const svg = sv("svg", { viewBox: `0 0 ${ancho} ${alto}`, class: "bi-graf", role: "img" });
  const defs = sv("defs", {});
  svg.append(defs);
  if (ejeY) for (let k = 0; k <= 4; k++) {
    const v = maxR * k / 4;
    svg.append(sv("line", { x1: P.l, x2: ancho - P.r, y1: y(v), y2: y(v), class: "grid" }));
    const t = sv("text", { x: P.l - 6, y: y(v) + 4, class: "eje-y" }); t.textContent = n0(Math.round(v)); svg.append(t);
  }
  for (const i of (marcasX || [0, Math.floor(n / 4), Math.floor(n / 2), Math.floor(3 * n / 4), n - 1])) {
    const t = sv("text", { x: x(i), y: alto - 6, class: "eje" }); t.textContent = etiquetas[i]; svg.append(t);
  }
  for (const s of series) {
    const pts = s.vals.map((v, i) => v === null || v === undefined ? null : [x(i), y(v)]).filter(Boolean);
    if (!pts.length) continue;
    if (s.relleno) {
      const id = "g" + (++idGrad);
      const g = sv("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 });
      g.append(sv("stop", { offset: "0%", "stop-color": s.color, "stop-opacity": .28 }), sv("stop", { offset: "100%", "stop-color": s.color, "stop-opacity": 0 }));
      defs.append(g);
      svg.append(sv("path", { d: curva(pts) + ` L${pts[pts.length - 1][0]},${alto - P.b} L${pts[0][0]},${alto - P.b} Z`, fill: `url(#${id})`, stroke: "none" }));
    }
    svg.append(sv("path", { d: s.recta ? `M${pts.map(p => p.join(",")).join(" L")}` : curva(pts), fill: "none", stroke: s.color, "stroke-width": s.grosor || 2.5,
      "stroke-dasharray": s.guiones || "none", "stroke-linecap": "round" }));
    const u = pts[pts.length - 1];
    if (s.punto) svg.append(sv("circle", { cx: u[0], cy: u[1], r: 4.5, fill: s.color, stroke: "#fff", "stroke-width": 2 }));
    if (finEtiqueta && s.nombre) {
      const t = sv("text", { x: u[0] + 8, y: u[1] + 4, class: "et-serie", fill: s.color });
      t.textContent = s.nombre + " " + n0(s.vals.filter(v => v !== null && v !== undefined).slice(-1)[0]);
      svg.append(t);
    }
  }
  return svg;
}

function donut(partes, centro, sub) {
  const total = partes.reduce((a, p) => a + p.v, 0) || 1;
  const R = 70, C = 2 * Math.PI * R;
  const svg = sv("svg", { viewBox: "0 0 200 200", class: "bi-donut", role: "img" });
  let acum = 0;
  for (const p of partes) {
    const largo = p.v / total * C;
    svg.append(sv("circle", { cx: 100, cy: 100, r: R, fill: "none", stroke: p.color, "stroke-width": 26,
      "stroke-dasharray": `${Math.max(0, largo - 2)} ${C}`, "stroke-dashoffset": -acum, transform: "rotate(-90 100 100)" }));
    acum += largo;
  }
  const t1 = sv("text", { x: 100, y: 98, class: "d-centro" }); t1.textContent = centro;
  const t2 = sv("text", { x: 100, y: 118, class: "d-sub" }); t2.textContent = sub;
  svg.append(t1, t2);
  return svg;
}

function delta(v, sufijo) {
  if (v === null || v === undefined) return el("span", "bi-delta neutro", "sin comparación");
  const s = el("span", "bi-delta " + (v > 0 ? "sube" : v < 0 ? "baja" : "neutro"));
  s.append(document.createTextNode((v > 0 ? "▲ " : v < 0 ? "▼ " : "") + Math.abs(Math.round(v * 100)) + "% "), el("small", null, sufijo));
  return s;
}

function kpi(ico, color, titulo, valor, pie) {
  const c = el("div", "bi-card bi-kpi");
  const i = el("div", "bi-kpi-ico"); i.style.background = color; i.append(icono(ico));
  const tx = el("div");
  tx.append(el("div", "bi-kpi-tit", titulo), el("div", "bi-kpi-val", valor), pie);
  c.append(i, tx);
  return c;
}

function tarjeta(titulo, extra) {
  const c = el("section", "bi-card");
  const cab = el("div", "bi-card-cab");
  cab.append(el("h3", null, titulo));
  if (extra) cab.append(extra);
  c.append(cab);
  return c;
}

const diarios = acum => acum.map((v, i) => v === null ? null : v - (i ? (acum[i - 1] || 0) : 0));

const PALETA = ["#443F8F", "#1F9BB0", "#E8892B", "#8F8BC9", "#C9487A", "#2E8B57", "#B88A0B", "#5B7FD6", "#A3A1B8", "#D96C4E"];
const semC = p => p === null || p === undefined ? "" : p >= 1 ? "sube" : p >= 0.9 ? "medio" : "baja";

function sparkline(vals, color) {
  const v = vals.map(x => x === null ? null : x);
  const ult = v.reduce((a, x, i) => x !== null ? i : a, -1);
  const datos = v.slice(0, Math.max(ult + 1, 2)).map(x => x || 0);
  const W = 150, H = 38, max = Math.max(1, ...datos);
  const pts = datos.map((x, i) => [4 + i / Math.max(1, datos.length - 1) * (W - 8), H - 4 - x / max * (H - 10)]);
  const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, class: "pbi-spark" });
  svg.append(sv("path", { d: curva(pts) + ` L${pts[pts.length - 1][0]},${H} L${pts[0][0]},${H} Z`, fill: color, "fill-opacity": .12 }),
             sv("path", { d: curva(pts), fill: "none", stroke: color, "stroke-width": 2 }));
  const u = pts[pts.length - 1]; svg.append(sv("circle", { cx: u[0], cy: u[1], r: 3, fill: color }));
  return svg;
}

function pkpi(titulo, valor, pie, vals, color) {
  const c = el("div", "pbi-card pbi-kpi");
  c.append(el("div", "pbi-kpi-tit", titulo), el("div", "pbi-kpi-val", valor), pie);
  if (vals) c.append(sparkline(vals, color));
  return c;
}

function panel(titulo, clase) {
  const c = el("section", "pbi-card " + (clase || ""));
  c.append(el("h3", "pbi-tit", titulo));
  return c;
}

function hbarras(items, fmt) {  // barras horizontales con el valor al final
  const max = Math.max(1, ...items.map(i => i.v));
  const caja = el("div", "pbi-hbar");
  for (const it of items) {
    const r = el("div", "pbi-hbar-fila");
    const pista = el("div", "pbi-hbar-pista"); const b = el("i"); b.style.width = Math.max(1.5, it.v / max * 100) + "%"; b.style.background = it.color; pista.append(b);
    const val = el("span", "pbi-hbar-val " + (it.cls || ""), fmt ? fmt(it) : n0(it.v));
    b.append(val);
    r.append(el("span", "pbi-hbar-lbl", it.label), pista);
    caja.append(r);
  }
  return caja;
}

function columnas(items, alto = 200) {  // columnas verticales con valor encima
  const W = Math.max(320, items.length * 70), H = alto, P = { t: 22, b: 34 };
  const max = Math.max(1, ...items.map(i => i.v));
  const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, class: "pbi-col", role: "img" });
  const ancho = W / items.length;
  items.forEach((it, i) => {
    const h = (it.v / max) * (H - P.t - P.b), x = i * ancho + ancho * 0.18, w = ancho * 0.64, y = H - P.b - h;
    svg.append(sv("rect", { x, y, width: w, height: Math.max(1, h), rx: 4, fill: it.color }));
    const t = sv("text", { x: x + w / 2, y: y - 6, class: "pbi-col-val" }); t.textContent = it.txt || n0(it.v); svg.append(t);
    const l = sv("text", { x: x + w / 2, y: H - 18, class: "pbi-col-lbl" }); const lb = items.length > 6 ? it.label.split(" ")[0] : it.label; l.textContent = lb.length > 14 ? lb.slice(0, 13) + "…" : lb; svg.append(l);
    if (it.sub) { const s2 = sv("text", { x: x + w / 2, y: H - 5, class: "pbi-col-sub" }); s2.textContent = it.sub; svg.append(s2); }
  });
  return svg;
}

function mapaCalor(filas, dias, inst) {  // filas: [{nombre, diario:[...]}]
  const max = Math.max(1, ...filas.flatMap(f => f.diario.slice(0, dias).map(x => x || 0)));
  const t = el("table", "pbi-heat");
  const cab = el("tr"); cab.append(el("th", null, ""));
  for (let d = 1; d <= dias; d++) cab.append(el("th", null, String(d)));
  cab.append(el("th", null, "Total"));
  const thead = el("thead"); thead.append(cab);
  const tbody = el("tbody");
  for (const f of filas) {
    const tr = el("tr"); tr.append(el("td", "pbi-heat-lbl", f.nombre));
    let tot = 0;
    for (let d = 0; d < dias; d++) {
      const v = f.diario[d] || 0; tot += v;
      const c = el("td", null, v ? String(v) : "");
      const a = v / max;
      c.style.background = v ? `rgba(68, 63, 143, ${0.08 + a * 0.85})` : "#F6F6FA";
      c.style.color = a > 0.5 ? "#fff" : "#1F1C4D";
      tr.append(c);
    }
    tr.append(el("td", "pbi-heat-tot", n0(tot)));
    tbody.append(tr);
  }
  t.append(thead, tbody);
  const caja = el("div", "tab-scroll"); caja.append(t);
  return caja;
}

function topTabla(vends, inst) {
  const o = [...vends].sort((a, b) => (inst ? b.inst - a.inst : b.vend - a.vend) || ((b.avance || 0) - (a.avance || 0))).slice(0, 10);
  const max = Math.max(1, ...o.map(v => inst ? v.inst : v.vend));
  const t = el("table", "pbi-top");
  const cab = el("tr");
  for (const [h, c] of [["#", "c"], ["Vendedor", ""], ["Supervisor", ""], [inst ? "Instaladas" : "Ventas", ""], ["Cuota", "c"], ["Avance", "c"]]) cab.append(el("th", c || null, h));
  const thead = el("thead"); thead.append(cab);
  const tbody = el("tbody");
  o.forEach((v, i) => {
    const tr = el("tr");
    const val = inst ? v.inst : v.vend;
    const barra = el("div", "pbi-databar"); const b = el("i"); b.style.width = (val / max * 100) + "%"; barra.append(b, el("span", null, n0(val)));
    const av = el("td", "c pbi-av " + semC(v.cierre_pct), v.cuota ? pct0(v.avance) : "—");
    tr.append(el("td", "c", String(i + 1)), el("td", null, v.nombre), el("td", "tenue", v.sup || ""), td(barra), el("td", "c", n0(v.cuota)), av);
    tbody.append(tr);
  });
  t.append(thead, tbody);
  return t;
}

async function vistaTablero() {
  app.replaceChildren(el("div", "vacio", "Cargando el tablero…"));
  lado.replaceChildren();
  let t = null;
  try { t = await abrirTablero(); } catch (e) { t = null; }
  if (!t) { app.replaceChildren(el("div", "vacio", "No pudimos cargar el tablero. Intenta otra vez en un momento.")); return; }
  const mesTxt = MESES_TXT[t.mes.slice(5)], antTxt = MESES_TXT[t.mes_ant.slice(5)];
  const est = { mirada: "inst", canal: "", jefe: "", sup: "" };
  const raiz = el("div", "bi");

  const nav = el("div", "bi-nav");
  const logo = el("img"); logo.src = "logo-alcanzaaz.png"; logo.alt = "AlcanZAAZ"; logo.className = "bi-logo";
  const menu = el("nav", "bi-menu");
  for (const [id, txt, ico] of [["bi-resumen", "Resumen", "diana"], ["bi-equipos", "Equipos", "trofeo"], ["bi-comparativa", "Comparativa", "recibo"], ["bi-dias", "Día a día", "diana"],
                                ["bi-pend", "Por instalar", "candado"], ["bi-detalle", "Detalle", "personas"]]) {
    const a = el("button", "bi-menu-item"); a.type = "button"; a.append(icono(ico), el("span", null, txt));
    a.addEventListener("click", () => { const s = document.getElementById(id); if (s) s.scrollIntoView({ behavior: "smooth", block: "start" }); });
    menu.append(a);
  }
  const volver = el("button", "bi-menu-item bi-volver"); volver.type = "button"; volver.append(icono("personas"), el("span", null, "Ver equipos"));
  volver.addEventListener("click", volverEquipos);
  const sal = el("button", "bi-menu-item"); sal.type = "button"; sal.append(icono("candado"), el("span", null, "Salir")); sal.addEventListener("click", salir);
  nav.append(logo, menu, el("div", "bi-nav-pie"), volver, sal);

  const cont = el("div", "bi-cont pbi");
  // encabezado con filtros (estilo Power BI)
  const head = el("div", "pbi-head"); head.id = "bi-resumen";
  const tit = el("div", "pbi-head-tit");
  tit.append(el("h1", null, "Tablero de venta · " + cap(mesTxt) + " " + t.mes.slice(0, 4)),
    el("p", null, "Instaladas al " + t.corte_inst + " · Ventas al " + t.corte_venta + " · Día " + t.dias_hechos + " de " + t.dias_total));
  const filtros = el("div", "pbi-filtros");
  const mk = rot => { const w = el("label", "pbi-filtro"); const s = el("select"); w.append(el("span", null, rot), s); filtros.append(w); return s; };
  const sM = mk("Mirada"), sC = mk("Canal"), sJ = mk("Jefe"), sS = mk("Supervisor");
  for (const [v, txt] of [["inst", "Instaladas"], ["vent", "Ventas"]]) { const o = el("option", null, txt); o.value = v; sM.append(o); }
  const reset = el("button", "pbi-reset", "Limpiar"); reset.type = "button"; filtros.append(reset);
  head.append(tit, filtros);
  const opciones = (s, lista, valor, todos) => {
    s.replaceChildren(); const o0 = el("option", null, todos); o0.value = ""; s.append(o0);
    for (const v of lista) { const o = el("option", null, v); o.value = v; if (v === valor) o.selected = true; s.append(o); }
  };
  const nodoCanal = () => t.arbol.find(c => c.nombre === est.canal);
  const nodoJefe = () => (nodoCanal() || { hijos: [] }).hijos.find(j => j.nombre === est.jefe);
  const nodoSup = () => (nodoJefe() || { hijos: [] }).hijos.find(s => s.nombre === est.sup);
  sM.addEventListener("change", () => { est.mirada = sM.value; pintar(); });
  sC.addEventListener("change", () => { est.canal = sC.value; est.jefe = ""; est.sup = ""; pintar(); });
  sJ.addEventListener("change", () => { est.jefe = sJ.value; est.sup = ""; pintar(); });
  sS.addEventListener("change", () => { est.sup = sS.value; pintar(); });
  reset.addEventListener("click", () => { est.canal = est.jefe = est.sup = ""; est.mirada = "inst"; pintar(); });

  const grid = el("div", "pbi-grid");
  cont.append(head, grid);
  raiz.append(nav, cont);
  app.replaceChildren(raiz);

  function pintar() {
    opciones(sC, t.arbol.map(c => c.nombre), est.canal, "Todos");
    const c = nodoCanal(); opciones(sJ, c ? c.hijos.map(j => j.nombre) : [], est.jefe, c ? "Todos" : "—"); sJ.disabled = !c;
    const j = nodoJefe(); opciones(sS, j ? j.hijos.map(s => s.nombre) : [], est.sup, j ? "Todos" : "—"); sS.disabled = !j;
    sM.value = est.mirada;
    const inst = est.mirada === "inst";
    const n = nodoSup() || nodoJefe() || c || { ...t.total, hijos: t.arbol, nivel: "total" };
    const hijos = (n.hijos || []).filter(x => x.inst || x.vend || x.cuota);
    const nivelHijo = { total: "canal", canal: "jefe", jefe: "supervisor", supervisor: "vendedor" }[n.nivel] || "canal";
    const colorDe = (x, i) => x.nivel === "canal" && COLOR_CANAL[x.nombre] ? COLOR_CANAL[x.nombre] : PALETA[i % PALETA.length];
    const H = t.horas[est.mirada], h = n.hora[est.mirada], dh = h.n_hoy - h.n_ayer_hora;
    const S = n.serie, dias = S.inst.length, hoyDia = t.dia_inst;
    const diaI = diarios(S.inst), diaV = diarios(S.vent);
    const nodos = [];

    // KPIs con minigráfico
    const pie = (txt, cls, sub) => { const s = el("span", "bi-delta " + cls); s.append(document.createTextNode(txt + " "), el("small", null, sub)); return s; };
    nodos.push(
      pkpi("Instaladas", n0(n.inst), delta(n.vs_ant, "vs " + antTxt), diaI, "#443F8F"),
      pkpi("Cierre a este ritmo", n0(n.cierre), n.cuota ? pie(pct0(n.cierre_pct), semC(n.cierre_pct), "de " + n0(n.cuota)) : pie("—", "neutro", "sin cuota"), null),
      pkpi("Ventas", n0(n.vend), delta(n.vs_ant_v, "vs " + antTxt), diaV, "#1F9BB0"),
      pkpi((inst ? "Instaladas " : "Ventas ") + H.hoy + " " + H.hora, n0(h.n_hoy), pie((dh >= 0 ? "▲ " : "▼ ") + Math.abs(dh), dh >= 0 ? "sube" : "baja", "vs " + H.ayer), h.hoy.slice(0, 24), "#E8892B"),
      pkpi("Por instalar", n0(n.pend + n.caidas), pie(n0(n.caidas), n.caidas ? "baja" : "neutro", "caídas +" + t.caida_dias + " días"), null));
    nodos.forEach(x => x.classList.add("s-kpi"));

    // tendencia del mes
    const et = Array.from({ length: dias }, (_, i) => String(i + 1));
    const tend = panel("Tendencia del mes · " + cap(mesTxt) + " vs " + antTxt, "s8");
    const series = [{ vals: inst ? S.inst_ant : S.vent_ant, color: "#A9A7C4", nombre: cap(antTxt), grosor: 2 },
                    { vals: inst ? S.inst : S.vent, color: "#443F8F", nombre: cap(mesTxt), punto: true, grosor: 3 }];
    if (inst && n.cuota) series.unshift({ vals: et.map((_, i) => i === 0 ? 0 : i === dias - 1 ? n.cuota : null), color: "#B88A0B", nombre: "Cuota", guiones: "4 4", grosor: 2, recta: true });
    tend.append(areaChart({ series, etiquetas: et, marcasX: [0, 4, 9, 14, 19, 24, dias - 1], alto: 230 }));
    nodos.push(tend);

    // lo clave
    const clave = panel("Lo clave", "s4 pbi-insights");
    for (const [ico, color, txt] of lineasNodo({ ...n, hijos }, antTxt, est.mirada)) {
      const it = el("div", "pbi-ins"); const ic = el("div", "pbi-ins-ico"); ic.style.background = color; ic.append(icono(ico)); it.append(ic, el("p", null, txt)); clave.append(it);
    }
    nodos.push(clave);

    // por nivel de abajo: columnas + barras de cierre + reparto
    const etiq = { canal: "canal", jefe: "jefe", supervisor: "supervisor", vendedor: "vendedor" }[nivelHijo];
    const ord = [...hijos].sort((a, b) => (inst ? b.inst - a.inst : b.vend - a.vend));
    const cols = panel((inst ? "Instaladas" : "Ventas") + " por " + etiq, "s5");
    cols.append(columnas(ord.slice(0, 10).map((x, i) => ({ label: x.nombre, v: inst ? x.inst : x.vend, color: colorDe(x, hijos.indexOf(x)),
      sub: inst && x.cuota ? "de " + n0(x.cuota) : (inst ? "" : n0(x.vend_inst) + " inst.") }))));
    nodos.push(cols);
    const cierre = panel(inst ? "Cierre a este ritmo vs cuota" : "% de lo vendido ya instalado", "s4");
    const conC = inst ? ord.filter(x => x.cuota).sort((a, b) => (b.cierre_pct || 0) - (a.cierre_pct || 0)) : ord.filter(x => x.vend);
    cierre.append(hbarras(conC.slice(0, 10).map(x => ({ label: x.nombre, v: Math.round((inst ? x.cierre_pct : x.pct_inst || 0) * 100),
      color: inst ? (x.cierre_pct >= 1 ? "#1E9E5A" : x.cierre_pct >= 0.9 ? "#E8B04B" : "#D64535") : "#1F9BB0" })), it => it.v + "%"));
    nodos.push(cierre);
    const rep = panel("Reparto", "s3");
    const partes = ord.map(x => ({ n: x.nombre, v: inst ? x.inst : x.vend, color: colorDe(x, hijos.indexOf(x)) })).filter(p => p.v > 0);
    const tot = partes.reduce((a, p) => a + p.v, 0);
    const ley = el("div", "bi-leyenda pbi-ley");
    for (const p of partes.slice(0, 6)) { const r = el("div"); const pt = el("i"); pt.style.background = p.color; r.append(pt, el("span", null, p.n), el("b", null, n0(p.v)), el("small", null, Math.round(p.v / (tot || 1) * 100) + "%")); ley.append(r); }
    rep.append(donut(partes, n0(tot), inst ? "instaladas" : "ventas"), ley);
    nodos.push(rep);

    // equipos: top vendedores + supervisores
    const sups = n.nivel === "supervisor" ? [n] : n.nivel === "jefe" ? n.hijos : n.nivel === "canal" ? n.hijos.flatMap(x => x.hijos) : t.arbol.flatMap(x => x.hijos.flatMap(y => y.hijos));
    const vends = sups.flatMap(s => (s.hijos || []).map(v => ({ ...v, sup: s.nombre })));
    const top = panel("Top vendedores", "s7"); top.id = "bi-equipos";
    const tw = el("div", "tab-scroll"); tw.append(topTabla(vends, inst)); top.append(tw);
    nodos.push(top);
    const supP = panel("Supervisores · " + (inst ? "cierre vs cuota" : "ventas del mes"), "s5");
    const supsO = sups.filter(s => s.nombre !== "Sin asignar" && (inst ? s.cuota : s.vend)).sort((a, b) => inst ? (b.cierre_pct || 0) - (a.cierre_pct || 0) : b.vend - a.vend);
    const supW = el("div", "pbi-scroll");
    supW.append(hbarras(supsO.map(s => ({ label: s.nombre, v: inst ? Math.round((s.cierre_pct || 0) * 100) : s.vend,
      color: inst ? (s.cierre_pct >= 1 ? "#1E9E5A" : s.cierre_pct >= 0.9 ? "#E8B04B" : "#D64535") : "#1F9BB0" })), it => inst ? it.v + "%" : n0(it.v)));
    supP.append(supW);
    if (supsO.length > 1) nodos.push(supP);

    // mapa de calor por día
    const filasCalor = hijos.filter(x => x.serie).map(x => ({ nombre: x.nombre, diario: diarios(inst ? x.serie.inst : x.serie.vent) }));
    if (filasCalor.length) {
      const calor = panel((inst ? "Instaladas" : "Ventas") + " por día y " + etiq, "s7");
      calor.append(mapaCalor(filasCalor, Math.max(1, inst ? hoyDia : t.dia_venta), inst));
      nodos.push(calor);
    }
    // hoy por hora
    const hora = panel("Hoy por hora · " + H.hoy + " vs " + H.ayer + " y " + H.mes_ant, "s5");
    hora.append(areaChart({ series: [{ vals: h.mes_ant, color: "#B88A0B", nombre: H.mes_ant, guiones: "4 4", grosor: 2 }, { vals: h.ayer, color: "#A9A7C4", nombre: H.ayer, grosor: 2 },
      { vals: h.hoy, color: "#E8892B", nombre: H.hoy, punto: true, grosor: 3 }], etiquetas: Array.from({ length: 24 }, (_, i) => i + "h"), marcasX: [0, 6, 9, 12, 15, 18, 21, 23], alto: 220 }));
    if (!filasCalor.length && supsO.length <= 1) nodos.splice(nodos.indexOf(top) + 1, 0, hora); else if (!filasCalor.length) { hora.classList.replace("s5", "s12"); hora.classList.add("pbi-hora-baja"); nodos.push(hora); } else nodos.push(hora);

    // comparativa para compartir
    const comp = panel("Comparativa", "s12"); comp.id = "bi-comparativa";
    const titulo = [est.canal, est.jefe, est.sup].filter(Boolean).join(" · ") || "Todos los canales";
    bloqueComparativa(comp, n, hijos, t, antTxt, titulo);
    nodos.push(comp);
    const pDias = panel("Día a día · " + cap(mesTxt) + " vs " + antTxt, "s12"); pDias.id = "bi-dias";
    tablaDias(pDias, n, t, mesTxt, antTxt);
    nodos.push(pDias);

    // por instalar + mezcla
    const pend = panel("Por instalar por antigüedad", "s7"); pend.id = "bi-pend";
    pintarPend(pend, n, hijos, t, sups);
    nodos.push(pend);
    const mix = panel("Mezcla de lo instalado", "s5");
    pintarMix(mix, n, antTxt);
    nodos.push(mix);

    const det = el("details", "pbi-card s12 bi-detalle"); det.id = "bi-detalle";
    const sm = el("summary"); sm.append(el("h3", "pbi-tit", "Detalle por canal, jefe, supervisor y vendedor"), el("span", "bi-sub", "Abrir"));
    det.append(sm, tablaArbol({ ...t, arbol: n.nivel === "total" ? t.arbol : [n] }, est.mirada, antTxt));
    nodos.push(det);
    grid.replaceChildren(...nodos);
  }
  pintar();
}

function lineasNodo(n, antTxt, mirada) {
  const out = [];
  const hijos = (n.hijos || []).filter(h => h.nombre !== "Sin asignar");
  if (mirada === "inst") {
    if (n.cuota) out.push(["diana", n.cierre_pct >= 1 ? "#1E9E5A" : n.cierre_pct >= 0.9 ? "#B88A0B" : "#D64535", "Cierra en " + pct0(n.cierre_pct) + " · necesita " + n.necesita + ", lleva " + n.lleva]);
    if (n.vs_ant !== null && n.vs_ant !== undefined) out.push(["sube", n.vs_ant >= 0 ? "#1E9E5A" : "#D64535", pctS(n.vs_ant) + " instaladas vs " + antTxt + " (mismos días)"]);
    const conC = hijos.filter(h => h.cuota);
    if (conC.length > 1) {
      const o = [...conC].sort((a, b) => (a.cierre_pct || 0) - (b.cierre_pct || 0));
      out.push(["fuego", "#D64535", "Más lejos: " + o[0].nombre + " (" + pct0(o[0].cierre_pct) + ") · mejor: " + o[o.length - 1].nombre + " (" + pct0(o[o.length - 1].cierre_pct) + ")"]);
    }
  } else {
    if (n.vs_ant_v !== null && n.vs_ant_v !== undefined) out.push(["sube", n.vs_ant_v >= 0 ? "#1E9E5A" : "#D64535", pctS(n.vs_ant_v) + " ventas vs " + antTxt + " (mismos días)"]);
    out.push(["recibo", "#1F9BB0", n0(n.vend_inst) + " de " + n0(n.vend) + " ventas del mes ya instaladas"]);
  }
  if (n.caidas) out.push(["candado", "#C9487A", n0(n.caidas) + " ventas caídas (más de 7 días sin instalar)"]);
  const h = n.hora && n.hora[mirada];
  if (h) { const d = h.n_hoy - h.n_ayer_hora; out.push(["rayo", d >= 0 ? "#1E9E5A" : "#D64535", "Hoy " + n0(h.n_hoy) + " a la hora del corte · " + (d >= 0 ? "+" : "") + d + " vs el día anterior"]); }
  return out.slice(0, 4);
}


// ---- tabla día a día: mes actual frente al anterior, mismo día del mes
function tablaDias(card, n, t, mesTxt, antTxt) {
  const S = n.serie, dI = diarios(S.inst), dV = diarios(S.vent), aI = diarios(S.inst_ant), aV = diarios(S.vent_ant);
  const hasta = Math.max(t.dia_inst || 0, t.dia_venta || 0);
  const [y, m] = t.mes.split("-").map(Number);
  const DS = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"];
  const M = cap(mesTxt).slice(0, 3), A = cap(antTxt).slice(0, 3);
  // el día del corte cuenta como parcial si se cortó antes de las 20:00
  const parcial = k => { const H = t.horas[k]; return parseInt(H.hora, 10) < 20 ? parseInt(H.hoy, 10) : 0; };
  const pI = parcial("inst"), pV = parcial("vent");
  const cab = ["Día", "Instaladas " + M, "Instaladas " + A, "Var.", "Ventas " + M, "Ventas " + A, "Var."];
  const vr = (a, b) => (a === null || a === undefined) ? "" : (a - (b || 0) >= 0 ? "+" : "") + (a - (b || 0));
  const filas = [], tot = [0, 0, 0, 0];
  const celda = (v, ant, esParcial, ti, ta) => {
    if (v === null || v === undefined) return ["", ant || 0, ""];
    if (esParcial) return [v + " *", ant || 0, "parcial"];
    tot[ti] += v; tot[ta] += ant || 0;
    return [v, ant || 0, vr(v, ant)];
  };
  for (let i = 0; i < hasta; i++) {
    const ci = celda(dI[i], aI[i], i + 1 === pI, 0, 1), cv = celda(dV[i], aV[i], i + 1 === pV, 2, 3);
    filas.push([DS[new Date(y, m - 1, i + 1).getDay()] + " " + (i + 1), ...ci, ...cv]);
  }
  const total = ["Total días completos", tot[0], tot[1], vr(tot[0], tot[1]), tot[2], tot[3], vr(tot[2], tot[3])];
  const tabla = el("table", "tabla-simple bi-comp pbi-dias");
  const thead = el("thead"), trh = el("tr");
  cab.forEach((c, i) => trh.append(el("th", i ? "c" : null, c)));
  thead.append(trh);
  const tbody = el("tbody");
  for (const f of [...filas, total]) {
    const tr = el("tr", f === total ? "niv-total" : (f[0].startsWith("Do") ? "pbi-domingo" : null));
    f.forEach((v, i) => {
      const esVar = (i === 3 || i === 6) && typeof v === "string";
      const cls = (i ? "c " : "") + (esVar ? (v.startsWith("+") && v !== "+0" ? "ok" : v.startsWith("-") ? "mal" : "tenue") : "");
      tr.append(td(typeof v === "number" ? n0(v) : (v === "" ? "—" : v), cls));
    });
    tbody.append(tr);
  }
  tabla.append(thead, tbody);
  const msg = el("span", "bi-copiado");
  const b = el("button", "bi-btn", "Copiar tabla"); b.type = "button";
  b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText([cab, ...filas, total].map(f => f.join("\t")).join("\n")); msg.textContent = "Tabla copiada: pégala en Excel o en un correo"; }
    catch (e) { msg.textContent = "No se pudo copiar"; }
    setTimeout(() => { msg.textContent = ""; }, 2500);
  });
  const acc = el("div", "bi-acciones"); acc.append(b, msg);
  const caja = el("div", "tab-scroll pbi-scroll-dias"); caja.append(tabla);
  const notas = ["Cada día contra el mismo número de día de " + antTxt + " (por calendario; la comparación por días de venta está en los indicadores de arriba)."];
  if (pV) notas.push("* Ventas del " + t.horas.vent.hoy + " hasta las " + t.horas.vent.hora + ": día en curso, no entra en el total.");
  if (pI) notas.push("* Instaladas del " + t.horas.inst.hoy + " hasta las " + t.horas.inst.hora + ": día en curso, no entra en el total.");
  card.append(el("p", "pbi-nota", notas.join(" ")), acc, caja);
}

function pintarBarras(card, lista, inst, esSup) {
  const fila = (x, color, valor, frac, extra, cls) => {
    const r = el("div", "bi-barra-fila");
    const av = el("div", "bi-avatar"); av.style.background = color; av.textContent = x.nombre.split(" ").slice(0, 2).map(p => p[0]).join("");
    const tx = el("div", "bi-barra-tx"); tx.append(el("b", null, x.nombre));
    const bar = el("div", "bi-barra"); const i = el("i"); i.style.width = Math.max(2, Math.min(100, frac * 100)) + "%"; i.style.background = color; bar.append(i);
    r.append(av, tx, bar, el("span", "bi-barra-val", valor), el("span", "bi-barra-pct " + (cls || ""), extra));
    return r;
  };
  const caja = el("div", "bi-barras");
  if (esSup) {
    const o = [...lista].sort((a, b) => inst ? (b.cierre_pct || 0) - (a.cierre_pct || 0) : b.vend - a.vend);
    const maxV = Math.max(1, ...o.map(s => s.vend));
    o.forEach((s, i) => caja.append(fila(s, PALETA[i % PALETA.length], n0(inst ? s.inst : s.vend), inst ? (s.cierre_pct || 0) : s.vend / maxV,
      inst ? pct0(s.cierre_pct) : n0(s.caidas) + " caídas", inst ? (s.cierre_pct >= 1 ? "sube" : s.cierre_pct >= 0.9 ? "medio" : "baja") : (s.caidas ? "baja" : ""))));
  } else {
    const o = [...lista].sort((a, b) => (inst ? b.inst - a.inst : b.vend - a.vend)).slice(0, 12);
    const maxV = Math.max(1, ...o.map(v => inst ? v.inst : v.vend));
    o.forEach((v, i) => caja.append(fila(v, PALETA[i % PALETA.length], n0(inst ? v.inst : v.vend), (inst ? v.inst : v.vend) / maxV, v.cuota ? "de " + n0(v.cuota) : "", "")));
  }
  if (!caja.children.length) caja.append(el("p", "bi-sub", "Sin datos para este filtro"));
  card.replaceChildren(card.firstChild, caja);
}

function pintarPend(card, n, hijos, t, sups) {
  const tramos = ["0 a 3 días", "4 a 7 días", "8 a 15 días", "16 a 30 días", "Más de 30 días"];
  const colores = ["#1E9E5A", "#8FC9A6", "#E8B04B", "#E8892B", "#D64535"];
  const ley = el("div", "bi-ley-h");
  tramos.forEach((k, i) => { const s = el("span"); const p = el("i"); p.style.background = colores[i]; s.append(p, document.createTextNode(k)); ley.append(s); });
  const filasDatos = (hijos.length && hijos[0].tramos ? hijos : [n]).filter(x => x.tramos);
  const max = Math.max(1, ...filasDatos.map(x => tramos.reduce((a, k) => a + (x.tramos[k] || 0), 0)));
  const filas = el("div", "bi-stack");
  for (const x of filasDatos) {
    const tot = tramos.reduce((a, k) => a + (x.tramos[k] || 0), 0);
    if (!tot) continue;
    const r = el("div", "bi-stack-fila");
    const pista = el("div", "bi-stack-pista"), bar = el("div", "bi-stack-bar"); bar.style.width = (tot / max * 100) + "%";
    tramos.forEach((k, i) => { if (x.tramos[k]) { const s = el("i"); s.style.flex = x.tramos[k]; s.style.background = colores[i]; s.title = k + ": " + x.tramos[k]; bar.append(s); } });
    pista.append(bar);
    const caidas = (x.tramos["8 a 15 días"] || 0) + (x.tramos["16 a 30 días"] || 0) + (x.tramos["Más de 30 días"] || 0);
    r.append(el("span", "bi-stack-lbl", x.nombre), pista, el("b", null, n0(tot)), el("small", "baja", n0(caidas) + " caídas"));
    filas.append(r);
  }
  const nombresSup = new Set(sups.map(s => s.nombre));
  const lista = el("div", "bi-mini-lista");
  const filtrada = t.pend_lista.filter(x => n.nivel === "total" || (n.nivel === "canal" ? x.canal === n.nombre : nombresSup.has(x.supervisor)));
  for (const x of filtrada.slice(0, 6)) { const it = el("div"); it.append(el("b", null, x.codigo), el("span", null, x.vendedor + " · " + x.canal), el("em", null, x.dias + " días")); lista.append(it); }
  card.replaceChildren(card.firstChild, ley, filas, el("h4", "bi-h4", "Más antiguas"), lista);
}

function pintarMix(card, n, antTxt) {
  const m = (n.mix || {}).mes || {}, a = (n.mix || {}).ant || {};
  const fila = el("div", "bi-mix-donas");
  const mini = (titulo, v, va, color) => {
    const c = el("div", "bi-mix-item");
    c.append(donut([{ v: v || 0, color }, { v: 1 - (v || 0), color: "#ECEBF5" }], pct0(v), titulo), el("small", null, cap(antTxt) + ": " + pct0(va)));
    return c;
  };
  fila.append(mini("Pangea", m.pangea, a.pangea, "#443F8F"), mini("Plan S/ 99", m.plan99, a.plan99, "#B88A0B"));
  const arpu = el("div", "bi-mix-item bi-arpu"); arpu.append(el("b", null, m.arpu ? "S/ " + Math.round(m.arpu) : "—"), el("span", null, "ARPU de lista"), el("small", null, cap(antTxt) + ": " + (a.arpu ? "S/ " + Math.round(a.arpu) : "—")));
  fila.append(arpu);
  const org = el("div", "bi-barras");
  for (const [k, v] of Object.entries(m.origen || {})) {
    const r = el("div", "bi-barra-fila simple");
    const bar = el("div", "bi-barra"); const i = el("i"); i.style.width = v * 100 + "%"; i.style.background = "#1F9BB0"; bar.append(i);
    r.append(el("span", "bi-barra-tx", k), bar, el("span", "bi-barra-val", pct0(v)));
    org.append(r);
  }
  card.replaceChildren(card.firstChild, fila, el("h4", "bi-h4", "Origen"), org);
}

// ---- comparativa para compartir (tabla, Excel, copiar)
function filasComparativa(n, hijos) {
  const fila = x => {
    const h = x.hora || {};
    const hi = h.inst || {};
    return [x.nombre, x.cuota || "", x.inst, x.vs_ant === null || x.vs_ant === undefined ? "" : pctS(x.vs_ant), x.cuota ? pct0(x.avance) : "",
            x.cierre, x.cuota ? pct0(x.cierre_pct) : "", x.vend, x.vs_ant_v === null || x.vs_ant_v === undefined ? "" : pctS(x.vs_ant_v),
            x.pend + x.caidas, x.caidas, hi.n_hoy === undefined ? "" : hi.n_hoy, hi.n_hoy === undefined ? "" : (hi.n_hoy - hi.n_ayer_hora >= 0 ? "+" : "") + (hi.n_hoy - hi.n_ayer_hora)];
  };
  const orden = [...hijos].sort((a, b) => (b.cierre_pct || 0) - (a.cierre_pct || 0) || b.inst - a.inst);
  return { cuerpo: orden.map(fila), total: fila({ ...n, nombre: n.nivel === "total" ? "Total" : "Total " + n.nombre }) };
}

function bloqueComparativa(card, n, hijos, t, antTxt, titulo) {
  const H = t.horas.inst;
  const cab = ["", "Cuota", "Instaladas", "vs " + antTxt, "Avance", "Cierre a este ritmo", "Cierre %", "Ventas", "Ventas vs " + antTxt,
               "Por instalar", "Caídas", "Hoy " + H.hoy + " " + H.hora, "vs " + H.ayer];
  const { cuerpo, total } = filasComparativa(n, hijos);
  const tabla = el("table", "tabla-simple bi-comp");
  const thead = el("thead"), trh = el("tr");
  cab.forEach((c, i) => trh.append(el("th", i ? "c" : null, c)));
  thead.append(trh);
  const tbody = el("tbody");
  const color = (txt, i) => {
    if (typeof txt !== "string") return "";
    if ([3, 8, 12].includes(i)) return txt.startsWith("+") ? "ok" : txt.startsWith("-") ? "mal" : "";
    if (i === 6 && txt.endsWith("%")) { const v = parseInt(txt, 10); return v >= 100 ? "ok" : v >= 90 ? "medio" : "mal"; }
    return "";
  };
  for (const f of [...cuerpo, total]) {
    const tr = el("tr", f === total ? "niv-total" : null);
    f.forEach((v, i) => tr.append(td(typeof v === "number" ? n0(v) : (v === "" ? "—" : v), (i ? "c " : "") + color(v, i))));
    tbody.append(tr);
  }
  tabla.append(thead, tbody);
  const base = [cab, ...cuerpo, total];
  const nombreArchivo = "Comparativa " + titulo.replace(/[^\wÁÉÍÓÚáéíóúÑñ ]+/g, "").trim() + " " + t.corte_inst.slice(0, 10).replace(/\./g, "-");
  const mensaje = el("span", "bi-copiado");
  const avisar = txt => { mensaje.textContent = txt; setTimeout(() => { mensaje.textContent = ""; }, 2500); };
  const bExcel = el("button", "bi-btn", "Descargar Excel"); bExcel.type = "button";
  bExcel.addEventListener("click", () => {
    const esc = v => { const s = String(v ?? ""); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const csv = "sep=;\r\n" + [["Tablero de venta · " + titulo + " · Instaladas al " + t.corte_inst + " · Ventas al " + t.corte_venta], ...base]
      .map(f => f.map(esc).join(";")).join("\r\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const a = el("a"); a.href = URL.createObjectURL(blob); a.download = nombreArchivo + ".csv"; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  const bCopiar = el("button", "bi-btn", "Copiar tabla"); bCopiar.type = "button";
  bCopiar.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(base.map(f => f.join("\t")).join("\n")); avisar("Tabla copiada: pégala en Excel o en un correo"); }
    catch (e) { avisar("No se pudo copiar"); }
  });
  const bWsp = el("button", "bi-btn", "Copiar para WhatsApp"); bWsp.type = "button";
  bWsp.addEventListener("click", async () => {
    const lin = f => "• *" + f[0] + "*: " + n0(f[2]) + (f[1] ? " de " + n0(f[1]) + " (" + f[4] + ")" : "") + (f[6] ? " · cierre " + f[6] : "") +
      (f[3] ? " · vs " + antTxt + " " + f[3] : "") + " · ventas " + n0(f[7]) + " · por instalar " + n0(f[9]) + " (" + n0(f[10]) + " caídas)";
    const txt = "*Tablero de venta · " + titulo + "*\nInstaladas al " + t.corte_inst + "\n\n" + [total, ...cuerpo].map(lin).join("\n");
    try { await navigator.clipboard.writeText(txt); avisar("Resumen copiado: pégalo en WhatsApp"); } catch (e) { avisar("No se pudo copiar"); }
  });
  const acciones = el("div", "bi-acciones"); acciones.append(bExcel, bCopiar, bWsp, mensaje);
  const caja = el("div", "tab-scroll"); caja.append(tabla);
  const h3 = card.firstChild.tagName === "H3" ? card.firstChild : card.firstChild.querySelector("h3");
  h3.textContent = "Comparativa · " + titulo;
  card.replaceChildren(card.firstChild, acciones, caja);
}

function tablaArbol(t, mirada, antTxt) {
  const cols = mirada === "inst"
    ? [["", ""], ["Cuota", "c"], ["Instaladas", "c"], ["Avance", "c"], ["Faltan", "c"], ["Lleva", "c"], ["Necesita", "c"], ["Cierre a este ritmo", "c"], ["vs " + antTxt, "c"]]
    : [["", ""], ["Vendidas", "c"], ["Instaladas", "c"], ["Por instalar (del mes)", "c"], ["Caídas +" + t.caida_dias + " días", "c"], ["% instalado", "c"], ["vs " + antTxt, "c"]];
  const tabla = el("table", "tabla-simple tab-arbol");
  const thead = el("thead"), tr = el("tr");
  for (const [h, c] of cols) tr.append(el("th", c || null, h));
  thead.append(tr);
  const tbody = el("tbody");
  const sem = p => p === null || p === undefined ? "" : p >= 1 ? "ok" : p >= 0.9 ? "medio" : "mal";
  const celdas = n => mirada === "inst" ? [
    td(n0(n.cuota), "c tenue"), td(n0(n.inst), "c fuerte"), td(n.cuota ? pct0(n.avance) : "—", "c"), td(n0(n.faltan), "c"), td(n.lleva, "c"), td(n.necesita, "c"),
    td(n.cuota ? n0(n.cierre) + " (" + pct0(n.cierre_pct) + ")" : n0(n.cierre), "c " + sem(n.cierre_pct)),
    td(pctS(n.vs_ant), "c " + (n.vs_ant === null ? "tenue" : n.vs_ant >= 0 ? "ok" : "mal"))] : [
    td(n0(n.vend), "c fuerte"), td(n0(n.vend_inst), "c"), td(n0(n.vend_pend), "c"), td(n0(n.caidas), "c " + (n.caidas ? "mal" : "tenue")),
    td(n.pct_inst === null ? "—" : pct0(n.pct_inst), "c"), td(pctS(n.vs_ant_v), "c " + (n.vs_ant_v === null ? "tenue" : n.vs_ant_v >= 0 ? "ok" : "mal"))];
  const agregar = (n, nivel, visible) => {
    const f = el("tr", "niv-" + nivel); f.hidden = !visible;
    const nombre = el("div", "arbol-nombre"); nombre.style.paddingLeft = ["canal", "jefe", "supervisor", "vendedor"].indexOf(nivel) * 16 + "px";
    const hijos = [];
    if (n.hijos && n.hijos.length) {
      const b = el("button", "desplegar", "▸ " + n.nombre); b.type = "button";
      b.addEventListener("click", () => {
        const abrir = b.textContent.startsWith("▸");
        b.textContent = (abrir ? "▾ " : "▸ ") + n.nombre;
        const cerrar = filas => filas.forEach(([fila, sub, boton]) => { fila.hidden = true; if (boton) boton.textContent = "▸ " + boton.textContent.slice(2); cerrar(sub); });
        if (abrir) hijos.forEach(([fila]) => { fila.hidden = false; }); else cerrar(hijos);
      });
      nombre.append(b); f.append(td(nombre), ...celdas(n)); tbody.append(f);
      for (const h of n.hijos) hijos.push(agregar(h, h.nivel, false));
      return [f, hijos, b];
    }
    nombre.append(el("span", null, n.nombre)); f.append(td(nombre), ...celdas(n)); tbody.append(f);
    return [f, hijos, null];
  };
  const ft = el("tr", "niv-total"); const nt = el("div", "arbol-nombre"); nt.append(el("b", null, "Total")); ft.append(td(nt), ...celdas(t.total)); tbody.append(ft);
  for (const c of t.arbol) agregar(c, "canal", true);
  tabla.append(thead, tbody);
  const caja = el("div", "tab-scroll"); caja.append(tabla);
  const lista = el("div", "tab-scroll");
  lista.append(tablaSimple([["Código", "c"], ["Venta", "c"], ["Días", "c"], ["Canal"], ["Supervisor"], ["Vendedor"], ["Distrito"], ["Red", "c"]],
    t.pend_lista.slice(0, 80).map(x => { const f = el("tr"); f.append(td(x.codigo, "c mono"), td(x.venta, "c"), td(n0(x.dias), "c mal"), td(x.canal), td(x.supervisor, "tenue"), td(x.vendedor), td(x.distrito, "tenue"), td(x.red, "c")); return f; })));
  const out = el("div");
  out.append(caja, el("h4", "bi-h4", "Ventas por instalar más antiguas"), lista);
  return out;
}

cargar();
