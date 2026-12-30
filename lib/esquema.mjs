// Lo que decide el código y no el modelo: grupos, límites, fuentes y cuentas.
export const TIPOS = { luz: "energia", gas: "energia", agua: "energia", hipoteca: "deuda-y-banca", prestamo: "deuda-y-banca", tarjeta_credito: "deuda-y-banca",
  comision: "deuda-y-banca", seguro: "seguros", telefonia: "telecom-y-suscripciones", suscripcion: "telecom-y-suscripciones", supermercado: "consumo-diario",
  transporte: "consumo-diario", restauracion: "consumo-diario", compras: "consumo-diario", salud: "consumo-diario", alquiler: "consumo-diario", comunidad: "consumo-diario",
  educacion: "fiscalidad-y-ayudas", impuestos: "fiscalidad-y-ayudas", donacion: "fiscalidad-y-ayudas", desconocido: "identificar-empresas", persona: null };
const POR_CATEGORIA = { "Supermercado": "supermercado", "Vivienda y suministros": "desconocido", "Transporte": "transporte", "Restauración": "restauracion", "Salud": "salud",
  "Ocio y cultura": "restauracion", "Compras": "compras", "Préstamos": "prestamo", "Seguros": "seguro", "Telefonía y suscripciones": "suscripcion", "Transferencias y Bizum": "persona", "Donaciones": "donacion" };

export const plano = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const txt = (s, n) => {
  const t = String(s ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/[*_`#]+/g, "").replace(/\s+/g, " ").trim();
  if (t.length <= n) return t;
  const c = t.slice(0, n), f = Math.max(c.lastIndexOf(". "), c.lastIndexOf("? "));
  return f > n * 0.5 ? c.slice(0, f + 1) : c.slice(0, c.lastIndexOf(" ") > 0 ? c.lastIndexOf(" ") : n) + "…";
};
export const eur = (c, dec = 2) => { const [e, d] = (Math.abs(c) / 100).toFixed(dec).split("."); return (c < 0 ? "-" : "") + e.replace(/\B(?=(\d{3})+$)/g, ".") + (d ? "," + d : "") + " €"; };

const RUIDO = /\b(compra|recibo|adeudo|cargo|pago|tarj\w*|tpv|sepa|core|mandato|ref\w*|domiciliacion|slu?|sau?|s\.?l\.?|s\.?a\.?)\b/g;
export function agrupar(movs) {
  const g = new Map();
  for (const m of movs) {
    if (m.importe >= 0) continue;
    const k = plano(m.concepto).replace(RUIDO, " ").replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim() || plano(m.concepto);
    const x = g.get(k) ?? g.set(k, { concepto: m.concepto, categoria: m.categoria, total: 0, cargos: [] }).get(k);
    x.total -= m.importe; x.cargos.push({ fecha: m.fecha, importe: -m.importe });
  }
  return [...g.values()].sort((a, b) => b.total - a.total).map((x, i) => ({ id: i + 1, ...x }));
}

export function planPorDefecto(grupos) {
  return grupos.map((g) => ({ id: g.id, tipo: /bizum|transf/i.test(g.concepto) ? "persona" : POR_CATEGORIA[g.categoria] ?? "desconocido", empresa: "" }));
}
export function validarPlan(d, grupos) {
  const base = new Map(planPorDefecto(grupos).map((x) => [x.id, x])), vistos = new Set();
  for (const x of Array.isArray(d?.gastos) ? d.gastos : []) {
    const b = base.get(x?.id);
    if (!b || !(x.tipo in TIPOS)) continue;
    vistos.add(x.id);
    // Lo que el código reconoce como persona nunca se investiga, diga lo que diga el modelo.
    if (b.tipo !== "persona" || grupos[x.id - 1].categoria !== "Transferencias y Bizum") Object.assign(b, { tipo: x.tipo, empresa: txt(x.empresa, 60) });
  }
  for (const b of base.values()) { // aciertos seguros que un modelo pequeño confunde
    const c = plano(grupos[b.id - 1].concepto);
    if (/\baguas?\b|canal de isabel|emasesa|emasagra|emaya|hidralia|aqualia|aquona|hidrogea/.test(c) && !/mineral/.test(c)) b.tipo = "agua";
    else if (/comunidad.{0,4}prop|cdad|cuota comunidad/.test(c)) b.tipo = "comunidad";
    else if (/^comision|comision (de )?(mantenimiento|tarjeta|administracion|descubierto)/.test(c)) b.tipo = "comision";
    else if (b.tipo === "comunidad") b.tipo = "desconocido";
  }
  return { plan: [...base.values()], faltan: grupos.filter((g) => !vistos.has(g.id)).map((g) => g.id) };
}

// Un expediente por ámbito: contexto corto y una sola skill cada vez.
export function expedientes(grupos, plan, max = 9) {
  const m = new Map();
  for (const p of plan) {
    if (!TIPOS[p.tipo]) continue;
    const suelto = ["hipoteca", "prestamo", "tarjeta_credito", "comision", "luz", "gas", "agua"].includes(p.tipo), k = ["telefonia", "suscripcion"].includes(p.tipo) ? p.tipo : suelto ? p.tipo : TIPOS[p.tipo] + (TIPOS[p.tipo] === "consumo-diario" ? p.tipo : "");
    const e = m.get(k) ?? m.set(k, { tipo: p.tipo, skill: TIPOS[p.tipo], gastos: [], total: 0 }).get(k), g = grupos[p.id - 1];
    e.gastos.push({ ...g, tipo: p.tipo, empresa: p.empresa }); e.total += g.total;
  }
  // Primero lo que más se puede ahorrar: una comisión pequeña se evita entera; un bar no se negocia.
  const peso = (e) => e.total * ({ comision: 20, restauracion: 0.2, compras: 0.2, salud: 0.2, comunidad: 0.2, donacion: 0.2 }[e.tipo] ?? 1);
  const todos = [...m.values()].sort((a, b) => peso(b) - peso(a));
  return { elegidos: todos.slice(0, max), omitidos: todos.slice(max) };
}

export const numeros = (t) => new Set((String(t).match(/\d+(?:[.,]\d+)*/g) ?? []).flatMap((n) => { const a = n.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."); return [String(+a)]; }));
const url = (u) => { try { const x = new URL(u); return x.protocol === "https:" ? x.href : ""; } catch { return ""; } };
const num = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v < 1e7;

// Con varios meses de extracto, un recibo suelto cuenta por cargo y un gasto habitual por la media mensual.
export const alAno = (g, meses, extracto = 1) => (extracto > 1 && g.cargos.length <= extracto ? g.total / g.cargos.length : g.total / extracto) * 12 / meses;
/** @param vistas Map url -> texto que el agente ha visto de verdad en este expediente */
export function validarHallazgo(d, exp, vistas, meses_extracto = 1) {
  const errores = [], ids = new Set(exp.gastos.map((g) => g.id));
  const h = { titulo: txt(d.titulo, 70), que_es: txt(d.que_es, 200), situacion: txt(d.situacion, 420), propuesta: txt(d.propuesta, 420),
    valoracion: ["bien", "mejorable", "sin_datos"].includes(d.valoracion) ? d.valoracion : "sin_datos", confianza: ["alta", "media", "baja"].includes(d.confianza) ? d.confianza : "baja",
    pasos: (Array.isArray(d.pasos) ? d.pasos : []).map((x) => txt(x, 160)).filter(Boolean).slice(0, 4), pregunta: txt(d.pregunta, 180), calculo: txt(d.calculo, 380),
    gastos: [...new Set((Array.isArray(d.gastos) ? d.gastos : []).filter((x) => ids.has(x)))], tipo: exp.tipo };
  if (!h.titulo || !h.situacion) errores.push("Faltan el título o la situación.");
  if (!h.gastos.length) errores.push(`«gastos» debe llevar ids de este expediente: ${[...ids].join(", ")}.`);
  const vista = (u) => vistas.has(url(u));
  const malas = (Array.isArray(d.fuentes) ? d.fuentes : []).filter((u) => !vista(u));
  if (malas.length) errores.push(`Estas fuentes no salen de tus búsquedas ni lecturas: ${malas.map((x) => txt(x, 90)).join(", ")}.`);
  h.fuentes = [...new Set((Array.isArray(d.fuentes) ? d.fuentes : []).filter(vista).map(url))].slice(0, 4);
  h.alternativas = [];
  for (const a of (Array.isArray(d.alternativas) ? d.alternativas : []).slice(0, 4)) {
    const x = { nombre: txt(String(a?.nombre ?? "").replace(/\s*\([^)]*\)?/g, ""), 60), precio: txt(a?.precio, 80), url: url(a?.url) };
    if (!x.nombre) continue;
    if (!vista(x.url)) { errores.push(`La alternativa «${x.nombre}» necesita la URL de una página que hayas visto.`); continue; }
    const hay = numeros(vistas.get(x.url)), faltan = [...numeros(x.precio)].filter((n) => !hay.has(n));
    if (faltan.length) { errores.push(`El precio de «${x.nombre}» (${x.precio}) no aparece en ${x.url}. Copia el precio de la página o quítala.`); continue; }
    h.alternativas.push(x); if (!h.fuentes.includes(x.url)) h.fuentes.push(x.url);
  }
  if (exp.tipo === "supermercado") h.alternativas = []; // ahí se comparan índices, no precios
  // Las cuentas son del código: el modelo solo dice, cargo a cargo, cuánto costaría la opción nueva.
  h.ahorro = null;
  // En deudas la cuota no basta: faltan comisiones, vinculaciones y gastos. No se da una cifra de ahorro.
  const deuda = ["hipoteca", "prestamo", "tarjeta_credito"].includes(exp.tipo);
  const cambios = !deuda && h.valoracion === "mejorable" && Array.isArray(d.cambios) ? d.cambios : [], hechos = new Set();
  let actual = 0, min = 0, max = 0, mal = false;
  for (const c of cambios) {
    const g = exp.gastos.find((x) => x.id === c?.gasto && h.gastos.includes(x.id));
    if (!g || hechos.has(g.id) || !num(c.nuevo_min) || !num(c.nuevo_max)) { errores.push("Cada cambio necesita un «gasto» de este hallazgo, sin repetir, con nuevo_min y nuevo_max en euros."); mal = true; continue; }
    hechos.add(g.id);
    const meses = [1, 2, 3, 6, 12].includes(c.meses_por_cargo) ? c.meses_por_cargo : 1, hoy = Math.round(alAno(g, meses, meses_extracto)), f = c.por === "año" ? 100 : 1200;
    const [a, b] = [c.nuevo_min, c.nuevo_max].sort((x, y) => x - y).map((x) => Math.round(x * f));
    if (b >= hoy) { errores.push(`Gasto ${g.id}: el coste nuevo (${eur(b)} al año) no mejora el actual (${eur(hoy)} al año). Revísalo o quita ese cambio.`); mal = true; }
    else if (a < hoy * 0.2 && g.tipo !== "comision") { errores.push(`Gasto ${g.id}: ${eur(a)} al año frente a ${eur(hoy)} no es creíble. Revisa si es por mes o por año, o quita ese cambio.`); mal = true; }
    actual += hoy; min += hoy - b; max += hoy - a;
  }
  if (cambios.length && (!h.fuentes.length || !h.calculo)) { errores.push("Para proponer un cambio con cifras hacen falta una fuente vista y el campo «calculo»."); mal = true; }
  if (hechos.size && !mal) h.ahorro = { min, max, actual };
  if (/(ahorr\w*|menos)[^.]{0,45}\d[\d.,]* ?(€|euros)|\d[\d.,]* ?(€|euros)[^.]{0,25}(menos|de ahorro)/i.test(h.situacion + " " + h.propuesta)) errores.push("No escribas cuánto se ahorra en «situacion» ni «propuesta»: el informe ya pone la cifra calculada. Quita esa parte.");
  return { h, errores };
}
