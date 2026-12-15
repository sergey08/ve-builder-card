# VE Builder Card 1.14.0-beta.1

## English

Statistics gains an optional **Recent trips** section with the same look as Recent charges: start date and time, distance, moving time, maximum speed, battery at start and end, and estimated consumption in kWh/100 km. Trips are rebuilt from Home Assistant history — gear D/R-to-P segments when a gear sensor is configured, otherwise odometer increments — so no trip entity is required. Configure it in the visual editor (Statistics → Recent trips) or with `statistics.trips` in YAML. The list depends on how much state history Recorder retains.

**Recent trips** and **Recent charges** are now collapsible like Parked consumption: closed by default showing the last trip or charge, keeping their open or closed state across sensor updates.

## Español

Estadísticas incorpora un apartado opcional **Viajes recientes** con el mismo aspecto que Cargas recientes: fecha y hora de inicio, distancia, tiempo en movimiento, velocidad máxima, batería inicial y final y consumo estimado en kWh/100 km. Los viajes se reconstruyen del historial de Home Assistant —tramos de marcha D/R hasta P si configuras el sensor de marcha; si no, incrementos del odómetro—, así que no hace falta ninguna entidad de viaje. Se configura en el editor visual (Estadísticas → Viajes recientes) o con `statistics.trips` en YAML. La lista depende de cuánto historial conserve Recorder.

**Viajes recientes** y **Cargas recientes** ahora son desplegables como Consumo en estacionamiento: cerrados por defecto mostrando el último viaje o la última carga, conservando su estado abierto o cerrado ante actualizaciones de sensores.
