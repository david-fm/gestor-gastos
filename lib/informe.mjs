// Informe -> correo. Una columna, estilos en línea y sin imágenes: pensado para Gmail en el móvil.
import { eur } from "./esquema.mjs";
const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" ");
export const nombreMes = (p) => p ? `${MESES[p.slice(5) - 1]} de ${p.slice(0, 4)}` : "";
const T = "#1f2421", S = "#5b635e", L = "#dfe3dc", V = "#0b6b57", F = "#f4f5f1", A = "#8a5a00";
const TIPO = { luz: "Luz", gas: "Gas", agua: "Agua", hipoteca: "Hipoteca", prestamo: "Préstamo", tarjeta_credito: "Tarjeta", comision: "Comisiones", seguro: "Seguros", telefonia: "Telefonía", suscripcion: "Suscripciones", supermercado: "Supermercado", transporte: "Transporte", restauracion: "Restaurantes y ocio", compras: "Compras", salud: "Salud", alquiler: "Alquiler", comunidad: "Comunidad", educacion: "Educación", impuestos: "Impuestos", donacion: "Donativos", desconocido: "Sin identificar" };
const dominio = (u) => new URL(u).hostname.replace(/^www\./, "");
const enlace = (u, t) => `<a href="${e(u)}" style="color:${V};text-decoration:underline">${e(t ?? dominio(u))}</a>`;
const rango = (a) => { const r = (c) => Math.round(c / 1000) * 1000; const [x, y] = [r(a.min), r(a.max)]; return x === y || !x ? `hasta ${eur(y || a.max, 0)}` : `${eur(x, 0).replace(" €", "")} a ${eur(y, 0)}`; };
const p = (t, st = "") => `<p style="margin:0 0 10px;${st}">${t}</p>`;
const h2 = (t) => `<h2 style="font-size:19px;line-height:1.3;margin:32px 0 12px;color:${T}">${t}</h2>`;
const caja = (x) => `<div style="background:#ffffff;border:1px solid ${L};border-radius:10px;padding:16px;margin:0 0 14px">${x}</div>`;

function tarjeta(h, n) {
  const conf = { alta: "", media: "Estimación con datos parciales.", baja: "Poca seguridad: faltan datos de tu contrato." }[h.confianza];
  return caja(`<p style="margin:0 0 2px;font-size:14px;color:${S}">${n ? n + ". " : ""}${e(TIPO[h.tipo] ?? "")}</p><h3 style="font-size:18px;line-height:1.3;margin:0 0 8px;color:${T}">${e(h.titulo)}</h3>`
    + (h.ahorro ? `<p style="margin:0 0 10px;font-size:17px;color:${V}"><strong>${h.confianza === "baja" ? "Ahorro por confirmar" : "Ahorro posible"}: ${rango(h.ahorro)} al año</strong></p>` : "")
    + p(e(h.situacion)) + (h.propuesta ? p(e(h.propuesta)) : "")
    + (h.alternativas.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:4px 0 12px">${h.alternativas.map((a) => `<tr><td style="padding:8px 0;border-top:1px solid ${L}"><strong>${e(a.nombre)}</strong><br>${e(a.precio)} · ${enlace(a.url)}</td></tr>`).join("")}</table>` : "")
    + (h.pasos.length ? `<p style="margin:0 0 4px"><strong>Qué hacer</strong></p><ol style="margin:0 0 10px;padding-left:22px">${h.pasos.map((x) => `<li style="margin:0 0 6px">${e(x)}</li>`).join("")}</ol>` : "")
    + `<div style="font-size:14px;color:${S}">${h.que_es ? p(e(h.que_es)) : ""}${h.ahorro ? p(`Cuenta: hoy pagas unos ${eur(h.ahorro.actual, 0)} al año si todos los recibos son como este; con el cambio serían ${rango({ min: h.ahorro.actual - h.ahorro.max, max: h.ahorro.actual - h.ahorro.min })}. ${e(h.calculo)}`) : ""}${conf && h.valoracion !== "bien" ? p(conf) : ""}${h.fuentes.length ? p("Fuentes: " + h.fuentes.map((u) => enlace(u)).join(", ")) : ""}</div>`);
}

// La referencia permite rehacer el informe al responder. Es opcional: sin ella no se ofrece contestar.
const pie = (ref) => ref ? `<p style="font-size:12px;color:${S};margin:16px 0 0">Para seguir la conversación, responde a este mensaje sin borrar el texto citado. <a href="${e(ref)}" style="color:${S}">Referencia cifrada</a></p>` : "";
const pieTexto = (ref) => ref ? `\n\nPara seguir la conversación, responde a este mensaje sin borrar el texto citado.\nReferencia cifrada: ${ref}` : "";
export function componer(r, { referencia = "" } = {}) {
  const mes = nombreMes(r.periodo), por = new Map(r.hallazgos.map((h) => [h.id, h]));
  const pri = r.prioridades.map((i) => por.get(i)).filter(Boolean), resto = r.hallazgos.filter((h) => !r.prioridades.includes(h.id));
  const otros = resto.filter((h) => h.valoracion !== "bien"), bien = resto.filter((h) => h.valoracion === "bien");
  const con = r.hallazgos.filter((h) => h.ahorro && h.confianza !== "baja"), total = con.length ? { min: con.reduce((s, h) => s + h.ahorro.min, 0), max: con.reduce((s, h) => s + h.ahorro.max, 0) } : null;
  const resumen = r.resumen || (pri.length ? `Lo primero que revisaría: ${pri[0].titulo.toLowerCase()}.` : "No he encontrado cambios claros que merezcan la pena este mes.");
  const max = Math.max(1, ...r.categorias.map((c) => c.total));
  const barras = r.categorias.map((c) => `<tr><td style="padding:7px 0 0">${e(c.nombre)}</td><td align="right" style="padding:7px 0 0;white-space:nowrap">${eur(c.total)}</td></tr><tr><td colspan="2" style="padding:3px 0 5px"><div style="background:${L};border-radius:4px"><div style="background:${V};height:7px;border-radius:4px;width:${Math.max(2, Math.round(c.total / max * 100))}%;font-size:0;line-height:0">&nbsp;</div></div></td></tr>`).join("");
  const q = r.calidad, nota = !q ? "" : q.revisar ? `<strong>${q.revisar} movimiento${q.revisar > 1 ? "s" : ""} sin confirmar</strong>: compáralo con tu extracto.` : q.cuadra ? "Los importes cuadran con los saldos del extracto." : "El extracto no permite comprobar que estén todos los movimientos.";
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>Informe de gastos</title></head>
<body lang="es" style="margin:0;padding:0;background:${F}"><div style="display:none;max-height:0;overflow:hidden">${e(resumen.slice(0, 140))}</div>
<div style="max-width:600px;margin:0 auto;padding:24px 14px 36px;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:${T}">
<h1 style="font-size:24px;line-height:1.25;margin:0 0 14px">Tus gastos${mes ? " de " + mes : ""}</h1>
${p(e(resumen), "font-size:17px")}
${caja(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:0 0 4px;color:${S}">Gastos</td><td style="padding:0 0 4px;color:${S}">Ingresos</td></tr><tr><td style="font-size:21px"><strong>${eur(r.gastos)}</strong></td><td style="font-size:21px"><strong>${eur(r.ingresos)}</strong></td></tr></table>${total ? `<p style="margin:12px 0 0;color:${V}"><strong>Ahorro posible: ${rango(total)} al año</strong><br><span style="font-size:14px;color:${S}">Estimación. No incluye los ahorros por confirmar.</span></p>` : ""}`)}
${pri.length ? h2("Por dónde empezar") + pri.map((h, i) => tarjeta(h, i + 1)).join("") : ""}
${r.preguntas.length ? h2("Ayúdame a afinar") + caja(p("Responde a este correo con lo que sepas. Lo anotaré para los próximos informes. Si quieres que rehaga este con esos datos, dímelo.") + `<ul style="margin:0;padding-left:20px">${r.preguntas.map((x) => `<li style="margin:0 0 8px">${e(x)}</li>`).join("")}</ul>`) : ""}
${otros.length ? h2("Otros gastos revisados") + otros.map((h) => tarjeta(h)).join("") : ""}
${bien.length ? h2("Está bien como está") + caja(bien.map((h) => p(`<strong>${e(h.titulo)}</strong><br>${e(h.situacion)}${h.fuentes.length ? ` <span style="font-size:14px;color:${S}">(${h.fuentes.slice(0, 2).map((u) => enlace(u)).join(", ")})</span>` : ""}`)).join("")) : ""}
${h2("En qué se ha ido")}${caja(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${barras}</table>${nota ? `<p style="margin:12px 0 0;font-size:14px;color:${q?.revisar ? A : S}">${nota}</p>` : ""}`)}
${r.omitidos.length ? `<p style="font-size:14px;color:${S}">Sin investigar esta vez: ${r.omitidos.map(e).join(", ")}.</p>` : ""}
<p style="font-size:14px;color:${S};margin:20px 0 0">Los precios se consultaron el ${new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })} y pueden cambiar. Confirma las condiciones antes de contratar o dar de baja nada. Informe hecho por una IA a partir del extracto, que no se ha guardado.</p>${pie(referencia)}
</div></body></html>`;
  const tt = (h) => [`${h.titulo}${h.ahorro ? ` (ahorro posible: ${rango(h.ahorro)} al año)` : ""}`, h.situacion, h.propuesta, ...h.alternativas.map((a) => `- ${a.nombre}: ${a.precio} ${a.url}`), ...h.pasos.map((x, i) => `${i + 1}. ${x}`), h.fuentes.length ? "Fuentes: " + h.fuentes.join(" ") : ""].filter(Boolean).join("\n");
  const text = [`Tus gastos${mes ? " de " + mes : ""}`, resumen, `Gastos: ${eur(r.gastos)}\nIngresos: ${eur(r.ingresos)}`, pri.length && "POR DÓNDE EMPEZAR\n\n" + pri.map(tt).join("\n\n"), r.preguntas.length && "AYÚDAME A AFINAR (responde a este correo)\n" + r.preguntas.map((x) => "- " + x).join("\n"),
    otros.length && "OTROS GASTOS REVISADOS\n\n" + otros.map(tt).join("\n\n"), bien.length && "ESTÁ BIEN COMO ESTÁ\n" + bien.map((h) => `- ${h.titulo}: ${h.situacion}`).join("\n"), "EN QUÉ SE HA IDO\n" + r.categorias.map((c) => `${c.nombre}: ${eur(c.total)}`).join("\n")].filter(Boolean).join("\n\n") + pieTexto(referencia);
  return { asunto: `Tus gastos${mes ? " de " + mes : ""}`, html, text };
}

export function componerRespuesta({ mensaje, notas = null, rehacer = false, referencia = "" }) {
  const extra = rehacer ? "Estoy rehaciendo el informe. Te llegará en unos 15 minutos." : "";
  const lista = (notas ?? []).map((n) => `<li style="margin:0 0 8px">${e(n.texto)}</li>`).join("");
  return { html: `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"></head><body lang="es" style="margin:0;background:${F}"><div style="max-width:600px;margin:0 auto;padding:24px 14px;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;font-size:16px;line-height:1.5;color:${T}">${p(e(mensaje))}${extra ? p(`<strong>${extra}</strong>`) : ""}${notas ? caja(`<p style="margin:0 0 8px"><strong>Lo que recuerdo</strong></p>${lista ? `<ul style="margin:0;padding-left:20px">${lista}</ul>` : "Nada por ahora."}`) : ""}${pie(referencia)}</div></body></html>`,
    text: [mensaje, extra, notas && "Lo que recuerdo:\n" + (notas.map((n) => "- " + n.texto).join("\n") || "Nada por ahora.")].filter(Boolean).join("\n\n") + pieTexto(referencia) };
}
