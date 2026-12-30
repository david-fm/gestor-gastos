// Base de conocimiento: un JSON pequeño que cabe en el contexto del modelo.
// Notas: lo que cuenta la persona. Fichas (doc): lo importante de un documento suyo; el documento no se guarda.
import fs from "node:fs";
import path from "node:path";
import { TIPOS } from "./esquema.mjs";
export const MAX_NOTAS = 60, MAX_TEXTO = 240, MAX_FICHAS = 30, MAX_FICHA = 600;
// Fuera identificadores: no hacen falta para ahorrar. Los importes como 150.000,00 se respetan.
export const sinIdentificadores = (t) => String(t ?? "").replace(/\S+@\S+/g, "").replace(/\b[A-Z]{2}\d{2}(?:[ -]?\d{4}){4,}[\dA-Z]*(?![\d])/gi, "").replace(/\bES\d{16}[A-Z]{2}\w{0,2}\b/gi, "").replace(/\b(?:\d{8}|[XYZ]\d{7})-?[A-Z]\b/gi, "")
  .replace(/(?<![\d.,])(?!\d{1,3}(?:\.\d{3})+(?:,\d+)?(?![\d.]))(?!\d{1,2}[-/.]\d{1,2}[-/.]\d{4})\+?\d(?:[ .-]?\d){6,}(?!,\d)/g, "");
const limpio = (t, max) => sinIdentificadores(String(t ?? "").replace(/[\u0000-\u001f<>]/g, " ")).replace(/\s+/g, " ").trim().slice(0, max);

export class Memoria {
  constructor(archivo) {
    this.archivo = archivo;
    try { this.notas = JSON.parse(fs.readFileSync(archivo, "utf8")).notas; }
    catch (e) { if (e.code !== "ENOENT") throw e; this.notas = []; }
  }
  guardar() {
    fs.mkdirSync(path.dirname(this.archivo), { recursive: true });
    const t = this.archivo + ".tmp";
    fs.writeFileSync(t, JSON.stringify({ notas: this.notas }, null, 1), { mode: 0o600 });
    fs.renameSync(t, this.archivo);
  }
  #nuevo() { return Math.max(0, ...this.notas.map((x) => x.id)) + 1; }
  recordar(texto, id) {
    const n = this.notas.find((x) => x.id === id), fecha = new Date().toISOString().slice(0, 10);
    texto = limpio(String(texto ?? "").replace(/^\s*(?:\[\d+\]\s*)?(?:\(documento,[^)]*\)\s*)+/i, ""), n?.doc ? MAX_FICHA : MAX_TEXTO);
    if (texto.length < 4) return "La nota está vacía.";
    if (id && !n) return `No existe la nota ${id}.`;
    if (n) Object.assign(n, { texto, fecha });
    else {
      if (this.notas.some((x) => x.texto.toLowerCase() === texto.toLowerCase())) return "Esa nota ya existe.";
      if (this.notas.filter((x) => !x.doc).length >= MAX_NOTAS) return "La memoria está llena: une o borra notas antes de añadir otra.";
      this.notas.push({ id: id = this.#nuevo(), texto, fecha });
    }
    this.guardar();
    return `Nota ${id} guardada.`;
  }
  /** Guarda o sustituye la ficha de un documento. Devuelve la ficha, o null si no cabe. */
  fichar({ ambito, empresa, texto }, id) {
    const fecha = new Date().toISOString().slice(0, 10), datos = { doc: ambito, empresa: limpio(empresa, 60), texto: limpio(texto, MAX_FICHA), fecha };
    const n = this.notas.find((x) => x.id === id && x.doc);
    if (n) Object.assign(n, datos);
    else if (this.notas.filter((x) => x.doc).length >= MAX_FICHAS) return null;
    else this.notas.push({ id: this.#nuevo(), ...datos });
    this.guardar();
    return n ?? this.notas.at(-1);
  }
  fichas() { return this.notas.filter((x) => x.doc); }
  olvidar(id) {
    const antes = this.notas.length;
    this.notas = this.notas.filter((x) => x.id !== id);
    if (this.notas.length === antes) return `No existe la nota ${id}.`;
    this.guardar();
    return `Nota ${id} borrada.`;
  }
  /** Con skill, solo las notas y las fichas de ese ámbito: el contexto se queda corto. */
  texto(skill) {
    return this.notas.filter((n) => !skill || !n.doc || !TIPOS[n.doc] || TIPOS[n.doc] === skill)
      .map((n) => `[${n.id}] ${n.doc ? `(documento, ${n.doc}${n.empresa ? ", " + n.empresa : ""}) ` : ""}${n.texto} (${n.fecha})`).join("\n") || "(sin notas)";
  }
}
