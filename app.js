"use strict";
const app = document.getElementById("app");
const lado = document.getElementById("lado");
const soles = v => "S/ " + Math.round(v).toLocaleString("es-PE");
const pct = v => Math.round(v * 100) + "%";
const ventas = n => n === 1 ? "1 venta" : n + " ventas";

function el(tag, cls, texto) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (texto !== undefined && texto !== null) e.textContent = texto;
  return e;
}
function vacio(msg) { app.replaceChildren(el("div", "vacio", msg)); }

function b64(s) { return Uint8Array.from(atob(s), c => c.charCodeAt(0)); }
function aB64(u8) { return btoa(String.fromCharCode(...u8)); }
const GUARDADO = "alcanzaaz_sesion";
function leerSesion() { try { return JSON.parse(localStorage.getItem(GUARDADO)); } catch (e) { return null; } }
function guardarSesion(s) { try { localStorage.setItem(GUARDADO, JSON.stringify(s)); } catch (e) { /* sin almacenamiento: se pide cada vez */ } }
function salir() { try { localStorage.removeItem(GUARDADO); } catch (e) { /* nada que borrar */ } lado.replaceChildren(); login(); }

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

function mostrar(d) {
  if (d.tipo === "vendedor") vistaVendedor(d); else vistaEquipo(d);
  const nivel = d.tipo === "vendedor" ? d.vendedor.nivel : null;
  // en el celular: dos botones que abren la oferta y los niveles; en la computadora van en la columna derecha
  const botones = el("div", "botones-info");
  for (const [txt, fn] of [["Oferta del mes", () => panelOferta(d)], ["Niveles y pagos", () => panelNiveles(d, nivel)]]) {
    const b = el("button", "late", txt);
    b.addEventListener("click", () => abrirModal(fn()));
    botones.append(b);
  }
  app.insertBefore(botones, app.children[3] || null);  // debajo del saludo, el supervisor y el nivel
  lado.replaceChildren(panelOferta(d), panelNiveles(d, nivel));
  const b = el("button", "salir", "Salir");
  b.addEventListener("click", salir);
  app.append(b);
}

function panelOferta(d) {
  const o = d.oferta, c = el("section", "card panel");
  c.append(el("h2", null, "Oferta del mes"), el("div", "panel-titulo", o.titulo), el("div", "etiqueta late", "Vence: " + o.vigencia.toLowerCase().replace("hasta el ", "")));
  const t = el("table", "mini"), cab = el("tr");
  for (const h of ["Plan", "Precio", "Con 50%", "Meses"]) cab.append(el("th", null, h));
  t.append(cab);
  for (const [plan, fp, pp, meses, bono] of o.planes) {
    const f = el("tr"), celda = el("td");
    celda.append(el("span", null, plan));
    if (bono) celda.append(el("small", null, bono));
    f.append(celda, el("td", null, "S/ " + fp), el("td", "fuerte", "S/ " + pp.toFixed(2)), el("td", null, String(meses)));
    t.append(f);
  }
  c.append(t, el("div", "nota", o.vigencia + ". Siempre dile al cliente la fecha de fin."), el("div", "cupon", "Cupón: " + o.cupon));
  return c;
}

function panelNiveles(d, nivel) {
  const c = el("section", "card panel");
  c.append(el("h2", null, "Niveles del acelerador"));
  for (const n of d.niveles) {
    const f = el("div", "nivel" + (n.nivel === nivel ? " tuyo late" : ""));
    const rango = n.desde && n.hasta ? n.desde + " a " + n.hasta : n.desde ? n.desde + " o más" : "hasta " + n.hasta;
    const izq = el("div");
    izq.append(el("b", null, "Nivel " + n.nivel), el("span", null, "cuota de " + rango + (n.nivel === nivel ? " · tú estás aquí" : "")));
    f.append(izq, el("div", "monto", soles(n.unitario)));
    c.append(f);
  }
  c.append(el("div", "nota", "Pago por cada venta sobre tu cuota. Además, " + soles(d.reglas.extra_plan99) + " por cada plan de S/ 99. Se cobra si al menos " +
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

function login(error) {
  const f = el("form", "login");
  f.append(el("div", "saludo", "Ingresa a tu avance"), el("div", "sub", "Tu usuario es tu DNI. La clave te la da tu supervisor."));
  const u = el("input"); u.name = "u"; u.placeholder = "DNI o usuario"; u.autocomplete = "username"; u.required = true;
  const c = el("input"); c.name = "c"; c.type = "password"; c.placeholder = "Clave"; c.autocomplete = "current-password"; c.required = true;
  const b = el("button", null, "Entrar"); b.type = "submit";
  f.append(u, c, b);
  if (error) f.append(el("div", "mensaje alerta", error));
  f.addEventListener("submit", async ev => {
    ev.preventDefault();
    b.disabled = true; b.textContent = "Entrando…";
    try {
      const usuario = u.value.trim().replace(/\s+/g, ""), clave = c.value.trim();
      const llave = await llaveDe(usuario, clave);
      const d = await abrir(llave);
      if (!d) return login("Usuario o clave incorrectos. Revisa con tu supervisor.");
      guardarSesion({ k: aB64(llave) });
      mostrar(d);
    } catch (e) {
      login("No pudimos abrir tu avance. Intenta otra vez.");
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

function barra(valor, total, marca) {
  const b = el("div", "barra");
  const i = el("i", valor >= total ? "ok" : "");
  i.style.width = Math.min(100, total ? valor / total * 100 : 0) + "%";
  b.append(i);
  if (marca !== undefined) { const m = el("div", "meta"); m.style.left = "calc(" + marca * 100 + "% - 1px)"; b.append(m); }
  return b;
}

function fila2(izq, der, clase) {
  const f = el("div", "linea" + (clase ? " " + clase : ""));
  f.append(el("span", null, izq), el("b", null, der));
  return f;
}

function vistaVendedor(d) {
  const v = d.vendedor, R = d.reglas;
  const nodos = [];
  nodos.push(el("div", "saludo", "Hola, " + v.nombre));
  nodos.push(el("div", "sub", "Supervisor: " + v.supervisor + " · " + d.mes));
  const chip = el("div", "chip", "Nivel " + v.nivel + " · ");
  chip.append(el("b", null, soles(v.unitario)), " por cada venta sobre tu cuota");
  nodos.push(chip);
  if (d.pendiente) nodos.push(el("div", "aviso", "Tu avance de " + d.mes.toLowerCase() + " se carga apenas llegue el primer reporte de instalaciones. Tu cuota y tu nivel ya están listos."));

  // 1 · la plata: cuánto le falta para empezar a ganar o cuánto ya gana
  const h = el("section", "card destacada");
  if (v.faltan > 0) {
    h.append(el("h2", null, "Para empezar a ganar"));
    const g = el("div", "grande", "Te faltan " + v.faltan);
    h.append(g, el("div", "nota", (v.faltan === 1 ? "instalación" : "instalaciones") + " para llegar a tu cuota de " + v.cuota +
      ". Desde la venta número " + (v.cuota + 1) + ", cada una te paga " + soles(v.unitario) + "."));
  } else {
    h.append(el("h2", null, "Ya estás ganando"));
    h.append(el("div", "grande", soles(v.ganado_total)));
    h.append(el("div", "nota", "Con 2 ventas más llegas a " + soles(v.ganado_total + 2 * v.unitario) + "."));
  }
  h.append(barra(v.instalaciones, v.cuota));
  const datos = el("div", "resumen");
  for (const [n, txt] of [[v.instalaciones, "instalaciones"], [v.cuota, "tu cuota"], [soles(v.ganado_total), "ganado"]]) {
    const c = el("div"); c.append(el("b", null, String(n)), el("span", null, txt)); datos.append(c);
  }
  h.append(datos);
  nodos.push(h);

  // 2 · cuánto puede cobrar: su proyección y una escalera de plata sobre la cuota
  const e = el("section", "card");
  e.append(el("h2", null, "¿Cuánto puedes cobrar este mes?"));
  const cierre = v.escenarios[0].cierre;
  e.append(el("div", "mensaje " + (cierre > v.cuota ? "ok" : "falta"), "A tu ritmo cierras en " + cierre + " instalaciones" +
    (cierre > v.cuota ? ": cobras " + soles(v.escenarios[0].ganas) + "." : ": te faltarían " + (v.cuota + 1 - cierre) + " para empezar a ganar.")));
  const base = Math.max(cierre, v.cuota);
  const semanas = Math.max(1, Math.round(d.dias_restantes / 6));
  [base + 2, base + 5, base + 10].forEach((c, i) => {
    const f = el("div", "escenario" + (i === 2 ? " mejor" : ""));
    const t = el("div");
    t.append(el("b", null, "Si cierras en " + c), el("span", null, d.dias_restantes ? "+" + ventas(Math.ceil((c - cierre) / semanas)) + " por semana sobre tu ritmo" : ""));
    f.append(t, el("div", "monto", soles((c - v.cuota) * v.unitario)));
    e.append(f);
  });
  e.append(el("div", "nota", "Cada venta sobre tu cuota de " + v.cuota + " te paga " + soles(v.unitario) + ". Tu ritmo de los últimos 14 días: " +
    v.ritmo.toFixed(1).replace(".", ",") + " por día de venta; quedan " + d.dias_restantes + " días de venta."));
  nodos.push(e);

  // 3 · la meta de la semana y del día
  if (v.faltan > 0 && d.dias_restantes > 0) {
    const m = el("section", "card");
    m.append(el("h2", null, "Tu meta para llegar a tu cuota"));
    const r = el("div", "resumen dos");
    for (const [n, txt] of [[v.meta_semana, "te faltan esta semana"], [v.por_dia.toFixed(1).replace(".", ","), "por día de venta"]]) {
      const c = el("div"); c.append(el("b", null, String(n)), el("span", null, txt)); r.append(c);
    }
    m.append(r);
    // la semana en curso: lo que lleva frente a lo que necesita hasta el sábado
    const objetivo = v.sem_act + v.meta_semana;
    m.append(el("div", "nota", "Llevas " + v.sem_act + " de " + objetivo + " esta semana" +
      (v.meta_semana ? ": te " + (v.meta_semana === 1 ? "falta 1" : "faltan " + v.meta_semana) + " hasta el sábado." : ". ¡Semana cumplida!")));
    m.append(barra(v.sem_act, Math.max(1, objetivo)));
    nodos.push(m);
  }

  // 4 · día a día y semana contra semana
  const s = el("section", "card ancha");
  s.append(el("h2", null, "Tus últimos 14 días" + (d.pendiente ? " (hasta el " + d.fin_serie + ")" : "")));
  const max = Math.max(1, ...v.serie.map(x => x.n));
  const graf = el("div", "barras");
  for (const x of v.serie) {
    const col = el("div", "col" + (x.dom ? " dom" : ""));
    const b = el("i"); b.style.height = (x.n / max * 100) + "%";
    col.append(el("small", null, x.n ? String(x.n) : ""), b, el("span", null, x.d));
    graf.append(col);
  }
  s.append(graf);
  const dif = v.sem_act - v.sem_ant;
  s.append(el("div", "mensaje " + (dif >= 0 ? "ok" : "falta"), "Esta semana " + v.sem_act + ", la pasada " + v.sem_ant + " a la misma altura: " +
    (dif > 0 ? "vas +" + dif + ". ¡Sigue así!" : dif === 0 ? "vas igual. Una más y la superas." : "vas " + dif + ". Todavía puedes recuperarla.")));
  nodos.push(s);

  // 5 · lo que hace ganar o perder plata
  const p = el("section", "card");
  p.append(el("h2", null, "Cuida tu pago"));
  if (!v.instalaciones) p.append(el("div", "nota", "Para cobrar el acelerador, al menos " + pct(R.min_fiberlux) + " de tu venta del mes tiene que ser Fiberlux."));
  else if (v.cumple_fiberlux) p.append(el("div", "mensaje ok", "Vas con " + pct(v.pct_fiberlux) + " Fiberlux: cumples la condición del " + pct(R.min_fiberlux) + "."));
  else p.append(el("div", "mensaje alerta", "Vas con " + pct(v.pct_fiberlux) + " Fiberlux. " + (v.ganado_total ? "Si no llegas al " + pct(R.min_fiberlux) + ", no cobras tus " + soles(v.ganado_total) + ". " : "") +
    (v.faltan_fiberlux === 1 ? "Tu próxima venta tiene que ser Fiberlux." : "Tus próximas " + v.faltan_fiberlux + " ventas tienen que ser Fiberlux.")));
  p.append(barra(v.pct_fiberlux, 1, R.min_fiberlux));
  p.append(fila2("Plan de S/ 99: cada venta te suma " + soles(R.extra_plan99), v.plan99 ? ventas(v.plan99) + " · " + soles(v.ganado_plan99) : "aún ninguna", "claro"));
  nodos.push(p);

  nodos.push(info(d));
  app.replaceChildren(...nodos);
}

function info(d) {
  const i = el("div", "info");
  for (const t of d.avisos) i.append(el("p", null, t));
  const caja = document.createDocumentFragment();
  caja.append(i, el("div", "pie", d.pendiente ? "Aún sin instalaciones del mes cargadas." : "Instalaciones por fecha de instalación, actualizado al " + d.actualizado + "."));
  return caja;
}

function vistaEquipo(d) {
  const nodos = [];
  nodos.push(el("div", "saludo", d.nombre));
  nodos.push(el("div", "sub", d.mes + " · " + d.vendedores.length + " vendedores"));
  if (d.pendiente) nodos.push(el("div", "aviso", "El avance de " + d.mes.toLowerCase() + " se carga apenas llegue el primer reporte de instalaciones."));
  const t = d.total;
  const res = el("div", "resumen");
  const dif = t.sem_act - t.sem_ant;
  for (const [n, txt] of [[t.instalaciones + " / " + t.cuota, "instalaciones / cuota"], [t.ganando + " / " + d.vendedores.length, "ya ganan acelerador"],
                          [(dif >= 0 ? "+" : "") + dif, "esta semana vs la pasada"]]) {
    const c = el("div"); c.append(el("b", null, n), el("span", null, txt)); res.append(c);
  }
  const c0 = el("section", "card ancha"); c0.append(el("h2", null, "Resumen"), res, barra(t.instalaciones, t.cuota));
  c0.append(el("div", "nota", t.cumplen_fiberlux + " de " + d.vendedores.length + " cumplen el " + pct(d.reglas.min_fiberlux) + " Fiberlux."));
  nodos.push(c0);
  const c1 = el("section", "card ancha");
  c1.append(el("h2", null, "A quién acompañar: de mayor a menor avance"));
  const sc = el("div", "tabla-scroll"), tb = el("table");
  const cab = el("tr");
  for (const h of ["Vendedor", "Avance", "Le faltan", "Semana", "Fiberlux", "Ganado"]) cab.append(el("th", null, h));
  tb.append(cab);
  for (const v of d.vendedores) {
    const f = el("tr");
    const ds = v.sem_act - v.sem_ant;
    f.append(el("td", null, v.nombre), el("td", null, v.instalaciones + "/" + v.cuota),
      el("td", v.faltan ? null : "ok-txt", v.faltan ? String(v.faltan) : "ganando"),
      el("td", ds >= 0 ? "ok-txt" : "no-txt", (ds > 0 ? "+" : "") + ds),
      el("td", v.instalaciones ? (v.cumple_fiberlux ? "ok-txt" : "no-txt") : null, v.instalaciones ? pct(v.pct_fiberlux) : "0%"),
      el("td", null, soles(v.ganado_total)));
    tb.append(f);
  }
  sc.append(tb); c1.append(sc); nodos.push(c1);
  nodos.push(info(d));
  app.replaceChildren(...nodos);
}

cargar();
