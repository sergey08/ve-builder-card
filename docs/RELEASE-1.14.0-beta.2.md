# VE Builder Card 1.14.0-beta.2

## English

Statistics gains an optional **Recent trips** section with the same look as Recent charges: start date and time, distance, moving time, maximum speed, battery at start and end, and estimated consumption in kWh/100 km. Trips are rebuilt from Home Assistant history — gear D/R-to-P segments when a gear sensor is configured, otherwise odometer increments — so no trip entity is required. Configure it in the visual editor (Statistics → Recent trips) or with `statistics.trips` in YAML. The list depends on how much state history Recorder retains.

**Recent trips** and **Recent charges** are now collapsible like Parked consumption: closed by default showing the last trip or charge, keeping their open or closed state across sensor updates. Parked consumption now sits in a bordered box like Recent trips and Recent charges. Brief stops of up to 15 minutes no longer split a journey into fragments, empty fragments without distance or movement are omitted, and the trip consumption figure no longer wraps onto two lines.

## Español

Estadísticas incorpora un apartado opcional **Viajes recientes** con el mismo aspecto que Cargas recientes: fecha y hora de inicio, distancia, tiempo en movimiento, velocidad máxima, batería inicial y final y consumo estimado en kWh/100 km. Los viajes se reconstruyen del historial de Home Assistant —tramos de marcha D/R hasta P si configuras el sensor de marcha; si no, incrementos del odómetro—, así que no hace falta ninguna entidad de viaje. Se configura en el editor visual (Estadísticas → Viajes recientes) o con `statistics.trips` en YAML. La lista depende de cuánto historial conserve Recorder.

**Viajes recientes** y **Cargas recientes** ahora son desplegables como Consumo en estacionamiento: cerrados por defecto mostrando el último viaje o la última carga, conservando su estado abierto o cerrado ante actualizaciones de sensores. Consumo en estacionamiento va ahora en un cuadro con borde como Viajes recientes y Cargas recientes. Las paradas breves de hasta 15 minutos ya no parten un viaje en fragmentos, los fragmentos sin distancia ni movimiento se omiten y la cifra de consumo del viaje ya no se parte en dos líneas.
