// Lee un documento (factura, contrato, póliza, informe) y guarda lo importante en una ficha corta.
import { TIPOS, numeros, plano, txt } from "./esquema.mjs";
import { MAX_FICHA, sinIdentificadores } from "./memoria.mjs";
export const CLASES = { extracto: "Extracto", factura: "Factura", contrato: "Contrato", poliza: "Póliza", informe: "Informe", otro: "Documento" };
export const AMBITOS = [...Object.keys(TIPOS).filter((t) => !["persona", "desconocido"].includes(t)), "ingresos", "otro"];

/** Las cifras de una ficha tienen que estar en el documento. */
export function cifrasAjenas(texto, documento) {
  const hay = numeros(documento);
  return [...numeros(texto.replace(/\b\d{1,2}[/-]\d{1,2}[/-](\d{4})\b/g, "$1"))].filter((n) => !hay.has(n));
}
export function validarDocumento(d, documento, fichas, ultimo) {
  const errores = [], clase = d.clase in CLASES ? d.clase : "otro", salida = [];
  for (const f of clase === "extracto" || !Array.isArray(d.fichas) ? [] : d.fichas.slice(0, 4)) {
    const ambito = AMBITOS.includes(f?.ambito) ? f.ambito : "otro", empresa = txt(sinIdentificadores(f?.empresa), 60);
    let texto = txt(sinIdentificadores(f?.texto), MAX_FICHA);
    // Al actualizar una ficha valen también las cifras que ya tenía.
    const anterior = fichas.find((x) => x.id === f.sustituye && x.doc === ambito), base = documento + " " + (anterior?.texto ?? "");
    const raras = cifrasAjenas(texto, base);
    if (raras.length && !ultimo) { errores.push(`Estas cifras no están en el documento: ${raras.slice(0, 6).join(", ")}. Copia las del documento o quítalas.`); continue; }
    if (raras.length) texto = texto.split(/(?<=[.;]) /).filter((t) => !cifrasAjenas(t, base).length).join(" ");
    if (texto.length < 15) { if (!ultimo) errores.push("Una ficha está vacía."); continue; }
    let id = anterior?.id ?? null;
    const parecidas = id ? [] : fichas.filter((x) => x.doc === ambito && empresa && plano(x.empresa) === plano(empresa));
    if (parecidas.length && !ultimo && f.sustituye !== 0) { errores.push(`Ya hay una ficha de ${empresa}: ${parecidas.map((x) => `[${x.id}] ${x.texto.slice(0, 120)}`).join(" / ")}. Si es el mismo contrato, pon su número en «sustituye». Si es otro distinto, pon 0.`); continue; }
    if (parecidas.length === 1 && f.sustituye !== 0) id = parecidas[0].id;
    salida.push({ ambito, empresa, texto, id });
  }
  return { clase, fichas: salida, errores };
}
