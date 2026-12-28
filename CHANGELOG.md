# **VE Builder Card 1.18.3-beta.1 — Trip times honest with sparse polling!**<br>**¡Horas de viaje honestas con sondeo escaso!**

## English

- **Recent trips** without a gear sensor no longer starts a trip at the odometer reading before the first increment. With sparse polling — a car that reports every ~10 minutes while driving and stays silent parked — that reading could be the history window seed hours earlier, or the last poll before a long park, so trips appeared to start long before departure (issue #23). The start is now estimated from the wake-up reading after the silence, and the end extends to the last moving speed reading shortly after the final increment. Trips rebuilt from a gear sensor are unchanged.

After updating from the Marketplace, reload the panel; if trip times do not change, clear the app frontend cache.

## Español

- **Viajes recientes** sin sensor de marcha ya no empieza un viaje en la lectura del odómetro anterior al primer incremento. Con sondeo escaso —un coche que informa cada ~10 minutos en marcha y calla aparcado— esa lectura podía ser la semilla de la ventana de historial horas antes, o el último sondeo antes de un aparcamiento largo, y los viajes parecían empezar mucho antes de salir (issue #23). El inicio se estima ahora desde la lectura de despertar tras el silencio, y el fin se extiende hasta la última lectura de velocidad en movimiento poco después del incremento final. Los viajes reconstruidos con sensor de marcha no cambian.

Tras actualizar desde el Marketplace, recarga el panel; si las horas de viaje no cambian, borra la caché del frontend de la app.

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

# **VE Builder Card 1.18.1 - Action labels follow the card language! ¡Las etiquetas de acción siguen el idioma de la tarjeta!**

## English

- Standard action labels saved in the configuration now follow the card language, like other standard labels already did: an action named «Actualizar» reads **Refresh** in English, **Aktualisieren** in German, and so on. The known set covers refresh, lock/unlock, turn on/off, open/close, wake up, climate, preheat, heat/cool, start/stop charging, pause and resume, in all seven languages. Custom names are never rewritten, and the stored configuration is not modified.
- Translation audit of all seven languages: interface keys that were used in code but had never entered the catalogues are now translated everywhere — among them «Encender» (the cabin heating/cooling toggle), percentage/energy charge limits, seat layout and centre rear seat labels, OTA/update sensors, window names, and the charging-source mode options. A regression test now checks that every interface key used in code is translated in all seven languages.

After updating from the Marketplace, reload the panel; if labels do not change, clear the app frontend cache.

## Español

- Las etiquetas de acción estándar guardadas en la configuración siguen ahora el idioma de la tarjeta, como ya hacían el resto de nombres estándar: una acción llamada «Actualizar» se lee **Refresh** en inglés, **Aktualisieren** en alemán, etc. El conjunto conocido cubre actualizar, bloquear/desbloquear, encender/apagar, abrir/cerrar, despertar, climatizar, precalentar, calentar/enfriar, iniciar/detener carga, pausar y reanudar, en los siete idiomas. Los nombres personalizados no se reescriben nunca y la configuración guardada no se modifica.
- Auditoría de traducciones de los siete idiomas: las claves de interfaz usadas en código que nunca habían entrado en los catálogos están ahora traducidas en todas partes; entre ellas «Encender» (el interruptor de calefacción/refrigeración de cabina), los límites de carga por porcentaje/energía, la distribución de plazas y el asiento trasero central, los sensores OTA/de actualización, los nombres de ventanillas y las opciones de modo de fuentes de carga. Un test de regresión comprueba ahora que toda clave de interfaz usada en código está traducida en los siete idiomas.

Tras actualizar desde el Marketplace, recarga el panel; si las etiquetas no cambian, borra la caché del frontend de la app.

# **VE Builder Card 1.18.0 · AC/DC badge on recent charges**

## English

- **Recent charges** sessions now carry an **AC** (green) or **DC** (blue) badge next to the date, and the last-charge summary includes the type too.
- Configure the new optional entities under **Costs and savings → Recent charges** in the visual editor, or as `recent_charges.power_entity` and `recent_charges.voltage_entity` in YAML. Existing configurations keep working; without these entities no badge is shown.
- How the type is decided: charging voltage wins when available — mains voltage (about 230 V) means AC, pack voltage above 300 V means DC fast charging. Without voltage, a session peak power of 12 kW or more means DC, above the 11 kW ceiling of onboard AC chargers; a slow DC session under that peak therefore reads as AC.
- If the car stops reporting charge power and voltage for a whole long plug-in session (asleep, short top-up inside an 11–24 h connection), the classification falls back to the strongest reading in the 12 hours before plugging in — never after the session ends, so a later fast charge cannot relabel a home session. No signal at all means no badge, never an invented type.

After updating from the Marketplace, reload the panel; if the badge does not appear, clear the app frontend cache.

## Español

- Las sesiones de **Cargas recientes** llevan ahora una pastilla **AC** (verde) o **DC** (azul) junto a la fecha, y el resumen de última carga incluye también el tipo.
- Configura las nuevas entidades opcionales en **Gastos y ahorro → Cargas recientes** del editor visual, o como `recent_charges.power_entity` y `recent_charges.voltage_entity` en YAML. Las configuraciones existentes siguen funcionando; sin estas entidades no se muestra pastilla.
- Cómo se decide el tipo: el voltaje de carga manda cuando está —voltaje de red (unos 230 V) es AC; voltaje de batería por encima de 300 V es carga rápida DC—. Sin voltaje, una potencia pico de sesión de 12 kW o más es DC, por encima del techo de 11 kW de los cargadores AC de a bordo; una sesión DC lenta bajo ese pico se lee por tanto como AC.
- Si el coche deja de reportar potencia y voltaje durante toda una sesión larga enchufado (dormido, carga corta dentro de una conexión de 11–24 h), la clasificación recurre a la lectura más fuerte de las 12 horas anteriores a conectar la manguera —nunca después de terminar la sesión, para que una carga rápida posterior no reetiquete una sesión de casa—. Sin ninguna señal no hay pastilla, nunca un tipo inventado.

Tras actualizar desde el Marketplace, recarga el panel; si la pastilla no aparece, borra la caché del frontend de la app.

# **VE Builder Card 1.18.0-beta.2 · AC/DC badge when the car stays silent (beta)**

## English

- Fix over v1.18.0-beta.1: some plug-in sessions showed no **AC**/**DC** badge even with `recent_charges.power_entity` and `voltage_entity` configured. The car can stop reporting charge power and voltage for a whole long plug-in session (asleep, short top-up inside a 11–24 h connection), so the in-session peak found no usable signal.
- The classification now falls back to the strongest power/voltage reading in the 12 hours before plugging in — never after the session ends, so a later fast charge cannot relabel a home session. Voltage still wins (mains ≈230 V = AC, pack >300 V = DC); without voltage, peak ≥12 kW = DC. No signal at all still means no badge, never an invented type.
- Verified against real history: the five latest home sessions (14–18 Dec) now all classify as AC.

Beta for validation in Home Assistant. The stable release is still v1.17.0. After updating from HACS, reload the panel; if the badge still does not appear, clear the app frontend cache.

## Español

- Corrección sobre la v1.18.0-beta.1: algunas sesiones no mostraban la pastilla **AC**/**DC** aun con `recent_charges.power_entity` y `voltage_entity` configuradas. El coche puede dejar de reportar potencia y voltaje de carga durante toda una sesión larga enchufado (dormido, carga corta dentro de una conexión de 11–24 h), así que el pico dentro de la sesión no encontraba señal usable.
- La clasificación recurre ahora a la lectura más fuerte de potencia/voltaje en las 12 horas anteriores a conectar la manguera —nunca después de terminar la sesión, para que una carga rápida posterior no reetiquete una sesión de casa—. El voltaje sigue mandando (red ≈230 V = AC; batería >300 V = DC); sin voltaje, pico ≥12 kW = DC. Sin ninguna señal sigue sin haber pastilla, nunca un tipo inventado.
- Verificado con historial real: las cinco últimas sesiones de casa (14–18 dic) se clasifican ahora como AC.

Versión beta para validación en Home Assistant. La estable sigue siendo v1.17.0. Tras actualizar desde HACS, recarga el panel; si la pastilla sigue sin aparecer, borra la caché del frontend de la app.

# **VE Builder Card 1.18.0-beta.1 · AC/DC badge on recent charges (beta)**

## English

- **Recent charges** sessions now carry an **AC** (green) or **DC** (blue) badge next to the date, and the last-charge summary includes the type too.
- Configure the new optional entities under **Costs and savings → Recent charges** in the visual editor, or as `recent_charges.power_entity` and `recent_charges.voltage_entity` in YAML. Existing configurations keep working; without these entities no badge is shown.
- How the type is decided: charging voltage wins when available — mains voltage (about 230 V) means AC, pack voltage above 300 V means DC fast charging. Without voltage, a session peak power of 12 kW or more means DC, above the 11 kW ceiling of onboard AC chargers (the same rule the XPengTK data panel uses, with its 20 kW live threshold); a slow DC session under that peak therefore reads as AC. No usable signal means no badge, never an invented type.

Beta for validation in Home Assistant. The stable release is still v1.17.0.

## Español

- Las sesiones de **Cargas recientes** llevan ahora una pastilla **AC** (verde) o **DC** (azul) junto a la fecha, y el resumen de última carga incluye también el tipo.
- Configura las nuevas entidades opcionales en **Gastos y ahorro → Cargas recientes** del editor visual, o como `recent_charges.power_entity` y `recent_charges.voltage_entity` en YAML. Las configuraciones existentes siguen funcionando; sin estas entidades no se muestra pastilla.
- Cómo se decide el tipo: el voltaje de carga manda cuando está —voltaje de red (unos 230 V) es AC; voltaje de batería por encima de 300 V es carga rápida DC—. Sin voltaje, una potencia pico de sesión de 12 kW o más es DC, por encima del techo de 11 kW de los cargadores AC de a bordo (la misma regla del panel de datos de XPengTK, con su umbral en vivo de 20 kW); una sesión DC lenta bajo ese pico se lee por tanto como AC. Sin señal usable no hay pastilla, nunca un tipo inventado.

Versión beta para validación en Home Assistant. La estable sigue siendo v1.17.0.

# **VE Builder Card 1.17.0 - Trip route map and search a day! ¡Mapa de ruta y buscar un día!**

## English

### Trip route map in Recent trips

Recent trips gains an optional per-trip route map. Configure the separate `latitude_entity` and `longitude_entity` sensors — in the visual editor (Statistics → Recent trips, with detected-entity suggestions) or as `statistics.trips.latitude_entity`/`longitude_entity` in YAML — and each trip shows a **View route** button. Recorder keeps those sensors' numeric state history, and the two histories are paired by time. A `location_entity` — a `device_tracker` (or `person`) with `latitude`/`longitude` attributes — remains as a fallback for trackers whose attributes Recorder stores; not every integration records them (XPengTK records only its tracker's home/not-home state changes, so its latitude/longitude sensors are the way), and the sensors take priority when both are set. Opening a route rebuilds the journey from Home Assistant history in the trip window and draws it over OpenTopoMap tiles (map data © OpenStreetMap contributors, SRTM; map style © OpenTopoMap, CC-BY-SA) with start and end markers, fitted to the route; results are cached per trip, and loading, error and no-data states stay discreet. Trips with fewer than two distinct positions show a no-data message, and long tracks are simplified without losing their shape. Privacy: map tiles are requested from OpenTopoMap, which receives the area of the route being viewed; a tile that cannot load is dropped and the route is still drawn over a neutral background. Existing configurations are unchanged until route entities are set, and coordinates are never stored in the configuration or exports.

### Search one day in Recent trips

Recent trips gains a **Search a day** date picker inside its section: pick one calendar day (in the Home Assistant time zone) and the list shows that day's trips with its own summary — total distance, number of trips, distance-weighted average consumption and longest trip — while **View route** keeps working per trip; **Last days** returns to the usual last-days list. A day already covered by the loaded history is filtered without a new request, an older day loads just that day on demand with the same trip segmentation and is cached per date, and days outside Recorder retention or without trips show a discreet no-trips message. Future dates are rejected, the chosen day is view state only and is never saved in the configuration, and the picker can be hidden with the new `show_day_picker: false` option or in the visual editor.

### Enlarged route map with zoom

Clicking a trip's inline route map now opens it enlarged in a dialog, fitted to the route, reusing the already loaded points without a new history request. Zoom with the +/− buttons, the mouse wheel, pinch or double-click — around the pointer — and drag to pan; OpenTopoMap tiles are recalculated for each zoom level (2–17, tile count still capped, failed tiles still dropped) and panning stops at the world edges. The dialog shows the trip date and distance, the start/end legend and the same attribution, keeps its view across sensor updates while open, and closes with the close button, Escape or a click outside, returning focus to the inline map. No configuration changes. The dialog controls use the standard Home Assistant icons (`mdi:close`, `mdi:plus`, `mdi:minus`) in round 44 px buttons, and the View/Hide route button gains a route icon.

<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/main/assets/screenshots/recent-trips-117-en.svg" alt="Recent trips with trip summary, Search a day and View route buttons in Home Assistant" width="360">
<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/main/assets/screenshots/trip-route-map-117-en.svg" alt="Enlarged trip route map with zoom controls in Home Assistant" width="640">

## Español

### Mapa de ruta en Viajes recientes

Viajes recientes incorpora un mapa de ruta opcional por viaje. Configura los sensores separados `latitude_entity` y `longitude_entity` —en el editor visual (Estadísticas → Viajes recientes, con sugerencias de entidades detectadas) o como `statistics.trips.latitude_entity`/`longitude_entity` en YAML— y cada viaje mostrará un botón **Ver ruta**. Recorder guarda el historial numérico de esos sensores y ambos historiales se emparejan por tiempo. Una `location_entity` —un `device_tracker` (o `person`) con atributos `latitude`/`longitude`— queda como alternativa para trackers cuyos atributos sí guarda Recorder; no todas las integraciones los registran (XPengTK solo registra los cambios de estado home/not_home de su tracker, así que la vía son sus sensores de latitud y longitud), y si están ambos, mandan los sensores. Al abrir una ruta se reconstruye el recorrido desde el historial de Home Assistant durante la ventana del viaje y se dibuja sobre teselas de OpenTopoMap (datos © OpenStreetMap contributors, SRTM; estilo © OpenTopoMap, CC-BY-SA) con marcadores de inicio y fin, ajustado a la ruta; el resultado se cachea por viaje y los estados de carga, error y sin datos son discretos. Los viajes con menos de dos posiciones distintas muestran un aviso de sin datos y los recorridos largos se simplifican sin perder su forma. Privacidad: las teselas del mapa se piden a OpenTopoMap, que recibe la zona de la ruta que estás viendo; una tesela que no carga se descarta y la ruta se sigue dibujando sobre fondo neutro. Las configuraciones existentes no cambian hasta que se configuran las entidades de ruta y las coordenadas nunca se guardan en la configuración ni en las exportaciones.

### Buscar un día en Viajes recientes

Viajes recientes incorpora un selector **Buscar un día** dentro de su apartado: elige un día natural (en la zona horaria de Home Assistant) y la lista muestra los viajes de ese día con su propio resumen —distancia total, número de viajes, consumo medio ponderado por distancia y viaje más largo—, mientras **Ver ruta** sigue funcionando por viaje; **Últimos días** vuelve a la lista habitual de últimos días. Un día ya cubierto por el historial cargado se filtra sin una nueva petición, un día más antiguo carga solo ese día bajo demanda con la misma segmentación de viajes y queda en caché por fecha, y los días fuera de la retención de Recorder o sin viajes muestran un aviso discreto de sin viajes. Las fechas futuras se rechazan, el día elegido es solo estado de vista y nunca se guarda en la configuración, y el selector se puede ocultar con la nueva opción `show_day_picker: false` o en el editor visual.

### Mapa de ruta ampliado con zoom

Al hacer clic en el mapa de ruta en línea de un viaje se abre ahora ampliado en una ventana, ajustado a la ruta y reutilizando los puntos ya cargados sin una nueva petición de historial. Zoom con los botones +/−, la rueda del ratón, pellizco o doble clic —alrededor del puntero— y arrastre para desplazar; las teselas de OpenTopoMap se recalculan para cada nivel de zoom (2–17, con el mismo tope de teselas y retirada de las que fallen) y el desplazamiento se detiene en los bordes del mundo. La ventana muestra la fecha y la distancia del viaje, la leyenda de inicio/fin y la misma atribución, conserva su vista ante actualizaciones de sensores mientras está abierta y se cierra con el botón de cerrar, Escape o un clic fuera, devolviendo el foco al mapa en línea. Sin cambios de configuración. Los controles de la ventana usan los iconos estándar de Home Assistant (`mdi:close`, `mdi:plus`, `mdi:minus`) en botones redondos de 44 px, y el botón Ver/Ocultar ruta gana un icono de ruta.

<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/main/assets/screenshots/recent-trips-117-es.svg" alt="Viajes recientes con resumen de viajes, Buscar un día y botones Ver ruta en Home Assistant" width="360">
<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/main/assets/screenshots/trip-route-map-117-es.svg" alt="Mapa de ruta de un viaje ampliado con controles de zoom en Home Assistant" width="640">

# **VE Builder Card 1.16.0 - Trip summary and smarter editor! ¡Resumen de viajes y editor más listo!**

## English

### Trip summary in Statistics, editor search and detected entities

The visual editor gains a search box that filters sections and fields by label, ignoring case and accents, without losing focus or your place; every editor section folds away and remembers its open or closed state during the editing session. Empty entity fields now show short **Detected:** suggestions matched from your Home Assistant entities — odometer, battery level and health, speed, gear, parked consumption, range, charging power and more — ranked with available entities first. Nothing is filled in until you tap a suggestion, and the saved configuration is unchanged.


Recent trips gains a summary at the top of its section: total distance, number of trips, distance-weighted average consumption and longest trip over the last 7 days by default — configurable from 1 to 30 days with the new `summary_days` option or in the visual editor, and trimmed to the configured history when that is shorter — calculated over every trip in the period rather than only the visible ones. It uses the existing `statistics.trips` configuration, appears only when there are trips in the period, and each figure is omitted without its source. Hide it with the new `show_summary: false` option or in the visual editor.

## Español

### Resumen de viajes en Estadísticas, buscador del editor y entidades detectadas

El editor visual incorpora un buscador que filtra apartados y campos por su etiqueta, sin distinguir mayúsculas ni acentos y sin perder el foco ni tu sitio; cada apartado del editor se puede plegar y recuerda si lo dejaste abierto o cerrado durante la sesión de edición. Los campos de entidad vacíos muestran ahora sugerencias cortas **Detectadas:** buscadas entre tus entidades de Home Assistant —odómetro, nivel y salud de batería, velocidad, marcha, consumo en estacionamiento, autonomía, potencia de carga y más—, con las entidades disponibles primero. Nada se rellena hasta que pulsas una sugerencia y la configuración guardada no cambia.


Viajes recientes incorpora un resumen en la parte superior de su apartado: distancia total, número de viajes, consumo medio ponderado por distancia y viaje más largo de los últimos 7 días por defecto —configurable de 1 a 30 días con la nueva opción `summary_days` o en el editor visual, y recortado al historial configurado si este es más corto—, calculado sobre todos los viajes del periodo y no solo los visibles. Usa la configuración existente de `statistics.trips`, aparece solo si hay viajes en el periodo y cada dato se omite sin su fuente. Se oculta con la nueva opción `show_summary: false` o en el editor visual.

# **VE Builder Card 1.15.0 - Honest parked consumption! ¡Consumo en estacionamiento honesto!**

## English

### Parked consumption: driving warning and derived parked time

Parked consumption gains optional `odometer_entity` and `shift_entity` settings (visual editor or `battery.parked` YAML). When the odometer has advanced today, the section warns that part of the loss may be driving misattributed by the integration. When no parked-since or duration entity is configured, today's parked time is derived from Home Assistant history — gear in P, or no odometer advance, excluding driving and charging — and shown as estimated, enabling the phantom drain (W) and 24-hour equivalent rows. An explicitly configured parked-time source always wins, and existing configurations are unchanged.

## Español

### Consumo en estacionamiento: aviso de conducción y tiempo estacionado derivado

Consumo en estacionamiento incorpora las opciones `odometer_entity` y `shift_entity` (editor visual o YAML en `battery.parked`). Cuando el odómetro ha avanzado hoy, el apartado avisa de que parte de la pérdida puede ser conducción mal atribuida por la integración. Cuando no hay entidad de inicio o de duración configurada, el tiempo estacionado de hoy se deriva del historial de Home Assistant —marcha en P o sin avance del odómetro, excluyendo conducción y carga— y se muestra como estimado, habilitando las filas de consumo fantasma (W) y pérdida equivalente en 24 horas. Una fuente de tiempo estacionado explícita siempre manda, y las configuraciones existentes no cambian.

# **VE Builder Card 1.14.0 - Recent trips! ¡Viajes recientes!**

## English

### Recent trips and collapsible Recent charges

Statistics gains an optional **Recent trips** section with the same look as Recent charges: start date and time, distance, moving time, maximum speed, battery at start and end, and estimated consumption in kWh/100 km. Trips are rebuilt from Home Assistant history — gear D/R-to-P segments when a gear sensor is configured, otherwise odometer increments — so no trip entity is required. Configure it in the visual editor (Statistics → Recent trips) or with `statistics.trips` in YAML, including how many trips to show, how many days back, and the usable battery capacity for the consumption estimate. Each figure appears only when its source is configured, and the list depends on how much state history Recorder retains.

**Recent trips** and **Recent charges** are now collapsible like Parked consumption: closed by default showing the last trip or charge, keeping their open or closed state across sensor updates. Parked consumption now sits in a bordered box like Recent trips and Recent charges. Brief stops of up to 15 minutes no longer split a journey into fragments, empty fragments without distance or movement are omitted, and the trip consumption figure no longer wraps onto two lines. Amounts in the Costs and savings period table are smaller and stay on one line.

## Español

### Viajes recientes y Cargas recientes desplegable

Estadísticas incorpora un apartado opcional **Viajes recientes** con el mismo aspecto que Cargas recientes: fecha y hora de inicio, distancia, tiempo en movimiento, velocidad máxima, batería inicial y final y consumo estimado en kWh/100 km. Los viajes se reconstruyen del historial de Home Assistant —tramos de marcha D/R hasta P si configuras el sensor de marcha; si no, incrementos del odómetro—, así que no hace falta ninguna entidad de viaje. Se configura en el editor visual (Estadísticas → Viajes recientes) o con `statistics.trips` en YAML, incluidos cuántos viajes mostrar, cuántos días hacia atrás y la capacidad útil de la batería para estimar el consumo. Cada dato aparece solo si su fuente está configurada, y la lista depende de cuánto historial conserve Recorder.

**Viajes recientes** y **Cargas recientes** ahora son desplegables como Consumo en estacionamiento: cerrados por defecto mostrando el último viaje o la última carga, conservando su estado abierto o cerrado ante actualizaciones de sensores. Consumo en estacionamiento va ahora en un cuadro con borde como Viajes recientes y Cargas recientes. Las paradas breves de hasta 15 minutos ya no parten un viaje en fragmentos, los fragmentos sin distancia ni movimiento se omiten y la cifra de consumo del viaje ya no se parte en dos líneas. Los importes de la tabla de periodos de Gastos y ahorro son más pequeños y entran en una línea.

# **VE Builder Card 1.13.0 - Daily parked history and battery health! ¡Histórico diario y salud de la batería!**

## English

### Daily parked-consumption history

The Parked consumption section now shows a daily history (7 days by default, configurable up to 30, or off with `history_days: 0`) with one bar per day from Home Assistant long-term statistics and the daily average of complete days; today is shown faded as a partial day. Configure it in the visual editor (Battery → Parked consumption → Days of daily history) or with `battery.parked.history_days` in YAML. Sensors without long-term statistics simply omit the history. The battery trend chart is removed and replaced by an optional battery health (state of health) row, shown just below the battery illustration, configurable with `battery.soh_entity`; old `show_chart`/`chart_hours` options are ignored.

<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/main/assets/screenshots/parked-consumption-113-en.svg" alt="Parked consumption daily history in Home Assistant" width="420">

## Español

### Histórico diario de consumo en estacionamiento

El apartado Consumo en estacionamiento muestra ahora un histórico diario (7 días por defecto, configurable hasta 30, o desactivado con `history_days: 0`) con una barra por día desde las estadísticas a largo plazo de Home Assistant y la media diaria de los días completos; hoy se muestra atenuado como día parcial. Se configura en el editor visual (Batería → Consumo en estacionamiento → Días de histórico diario) o con `battery.parked.history_days` en YAML. Los sensores sin estadísticas a largo plazo simplemente omiten el histórico. El gráfico de evolución de la batería se retira y se sustituye por una fila opcional de salud de la batería (estado de salud), mostrada justo debajo de la ilustración de la batería, configurable con `battery.soh_entity`; las opciones antiguas `show_chart`/`chart_hours` se ignoran.

<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/main/assets/screenshots/parked-consumption-113-es.svg" alt="Histórico diario de consumo en estacionamiento en Home Assistant" width="420">

# **VE Builder Card 1.12.0 - Parked consumption! ¡Consumo en estacionamiento!**

## English

### Parked consumption in Battery

Battery gains an optional collapsible **Parked consumption** section: estimated energy lost today (always visible when closed), yesterday's loss, time parked, initial/current/lost battery percentage, estimated phantom drain in watts, the equivalent 24-hour loss, vehicle wake-ups and a battery trend chart. Each figure appears only when its data is available. It works with any integration that exposes a parked-energy sensor; with XPengTK 0.7.13+ the native `yesterday_kwh` and `soc_drop_percent_today` attributes are reused. Configure it in the visual editor (Battery → Parked consumption) or with `battery.parked` in YAML, including chart visibility and the section position inside Battery. Existing configurations are unchanged until the section is enabled.

<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/v1.12.0/assets/screenshots/parked-consumption-112-en.svg" alt="Parked consumption section in Home Assistant" width="420">

## Español

### Consumo en estacionamiento en Batería

Batería incorpora un apartado desplegable opcional **Consumo en estacionamiento**: energía estimada perdida hoy (siempre visible con el apartado cerrado), pérdida de ayer, tiempo estacionado, porcentaje de batería inicial, actual y perdido, consumo fantasma estimado en vatios, pérdida equivalente en 24 horas, despertares del vehículo y gráfico de evolución de la batería. Cada dato aparece solo si está disponible. Funciona con cualquier integración que ofrezca un sensor de energía perdida en estacionamiento; con XPengTK 0.7.13+ se reutilizan los atributos nativos `yesterday_kwh` y `soc_drop_percent_today`. Se configura en el editor visual (Batería → Consumo en estacionamiento) o con `battery.parked` en YAML, incluida la visibilidad del gráfico y la posición del apartado dentro de Batería. Las configuraciones existentes no cambian hasta activar el apartado.

<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/v1.12.0/assets/screenshots/parked-consumption-112-es.svg" alt="Apartado Consumo en estacionamiento en Home Assistant" width="420">

# **VE Builder Card 1.11.0 - New Card! Nueva Tarjeta!**

## English

### New Statistics card

Add **Statistics** as a standalone card or combine it with other VE Builder Card sections. Track distance travelled, charging energy, solar charging and charging cost over 7, 30 or 90 complete days, or choose your own dates. The chart shows data coverage, distinguishes recorded zeroes from gaps, and can include today's partial readings.

<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/v1.11.0/assets/screenshots/statistics-111-en.webp" alt="New Statistics card with Include today enabled" width="420">

### Costs and savings

The compact table brings Today, This month and This year together. **Recent charges** groups each cable connection into a single session, including pauses. It shows grid cost in red and solar savings in green. The five latest sessions are shown by default, with date and count filters.

<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/v1.11.0/assets/screenshots/recent-charges-111-en.webp" alt="Recent charges with grid costs and solar savings" width="360">

## Español

### Nueva tarjeta de Estadísticas

Añade **Estadísticas** como tarjeta independiente o combínala con otros apartados. Consulta la distancia recorrida, la energía cargada, la carga solar y el coste en 7, 30 o 90 días completos, o elige tus propias fechas. El gráfico indica la cobertura, distingue los ceros de los días sin registro y permite incluir los datos parciales de hoy.

<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/v1.11.0/assets/screenshots/statistics-111-es.webp" alt="Nueva tarjeta de Estadísticas con Incluir hoy activado" width="420">

### Gastos y ahorro

La tabla compacta comparte las columnas Hoy, Este mes y Este año. **Cargas recientes** agrupa cada conexión de la manguera en una sesión, incluidas las pausas. Muestra el coste de red en rojo y el ahorro solar en verde. Puedes filtrar por fechas y elegir cuántas sesiones ver. Por defecto aparecen las cinco últimas.

<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/v1.11.0/assets/screenshots/recent-charges-111-es.webp" alt="Cargas recientes con coste de red y ahorro solar" width="360">

# VE Builder Card 1.10.1

## English

The vehicle map now always uses the photographic view, including on existing dashboards. The visual editor no longer shows body style or paint selectors. Seat layout, steering side and charging-port position remain configurable.

## Español

El mapa del vehículo utiliza siempre la vista fotográfica, también en los paneles existentes. El editor visual retira los selectores de carrocería y color. La distribución de plazas, el lado del volante y la posición de la toma de carga siguen siendo configurables.

# VE Builder Card 1.10.0

## English

The vehicle map adds photographic, SUV, saloon, compact and classic views. It shows doors, windows, bonnet, boot, tyre pressures and gear when their entities are configured. Openings are highlighted individually. The charging-port indicator is read-only.

Configure the cabin temperature, heating, cooling, front and rear defrost, steering-wheel heating and seat heating or ventilation through the visual editor. Available controls and levels depend on your Home Assistant entities. **Turn everything off** switches off the configured cabin controls.

![Vehicle map](https://raw.githubusercontent.com/sergey08/ve-builder-card/v1.10.0/assets/screenshots/vehicle-status-110-en.webp)

## Español

El mapa añade vistas fotográfica, SUV, berlina, compacta y clásica. Muestra puertas, ventanillas, capó, maletero, presiones y marcha cuando se configuran sus entidades. Cada apertura se resalta por separado. El indicador de la toma de carga es informativo.

Desde el editor puedes configurar la temperatura del habitáculo, la calefacción, la refrigeración, el desempañado delantero y trasero, el volante calefactable y la calefacción o ventilación de los asientos. Los controles y niveles disponibles dependen de tus entidades de Home Assistant. **Apagar todo** desactiva los controles configurados del habitáculo.

![Mapa del vehículo](https://raw.githubusercontent.com/sergey08/ve-builder-card/v1.10.0/assets/screenshots/vehicle-status-110-es.webp)

# VE Builder Card 1.9.0

## Version 1.9.0 · Four cards, together or separately

VE Builder Card offers four types of card:

| Card | What it shows |
| --- | --- |
| **Car and actions** | Vehicle image, key readings, action buttons and GPS location. |
| **Car map** | Vehicle diagram with tyre pressure and openings. |
| **Battery** | Charge level, range, power, preheating, charging modes and limits. |
| **Costs and savings** | Charging sources, costs and savings. |

In Home Assistant, choose **Add card → VE Builder Card → Card sections**. To combine sections, select two or more and click **Add selected sections** once. For separate cards, add a new VE Builder Card for each one and select a single section. You can mix both approaches on the same dashboard.

The Battery editor has three separate entries: **Battery**, **Charging modes** and **Charging limits**. Power and preheating are configured in **Battery**. Car map can use a shared pressure-drop rule based on the recommended cold pressure for each axle. Existing card configurations are supported.

## Versión 1.9.0 · Cuatro tarjetas, juntas o por separado

VE Builder Card ofrece cuatro tipos de tarjeta:

| Tarjeta | Qué muestra |
| --- | --- |
| **Coche y acciones** | Imagen del coche, lecturas principales, botones de acción y ubicación GPS. |
| **Mapa del coche** | Esquema del vehículo con la presión de los neumáticos y las aperturas. |
| **Batería** | Nivel de carga, autonomía, potencia, precalentamiento, modos y límites de carga. |
| **Gastos y ahorro** | Fuentes de carga, gastos y ahorro. |

En Home Assistant, ve a **Añadir tarjeta → VE Builder Card → Apartados de la tarjeta**. Para combinar apartados, marca dos o más y pulsa **Añadir apartados seleccionados** una vez. Para tener tarjetas separadas, añade una VE Builder Card nueva por cada una y marca un solo apartado. Puedes combinar ambos formatos en el mismo panel.

El editor de Batería tiene tres entradas independientes: **Batería**, **Modos de carga** y **Límites de carga**. La potencia y el precalentamiento se configuran en **Batería**. El Mapa del coche permite usar una regla común de caída de presión a partir de la referencia en frío de cada eje. Se admiten las configuraciones de tarjetas existentes.

# VE Builder Card 1.9.0-beta.19

- EN: Fixed missing Charging modes and Charging limits entries in the Battery editor.
- ES: Se corrige la desaparición de Modos de carga y Límites de carga en el editor de Batería.

# VE Builder Card 1.9.0-beta.18

- EN: Battery, Charging modes and Charging limits appear side by side in the editor menu, with power settings under Battery.
- ES: Batería, Modos de carga y Límites de carga aparecen al mismo nivel del menú del editor, con la potencia dentro de Batería.

# VE Builder Card 1.9.0-beta.17

- EN: The Battery editor groups settings under Battery, Charging modes and Charging limits. Linked power controls appear under Battery.
- ES: El editor agrupa los ajustes en Batería, Modos de carga y Límites de carga. Los ajustes de potencia vinculados aparecen dentro de Batería.

# VE Builder Card 1.9.0-beta.16

- EN: The car map supports one shared pressure-drop rule using each axle’s recommended cold pressure. Existing absolute thresholds remain supported.
- ES: El mapa del coche admite una regla común de caída de presión con la referencia en frío de cada eje. Se conservan los umbrales absolutos existentes.

# VE Builder Card 1.9.0-beta.14

- EN: Removed the optional device filter from sections. Select entities directly in each field.
- ES: Se retira el filtro opcional por dispositivo. Las entidades se eligen desde cada campo.

# VE Builder Card 1.9.0-beta.13

- EN: Selecting a device searches automatically and lists the entities found in that section.
- ES: Al seleccionar un dispositivo, el editor busca automáticamente y muestra las entidades encontradas en ese apartado.

# VE Builder Card 1.9.0-beta.12

- EN: Hide empty action and location map sections until an entity is configured.
- ES: Oculta los apartados vacíos de acciones y mapa de ubicación hasta que se configure una entidad.

# VE Builder Card 1.9.0-beta.11

- EN: The vehicle overview settings follow the card layout, with a default vehicle illustration and feedback when filtering entities by device.
- ES: Los ajustes de Inicio con imagen siguen el orden de la tarjeta, con una ilustración de coche por defecto y mensajes al filtrar entidades por dispositivo.

# VE Builder Card 1.9.0-beta.10

- EN: Car and actions includes the vehicle overview, action buttons and GPS location. Car map opens the vehicle diagram for tyres and openings.
- ES: Coche y acciones incluye la imagen, los botones y la ubicación GPS. Mapa del coche abre el esquema del vehículo con neumáticos y aperturas.

# VE Builder Card 1.9.0-beta.9

- EN: Car and actions adds the vehicle overview and actions. Car map opens the vehicle diagram for tyres and openings. Existing GPS map blocks are preserved.
- ES: Coche y acciones añade la vista del coche y sus botones. Mapa del coche abre el esquema de neumáticos y aperturas. Los mapas GPS existentes se conservan.

# VE Builder Card 1.9.0-beta.8

- EN: Simplify the editor to Car and actions, Car map, Battery, and Costs and savings. New cards start empty. Upload vehicle photos directly to Home Assistant. The car map reports missing location coordinates.
- ES: El editor se centra en Coche y acciones, Mapa del coche, Batería y Gastos y ahorro. Las tarjetas nuevas empiezan vacías. La imagen del coche se puede subir a Home Assistant y el mapa indica si el localizador carece de coordenadas.

# VE Builder Card 1.9.0-beta.7

- EN: Prevent saving a card without sections when Home Assistant enables Save after applying layout defaults.
- ES: Se bloquea el guardado sin apartados si Home Assistant habilita Guardar al aplicar los ajustes de diseño.

# VE Builder Card 1.9.0-beta.6

- EN: Show the correct section after adding it, open the location picker first for Map, preserve its device filter and require a section before saving a new card.
- ES: Se abre el apartado añadido. Mapa muestra primero el selector de ubicación y conserva el filtro por dispositivo. Las tarjetas nuevas requieren al menos un apartado para guardarse.

# VE Builder Card 1.9.0-beta.5

- EN: Use the checked section choices, open the added section and show the location entity first in Map. Keep new cards unsaved until a section is added.
- ES: Se añaden los apartados marcados y se abre el primero. Mapa muestra primero la entidad de ubicación. Una tarjeta nueva queda pendiente de añadir un apartado antes de poder guardarla.

# VE Builder Card 1.9.0-beta.4

- EN: New cards start with the four section choices. The image block is included in Car and actions. General settings, history, alerts and import/export are grouped in Advanced setup.
- ES: Las tarjetas nuevas empiezan con cuatro opciones. Inicio con imagen forma parte de Coche y acciones. Los ajustes generales, el historial, los avisos y la importación y exportación quedan en Configuración avanzada.

# VE Builder Card 1.9.0-beta.3

- EN: Restore the visual editor and section menu when opening a new card.
- ES: Se recupera el editor visual y el menú de apartados al crear una tarjeta.

# VE Builder Card 1.9.0-beta.2

- EN: Use **Find entities** inside each section to filter its entity pickers by device. The filter never fills fields or changes other sections.
- ES: Usa **Buscar entidades** dentro de cada apartado para filtrar sus selectores por dispositivo. El filtro no rellena campos ni cambia otros apartados.

# VE Builder Card 1.9.0-beta.1

- EN: Select any combination of Car and actions, Battery, Map, and Costs and savings in Card sections, then add them together. Individual blocks and device discovery remain available in Advanced setup.
- ES: Selecciona uno o varios apartados entre Coche y acciones, Batería, Mapa y Gastos y ahorro, y añádelos juntos. La configuración por bloques y la detección de entidades siguen disponibles en Configuración avanzada.

# VE Builder Card 1.8.1

## English

- The Battery card is more compact on mobile. Current, surplus, energy charged today and time remaining sit below the main readings.
- Charge limits and preheating take up less space. Configured current remains visible without adjustment buttons.
- The readings follow the dashboard theme and the animated chassis has a transparent background.

## Español

- La tarjeta Batería ocupa menos espacio en el móvil. La intensidad, los excedentes, la energía cargada hoy y el tiempo restante aparecen bajo los indicadores principales.
- Los límites de carga y el precalentamiento ocupan menos espacio. La intensidad configurada se muestra sin botones de ajuste.
- Las lecturas siguen el tema del panel y el chasis animado tiene fondo transparente.

# VE Builder Card 1.8.1-beta.3

- EN: Battery readings use the dashboard theme without gray tiles. The embedded chassis has a transparent background and remains available offline.
- ES: Las lecturas de Batería siguen el tema del panel y se muestran sin cajas grises. El chasis tiene fondo transparente y sigue disponible sin conexión.

# VE Builder Card 1.8.1-beta.2

- EN: Battery uses slightly smaller range and power figures, a smaller preheating panel, and compact readings for current, surplus, energy charged today and time remaining below the main indicators.
- ES: Batería reduce ligeramente las cifras de autonomía y potencia, compacta el precalentamiento y coloca la intensidad, los excedentes, lo cargado hoy y el tiempo restante bajo los indicadores principales.

# VE Builder Card 1.8.1-beta.1

- EN: Battery is more compact. Charge targets and limits are smaller, and power details use a compact grid without repeating the headline power reading. The configured current is displayed without adjustment buttons.
- ES: Batería ocupa menos espacio. Los objetivos y límites de carga usan cifras más pequeñas y las lecturas de potencia se agrupan en una cuadrícula compacta. La intensidad configurada se muestra sin botones de ajuste.

# VE Builder Card 1.8.0

## English

- The Battery section presents charge level on a 3D EV chassis with animated light bands during charging. Open the linked battery, range and power entities directly from the card.
- Configure charging-mode buttons with your own names, icons and Home Assistant entities. Existing charging modes keep their configured entities.
- Adjust charger limits, vehicle charge limit and current. The Battery section shows the effective percentage target, the separate energy cap and an optional waiting reason from a configured entity.
- Optional XPengTK battery preheating uses confirmed Start and Stop actions.
- Existing VE Builder Card sections titled “Charging modes” appear as Battery. A standalone Battery block can also be added in the visual editor.

## Español

- La sección Batería muestra el nivel de carga sobre un chasis 3D con bandas luminosas en movimiento durante la carga. Abre las entidades de batería, autonomía y potencia desde la tarjeta.
- Configura los botones de modo de carga con tus propios nombres, iconos y entidades de Home Assistant. Los modos existentes conservan sus entidades.
- Ajusta los límites del cargador, el máximo del coche y la intensidad. Batería muestra el objetivo porcentual efectivo, el tope de energía por separado y el motivo de espera si se configura una entidad.
- El precalentamiento de batería con XPengTK es opcional y pide confirmación al iniciar y detener.
- Las secciones «Modos de carga» de VE Builder Card pasan a mostrarse como Batería. También puedes añadir un bloque Batería independiente desde el editor visual.

## Development betas / Betas de desarrollo

## 1.8.0-beta.7

- EN: Battery displays the lower configured percentage limit and its source, with the energy cap shown separately. A text entity can supply the reason for waiting. Add, remove or reorder charging modes and link their entities in the editor. The standalone Battery card omits the extra title.
- ES: Batería muestra el menor límite porcentual configurado y su origen, con el tope de energía aparte. Una entidad de texto puede indicar el motivo de espera. El editor permite añadir, eliminar y ordenar modos y vincular sus entidades. La tarjeta independiente Batería omite el título superior.

## 1.8.0-beta.6

- EN: Removed the persistent order-sent message. Failed commands still display an error.
- ES: Se eliminó el aviso persistente «Orden enviada». Los fallos de envío siguen mostrando un error.

## 1.8.0-beta.5

- EN: Battery range and charging power use whole numbers. Tap range, power or the chassis to open the corresponding entity. The pack shows moving light bands during charging, and the power block stays visible.
- ES: Autonomía y potencia de carga se muestran sin decimales. Pulsa sobre la autonomía, la potencia o el chasis para abrir su entidad. La batería muestra bandas de luz en movimiento durante la carga y el bloque de potencia queda visible.

## 1.8.0-beta.4

- EN: **Vehicle charge limit** uses the same slider as the other limits. It reads the allowed range and step from the configured vehicle number entity.
- ES: **Máximo en el coche** usa el mismo deslizador que los otros límites, con el rango y el paso que indica la entidad numérica del vehículo.

## 1.8.0-beta.3

- EN: Preheating controls use the full width, charging modes use two columns, and the optional **Vehicle charge limit** entity shows the car’s configured maximum as a read-only value.
- ES: Los botones de precalentamiento ocupan todo el ancho, los modos de carga se muestran en dos columnas y la entidad opcional **Máximo en el coche** muestra el límite configurado en el vehículo como dato de solo lectura.

## 1.8.0-beta.2

- EN: Preserve Battery links to power and limits when importing a whole card.
- ES: Conserva los vínculos de Batería con potencia y límites al importar una tarjeta completa.

## 1.8.0-beta.1

- EN: Battery section with dynamic 3D chassis, live charging data and compact controls. Compatible charging-mode sections retain their configured entities. Optional confirmed XPengTK battery preheating.
- ES: Sección Batería con chasis 3D dinámico, datos de carga en directo y controles compactos. Los modos de carga compatibles conservan sus entidades. Precalentamiento XPengTK opcional y con confirmación.

## English

- Add **Charging sources** to Costs and savings with live power (W/kW) and daily charged energy (kWh/Wh), including visual editor selectors for sensors and input_number helpers.
- Daily energy displays **total charged above one full-width stacked bar** with colour-coded solar/grid contributions and a compact legend showing kWh and percentages. Unknown or unavailable contributions are not fabricated; small rounding differences are normalised only when the source readings are complete.
- Preserve live-power animations while daily energy remains static and visible when idle.
- Fix the inherited generic `span` top margin that left a 6 px grey gap above the coloured bar; stacked segments now fill the track vertically.
- Preserve existing cards, settings, charging controls and calculated costs; no automatic Home Assistant dashboard edits.
- All automated Check and HACS validations passed on the last beta.5; final bar design confirmed by the user in Home Assistant.

## Español

- Añadir **Fuentes de carga** a Gastos y ahorro con potencia instantánea (W/kW) y energía diaria (kWh/Wh), con selectores para sensores y ayudantes input_number en el editor visual.
- Mostrar el **total cargado encima de una sola barra completa** dividida por colores entre solar y red eléctrica, más una leyenda con kWh y porcentajes. No se inventan las fuentes desconocidas; se ajustan las pequeñas diferencias de redondeo solo si todas las fuentes tienen datos.
- Conservar las animaciones para potencia instantánea y mostrar la energía diaria sin animación incluso en reposo.
- Corregir el margen genérico de `span` que dejaba una franja gris superior de 6 px: los segmentos ahora llenan toda la altura.
- Mantener compatibles las tarjetas existentes, controles y cálculos de gasto sin modificar automáticamente los paneles de Home Assistant.
- Pruebas Check y HACS superadas en beta.5; diseño final confirmado por el usuario en Home Assistant.

---

# VE Builder Card 1.7.5-beta.5

## English

## Beta 1.7.5-beta.5 — charging bar vertical alignment

Fix the 6 px gap above the stacked charging-source bar: a generic `span` top margin shifted both colored segments downward. Reset margins and padding only on the stacked segments, preserving the full-width solar/grid split, the total above it, and all energy calculations. No dashboard changes required.

## Español

## Beta 1.7.5-beta.5 — alineación de la barra de carga

Se corrige la franja gris de 6 px sobre la barra apilada de fuentes de carga: un margen superior genérico de `span` desplazaba los segmentos de colores hacia abajo. Se elimina el margen únicamente en los segmentos, manteniendo la barra completa, el total encima y todos los cálculos. No hay que modificar el panel.

---

# VE Builder Card 1.7.5-beta.4

## English

## Beta 1.7.5-beta.4 — full charging energy bar

Daily charging energy now shows the **total charged above a full-width stacked bar**, divided into coloured solar and grid contributions. A compact legend below displays kWh and percentages. The full bar preserves unallocated space if source readings are incomplete; small rounding differences are normalized only when all sources are present. Live power (W) retains its existing animated bars. No changes to saved entities or Home Assistant dashboard configuration are required.

## Español

## Beta 1.7.5-beta.4 — barra completa de energía

La energía diaria muestra ahora el **total cargado encima de una barra horizontal completa**, dividida por colores entre solar y red eléctrica. Debajo aparece una leyenda compacta con kWh y porcentajes. Si falta energía por identificar, el tramo correspondiente permanece sin rellenar; las pequeñas diferencias de redondeo se normalizan solo cuando todas las fuentes están disponibles. El modo de potencia en directo (W) conserva sus barras animadas. No es necesario modificar las entidades ni la configuración del panel Home Assistant.

---

# VE Builder Card 1.7.5-beta.3

## English

## Beta 1.7.5-beta.3 — charging sources in W or kWh

The **Charging sources** bars in Costs and savings now support two modes: live charging power (W/kW) and daily charging energy (kWh/Wh). Choose **Automatic**, **Power (W)** or **Daily energy (kWh)** in the visual editor. The entity selectors accept both sensors and helpers (`input_number.*`). Sources are never silently mixed across units. Daily energy bars remain visible when idle; animated bars are reserved for live charging power. Existing W configurations continue to work. If your grid energy comes from `input_number`, select Daily energy explicitly.

## Español

## Beta 1.7.5-beta.3 — fuentes de carga en W o kWh

Las barras de **Fuentes de carga** en Gastos y ahorro admiten dos modos: potencia de carga en directo (W/kW) y energía cargada durante el día (kWh/Wh). Elige **Automático**, **Potencia (W)** o **Energía diaria (kWh)** en el editor visual. Los selectores aceptan sensores y ayudantes (`input_number.*`). No se mezclan unidades incompatibles. Las barras de energía diaria permanecen visibles con el coche en reposo; la animación queda reservada a la potencia instantánea. Se mantiene la compatibilidad con configuraciones anteriores en W. Si la energía de red proviene de `input_number`, selecciona expresamente Energía diaria.

---

# VE Builder Card 1.7.3

## English

- Standard saved labels now follow the card language in English, Spanish, Portuguese, French, German, Italian and Dutch: block headings, fields, charging modes, action buttons, limits, costs, periods and default notes.
- Complete the vehicle-status heading and map footer translations; use “Cabin temperature” in English.
- Preserve custom text and sensor friendly names. Existing configuration is not rewritten. Disable “Translate standard labels” to display saved labels literally.
- Language remains independent for each card; Automatic follows Home Assistant.
- Remove ambiguity in language-switching behaviour from the documentation.
- Validated through two installed betas, user approval and 81 passing automated tests. No further functional changes from beta.2.

## Español

- Los nombres estándar guardados siguen el idioma de la tarjeta en inglés, español, portugués, francés, alemán, italiano y neerlandés: títulos de bloques, campos, modos de carga, botones de acciones, límites, costes, periodos y comentarios predeterminados.
- Completar las traducciones de Estado del vehículo y del pie del mapa; usar «Cabin temperature» en inglés.
- Conservar textos personalizados y nombres propios de sensores sin reescribir la configuración. Desactivar «Traducir nombres estándar» permite mostrar literalmente los nombres guardados.
- El idioma sigue siendo independiente por tarjeta; Automático utiliza el de Home Assistant.
- Aclarar este comportamiento en la documentación.
- Validación con dos betas instaladas, aprobación del usuario y 81 pruebas automáticas superadas. Sin cambios funcionales adicionales respecto de beta.2.

---

# VE Builder Card 1.7.3-beta.2

## English

- Complete missing vehicle-status heading and map footer translations in all seven languages.
- Use “Cabin temperature” for the English interior-temperature label.
- Add regression checks with explicit expected translations to catch missing source dictionary entries.
- Custom titles such as “Mapa del XPeng G6” remain as entered.

## Español

- Completar las traducciones del título Estado del vehículo y del pie del mapa en los siete idiomas.
- Usar «Cabin temperature» para la temperatura interior en inglés.
- Añadir comprobaciones con traducciones esperadas explícitas para detectar entradas ausentes del diccionario.
- Se conservan los títulos personalizados como «Mapa del XPeng G6».

---

# VE Builder Card 1.7.3-beta.1

## English

Standard saved labels now follow the selected card language in English, Spanish, Portuguese, French, German, Italian and Dutch, including block headings, charging modes, actions, limits, costs and period labels. Matching is exact; custom labels and sensor friendly names are preserved. Disable **Translate standard labels** in the visual editor (`translate_standard_labels: false`) to display saved text literally. Language remains a per-card setting; **Automatic** follows Home Assistant. Existing configuration is not rewritten.

Beta for validation before a stable release. Automated tests cover all seven languages, reverse translation of saved standard labels, literal-text mode and configuration preservation.

## Español

Los nombres estándar guardados siguen ahora el idioma de la tarjeta en inglés, español, portugués, francés, alemán, italiano y neerlandés: títulos de bloques, modos de carga, acciones, límites, costes y periodos. Solo se reconocen coincidencias completas; se conservan los textos personalizados y los nombres propios de los sensores. Desactiva **Traducir nombres estándar** en el editor (`translate_standard_labels: false`) para mostrar literalmente el texto guardado. El idioma se configura por tarjeta; **Automático** sigue Home Assistant. No se reescribe la configuración existente.

Beta para validar antes de publicar la estable. Las pruebas automáticas cubren los siete idiomas, la traducción de nombres estándar guardados en otros idiomas, el modo literal y la conservación de la configuración.

---

# VE Builder Card 1.7.2

## English

- Reduce the README logo to 160 px and screenshots to 300 px, with links to full-size screenshots.
- Include the corrected README in a numbered release so HACS can display it. HACS reads documentation from the installed or selected release.
- Correct stable-version references and document direct installation from the default HACS catalogue.
- Documentation maintenance only; vehicle controls and card behaviour are unchanged.

## Español

- Reducir el logo del README a 160 px y las capturas a 300 px, con enlaces para abrirlas a tamaño completo.
- Incluir el README corregido en una versión numerada para que HACS lo muestre. HACS lee la documentación de la versión instalada o seleccionada.
- Corregir las referencias a versiones estables y explicar la instalación directa desde el catálogo general de HACS.
- Mantenimiento de documentación; no cambia el comportamiento de la tarjeta ni sus controles.

# VE Builder Card 1.7.1

## English

- Generic block types in Add block, each with a short description: Overview with image, Data and sensors, Selection buttons, Charging power, Slider controls, Action buttons, Location map, Costs and savings, and Vehicle status.
- New blocks start empty; configure their title, entities and appearance without copying another block's data.
- Optional OTA version and update-status sensors in Overview with image. The OS/version appears to the right of the vehicle title, with an amber exclamation icon when an update is confirmed.
- Leave the version sensor empty, or without a usable reading, to hide the version indicator.
- Editor labels and help in English, Spanish, Portuguese, French, German, Italian and Dutch.
- Existing cards and entity assignments remain compatible.

Stable release published on 29 October 2026. This documentation update corrects obsolete beta labels; it does not change the card code or distributed JavaScript.

## Español

- Tipos genéricos en Añadir bloque, cada uno con una descripción breve: Inicio con imagen, Datos y sensores, Botones de selección, Potencia de carga, Controles deslizantes, Botones de acciones, Mapa de ubicación, Gastos y ahorro y Estado del vehículo.
- Los bloques nuevos empiezan vacíos; configura título, entidades y presentación sin copiar datos de otro bloque.
- Sensores opcionales de versión OTA y estado de actualización en Inicio con imagen. El sistema y su versión aparecen a la derecha del título, con una exclamación ámbar cuando se confirma una actualización.
- Si el sensor de versión está vacío o no tiene una lectura válida, se oculta el indicador.
- Editor y ayuda en inglés, español, portugués, francés, alemán, italiano y neerlandés.
- Se conserva la compatibilidad de las tarjetas y entidades existentes.

Versión estable publicada el 29 de octubre de 2026. Esta actualización de documentación corrige etiquetas antiguas de beta; no cambia el código de la tarjeta ni el JavaScript distribuido.

# VE Builder Card 1.7.0

## English

- Configurable lock, door and window status indicators below the vehicle image. Small text and icons, without borders or backgrounds; open/unlocked states appear in amber.
- Indicators only open entity details. Unknown or unavailable readings never imply that the vehicle is closed or locked.
- New **No background** field style, selectable in the visual editor. Combine sizes and ordering to highlight battery and range while keeping other information discreet.
- Status indicators support reordering, copy, duplication and full-card export/import with independent identifiers.
- Editor labels and help available in English, Spanish, Portuguese, French, German, Italian and Dutch.
- Existing card configurations are preserved. Add status indicators and select the new field style when desired.

**Validation:** 78 automated tests pass. The maintainer approved the beta layout in Home Assistant before this stable release.

## Español

- Indicadores configurables de cerradura, puertas y ventanillas bajo la imagen del vehículo. Texto e iconos pequeños, sin marcos ni fondos; abierto/desbloqueado se resalta en ámbar.
- Al pulsar solo se abren los detalles de la entidad. Los datos desconocidos o no disponibles nunca se interpretan como vehículo cerrado o bloqueado.
- Nuevo estilo **Sin fondo** para campos, disponible en el editor visual. Combina tamaños y orden para destacar batería y autonomía y mantener discretos los demás datos.
- Los indicadores permiten ordenar, copiar, duplicar y exportar/importar la tarjeta con identificadores independientes.
- Editor y ayuda en inglés, español, portugués, francés, alemán, italiano y neerlandés.
- Se conservan las configuraciones existentes. Añade indicadores y elige el nuevo estilo cuando lo desees.

**Validación:** 78 pruebas automáticas correctas. El mantenedor aprobó el diseño de la beta en Home Assistant antes de esta versión estable.

# VE Builder Card 1.7.0-beta.3

## English

- New No background field style in the visual editor. Preserves icons, value colours, spacing and entity details.
- Validation: 78 automated tests pass. Visual review pending.

## Español

- Nuevo estilo Sin fondo para campos en el editor visual. Conserva iconos, colores por valor, distribución y detalles de entidad.
- Validación: 78 pruebas automáticas correctas. Pendiente revisión visual.

# VE Builder Card 1.7.0-beta.2

## English

- Smaller informational indicators below the car: 11 px text and 15 px icons, without borders or backgrounds.
- Open/unlocked indicators retain amber text. Selecting an indicator still only opens entity details.
- Validation: 78 automated tests pass. Visual review pending.

## Español

- Indicadores informativos más pequeños bajo el coche: texto de 11 px e iconos de 15 px, sin marcos ni fondos.
- Los estados abierto/desbloqueado conservan el texto ámbar. Al pulsar solo se abren los detalles de la entidad.
- Validación: 78 pruebas automáticas correctas. Pendiente revisión visual.

# VE Builder Card 1.7.0-beta.1

## English

Small addition: a compact, configurable state row below the vehicle image.

- Add, remove and reorder indicators for the lock, doors and windows in **Edit → Overview → States below the vehicle**.
- Configure each entity, display name, icon, normal/warning state and optional custom text. Normal readings stay subtle; unlocked/open readings are highlighted in amber.
- Unknown, unavailable or unrecognised states show No data and never imply that doors or windows are closed.
- Selecting an indicator only opens the entity details. No lock or window commands are sent, even if an imported item contains action settings.
- Default mappings: locked/unlocked for lock entities, closed/open for covers and off/on for binary sensors. Review your integration’s actual states.
- Full-card export/import, section copy and duplicate operations preserve the new indicators and generate independent identifiers.
- Interface and help in English, Spanish, Portuguese, French, German, Italian and Dutch. Existing cards gain no indicators until configured.

**Validation:** 78 automated tests pass, including state mappings, unknown states, escaping, detail-only behaviour, copy and import independence. Visual review on desktop/mobile remains pending before stable release.

## Español

Pequeña mejora: fila compacta y configurable de estados bajo la imagen del vehículo.

- Añade, quita y ordena indicadores de cerradura, puertas y ventanillas en **Editar → Inicio → Estados bajo el vehículo**.
- Configura entidad, nombre, icono, estados normal/de aviso y textos opcionales. Las lecturas normales son discretas; desbloqueado/abierto se resalta en ámbar.
- Estados desconocidos, no disponibles o no reconocidos muestran Sin datos; nunca se interpretan como puertas o ventanillas cerradas.
- Al pulsar solo se abren los detalles de la entidad. No envía órdenes a cerraduras o ventanillas, aunque un elemento importado contenga ajustes de acciones.
- Valores predeterminados: locked/unlocked para entidades lock, closed/open para cover y off/on para sensores binarios. Revisa los estados reales de tu integración.
- Exportar/importar, copiar y duplicar apartados conservan los indicadores y generan identificadores independientes.
- Interfaz y ayuda en inglés, español, portugués, francés, alemán, italiano y neerlandés. Las tarjetas existentes no añaden indicadores hasta configurarlos.

**Validación:** 78 pruebas automáticas correctas, incluidos estados, datos desconocidos, escape de texto, pulsación solo de detalles e independencia al copiar/importar. Pendiente revisión visual en escritorio/móvil antes de liberar la estable.


# VE Builder Card 1.6.0

## English

Optional rain over the vehicle image, validated during the 1.6.0 betas.

- Current-weather, binary rain or numeric current-precipitation source, with configurable state or threshold.
- Light, normal or heavy visual intensity, animated or static. Three depth layers vary drop lengths, opacity and fall speeds, with staggered phases, stable irregular positions and soft image edges.
- Optional home-only location gate, manual under-cover setting and optional cover sensor.
- Missing, unavailable, invalid or old rain readings show no rain. Default maximum age: 180 minutes, configurable; expired effects are removed by the existing minute refresh.
- Clearly labelled sample preview for testing on a dry day. Preview ignores sensors, location and cover; turn it off after testing.
- Reduced-motion support and a click-through overlay that preserves the car image and charging cable.
- Controls and help in English, Spanish, Portuguese, French, German, Italian and Dutch. Rain settings survive full-card export/import and entity-free sharing.

**Configure:** Edit → Overview → Rain over the vehicle. For a binary sensor, choose Rain sensor · yes/no, select the entity and use its rain state (default on). Use current conditions, not forecasts, rain probability or daily accumulated precipitation. Visual intensity does not estimate actual rainfall.

**Validation:** 72 automated tests and official HACS checks passed on the beta; the maintainer validated the refined animation. Existing cards keep rain disabled until configured. No migration or vehicle commands. Update from HACS and reload the frontend.

## Español

Lluvia opcional sobre la imagen del vehículo, validada durante las betas 1.6.0.

- Origen meteorológico, sensor binario de lluvia o sensor numérico de precipitación actual, con estado o umbral configurable.
- Intensidad visual ligera, normal o intensa, animada o estática. Tres capas de profundidad con distintas longitudes, transparencias y velocidades, fases desfasadas, distribución irregular estable y bordes suaves.
- Restricción opcional a cuando el coche está en casa, ajuste manual de coche bajo techo y sensor opcional de cobertura.
- Sin lectura reciente válida no muestra lluvia. Antigüedad máxima de 180 minutos por defecto, configurable; la revisión por minuto retira efectos caducados.
- Vista previa etiquetada como ejemplo para probar sin lluvia real. Ignora sensores, ubicación y techo; desactivarla después de probar.
- Respeta movimiento reducido y no intercepta pulsaciones; conserva imagen y manguera de carga.
- Controles y ayudas en inglés, español, portugués, francés, alemán, italiano y neerlandés. La configuración se conserva al exportar/importar y compartir sin entidades.

**Configurar:** Editar → Inicio → Lluvia sobre el vehículo. Para un sensor binario, elige Sensor de lluvia · sí/no, selecciona la entidad y configura el estado de lluvia (on por defecto). Usa condiciones actuales, no previsiones, probabilidad ni lluvia diaria acumulada. La intensidad visual no estima la lluvia real.

**Validación:** 72 pruebas automáticas y validación oficial HACS superadas en la beta; el mantenedor ha validado la animación mejorada. Las tarjetas existentes mantienen la lluvia desactivada hasta configurarla. Sin migración ni órdenes al vehículo. Actualiza desde HACS y recarga la interfaz.


# VE Builder Card 1.6.0-beta.2

## English

Small visual refinement of the rain animation:

- Three depth layers with different fall speeds, drop lengths, stroke widths and transparency.
- Irregular, deterministic placement and staggered animation phases for less uniform rainfall.
- Soft fade at the upper and lower image edges, with light/normal/heavy intensity retained.
- Lightweight SVG with three animated groups; static mode and reduced-motion support remain available.

Existing rain sensor, location, cover and charging settings are preserved. No configuration migration or new controls. 72 automated tests pass. Visual review on desktop and mobile is still required before stable release.

## Español

Pequeño ajuste visual de la animación de lluvia:

- Tres capas de profundidad con distintas velocidades, longitudes, grosores y transparencias.
- Distribución irregular y estable, con fases desfasadas para evitar una lluvia tan uniforme.
- Desvanecimiento suave en los bordes superior e inferior, conservando intensidad ligera, normal e intensa.
- SVG ligero con tres grupos animados; se mantienen el modo estático y el movimiento reducido.

Conserva sensor de lluvia, ubicación, techo y ajustes de carga. Sin migración ni opciones nuevas. Pasan 72 pruebas automáticas. Falta revisar el aspecto en escritorio y móvil antes de liberar la estable.


# VE Builder Card 1.6.0-beta.1

## English

- Optional rain overlay on the vehicle image, using the current state of a weather entity, binary rain sensor or current precipitation sensor.
- Configurable light, normal or heavy visual intensity, animated or static. Reduced-motion preferences disable animation.
- Optional home-only location gate, manual under-cover setting and an optional covered-vehicle sensor. Unknown location or cover states suppress the effect when the corresponding gate is configured.
- Missing, unavailable, old or invalid rain readings do not show rain. Maximum reading age defaults to 180 minutes and is configurable. A minute refresh removes expired rain without repainting the whole card.
- Clearly labelled sample preview for testing on a dry day. Preview ignores sensors, location and cover; turn it off after testing.
- All controls and help in English, Spanish, Portuguese, French, German, Italian and Dutch. Configuration is retained by full-card export/import and optional entity-free sharing.

**Try it:** Edit → Overview → Rain over the vehicle → Show rain. Select a source and entity. Use current conditions, not forecasts, rain probability or daily accumulated precipitation. For a numeric source, rain appears when the value is strictly greater than the configured threshold, using that sensor’s unit. The intensity is cosmetic and does not estimate actual rain rate.

The photo and charging cable are preserved. The overlay receives no clicks and sends no vehicle commands. No entities are preassigned and the effect is disabled on existing cards until configured. 71 automated tests pass; mobile visual validation remains pending. The user downloads betas from HACS; no automatic installation.

## Español

- Capa opcional de lluvia sobre la imagen del vehículo, basada en el estado actual de una entidad meteorológica, sensor binario de lluvia o sensor de precipitación actual.
- Intensidad visual ligera, normal o intensa, con animación o estática. La preferencia de movimiento reducido desactiva la animación.
- Restricción opcional a cuando el coche está en casa, ajuste manual de coche bajo techo y sensor opcional de cobertura. La ubicación o cobertura desconocida oculta el efecto si se configura esa condición.
- Lecturas de lluvia ausentes, no disponibles, antiguas o inválidas no muestran lluvia. Antigüedad máxima de 180 minutos por defecto, configurable. La revisión cada minuto retira el efecto caducado sin redibujar toda la tarjeta.
- Vista previa marcada como ejemplo para probar sin lluvia real. Ignora sensores, ubicación y techo; desactívala después de probar.
- Controles y ayudas en inglés, español, portugués, francés, alemán, italiano y neerlandés. La configuración se conserva al exportar/importar y al compartir sin entidades.

**Prueba:** Editar → Inicio → Lluvia sobre el vehículo → Mostrar lluvia. Elige origen y entidad. Usa condiciones actuales, no previsiones, probabilidades o precipitación diaria acumulada. En origen numérico, muestra lluvia si el valor supera estrictamente el umbral, en la unidad del sensor. La intensidad es decorativa y no estima la precipitación real.

Conserva la imagen y la manguera de carga. La capa no intercepta pulsaciones ni envía órdenes. No trae entidades preasignadas y queda desactivada en las tarjetas existentes hasta configurarla. Pasan 71 pruebas automáticas; queda pendiente la validación visual móvil. El usuario descarga las betas desde HACS; no se instalan automáticamente.


# VE Builder Card 1.5.0

## English

Export and import complete vehicle cards from the visual editor.

- Download a JSON backup with entity assignments, or remove those assignments to share a reusable layout.
- Open a JSON file or paste JSON and review its title, sections, fields and unavailable entities before applying it.
- Add sections while retaining the current card settings, or replace the whole card. Both support undo and redo; Save in Home Assistant remains required.
- Keep custom text, appearance, alert thresholds and pressure-advice settings. Imported items receive independent identifiers.
- Reject unsupported or malformed imports and files over 512 KB without modifying the current card.
- New controls, help and errors are available in English, Spanish, Portuguese, French, German, Italian and Dutch.

Files contain configuration, not live readings or image files. Titles, notes and image URLs remain even when entity assignments are removed: review them before sharing. Referenced entities and local image paths must exist on the destination system. Importing creates no sensors and sends no vehicle commands.

**Validation:** 64 automated tests pass. Round-trip and entity-free export were additionally verified against all four existing maintainer cards: XPeng G6, Costs and savings, Vehicle map and Seat Ibiza. The maintainer confirmed that the mobile export/import test works before release.

**Use:** Edit → Export and import card. Reload the frontend after downloading through HACS. Existing cards need no migration.

## Español

Exportación e importación de tarjetas completas desde el editor visual.

- Descarga una copia JSON con asignaciones de entidades o quítalas para compartir un diseño reutilizable.
- Abre un archivo JSON o pega el texto y revisa título, apartados, campos y entidades no disponibles antes de aplicar.
- Añade apartados conservando los ajustes actuales o reemplaza toda la tarjeta. Ambas opciones admiten deshacer y rehacer; sigue siendo necesario Guardar en Home Assistant.
- Conserva textos personalizados, aspecto, umbrales de avisos y consejos de presión. Los elementos importados reciben identificadores independientes.
- Rechaza importaciones incompatibles o inválidas y archivos de más de 512 KB sin modificar la tarjeta actual.
- Controles, ayudas y errores nuevos en inglés, español, portugués, francés, alemán, italiano y neerlandés.

Los archivos contienen configuración, no lecturas ni imágenes adjuntas. Títulos, notas y URL de imágenes se conservan incluso al quitar entidades: revísalos antes de compartir. Las entidades y rutas locales deben existir en el destino. Importar no crea sensores ni envía órdenes al vehículo.

**Validación:** 64 pruebas automáticas correctas. Además, se ha comprobado la exportación e importación completa y sin entidades de las cuatro tarjetas existentes: XPeng G6, Gastos y ahorro, Mapa del vehículo y Seat Ibiza. El mantenedor ha confirmado el funcionamiento de la prueba móvil de exportación e importación antes de liberar.

**Uso:** Editar → Exportar e importar tarjeta. Recarga la interfaz después de descargar desde HACS. Las tarjetas existentes no requieren migración.


# VE Builder Card 1.5.0-beta.1

## English

- Export a whole card as a JSON backup, including its configured sections, appearance, alert settings, pressure advice and custom text.
- Optionally remove entity assignments to share a reusable layout. Titles, notes and image URLs remain: review these before sharing. No vehicle readings or image files are exported.
- Import a JSON file or paste JSON. Review the card title, section/field counts and unavailable entities before applying anything.
- Choose **Add sections only** to keep the existing card settings, or **Replace this card** to import the complete configuration. Both support undo/redo; Home Assistant Save is still required.
- Imported items receive new identifiers. Unsupported formats, malformed structures and files over 512 KB are rejected without modifying the current card.
- All new controls, help and errors are translated into English, Spanish, Portuguese, French, German, Italian and Dutch.

**Try it:** Edit → Export and import card. Export a configured card, import it into a temporary card, review the preview and test Add, Replace and Undo. Local image paths and entities must exist in the target Home Assistant installation. Import does not create entities or run vehicle commands.

This prerelease is developed on the beta/1.5.0 branch; main and stable 1.4.1 remain available separately. Mobile and native file-picker review are still needed.

## Español

- Exporta una tarjeta completa como copia JSON, incluidos apartados, aspecto, avisos, consejos de presión y textos personalizados.
- Permite quitar las asignaciones de entidades para compartir un diseño reutilizable. Se conservan títulos, notas y URL de imágenes: revísalos antes de compartir. No exporta lecturas del coche ni archivos de imagen.
- Importa un archivo JSON o pega el texto. Revisa el título, número de apartados y campos, y entidades no disponibles antes de aplicar cambios.
- Elige **Añadir solo los apartados** para conservar los ajustes actuales o **Reemplazar esta tarjeta** para importar toda la configuración. Ambas opciones admiten deshacer y rehacer; sigue siendo necesario Guardar en Home Assistant.
- Los elementos importados reciben identificadores nuevos. Rechaza formatos incompatibles, estructuras inválidas y archivos de más de 512 KB sin modificar la tarjeta actual.
- Controles, ayudas y errores nuevos en inglés, español, portugués, francés, alemán, italiano y neerlandés.

**Prueba:** Editar → Exportar e importar tarjeta. Exporta una tarjeta configurada, impórtala en una temporal, revisa la vista previa y prueba Añadir, Reemplazar y Deshacer. Las imágenes locales y entidades deben existir en la instalación de destino. La importación no crea entidades ni envía órdenes al vehículo.

Esta beta se desarrolla en la rama beta/1.5.0; main y la estable 1.4.1 siguen disponibles por separado. Queda pendiente la revisión móvil y del selector nativo de archivos.


# VE Builder Card 1.4.1

## English

Maintenance release preparing submission to the default HACS catalogue.

- Added the official HACS validation workflow for pushes, pull requests, releases and a daily scheduled check, without ignored checks.
- Added repository topics to improve discoverability and satisfy HACS repository validation.
- Preserves the features and configuration of 1.4.0; no migration is required.

Validation: 58 automated tests pass. Official HACS validation passed without ignored checks before publication.

Installation remains available as a HACS custom repository. Inclusion in the default catalogue requires a separate review by the HACS maintainers.

## Español

Versión de mantenimiento para preparar la solicitud al catálogo general de HACS.

- Añadida la validación oficial de HACS en cambios, pull requests, versiones y una comprobación diaria, sin comprobaciones ignoradas.
- Añadidos temas de búsqueda al repositorio para facilitar su descubrimiento y cumplir la validación de HACS.
- Conserva las funciones y configuración de 1.4.0; no requiere migración.

Validación: 58 pruebas automáticas correctas. La validación oficial de HACS ha pasado sin comprobaciones ignoradas antes de la publicación.

La instalación sigue disponible como repositorio personalizado de HACS. La inclusión en el catálogo general requiere la revisión independiente de los mantenedores de HACS.


# VE Builder Card 1.4.0

## Español

Esta versión estable reúne las mejoras validadas durante las betas 1.4.0 y conserva las configuraciones existentes.

- **Siete idiomas**: inglés, español, portugués, francés, alemán, italiano y neerlandés. Un desplegable compacto permite elegir idioma o seguir Home Assistant automáticamente. Se traducen el editor, sus menús, opciones, botones, ayudas y avisos, además de la tarjeta. Los títulos, nombres y notas personalizados se conservan.
- **Resumen de avisos opcional**: valores y presiones en aviso o crítico, aperturas confirmadas y lecturas antiguas. Distingue niveles de gravedad, permite elegir categorías y abre los detalles de la entidad sin enviar órdenes ni notificaciones.
- **Consejos y perfiles de presión**: referencias en frío para carga normal o plena carga, configuradas según la etiqueta del vehículo. El perfil cambia la referencia, no los umbrales de color.
- **Temperatura según ubicación**: sensor exterior de casa cuando el vehículo está en casa y sensor exterior del vehículo cuando está fuera, o un sensor fijo. Admite °C/°F y antigüedad máxima configurable. Indica datos desconocidos o no válidos sin recurrir al sensor de otra ubicación.
- **Consejos compactos**: perfil y temperatura visibles; origen del sensor y explicaciones en Más información. No cambia presiones por la estación ni presupone neumáticos fríos. Puede indicar circulación reciente con un sensor de fin de trayecto.
- **Fechas más claras**: la actualización general del vehículo se distingue del último cambio de cada neumático.
- **Copiar apartados entre tarjetas**: conserva entidades y estilo en una copia independiente, con identificadores nuevos y compatibilidad con deshacer y rehacer. La copia temporal se borra al recargar la página.
- **Documentación renovada**: capturas reales del panel y mapa del vehículo, instrucciones completas en español e inglés y descripción actualizada de los bloques.

**Validación:** 58 pruebas automáticas correctas; beta instalada y validada por el mantenedor. Las traducciones nuevas admiten mejoras de hablantes nativos.

**Actualizar:** descarga 1.4.0 desde HACS y recarga la interfaz de Home Assistant. La publicación no modifica tus entidades ni la configuración de tus tarjetas. Los consejos no sustituyen las presiones indicadas en la etiqueta del vehículo.

## English

This stable release brings together the improvements validated during the 1.4.0 betas and preserves existing configurations.

- **Seven languages**: English, Spanish, Portuguese, French, German, Italian and Dutch. A compact dropdown selects a language or follows Home Assistant automatically. Translates the editor, menus, options, buttons, help and alerts, as well as the card. Custom titles, names and notes are preserved.
- **Optional alert summary**: warning and critical values and tyre pressures, confirmed openings and old readings. Separates severity levels, supports category selection and opens entity details without vehicle commands or notifications.
- **Pressure advice and load profiles**: cold references for normal and full load, entered from the vehicle label. Profiles change references, not colour thresholds.
- **Location-based temperature**: home outside sensor while at home and vehicle outside sensor while away, or a fixed sensor. Supports °C/°F and a configurable maximum age. Unknown or invalid data remains explicit without substituting a sensor from another location.
- **Compact advice**: visible profile and temperature, with source and explanations under More information. Seasons do not change pressure targets and cold tyres are never assumed. An optional trip-end sensor can indicate recent driving.
- **Clearer timestamps**: distinguishes the overall vehicle update from each tyre’s last state change.
- **Copy sections between cards**: preserves entities and appearance in an independent copy with new identifiers and undo/redo support. The temporary copy clears on page reload.
- **Updated documentation**: real dashboard and vehicle-map screenshots, complete Spanish and English instructions and updated block descriptions.

**Validation:** 58 automated tests pass; the installed beta was validated by the maintainer. Native-speaker improvements to the new translations are welcome.

**Update:** download 1.4.0 in HACS and reload the Home Assistant frontend. Publishing does not change your entities or card configuration. Advice does not replace the pressures on the vehicle label.


# 1.4.0-beta.9

## Español

- Selector de idioma desplegable, más compacto y cómodo en móvil.
- Francés, portugués, alemán, italiano y neerlandés para el editor y los textos de la tarjeta, además de español e inglés.
- Detección automática del idioma de Home Assistant, incluidos códigos regionales; los idiomas no compatibles usan inglés.
- Números y fechas adaptados al idioma elegido. Los nombres, títulos y notas personalizados se conservan.
- Pruebas de cobertura del catálogo, selección regional y formato numérico.

## English

- Compact language dropdown for a more comfortable mobile editor.
- French, Portuguese, German, Italian and Dutch for the editor and card interface, alongside Spanish and English.
- Automatic Home Assistant language detection, including regional codes; unsupported languages fall back to English.
- Locale-aware numbers and dates. Custom names, titles and notes are preserved.
- Tests for catalogue coverage, regional selection and number formatting.

Prerelease: French, Portuguese, German, Italian and Dutch translations still need native-speaker and visual review.
Versión beta: las traducciones francesa, portuguesa, alemana, italiana y neerlandesa requieren revisión visual y de hablantes nativos.

# 1.4.0-beta.8 — Copiar apartados / Copy sections

## Español

- Copiar apartado conserva nombres, entidades y estilo en una copia temporal de esta página.
- En otra tarjeta: Editar → Reutilizar apartados → Pegar apartado. Añade al final, abre el nuevo apartado y permite deshacer/rehacer antes de Guardar.
- Genera identificadores nuevos para el apartado, campos, precios y grupos. Las copias son independientes.
- Borrar copia temporal elimina solo la copia temporal; recargar la página también la borra. No utiliza el portapapeles del sistema ni guarda datos nuevos en el navegador.
- 56 pruebas automáticas superadas; pendiente de validación visual.

## English

- Copy section preserves names, entities and appearance in a temporary copy for this page.
- In another card: Edit → Reuse sections → Paste section. Appends and opens the new section, with undo/redo before Save.
- Generates new IDs for the section, fields, prices and groups. Copies remain independent.
- Clear temporary copy removes only the temporary copy; reloading also clears it. Does not use the system clipboard or persist new browser data.
- 56 automated tests pass; visual validation pending.

---

# 1.4.0-beta.7 — Antigüedad de temperatura / Temperature age

## Español

- La antigüedad máxima de la temperatura exterior es configurable en minutos (30 por defecto).
- Usa last_reported cuando está disponible; en su ausencia utiliza last_updated. Una temperatura estable puede mantener una fecha de cambio antigua.
- Mantiene la exclusión de lecturas desconocidas, no disponibles, antiguas o demasiado futuras, y la selección por ubicación.
- 55 pruebas automáticas superadas; pendiente de comprobación visual.

## English

- Outside temperature maximum age is configurable in minutes (default 30).
- Uses last_reported when available, otherwise last_updated. A stable temperature may retain an older change timestamp.
- Still rejects unknown, unavailable, old or excessively future readings and preserves location-based selection.
- 55 automated tests pass; visual validation pending.

---

# 1.4.0-beta.6 — Temperatura según ubicación / Location-based temperature

## Español

- Nuevo origen opcional «Según la ubicación» en los consejos de presión.
- Selecciona la entidad de ubicación, el estado que significa en casa, el sensor exterior de casa y el del vehículo para cuando esté fuera.
- En casa usa exclusivamente el sensor de casa; fuera usa exclusivamente el del vehículo. No reutiliza temperaturas de otra ubicación ante lecturas no disponibles.
- Con ubicación desconocida no elige temperatura. Muestra el contexto en casa/fuera y el origen en Más información.
- Conserva el modo sensor fijo y las configuraciones existentes. Sin cambios en presiones, colores ni controles.
- 54 pruebas automáticas superadas; pendiente de validación visual y cambio real de ubicación.

## English

- Optional «Based on location» temperature source in pressure advice.
- Configure the location entity, state meaning home, home outside sensor and vehicle outside sensor for away use.
- At home uses only the home sensor; away uses only the vehicle sensor. No fallback to a different location when readings are unavailable.
- Unknown location selects no temperature. Shows home/away context and source under More information.
- Preserves fixed sensor mode and existing configurations. No changes to pressure references, colours or controls.
- 54 automated tests pass; visual validation and a real location transition remain pending.

---

# 1.4.0-beta.5 — Consejos compactos / Compact advice

## Español

- El cuadro de presión presenta perfil y temperatura exterior en una cabecera compacta que se adapta al ancho disponible.
- La explicación y el origen de la temperatura quedan dentro de «Más información», cerrado inicialmente. Conserva el estado desplegado al actualizar las lecturas.
- Los avisos distinguen gravedad: por ejemplo, «2 críticos · 2 en aviso». El detalle sigue mostrando las entidades afectadas, con los críticos primero.
- La advertencia de referencias de plena carga incompletas permanece visible.
- 50 pruebas automáticas superadas; pendiente de validación visual.

## English

- Pressure advice shows load profile and outside temperature in a compact header that wraps to available width.
- Explanation and temperature source move into «More information», initially collapsed. Expanded state is preserved when readings update.
- Summary distinguishes severity, for example «2 critical · 2 warnings». Details retain affected entities, with critical items first.
- Missing full load reference warnings remain visible.
- 50 automated tests pass; visual validation pending.

---

# 1.4.0-beta.4 — Fechas claras / Clear timestamps

## Español

- El mapa muestra «Última actualización del vehículo» para la fecha general procedente del sensor configurado.
- Las fechas individuales de las ruedas se identifican como «Último cambio»: corresponden a last_updated de Home Assistant, no necesariamente a la última recepción de telemetría.
- Una presión sin cambios puede conservar una fecha anterior aunque la integración siga recibiendo datos. La tarjeta no afirma que cada sensor se haya leído en la fecha general.
- Conserva la distinción «Cambio más antiguo» cuando no se configura sensor de fecha.
- 49 pruebas automáticas superadas; pendiente de comprobación visual.

## English

- The vehicle diagram labels the configured general timestamp as «Last vehicle update».
- Individual tyre timestamps are labelled «Last change»: they reflect Home Assistant last_updated rather than necessarily the latest telemetry reception.
- Unchanged pressure may retain an older timestamp while the integration continues receiving data. The card does not claim every sensor was read at the general timestamp.
- Preserves «Oldest state change» when no timestamp sensor is configured.
- 49 automated tests pass; visual validation pending.

---

# 1.4.0-beta.3 — Contexto de temperatura / Temperature context

## Español

- Sustituye «Condición térmica desconocida» por «No se puede determinar si los neumáticos están fríos o calientes».
- Muestra la temperatura exterior utilizada y el nombre del sensor en el cuadro de consejos.
- Convierte Fahrenheit a Celsius para esta referencia. Si falta una lectura válida reciente, lo indica expresamente sin mostrar un valor antiguo como actual.
- Conserva perfiles, presiones de referencia, umbrales y resumen de avisos de las betas anteriores.
- 48 pruebas automáticas superadas; pendiente de validación visual.

## English

- Replaces the ambiguous thermal-condition message with «Cannot determine whether the tyres are cold or hot».
- Shows the outside temperature used and sensor name in the advice panel.
- Converts Fahrenheit to Celsius for this reference. Missing valid recent readings are explicitly identified without presenting old values as current.
- Preserves previous beta load profiles, reference pressures, thresholds and alert summary.
- 48 automated tests pass; visual validation pending.

---

# 1.4.0-beta.2 — Consejos de presión / Pressure advice

## Español

- Consejos opcionales en el mapa del vehículo, con referencia en frío y recordatorio de no desinflar neumáticos calientes.
- Perfiles de carga normal y plena carga con referencias por eje. Introduce exclusivamente los valores de la etiqueta del vehículo; no se inventan presiones ni se cambian por la estación del año.
- El perfil cambia la referencia visible; los umbrales de color y aviso se configuran por separado.
- Sensor opcional de temperatura exterior: admite °C y °F, rechaza lecturas de más de 30 minutos o demasiado futuras y muestra un consejo con 30 °C o más. No estima la temperatura del neumático.
- Sensor opcional con la fecha de fin del último trayecto: indica circulación reciente durante 2 horas. Sin evidencia suficiente muestra condición térmica desconocida, sin afirmar que las ruedas están frías.
- Actualización cada minuto sin reconstruir la tarjeta, suspendida con la página oculta.
- Disponible en Editar → Mapa del vehículo → Consejos y perfiles de presión. Desactivado por defecto.
- Incluye el resumen de avisos de beta.1. 47 pruebas automáticas superadas; pendiente de validación visual.

## English

- Optional vehicle diagram advice with cold pressure references and a reminder not to deflate hot tyres.
- Normal and full load profiles with per-axle references. Enter only vehicle label values; no invented pressures or seasonal automatic changes.
- The profile changes the displayed reference; colour and alert thresholds remain separately configurable.
- Optional outside temperature sensor: supports °C and °F, rejects readings older than 30 minutes or excessively future dates, and shows advice at 30 °C or above. Does not estimate tyre temperature.
- Optional last trip end timestamp sensor: indicates recent driving for 2 hours. Without sufficient evidence, shows unknown thermal condition rather than claiming cold tyres.
- Minute-based updates without rebuilding the card, paused while the page is hidden.
- Available in Edit → Vehicle diagram → Pressure advice and load profiles. Disabled by default.
- Includes the beta.1 alert summary. 47 automated tests pass; visual validation pending.

---

# 1.4.0-beta.1 — Resumen de avisos / Alert summary

## Español

- Resumen opcional y desplegable bajo el título, visible solo cuando hay avisos en la propia tarjeta.
- Reúne valores y presiones en aviso o crítico, aperturas confirmadas y lecturas antiguas. Utiliza las entidades y umbrales ya configurados, incluidos los límites por eje.
- Permite activar o excluir cada categoría desde Editar → Resumen de avisos. Desactivado por defecto.
- Prioriza los avisos críticos, evita duplicados y conserva el desplegable abierto al actualizar las lecturas.
- Pulsar un aviso abre los detalles de la entidad. No ejecuta órdenes ni envía notificaciones.
- Mantiene las actualizaciones de antigüedad cada minuto sin reconstruir la tarjeta.
- 43 pruebas automáticas superadas; beta pendiente de comprobación visual en móvil y escritorio.

## English

- Optional expandable summary below the title, shown only when this card has alerts.
- Collects warning or critical values and tyre pressures, confirmed openings and old readings. Uses existing entities and thresholds, including axle-specific pressure limits.
- Enable or exclude each category in Edit → Alert summary. Disabled by default.
- Prioritises critical alerts, avoids duplicates and preserves the expanded state when readings update.
- Tap an alert to open entity details. Does not run commands or send notifications.
- Keeps minute-based age updates without rebuilding the card.
- 43 automated tests pass; beta awaiting visual checks on mobile and desktop.

---

# 1.3.0 — Antigüedad de lecturas / Reading age

## Español

- Nuevo indicador opcional de antigüedad por apartado, con límite configurable en minutos (60 por defecto).
- Permite elegir un sensor cuyo valor sea la fecha real de lectura. Acepta fechas ISO y marcas Unix en segundos o milisegundos.
- Muestra Última lectura y marca Datos antiguos al alcanzar el límite. Atenúa los valores informativos sin bloquear controles ni cambiar la lógica de carga.
- Sin sensor de fecha, muestra el cambio más antiguo de las entidades del apartado, identificado expresamente: un valor estable puede seguir siendo válido.
- Las fechas ausentes, inválidas o demasiado futuras se muestran como no disponibles.
- Actualiza el indicador cada minuto sin reconstruir la tarjeta; evita actualizaciones de tiempo con la página oculta y limpia el temporizador al retirar la tarjeta.
- Disponible en Editar → apartado → Antigüedad de las lecturas. Desactivado por defecto en configuraciones existentes.
- 38 pruebas automáticas superadas. Indicador visual confirmado en la instalación del mantenedor.
- Promoción de 1.3.0-beta.1 sin nuevos cambios funcionales.

## English

- New optional per-block reading age indicator with a configurable age limit in minutes (default 60).
- Select a sensor whose value is the actual reading timestamp. Supports ISO dates and Unix seconds or milliseconds.
- Show Last reading and flag Old data at the threshold. Dim informational values without blocking controls or changing charging logic.
- Without a timestamp sensor, explicitly show the oldest entity state change: an unchanged value can still be valid.
- Missing, invalid or excessively future dates are shown as unavailable.
- Update labels every minute without rebuilding the card; avoid time updates while hidden and clean up the timer when removed.
- Available in Edit → block → Reading age. Disabled by default for existing configurations.
- 38 automated tests pass. Indicator visually confirmed in the maintainer's installation.
- Promotes 1.3.0-beta.1 without additional functional changes.

# 1.3.0-beta.1 — Antigüedad de lecturas / Reading age

## Español

- Aviso opcional de antigüedad por apartado, con tiempo configurable y sensor de fecha de lectura.
- Muestra la última lectura y marca Datos antiguos al superar el límite; atenúa valores informativos sin bloquear acciones ni alterar el estado de carga.
- Sin sensor de fecha, usa el cambio más antiguo de las entidades y lo identifica expresamente. Un estado estable no demuestra que el vehículo haya dejado de informar.
- Fechas ausentes, inválidas o demasiado futuras se identifican como no disponibles. Acepta fechas ISO y marcas Unix en segundos o milisegundos.
- El texto se actualiza cada minuto sin reconstruir la tarjeta; pausa las actualizaciones de tiempo con la página oculta y limpia el temporizador al retirar la tarjeta.
- Configuración existente intacta: función desactivada por defecto. 38 pruebas superadas; revisión visual pendiente.

## English

- Optional per-block reading age with a configurable age limit and reading timestamp sensor.
- Display last reading age and flag Old data at the threshold; dim informational values without blocking actions or changing charging status.
- Without a timestamp sensor, report the oldest entity state change explicitly. An unchanged state does not prove that reporting stopped.
- Missing, invalid or excessively future dates are unavailable. Supports ISO dates and Unix seconds or milliseconds.
- Update labels every minute without rebuilding the card; pause time updates when hidden and clean up the timer when removed.
- Existing configurations remain unchanged: disabled by default. 38 tests pass; visual validation pending.

# 1.2.2 — Estado de carga fiable / Reliable charging status

## Español

- Si hay una entidad de potencia real configurada, una lectura positiva muestra **Cargando** y anima la manguera aunque el estado del vehículo llegue con retraso.
- Corrige el caso en el que el cargador ya suministra energía, pero el vehículo sigue informando Connected y la tarjeta muestra Conectado · Sin carga.
- Potencia cero mantiene la manguera visible y quieta cuando el conector está conectado.
- Una lectura de potencia no disponible se muestra como **Conectado · Sin datos de potencia**, sin animación, cuando el conector está conectado.
- Si no se configura una entidad de potencia, se conserva el estado de carga del vehículo como referencia.
- No requiere cambiar las entidades ni la configuración existente.
- 33 pruebas automáticas superadas. Funcionamiento de la beta confirmado por el mantenedor en Home Assistant.
- Promoción de 1.2.2-beta.1 sin nuevos cambios funcionales.

## English

- When a real charging power entity is configured, positive power shows **Charging** and animates the cable even if the vehicle state is delayed.
- Fix the case where the charger is already supplying energy but the vehicle still reports Connected and the card displays Connected · Not charging.
- Zero power keeps the cable visible and stationary while the connector is connected.
- Unavailable power is explicitly displayed as **Connected · Power unavailable**, without animation, while the connector is connected.
- Without a configured power entity, vehicle charging state remains the fallback.
- No entity or existing configuration changes are required.
- 33 automated tests pass. Beta operation confirmed by the maintainer in Home Assistant.
- Promotes 1.2.2-beta.1 without additional functional changes.

# 1.2.2-beta.1 — Estado de carga / Charging status

## Español

- Si hay una entidad de potencia real configurada, una lectura positiva muestra Cargando y anima la manguera aunque el estado del vehículo llegue con retraso.
- Potencia cero mantiene la manguera quieta. Una lectura no disponible se identifica como Sin datos de potencia, sin animación.
- Si no hay entidad de potencia configurada, se conserva el estado del vehículo como referencia.
- 33 pruebas superadas; pendiente comprobación visual en Home Assistant.

## English

- When a real charging power entity is configured, positive power shows Charging and animates the cable even if the vehicle status is delayed.
- Zero power keeps the cable still. Unavailable power is explicitly labelled Power unavailable, without animation.
- Without a configured power entity, vehicle charging state remains the fallback.
- 33 tests pass; visual verification in Home Assistant pending.

# 1.2.1 — Corrección de colores / Colour fix

## Español

- Corrige la unión de las hojas de estilo que impedía ver los colores por valor y omitía los estilos del mapa del vehículo.
- Restaura verde, ámbar y rojo para los valores configurados, junto con los estilos de los indicadores de apertura.
- Conserva las referencias de presión recomendada en frío, los umbrales por eje y todas las configuraciones existentes. No hace falta volver a configurarlas.
- Añade una prueba de regresión que comprueba que las seis hojas de estilo llegan a la tarjeta distribuida.
- 32 pruebas automáticas superadas. Corrección confirmada por el mantenedor tras probar la beta en Home Assistant.
- Promoción de `1.2.1-beta.1` sin nuevos cambios funcionales.

## English

- Fix stylesheet composition that prevented value-based colours from appearing and omitted vehicle map styles.
- Restore green, amber and red for configured values, together with opening indicator styles.
- Preserve recommended cold pressure references, per-axle thresholds and all existing configuration. No reconfiguration is needed.
- Add a regression test ensuring all six stylesheets reach the distributed card.
- 32 automated tests pass. Fix confirmed by the maintainer after testing the beta in Home Assistant.
- Promotes `1.2.1-beta.1` without additional functional changes.

# 1.2.1-beta.1 — Corrección de estilos / Stylesheet fix

## Español

- Corrige una regresión al unir los estilos: una expresión con comas conservaba solo la última hoja y omitía los colores por valor y los estilos del mapa del vehículo.
- Restaura la aplicación de verde, ámbar y rojo y los estilos de aperturas, manteniendo las referencias de presión recomendada.
- Conserva todos los umbrales y configuraciones guardadas; no requiere volver a configurar los campos.
- Añade una prueba de regresión que exige que las seis hojas de estilo estén presentes en la tarjeta distribuida.
- 32 pruebas superadas. Pendiente validación visual tras instalar esta beta.

## English

- Fix a stylesheet composition regression: a comma expression retained only the last stylesheet and omitted value colours and vehicle map styles.
- Restore green, amber and red value colours and opening indicator styles while preserving recommended pressure references.
- Keep saved thresholds and configuration; fields do not need to be configured again.
- Add a regression test requiring all six stylesheets in the distributed card.
- 32 tests pass. Visual validation is pending installation of this beta.

# 1.2.0 — Colores por valor y presiones recomendadas / Value colours and recommended pressures

## Español

### Novedades

- **Colores según el valor** para campos numéricos, barras de potencia, precios e importes, límites y presiones del mapa del vehículo. Es opcional: las configuraciones existentes conservan su estilo hasta activarlo.
- Selección de avisos por **valores bajos o altos**, con umbral de aviso en ámbar y crítico en rojo; los valores fuera de los avisos se muestran en verde. Los umbrales incluyen el valor indicado y tienen prioridad los críticos.
- **Umbrales de presión independientes por eje**: delantero y trasero. Si no hay configuración propia, el eje utiliza los colores comunes; una configuración propia desactivada deja ese eje sin colorear.
- **Presión recomendada en frío**, en pequeño bajo cada rueda, con valores editables para delante y detrás. Se guarda en bar y se convierte a la unidad mostrada: bar, kPa o psi. Vacío o 0 oculta la referencia.
- Sin datos válidos o con umbrales incoherentes se conserva el estilo habitual, sin mostrar un estado verde engañoso.
- Guías en español e inglés y lista de mejoras pendientes en `docs/ROADMAP.md`.

### Configuración

En Editar, abre un campo numérico y **Colores según el valor**. En el Mapa del vehículo encontrarás los colores comunes, los ajustes por eje y **Presiones recomendadas**. Utiliza las presiones en frío de la etiqueta de tu vehículo; los umbrales visuales no son tolerancias oficiales ni presiones de inflado. No se incluyen valores de un modelo concreto por defecto.

### Validación

- 31 pruebas automáticas superadas: límites inclusivos, prioridad del crítico, datos ausentes, umbrales inválidos, conversión de unidades, ajustes por eje y referencias recomendadas.
- Validación de la beta final confirmada por el mantenedor en su instalación.
- Promoción de `1.2.0-beta.3` sin nuevos cambios funcionales.

## English

### What's new

- Optional **Value-based colours** for numeric fields, power bars, reference prices and amounts, limits and vehicle map pressures. Existing configurations retain their style until colours are enabled.
- Choose **low or high values**, with amber warning and red critical thresholds; values outside warning ranges appear green. Thresholds are inclusive and critical takes priority.
- **Independent front and rear axle pressure thresholds**. An axle without an override uses shared colours; a disabled axle override leaves it uncoloured.
- Small **recommended cold pressure** references beneath each wheel, with editable front and rear values. References are stored in bar and converted to the display unit: bar, kPa or psi. Empty or 0 hides the reference.
- Missing readings and invalid threshold order preserve the original style instead of showing a misleading green state.
- Updated English and Spanish guides and a pending improvements list in `docs/ROADMAP.md`.

### Configuration

In Edit, open a numeric field and **Value-based colours**. The Vehicle map contains shared colours, axle overrides and **Recommended pressures**. Use the cold pressures from your vehicle label; visual thresholds are not official tolerances or inflation pressures. No model-specific values are supplied by default.

### Validation

- 31 automated tests pass: inclusive boundaries, critical priority, missing data, invalid thresholds, unit conversion, axle overrides and recommended references.
- Final beta validated by the maintainer in their installation.
- Promotes `1.2.0-beta.3` without additional functional changes.

# 1.2.0-beta.3

## Español

- Referencia pequeña de presión recomendada en frío bajo cada lectura del mapa del vehículo.
- Configuración independiente delante/detrás en Editar → Presiones recomendadas.
- Se guardan las referencias en bar y se convierten a la unidad mostrada. Sin valor configurado no se muestra referencia.
- 31 pruebas superadas; validación visual pendiente.

## English

- Small recommended cold pressure reference beneath each vehicle map reading.
- Independent front/rear values in Edit → Recommended pressures.
- Store reference pressures in bar and convert to display units. No configured value means no reference is shown.
- 31 tests pass; visual validation pending.

# 1.2.0-beta.2

## Español

- Umbrales de color independientes para los ejes delantero y trasero del mapa del vehículo.
- Si un eje no tiene configuración propia, utiliza los colores comunes. Una configuración propia desactivada deja ese eje sin colorear.
- Se comparan presiones convertidas a la unidad mostrada. Los umbrales visuales son configurables, no tolerancias oficiales ni presiones de inflado.
- 30 pruebas automáticas superadas; revisión visual pendiente.

## English

- Independent front and rear axle colour thresholds for the vehicle map.
- Axles without their own configuration use shared colours. A disabled axle override leaves that axle uncoloured.
- Compare pressures after conversion to display units. Visual thresholds are configurable, not official tolerances or inflation pressures.
- 30 automated tests pass; visual review pending.

# 1.2.0-beta.1

## Español

- Colores opcionales por valor para campos numéricos, barras de carga, gastos, límites y presiones del mapa del vehículo.
- Configura dirección (valores bajos o altos), umbral de aviso (ámbar) y crítico (rojo). Normal: verde.
- Umbrales inclusivos, calculados en la unidad mostrada; las presiones se comparan tras la conversión.
- Sin datos, colores desactivados o umbrales incoherentes se conserva el estilo habitual.
- No modifica configuraciones existentes. 29 pruebas superadas; revisión visual pendiente.

## English

- Optional value-based colours for numeric fields, charging bars, costs, limits and vehicle map pressures.
- Configure low/high direction, warning (amber) and critical (red) thresholds. Normal: green.
- Inclusive thresholds use displayed units; pressures are compared after conversion.
- Missing data, disabled colours or invalid thresholds preserve the original style.
- Existing configurations are unchanged. 29 tests pass; visual review pending.

# 1.1.1

## Español

- Mejora de rendimiento: evita reconstrucciones de la vista previa por cambios ajenos a la tarjeta y reduce el trabajo de actualización y validación del editor.
- Se mantienen las funciones de la beta 1.1.1-beta.1 sin nuevos cambios funcionales.
- 26 pruebas automáticas superadas. Mejora de fluidez confirmada por el mantenedor en móvil.

## English

- Performance improvements: avoid preview rebuilds for unrelated changes and reduce update and editor validation work.
- Promotes 1.1.1-beta.1 without additional functional changes.
- 26 automated tests pass. Improved responsiveness confirmed by the maintainer on mobile.

# 1.1.1-beta.1

## Español

- Evita reconstruir la vista de ejemplo cuando cambian entidades ajenas a la tarjeta.
- Compara referencias de los estados usados en lugar de serializar sus atributos completos.
- Evita buscar mapas y repetir validaciones del editor cuando no hay cambios relevantes.
- 26 pruebas automáticas superadas. Pendiente comprobar fluidez en un móvil real; versión preliminar.

## English

- Avoid rebuilding the sample preview when unrelated entities change.
- Compare relevant state references instead of serialising complete attributes.
- Avoid repeated map lookups and editor validation when relevant data is unchanged.
- 26 automated tests pass. Real mobile responsiveness remains to be checked; prerelease.

# 1.1.0

## Español

- Nuevo Asistente inicial en el editor visual: tipo de vehículo, dispositivo y apartados de carga, mapa del vehículo y ubicación.
- Sugerencias limitadas al dispositivo elegido y a entidades activas; las coincidencias ambiguas quedan sin asignar.
- Revisión y cambio de entidades antes de añadir los apartados. Se conserva la configuración existente y se puede deshacer.
- Respeta las unidades del sensor; ajusta la escala inicial de potencia para W o kW.
- Las sugerencias utilizan nombres en español o inglés y son orientativas. Las entidades no reconocidas se eligen manualmente.

## English

- New visual Setup assistant: vehicle type, device and charging, vehicle map and location sections.
- Suggestions are restricted to the selected device and enabled entities; ambiguous matches remain unassigned.
- Review and change entities before adding blocks. Existing configuration is preserved and the operation can be undone.
- Preserve sensor units and choose an initial power scale for W or kW.
- Suggestions use Spanish or English names and are advisory. Unrecognised entities can be selected manually.

# 1.0.3

## English

- Rewrite both guides to describe the current card, installation, templates and visual editor consistently.
- Document the Vehicle map: tyre pressures, gear, doors, bonnet and boot, with opening indicators shown only when confirmed open.
- Refresh the README logo URL to bypass previously cached failed image requests.
- Remove obsolete release numbers and contradictory validation statements.

## Español

- Revisión completa de ambas guías: tarjeta actual, instalación, plantillas y editor visual.
- Documentación del Mapa del vehículo: presiones, marcha, puertas, capó y maletero, con indicadores solo cuando se confirma la apertura.
- Nueva URL del logo del README para evitar reutilizar peticiones de imagen fallidas guardadas en caché.
- Eliminadas las versiones antiguas y las afirmaciones contradictorias sobre validación.

# Changelog / Historial

## 1.0.2

- Replace blank card-picker previews with a themed vehicle illustration and explicitly labelled sample readings. Hide the legacy prototype registration from the picker.
- Vista del selector con ilustración de vehículo y datos claramente marcados como ejemplo. Oculta la entrada del prototipo antiguo.

## 1.0.1

- Fix HACS logo rendering, expand vehicle-map description and update stable installation instructions.
- Corregido el logo en HACS, ampliada la descripción del mapa e instrucciones de instalación estable actualizadas.

## 1.0.0

- Stable release of the RC behaviour. 22 tests, stored configuration/entity validation and maintainer-confirmed mobile checks.
- Versión estable con el comportamiento de la candidata. 22 pruebas, validación de configuración/entidades y revisión móvil confirmada por el mantenedor.

## 1.0.0-rc.1

- First 1.0 release candidate; feature freeze. Bilingual release notes and automatic numbered prerelease publication. Manual acceptance checks remain pending.
- Primera candidata a 1.0; funciones congeladas. Notas bilingües y publicación automática de versiones numeradas. Comprobaciones manuales de aceptación pendientes.

## 0.1.0-beta.10

- Show vehicle body indicators only when open; remove the status boxes below the diagram.
- Indicadores de puertas, capó y maletero solo cuando están abiertos; eliminadas las cajas de estado bajo el dibujo.

## 0.1.0-beta.9

- Expand tyres into a vehicle map: four doors, bonnet, boot and gear. Configurable entities, labels and open/closed values; unknown states are never shown as closed. Existing tyre configurations remain supported.
- Neumáticos ampliado a mapa del vehículo: cuatro puertas, capó, maletero y marcha. Entidades, nombres y estados configurables; sin datos no equivale a cerrado. Compatibilidad con las configuraciones anteriores.

## 0.1.0-beta.8

- Add session-local undo/redo (50 edits) and an optional per-field device filter, without changing selected entities.
- Deshacer/rehacer durante la edición (50 cambios) y filtro opcional por dispositivo en cada campo, sin cambiar las entidades seleccionadas.

## 0.1.0-beta.7

- Drag fields, expense groups and blocks using visible handles and highlighted drop targets. Replace move buttons with Alt + arrow keyboard support.
- Arrastre de campos, grupos de gastos y bloques con asas visibles y destino resaltado. Sustituidos los botones Subir/Bajar por soporte de teclado Alt + flechas.

## 0.1.0-beta.6

- Add generic starter templates for electric vehicles, petrol/CNG, expenses and tyres. Configured blocks are preserved.
- Drag headings to reorder fields and blocks, with existing keyboard-friendly move buttons retained. Numeric precision moves to advanced options for information/power fields.
- Plantillas genéricas para eléctrico, gasolina/GNC, gastos y neumáticos; conservan los bloques configurados.
- Ordenación arrastrando títulos, manteniendo botones Subir/Bajar. Decimales en opciones avanzadas para información/potencia.

## 0.1.0-beta.5

- Restore charging panel layout: right-aligned current, surplus above the scale, compact units and separated energy/time rows.
- Recuperada la distribución del panel de carga: intensidad a la derecha, excedentes encima de la escala, unidades pequeñas y filas de energía/tiempo separadas.

## 0.1.0-beta.4

- Restore compact information pills, state-aware mode/action controls and a unified charging-power panel. All entities and labels remain editable.
- Recuperadas las etiquetas compactas, controles de modos/acciones con estado y un panel de potencia integrado. Entidades y nombres siguen siendo editables.

## 0.1.0-beta.3

- Fix compiled card rendering: preserve the escaping function reference. Add a runtime test of the distributed bundle.
- Corregido el renderizado de la tarjeta compilada: referencia correcta a la función de escape. Añadida una prueba de ejecución del archivo distribuido.

## 0.1.0-beta.2

English:
- Add project logo and English/Spanish documentation.
- Add automatic interface language and explicit English/Spanish selection.
- Localise built-in labels and numeric formatting while preserving custom text.
- Add language tests.

Español:
- Logo del proyecto y documentación en inglés y español.
- Idioma automático de interfaz y selección explícita inglés/español.
- Etiquetas y formato numérico traducidos conservando el texto personalizado.
- Pruebas de idiomas.

## 0.1.0-beta.1

Initial independent beta: configurable blocks, visual editor and HACS repository structure. Visual and clean-install validation pending.

Beta inicial independiente: bloques configurables, editor visual y estructura para HACS. Validación visual e instalación limpia pendientes.
