# **VE Builder Card 1.18.2-beta.2 — Asking for 10 sessions now really looks for 10!**<br>**¡Pedir 10 sesiones ahora busca de verdad 10!**

## English

- **Recent charges**: choosing 10 or 20 sessions to show used to do nothing when the last 10 days held fewer sessions, because the card always read a fixed 10-day history window. The window now grows with the request — 10 days for 5 sessions, 31 for 10, 62 for 20 — and changing the selector re-reads history with the wider window.
- If fewer sessions than requested exist in the history Recorder still retains, the card now says so under the list («Only N visible sessions exist in the available history.») instead of silently showing fewer. Recorder retention is the hard limit: sessions older than it no longer exist to show.
- Includes everything from beta.1: no-charge plug-in sessions labelled **No charge · waiting for surplus**, the **Hide no-charge sessions** editor option, and **Last charge** pointing at the last session that really charged.

Beta for validation in Home Assistant. After updating from the Marketplace, reload the panel; if the list does not change, clear the app frontend cache.

## Español

- **Cargas recientes**: elegir mostrar 10 o 20 sesiones no hacía nada cuando en los últimos 10 días había menos sesiones, porque la tarjeta leía siempre una ventana fija de historial de 10 días. La ventana ahora crece con lo pedido —10 días para 5 sesiones, 31 para 10, 62 para 20— y cambiar el selector vuelve a leer el historial con la ventana amplia.
- Si en el historial que Recorder aún conserva hay menos sesiones de las pedidas, la tarjeta lo dice bajo la lista («Solo hay N sesiones visibles en el historial disponible.») en vez de mostrar menos en silencio. La retención de Recorder es el límite duro: las sesiones más antiguas ya no existen para mostrarlas.
- Incluye todo lo de la beta.1: sesiones enchufado sin carga etiquetadas **Sin carga · esperando excedentes**, la opción del editor **Ocultar sesiones sin carga** y **Última carga** apuntando a la última sesión que cargó de verdad.

Versión beta para validación en Home Assistant. Tras actualizar desde el Marketplace, recarga el panel; si la lista no cambia, borra la caché del frontend de la app.
