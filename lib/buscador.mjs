// Búsqueda (SearXNG) y lectura de páginas públicas. Sin dependencias ni registros.
import https from "node:https";
import dns from "node:dns";
import net from "node:net";

const MAX_BYTES = 2_500_000, PLAZO = 15_000;
const AGENTE = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";

// Una consulta nunca debe llevar datos personales: fuera correos, cuentas y números largos.
export function limpiarConsulta(q) {
  return String(q ?? "").replace(/\S+@\S+/g, " ").replace(/\b[A-Z]{2}\d{2}(?:\s?[\dA-Z]{4}){3,}\b/gi, " ")
    .replace(/\d(?:[ .-]?\d){5,}/g, " ").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
}

// Los motores gratuitos limitan las consultas: si los de siempre no dan nada, se pide a otros.
const RESERVA = ["yahoo,bing news", "yahoo"];
async function consultar(q, searxng, motores, max) {
  const u = new URL("/search", searxng);
  u.search = new URLSearchParams({ q, format: "json", language: "es-ES", ...(motores && { engines: motores }) });
  const r = await fetch(u, { signal: AbortSignal.timeout(20_000), headers: { "x-forwarded-for": "127.0.0.1" } });
  if (!r.ok) throw new Error("buscador " + r.status);
  const { results = [] } = await r.json(), vistos = new Set(), salida = [];
  for (const x of results) {
    if (!/^https:\/\/[^/]/.test(x.url ?? "") || vistos.has(x.url)) continue;
    vistos.add(x.url);
    salida.push({ titulo: String(x.title ?? "").slice(0, 120), url: x.url, extracto: String(x.content ?? "").replace(/\s+/g, " ").slice(0, 320) });
    if (salida.length === max) break;
  }
  return salida;
}
export async function buscar(consulta, { searxng, max = 6, pausa = 4000 } = {}) {
  const q = limpiarConsulta(consulta);
  if (q.length < 3) return [];
  let mejor = [], error;
  for (const [i, motores] of ["", ...RESERVA].entries()) {
    if (i === 2) await new Promise((r) => setTimeout(r, pausa));
    try { const r = await consultar(q, searxng, motores, max); if (r.length > mejor.length) mejor = r; error = null; } catch (e) { error = e; }
    if (mejor.length >= 3) break;
  }
  if (!mejor.length && error) throw error;
  return mejor;
}

const privadas = new net.BlockList();
for (const [r, n] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]]) privadas.addSubnet(r, n, "ipv4");
export const ipPublica = (ip) => net.isIPv4(ip) && !privadas.check(ip, "ipv4");

// La IP se comprueba en el momento de conectar: ningún nombre puede llevar a la red de casa.
function lookup(host, op, cb) {
  dns.lookup(host, { family: 4, all: true }, (e, l) => {
    if (e) return cb(e);
    if (!l.length || !l.every((x) => ipPublica(x.address))) return cb(new Error("dirección no permitida"));
    op.all ? cb(null, l) : cb(null, l[0].address, 4);
  });
}

function pedir(url) {
  return new Promise((ok, mal) => {
    if (net.isIP(url.hostname.replace(/[[\]]/g, "")) || (url.port && url.port !== "443") || url.username) return mal(new Error("dirección no permitida"));
    const r = https.get(url, { lookup, agent: false, headers: { "user-agent": AGENTE, accept: "text/html,text/plain,application/json", "accept-language": "es-ES,es", "accept-encoding": "identity" } }, async (res) => {
      try {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.destroy(); return ok({ salto: new URL(res.headers.location, url) }); }
        if (res.statusCode !== 200) { res.destroy(); return mal(new Error("la página respondió " + res.statusCode)); }
        const tipo = res.headers["content-type"] ?? "";
        if (!/text\/|json|xml/.test(tipo)) { res.destroy(); return mal(new Error("formato no legible (" + tipo.split(";")[0] + ")")); }
        const b = []; let n = 0;
        for await (const p of res) { n += p.length; b.push(p); if (n > MAX_BYTES) { res.destroy(); break; } }
        ok({ tipo, cuerpo: Buffer.concat(b) });
      } catch (e) { mal(e); }
    });
    const t = setTimeout(() => r.destroy(new Error("la página tarda demasiado")), PLAZO);
    r.on("close", () => clearTimeout(t)); r.on("error", mal);
  });
}

const ENT = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', euro: "€", aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú", Ntilde: "Ñ", uuml: "ü", iexcl: "¡", iquest: "¿", ndash: "–", mdash: "—", hellip: "…", laquo: "«", raquo: "»", ordm: "º", ordf: "ª" };
export function aTexto(html) {
  return html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|noscript|svg|nav|header|footer|form|iframe|template)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<\/(td|th)>/gi, " | ").replace(/<(br|\/p|\/li|\/h\d|\/tr|\/div|\/section)\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ")
    .replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => { if (e[0] !== "#") return ENT[e] ?? " "; const c = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1); return c > 31 && c < 0x10ffff ? String.fromCodePoint(c) : " "; })
    .replace(/[ \t\r\u00a0]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{2,}/g, "\n").trim();
}

const plano = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// Devuelve los párrafos que hablan de lo pedido (y los que llevan precios), no la página entera.
export function fragmentos(texto, tema, max = 4500) {
  if (texto.length <= max) return texto;
  const claves = [...new Set(plano(tema ?? "").split(/[^\p{L}\d]+/u).filter((p) => p.length > 3))];
  const l = texto.split("\n").flatMap((x) => x.match(/.{1,500}(?:\s|$)|.{1,500}/g) ?? []).map((t, i) => {
    const p = plano(t);
    return { i, t: t.trim(), n: claves.filter((c) => p.includes(c)).length * 2 + (/\d[\d.,]*\s?(€|eur|%|cent)/i.test(t) ? 2 : 0) + (i < 6 ? 1 : 0) };
  }).filter((x) => x.t);
  let n = 0; const si = new Set();
  for (const x of [...l].sort((a, b) => b.n - a.n || a.i - b.i)) { if (n + x.t.length > max) continue; n += x.t.length + 1; si.add(x.i); }
  return l.filter((x) => si.has(x.i)).map((x) => x.t).join("\n");
}

export async function leer(direccion, tema) {
  let u = new URL(direccion);
  for (let i = 0; i < 5; i++) {
    if (u.protocol === "http:") u.protocol = "https:";
    if (u.protocol !== "https:") throw new Error("dirección no permitida");
    const r = await pedir(u);
    if (r.salto) { u = r.salto; continue; }
    const juego = /charset=["']?(iso-8859-1|windows-1252|latin1)/i.test(r.tipo + r.cuerpo.subarray(0, 2000).toString("latin1")) ? "windows-1252" : "utf-8";
    const t = new TextDecoder(juego).decode(r.cuerpo);
    const texto = /html|xml/.test(r.tipo) ? aTexto(t) : t;
    if (texto.length < 200) throw new Error("la página no muestra texto sin navegador");
    return { url: u.href, texto: fragmentos(texto, tema) };
  }
  throw new Error("demasiadas redirecciones");
}
