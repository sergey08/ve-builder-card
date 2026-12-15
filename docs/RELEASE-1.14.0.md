# **VE Builder Card 1.14.0 - Recent trips! ¡Viajes recientes!**

## English

### Recent trips in Statistics and collapsible sections

Statistics gains an optional **Recent trips** section, styled like Recent charges: each trip shows its start date and time, distance, moving time, maximum speed, initial → final battery percentage and estimated consumption in kWh/100 km. Trips are rebuilt from Home Assistant history (gear D/R → P segments, or odometer increments), brief stops up to 15 minutes are merged into one trip, and every figure appears only when its source entity is configured. Configure it in the visual editor (Statistics → Recent trips) or with `statistics.trips` in YAML, including how many trips to show and how many days back to look. Availability depends on your Recorder history retention.

**Recent charges** and **Recent trips** are now collapsible sections that remember their open or closed state across sensor updates, and **Parked consumption** is presented in the same boxed style, and amounts in the Costs and savings period table are smaller so they fit on one line.

## Español

### Viajes recientes en Estadísticas y apartados minimizables

Estadísticas incorpora un apartado opcional **Viajes recientes**, con el mismo estilo que Cargas recientes: cada viaje muestra fecha y hora de inicio, distancia, tiempo en movimiento, velocidad máxima, porcentaje de batería inicial → final y consumo estimado en kWh/100 km. Los viajes se reconstruyen desde el historial de Home Assistant (tramos de marcha D/R → P o incrementos del odómetro), las paradas breves de hasta 15 minutos se fusionan en un solo viaje y cada dato aparece solo si su entidad está configurada. Se configura en el editor visual (Estadísticas → Viajes recientes) o con `statistics.trips` en YAML, incluido cuántos viajes mostrar y cuántos días hacia atrás mirar. La disponibilidad depende de la retención del historial de Recorder.

**Cargas recientes** y **Viajes recientes** son ahora apartados minimizables que recuerdan su estado abierto o cerrado ante actualizaciones de sensores, y **Consumo en estacionamiento** se presenta en el mismo cuadro, y los importes de la tabla de periodos de Gastos y ahorro son más pequeños para entrar en una línea.
