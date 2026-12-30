// Base de conocimiento: un JSON pequeño que cabe entero en el contexto del modelo.
import fs from "node:fs";
import path from "node:path";
export const MAX_NOTAS = 60, MAX_TEXTO = 240;
const limpio = (t) => String(t ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_TEXTO);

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
  recordar(texto, id) {
    texto = limpio(texto);
    if (texto.length < 4) return "La nota está vacía.";
    const fecha = new Date().toISOString().slice(0, 10), n = this.notas.find((x) => x.id === id);
    if (id && !n) return `No existe la nota ${id}.`;
    if (n) Object.assign(n, { texto, fecha });
    else {
      if (this.notas.some((x) => x.texto.toLowerCase() === texto.toLowerCase())) return "Esa nota ya existe.";
      if (this.notas.length >= MAX_NOTAS) return "La memoria está llena: une o borra notas antes de añadir otra.";
      id = Math.max(0, ...this.notas.map((x) => x.id)) + 1;
      this.notas.push({ id, texto, fecha });
    }
    this.guardar();
    return `Nota ${id} guardada.`;
  }
  olvidar(id) {
    const antes = this.notas.length;
    this.notas = this.notas.filter((x) => x.id !== id);
    if (this.notas.length === antes) return `No existe la nota ${id}.`;
    this.guardar();
    return `Nota ${id} borrada.`;
  }
  texto() { return this.notas.map((n) => `[${n.id}] ${n.texto} (${n.fecha})`).join("\n") || "(sin notas)"; }
}
