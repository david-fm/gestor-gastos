# gestor-gastos

Un gestor de economía doméstica para [Pi](https://pi.dev), pensado para España y para modelos locales pequeños.

A partir de los movimientos de un extracto averigua quién cobra, busca precios vigentes, propone alternativas con su fuente y monta un informe que se lee bien en el móvil.

## Instalar

```bash
pi install git:github.com/david-fm/gestor-gastos
```

Para actualizar: `pi update --extensions`.

Necesita un [SearXNG](https://docs.searxng.org/) con salida JSON. Por defecto usa `http://127.0.0.1:18888`; se cambia con `GESTOR_SEARXNG`.

## Usar

En Pi, escribe `/gestor` seguido de lo que quieras revisar:

```text
/gestor Pago 94,90 € a Movistar por fibra y dos móviles. ¿Hay algo mejor?
```

Para un informe completo:

```bash
GESTOR_MODELO=proveedor/modelo node gestor.mjs movimientos.json informe.html
```

`movimientos.json` contiene `{"periodo": "2026-11", "movimientos": [{"fecha": "04/11", "concepto": "IBERDROLA", "importe": -78.4, "categoria": "Vivienda y suministros"}]}`.

## Qué incluye

| Pieza | Para qué |
|---|---|
| `skills/` | Identificar empresas, energía, deuda y banca, seguros, telefonía y suscripciones, consumo diario, fiscalidad, lectura de documentos, informe y memoria |
| `extensions/gestor.ts` | Herramientas: buscar, leer páginas, recordar, olvidar y entregar resultados |
| `lib/gestor.mjs` | Reparte el trabajo en expedientes, cada uno en un Pi nuevo con contexto corto |
| `lib/esquema.mjs` | Comprobaciones que no se dejan al modelo |
| `lib/informe.mjs` | Convierte el resultado en un correo |

## Qué comprueba el código

- Cada precio citado tiene que aparecer en una página que el agente haya visto.
- El ahorro lo resta el código, y no se da sin fuente ni cálculo.
- Los Bizum y las transferencias a personas no se investigan, y sus nombres no llegan al buscador.
- Las páginas de la red local no se pueden leer.

`responder()` atiende las respuestas a un informe: actualiza la memoria, contesta y dice si la persona ha pedido rehacerlo.

`leerDocumento()` recibe el texto de una factura, contrato, póliza o informe y guarda una ficha corta con precios, coberturas, vencimientos y permanencias. Las cifras tienen que estar en el documento, y se quitan DNI, IBAN, teléfonos y números largos. Un documento nuevo del mismo contrato actualiza su ficha.

La memoria es un JSON en `~/.config/gestor-gastos/memoria.json` (`GESTOR_MEMORIA`), con un máximo de 60 notas cortas y 30 fichas de documentos. Solo contiene lo que la persona cuenta o aporta.

## Límites

Un extracto no muestra tarifas, consumos ni contratos. Sin una factura o póliza que los aporte, las propuestas son estimaciones. No es asesoramiento financiero, fiscal ni legal, y no recomienda inversiones. Las fuentes usadas para escribir las skills están en [`referencias/FUENTES.md`](referencias/FUENTES.md).

## Licencia

MIT
