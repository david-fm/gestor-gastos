#!/usr/bin/env node
// Uso: gestor-gastos movimientos.json [informe.html]   (importes en euros, gastos en negativo)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { analizar } from "./lib/gestor.mjs";
import { componer } from "./lib/informe.mjs";
import { buscar, leer } from "./lib/buscador.mjs";
import { Memoria } from "./lib/memoria.mjs";
const [entrada, salida = "informe.html"] = process.argv.slice(2);
if (!entrada || !process.env.GESTOR_MODELO) { console.error("Uso: GESTOR_MODELO=proveedor/modelo gestor-gastos movimientos.json [informe.html]"); process.exit(2); }
const d = JSON.parse(fs.readFileSync(entrada, "utf8"));
const memoria = new Memoria(process.env.GESTOR_MEMORIA ?? path.join(os.homedir(), ".config/gestor-gastos/memoria.json"));
const r = await analizar({ ...d, movimientos: d.movimientos.map((m) => ({ ...m, importe: Math.round(m.importe * 100) })), notas: memoria.texto() }, {
  modelo: process.env.GESTOR_MODELO, buscar: (q) => buscar(q, { searxng: process.env.GESTOR_SEARXNG ?? "http://127.0.0.1:18888" }), leer, avisar: (t) => console.error(new Date().toLocaleTimeString("es-ES"), t),
  maxExpedientes: +(process.env.GESTOR_MAX ?? 9), ver: !!process.env.GESTOR_VER });
fs.writeFileSync(salida, componer(r).html, { mode: 0o600 });
if (process.env.GESTOR_JSON) fs.writeFileSync(process.env.GESTOR_JSON, JSON.stringify(r, null, 1), { mode: 0o600 });
console.error("Informe: " + salida);
