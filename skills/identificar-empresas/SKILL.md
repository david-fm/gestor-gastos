---
name: identificar-empresas
description: Averigua qué empresa hay detrás del concepto de un extracto bancario español y a qué se dedica. Úsala al clasificar gastos o ante un cargo o una deuda que no se reconoce.
license: MIT
---

# Identificar quién cobra

El prefijo indica el canal, no la empresa. La empresa es lo que viene detrás.

| En el concepto | Significa |
|---|---|
| RECIBO, ADEUDO, DOMICILIACIÓN | Cargo periódico autorizado: suministro, seguro, telefonía, cuota |
| COMPRA, TARJ, TPV | Compra con tarjeta; detrás va el comercio |
| BIZUM, TRANSF A nombre y apellidos | Persona: tipo `persona`, no se investiga |
| PAYPAL *, SUMUP *, STRIPE, KLARNA | Intermediario: el comercio va detrás, a veces cortado. Klarna es pago aplazado |
| APPLE.COM/BILL, GOOGLE *, AMZN | Plataforma: puede ser cualquier suscripción o compra |
| LIQ. PRÉSTAMO, CUOTA PRÉSTAMO | Cuota de un préstamo |

## Deudas
- Con nombre de empresa: el acreedor es esa empresa. Averigua a qué se dedica (financiera, tienda, recobro).
- Sin nombre: lo más probable es que sea del propio banco de la cuenta. Dilo como suposición y pide confirmación.

## Elegir el tipo
- Usa la categoría como pista, pero corrígela si el nombre dice otra cosa.
- «Vivienda y suministros» puede ser luz, gas, agua, alquiler o comunidad: decide por el nombre.
- Iberdrola, Endesa, Naturgy, Repsol, Curenergía, Energía XXI: luz o gas. Si no se distingue, `luz`.
- Gimnasios, streaming, software y nube: `suscripcion`. Guarderías, colegios y academias: `educacion`. IBI, tasas y Agencia Tributaria: `impuestos`.
- Si no lo sabes, `desconocido`. No adivines.

## Investigar una empresa desconocida
1. Busca el nombre exacto con «a qué se dedica» o «aviso legal». Luego la marca con su sector.
2. Confianza alta: su web oficial muestra el mismo nombre y la actividad encaja. Media: solo directorios. Baja: nombre cortado o solo la pasarela.
3. La razón social puede no parecerse a la marca: compruébalo en el aviso legal.
4. Si el cargo no se reconoce, propón revisarlo antes de devolverlo. Un adeudo domiciliado autorizado se puede devolver durante 8 semanas, y 13 meses si no estaba autorizado. Devolverlo no cancela el contrato ni la deuda.
