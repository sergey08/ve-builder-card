<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/main/assets/logo.png?logo=1.0.3" alt="VE Builder Card" width="160">

# VE Builder Card

[English](https://github.com/sergey08/ve-builder-card/blob/main/README.md) · **Español**

[![Abrir en Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=sergey08&repository=ve-builder-card&category=plugin)

Crea tu propio panel del vehículo en Home Assistant. Combina información del coche, controles de carga, ubicación, gastos y un esquema del vehículo desde un editor visual. Utiliza las entidades que ofrecen tus integraciones; la tarjeta no requiere una cuenta del fabricante.

## Nueva tarjeta de Estadísticas en la 1.11.0

- **La nueva tarjeta de Estadísticas** se puede añadir por separado o combinar con otros apartados. Muestra distancia recorrida, energía cargada, carga solar y coste. Elige 7, 30 o 90 días completos, o un intervalo personalizado. **Incluir hoy** añade las lecturas disponibles del día en una barra parcial. El gráfico indica la cobertura y distingue los ceros registrados de los huecos.
- **Gastos y ahorro** reúne los periodos comunes en una tabla compacta. **Cargas recientes** agrupa cada sesión desde que se conecta la manguera hasta que se desconecta, incluidas las pausas. Muestra el coste de red en rojo y el ahorro solar en verde. Cada sesión puede llevar una pastilla **AC** o **DC** junto a la fecha: configura las entidades de potencia de carga y, si existe, de voltaje de carga en **Gastos y ahorro → Cargas recientes** (`recent_charges.power_entity` / `voltage_entity`). El voltaje manda cuando está (voltaje de red es AC; voltaje de batería por encima de 300 V es DC); si no, una potencia pico de 12 kW o más es DC, por encima del techo de 11 kW de los cargadores AC de a bordo, así que una sesión DC lenta bajo ese pico se lee como AC. Si el coche no reporta potencia ni voltaje durante una sesión larga enchufado, se usa la lectura más fuerte de las 12 horas anteriores a conectar; sin ninguna señal no se muestra pastilla. Puedes ver 5, 10 o 20 sesiones y filtrar por fecha de inicio. Pedir más sesiones también lee más atrás (10 días para 5, 31 para 10, 62 para 20), hasta donde alcance la retención de Recorder; si en el historial disponible hay menos sesiones de las pedidas, la tarjeta lo dice bajo la lista en vez de mostrar menos en silencio. Por defecto aparecen las últimas cinco. Una sesión enchufado que entregó menos de 0,05 kWh —por ejemplo, el coche esperando excedentes solares que no llegaron— se etiqueta **Sin carga · esperando excedentes** en vez de mostrar un ficticio 0,00 kWh con su coste, y el resumen de última carga apunta siempre a la última sesión que cargó de verdad. Activa **Ocultar sesiones sin carga** en **Gastos y ahorro → Cargas recientes** (`recent_charges.hide_no_charge_sessions: true`) para dejar esas sesiones fuera de la lista.

Para configurar **Estadísticas**, añade el apartado desde el editor visual y selecciona los sensores acumulados que quieras representar. El gráfico usa las estadísticas de Recorder de Home Assistant. Para mostrar **Cargas recientes**, configura el sensor binario del conector y los contadores de energía, coste y ahorro solar disponibles en **Gastos y ahorro**. La lista se basa en el historial que conserva Recorder.

### Viajes recientes

Estadísticas también puede listar los **Viajes recientes**: fecha y hora de inicio, distancia, tiempo en movimiento, velocidad máxima, batería inicial y final y consumo estimado en kWh/100 km. Los viajes se reconstruyen del historial de Home Assistant —tramos de marcha D/R hasta P si configuras el sensor de marcha; si no, incrementos del odómetro separados por huecos sin movimiento, con inicio y fin estimados desde la lectura de despertar y la última en movimiento cuando el sondeo es escaso— y las paradas breves de hasta 15 minutos se fusionan en un solo viaje, así que tu integración no necesita ofrecer entidades de viaje. Actívalo en el editor visual (Estadísticas → **Viajes recientes**) o en YAML:

```yaml
statistics:
  trips:
    enabled: true
    odometer_entity: sensor.odometro        # distancia (km o mi)
    soc_entity: sensor.nivel_bateria        # opcional, batería inicial/final
    speed_entity: sensor.velocidad          # opcional, tiempo en movimiento y velocidad máxima
    shift_entity: sensor.marcha             # opcional, segmentación D/R hasta P
    latitude_entity: sensor.latitud         # opcional, mapa de ruta (con longitud)
    longitude_entity: sensor.longitud       # opcional, mapa de ruta (con latitud)
    location_entity: device_tracker.coche   # opcional, alternativa para el mapa de ruta
    count: 5                                # viajes a mostrar (1-20)
    days: 10                                # días hacia atrás (1-30)
    usable_battery_kwh: 87.5                # opcional, activa la estimación de consumo
    show_summary: true                      # opcional, resumen de viajes (activado por defecto)
    summary_days: 7                         # opcional, periodo del resumen en días (1-30)
    show_day_picker: true                   # opcional, buscar un día (activado por defecto)
```

Cada dato aparece solo si su fuente está configurada. El consumo es una estimación según la caída de batería y la capacidad útil, así que es grueso en viajes cortos con lecturas de batería en porcentaje entero. La lista depende de cuánto historial conserve Recorder. En la parte superior del apartado, un resumen de los últimos `summary_days` días (7 por defecto, 1-30, o menos si `days` es menor) muestra la distancia total, el número de viajes, el consumo medio ponderado por distancia y el viaje más largo, calculado sobre todos los viajes del periodo y no solo los visibles; se oculta con `show_summary: false` o en el editor visual, donde también se configura el periodo del resumen.

Dentro del apartado, **Buscar un día** permite elegir un día natural (en la zona horaria de tu Home Assistant) en lugar de los últimos días configurados: la lista muestra entonces los viajes de ese día con su propio resumen —distancia total, número de viajes, consumo medio y viaje más largo— y **Ver ruta** sigue funcionando por viaje. **Últimos días** vuelve a la lista habitual. Un día ya cubierto por el historial cargado se filtra sin una nueva petición; un día más antiguo carga solo ese día bajo demanda y queda en caché, así que depende de cuánto historial conserve Recorder y los días sin viajes lo dicen discretamente. No se aceptan fechas futuras, el día elegido es solo estado de vista (nunca se guarda en la configuración) y el selector se puede ocultar con `show_day_picker: false` o en el editor visual.

Cada viaje puede ganar también un botón **Ver ruta** que dibuja su recorrido en un mapa: teselas de OpenTopoMap (datos © OpenStreetMap contributors, SRTM; estilo © OpenTopoMap, CC-BY-SA) con la ruta y marcadores de inicio y fin, ajustado al viaje. Configura para ello los sensores separados `latitude_entity` y `longitude_entity`: Recorder guarda su historial numérico y ambos historiales se emparejan por tiempo. Una `location_entity` —un `device_tracker` (o `person`) con atributos `latitude`/`longitude`— solo sirve como alternativa si Recorder guarda esos atributos, algo que no hacen todas las integraciones: XPengTK, por ejemplo, solo registra los cambios de estado home/not_home de su tracker, así que con XPengTK hay que usar sus sensores de latitud y longitud. Si están ambos, mandan los sensores. La ruta se reconstruye del historial de Home Assistant durante la ventana del viaje, solo cuando la abres, y depende de cuánto historial conserve Recorder y de cada cuánto informe de posición tu integración; los viajes con menos de dos posiciones distintas muestran un aviso discreto de sin datos. Privacidad: las teselas del mapa se piden a OpenTopoMap, que recibe la zona de la ruta que estás viendo (solo coordenadas de tesela, sin cuenta ni clave API); si una tesela no carga, se descarta y la ruta se sigue dibujando sobre fondo neutro. Al hacer clic en el mapa en línea se abre ampliado en una ventana con controles de zoom: botones +/−, rueda del ratón, pellizco y doble clic acercan alrededor del puntero, y arrastrando se desplaza el mapa; las teselas se recalculan para cada nivel de zoom (2–17) y la vista se conserva ante actualizaciones de sensores mientras la ventana está abierta. Se cierra con el botón de cerrar, Escape o un clic fuera. Las coordenadas nunca se guardan en la configuración de la tarjeta ni en las exportaciones.

<img src="assets/screenshots/recent-trips-117-es.svg" alt="Viajes recientes con resumen de viajes, Buscar un día y botones Ver ruta en Home Assistant" width="360">

<img src="assets/screenshots/trip-route-map-117-es.svg" alt="Mapa de ruta de un viaje ampliado con controles de zoom en Home Assistant" width="640">

**Viajes recientes** y **Cargas recientes** comparten el mismo aspecto y ambos son desplegables como Consumo en estacionamiento: cerrados por defecto mostrando el último viaje o la última carga, y conservan su estado abierto o cerrado ante actualizaciones de sensores.

<img src="assets/screenshots/statistics-111-es.webp" alt="Nueva tarjeta de Estadísticas en Home Assistant" width="420">

<img src="assets/screenshots/recent-charges-111-es.webp" alt="Cargas recientes con coste de red y ahorro solar por sesión" width="360">

## Novedades de la 1.10.1 · Mapa y climatización

El mapa utiliza una vista fotográfica. Muestra puertas, ventanillas, capó, maletero, presiones y marcha cuando se configuran sus entidades. Cada apertura se resalta por separado. El indicador de la toma de carga es informativo.

Desde el editor puedes configurar la temperatura del habitáculo, la calefacción, la refrigeración, el desempañado delantero y trasero, el volante calefactable y la calefacción o ventilación de los asientos. Los controles y niveles disponibles dependen de tus entidades de Home Assistant. **Apagar todo** desactiva los controles configurados del habitáculo.

## Cinco tarjetas, juntas o por separado

VE Builder Card ofrece cinco tipos de tarjeta:

| Tarjeta | Qué muestra |
| --- | --- |
| **Coche y acciones** | Imagen del coche, lecturas principales, botones de acción y ubicación GPS. |
| **Mapa del coche** | Esquema del vehículo con la presión de los neumáticos y las aperturas. |
| **Batería** | Nivel de carga, autonomía, potencia, precalentamiento, modos y límites de carga. |
| **Gastos y ahorro** | Fuentes de carga, gastos y ahorro. |
| **Estadísticas** | Histórico de distancia, energía cargada, carga solar y coste. |

En Home Assistant, ve a **Añadir tarjeta → VE Builder Card → Apartados de la tarjeta**. Para combinar apartados, marca dos o más y pulsa **Añadir apartados seleccionados** una vez. Para tener tarjetas separadas, añade una VE Builder Card nueva por cada una y marca un solo apartado. Puedes combinar ambos formatos en el mismo panel.

El editor de Batería tiene tres entradas independientes: **Batería**, **Modos de carga** y **Límites de carga**. La potencia y el precalentamiento se configuran en **Batería**. El Mapa del coche permite usar una regla común de caída de presión a partir de la referencia en frío de cada eje. Se admiten las configuraciones de tarjetas existentes.

### Batería compacta y fuentes de carga

El panel de **Fuentes de carga** admite potencia instantánea (W/kW) y energía diaria acumulada (kWh/Wh). En el editor visual, selecciona **Automático**, **Potencia (W)** o **Energía diaria (kWh)** y asigna las entidades solar, red y total (se admiten `sensor.*` e `input_number.*`).

En modo energía diaria, aparece el **total cargado encima de una barra completa** dividida por colores entre energía solar y red eléctrica. Debajo figura una leyenda con kWh y porcentajes. La energía de origen desconocido se deja sin rellenar; las pequeñas diferencias de redondeo se normalizan si todas las fuentes están disponibles. Se ha corregido el margen superior de 6 píxeles que dejaba una franja gris sobre los segmentos. El modo de potencia mantiene las barras animadas. No se modifican automáticamente las tarjetas existentes.

### Ejemplo de energía diaria para XPeng G6

```yaml
charging_sources:
  mode: energy
  solar_entity: sensor.xpeng_energia_carga_solar_diaria
  grid_entity: input_number.xpeng_energia_carga_red_diaria
  total_entity: sensor.energia_cargada_diaria
```

Aspecto visual confirmado por el usuario en Home Assistant con la beta.5 antes de liberar la versión estable.

### Batería

Las lecturas de Batería siguen el tema del panel y se muestran sin cajas grises. El chasis tiene fondo transparente y sigue disponible sin conexión.

Batería reduce ligeramente las cifras de autonomía y potencia, compacta el precalentamiento y coloca la intensidad, los excedentes, lo cargado hoy y el tiempo restante bajo los indicadores principales.

Batería ocupa menos espacio. Los objetivos y límites de carga usan cifras más pequeñas y las lecturas de potencia se agrupan en una cuadrícula compacta. La intensidad configurada se muestra sin botones de ajuste.

Batería muestra el menor límite porcentual configurado y su origen, con el tope de energía aparte. Una entidad de texto puede indicar el motivo de espera. El editor permite añadir, eliminar y ordenar modos y vincular sus entidades. La tarjeta independiente Batería omite el título superior.

Autonomía y potencia de carga se muestran sin decimales. Pulsa sobre la autonomía, la potencia o el chasis para abrir su entidad. La batería muestra bandas de luz en movimiento durante la carga y el bloque de potencia queda visible.

Los botones de precalentamiento ocupan todo el ancho, los modos de carga se muestran en dos columnas y el deslizador opcional **Máximo en el coche** permite ajustar el límite del vehículo dentro de su rango admitido.

La sección Batería muestra el porcentaje sobre un chasis 3D, junto con la autonomía, la potencia de carga y el estado del cable. Las secciones existentes tituladas «Modos de carga» se muestran como Batería y conservan sus entidades y acciones. Los bloques de selección genéricos mantienen su presentación. También puedes añadir un bloque Batería desde el editor visual.

En los ajustes de Batería puedes elegir los sensores manualmente o reutilizar las lecturas del bloque de inicio. Si hay un único bloque de potencia o de límites, la primera sección Batería muestra los límites y agrupa las lecturas adicionales en **Potencia de carga**. Si hay varios, selecciona uno de forma explícita o elige **Mantener separado**. Selecciona una entidad para mostrar la intensidad configurada.

Para XPengTK 0.6.49, activa **Mostrar precalentamiento** y selecciona el sensor de estado y la entidad objetivo del vehículo. Los servicios configurables son `xpeng.start_battery_preheating` y `xpeng.stop_battery_preheating` de forma predeterminada. Cada acción requiere confirmación. Los botones se desactivan si el estado es desconocido o no está disponible. Deja el precalentamiento desactivado si el vehículo no lo admite.

En el Marketplace, actualiza VE Builder Card a `v1.10.1` y recarga el panel. Si utilizas una beta, selecciona la versión estable en **Volver a descargar**.

#### Consumo en estacionamiento

Batería puede incluir un apartado desplegable **Consumo en estacionamiento** con la energía estimada perdida mientras el vehículo está estacionado. Cerrado muestra siempre la pérdida estimada de hoy; abierto añade la de ayer, el tiempo estacionado, el porcentaje de batería inicial, actual y perdido, el consumo fantasma estimado en vatios, la pérdida equivalente en 24 horas, los despertares del vehículo, salud de la batería y un histórico diario, cada dato solo si está disponible, nunca como un cero ficticio. El apartado conserva su estado abierto o cerrado cuando Home Assistant actualiza los sensores.

<img src="assets/screenshots/parked-consumption-113-es.svg" alt="Apartado Consumo en estacionamiento en Home Assistant" width="420">

Actívalo en el editor visual, en Batería → **Consumo en estacionamiento**, o en YAML. Funciona con cualquier marca o integración que ofrezca un sensor de energía perdida en estacionamiento (kWh; Wh y MWh se convierten). Las demás entidades son opcionales:

```yaml
battery:
  parked:
    enabled: true
    entity: sensor.consumo_estacionado        # energía estimada perdida hoy
    yesterday_entity: sensor.consumo_ayer     # opcional; o atributo yesterday_kwh
    soc_entity: sensor.nivel_bateria          # opcional; por defecto, el nivel de Batería
    initial_soc_entity: sensor.bateria_inicio # opcional
    parked_since_entity: sensor.estacionado_desde # opcional, fecha y hora
    parked_duration_entity: sensor.tiempo_estacionado # opcional; sin unidad = horas
    wakeups_entity: counter.despertares       # opcional, contador
    odometer_entity: sensor.odometro          # opcional; avisa si hoy se ha conducido
    shift_entity: sensor.marcha               # opcional; deriva el tiempo estacionado
    history_days: 7   # barras de histórico diario (0 = desactivado, máx. 30)
    position: bottom  # before_modes | before_limits | bottom
```

Con XPengTK 0.7.13 o posterior, selecciona su sensor `parked_consumption`: la tarjeta reutiliza sus atributos nativos `yesterday_kwh` y `soc_drop_percent_today` sin recalcularlos. XPengTK no ofrece un contador nativo de despertares, así que solo aparecen si configuras una entidad contador (o tu sensor expone un atributo `wake_count`). El consumo fantasma y el equivalente en 24 horas son estimaciones a partir de la pérdida de hoy y del tiempo estacionado, por lo que solo se muestran con al menos 15 minutos estacionado. Si configuras un odómetro o un sensor de marcha, el tiempo estacionado de hoy se deriva del historial de Home Assistant cuando no hay entidad de inicio o de duración (se muestra como estimado, excluyendo conducción y carga), y el apartado avisa cuando el odómetro ha avanzado hoy, porque algunas integraciones atribuyen mal la conducción al consumo en estacionamiento; el acumulado de hoy puede abarcar varias sesiones de estacionamiento y no toda la pérdida es consumo fantasma. Un histórico diario (7 días por defecto, `history_days` hasta 30, 0 para ocultarlo) muestra una barra por día desde las estadísticas a largo plazo y la media diaria de los días completos; hoy va atenuado como día parcial y los sensores sin estadísticas a largo plazo lo omiten. Arrastra el asa de seis puntos del apartado en el editor —o usa Alt + flechas, o el selector **Posición del apartado**— para situarlo antes de los modos de carga, antes de los límites o al final de Batería. Las configuraciones existentes no cambian hasta que activas el apartado.

## Instalar desde el Marketplace

VE Builder Card está en el catálogo predeterminado del Marketplace, integrado en Home Assistant desde la versión 2026.11.

1. Abre **Ajustes → Marketplace** y busca **VE Builder Card**, o usa el botón **Abrir en Marketplace** de arriba.
2. Abre la ficha de la tarjeta, pulsa **Instalar** y confirma.
3. Recarga el navegador, edita tu panel y elige **VE Builder Card** en el selector de tarjetas.

La vista previa usa valores de ejemplo. Selecciona tus entidades en el editor para ver datos reales. Si aparece una entrada duplicada de una copia local antigua, elimina el recurso de esa copia.

Si gestionas los recursos del panel en YAML, añade el módulo JavaScript que indica el cuadro de instalación del Marketplace.

Home Assistant 2026.11 migra automáticamente al Marketplace las instalaciones de esta tarjeta hechas con HACS.

## Idiomas disponibles

La tarjeta y el editor visual admiten **7 idiomas**:

| Idioma | Código |
| --- | --- |
| Inglés · English | `en` |
| Español | `es` |
| Portugués · Português | `pt` |
| Francés · Français | `fr` |
| Alemán · Deutsch | `de` |
| Italiano | `it` |
| Neerlandés · Nederlands | `nl` |

El idioma se elige por separado para cada tarjeta en el desplegable del editor visual. **Automático** sigue el idioma de Home Assistant. Los nombres estándar se traducen; los títulos, nombres y textos personalizados se conservan.

**Versión estable: 1.10.1.** [Cambios de esta versión](https://github.com/sergey08/ve-builder-card/releases/tag/v1.10.1).

## Nombres estándar e idioma de la tarjeta

Los nombres estándar guardados siguen ahora el idioma de la tarjeta en inglés, español, portugués, francés, alemán, italiano y neerlandés: títulos de bloques, modos de carga, acciones, límites, costes y periodos. Solo se reconocen coincidencias completas; se conservan los textos personalizados y los nombres propios de los sensores. Desactiva **Traducir nombres estándar** en el editor (`translate_standard_labels: false`) para mostrar literalmente el texto guardado. El idioma se configura por tarjeta; **Automático** sigue Home Assistant. No se reescribe la configuración existente.


## Versión OTA en la cabecera

En **Inicio con imagen**, selecciona opcionalmente el sensor de versión OTA (`ota_version_entity`) y el sensor de estado de actualización (`ota_status_entity`). La tarjeta lee el atributo `current_version` (o un estado válido), muestra el nombre del sistema y su versión a la derecha del título y añade una exclamación ámbar solo cuando hay una actualización pendiente. Si dejas vacío el sensor de versión, no se muestra nada. Ejemplo para XPeng Toolkit: `sensor.ota_update_xpeng_135818` y `sensor.ota_status_xpeng_135818`.

## Capturas — VE Builder Card

Estas imágenes corresponden a una configuración real del XPeng G6 en Home Assistant. Los valores y las acciones disponibles dependen de las integraciones instaladas por cada usuario.

| Vista general | Editor visual |
|:--:|:--:|
| <img src="assets/screenshots/vehicle-overview-2026.png" alt="XPeng G6 con batería, autonomía, imagen y acciones" width="300"> | <img src="assets/screenshots/visual-editor-2026.png" alt="Editor visual con configuración, visibilidad, diseño y vista previa" width="480"> |
| Batería, autonomía, imagen del coche y controles | Configuración de campos y bloques con vista previa, sin escribir YAML |

| Gastos y ahorro | Batería |
|:--:|:--:|
| <img src="assets/screenshots/costs-savings-2026.png" alt="Fuentes de carga solar y red, costes y ahorros" width="300"> | <img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/main/assets/screenshots/battery-2026.png" alt="Tarjeta Batería con nivel de carga, precalentamiento, modos y límites" width="300"> |
| Barra de energía solar/red, total diario y ahorros | Nivel de batería, precalentamiento, modos y límites de carga |

**Estado del vehículo**

<img src="assets/screenshots/vehicle-status-110-es.webp" alt="Mapa del vehículo con presiones y controles de climatización" width="300">

Presiones de las cuatro ruedas, marcha y consejos según las condiciones.

## Diseña tu tarjeta

Abre el selector de un campo para elegir una entidad compatible. Inicio con imagen muestra una ilustración por defecto hasta que elijas otra imagen.

Pon un título, añade apartados y elige las entidades. Cambia los nombres de apartados y campos, añade o elimina elementos y arrastra campos o apartados para ordenarlos. El editor permite elegir tamaño, anchura, iconos, unidades, decimales y presentación como información, botones o barras. Puedes deshacer y rehacer durante la sesión de edición.

El editor tiene un buscador arriba que filtra apartados y campos por su etiqueta, sin distinguir mayúsculas ni acentos, y cada apartado se puede plegar y recuerda si lo dejaste abierto o cerrado mientras editas, muy útil en el móvil. Los campos de entidad vacíos muestran además sugerencias cortas **Detectadas:** buscadas entre tus entidades de Home Assistant (odómetro, nivel y salud de batería, velocidad, marcha, consumo en estacionamiento y más); nada se rellena hasta que pulsas una, y la configuración guardada es la misma que eligiéndola a mano.

Empieza con una plantilla de vehículo eléctrico, vehículo de combustión, gastos o mapa del vehículo. Las plantillas no traen sensores preasignados. Cada tarjeta tiene su propia configuración. El filtro opcional por dispositivo facilita encontrar entidades sin cambiar su dispositivo asignado.

| Apartado | Qué puedes configurar |
| --- | --- |
| Inicio | Imagen del vehículo, campos compactos, conector, estado de carga y potencia real de carga |
| Información | Valores, botones y barras de progreso con tamaño, anchura y aspecto configurables |
| Carga | Campos numéricos y barra de potencia con escala propia |
| Modos de carga | Controles switch e input_boolean |
| Límites | Deslizadores input_number con el mínimo, máximo y paso del ayudante |
| Acciones | Interruptores, cerraduras y botones con acciones al pulsar |
| Mapa de ubicación | Mapa nativo de Home Assistant con entidades person o device_tracker, zoom e historial |
| Gastos y ahorro | Precios de referencia de electricidad y combustible, grupos de importes, unidades, decimales y comentarios |
| Mapa del vehículo | Presión de los cuatro neumáticos, marcha, cuatro puertas, capó y maletero sobre el esquema del coche; unidades de presión, fechas y comentarios |

### Consejos de presión y carga

Puedes seleccionar **Origen de la temperatura → Según la ubicación**. Configura la entidad de ubicación, su estado en casa (por defecto `home`), el sensor exterior de casa y el del vehículo para fuera. No utiliza temperatura de casa fuera de ella. Si la ubicación es desconocida o el sensor seleccionado no tiene lectura reciente válida, lo indica sin sustituirlo por el de otra ubicación. El modo sensor fijo sigue disponible.

El perfil y la temperatura se presentan de forma compacta; el origen del sensor y los consejos están en **Más información**. El resumen distingue avisos críticos y avisos de advertencia.

El cuadro de consejos muestra la temperatura exterior utilizada y el nombre del sensor; indica expresamente si falta una lectura válida reciente.

En **Editar → Mapa del vehículo → Consejos y perfiles de presión**, activa los consejos y elige carga normal o plena carga. Introduce las referencias por eje de la etiqueta del vehículo: el perfil no modifica los umbrales de aviso. Puedes seleccionar temperatura exterior (°C/°F, antigüedad máxima configurable: 30 minutos por defecto) y un sensor cuyo valor sea la fecha de fin del último trayecto (ISO/Unix). Se indica circulación reciente durante 2 horas y se muestra un consejo con 30 °C o más. Si falta contexto, se muestra condición térmica desconocida. No cambia presiones por ser verano ni confirma que las ruedas estén frías. [Consejos de Michelin](https://www.michelin.es/auto/consejos/presion-de-los-neumaticos/inflar-neumaticos).

### Resumen de avisos

Activa **Editar → Resumen de avisos** para mostrar una lista compacta y desplegable de valores y presiones en aviso o crítico, aperturas confirmadas y lecturas antiguas. Puedes desactivar cada categoría. Utiliza las entidades y umbrales de esta tarjeta, incluidos los límites de presión por eje y los ajustes de antigüedad activados. Desaparece cuando no hay avisos. Pulsa un elemento para ver sus detalles; no envía órdenes al vehículo ni notificaciones.

### Mapa del vehículo

Asigna cada sensor de presión y elige bar, kPa o psi. Opcionalmente, añade la marcha y los sensores de apertura de las cuatro puertas, el capó y el maletero. Configura los valores que significan abierto y cerrado en tu integración. Los indicadores de apertura aparecen solo cuando el sensor configurado confirma que esa parte está abierta; los estados cerrado, desconocido o no disponible no muestran un indicador de apertura. El esquema muestra información; no acciona puertas ni cerraduras.

### Visualización de la carga

La manguera permanece visible y quieta cuando el coche está conectado sin recibir energía. Configura **Potencia real de carga** para distinguir la carga de la espera: si hay una entidad de potencia, su lectura positiva determina la carga y la animación, aunque el estado del vehículo llegue con retraso. Con potencia cero queda en espera y se indica expresamente si la potencia no está disponible. Sin entidad de potencia, sigue el estado de carga. Se respeta la preferencia de movimiento reducido.

### Lluvia sobre el vehículo

En **Editar → Inicio → Lluvia sobre el vehículo**, activa la capa y selecciona una entidad meteorológica, sensor binario de lluvia o sensor de precipitación actual. Elige intensidad decorativa ligera, normal o intensa y animación. Sin datos recientes de lluvia no hay efecto (antigüedad máxima de 180 minutos por defecto). La preferencia de movimiento reducido deja el efecto estático.

Si usas un sensor de casa, puedes restringirlo a cuando el coche esté en casa. **Coche bajo techo** o un sensor de cobertura oculta la lluvia en el garaje. La **Vista previa de lluvia (datos de ejemplo)** permite probar el aspecto; lleva etiqueta e ignora sensores, ubicación y techo, por lo que debe desactivarse después. No trae entidades preasignadas. Se usan condiciones actuales según [Home Assistant](https://www.home-assistant.io/integrations/weather/), no previsiones ni lluvia acumulada.

### Estados bajo el vehículo

En **Editar → Inicio → Estados bajo el vehículo**, añade indicadores de cerradura, puertas o ventanillas. Selecciona cada entidad y personaliza opcionalmente nombre, icono, valores normal/de aviso y textos. Arrastra para ordenar o elimina los que no necesites. Estados normales discretos; aperturas y desbloqueado en ámbar. Lecturas desconocidas muestran Sin datos. Al pulsar solo abre detalles, nunca acciona cerraduras ni ventanas.

Valores por defecto según entidad: locked/unlocked para lock, closed/open para cover y off/on para sensores binarios. Si usas un sensor conjunto de puertas o ventanillas, las etiquetas corresponden al significado de ese sensor; los sensores individuales pueden llevar nombres propios. No hay entidades preasignadas.

### Imágenes e idiomas

Utiliza una URL de imagen o una ruta `/local/` de Home Assistant en el apartado Inicio. La interfaz admite **inglés, español, portugués, francés, alemán, italiano y neerlandés**, sigue automáticamente el idioma de Home Assistant y permite elegirlo desde el editor. Los títulos, nombres de campos y comentarios personalizados se conservan tal como los escribas.

## Instalación manual

Descarga `ve-builder-card.js` de la [última versión](https://github.com/sergey08/ve-builder-card/releases/latest), cópialo a `/config/www/ve-builder-card.js` y registra `/local/ve-builder-card.js` como módulo JavaScript. El tipo de tarjeta es `custom:ve-builder-card`.

## Actualizaciones y ayuda

Consulta los cambios en las [notas de versión](https://github.com/sergey08/ve-builder-card/releases) o [comunica un problema](https://github.com/sergey08/ve-builder-card/issues) indicando la versión de Home Assistant, la versión de la tarjeta y una configuración sin datos privados.

Para contribuir, `npm run check` comprueba la sintaxis JavaScript, ejecuta las pruebas automáticas y genera el archivo distribuible. El funcionamiento en móvil se ha confirmado en la instalación del mantenedor. Las pruebas automáticas no sustituyen la revisión visual en distintos dispositivos; consulta la [lista de validación](https://github.com/sergey08/ve-builder-card/blob/main/docs/QA.md).

Licencia MIT.

## Asistente inicial

Abre **Asistente inicial** en el editor visual, elige el tipo de vehículo y el dispositivo, y marca los apartados que necesitas. Pulsa **Buscar entidades**, revisa cada sugerencia y selecciona **Añadir apartados revisados**. Las sugerencias usan nombres de entidad en español e inglés y unidades compatibles. Las coincidencias ambiguas quedan vacías; puedes asignar o quitar cualquier entidad antes de aplicar. La ubicación se elige manualmente. Se conservan los apartados existentes y puedes deshacer la incorporación. Las sugerencias no envían órdenes al coche.

## Colores según el valor

Dentro de un campo numérico, abre **Colores según el valor** y actívalo. Elige valores bajos o altos y los umbrales de aviso y crítico. Ejemplo de batería: bajo, aviso 40 y crítico 20 muestra verde por encima del 40%, ámbar entre el 20% y el 40% (sin incluir el 20%) y rojo al 20% o menos. Los umbrales incluyen el valor indicado. Para neumáticos, configura los colores en el Mapa del vehículo usando su unidad de presentación. Sin datos no se aplica color. Es opcional y no cambia la configuración existente. [Mejoras pendientes](https://github.com/sergey08/ve-builder-card/blob/main/docs/ROADMAP.md).

Puedes configurar colores independientes para **eje delantero** y **eje trasero**. Sin configuración propia, cada eje usa los colores comunes; si desactivas su configuración propia, ese eje queda sin colorear. Los umbrales son avisos visuales, no presiones de inflado ni tolerancias oficiales.

En **Presiones recomendadas**, introduce los valores en frío para delante y detrás, en bar. Aparecen en pequeño bajo cada lectura y se convierten si cambias la unidad mostrada. Vacío o 0 oculta la referencia. Usa la etiqueta de tu vehículo.

## Antigüedad de las lecturas

En Editar, abre un apartado y **Antigüedad de las lecturas**. Activa la opción y elige a partir de cuántos minutos considerar los datos antiguos (por defecto 60). Puedes seleccionar un sensor cuyo valor sea la fecha real de lectura, en ISO o Unix. Si no lo configuras, se muestra el cambio más antiguo de las entidades del apartado, identificado como tal: un valor estable puede seguir siendo válido. Los datos antiguos se atenúan sin bloquear controles; no significa que el coche esté averiado.

## Exportar e importar tarjetas completas

En **Editar → Exportar e importar tarjeta**, descarga una copia JSON con entidades o desmarca **Incluir entidades en la exportación** para compartir un diseño. Se conservan títulos, notas y URL de imágenes; revísalos antes de compartir. No incluye lecturas del vehículo ni archivos de imagen.

Abre un archivo JSON o pega su contenido y pulsa **Revisar importación**. La vista previa muestra apartados, campos y entidades no disponibles. **Añadir solo los apartados** conserva el título y los ajustes actuales; **Reemplazar esta tarjeta** importa la configuración completa. Admite deshacer y rehacer y debes Guardar la tarjeta. Los elementos importados reciben identificadores independientes. No crea entidades ni envía órdenes. Límite del archivo: 512 KB. Las imágenes locales y entidades deben existir en la instalación de destino.

## Reutilizar apartados

Pulsa **Copiar apartado** al final de un bloque. En otra tarjeta del mismo panel abre **Editar → Reutilizar apartados → Pegar apartado**. Conserva entidades y estilo en una copia independiente. Revisa entidades y guarda. La copia temporal desaparece al recargar la página.
