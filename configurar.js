"use strict";
// Enlace de configuración de Traccar Client para enviar por WhatsApp (12.12.2026): configurar.html?id=<DNI>.
// Arma el mismo enlace que la web AlcanZAAZ (org.traccar.client://config) para que el vendedor no escriba nada.
const SERVIDOR = "https://oflrcpxbobhjrdlivudf.supabase.co/functions/v1/traccar";
const id = (new URLSearchParams(location.search).get("id") || "").replace(/\D/g, "");
const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
const tienda = ios ? "https://apps.apple.com/app/traccar-client/id843156974" : "https://play.google.com/store/apps/details?id=org.traccar.client";
document.getElementById("tienda").href = tienda;
if (id.length < 6 || id.length > 9) {
  document.getElementById("error").hidden = false;
  document.getElementById("pasos").hidden = true;
} else {
  const dni = id.padStart(8, "0");   // en el servidor el identificador es el DNI de 8 dígitos
  const ajustes = new URLSearchParams({ id: dni, url: SERVIDOR, accuracy: "high", interval: "60", distance: "30",
                                        heartbeat: "60", stop_detection: "false", buffer: "true", wakelock: "true" }).toString();
  document.getElementById("config").href = ios ? "org.traccar.client://config?" + ajustes
    : "intent://config?" + ajustes + "#Intent;scheme=org.traccar.client;package=org.traccar.client;S.browser_fallback_url=" + encodeURIComponent(tienda) + ";end";
}
