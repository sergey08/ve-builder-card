# **VE Builder Card 1.15.0 - Honest parked consumption! ¡Consumo en estacionamiento honesto!**

## English

### Driving warning and derived parked time

Parked consumption can now cross-check the odometer: configure `battery.parked.odometer_entity` (and optionally `shift_entity`) in the visual editor or YAML, and when the car has driven today the section warns that part of the estimated loss may be driving misattributed by the integration. The same history derives today's parked time when no parked-since or duration entity is configured, labelled as estimated, enabling the phantom drain in watts and the 24-hour equivalent without helper entities. Explicit parked-time sources always take priority, and existing configurations are unchanged until the new entities are set.

## Español

### Aviso de conducción y tiempo estacionado derivado

Consumo en estacionamiento puede ahora cruzar datos con el odómetro: configura `battery.parked.odometer_entity` (y opcionalmente `shift_entity`) en el editor visual o en YAML, y cuando el coche se haya movido hoy el apartado avisará de que parte de la pérdida estimada puede ser conducción mal atribuida por la integración. Ese mismo historial deriva el tiempo estacionado de hoy cuando no hay entidad de inicio o duración configurada, etiquetado como estimado, activando el consumo fantasma en vatios y el equivalente en 24 horas sin entidades ayudantes. Las fuentes explícitas de tiempo estacionado siempre tienen prioridad, y las configuraciones existentes no cambian hasta configurar las nuevas entidades.
