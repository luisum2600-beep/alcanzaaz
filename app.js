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
  ubicacion: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z",
  embudo: "M4.25 5.61C6.27 8.2 10 13 10 13v6c0 .55.45 1 1 1h2c.55 0 1-.45 1-1v-6s3.72-4.8 5.74-7.39c.51-.66.04-1.61-.79-1.61H5.04c-.83 0-1.3.95-.79 1.61z",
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
function salir() { if (typeof MiRuta !== "undefined") MiRuta.salir(); if (typeof Acelerador !== "undefined") Acelerador.salir(); try { localStorage.removeItem(GUARDADO); } catch (e) { /* nada que borrar */ } lado.replaceChildren(); document.getElementById("salir").hidden = true; llaveActual = null; document.body.classList.remove("en-tablero"); const bt = document.getElementById("btn-tablero"); if (bt) bt.remove(); const bm = document.getElementById("btn-mapa"); if (bm) bm.remove(); document.body.classList.remove("en-mapa"); const ac = document.getElementById("actualizado"); if (ac) ac.remove(); const bz = document.getElementById("buzon-btn"); if (bz) bz.remove(); panelCache = null; convocatoriaCache = null; const im = document.getElementById("inv-modal"); if (im) im.remove(); login(); }

// la llave sale del usuario y la clave; el archivo se llama con su SHA-256 (igual que el script que publica)
async function llaveDe(usuario, clave) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(clave.toUpperCase()), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", iterations: 310000,
    salt: new TextEncoder().encode("alcanzaaz:" + usuario.toLowerCase()) }, base, 256);
  return new Uint8Array(bits);
}

async function abrir(llave, carpeta) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", llave));
  const id = Array.from(hash, b => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
  const r = await fetch((carpeta || "data/") + id + ".json?t=" + Date.now(), { cache: "no-store" });  // ?t= evita la copia de 10 minutos del CDN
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
      if (!d) return login("Usuario no encontrado.");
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
  const avisoCierre = typeof Incentivos !== "undefined" && Incentivos.bloqueCierre ? Incentivos.bloqueCierre(d) : null;   // cierre de mes, a quien está cerca (31.12.2026)
  if (avisoCierre) jug.append(avisoCierre);   // dentro de la ficha: no mueve la grilla del vendedor
  const semanalV = typeof Incentivos !== "undefined" && Incentivos.bloqueSemanal ? Incentivos.bloqueSemanal(d) : null;   // incentivo semanal de enero (31.12.2026)
  if (semanalV) jug.append(semanalV);
  const bonoDia = typeof Incentivos !== "undefined" && Incentivos.bloqueDia ? Incentivos.bloqueDia(d) : null;   // bono diario de fin de año (30.12.2026)
  if (bonoDia) nodos.push(bonoDia);
  const avisoV = d.pendiente ? el("div", "aviso ancha", "Tu avance de " + d.mes.toLowerCase() + " se carga apenas llegue el primer reporte de instalaciones. Tu cuota y tu nivel ya están listos.") : null;
  const filaAv = filaAvance(d, v.avance ? { yo: v.avance, miembros: null } : null, avisoV);
  const bonoTop = bloqueBono(d);
  if (filaAv && bonoTop) filaAv.prepend(bonoTop);
  if (filaAv) nodos.push(filaAv); else if (avisoV) nodos.push(avisoV);
  if (!filaAv && bonoTop) nodos.push(bonoTop);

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
  const bp = bloqueProgramadas(d, v);
  if (bp) nodos.push(bp);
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
    ESQ ? ["trofeo", t.ganando + " de " + n, "ya cobran comisión"] : ["trofeo", t.ganando + " de " + n, "ya cobran acelerador"],
    ESQ ? ["escudo", (t.cumplen || 0) + " de " + n, "ya cumplen su cuota"]
      : ["escudo", d.pendiente ? "—" : t.cumplen_fiberlux + " de " + n, "cumplen el " + pct(d.reglas.min_fiberlux) + " Fiberlux"],
    d.pendiente ? ["diana", String(t.cuota), "instalaciones de cuota en el mes"] : ["sube", (dif > 0 ? "+" : "") + dif, "esta semana vs la pasada"],
    ["regalo", soles(ganado), ESQ ? "comisión estimada del mes" : "acelerador ganado"],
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
    el("small", null, (conSup ? v.supervisor + " · " : "") + (ESQ ? (v.comision && v.comision.total ? "Comisión estimada · " + soles(v.comision.unit) + " por instalada"
      : v.comision && v.comision.nuevo ? "Nuevo · " + soles(v.comision.unit) + " por venta" : "Aún sin comisión")
      : (esVert(v) ? "Grupo " : "Nivel ") + v.nivel + " · " + soles(v.unitario) + " por venta")));
  quien.append(el("div", "avatar " + MEDALLA[v.nivel][1], iniciales(v.nombre)), tx);
  const prog = el("div", "progreso");
  const cab = el("div", "progreso-cab");
  cab.append(el("b", null, v.instalaciones + " / " + v.cuota), el("span", null, v.faltan ? "le faltan " + v.faltan : "cuota cumplida"));
  prog.append(cab, barraXP(v.instalaciones, v.cuota, v.instalaciones >= v.cuota ? "lleno fino" : "fino"));
  const datos = el("div", "datos");
  if (!d.pendiente) datos.append(chipSemana(v.sem_act, v.sem_ant));
  if (ESQ) { if (v.comision && v.comision.mitad) datos.append(chip("Semana bajo 2", "mal")); }
  else {
    datos.append(v.instalaciones ? chip("Fiberlux " + pct(v.pct_fiberlux), v.cumple_fiberlux ? "bien" : "mal") : chip("Fiberlux —"));
    if (v.plan99) datos.append(chip("S/ 99: " + v.plan99, "oro"));
  }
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
      ESQ ? chip((s.cumplen || 0) + " en cuota", s.cumplen ? "bien" : "") : chip("Fiberlux " + (d.pendiente ? "—" : s.cumplen_fiberlux + " de " + s.vendedores)));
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
  cab.append(quien);
  if (!ESQ) cab.append(mezclaNiveles(d.vendedores));
  nodos.push(cab);
  const avisoE = d.pendiente ? el("div", "aviso ancha", "El avance de " + d.mes.toLowerCase() + " se carga apenas llegue el primer reporte de instalaciones. Las cuotas y los niveles ya están listos.") : null;
  const filaAv = filaAvance(d, avanceEquipo(d), avisoE);
  if (filaAv) nodos.push(filaAv); else if (avisoE) nodos.push(avisoE);
  // Luis (29.12.2026): los tres incentivos juntos, con alcance, avance y la apertura jefe › supervisor › vendedor
  // (incentivos.js). Reemplaza la tabla suelta del acelerador de los mejores; el mapa de los planos sigue abajo.
  const incEq = typeof Incentivos !== "undefined" ? Incentivos.bloqueEquipo(d) : bloqueBonoEquipo(d);
  if (incEq) nodos.push(incEq);
  const acEq = bloqueAceleradorEquipo(d);
  if (acEq) nodos.push(acEq);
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
      } else if (clave === "adherencia" || clave === "consultas" || clave === "traccar" || clave === "convocatoria" || clave === "senal" || clave === "aviso") {
        vista = el("div", "vacio", "Cargando…");
        const leer = clave === "traccar" || clave === "senal" ? leerTraccar : clave === "convocatoria" ? leerConvocatoria : clave === "aviso" ? AvisoMes.leer : leerPanel;
        const pedir = forzar => leer(d, forzar).then(p => {
          if (actual !== clave) return;
          caja.replaceChildren(!p ? el("div", "vacio", "No pudimos cargar la información. Intenta en un momento.")
            : clave === "convocatoria" ? vistaConvocatoria(d, p, () => pedir(true))
            : clave === "aviso" ? AvisoMes.vistaEquipo(d, p, () => pedir(true))
            : clave === "senal" ? vistaSenal(d, p, () => pedir(true))
            : clave === "adherencia" ? vistaAdherencia(d, p, () => pedir(true))
            : clave === "traccar" ? vistaAdherencia(d, p, () => pedir(true), true) : vistaConsultas(d, p, () => pedir(true)));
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
      .concat(d.lector || d.equipo ? [["senal", "Ubicación por día"], ["adherencia", "Adherencia"], ["traccar", "Traccar"], ["consultas", "Consultas"]] : [])
      .concat(d.convocatoria ? [["convocatoria", "Convocatoria"]] : [])
      .concat(typeof AvisoMes !== "undefined" && AvisoMes.disponible(d) ? [["aviso", "Aviso diario"]] : []);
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
  } else if (d.equipo) {
    // supervisor: su equipo y la adherencia de sus vendedores (Luis, 10.12.2026)
    const pest = el("div", "pestanas");
    const pintarSup = clave => {
      for (const b of pest.children) b.classList.toggle("activa", b.dataset.k === clave);
      if (clave === "vendedor") { caja.replaceChildren(listaJugadores(d)); return; }
      caja.replaceChildren(el("div", "vacio", "Cargando…"));
      const traccar = clave === "traccar", senal = clave === "senal", aviso = clave === "aviso";
      const pedir = forzar => (aviso ? AvisoMes.leer(d, forzar) : traccar || senal ? leerTraccar(d, forzar) : leerPanel(d, forzar)).then(p => {
        if (!pest.querySelector(".activa") || pest.querySelector(".activa").dataset.k !== clave) return;
        caja.replaceChildren(!p ? el("div", "vacio", "No pudimos cargar la información. Intenta en un momento.")
          : aviso ? AvisoMes.vistaEquipo(d, p, () => pedir(true))
          : senal ? vistaSenal(d, p, () => pedir(true)) : vistaAdherencia(d, p, () => pedir(true), traccar));
      });
      pedir(false);
    };
    const pestSup = [["vendedor", "Por vendedor"], ["senal", "Ubicación por día"], ["adherencia", "Adherencia"], ["traccar", "Traccar"]]
      .concat(typeof AvisoMes !== "undefined" && AvisoMes.disponible(d) ? [["aviso", "Aviso diario"]] : []);
    for (const [k, txt] of pestSup) {
      const b = el("button", null, txt); b.type = "button"; b.dataset.k = k;
      b.addEventListener("click", () => pintarSup(k));
      pest.append(b);
    }
    h2.append(pest);
    tb.append(caja);
    pintarSup("vendedor");
  } else {
    caja.append(listaJugadores(d));
    tb.append(caja);
  }
  nodos.push(tb);
  nodos.push(pie(d));
  app.replaceChildren(...nodos);
}

// ------------------------------------------------------------------------------------- mi avance del mes (preventas, programadas e instaladas)
// Cada métrica llega como [mes a la fecha, hoy, ayer a la misma hora, al día D, al día D del mes pasado, al día D de hace dos meses];
// D es el último día cerrado (ayer), así la comparación con los meses anteriores es siempre de días completos.
const AV_METRICAS = [["pre", "Preventas", "registradas en el SIG"], ["prog", "Programadas", "con cupo de instalación"], ["inst", "Instaladas", "ejecutadas en Scord"]];
const AV_I = { mtd: 0, hoy: 1, ayer: 2, act: 3, m1: 4, m2: 5 };

function sumarAvance(lista) {
  const out = {};
  for (const [k] of AV_METRICAS) out[k] = [0, 0, 0, 0, 0, 0];
  for (const a of lista) for (const [k] of AV_METRICAS) (a[k] || []).forEach((x, i) => { out[k][i] += x || 0; });
  const dias = Math.max(0, ...lista.map(a => (a.diario && a.diario.inst || []).length));
  out.diario = {};
  for (const [k] of AV_METRICAS) {
    out.diario[k] = Array(dias).fill(0);
    for (const a of lista) ((a.diario && a.diario[k]) || []).forEach((x, i) => { out.diario[k][i] += x || 0; });
  }
  return out;
}

// supervisor: sus asesores; jefe: sus supervisores; gerencia: sus jefes
function avanceEquipo(d) {
  const con = d.vendedores.filter(v => v.avance);
  if (!d.avance_meta || !con.length) return null;
  const por = d.alcance === "gerencia" ? "jefe" : d.alcance === "jefe" ? "supervisor" : "nombre";
  const grupos = new Map();
  for (const v of con) {
    const k = v[por];
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(v.avance);
  }
  const miembros = [...grupos].map(([nombre, l]) => ({ nombre, av: sumarAvance(l), n: l.length }));
  const titulo = por === "jefe" ? "Por jefe" : por === "supervisor" ? "Por supervisor" : "Por asesor";
  return { yo: sumarAvance(con.map(v => v.avance)), miembros, titulo, porPersona: por === "nombre" };
}

const varPct = (a, b) => b ? a / b - 1 : null;

function flecha(a, b, txt) {
  const s = el("span", "av-flecha " + (a > b ? "sube" : a < b ? "baja" : "igual"));
  s.textContent = (a > b ? "▲ " : a < b ? "▼ " : "= ") + txt;
  return s;
}

// la frase de cómo va: se compara lo instalado hasta ayer con el mes pasado a la misma altura
function fraseAvance(m, av, esEquipo) {
  const tu = esEquipo ? "El equipo" : "Vas";
  const act = av.inst[AV_I.act], ant = av.inst[AV_I.m1];
  const s = n => n + (n === 1 ? " instalada" : " instaladas");
  if (!act && !ant) {
    const p = av.pre[AV_I.mtd];
    return { tono: "", txt: p ? (esEquipo ? "El equipo lleva " : "Llevas ") + p + (p === 1 ? " preventa" : " preventas") + " este mes. Ahora a convertirlas en instaladas."
      : (esEquipo ? "El equipo aún no registra preventas este mes." : "Aún no registras preventas este mes. ¡La primera de hoy te pone en juego!") };
  }
  if (act > ant) return { tono: "sube", txt: (esEquipo ? "El equipo va mejor que en " : "Vas mejor que en ") + m.m1 + ": " + s(act) + " contra " + ant + " a esta altura del mes." };
  if (act < ant) return { tono: "baja", txt: (esEquipo ? "El equipo va debajo de " : "Vas debajo de ") + m.m1 + ": " + s(act) + " contra " + ant + ". Con " + (ant - act) + " más lo igual" + (esEquipo ? "a." : "as.") };
  return { tono: "igual", txt: (esEquipo ? "El equipo va igual que en " : "Vas igual que en ") + m.m1 + ": " + s(act) + " a esta altura del mes." };
}

// el camino de la venta: preventas → programadas → instaladas, con lo de hoy
function caminoAvance(a, m, esEquipo) {
  const c = el("div", "avs-camino");
  c.append(el("div", "avs-tit", (esEquipo ? "El equipo lleva en " : "Llevas en ") + m.mes));
  AV_METRICAS.forEach(([k, nombre], i) => {
    if (i) c.append(el("div", "avs-flecha", "→"));
    const paso = el("div", "avs-paso avs-" + k);
    const hoy = a[k][AV_I.hoy], ayer = a[k][AV_I.ayer];
    paso.append(el("span", "avs-nom", nombre), el("b", "avs-n", String(a[k][AV_I.mtd])),
      el("span", "avs-hoy" + (hoy > ayer ? " sube" : ""), "hoy " + hoy + " · ayer " + ayer));
    c.append(paso);
  });
  return c;
}

// tabla de 3 meses, cada uno hasta la misma altura: el mismo día de venta y la misma hora (incluye el día en curso)
function tablaAvance(m, a) {
  const t = el("table", "avs-tabla");
  const cab = el("tr");
  cab.append(el("th", null, "Al día " + m.dv + " de venta, " + m.hora + " h"), ...AV_METRICAS.map(([k, n]) => el("th", k === "inst" ? "marco-i" : null, n)));
  t.append(cab);
  for (const [lbl, hasta, i, cls] of [[m.mes_c, m.hasta.act, AV_I.act, "act"], [m.m1_c, m.hasta.m1, AV_I.m1, ""], [m.m2_c, m.hasta.m2, AV_I.m2, ""]]) {
    const tr = el("tr", cls);
    const td = el("td");
    td.append(el("b", null, lbl), el("small", null, " al " + hasta));
    tr.append(td, ...AV_METRICAS.map(([k]) => el("td", "num" + (k === "inst" ? " marco-i" : ""), String(a[k][i]))));
    t.append(tr);
  }
  // variación de este mes contra cada mes anterior, en unidades y en %
  for (const [lbl, i] of [["vs " + m.m1_c, AV_I.m1], ["vs " + m.m2_c, AV_I.m2]]) {
    const tr = el("tr", "var");
    tr.append(el("td", null, lbl));
    for (const [k] of AV_METRICAS) {
      const act = a[k][AV_I.act], ant = a[k][i], dif = act - ant;
      const c = el("td", "num " + (dif > 0 ? "sube" : dif < 0 ? "baja" : "") + (k === "inst" ? " marco-i" : ""));
      c.append(el("b", null, (dif > 0 ? "▲ +" : dif < 0 ? "▼ " : "= ") + (dif || "")),
        el("small", null, ant ? " " + (dif > 0 ? "+" : "") + Math.round((act / ant - 1) * 100) + "%" : (act ? " nuevo" : "")));
      tr.append(c);
    }
    t.append(tr);
  }
  return t;
}

function listaAvance(m, eq) {
  const caja = el("details", "av-lista");
  caja.open = !esCelular() || eq.miembros.length <= 8;
  const sum = el("summary");
  sum.append(el("span", null, eq.titulo + " · " + eq.miembros.length), el("small", null, "de más a menos instaladas · vs: instaladas a la misma altura"));
  const t = el("table", "avs-tabla avs-miembros");
  const cab = el("tr");
  cab.append(el("th", null, eq.porPersona ? "Asesor" : "Equipo"), el("th", null, "Prev."), el("th", null, "Prog."), el("th", null, "Inst."), el("th", null, "vs " + m.m1_c), el("th", null, "vs " + m.m2_c));
  t.append(cab);
  const orden = [...eq.miembros].sort((x, y) => y.av.inst[AV_I.mtd] - x.av.inst[AV_I.mtd] || y.av.pre[AV_I.mtd] - x.av.pre[AV_I.mtd] || x.nombre.localeCompare(y.nombre));
  for (const p of orden) {
    const tr = el("tr");
    const quien = el("td");
    quien.append(el("b", null, p.nombre), eq.porPersona ? "" : el("small", null, " " + p.n + (p.n === 1 ? " asesor" : " asesores")));
    const vsDe = i => { const act = p.av.inst[AV_I.act], ant = p.av.inst[i];
      return el("td", "num " + (act > ant ? "sube" : act < ant ? "baja" : ""), act > ant ? "▲ +" + (act - ant) : act < ant ? "▼ " + (act - ant) : "="); };
    tr.append(quien, el("td", "num", String(p.av.pre[AV_I.mtd])), el("td", "num", String(p.av.prog[AV_I.mtd])), el("td", "num fuerte marco-i", String(p.av.inst[AV_I.mtd])),
      vsDe(AV_I.m1), vsDe(AV_I.m2));
    t.append(tr);
  }
  caja.append(sum, t);
  return caja;
}

// diario del mes: un día por fila, del más reciente al primero; se ven los últimos 7 y el resto al abrir
const DIA_SEM = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
function diarioAvance(d, m, a, esEquipo) {
  const dd = a.diario;
  if (!dd || !dd.inst || !dd.inst.length) return null;
  const [y, mm] = [Number(d.avance_meta.anio || new Date().getFullYear()), MESES_N[m.mes]];
  const caja = el("details", "av-lista avs-diario");
  caja.open = true;
  const sum = el("summary");
  sum.append(el("span", null, esEquipo ? "Diario del equipo" : "Mi diario de ventas"), el("small", null, "día por día de " + m.mes));
  const t = el("table", "avs-tabla");
  const cab = el("tr");
  cab.append(el("th", null, "Día"), ...AV_METRICAS.map(([, n]) => el("th", null, n)));
  t.append(cab);
  const n = dd.inst.length;
  for (let i = n - 1; i >= 0; i--) {
    const f = new Date(y, mm - 1, i + 1);
    const tr = el("tr", (i === n - 1 ? "act" : "") + (i < n - 7 ? " viejo" : "") + (f.getDay() === 0 ? " dom" : ""));
    const td = el("td");
    td.append(el("b", null, DIA_SEM[f.getDay()] + " " + String(i + 1).padStart(2, "0")), i === n - 1 ? el("small", null, " hoy") : "");
    tr.append(td, ...AV_METRICAS.map(([k]) => el("td", "num" + (k === "inst" ? " fuerte" : ""), String(dd[k][i] || 0))));
    t.append(tr);
  }
  caja.append(sum, t);
  if (n > 7) {
    const ver = el("button", "avs-ver", "Ver todo el mes");
    ver.type = "button";
    ver.addEventListener("click", () => { caja.classList.toggle("todo"); ver.textContent = caja.classList.contains("todo") ? "Ver solo los últimos 7 días" : "Ver todo el mes"; });
    caja.append(ver);
  }
  return caja;
}
const MESES_N = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };

// bloque "Mi avance del mes" (o "Avance del equipo"); devuelve null si el paquete aún no trae estos datos
function filaAvance(d, eq, aviso) {
  const m = d.avance_meta;
  if (!m || !eq) return null;
  const esEquipo = d.tipo !== "vendedor";
  const fila = el("div", "avance-fila ancha");
  if (aviso) fila.append(aviso);
  const b = bloque("avance", (esEquipo ? "Avance del equipo en " : "Mi avance de ") + m.mes, "sube");
  const fr = fraseAvance(m, eq.yo, esEquipo);
  const cuerpo = el("div", "avs-cuerpo");
  cuerpo.append(caminoAvance(eq.yo, m, esEquipo));
  if (m.dia) cuerpo.append(tablaAvance(m, eq.yo));
  b.append(el("div", "av-frase " + fr.tono, fr.txt), cuerpo);
  const dia = diarioAvance(d, m, eq.yo, esEquipo);
  if (dia) b.append(dia);
  if (eq.miembros && eq.miembros.length) b.append(listaAvance(m, eq));
  b.append(el("div", "nota", "Preventas: lo que registras en el SIG. Programadas: las que ya tienen fecha de instalación. Instaladas: las que se instalaron." +
    (m.dia ? " La tabla compara cada mes hasta el mismo día de venta (" + m.dv + ") y la misma hora, contando hoy." : "")));
  fila.append(b);
  return fila;
}

// ------------------------------------------------------------------------------------- oferta y niveles
// ------------------------------------------------------------------------------------- mes a la vista (31.12.2026)
// Luis: "mostrar arriba un mes para ver qué información se está mostrando; diciembre que quede como foto y un botón que
// cambie a enero". El script 36 deja la copia de cada paquete en mes/<AAAA-MM>/ con el mismo nombre y la misma llave.
let ESQ = null;           // mes del esquema de comisiones de 2027 del paquete a la vista ("2027-01"), o null
let paqueteVivo = null;   // el paquete del mes en curso, para volver desde la foto
const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const mesAnterior = am => { const [y, m] = am.split("-").map(Number); return m === 1 ? (y - 1) + "-12" : y + "-" + String(m - 1).padStart(2, "0"); };
const rotuloMes = am => { const [y, m] = am.split("-").map(Number); const t = MESES_LARGOS[m - 1]; return t.charAt(0).toUpperCase() + t.slice(1) + " " + y; };

function selectorMes(d, ops) {
  const viejo = document.getElementById("mes-sel");
  if (viejo) viejo.remove();
  const foto = !!(ops && ops.foto);
  if (!foto) paqueteVivo = d;
  const vivo = paqueteVivo;
  if (!vivo || !vivo.esquema || !llaveActual || vivo.solo_tablero) return;
  const previo = mesAnterior(vivo.esquema);
  const caja = el("div", "mes-sel ancha");
  caja.id = "mes-sel";
  const b1 = el("button", foto ? "activa" : null, rotuloMes(previo) + " · foto");
  const b2 = el("button", foto ? null : "activa", rotuloMes(vivo.esquema));
  b1.type = b2.type = "button";
  b1.hidden = true;   // solo si existe la foto de ese mes para esta persona
  caja.hidden = !foto; // sin foto (Call directo, ingresos nuevos) no hay nada que elegir: no sale el selector
  caja.append(el("span", "mes-sel-t", "Mes a la vista"), b1, b2);
  if (foto) caja.append(el("span", "mes-sel-n", "Foto al cierre de " + rotuloMes(previo).split(" ")[0].toLowerCase() + ": no cambia."));
  const jug = app.querySelector(".jugador");
  if (jug) jug.prepend(caja); else app.prepend(caja);
  const llave = llaveActual;
  const cargarFoto = () => abrir(llave, "mes/" + previo + "/").catch(() => null);
  if (foto) b1.hidden = false; else cargarFoto().then(p => { if (p && document.getElementById("mes-sel") === caja) b1.hidden = caja.hidden = false; });
  b1.addEventListener("click", async () => {
    if (foto) return;
    b1.disabled = true;
    const p = await cargarFoto();
    b1.disabled = false;
    if (p) { mostrar(p, { foto: true, sinRegistro: true }); window.scrollTo(0, 0); }
  });
  b2.addEventListener("click", () => { if (foto) { mostrar(vivo, { sinRegistro: true }); window.scrollTo(0, 0); } });
}

// equipos desde enero 2027: lo que se gana es la comisión estimada del mes (comision_mes del script 36), no el acelerador
function adaptarEquipo27(d) {
  const com = v => (v.comision && v.comision.total) || 0;
  const vendedores = d.vendedores.map(v => ({ ...v, ganado_total: com(v), cuota: v.cuota_mes || v.cuota,
    faltan: Math.max(0, (v.cuota_mes || v.cuota) - v.instalaciones) }));
  const agrupar = (lista, clave) => (lista || []).map(s => {
    const vs = vendedores.filter(v => v[clave] === s[clave]);
    if (!vs.length) return s;
    return { ...s, ganado: vs.reduce((a, v) => a + v.ganado_total, 0), ganando: vs.filter(v => v.ganado_total > 0).length,
      cuota: vs.reduce((a, v) => a + v.cuota, 0), cumplen: vs.filter(v => v.instalaciones >= v.cuota).length };
  });
  const total = { ...d.total, cuota: vendedores.reduce((a, v) => a + v.cuota, 0), ganando: vendedores.filter(v => v.ganado_total > 0).length,
    cumplen: vendedores.filter(v => v.instalaciones >= v.cuota).length };
  return { ...d, vendedores, supervisores: agrupar(d.supervisores, "supervisor"), jefes: agrupar(d.jefes, "jefe"), total };
}

function mostrar(d, ops) {
  document.body.classList.remove("en-login");
  document.body.classList.remove("en-tablero");
  const foto = !!(ops && ops.foto);   // un mes cerrado, solo para mirar: sin registro, sin alertas ni ruta
  if (foto) d = { ...d, semanal: null, bono_dia: null };   // la foto no muestra incentivos que siguen corriendo
  ESQ = d.esquema || null;
  if (!(ops && ops.sinRegistro) && !foto) registrarIngreso(d);
  if (!foto) invitacion(d);
  if (d.solo_tablero) {   // jefe sin vendedores en el padrón de cuotas (p. ej. Call center y CCI): entra directo a su tablero
    botonTablero(d);
    document.body.classList.add("en-tablero");
    vistaTablero();
    return;
  }
  botonBuzon(d);
  botonTablero(d);
  if (d.tipo === "vendedor") (ESQ && typeof Comision !== "undefined" ? Comision.vistaVendedor(d) : vistaVendedor(d)); else vistaEquipo(ESQ ? adaptarEquipo27(d) : d);
  selectorMes(d, ops);
  if (foto) { lado.replaceChildren(panelNiveles(d, d.tipo === "vendedor" ? d.vendedor.nivel : null)); if (d.canal === "Verticales") { aMeta(app); aMeta(lado); } return; }
  if (d.tipo === "vendedor" && typeof AvisoMes !== "undefined") AvisoMes.mostrar(d);   // aviso del incentivo vigente, hasta que toca Leído (02.01.2027)
  if (d.tipo === "vendedor" && typeof Incentivos !== "undefined" && Incentivos.alertaCierre) Incentivos.alertaCierre(d);   // cierre de mes (31.12.2026), antes del de cada día
  if (d.tipo === "vendedor" && typeof Incentivos !== "undefined") Incentivos.recordatorioVendedor(d);   // una vez al día (29.12.2026)
  if (d.tipo === "vendedor" && typeof MiRuta !== "undefined") {
    // los 30 del acelerador (22.12.2026) ven sus 3 planos del acelerador en lugar de la ruta de la semana
    // el de fin de año terminó el 31.12: desde enero 2027 solo si sigue vigente por fecha (si no, la ruta de la semana)
    const hoyIso = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
    const acelVigente = !ESQ || !(d.acelerador && d.acelerador.hasta) || d.acelerador.hasta >= hoyIso;
    const conAcelerador = typeof Acelerador !== "undefined" && acelVigente ? Acelerador.montar(d).catch(() => false) : Promise.resolve(false);
    conAcelerador.then((ok) => { if (ok) MiRuta.ventana(d); else MiRuta.montar(d); });
  }
  const nivel = d.tipo === "vendedor" ? d.vendedor.nivel : null;
  // en el celular: dos botones que abren la oferta y los niveles; en la computadora van en la columna derecha
  const botones = el("div", "botones-info ancha");
  const escala = ESQ && d.tipo === "vendedor" && typeof Comision !== "undefined";   // desde enero 2027: la escala de comisión
  const oferta = d.oferta && !ESQ;
  const opciones = (oferta ? [["Power-up del mes", () => panelOferta(d)]] : [])
    .concat(escala ? [["Tu escala de comisión", () => Comision.panelEscala(d)]] : ESQ ? [] : [["Tabla de niveles", () => panelNiveles(d, nivel)]]);
  for (const [txt, fn] of opciones) {
    const b = el("button", "late", txt);
    b.addEventListener("click", () => abrirModal(fn()));
    botones.append(b);
  }
  if (opciones.length) app.insertBefore(botones, app.children[1] || null);
  lado.replaceChildren(...(oferta ? [panelOferta(d)] : []), ...(escala ? [Comision.panelEscala(d)] : ESQ ? [] : [panelNiveles(d, nivel)]));
  if (d.canal === "Verticales" && !ESQ) { aMeta(app); aMeta(lado); }   // desde enero 2027 Verticales también dice "cuota" (Luis, 02.01.2027)
  const der = document.querySelector("header .der");
  const viejo = document.getElementById("actualizado");
  if (viejo) viejo.remove();
  if (der && (d.dia_corte || d.ultima_instalacion)) {
    // dos cosas distintas: hasta cuándo llegan los datos y cuándo fue la última instalación
    const p = el("div", "actualizado");
    p.id = "actualizado";
    p.title = "Datos: hasta qué hora se bajó la información de los portales. Última instalación: el último trabajo registrado en Scord.";
    if (d.dia_corte) p.append(el("span", null, "Datos al "), el("b", null, d.dia_corte + " " + (d.hora_corte || "")));
    if (d.ultima_instalacion) {
      const corta = String(d.ultima_instalacion).replace(/\.\d{4}/, "").replace(" · ", " ");
      p.append(el("small", "act-ult", "última instalación " + corta));
    }
    der.prepend(p);
  }
  const s = document.getElementById("salir");
  s.hidden = false;
  s.onclick = salir;
  alertaSinVenta(d);
  const bu = bloqueUbicacion(d);
  if (bu) app.insertBefore(bu, app.querySelector(".pie") || null);
}

// ------------------------------------------------------------------------------------- alerta de días sin venta
// "Venta" = preventa registrada en el SIG. Sale una vez al día por usuario cuando hay más de 2 días de venta seguidos sin registrar.
const LIMITE_SIN_VENTA = 2;
function alertaSinVenta(d) {
  const hoy = new Date().toISOString().slice(0, 10);
  const clave = "alcanzaaz-sinventa-" + ((d.yo && d.yo.usuario) || d.nombre || (d.vendedor && d.vendedor.nombre)) + "-" + hoy;
  try { if (localStorage.getItem(clave)) return; } catch (e) { /* sin almacenamiento: se muestra igual */ }
  const dias = n => n + (n === 1 ? " día" : " días") + " de venta";
  const caja = el("div", "alerta-sv");
  if (d.tipo === "vendedor") {
    const a = d.vendedor.avance;
    if (!a || a.sin_dias <= LIMITE_SIN_VENTA) return;
    caja.append(el("div", "alerta-ico", "⏰"), el("h3", null, "Llevas " + (a.sin_dias >= 30 ? "más de 30 días" : dias(a.sin_dias)) + " sin registrar una preventa"),
      el("p", null, (a.ult_pre ? "Tu última preventa fue el " + a.ult_pre + ". " : "") + "Cada día sin venta te aleja de tu cuota y de tu acelerador. ¡Hoy es el día para cortar la racha!"));
  } else {
    const con = d.vendedores.filter(v => v.avance && v.avance.sin_dias > LIMITE_SIN_VENTA);
    if (!con.length) return;
    const t = el("table", "avs-tabla");
    const cab = el("tr");
    if (d.alcance === "supervisor") {
      cab.append(el("th", null, "Asesor"), el("th", null, "Días sin venta"), el("th", null, "Última preventa"));
      t.append(cab);
      for (const v of con.sort((x, y) => y.avance.sin_dias - x.avance.sin_dias)) {
        const tr = el("tr");
        tr.append(el("td", null, v.nombre), el("td", "num", v.avance.sin_dias >= 30 ? "30+" : String(v.avance.sin_dias)), el("td", "num", v.avance.ult_pre || "—"));
        t.append(tr);
      }
      caja.append(el("div", "alerta-ico", "⏰"), el("h3", null, con.length + (con.length === 1 ? " asesor lleva" : " asesores llevan") + " más de 2 días de venta sin registrar preventas"),
        el("p", null, "Habla hoy con " + (con.length === 1 ? "él o ella" : "ellos") + " y acompáñalos en campo."), t);
    } else {
      const por = new Map();
      for (const v of d.vendedores) {
        if (!por.has(v.supervisor)) por.set(v.supervisor, { total: 0, sin: 0 });
        const g = por.get(v.supervisor);
        g.total++;
        if (v.avance && v.avance.sin_dias > LIMITE_SIN_VENTA) g.sin++;
      }
      const filas = [...por].filter(([, g]) => g.sin).sort((x, y) => y[1].sin / y[1].total - x[1].sin / x[1].total);
      cab.append(el("th", null, "Supervisor"), el("th", null, "Asesores sin venta"), el("th", null, "De su equipo"));
      t.append(cab);
      for (const [sup, g] of filas) {
        const tr = el("tr", g.sin === g.total ? "todo-sin" : "");
        tr.append(el("td", null, sup + (g.sin === g.total ? " · todo el equipo" : "")), el("td", "num", String(g.sin)), el("td", "num", Math.round(g.sin / g.total * 100) + "%"));
        t.append(tr);
      }
      caja.append(el("div", "alerta-ico", "⏰"), el("h3", null, con.length + " asesores de " + filas.length + (filas.length === 1 ? " supervisor llevan" : " supervisores llevan") + " más de 2 días de venta sin registrar preventas"),
        el("p", null, "Primero los equipos con más gente parada."), t);
    }
  }
  caja.append(el("div", "nota", "Días de venta: lunes a sábado sin feriados, ya cerrados. Venta: preventa registrada en el SIG."));
  try { localStorage.setItem(clave, "1"); } catch (e) { /* nada */ }
  abrirModal(caja);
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

// mis programadas: cada orden con su fecha de programación y estado; pendientes primero
function bloqueProgramadas(d, v) {
  const lista = v.programadas;
  if (!lista) return null;
  const pend = lista.filter(x => x.pendiente), venc = lista.filter(x => x.vencida);
  const det = el("details", "bloque ancha ventas-det prog-det");
  const sum = el("summary");
  const tit = el("span", "ventas-tit");
  tit.append(icono("recibo"), el("span", null, "Mis programadas en " + d.mes.split(" ")[0].toLowerCase()));
  sum.append(tit, el("span", "chip " + (venc.length ? "mal" : pend.length ? "" : "bien"),
    pend.length ? pend.length + (pend.length === 1 ? " pendiente" : " pendientes") + (venc.length ? " · " + venc.length + " ya pasó su fecha" : "")
      : lista.length ? "todas instaladas" : "sin programadas"),
    el("span", "ventas-ver", lista.length ? "Ver detalle" : "Aún sin programadas"));
  det.append(sum);
  if (!lista.length) {
    det.append(el("div", "nota", "Aquí verás cada preventa que recibió fecha de instalación, con su orden de servicio y si ya se instaló."));
    return det;
  }
  const caja = el("div", "ventas-caja");
  if (venc.length) caja.append(el("div", "aviso-prog", "Tienes " + venc.length + (venc.length === 1 ? " orden que pasó su fecha" : " órdenes que pasaron su fecha") +
    " sin instalarse. Llama a tu cliente y pide a tu supervisor reprogramarla."));
  const t = el("table", "tabla-simple");
  const cab = el("tr");
  for (const [h, c] of [["Orden (OS)", "c"], ["Preventa", "c"], ["Programada para", "c"], ["Horario", "c"], ["Plan", ""], ["Distrito", ""], ["Estado", "c"]]) cab.append(el("th", c || null, h));
  const thead = el("thead"); thead.append(cab);
  const tbody = el("tbody");
  for (const x of lista) {
    const f = el("tr", x.vencida ? "vencida" : x.pendiente ? "pendiente" : "");
    f.append(el("td", "c mono", x.os || "—"), el("td", "c", x.preventa), el("td", "c fuerte", x.programada), el("td", "c", x.horario || "—"),
      el("td", null, x.plan || "—"), el("td", null, x.distrito || "—"),
      el("td", "c " + (x.vencida || x.anulada ? "mal" : x.pendiente ? "" : "ok"), x.estado + (x.vencida ? " · pasó su fecha" : "")));
    tbody.append(f);
  }
  t.append(thead, tbody);
  caja.append(t, el("div", "nota", "Programadas de este mes (por fecha en que recibieron cupo) y las pendientes del mes pasado. Instalada: la orden ya figura ejecutada en Scord."));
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
  // gerencia lee todo con su token; el jefe, solo su equipo (lista de usuarios firmada al publicar)
  if (!panelCache || forzar) panelCache = d.lector ? await llamarBuzon(d, "leer_panel", { p_token: d.lector })
    : d.equipo ? await llamarBuzon(d, "leer_equipo", { p_usuarios: d.equipo.usuarios, p_firma: d.equipo.firma }) : null;
  return panelCache;
}

// adherencia a Traccar (11.12.2026): quién aceptó y qué días mandó su ubicación; mismo token o lista firmada que leerPanel
let traccarCache = null;
async function leerTraccar(d, forzar) {
  if (!traccarCache || forzar) traccarCache = d.lector ? await llamarBuzon(d, "gps_adherencia", { p_token: d.lector })
    : d.equipo ? await llamarBuzon(d, "gps_adherencia", { p_usuarios: d.equipo.usuarios, p_firma: d.equipo.firma }) : null;
  return traccarCache;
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

// ------------------------------------------------------------------------------------- acelerador de los mejores (14.12.2026)
// Los 30 asesores de la reunión del 14.12 tienen una meta personal del 14 al 31 de diciembre y cobran S/ 50 por cada
// venta que la pasa. La meta viene congelada desde el publicador (bono_mejores.json); aquí solo se muestra el avance.
function bloqueBono(d) {
  const b = d.bono;
  if (!b) return null;
  const caja = bloque("ancha bono-top");
  const fila = el("div", "xp-cab");
  const activo = b.extra > 0;
  fila.append(el("div", "xp-titulo", activo ? "¡Ya estás cobrando el acelerador de los mejores!"
    : b.faltan === 1 ? "¡1 venta más y empiezas a cobrar!" : "Te faltan " + b.faltan + " para empezar a cobrar"),
    el("div", "xp-cuenta", b.lleva + " / " + b.meta));
  caja.append(el("div", "bono-cinta", b.titulo + " · del " + b.desde + " al " + b.hasta), fila,
    barraXP(b.lleva, b.meta, activo ? "lleno" : ""));
  caja.append(el("div", "xp-nota", activo ? "Llevas " + ventas(b.extra) + " sobre tu meta: " + soles(b.ganado) + "."
    : "Tu meta son " + ventas(b.meta) + ". Desde la venta número " + (b.meta + 1) + ", cada una te paga " + soles(b.bono) + "."));
  const stats = el("div", "stats");
  for (const [n, t] of [[b.meta, "tu meta"], [b.lleva, "llevas"], [soles(b.ganado), "ganado"]]) {
    const s = el("div"); s.append(el("b", null, String(n)), el("span", null, t)); stats.append(s);
  }
  const reglas = el("ul", "bono-reglas");
  for (const r of b.reglas) reglas.append(el("li", null, r));
  caja.append(stats, reglas);
  return caja;
}

function bloqueBonoEquipo(d) {
  const b = d.bono_equipo;
  if (!b) return null;
  const caja = bloque("ancha bono-equipo", b.titulo, "fuego");
  const conSup = b.asesores.some(a => a.supervisor !== b.asesores[0].supervisor);
  const filas = b.asesores.map(a => {
    const f = el("tr");
    f.append(td(a.nombre), ...(conSup ? [td(a.supervisor)] : []), td(a.meta, "c"), td(a.lleva, "c"),
      td(a.extra || "—", "c" + (a.extra ? " fuerte" : "")), td(a.ganado ? soles(a.ganado) : "—", "c"));
    return f;
  });
  const t = b.total, tr = el("tr", "total");
  tr.append(td("Total"), ...(conSup ? [td("")] : []), td(t.meta, "c"), td(t.lleva, "c"), td(t.extra, "c fuerte"), td(soles(t.ganado), "c"));
  filas.push(tr);
  caja.append(el("div", "nota", "Solo para los asesores invitados a la reunión del 14. Del " + b.desde + " al " + b.hasta +
    ", cada venta instalada que pasa su meta personal paga " + soles(b.bono) + ", se paga en enero. Si el cliente no sigue activo al mes 3, se descuenta esa venta. " +
    "8 de cada 10 de sus ventas tienen que ser Fiberlux. No se suma al acelerador de siempre: cada venta se paga una sola vez."),
    tablaSimple([["Asesor"], ...(conSup ? [["Supervisor"]] : []), ["Su meta", "c"], ["Lleva", "c"], ["Sobre la meta", "c"], ["Ganado", "c"]], filas));
  return caja;
}

// ------------------------------------------------------------------------------------- acelerador de fin de año (22.12.2026)
// Supervisores, jefes y gerencia ven a quiénes mandamos al acelerador y a qué planos (Luis: "los jefes y los supers deben
// poder ver qué vendedores estamos mandando"). Cada plano abre Google Maps. El monto es "hasta": cada instalada paga solo
// si ese día el vendedor tuvo 4 h de señal, y eso lo ve él en su AlcanZAAZ.
function nombreAc(n) {
  const [ap, no] = String(n || "").split(",").map(x => x.trim());
  const tit = x => x.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
  return no ? tit(no.split(/\s+/)[0] + " " + ap) : tit(ap || "");
}

// quién tocó "Acepto, entro al acelerador" (gps.acelerador_acepto): gerencia con su token, jefes y supervisores con su lista firmada
async function marcarAceptos(d, celdas, total) {
  const r = d.lector ? await llamarBuzon(d, "leer_acelerador_acepto", { p_token: d.lector }).catch(() => null)
    : d.equipo ? await llamarBuzon(d, "leer_acelerador_acepto", { p_usuarios: d.equipo.usuarios, p_firma: d.equipo.firma }).catch(() => null) : null;
  if (!r) { for (const [, c] of celdas) { c.textContent = "—"; } return; }
  let n = 0;
  for (const [u, c] of celdas) {
    const x = u ? r[String(u).replace(/^0+/, "")] : null;
    if (x) {
      n++;
      const t = new Date(x.creado).toLocaleString("es-PE", { timeZone: "America/Lima", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
      c.className = "c ac-si"; c.textContent = "Sí · " + t.replace("/", ".").replace(",", "");
    } else { c.className = "c tenue"; c.textContent = "Aún no"; }
  }
  total.textContent = n + " de " + celdas.length;
}

function bloqueAceleradorEquipo(d) {
  const b = d.acelerador_equipo;
  if (!b || !b.vendedores || !b.vendedores.length) return null;
  const caja = bloque("ancha bono-equipo ac-equipo", "Acelerador de fin de año", "rayo");
  // Luis (24.12.2026): "la vista de los planos aún no la veo, solo una lista que no me dice nada". Arriba las cifras, luego el
  // mapa con los planos de todos pintados por lo que ya pasó ahí, y la lista ordenada por quién avanza; todo se conecta.
  const vs = b.vendedores.map(v => ({ ...v, s: sumaDiasAc(v) }))
    .sort((x, y) => (y.instaladas || 0) - (x.instaladas || 0) || y.s[2] - x.s[2] || y.s[0] - x.s[0] || x.nombre.localeCompare(y.nombre));
  vs.forEach((v, i) => { v.n = i + 1; });
  const conSup = vs.some(v => v.supervisor !== vs[0].supervisor);
  const st = vs.reduce((a, v) => v.s.map((x, i) => a[i] + x), [0, 0, 0, 0]);
  const inst = vs.reduce((s, v) => s + (v.instaladas || 0), 0), hasta = vs.reduce((s, v) => s + (v.hasta || 0), 0);

  caja.append(el("div", "nota", "Del " + b.desde + " al " + b.hasta + ". Cada vendedor tiene 3 planos nuevos, cerca de donde ya vende. S/ 20 (500 Mbps) o S/ 40 " +
    "(1000 Mbps o más) por instalada en sus planos, vendida desde el " + b.desde + ", por Yape al cierre del día, con Traccar encendido toda la jornada."));
  const kpis = el("div", "ac-kpis");
  const okKpi = el("b", null, "…");
  const kpi = (valor, rot, cls) => { const k = el("div", "ac-kpi" + (cls ? " " + cls : "")); k.append(valor instanceof Node ? valor : el("b", null, valor), el("span", null, rot)); return k; };
  kpis.append(kpi(okKpi, "aceptaron"), kpi(quienAc(vs, 0) + " de " + vs.length, "con preventa en sus planos", "k-pre"),
    kpi(String(st[2]), st[2] === 1 ? "venta en sus planos" : "ventas en sus planos", "k-ven"),
    kpi(String(inst), inst === 1 ? "instalada" : "instaladas", "k-ins"), kpi(soles(hasta), "lleva el equipo"));
  caja.append(kpis);

  const mapaW = el("div", "ac-mapa-w");
  const mapaC = el("div", "ac-mapa"), plazas = el("div", "ac-plazas"), leyenda = el("div", "ac-leyenda");
  for (const [c, t] of [["nada", "Sin movimiento"], ["pre", "Con preventa"], ["ven", "Con venta"], ["ins", "Con instalada"]]) {
    const x = el("span"); x.append(el("i", "ac-c-" + c), document.createTextNode(t)); leyenda.append(x);
  }
  { const x = el("span"); x.append(el("i", "mr-c-muy"), document.createTextNode("Al acercarte: zona caliente, donde más casas hay")); leyenda.append(x); }
  mapaW.append(plazas, mapaC, leyenda);
  const top = el("div", "ac-top"), lado = el("div", "ac-lado");
  top.append(mapaW, lado);
  caja.append(top);
  let vista = null;
  const ir = (lista) => { if (vista) { vista.ir(lista); mapaW.scrollIntoView({ behavior: "smooth", block: "nearest" }); } };

  const dia = tablaDiasAc(b);
  if (dia) lado.append(dia);
  lado.append(recordatorioAc(b));

  const lista = el("div", "ac-vend-lista");
  lista.append(el("h4", null, "Los " + vs.length + " vendedores · primero los que ya avanzan"));
  const celdasOk = [];
  for (const v of vs) {
    const fila = el("div", "ac-vend" + (estadoAc(v.s[0], v.s[2], v.instaladas) !== "nada" ? " activo" : ""));
    const num = el("button", "ac-num", String(v.n)); num.type = "button"; num.title = "Ver sus 3 planos en el mapa";
    num.addEventListener("click", () => ir(v.planos));
    const quien = el("div", "ac-quien");
    const nom = el("button", "ac-nom", nombreAc(v.nombre)); nom.type = "button";
    nom.addEventListener("click", () => ir(v.planos));
    const ok = el("small", "tenue", "…"); celdasOk.push([v.usuario, ok]);
    const sub = el("div", "ac-sub2");
    if (conSup) sub.append(el("small", null, v.supervisor));
    sub.append(ok);
    quien.append(nom, sub);
    const chips = el("div", "ac-chips");
    (v.planos || []).forEach((q, i) => {
      const h = q.hizo || [0, 0, 0];
      const c = el("button", "ac-chip ac-c-" + estadoAc(h[0], h[1], h[2]), (i + 1) + ". " + q.id);
      c.type = "button";
      c.title = q.distrito + " · " + h[0] + " preventas, " + h[1] + " ventas, " + h[2] + " instaladas";
      c.addEventListener("click", () => ir([q]));
      chips.append(c);
    });
    const hizo = el("div", "ac-hizo");
    hizo.append(datoAc(v.s[0], "prev."), datoAc(v.s[2], "ventas"), datoAc(v.instaladas || 0, "inst."));
    const lleva = el("div", "ac-lleva" + (v.hasta ? " si" : ""), v.hasta ? soles(v.hasta) : "S/ 0");
    const wa = el("a", "ac-wa", "Recordatorio");
    wa.href = "https://wa.me/?text=" + encodeURIComponent(mensajeVendedorAc(v, b)); wa.target = "_blank"; wa.rel = "noopener";
    wa.title = "Abrir WhatsApp con su recordatorio de hoy";
    fila.append(num, quien, chips, hizo, lleva, wa);
    lista.append(fila);
  }
  caja.append(lista);
  // Luis (23.12.2026): "¿podemos tener la traza de quiénes dieron OK al incentivo?". Se llena al llegar la respuesta.
  const okTot = el("span");
  marcarAceptos(d, celdasOk, okTot).then(() => {
    for (const [, c] of celdasOk) c.textContent = c.textContent === "Aún no" ? "Aún no acepta" : c.textContent === "—" ? "" : "Aceptó " + c.textContent.replace(/^Sí · /, "el ");
    okKpi.textContent = okTot.textContent || "—";
  });

  MiRuta.cargarMapa().then(() => { vista = mapaEquipoAc(mapaC, plazas, vs); })
    .catch(() => mapaC.replaceChildren(el("div", "mr-sin-mapa", "No se pudo cargar el mapa. Toca un plano de la lista para verlo en Google Maps.")));
  return caja;
}

const quienAc = (vs, i) => vs.filter(v => v.s[i] > 0).length;
function estadoAc(pre, ven, ins) { return ins > 0 ? "ins" : ven > 0 ? "ven" : pre > 0 ? "pre" : "nada"; }
function datoAc(n, rot) { const x = el("div", n ? "si" : null); x.append(el("b", null, String(n)), el("span", null, rot)); return x; }
const COLOR_AC = { nada: "#8F8BC9", pre: "#5BC0EB", ven: "#F8C32C", ins: "#3DDC84" };
function plazaAc(id) {
  const s = String(id).toUpperCase();
  if (s.startsWith("IC.CHINCHA")) return "Chincha";
  if (s.startsWith("IC.")) return "Pisco";
  if (s.includes("CAÑETE")) return "Cañete";
  if (s.includes("HUARAL")) return "Huaral";
  return "Lima";
}

// mapa de los planos del equipo: cada plano pintado por lo que ya pasó ahí, con el número del vendedor encima
function mapaEquipoAc(caja, plazas, vs) {
  const TESELAS = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
  const feats = [], todos = [];
  for (const v of vs) for (const [i, q] of (v.planos || []).entries()) {
    if (!q.geo) continue;
    const h = q.hizo || [0, 0, 0];
    q._v = v; q._i = i + 1;
    todos.push(q);
    feats.push({ type: "Feature", geometry: q.geo, properties: { e: estadoAc(h[0], h[1], h[2]), k: v.usuario + "|" + q.id } });
  }
  const caja2 = (qs) => {
    const bb = new maplibregl.LngLatBounds();
    for (const q of qs) {
      if (!q.geo) { bb.extend([q.lng, q.lat]); continue; }
      const polys = q.geo.type === "MultiPolygon" ? q.geo.coordinates : [q.geo.coordinates];
      for (const p of polys) for (const c of p[0]) bb.extend(c);
    }
    return bb;
  };
  const porPlaza = {};
  for (const q of todos) (porPlaza[plazaAc(q.id)] = porPlaza[plazaAc(q.id)] || []).push(q);
  const orden = ["Lima", "Cañete", "Chincha", "Pisco", "Huaral"].filter(p => porPlaza[p]);
  const inicio = porPlaza.Lima || todos;
  const mapa = new maplibregl.Map({
    container: caja, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false,
    style: { version: 8, sources: { calles: { type: "raster", tiles: [TESELAS], tileSize: 256, maxzoom: 19, attribution: "Esri" } },
             layers: [{ id: "calles", type: "raster", source: "calles", paint: { "raster-saturation": -0.6, "raster-brightness-max": 0.92 } }] },
    bounds: caja2(inicio), fitBoundsOptions: { padding: 40, maxZoom: 15 },
  });
  mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
  const ir = (qs) => mapa.fitBounds(caja2(qs), { padding: 50, maxZoom: qs.length === 1 ? 16 : 15, duration: 700 });
  for (const p of orden) {
    const bt = el("button", "ac-plaza" + (p === orden[0] ? " sel" : ""), p + " · " + new Set(porPlaza[p].map(q => q._v.usuario)).size);
    bt.type = "button";
    bt.addEventListener("click", () => { plazas.querySelectorAll(".sel").forEach(x => x.classList.remove("sel")); bt.classList.add("sel"); ir(porPlaza[p]); });
    plazas.append(bt);
  }
  const color = ["match", ["get", "e"], "pre", COLOR_AC.pre, "ven", COLOR_AC.ven, "ins", COLOR_AC.ins, COLOR_AC.nada];
  mapa.on("load", () => {
    mapa.addSource("ac-eq", { type: "geojson", data: { type: "FeatureCollection", features: feats } });
    // al acercarse a un plano, el color de lo que pasó queda en el borde y adentro se ve la zona caliente (25.12.2026)
    mapa.addLayer({ id: "ac-eq-f", type: "fill", source: "ac-eq",
                    paint: { "fill-color": color, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 13.5, 0.35, 14.5, 0.08] } });
    const zc = [];
    for (const q of todos) if (q.calor) for (const [k, g] of [["cal", q.calor.cal], ["muy", q.calor.muy]]) if (g) zc.push({ type: "Feature", geometry: g, properties: { k } });
    if (zc.length) {
      mapa.addSource("ac-calor", { type: "geojson", data: { type: "FeatureCollection", features: zc } });
      mapa.addLayer({ id: "ac-calor-f", type: "fill", source: "ac-calor", minzoom: 13.5,
                      paint: { "fill-color": ["match", ["get", "k"], "muy", "#FF5A1F", "#FFA94D"],
                               "fill-opacity": ["interpolate", ["linear"], ["zoom"], 13.5, 0, 14.5, 0.55] } });
    }
    mapa.addLayer({ id: "ac-eq-l", type: "line", source: "ac-eq", paint: { "line-color": color, "line-width": 2.5 } });
    // un número por plano (el del vendedor en la lista); planos repetidos entre dos vendedores se corren un poco
    const usados = {};
    for (const q of todos) {
      const k = q.id, n = usados[k] = (usados[k] || 0) + 1;
      const h = q.hizo || [0, 0, 0], e = estadoAc(h[0], h[1], h[2]);
      const m = el("button", "ac-pin ac-c-" + e, String(q._v.n));
      m.type = "button"; m.title = nombreAc(q._v.nombre) + " · plano " + q._i;
      const pop = el("div", "ac-pop");
      pop.append(el("b", null, nombreAc(q._v.nombre)), el("span", null, "Plano " + q._i + " · " + q.id + " · " + q.distrito),
        el("span", null, h[0] + " preventas · " + h[1] + " ventas · " + h[2] + " instaladas"));
      const lnk = el("a", null, "Cómo llegar");
      lnk.href = "https://www.google.com/maps/dir/?api=1&destination=" + q.lat + "," + q.lng; lnk.target = "_blank"; lnk.rel = "noopener";
      pop.append(lnk);
      new maplibregl.Marker({ element: m, offset: [(n - 1) * 22, 0] }).setLngLat([q.lng, q.lat])
        .setPopup(new maplibregl.Popup({ offset: 14, closeButton: false }).setDOMContent(pop)).addTo(mapa);
    }
  });
  return { ir };
}

function lineaAc(rot, n, bien) {
  const x = el("div", bien ? "si" : null);
  x.append(el("span", null, rot), el("b", null, String(n)));
  return x;
}

const mapaPlanoAc = (q) => "https://www.google.com/maps/search/?api=1&query=" + q.lat + "," + q.lng;
const primerNombreAc = (n) => {
  const nombres = String(n || "").split(",")[1] || String(n || "");
  const p = nombres.trim().split(/\s+/)[0] || "";
  return p.charAt(0) + p.slice(1).toLowerCase();
};
const AC_WEB = "https://luisum2600-beep.github.io/alcanzaaz/";

// lo de ayer en sus planos, solo si es bueno (el recordatorio anima, no reclama)
function ayerAc(v) {
  const ay = new Date(Date.now() - 864e5 - 5 * 36e5).toISOString().slice(0, 10);
  const x = (v.dias || {})[ay];
  if (!x) return "";
  const partes = [];
  if (x[3]) partes.push(x[3] + (x[3] === 1 ? " instalada" : " instaladas"));
  if (x[2]) partes.push(x[2] + (x[2] === 1 ? " venta" : " ventas"));
  if (x[0]) partes.push(x[0] + (x[0] === 1 ? " preventa" : " preventas"));
  return partes.length ? "Ayer hiciste " + partes.join(", ") + " en tus planos. ¡Vas bien!\n\n" : "";
}

// Luis (24.12.2026): "hagamos recordatorio todos los días a esos 30 de dónde deben ir a vender". No tenemos sus celulares:
// el supervisor abre WhatsApp desde aquí con el mensaje del día ya armado y elige al vendedor o al grupo.
function mensajeVendedorAc(v, b) {
  const planos = (v.planos || []).map((q, i) => (i + 1) + ". " + q.id + " · " + q.distrito + "\n" + mapaPlanoAc(q)).join("\n");
  return "Buen día, " + primerNombreAc(v.nombre) + " 👋\n\n" + ayerAc(v) +
    "Hoy toca vender en tus 3 planos del acelerador:\n" + planos + "\n\n" +
    "Por cada instalada te pagamos S/ 20 (500 Mbps) o S/ 40 (1000 Mbps o más) por Yape, al cierre del día. " +
    "Ten tu Traccar encendido toda la jornada.\n\nMira tus planos en el mapa: " + AC_WEB;
}

function mensajeEquipoAc(lista) {
  const lineas = lista.map(v => "*" + nombreAc(v.nombre) + "*: " + (v.planos || []).map(q => q.id).join(", ") +
    ((v.planos || [])[0] ? " (" + v.planos[0].distrito + ")" : ""));
  return "Buen día, equipo 👋\n\nHoy cada uno vende en sus 3 planos del acelerador:\n\n" + lineas.join("\n") + "\n\n" +
    "S/ 20 o S/ 40 por instalada, por Yape al cierre del día. Traccar encendido toda la jornada.\n" +
    "Cada uno ve sus planos en el mapa de su AlcanZAAZ: " + AC_WEB;
}

function recordatorioAc(b) {
  const caja = el("div", "ac-recuerda");
  caja.append(el("h4", null, "Recordatorio de hoy por WhatsApp"),
    el("div", "nota", "Toca para abrir WhatsApp con el mensaje armado y elige el grupo de tu equipo. Para mandarlo a uno solo, usa \"Recordatorio\" en su fila."));
  const grupos = {};
  for (const v of b.vendedores) (grupos[v.supervisor] = grupos[v.supervisor] || []).push(v);
  const botones = el("div", "ac-recuerda-bot");
  for (const [sup, lista] of Object.entries(grupos)) {
    const a = el("a", "ac-wa-btn", Object.keys(grupos).length > 1 ? "Equipo de " + sup + " (" + lista.length + ")" : "Enviar al grupo del equipo (" + lista.length + ")");
    a.href = "https://wa.me/?text=" + encodeURIComponent(mensajeEquipoAc(lista));
    a.target = "_blank"; a.rel = "noopener";
    botones.append(a);
  }
  caja.append(botones);
  return caja;
}

// Luis (24.12.2026): "por día quiero ver cuántos han tenido preventa, venta, instalada en donde los hemos mandado".
// v.dias = {"AAAA-MM-DD": [preventas en sus planos, preventas en total, ventas en sus planos, instaladas en sus planos]}
// (script 36, acelerador_por_dia). Suma solo a los vendedores de este bloque: cada supervisor y jefe ve a su equipo.
function sumaDiasAc(v) {
  return Object.values(v.dias || {}).reduce((a, x) => a.map((y, i) => y + (x[i] || 0)), [0, 0, 0, 0]);
}

function tablaDiasAc(b) {
  const dias = b.dias || [];
  if (!dias.length) return null;
  const vs = b.vendedores;
  const sem = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  const de = (v, k) => (v.dias || {})[k] || [0, 0, 0, 0];
  const celda = (n, total, vend) => {
    const c = td("", "c" + (n ? "" : " tenue"));
    c.append(el("b", null, total != null ? (total ? n + " de " + total : "—") : (n || "—")));
    if (vend) c.append(el("small", null, vend + (vend === 1 ? " vendedor" : " vendedores")));
    return c;
  };
  const fila = (rot, sel) => {
    const f = el("tr"), s = [0, 0, 0, 0], q = [0, 0, 0, 0];
    for (const v of vs) { const x = sel(v); x.forEach((y, i) => { s[i] += y; if (y > 0) q[i]++; }); }
    f.append(td(rot), celda(s[0], s[1], q[0]), celda(s[2], null, q[2]), celda(s[3], null, q[3]));
    return f;
  };
  const filas = dias.map(k => {
    const fe = new Date(k + "T12:00:00");
    return fila(sem[fe.getDay()] + " " + k.slice(8, 10) + "." + k.slice(5, 7), v => de(v, k));
  });
  const tot = fila("Total", sumaDiasAc);
  tot.className = "total";
  filas.push(tot);
  const w = el("div", "ac-dias");
  w.append(el("h4", null, "Día a día en sus 3 planos"),
    tablaSimple([["Día"], ["Preventas", "c"], ["Ventas", "c"], ["Instaladas", "c"]], filas),
    el("div", "nota", "\"2 de 14\": de las 14 preventas que hicieron, 2 fueron en sus planos. Preventas del SIG (un cliente por día); " +
      "ventas de Scord sin anuladas e instaladas, solo en sus planos y vendidas desde el " + b.desde + "."));
  return w;
}

// ------------------------------------------------------------------------------------- convocatorias (11.12.2026)
// El invitado ve la invitación al entrar hasta que responde "Asistiré" o "No podré asistir" (Supabase guarda la respuesta;
// vale la última). Gerencia ve las respuestas de todos los invitados; cada jefe, las de su equipo.
async function invitacion(d) {
  const inv = d.invitacion;
  if (!inv || !d.yo || !d.buzon || Date.now() > Date.parse(inv.hasta) || document.getElementById("inv-modal")) return;
  const ya = await llamarBuzon(d, "mi_convocatoria", { p_usuario: d.yo.usuario, p_firma: d.yo.firma, p_evento: inv.id });
  if (ya === "asiste" || ya === "no_asiste" || document.getElementById("inv-modal")) return;
  const fondo = el("div", "modal inv-modal");
  fondo.id = "inv-modal";
  const caja = el("div", "modal-caja inv-caja");
  const fin = () => fondo.remove();
  const cab = el("div", "inv-cab");
  cab.append(icono("trofeo"), el("h3", null, inv.titulo));
  const datos = el("div", "inv-datos");
  for (const [k, v] of [["Cuándo", inv.cuando], ["Dónde", inv.donde], ["Modalidad", inv.modo]]) {
    const f = el("div", "inv-dato");
    f.append(el("span", null, k), el("b", null, v));
    datos.append(f);
  }
  const estado = el("div", "inv-estado");
  const botones = el("div", "inv-botones");
  const responder = async resp => {
    for (const b of botones.querySelectorAll("button")) b.disabled = true;
    const ok = await llamarBuzon(d, "responder_convocatoria", { p_usuario: d.yo.usuario, p_firma: d.yo.firma, p_evento: inv.id,
      p_respuesta: resp, p_dispositivo: esCelular() ? "celular" : "computadora" });
    if (ok !== true) {
      estado.textContent = "No pudimos guardar tu respuesta. Revisa tu conexión e inténtalo otra vez.";
      for (const b of botones.querySelectorAll("button")) b.disabled = false;
      return;
    }
    estado.className = "inv-estado ok";
    estado.textContent = resp === "asiste" ? "¡Listo! Confirmaste tu asistencia. Te esperamos." : "Gracias por avisarnos.";
    const c = el("button", "inv-si", "Cerrar");
    c.type = "button";
    c.addEventListener("click", fin);
    botones.replaceChildren(c);
  };
  const boton = (cls, txt, fn) => { const b = el("button", cls, txt); b.type = "button"; b.addEventListener("click", fn); return b; };
  botones.append(boton("inv-si", "Asistiré", () => responder("asiste")), boton("inv-no", "No podré asistir", () => responder("no_asiste")),
    boton("inv-luego", "Responder después", fin));
  caja.append(cab, el("p", "inv-msj", inv.mensaje), datos, botones, estado);
  fondo.append(caja);
  document.body.append(fondo);
}

let convocatoriaCache = null;
async function leerConvocatoria(d, forzar) {
  if (!d.convocatoria) return null;
  if (!convocatoriaCache || forzar) convocatoriaCache = d.lector
    ? await llamarBuzon(d, "leer_convocatoria", { p_evento: d.convocatoria.id, p_token: d.lector })
    : d.equipo ? await llamarBuzon(d, "leer_convocatoria", { p_evento: d.convocatoria.id, p_usuarios: d.equipo.usuarios, p_firma: d.equipo.firma }) : null;
  return convocatoriaCache;
}

function vistaConvocatoria(d, p, alActualizar) {
  const caja = el("div", "conv");
  const resp = new Map((p.respuestas || []).map(r => [r.usuario, r]));
  const texto = r => !r ? "Sin respuesta" : r.respuesta === "asiste" ? "Asistirá" : "No podrá";
  const lista = d.convocatoria.invitados.map(i => ({ ...i, r: resp.get(i.usuario) }));
  const resumen = el("div", "conv-resumen");
  for (const modo of [...new Set(lista.map(i => i.modo))]) {
    const g = lista.filter(i => i.modo === modo);
    const n = t => g.filter(i => texto(i.r) === t).length;
    const tarjeta = el("div", "conv-tarjeta");
    tarjeta.append(el("b", null, modo + " · " + g.length + " invitados"),
      el("span", "conv-si", n("Asistirá") + " asistirán"), el("span", "conv-no", n("No podrá") + " no podrán"), el("span", "conv-pend", n("Sin respuesta") + " sin respuesta"));
    resumen.append(tarjeta);
  }
  const orden = { "Sin respuesta": 0, "No podrá": 1, "Asistirá": 2 };
  lista.sort((a, b) => a.modo.localeCompare(b.modo) || orden[texto(a.r)] - orden[texto(b.r)] || a.nombre.localeCompare(b.nombre));
  const filas = lista.map(i => {
    const f = el("tr");
    const t = texto(i.r);
    f.append(td(i.nombre), td(i.tipo), td(i.supervisor), td(i.jefe), td(i.modo),
      td(t, t === "Asistirá" ? "conv-si" : t === "No podrá" ? "conv-no" : "conv-pend"), td(i.r ? fmtFecha(i.r.creado) : "—"));
    return f;
  });
  const act = el("button", "avs-ver", "Actualizar");
  act.type = "button";
  act.addEventListener("click", alActualizar);
  caja.append(el("div", "nota", d.convocatoria.titulo + ". Respuestas desde la web AlcanZAAZ; hora de Lima."), resumen,
    tablaSimple([["Invitado"], ["Tipo"], ["Supervisor"], ["Jefe"], ["Modalidad"], ["Respuesta"], ["Fecha"]], filas), act);
  return caja;
}

// "Sin señal ahora" (21.12.2026): en la jornada, los vendedores que aceptaron y tienen Traccar listo pero llevan más de
// 15 minutos sin mandar su ubicación, con lo que hicieron hoy con la ventana de aviso. Para que el supervisor sepa a quién llamar.
const AVISO_TXT = { config_v2: "Actualizó Traccar", mostrado: "Vio el aviso", ahora_no: "Tocó Ahora no", ya_activo: "Dijo que la activó", llego: "La activó", no_llego: "Lo intentó, no llegó" };
function bloqueSinSenal(p, vend, ing, acepto, configuro, soloEquipo) {
  const ahora = p.ahora ? new Date(p.ahora) : new Date();
  const partes = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Lima", weekday: "short", hour: "2-digit",
    minute: "2-digit", hourCycle: "h23" }).formatToParts(ahora).map(x => [x.type, x.value]));
  const hm = partes.hour + ":" + partes.minute;
  if (partes.weekday === "Sun" || hm < "08:00" || hm > "19:30") return null;
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(ahora);
  const horaLima = t => new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(t);
  const lista = vend.filter(v => acepto(v) && configuro(v)).map(v => {
    const info = ing.get(v.usuario) || {}, t = info.ultimo ? new Date(info.ultimo) : null;
    return { v, t, aviso: info.aviso, min: t ? (ahora - t) / 60000 : Infinity };
  }).filter(x => x.min > 15).sort((a, b) => (a.v.supervisor || "").localeCompare(b.v.supervisor || "") || b.min - a.min);
  const caja = el("div", "sin-senal" + (lista.length ? "" : " ok"));
  const listos = vend.filter(v => acepto(v) && configuro(v)).length;
  if (!lista.length) {
    caja.append(el("h3", null, "Sin señal ahora: nadie"), el("p", null, "Los " + listos + " vendedores con Traccar listo están mandando su ubicación."));
    return caja;
  }
  caja.append(el("h3", null, "Sin señal ahora: " + lista.length + " de " + listos),
    el("p", null, "Tienen Traccar listo pero llevan más de 15 minutos sin mandar su ubicación. El sistema ya intentó prenderlo solo; una llamada ayuda."));
  const filas = lista.map(x => {
    const f = el("tr");
    const desde = !x.t ? "Nunca la mandó" : new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(x.t) === hoy ? "Desde las " + horaLima(x.t) : "Hoy no la mandó";
    f.append(td(x.v.nombre), ...(soloEquipo ? [] : [td(x.v.supervisor, "tenue")]), td(desde, "c mal"),
      td(x.aviso ? AVISO_TXT[x.aviso.accion] + " · " + x.aviso.hora : "Sin aviso hoy", "c"));
    return f;
  });
  caja.append(tablaSimple([["Vendedor"], ...(soloEquipo ? [] : [["Supervisor"]]), ["Última ubicación", "c"], ["Aviso en la web", "c"]], filas));
  return caja;
}

// "Ubicación ahora" (21.12.2026, Luis): pestaña propia para jefes y supervisores con quién NO está mandando su ubicación
// en este momento, jefe › supervisor › vendedor como en Adherencia, y qué tiene que hacer cada uno. Quien no aceptó
// no se cuenta ni se le pide nada: el GPS es con su permiso.
const SENAL = {
  corto:  { orden: 0, txt: "Se cortó a las ", que: "Batería de Traccar en Sin restricciones y dejar Traccar encendido" },
  hoyno:  { orden: 1, txt: "Hoy no la mandó", que: "Abrir Traccar y encender el botón" },
  nunca:  { orden: 2, txt: "Nunca la mandó", que: "Ubicación Todo el tiempo, batería Sin restricciones y encender Traccar" },
  config: { orden: 3, txt: "Falta configurar", que: "Instalar Traccar Client y tocar Configurar mi Traccar en AlcanZAAZ" },
  ok:     { orden: 4, txt: "Mandando", que: "" },
  hoy:    { orden: 4, txt: "Mandó hoy", que: "" }
};
function enJornadaLima(ahora) {
  const pt = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Lima", weekday: "short", hour: "2-digit",
    minute: "2-digit", hourCycle: "h23" }).formatToParts(ahora).map(x => [x.type, x.value]));
  const hm = pt.hour + ":" + pt.minute;
  return pt.weekday !== "Sun" && hm >= "08:00" && hm <= "19:30";
}
function vistaSenal(d, p, alActualizar) {
  const ahora = p.ahora ? new Date(p.ahora) : new Date(), jornada = enJornadaLima(ahora);
  const diaLima = t => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(t);
  const horaLima = t => new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(t);
  const hoy = diaLima(ahora);
  const ing = new Map((p.ingresos || []).map(x => [x.usuario, x]));
  const dir = d.directorio || [];
  const vend = dir.filter(x => x.tipo === "Vendedor"), sups = dir.filter(x => x.tipo === "Supervisor"), jefes = dir.filter(x => x.tipo === "Jefe");
  const soloEquipo = !jefes.length && sups.length <= 1;
  const estado = v => {
    const info = ing.get(v.usuario) || {}, t = info.ultimo ? new Date(info.ultimo) : null;
    if (!info.acepto) return null;
    if (!t) return { k: info.configurado || (info.dias || []).length ? "nunca" : "config", info };
    const min = (ahora - t) / 60000;
    if (!jornada) return { k: diaLima(t) === hoy ? "hoy" : "hoyno", t, info };
    if (min <= 15) return { k: "ok", t, min, info };
    return { k: diaLima(t) === hoy ? "corto" : "hoyno", t, info };
  };
  const lista = vend.map(v => ({ v, e: estado(v) })).filter(x => x.e);
  const mal = x => SENAL[x.e.k].orden < 4;
  const noAcepto = vend.length - lista.length;
  const caja = el("div", "adherencia senal");
  const top = el("div", "adh-top"), kpis = el("div", "kpis");
  const sinSenal = lista.filter(mal).length, okN = lista.length - sinSenal;

  // Por día (22.12.2026, Luis): qué parte de la jornada (lunes a sábado, 08:00 a 19:30 = 690 min) mandó su ubicación
  // cada vendedor; hoy, contra lo que va de la jornada. "Todo el día" = 80% o más. Los minutos salen de gps_adherencia (cob).
  const JORNADA = 690, TODO_DIA = 0.8;
  const pt = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Lima", hour: "2-digit", minute: "2-digit",
    hourCycle: "h23" }).formatToParts(ahora).map(x => [x.type, x.value]));
  const vaHoy = Math.max(0, Math.min(JORNADA, (+pt.hour * 60 + +pt.minute) - 480));
  const dias = [];
  for (let t = new Date(hoy + "T12:00:00Z"); dias.length < 6; t = new Date(t.getTime() - 86400000)) {
    const f = t.toISOString().slice(0, 10);
    if (t.getUTCDay() !== 0) dias.unshift(f);
  }
  const base = dia => dia === hoy ? vaHoy : JORNADA;
  const minDe = (x, dia) => +(((x.e.info.cob || {})[dia]) || 0);
  const parteDe = (x, dia) => base(dia) ? Math.min(1, minDe(x, dia) / base(dia)) : null;
  const claseParte = r => r === null ? "tenue" : r >= TODO_DIA ? "ok" : r >= 0.5 ? "medio" : "mal";
  const horas = m => (m / 60).toFixed(1).replace(".0", "") + " h";
  const ayer = dias[dias.length - 1] === hoy ? dias[dias.length - 2] : dias[dias.length - 1];
  const todoDia = (xs, dia) => xs.filter(x => (parteDe(x, dia) || 0) >= TODO_DIA).length;
  const promedio = (xs, dia) => xs.length ? xs.reduce((s, x) => s + (parteDe(x, dia) || 0), 0) / xs.length : 0;
  const fmtDia = f => ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"][new Date(f + "T12:00:00Z").getUTCDay()] + " " + f.slice(8, 10) + "." + f.slice(5, 7);
  const celdaVend = (x, dia) => {
    const r = parteDe(x, dia), m = minDe(x, dia);
    const c = td(r === null ? "·" : m ? pct(r) : "✗", "c dia " + (m ? claseParte(r) : r === null ? "tenue" : "mal"));
    if (r !== null) c.title = horas(m) + " con señal de " + horas(base(dia)) + (dia === hoy ? " que van de la jornada" : " de jornada");
    return c;
  };
  const celdaGrupo = (xs, dia) => {
    if (base(dia) === 0) return td("·", "c dia tenue");
    const r = promedio(xs, dia), c = td(pct(r), "c dia " + claseParte(r));
    c.title = todoDia(xs, dia) + " de " + xs.length + " mandaron todo " + (dia === hoy ? "lo que va del día" : "el día") + " (80% o más)";
    return c;
  };

  const tarjetas = [["rayo", okN + " de " + lista.length, jornada ? "mandando su ubicación ahora" : "la mandaron hoy"],
    ["ubicacion", String(sinSenal), jornada ? "sin señal ahora" : "no la mandaron hoy"],
    ["sube", pct(promedio(lista, hoy)), "de la jornada con señal hoy, en promedio"],
    ["escudo", todoDia(lista, ayer) + " de " + lista.length, "mandaron todo el día el " + fmtDia(ayer)]];
  for (const [ico, num, lbl] of tarjetas) {
    const k = el("div", "kpi"), ic = el("div", "kpi-ico"), tx = el("div");
    ic.append(icono(ico)); tx.append(el("b", null, num), el("span", null, lbl)); k.append(ic, tx); kpis.append(k);
  }
  const act = el("button", "orden refrescar", "Actualizar"); act.type = "button"; act.addEventListener("click", alActualizar);
  top.append(kpis, act);
  caja.append(top);

  const verTodos = el("label", "senal-todos"), chk = el("input");
  chk.type = "checkbox"; chk.checked = true; verTodos.append(chk, document.createTextNode(" Ver también a los que sí están mandando"));
  const estadoTxt = e => e.k === "corto" ? SENAL.corto.txt + horaLima(e.t)
    : e.k === "ok" ? "Mandando · hace " + Math.max(0, Math.round(e.min)) + " min"
    : e.k === "hoy" ? "Mandó hoy hasta las " + horaLima(e.t)
    : SENAL[e.k].txt;
  const avisoTxt = e => e.info.aviso ? AVISO_TXT[e.info.aviso.accion] + " · " + e.info.aviso.hora : "";
  // 22.12.2026: quien aún no tocó "Actualizar mi Traccar" (wake lock) tiene ese paso primero
  const queHacer = x => {
    const base = SENAL[x.e.k].que, falta = !x.e.info.actualizo && x.e.k !== "config";
    if (!falta) return base;
    return "Tocar Actualizar mi Traccar en AlcanZAAZ" + (base ? ". " + base : "");
  };
  const sangria = (celda, nivel) => { celda.style.paddingLeft = (10 + nivel * 20) + "px"; return celda; };
  const barra = (k, n) => { const b = el("div", "avance"); b.append(el("span", null, k + " de " + n), barraXP(k, n, k === n ? "lleno fino" : "fino")); return b; };
  const filaVend = (x, nivel) => {
    const f = el("tr", "vend-fila" + (mal(x) ? "" : " senal-ok"));
    const nom = sangria(td(x.v.nombre), nivel);
    if (!soloEquipo) nom.colSpan = 2;
    const est = td(estadoTxt(x.e), "c " + (mal(x) ? "mal" : "ok"));
    if (x.e.k === "hoyno" && x.e.t) est.title = "Última ubicación: " + fmtFecha(x.e.t.toISOString());
    f.append(nom, est, ...dias.map(dia => celdaVend(x, dia)),
      td(queHacer(x), "tenue"), td(avisoTxt(x.e), "c tenue"));
    return f;
  };
  const filaGrupo = (nombre, xs, nivel, cls) => {
    const k = xs.filter(x => !mal(x)).length, f = el("tr", cls);
    f.append(sangria(td(el("b", null, nombre)), nivel), td(barra(k, xs.length)), td(xs.length - k ? (xs.length - k) + " sin señal" : "Todos mandando",
      "c " + (xs.length - k ? "mal" : "ok")), ...dias.map(dia => celdaGrupo(xs, dia)), td(""), td(""));
    return f;
  };
  const porOrden = (a, b) => SENAL[a.e.k].orden - SENAL[b.e.k].orden || a.v.nombre.localeCompare(b.v.nombre);
  const sinS = xs => xs.filter(mal).length;
  const agrupar = (xs, clave) => { const m = new Map(); for (const x of xs) { const c = x.v[clave] || "Sin asignar"; if (!m.has(c)) m.set(c, []); m.get(c).push(x); } return [...m.entries()].sort((a, b) => sinS(b[1]) - sinS(a[1]) || a[0].localeCompare(b[0])); };
  const filas = [];
  if (soloEquipo) {
    for (const x of [...lista].sort(porOrden)) filas.push(filaVend(x, 0));
  } else {
    for (const [jefe, xj] of agrupar(lista, "jefe")) {
      filas.push(filaGrupo(jefe, xj, 0, "jefe-fila"));
      for (const [sup, xs] of agrupar(xj, "supervisor")) {
        filas.push(filaGrupo(sup, xs, 1, "sup-fila"));
        for (const x of [...xs].sort(porOrden)) filas.push(filaVend(x, 2));
      }
    }
  }
  const aplicar = () => { for (const f of filas) if (f.classList.contains("senal-ok")) f.hidden = !chk.checked; };
  chk.addEventListener("change", aplicar);
  aplicar();
  const titulo = jornada ? (sinSenal ? sinSenal + " vendedores sin señal ahora · llamar primero a los de arriba" : "Todos los vendedores están mandando su ubicación")
    : "Fuera del horario de trabajo · lo que mandaron hoy";
  caja.append(el("h3", "adh-sub", (soloEquipo ? "Tu equipo · " : "Jefe › supervisor › vendedor · ") + titulo), verTodos,
    (() => { const w = el("div", "tab-scroll"); w.append(tablaSimple([[soloEquipo ? "Vendedor" : "Equipo"], ...(soloEquipo ? [] : [["Mandando ahora", "c"]]),
      ["Ubicación ahora", "c"], ...dias.map(f => [fmtDia(f) + (f === hoy ? " (va)" : ""), "c"]), ["Qué hacer"], ["Aviso en la web", "c"]], filas)); return w; })());
  caja.append(el("div", "nota", "Cada día: qué parte de la jornada (08:00 a 19:30) mandó su ubicación. Verde = todo el día (80% o más), amarillo = la mitad o más, rojo = menos de la mitad, ✗ = nada. Hoy se mide contra lo que va de la jornada. En jefes y supervisores, el promedio de su equipo (pasa el mouse para ver cuántos mandaron todo el día). "
    + "Sin señal = más de 15 minutos sin mandar su ubicación. Se cuenta a los vendedores que aceptaron compartirla"
    + (noAcepto ? "; " + noAcepto + " no aceptaron y no se les pide nada" : "") + ". El sistema intenta prender Traccar cada 15 minutos; si se vuelve a cortar, casi siempre es la batería del celular. Lunes a sábado de 08:00 a 19:30, hora de Lima."));
  return caja;
}

function vistaAdherencia(d, p, alActualizar, traccar) {
  // traccar = true: la misma vista, pero ✓ es "mandó su ubicación ese día" (gps_adherencia) y solo cuenta a los vendedores
  const ing = new Map((p.ingresos || []).map(x => [x.usuario, x]));
  const dir = d.directorio || [];
  const vend = dir.filter(x => x.tipo === "Vendedor"), sups = dir.filter(x => x.tipo === "Supervisor"), jefes = dir.filter(x => x.tipo === "Jefe");
  const diasDe = x => new Set(((ing.get(x.usuario) || {}).dias) || []);
  const entro = x => traccar ? diasDe(x).size > 0 : ing.has(x.usuario);
  const semana = x => (ing.get(x.usuario) || {}).semana > 0;
  const acepto = x => !!(ing.get(x.usuario) || {}).acepto;
  // etapa en Traccar: 0 no aceptó · 1 aceptó, falta configurar · 2 app lista, sin enviar · 3 ya mandó su ubicación
  const configuro = x => !!(ing.get(x.usuario) || {}).configurado || diasDe(x).size > 0;
  const etapa = x => diasDe(x).size ? 3 : configuro(x) ? 2 : acepto(x) ? 1 : 0;
  const ETAPAS = [["No aceptó", "Entrar a AlcanZAAZ y aceptar en la sección Traccar"],
    ["Aceptó, falta configurar la app", "Instalar Traccar Client y tocar Configurar mi Traccar en AlcanZAAZ"],
    ["App lista, nunca envió", "Dar el permiso de ubicación Todo el tiempo, batería Sin restricciones y activar el interruptor de Traccar"]];
  const soloEquipo = !jefes.length && sups.length <= 1;   // vista del supervisor: directo a sus vendedores
  const caja = el("div", "adherencia");
  const top = el("div", "adh-top");
  const kpis = el("div", "kpis");
  const hoyAdh = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(p.ahora ? new Date(p.ahora) : new Date());
  const tarjetas = traccar
    ? [["personas", vend.filter(acepto).length + " de " + vend.length, "vendedores aceptaron"],
       ["rayo", vend.filter(configuro).length + " de " + vend.length, "configuraron la app"],
       ["sube", vend.filter(entro).length + " de " + vend.length, "ya mandaron su ubicación"],
       ["escudo", vend.filter(x => diasDe(x).has(hoyAdh)).length + " de " + vend.length, "la mandaron hoy"]]
    : [["personas", vend.filter(entro).length + " de " + vend.length, "vendedores ya entraron"],
       ["sube", vend.filter(semana).length + " de " + vend.length, "entraron en los últimos 7 días"],
       ...(soloEquipo ? [] : [["escudo", sups.filter(entro).length + " de " + sups.length, "supervisores entraron"],
       ["trofeo", jefes.filter(entro).length + " de " + jefes.length, "jefes entraron"]])];
  for (const [ico, num, lbl] of tarjetas) {
    const k = el("div", "kpi"), ic = el("div", "kpi-ico"), tx = el("div");
    ic.append(icono(ico)); tx.append(el("b", null, num), el("span", null, lbl)); k.append(ic, tx); kpis.append(k);
  }
  const act = el("button", "orden refrescar", "Actualizar"); act.type = "button"; act.addEventListener("click", alActualizar);
  top.append(kpis, act);
  caja.append(top);
  if (traccar) { const ss = bloqueSinSenal(p, vend, ing, acepto, configuro, soloEquipo); if (ss) caja.append(ss); }

  // una sola tabla: jefe ▸ supervisor ▸ vendedor, con el día por día (✓ entró · ✗ no entró); de menor a mayor adherencia
  const fechaLima = t => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(t);
  const hoy = fechaLima(p.ahora ? new Date(p.ahora) : new Date());
  const todasFechas = (p.ingresos || []).flatMap(x => x.dias || []);
  const desde = [todasFechas.length ? todasFechas.reduce((a, b) => a < b ? a : b) : hoy, hoy.slice(0, 8) + "01"].sort()[1];
  const dias = [];
  for (let t = new Date(desde + "T12:00:00Z"); fechaLima(t) <= hoy && dias.length < 62; t = new Date(t.getTime() + 86400000)) dias.push(fechaLima(t));
  const DSEM = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"];
  const domingo = f => new Date(f + "T12:00:00Z").getUTCDay() === 0;
  const barraAdh = (k, n) => {
    const b = el("div", "avance");
    b.append(el("span", null, k + " de " + n + " · " + pct(n ? k / n : 0)), barraXP(k, n, k === n ? "lleno fino" : "fino"));
    return b;
  };
  const ultimoTxt = x => traccar ? (x && x.tipo === "Vendedor" ? (entro(x) ? fmtFecha(ing.get(x.usuario).ultimo) : ETAPAS[etapa(x)][0]) : "")
    : x && entro(x) ? fmtFecha(ing.get(x.usuario).ultimo) : "Nunca entró";
  const tasa = vs => vs.length ? vs.filter(entro).length / vs.length : 0;
  const diasGrupo = vs => dias.map(dia => {
    const k = vs.filter(v => diasDe(v).has(dia)).length;
    if (domingo(dia)) return td(k ? String(k) : "·", "c dia tenue");
    return td(k + "/" + vs.length, "c dia " + (k === vs.length ? "ok" : k / vs.length >= 0.7 ? "" : "mal"));
  });
  const sangria = (celda, nivel) => { celda.style.paddingLeft = (10 + nivel * 20) + "px"; return celda; };
  const boton = (txt, alAbrir) => {
    const b = el("button", "desplegar", "▸ " + txt); b.type = "button"; b.setAttribute("aria-expanded", "false");
    b.addEventListener("click", () => { const ab = b.getAttribute("aria-expanded") === "true"; alAbrir(!ab); });
    b.poner = ab => { b.setAttribute("aria-expanded", String(ab)); b.textContent = (ab ? "▾ " : "▸ ") + txt; };
    return b;
  };
  let filasAdh = [];
  const porJefe = new Map();
  for (const v of vend) { if (!porJefe.has(v.jefe)) porJefe.set(v.jefe, []); porJefe.get(v.jefe).push(v); }
  const ordenJefes = [...porJefe.entries()].map(([jefe, vs]) => ({ jefe, vs })).sort((a, b) => tasa(a.vs) - tasa(b.vs) || b.vs.length - a.vs.length);
  for (const g of ordenJefes) {
    const persona = jefes.find(x => x.jefe === g.jefe), k = g.vs.filter(entro).length;
    const fj = el("tr", "jefe-fila");
    const supsDeJefe = [];
    const bj = boton(g.jefe, ab => {
      bj.poner(ab);
      for (const s of supsDeJefe) { s.fila.hidden = !ab; if (!ab) { s.boton.poner(false); for (const fv of s.vends) fv.hidden = true; } }
    });
    fj.append(sangria(td(bj), 0), td(barraAdh(k, g.vs.length)), td(String(g.vs.length - k), "c " + (g.vs.length - k ? "mal" : "ok")), ...diasGrupo(g.vs),
      td(""), td(ultimoTxt(persona), "c " + (traccar ? "" : persona && entro(persona) ? "ok" : "mal")));
    filasAdh.push(fj);
    const porSup = new Map();
    for (const v of g.vs) { if (!porSup.has(v.supervisor)) porSup.set(v.supervisor, []); porSup.get(v.supervisor).push(v); }
    [...porSup.entries()].map(([sup, vs]) => ({ sup, vs })).sort((a, b) => tasa(a.vs) - tasa(b.vs) || b.vs.length - a.vs.length).forEach(sg => {
      const ps = sups.find(x => x.supervisor === sg.sup), ks = sg.vs.filter(entro).length;
      const fs = el("tr", "sup-fila"); fs.hidden = true;
      const vends = [];
      const bs = boton(sg.sup, ab => { bs.poner(ab); for (const fv of vends) fv.hidden = !ab; });
      fs.append(sangria(td(bs), 1), td(barraAdh(ks, sg.vs.length)), td(String(sg.vs.length - ks), "c " + (sg.vs.length - ks ? "mal" : "ok")), ...diasGrupo(sg.vs),
        td(""), td(ultimoTxt(ps), "c " + (traccar ? "" : ps && entro(ps) ? "ok" : "mal")));
      filasAdh.push(fs);
      [...sg.vs].sort((a, b) => diasDe(a).size - diasDe(b).size || (traccar ? etapa(a) - etapa(b) : 0) || a.nombre.localeCompare(b.nombre)).forEach(v => {
        const set = diasDe(v), fv = el("tr", set.size ? "vend-fila" : "vend-fila nunca"); fv.hidden = true;
        const horas = (ing.get(v.usuario) || {}).horas || {};
        fv.append(sangria(td(v.nombre), 2), td(""), td(set.size ? "" : "Nunca", "c mal"),
          ...dias.map(dia => {
            const si = set.has(dia), c = td(si ? "✓" : domingo(dia) ? "·" : "✗", "c dia " + (si ? "ok" : domingo(dia) ? "tenue" : "mal"));
            if (traccar && horas[dia]) c.title = "De " + horas[dia];
            return c;
          }),
          td(set.size + " de " + dias.length, "c " + (set.size ? "" : "mal")), td(ultimoTxt(v), "c " + (set.size ? "" : "mal")));
        if (traccar && !set.size) fv.lastChild.title = "Qué falta: " + ETAPAS[etapa(v)][1];
        vends.push(fv);
        filasAdh.push(fv);
      });
      supsDeJefe.push({ fila: fs, boton: bs, vends });
    });
  }
  if (soloEquipo) {
    filasAdh = filasAdh.filter(f => f.classList.contains("vend-fila"));
    for (const f of filasAdh) { f.hidden = false; f.firstChild.style.paddingLeft = "10px"; f.cells[2].remove(); f.cells[1].remove(); }
  }
  const cabDias = dias.map(f => [DSEM[new Date(f + "T12:00:00Z").getUTCDay()] + " " + f.slice(8, 10) + "." + f.slice(5, 7), "c"]);
  const envolver = t => { const w = el("div", "tab-scroll"); w.append(t); return w; };
  const verbo = traccar ? "mandó su ubicación" : "entró", verbos = traccar ? "mandaron su ubicación" : "entraron";
  caja.append(el("h3", "adh-sub", soloEquipo ? "Tu equipo · por día: ✓ " + verbo + " · ✗ no " + verbo + " · de menos a más días"
    : "Jefe › supervisor › vendedor · clic para abrir · por día: vendedores que " + verbos + " (✓ " + verbo + " · ✗ no " + verbo + ")"),
    envolver(tablaSimple([[soloEquipo ? "Vendedor" : "Equipo"],
      ...(soloEquipo ? [] : [[traccar ? "Vendedores que la mandaron" : "Vendedores que entraron", "c"], [traccar ? "Nunca la mandaron" : "Nunca entraron", "c"]]),
      ...cabDias, ["Días", "c"], [traccar ? "Última ubicación" : "Último ingreso", "c"]], filasAdh)));

  // los propios supervisores y jefes, día por día
  const filaLider = x => {
    const set = diasDe(x), info = ing.get(x.usuario), f = el("tr", "sup-fila");
    f.append(td(x.nombre), td(x.tipo, "tenue"));
    for (const dia of dias) { const si = set.has(dia); f.append(td(si ? "✓" : domingo(dia) ? "·" : "✗", "c dia " + (si ? "ok" : domingo(dia) ? "tenue" : "mal"))); }
    f.append(td(set.size + " de " + dias.length, "c " + (set.size ? "" : "mal")), td(info ? fmtFecha(info.ultimo) : "Nunca entró", "c " + (info ? "" : "mal")));
    return f;
  };
  if (!soloEquipo && !traccar) {
    const filasS = [...sups, ...jefes].sort((a, b) => diasDe(a).size - diasDe(b).size || a.nombre.localeCompare(b.nombre)).map(filaLider);
    caja.append(el("h3", "adh-sub", "Supervisores y jefes · día por día"), envolver(tablaSimple([["Nombre"], ["Rol"], ...cabDias, ["Días", "c"], ["Último ingreso", "c"]], filasS)));
  }
  caja.append(el("div", "nota", traccar
    ? "Desde el " + desde.slice(8, 10) + "." + desde.slice(5, 7) + ", primer día de Traccar. ✓ = mandó su ubicación ese día (pasa el mouse sobre el ✓ para ver de qué hora a qué hora). A quien nunca la mandó, la última columna le dice en qué paso se quedó (pasa el mouse para ver qué le falta). Se registra de lunes a sábado de 08:00 a 19:30. Hora de Lima."
    : "Desde el " + desde.slice(8, 10) + "." + desde.slice(5, 7) + ", primer día con ingresos registrados. Domingo sin ingreso: ·. Hora de Lima."));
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

let datosEquipo = null;
function botonTablero(d) {
  const viejo = document.getElementById("btn-tablero");
  if (viejo) viejo.remove();
  if (!d.lector && !d.tablero) return;   // gerencia (todo) y cada jefe (solo su jefatura, archivo propio)
  datosEquipo = d;
  const der = document.querySelector("header .der");
  const b = el("button", "salir-top tablero-btn", "Tablero de venta");
  b.id = "btn-tablero";
  b.type = "button";
  b.addEventListener("click", () => { document.body.classList.remove("en-mapa"); document.body.classList.add("en-tablero"); vistaTablero(); });
  if (der) der.prepend(b);
  // mapa de gerencia: cobertura, penetración, base de clientes y venta por plano (archivo cifrado aparte, solo gerencia)
  const vm = document.getElementById("btn-mapa");
  if (vm) vm.remove();
  if (!d.lector) return;   // el mapa trae la base de clientes de todos: solo gerencia
  const m = el("button", "salir-top tablero-btn", "Mapa");
  m.id = "btn-mapa";
  m.type = "button";
  m.addEventListener("click", () => { location.href = "gm/"; });  // el mapa de gerencia es una página aparte (gm/), con la misma sesión
  if (der) der.prepend(m);
}

function volverEquipos() {
  document.body.classList.remove("en-tablero");
  document.body.classList.remove("en-mapa");
  if (datosEquipo) mostrar(datosEquipo, { sinRegistro: true });
}

cargar();


// ------------------------------------------------------------------------------------- ubicación en ruta (prueba)
// Con el permiso del usuario: la posición viaja firmada a Supabase cada 2 minutos mientras la página esté abierta.
// La web no puede seguir enviando con el celular bloqueado o la página cerrada; eso lo hará la app.
const UB_CADA = 120000;
const UB_CLAVE = "alcanzaaz-ubicacion";
let ubWatch = null, ubUltimo = 0, ubWake = null;

function ubicacionActiva() { try { return localStorage.getItem(UB_CLAVE) === "1"; } catch (e) { return false; } }

async function mantenerPantalla(on) {
  try {
    if (on && "wakeLock" in navigator && !ubWake) ubWake = await navigator.wakeLock.request("screen");
    if (!on && ubWake) { await ubWake.release(); ubWake = null; }
  } catch (e) { /* el navegador no lo permite: se sigue sin bloqueo de pantalla */ }
}

let ubReloj = null;
function iniciarEnvio(d, estado) {
  if (ubWatch !== null || !navigator.geolocation) return;
  // watchPosition solo avisa cuando el celular se mueve: un reloj pide la posición cada 2 minutos aunque esté quieto
  ubReloj = setInterval(() => navigator.geolocation.getCurrentPosition(p => enviarPos(d, estado, p), () => {}, { enableHighAccuracy: true, maximumAge: 20000, timeout: 30000 }), UB_CADA);
  ubWatch = navigator.geolocation.watchPosition(pos => enviarPos(d, estado, pos), err => {
    estado.textContent = err.code === 1 ? "El celular no dio permiso de ubicación. Actívalo en la configuración del navegador." : "No se pudo leer la ubicación: " + err.message;
  }, { enableHighAccuracy: true, maximumAge: 30000, timeout: 30000 });
  mantenerPantalla(true);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && ubWatch !== null) mantenerPantalla(true); });
}

async function enviarPos(d, estado, pos) {
  {
    const ahora = Date.now();
    if (ahora - ubUltimo < UB_CADA - 5000) return;
    ubUltimo = ahora;
    const ok = await llamarBuzon(d, "registrar_ubicacion", { p_usuario: d.yo.usuario, p_firma: d.yo.firma,
      p_lat: pos.coords.latitude, p_lon: pos.coords.longitude, p_precision: Math.round(pos.coords.accuracy) });
    const h = new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });
    estado.textContent = ok ? "Activa · última ubicación enviada a las " + h + " (precisión " + Math.round(pos.coords.accuracy) + " m)"
      : "Activa · no se pudo enviar a las " + h + "; se reintenta en 2 minutos";
    if (!ok) ubUltimo = ahora - UB_CADA + 30000;
  }
}

function detenerEnvio() {
  if (ubWatch !== null) navigator.geolocation.clearWatch(ubWatch);
  if (ubReloj !== null) clearInterval(ubReloj);
  ubWatch = null;
  ubReloj = null;
  mantenerPantalla(false);
}

// Desde el 10.12.2026 la ubicación en ruta va con la app Traccar Client (envía con el celular bloqueado). La prueba desde esta
// página ya no envía nada: se apaga si estaba activa. El vendedor acepta el consentimiento aquí y ve su código para la app.
const TRACCAR_OK = "alcanzaaz-traccar-consentimiento";
function bloqueUbicacion(d) {
  try { localStorage.removeItem(UB_CLAVE); } catch (e) { /* nada */ }
  detenerEnvio();
  if (!d.yo || !d.buzon || !d.gps) return null;
  const b = bloque("ancha ubicacion", "Mi celular para la ruta (Traccar)", "rayo");
  // consentimiento (versión traccar-v2, guardada en gps.textos_consentimiento): corto y orientado a la venta; el detalle va desplegable
  const txt = el("div", "ub-txt");
  txt.append(el("p", null, "Conecta tu recorrido con el mapa de oportunidades y te orientamos hacia las zonas con más hogares por vender."));
  const det = el("details", "ub-detalle");
  det.append(el("summary", null, "Ver detalle"),
    el("p", null, "Usa la app gratuita Traccar Client. Solo registra tu ubicación en tu jornada (lunes a sábado de 08:00 a 19:30), " +
      "se usa solo para la gestión comercial, no se comparte fuera de la empresa y puedes dejar de compartirla cuando quieras con el mismo botón."));
  txt.append(det);
  const estado = el("div", "ub-estado");
  const btn = el("button", "ub-btn"); btn.type = "button";
  const pasos = el("div", "ub-pasos");
  // 28.12.2026: la aceptación se lee del servidor (gps_mi_estado), no del celular. La marca vieja era por celular y en un
  // celular compartido mostraba "aceptado" a quien nunca aceptó. Si el servidor no responde, se usa una marca por persona.
  const claveOk = TRACCAR_OK + ":" + String(d.yo.usuario).toLowerCase();
  try { localStorage.removeItem(TRACCAR_OK); } catch (e) { /* nada */ }
  let srv = null;
  const aceptado = () => {
    if (srv) return !!srv.acepta;
    try { return localStorage.getItem(claveOk) === "1"; } catch (e) { return false; }
  };
  const senal = el("div", "ub-senal");
  const dejar = el("button", "ub-dejar", "Dejar de compartir mi ruta"); dejar.type = "button";
  const leerEstado = async () => {
    const r = await llamarBuzon(d, "gps_mi_estado", { p_usuario: d.yo.usuario, p_firma: d.yo.firma });
    if (r && typeof r === "object") srv = r;
    return srv;
  };
  const copiar = (texto, rot) => { const c = el("button", "ub-copiar", rot); c.type = "button";
    c.addEventListener("click", async () => { try { await navigator.clipboard.writeText(texto); c.textContent = "Copiado"; } catch (e) { c.textContent = "Cópialo a mano"; } setTimeout(() => { c.textContent = rot; }, 2500); });
    return c; };
  const pintar = () => {
    const on = aceptado();
    btn.textContent = "Acepto configurar mi celular";
    btn.hidden = on;
    dejar.hidden = !on;
    const [tono, texto] = on ? textoSenal(srv) : ["", ""];
    senal.className = "ub-senal" + (tono ? " " + tono : "");
    senal.textContent = texto;
    senal.hidden = !texto;
    pasos.replaceChildren();
    if (!on) { estado.textContent = ""; return; }
    // configuración con un toque (enlace oficial de Traccar Client: org.traccar.client://config); en Android va como intent,
    // que abre la app aunque el navegador no conozca el esquema y, si no está instalada, lleva a Play Store
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    const ajustes = new URLSearchParams({ id: d.gps.codigo, url: d.gps.url, accuracy: "high", interval: "60", distance: "30",
                                          heartbeat: "60", stop_detection: "false", buffer: "true", wakelock: "true" }).toString();
    const tienda = ios ? "https://apps.apple.com/app/traccar-client/id843156974"
                       : "https://play.google.com/store/apps/details?id=org.traccar.client";
    const enlace = (ruta) => ios ? `org.traccar.client://${ruta}`
      : `intent://${ruta}#Intent;scheme=org.traccar.client;package=org.traccar.client;S.browser_fallback_url=${encodeURIComponent(tienda)};end`;
    const paso = (n, titulo, detalle, boton, href) => {
      const p = el("div", "ub-paso");
      const t = el("div", "ub-paso-t"); t.append(el("b", "ub-paso-n", String(n)), el("span", null, titulo));
      p.append(t);
      if (detalle) p.append(el("p", null, detalle));
      if (boton) { const a = el("a", "ub-accion", boton); a.href = href; if (href.startsWith("http")) a.target = "_blank"; p.append(a); }
      return p;
    };
    const manual = el("details", "ub-manual");
    manual.append(el("summary", null, "¿El botón no funcionó? Llénalo a mano"));
    const cod = el("div", "ub-codigo"); cod.append(el("span", null, "Identificador (tu DNI): "), el("b", null, d.gps.codigo), copiar(d.gps.codigo, "Copiar DNI"));
    const url = el("div", "ub-url"); url.append(el("span", null, "URL del servidor: "), el("code", null, d.gps.url), copiar(d.gps.url, "Copiar URL"));
    const lnk = el("div", "ub-url");
    const enlaceWsp = location.origin + location.pathname.replace(/[^/]*$/, "") + "configurar.html?id=" + d.gps.codigo;
    lnk.append(el("span", null, "Enlace para abrirlo desde otro celular o WhatsApp: "), copiar(enlaceWsp, "Copiar enlace de configuración"));
    manual.append(cod, url, lnk, el("p", null, "Precisión alta · Intervalo 60 · Distancia 30 · Heartbeat (latido) 60 · Detección de parada (Stop detection) apagada · Wake lock encendido."));
    pasos.append(
      paso(1, "Instala Traccar Client", "Es gratis. Si ya la tienes, pasa al paso 2.", ios ? "Abrir App Store" : "Abrir Play Store", tienda),
      (() => { const p2 = paso(2, "Configúrala con un toque", "Se abre Traccar y te pregunta si aplicas la configuración: toca Aceptar (OK).", "Configurar mi Traccar", enlace(`config?${ajustes}`));
        p2.querySelector("a").addEventListener("click", () => { llamarBuzon(d, "gps_aviso", { p_usuario: d.yo.usuario, p_firma: d.yo.firma, p_accion: "config_v2" }).catch(() => null); });
        return p2; })(),
      paso(3, "Da los permisos", ios ? "Ubicación: Siempre, con Ubicación exacta. Notificaciones: Permitir."
        : "Ubicación: Permitir todo el tiempo, con ubicación precisa. Notificaciones: Permitir. Batería de Traccar: Sin restricciones.", null, null),
      paso(4, "Actívala", "Después se prende y se apaga sola en tu jornada.", "Activar Traccar", enlace("action/start")),
      manual);
    estado.textContent = "";
  };
  const registrar = async (acepta) => {
    const ok = await llamarBuzon(d, "registrar_consentimiento_ubicacion", { p_usuario: d.yo.usuario, p_firma: d.yo.firma, p_acepta: acepta, p_dispositivo: "traccar" });
    if (!ok) { estado.textContent = "No se pudo registrar. Revisa tu conexión e inténtalo otra vez."; return; }
    try { if (acepta) localStorage.setItem(claveOk, "1"); else localStorage.removeItem(claveOk); } catch (e) { /* nada */ }
    if (srv) srv = { ...srv, acepta };
    pintar();
    if (!acepta) estado.textContent = "Listo, ya no se comparte tu ruta. Puedes apagar Traccar en la app.";
    await leerEstado();
    pintar();
    if (!acepta) estado.textContent = "Listo, ya no se comparte tu ruta. Puedes apagar Traccar en la app.";
  };
  btn.addEventListener("click", () => registrar(true));
  // dejar de compartir va aparte, chico y con confirmación: el botón grande que cambiaba de sentido hacía que la gente se
  // retirara sin querer (274 retiros del 10 al 28.12, 111 deshechos en menos de 2 minutos)
  dejar.addEventListener("click", () => {
    if (!window.confirm("¿Seguro que quieres dejar de compartir tu ruta? Mientras no vuelvas a aceptar, no apareces en el mapa.")) return;
    registrar(false);
  });
  b.append(txt, senal, btn, estado, pasos, dejar);
  pintar();
  leerEstado().then(pintar);
  // la línea de estado se refresca sola cada 2 minutos mientras la página está abierta
  const reloj = setInterval(() => {
    if (!b.isConnected) { clearInterval(reloj); return; }
    if (document.visibilityState === "visible") leerEstado().then(pintar);
  }, 120000);
  return b;
}

// Lo que el servidor recibe de verdad de este vendedor, en una línea. Jornada: lunes a sábado de 08:00 a 19:30 (gps.config).
function textoSenal(s) {
  if (!s) return ["", ""];
  if (!s.catalogo) return ["mal", "Tu celular todavía no está habilitado para la ruta. Avísale a tu supervisor."];
  const lima = (t) => new Date(new Date(t).toLocaleString("en-US", { timeZone: "America/Lima" }));
  const ahora = lima(s.ahora || Date.now());
  const minDia = ahora.getHours() * 60 + ahora.getMinutes();
  const enJornada = ahora.getDay() !== 0 && minDia >= 8 * 60 && minDia <= 19 * 60 + 30;
  const fuera = enJornada ? "" : " Fuera de la jornada (lunes a sábado, de 8:00 a 19:30) no se guarda nada.";
  const hhmm = (t) => String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0");
  const mismoDia = (a, b) => a.toDateString() === b.toDateString();
  const ult = s.ultima ? lima(s.ultima) : null;
  const rech = s.rechazo_at ? lima(s.rechazo_at) : null;
  const acepto = s.acepta_at ? lima(s.acepta_at) : null;
  // un rechazo cuenta solo si es de hoy, posterior a la aceptación y a la última ubicación guardada
  const rechVale = rech && mismoDia(rech, ahora) && (!acepto || rech > acepto) && (!ult || rech > ult);
  if (rechVale && s.rechazo === "sin_ubicacion")
    return ["mal", "Tu Traccar se conecta, pero no manda tu ubicación. Dale permiso de ubicación «todo el tiempo», con ubicación precisa, y prende el GPS (paso 3)."];
  if (ult && mismoDia(ult, ahora)) {
    const hace = Math.round((ahora - ult) / 60000);
    if (hace <= 15) return ["ok", "Te estamos recibiendo bien: tu última ubicación llegó a las " + hhmm(ult) + "."];
    return [enJornada ? "med" : "ok", "Tu última ubicación llegó hoy a las " + hhmm(ult) + "." +
      (enJornada ? " Si estás en ruta, abre Traccar y revisa que siga activo (paso 4)." : fuera)];
  }
  if (ult) {
    const dia = String(ult.getDate()).padStart(2, "0") + "." + String(ult.getMonth() + 1).padStart(2, "0");
    return [enJornada ? "mal" : "med", "Hoy todavía no llega tu ubicación (la última fue el " + dia + " a las " + hhmm(ult) + ")." +
      (enJornada ? " Abre Traccar y actívalo (paso 4); si sigue sin llegar, revisa los permisos (paso 3)." : fuera)];
  }
  if (!s.app) return [enJornada ? "mal" : "med", "Aún no recibimos nada de tu celular. Sigue los pasos 1 a 4." + fuera];
  return [enJornada ? "mal" : "med", "Tu Traccar ya está configurado, pero todavía no manda tu ubicación. Actívalo (paso 4) y revisa los permisos (paso 3)." + fuera];
}

// gerencia: quién compartió hoy, su última posición y su recorrido en el mapa
function verUbicaciones(d) {
  const caja = el("div", "ub-ger");
  const btn = el("button", "avs-ver", "Ver ubicaciones de hoy");
  btn.type = "button";
  const out = el("div");
  btn.addEventListener("click", async () => {
    out.textContent = "Cargando…";
    const r = await llamarBuzon(d, "leer_ubicaciones", { p_token: d.lector });
    if (!r) { out.textContent = "No se pudo leer."; return; }
    const nombres = new Map((d.directorio || []).map(x => [x.usuario.toLowerCase(), x.nombre]));
    const por = new Map();
    for (const p of r.puntos) { if (!por.has(p.u)) por.set(p.u, []); por.get(p.u).push(p); }
    const acepta = new Map(r.consentimientos.map(c => [c.u, c.acepta]));
    if (!por.size) { out.textContent = "Hoy nadie compartió su ubicación todavía. Con consentimiento activo: " + [...acepta.values()].filter(Boolean).length + "."; return; }
    const t = el("table", "avs-tabla");
    const cab = el("tr");
    for (const h of ["Usuario", "Puntos", "Primera", "Última", "Mapa"]) cab.append(el("th", null, h));
    t.append(cab);
    const hora = s => new Date(s).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });
    for (const [u, pts] of por) {
      const ult = pts[pts.length - 1];
      const paso = Math.max(1, Math.ceil(pts.length / 9));
      const ruta = pts.filter((_, i) => i % paso === 0).concat([ult]).map(p => p.lat.toFixed(5) + "," + p.lon.toFixed(5));
      const a = el("a", null, "Ver recorrido");
      a.href = "https://www.google.com/maps/dir/" + ruta.join("/");
      a.target = "_blank"; a.rel = "noopener";
      const tr = el("tr");
      const td = el("td"); td.append(a);
      tr.append(el("td", null, nombres.get(u) || u), el("td", "num", String(pts.length)), el("td", "num", hora(pts[0].t)), el("td", "num", hora(ult.t)), td);
      t.append(tr);
    }
    out.replaceChildren(t);
  });
  caja.append(btn, out);
  return caja;
}
