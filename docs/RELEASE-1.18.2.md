# **VE Builder Card 1.18.2 — No-charge sessions labelled, not faked as charges!**<br>**¡Sesiones sin carga etiquetadas, no disfrazadas de carga!**

## English

- **Recent charges** no longer presents a plug-in session that delivered no energy as a real charge. A session under 0.05 kWh — the car plugged in waiting for solar surplus that never came, or simply not charging — now reads **No charge · waiting for surplus**, keeping its date and duration, with no fictitious 0.00 kWh, cost or AC/DC badge. The label is translated in all seven languages.
- The **Last charge** summary always points at the last session that really charged, skipping no-charge sessions.
- New editor option **Hide no-charge sessions** under **Costs and savings → Recent charges** (`recent_charges.hide_no_charge_sessions: true`) leaves those sessions out of the list entirely. It is off by default, so existing configurations keep showing them, now labelled.
- Choosing 10 or 20 sessions to show now really looks for them: the history window grows with the request — 10 days for 5 sessions, 31 for 10, 62 for 20 — and changing the selector re-reads history with the wider window. If fewer sessions than requested exist in the history Recorder still retains, the card says so under the list instead of silently showing fewer. Recorder retention is the hard limit.

After updating from the Marketplace, reload the panel; if the list does not change, clear the app frontend cache.

## Español

- **Cargas recientes** ya no presenta como carga real una sesión enchufado que no entregó energía. Una sesión por debajo de 0,05 kWh —el coche esperando excedentes solares que no llegaron, o simplemente sin cargar— se lee ahora **Sin carga · esperando excedentes**, conservando fecha y duración, sin el ficticio 0,00 kWh, sin coste y sin pastilla AC/DC. La etiqueta está traducida a los siete idiomas.
- El resumen de **Última carga** apunta siempre a la última sesión que cargó de verdad, saltando las sesiones sin carga.
- Nueva opción del editor **Ocultar sesiones sin carga** en **Gastos y ahorro → Cargas recientes** (`recent_charges.hide_no_charge_sessions: true`) para dejar esas sesiones fuera de la lista. Está desactivada por defecto, así que las configuraciones existentes las siguen mostrando, ahora etiquetadas.
- Elegir mostrar 10 o 20 sesiones ahora busca de verdad: la ventana de historial crece con lo pedido —10 días para 5 sesiones, 31 para 10, 62 para 20— y cambiar el selector vuelve a leer el historial con la ventana amplia. Si en el historial que Recorder aún conserva hay menos sesiones de las pedidas, la tarjeta lo dice bajo la lista en vez de mostrar menos en silencio. La retención de Recorder es el límite duro.

Tras actualizar desde el Marketplace, recarga el panel; si la lista no cambia, borra la caché del frontend de la app.
