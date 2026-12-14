# **VE Builder Card 1.12.0 - Parked consumption! ¡Consumo en estacionamiento!**

## English

### Parked consumption in Battery

Battery gains an optional collapsible **Parked consumption** section: estimated energy lost today (always visible when closed), yesterday's loss, time parked, initial/current/lost battery percentage, estimated phantom drain in watts, the equivalent 24-hour loss, vehicle wake-ups and a battery trend chart. Each figure appears only when its data is available, never as a fictitious zero, and the section keeps its open or closed state while Home Assistant updates the sensors.

It works with any brand or integration that exposes a parked-energy sensor. With XPengTK 0.7.13 or later, select its `parked_consumption` sensor and the card reuses the native `yesterday_kwh` and `soc_drop_percent_today` attributes instead of recalculating them. Configure it in the visual editor (Battery → Parked consumption) or with `battery.parked` in YAML, including chart visibility and the section position inside Battery (drag the six-dot handle, use Alt + arrow keys, or the position selector). Existing configurations are unchanged until the section is enabled.

<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/v1.12.0/assets/screenshots/parked-consumption-112-en.svg" alt="Parked consumption section in Home Assistant" width="420">

## Español

### Consumo en estacionamiento en Batería

Batería incorpora un apartado desplegable opcional **Consumo en estacionamiento**: energía estimada perdida hoy (siempre visible con el apartado cerrado), pérdida de ayer, tiempo estacionado, porcentaje de batería inicial, actual y perdido, consumo fantasma estimado en vatios, pérdida equivalente en 24 horas, despertares del vehículo y gráfico de evolución de la batería. Cada dato aparece solo si está disponible, nunca como un cero ficticio, y el apartado conserva su estado abierto o cerrado cuando Home Assistant actualiza los sensores.

Funciona con cualquier marca o integración que ofrezca un sensor de energía perdida en estacionamiento. Con XPengTK 0.7.13 o posterior, selecciona su sensor `parked_consumption` y la tarjeta reutiliza los atributos nativos `yesterday_kwh` y `soc_drop_percent_today` sin recalcularlos. Se configura en el editor visual (Batería → Consumo en estacionamiento) o con `battery.parked` en YAML, incluida la visibilidad del gráfico y la posición del apartado dentro de Batería (asa de seis puntos, Alt + flechas o selector de posición). Las configuraciones existentes no cambian hasta activar el apartado.

<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/v1.12.0/assets/screenshots/parked-consumption-112-es.svg" alt="Apartado Consumo en estacionamiento en Home Assistant" width="420">
