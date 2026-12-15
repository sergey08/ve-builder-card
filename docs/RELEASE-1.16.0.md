# **VE Builder Card 1.16.0 - Trip summary and smarter editor! ¡Resumen de viajes y editor más listo!**

## English

### Trip summary in Statistics, editor search and detected entities

Recent trips gains a summary at the top of its section: total distance, number of trips, distance-weighted average consumption and longest trip over the last 7 days by default — configurable from 1 to 30 days with the new `summary_days` option or in the visual editor, and trimmed to the configured history when that is shorter — calculated over every trip in the period rather than only the visible ones. It uses the existing `statistics.trips` configuration, appears only when there are trips in the period, and each figure is omitted without its source. Hide it with the new `show_summary: false` option or in the visual editor.

The visual editor gains a search box that filters sections and fields by label, ignoring case and accents, without losing focus or your place; every editor section folds away and remembers its open or closed state during the editing session. Empty entity fields now show short **Detected:** suggestions matched from your Home Assistant entities — odometer, battery level and health, speed, gear, parked consumption, range, charging power and more — ranked with available entities first. Nothing is filled in until you tap a suggestion, and the saved configuration is unchanged.

## Español

### Resumen de viajes en Estadísticas, buscador del editor y entidades detectadas

Viajes recientes incorpora un resumen en la parte superior de su apartado: distancia total, número de viajes, consumo medio ponderado por distancia y viaje más largo de los últimos 7 días por defecto —configurable de 1 a 30 días con la nueva opción `summary_days` o en el editor visual, y recortado al historial configurado si este es más corto—, calculado sobre todos los viajes del periodo y no solo los visibles. Usa la configuración existente de `statistics.trips`, aparece solo si hay viajes en el periodo y cada dato se omite sin su fuente. Se oculta con la nueva opción `show_summary: false` o en el editor visual.

El editor visual incorpora un buscador que filtra apartados y campos por su etiqueta, sin distinguir mayúsculas ni acentos y sin perder el foco ni tu sitio; cada apartado del editor se puede plegar y recuerda si lo dejaste abierto o cerrado durante la sesión de edición. Los campos de entidad vacíos muestran ahora sugerencias cortas **Detectadas:** buscadas entre tus entidades de Home Assistant —odómetro, nivel y salud de batería, velocidad, marcha, consumo en estacionamiento, autonomía, potencia de carga y más—, con las entidades disponibles primero. Nada se rellena hasta que pulsas una sugerencia y la configuración guardada no cambia.
