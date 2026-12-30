<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/main/assets/logo.png?logo=1.0.3" alt="VE Builder Card" width="160">

# VE Builder Card

**English** · [Español](https://github.com/sergey08/ve-builder-card/blob/main/README.es.md)

[![Open in Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=sergey08&repository=ve-builder-card&category=plugin)

Create your own vehicle dashboard in Home Assistant. Combine vehicle information, charging controls, location, costs and a vehicle diagram using a visual editor. Works with the entities provided by your integrations; no manufacturer account is required by this card.

## New Statistics card in 1.11.0

- **The new Statistics card** can be added on its own or combined with other sections. It charts distance driven, energy charged, solar charging, and charging cost. Choose 7, 30, or 90 complete days, or a custom date range. **Include today** adds today's available readings as a separate partial bar. The chart shows data coverage and distinguishes recorded zeroes from gaps.
- **Costs and savings** groups matching periods in a compact table. **Recent charges** lists completed plug-in sessions, including charging pauses, with grid cost in red and solar savings in green. Each session can carry an **AC** or **DC** badge next to its date: set the charging power and, when available, charging voltage entities under **Costs and savings → Recent charges** (`recent_charges.power_entity` / `voltage_entity`). Voltage decides when present (mains voltage means AC, pack voltage above 300 V means DC); otherwise a peak power of 12 kW or more means DC, above the 11 kW ceiling of onboard AC chargers, so a slow DC session under that peak reads as AC. If the car reports no power or voltage during a long plug-in session, the strongest reading from the 12 hours before plugging in is used; with no signal at all, no badge is shown. The five latest sessions are shown by default. Choose 5, 10, or 20 and filter by session start date. Asking for more sessions also reads further back (10 days for 5, 31 for 10, 62 for 20), as far as Recorder retention allows; if fewer sessions than requested exist in the available history, the card says so under the list instead of silently showing fewer. A plug-in session that delivered less than 0.05 kWh — for example the car waiting for solar surplus that never came — is labelled **No charge · waiting for surplus** instead of showing a fictitious 0.00 kWh and cost, and the last-charge summary always points at the last session that really charged. Turn on **Hide no-charge sessions** under **Costs and savings → Recent charges** (`recent_charges.hide_no_charge_sessions: true`) to leave those sessions out of the list entirely.

To configure **Statistics**, select the section in the visual editor and assign the cumulative entities you want to chart. The chart uses Home Assistant Recorder statistics. To show **Recent charges**, configure the connector binary sensor and the available energy, cost, and solar savings counters under **Costs and savings**. The session list depends on the state history retained by Recorder.

### Recent trips

Statistics can also list **Recent trips**: start date and time, distance, moving time, maximum speed, battery at start and end, and estimated consumption in kWh/100 km. Trips are rebuilt from Home Assistant history — gear D/R-to-P segments when a gear sensor is configured, otherwise odometer increments separated by idle gaps, with start and end estimated from the wake-up and last moving readings when polling is sparse — and brief stops of up to 15 minutes are merged into a single journey, so no trip entity is required from your integration. Enable it in the visual editor (Statistics → **Recent trips**) or in YAML:

```yaml
statistics:
  trips:
    enabled: true
    odometer_entity: sensor.odometer        # distance (km or mi)
    soc_entity: sensor.battery_level        # optional, start/end battery
    speed_entity: sensor.speed              # optional, moving time and max speed
    shift_entity: sensor.gear               # optional, D/R to P segmentation
    latitude_entity: sensor.latitude        # optional, route map (with longitude)
    longitude_entity: sensor.longitude      # optional, route map (with latitude)
    location_entity: device_tracker.car     # optional, route map fallback
    count: 5                                # trips to show (1-20)
    days: 10                                # days back (1-30)
    usable_battery_kwh: 87.5                # optional, enables consumption estimate
    show_summary: true                      # optional, trip summary (default on)
    summary_days: 7                         # optional, summary period in days (1-30)
    show_day_picker: true                   # optional, search one day (default on)
```

Each figure appears only when its source is configured. Consumption is an estimate from the battery drop and the usable capacity, so it is coarse on short trips with whole-percent battery readings. The list depends on how much state history Recorder retains. At the top of the section, a summary of the last `summary_days` days (7 by default, 1-30, or fewer when `days` is smaller) shows the total distance, number of trips, distance-weighted average consumption and longest trip, calculated over every trip in the period rather than only the visible ones; hide it with `show_summary: false` or in the visual editor, where the summary period is configurable too.

Inside the section, **Search a day** lets you pick one calendar day (in your Home Assistant time zone) instead of the last configured days: the list then shows that day's trips with its own summary — total distance, number of trips, average consumption and longest trip — and **View route** keeps working per trip. **Last days** returns to the usual list. A day already covered by the loaded history is filtered without a new request; an older day loads just that day on demand and is cached, so it depends on how much history Recorder retains and days without trips say so discreetly. Future dates are not accepted, the chosen day is only view state (never saved in the configuration), and the picker can be hidden with `show_day_picker: false` or in the visual editor.

Each trip can also gain a **View route** button that draws its journey on a map: OpenTopoMap tiles (map data © OpenStreetMap contributors, SRTM; map style © OpenTopoMap, CC-BY-SA) with the route, start and end markers, fitted to the trip. Configure the separate `latitude_entity` and `longitude_entity` sensors for it — Recorder keeps their numeric state history, and the two histories are paired by time. A `location_entity` — a `device_tracker` (or `person`) with `latitude`/`longitude` attributes — works as a fallback only when Recorder stores those attributes, which not every integration does: XPengTK, for example, records only its tracker's home/not-home state changes, so with XPengTK you must use its latitude and longitude sensors. When both are configured, the sensors take priority. The route is rebuilt from Home Assistant history in the trip window, only when you open it, and depends on how much history Recorder retains and how often your integration reports position; trips with fewer than two distinct positions show a discreet no-data message instead. Privacy: the map tiles are requested from OpenTopoMap, which receives the area of the route being viewed (tile coordinates only, no account or API key); if a tile cannot load, it is dropped and the route is still drawn over a neutral background. Clicking the inline map opens it enlarged in a dialog with zoom controls: +/− buttons, mouse wheel, pinch and double-click zoom around the pointer, and dragging pans the map; tiles are recalculated for each zoom level (2–17) and the view survives sensor updates while the dialog is open. Close it with the close button, Escape or a click outside. Coordinates are never stored in the card configuration or in exports.

<img src="assets/screenshots/recent-trips-117-en.svg" alt="Recent trips with trip summary, Search a day and View route buttons in Home Assistant" width="360">

<img src="assets/screenshots/trip-route-map-117-en.svg" alt="Enlarged trip route map with zoom controls in Home Assistant" width="640">

**Recent trips** and **Recent charges** share the same look and are both collapsible like Parked consumption: closed by default showing the last trip or charge, and they keep their open or closed state across sensor updates.

<img src="assets/screenshots/statistics-111-en.webp" alt="New Statistics card in Home Assistant" width="420">

<img src="assets/screenshots/recent-charges-111-en.webp" alt="Recent charges with grid cost and solar savings by session" width="360">

## New in 1.10.1 · Vehicle map and cabin controls

The vehicle map uses a photographic view. It shows doors, windows, bonnet, boot, tyre pressures and gear when their entities are configured. Openings are highlighted individually. The charging-port indicator is read-only.

Configure the cabin temperature, heating, cooling, front and rear defrost, steering-wheel heating and seat heating or ventilation through the visual editor. Available controls and levels depend on your Home Assistant entities. **Turn everything off** switches off the configured cabin controls.

## Five cards, together or separately

VE Builder Card offers five types of card:

| Card | What it shows |
| --- | --- |
| **Car and actions** | Vehicle image, key readings, action buttons and GPS location. |
| **Car map** | Vehicle diagram with tyre pressure and openings. |
| **Battery** | Charge level, range, power, preheating, charging modes and limits. |
| **Costs and savings** | Charging sources, costs and savings. |
| **Statistics** | Historical distance, charging energy, solar charging and costs. |

In Home Assistant, choose **Add card → VE Builder Card → Card sections**. To combine sections, select two or more and click **Add selected sections** once. For separate cards, add a new VE Builder Card for each one and select a single section. You can mix both approaches on the same dashboard.

The Battery editor has three separate entries: **Battery**, **Charging modes** and **Charging limits**. Power and preheating are configured in **Battery**. Car map can use a shared pressure-drop rule based on the recommended cold pressure for each axle. Existing card configurations are supported.

### Compact Battery and charging sources

The **Charging sources** panel supports both live charging power (W/kW) and today's accumulated energy (kWh/Wh). In the visual editor, choose **Automatic**, **Power (W)**, or **Daily energy (kWh)** and assign solar, grid, and total entities (`sensor.*` and `input_number.*` supported).

In daily-energy mode, the **total charged appears above a full-width stacked bar** split by colour into solar and grid contributions, followed by a compact legend with kWh and percentages. Unknown source energy is left unfilled; small rounding discrepancies are normalised when all sources are known. The bar segments now fill the track vertically without the inherited spacing gap. Power mode retains its animated charging bars. Existing cards remain compatible and are not rewritten automatically.

For a worked example, see [the Spanish configuration guide](README.es.md).

### Battery

Battery readings use the dashboard theme without gray tiles. The embedded chassis has a transparent background and remains available offline.

Battery uses slightly smaller range and power figures, a smaller preheating panel, and compact readings for current, surplus, energy charged today and time remaining below the main indicators.

Battery is more compact. Charge targets and limits are smaller, and power details use a compact grid without repeating the headline power reading. The configured current is displayed without adjustment buttons.

Battery displays the lower configured percentage limit and its source, with the energy cap shown separately. A text entity can supply the reason for waiting. Add, remove or reorder charging modes and link their entities in the editor. The standalone Battery card omits the extra title.

Battery range and charging power use whole numbers. Tap range, power or the chassis to open the corresponding entity. The pack shows moving light bands during charging, and the power block stays visible.

Preheating controls use the full width, charging modes use two columns, and the optional **Vehicle charge limit** slider adjusts the maximum configured in the car within its supported range.

The Battery section shows the state of charge on a 3D EV chassis, plus range, charging power and plug status. Existing sections titled “Charging modes” are displayed as Battery and keep their mode entities and actions. Generic selection blocks retain their original layout. You can also add a Battery block in the visual editor.

In the Battery settings, choose the sensors manually or reuse the overview readings. With a single existing power or limits block, the first Battery section shows limits inline and groups additional readings under **Charging power**. Select a block explicitly when there are several, or choose **Keep separate**. Choose an entity to display the configured current.

For XPengTK 0.6.49, enable **Show preheating** and select the status sensor and the vehicle target entity. The configurable services default to `xpeng.start_battery_preheating` and `xpeng.stop_battery_preheating`. Each action requires confirmation. If the state is unknown or unavailable, the controls are disabled. Leave preheating disabled on unsupported vehicles.

In the Marketplace, update VE Builder Card to `v1.10.1` and reload the dashboard. If you are using a beta, choose the stable release under **Redownload**.

#### Parked consumption

Battery can include a collapsible **Parked consumption** section showing the estimated energy lost while the vehicle is parked. Closed, it always shows today's estimated loss; open, it adds yesterday's loss, time parked, initial/current/lost battery percentage, estimated phantom drain in watts, the equivalent 24-hour loss, vehicle wake-ups, battery health and a daily history — each row only when its data is available, never as a fictitious zero. The section keeps its open or closed state while Home Assistant updates the sensors.

<img src="assets/screenshots/parked-consumption-113-en.svg" alt="Parked consumption section in Home Assistant" width="420">

Enable it in the visual editor under Battery → **Parked consumption**, or in YAML. It works with any brand or integration that exposes a parked-energy sensor (kWh; Wh and MWh are converted). All other entities are optional:

```yaml
battery:
  parked:
    enabled: true
    entity: sensor.parked_consumption        # estimated energy lost today
    yesterday_entity: sensor.parked_yesterday # optional; or a yesterday_kwh attribute
    soc_entity: sensor.battery_level          # optional; defaults to the Battery level
    initial_soc_entity: sensor.battery_start  # optional
    parked_since_entity: sensor.parked_since  # optional timestamp
    parked_duration_entity: sensor.parked_for # optional duration (unit-less means hours)
    wakeups_entity: counter.vehicle_wakeups   # optional counter
    odometer_entity: sensor.odometer          # optional; flags driving today
    shift_entity: sensor.gear                 # optional; derives parked time
    history_days: 7   # daily history bars (0 = off, max 30)
    position: bottom  # before_modes | before_limits | bottom
```

With XPengTK 0.7.13 or later, select its `parked_consumption` sensor: the card reuses its native `yesterday_kwh` and `soc_drop_percent_today` attributes instead of recalculating them. XPengTK has no native wake-up counter, so wake-ups only appear if you configure a counter entity (or your sensor exposes a `wake_count` attribute). Phantom drain and the 24-hour equivalent are estimates derived from today's loss and the parked time, so they are only shown with at least 15 minutes parked. If you configure an odometer or gear sensor, today's parked time is derived from Home Assistant history when no parked-since or duration entity is set (shown as estimated, excluding driving and charging), and the section warns when the odometer has advanced today, because some integrations misattribute driving to parked consumption; today's total may cover several parking sessions and not all of the loss is phantom drain. A daily history (7 days by default, `history_days` up to 30, 0 to hide) shows one bar per day from long-term statistics plus the daily average of complete days; today is faded as a partial day, and sensors without long-term statistics omit it. Drag the section's six-dot handle in the editor — or use Alt + arrow keys, or the **Section position** selector — to place it before the charging modes, before the charge limits, or at the end of Battery. Existing configurations are unchanged until you enable the section.

## Install from the Marketplace

VE Builder Card is in the default catalog of the Marketplace, built into Home Assistant 2026.11 and later.

1. Open **Settings → Marketplace** and search for **VE Builder Card**, or use the **Open in Marketplace** badge above.
2. Open the card’s page, select **Install** and confirm.
3. Reload your browser, edit your dashboard and select **VE Builder Card** from the card picker.

The preview uses example values. Choose your entities in the editor to display live data. If an older local copy adds a duplicate picker entry, remove the resource for that copy.

If you manage dashboard resources in YAML, add the JavaScript module shown in the Marketplace install dialog.

Home Assistant 2026.11 automatically migrates existing HACS installations of this card to the Marketplace.

## Supported languages

The card and visual editor support **7 languages**:

| Language | Code |
| --- | --- |
| English | `en` |
| Spanish · Español | `es` |
| Portuguese · Português | `pt` |
| French · Français | `fr` |
| German · Deutsch | `de` |
| Italian · Italiano | `it` |
| Dutch · Nederlands | `nl` |

Choose the language separately for each card using the visual editor dropdown. **Automatic** follows Home Assistant. Standard labels follow the selected language; custom titles, names and text remain as entered.

**Stable release: 1.10.1.** [Release changes](https://github.com/sergey08/ve-builder-card/releases/tag/v1.10.1).

## Standard labels and card language

Standard saved labels now follow the selected card language in English, Spanish, Portuguese, French, German, Italian and Dutch, including block headings, charging modes, actions, limits, costs and period labels. Matching is exact; custom labels and sensor friendly names are preserved. Disable **Translate standard labels** in the visual editor (`translate_standard_labels: false`) to display saved text literally. Language remains a per-card setting; **Automatic** follows Home Assistant. Existing configuration is not rewritten.


## OTA firmware version in the vehicle header

In the **Overview with image** block, select an optional OTA version sensor (`ota_version_entity`) and update-status sensor (`ota_status_entity`). The card reads the `current_version` attribute (or a usable sensor state), displays the OS/version to the right of the vehicle title, and adds an amber alert icon only when an update is pending. Leave the version sensor blank to hide the indicator entirely. Example for XPeng Toolkit: `sensor.ota_update_xpeng_135818` and `sensor.ota_status_xpeng_135818`.

## Screenshots — VE Builder Card

The following screenshots show a real XPeng G6 configuration in Home Assistant. Values and available actions depend on the user's vehicle and integrations.

| Vehicle overview | Visual editor |
|:--:|:--:|
| <img src="assets/screenshots/vehicle-overview-2026.png" alt="XPeng G6 battery, range, vehicle image and actions" width="300"> | <img src="assets/screenshots/visual-editor-2026.png" alt="Visual editor with configuration, visibility, design and live preview" width="480"> |
| Battery, range, vehicle image and controls | Edit fields and blocks with live preview, without writing YAML |

| Costs and savings | Battery |
|:--:|:--:|
| <img src="assets/screenshots/costs-savings-2026.png" alt="Solar and grid daily charging sources, electricity costs and savings" width="300"> | <img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/main/assets/screenshots/battery-2026.png" alt="Battery card with charge level, preheating, charging modes and limits" width="300"> |
| Stacked solar/grid energy bar, daily total and savings | Battery level, preheating, charging modes and limits |

**Vehicle status**

<img src="assets/screenshots/vehicle-status-110-en.webp" alt="Vehicle map with tyre pressures and cabin climate controls" width="300">

Four tyre-pressure readings, transmission state and context-aware advice.

## Build your card

Open a field’s entity picker to select a compatible entity. The vehicle overview shows a default illustration until you choose an image.

Set a title, add blocks and select entities. Rename blocks and fields, add or remove items, and drag fields or blocks to reorder them. Use the visual editor to choose field size, width, icons, units, decimal places and presentation as information, buttons or bars. Undo and redo are available during an editing session.

The editor has a search box at the top that filters sections and fields by label, ignoring case and accents, and every section folds away and remembers its open or closed state while you edit — handy on mobile. Empty entity fields also show short **Detected:** suggestions matched from your Home Assistant entities (odometer, battery level and health, speed, gear, parked consumption and more); nothing is filled in until you tap one, and the saved configuration is the same as picking it manually.

Start from an electric vehicle, combustion vehicle, costs or vehicle map template. Templates contain no preassigned sensors. Each card has its own configuration. The optional device filter helps find entities without changing their device assignments.

| Block | What you can configure |
| --- | --- |
| Overview | Vehicle image, compact information fields, connector, charging state and actual charging power |
| Information | Values, buttons and progress bars, with configurable size, width and appearance |
| Charging | Numeric fields and a power bar with its own scale |
| Charging modes | Switch and input_boolean controls |
| Limits | input_number sliders using the helper’s minimum, maximum and step |
| Actions | Switches, locks and buttons, with configurable tap actions |
| Location map | Native Home Assistant map using person or device_tracker entities, zoom and history |
| Costs and savings | Electricity and fuel reference prices, amount groups, units, precision and explanatory notes |
| Vehicle map | Four tyre pressures, gear, four doors, bonnet and boot on a vehicle diagram; pressure units, timestamps and notes |

### Pressure advice and load profiles

In **Edit → Vehicle map → Pressure advice and load profiles**, enable advice and choose normal or full load. Enter the cold pressures from the vehicle label for each axle. Changing the profile changes the displayed reference, not the colour thresholds. Full-load values are never invented.

Choose a fixed temperature sensor or **Temperature source → Based on location**. Configure the vehicle location entity, its home state (default `home`), a home outside sensor and a vehicle outside sensor for away. An unknown location or missing, old or invalid reading is shown explicitly; temperature is never borrowed from another location. Supports °C/°F and a configurable maximum age (default 30 minutes).

Profile and temperature stay compact; **More information** contains the sensor source and advice. An optional last-trip-end sensor (ISO/Unix) indicates recent driving for two hours. High outside temperature (30 °C or above) adds advice. Neither the season nor outside temperature automatically changes inflation targets or confirms that the tyres are cold. Check and adjust cold according to the vehicle label; do not deflate hot tyres.

### Alert summary

Enable **Edit → Alert summary** for an expandable list of warning and critical values, tyre pressures, confirmed openings and old readings. Each category can be disabled. Uses this card’s configured entities, axle thresholds and enabled reading-age settings. Hidden when there are no alerts. Selecting an item opens entity details without vehicle commands or notifications.

### Vehicle map

Assign each tyre pressure sensor and choose bar, kPa or psi. Optionally assign gear and opening sensors for the four doors, bonnet and boot. Configure the values that mean open and closed for your integration. Opening indicators appear only when a configured sensor confirms that the part is open; closed, unknown or unavailable states do not show an opening indicator. The diagram displays information; it does not operate doors or locks.

### Charging display

The cable remains visible and stationary while connected without energy flow. Set **Actual charging power** to distinguish charging from waiting: with a power entity, positive power determines charging and animation, even when the vehicle status is delayed. Zero power means waiting; unavailable power is identified explicitly. Without a power entity, the display follows the charging state. Reduced-motion preferences are respected.

### Rain over the vehicle

In **Edit → Overview → Rain over the vehicle**, enable the overlay and choose a current-weather entity, binary rain sensor or current precipitation sensor. Choose light, normal or heavy cosmetic intensity and animation. Unknown or old rain readings show no effect (maximum age: 180 minutes by default). Reduced-motion preferences produce a static effect.

For a home sensor, optionally restrict the effect to the vehicle’s home location. **Vehicle under cover** or a cover sensor can suppress rain in a garage. Use **Rain preview (sample data)** to test the appearance; it is labelled and ignores sensors/location/cover, so turn it off afterwards. No entities are preassigned. Current weather conditions are documented by [Home Assistant](https://www.home-assistant.io/integrations/weather/); forecasts and accumulated rain are not used to infer current rain.

### States below the vehicle

In **Edit → Overview → States below the vehicle**, add lock, door or window indicators. Select each entity and optionally customise its name, icon, normal/warning values and labels. Drag to reorder or remove unwanted indicators. Normal readings are subtle; openings and unlocked states are amber. Unknown readings show No data. Selecting an indicator opens details only and never operates a lock or window.

Defaults follow the entity domain: locked/unlocked for locks, closed/open for covers and off/on for binary sensors. For an aggregate door/window sensor, labels apply to that sensor’s meaning; individual sensors can have individual names. No entities are preassigned.

### Images and languages

Use an image URL or a Home Assistant `/local/` image path in the Overview block. The interface supports **English, Spanish, Portuguese, French, German, Italian and Dutch**, follows Home Assistant automatically, and also offers a language override in the editor. Your custom titles, field names and notes are preserved as entered.

## Manual installation

Download `ve-builder-card.js` from the [latest release](https://github.com/sergey08/ve-builder-card/releases/latest), copy it to `/config/www/ve-builder-card.js`, then register `/local/ve-builder-card.js` as a JavaScript module. Use the card type `custom:ve-builder-card`.

## Updates and support

See the [release notes](https://github.com/sergey08/ve-builder-card/releases) for changes and [report an issue](https://github.com/sergey08/ve-builder-card/issues) with your Home Assistant version, card version and a configuration with private details removed.

For contributors, `npm run check` checks JavaScript syntax, runs the automated tests and builds the distributable. Mobile operation has been confirmed in the maintainer’s installation. Automated tests do not replace visual checks across devices; see the [validation checklist](https://github.com/sergey08/ve-builder-card/blob/main/docs/QA.en.md).

MIT license.

## Setup assistant

Open **Setup assistant** in the visual editor, choose the vehicle type and device, and select the sections to include. Click **Find entities**, review every suggestion, then **Add reviewed blocks**. Suggestions use Spanish and English entity names and compatible units. Ambiguous matches remain empty; assign or clear any entity before applying. Location is selected manually. Existing blocks are preserved, and Undo can reverse the addition. Suggestions do not send vehicle commands.

## Value-based colours

In a numeric field, expand **Value-based colours** and enable it. Select low or high values, then set warning and critical thresholds. Example battery: low, warning 40, critical 20 means green above 40%, amber from 20% to 40% (excluding 20%), red at or below 20%. Thresholds include the specified value. For tyres, configure colours in the Vehicle map block using its display unit. Missing data is not coloured. This feature is optional and does not change existing settings. [Planned improvements](https://github.com/sergey08/ve-builder-card/blob/main/docs/ROADMAP.md).

You can configure independent **front axle** and **rear axle** colours. Without an override, an axle uses shared colours; a disabled override leaves it uncoloured. Thresholds are visual alerts, not inflation pressures or official tolerances.

In **Recommended pressures**, enter cold front and rear pressures in bar. A small reference appears below each reading and converts to the display unit. Empty or 0 hides it. Use your vehicle label.

## Reading age

In Edit, open a block and **Reading age**. Enable the option and choose the age limit in minutes (default 60). You can select a sensor whose value is the actual reading timestamp, in ISO or Unix format. Without one, the oldest entity state change is shown explicitly: an unchanged value can remain valid. Old readings are dimmed without blocking controls; a sleeping vehicle is not a fault.

## Whole-card export and import

In **Edit → Export and import card**, download a JSON backup with entity assignments or uncheck **Include entities in export** to share a layout. Titles, notes and image URLs remain; review them before sharing. Vehicle readings and image files are not included.

Open a JSON file or paste its contents and select **Review import**. The preview shows sections, fields and unavailable entities. **Add sections only** preserves the current title and settings; **Replace this card** imports the full configuration. Undo/redo works, and you must still save the card. Imported items get independent identifiers. Imports do not create entities or send commands. File size limit: 512 KB. Local images and entities must be available on the destination system.

## Reuse sections

Select **Copy section** at the end of a block. In another card on the same page open **Edit → Reuse sections → Paste section**. Entities and appearance are preserved in an independent copy. Review entities and save. The temporary copy clears on page reload.

---

<a id="espanol"></a>

<img src="https://raw.githubusercontent.com/sergey08/ve-builder-card/main/assets/logo.png?logo=1.0.3" alt="VE Builder Card" width="160">

# VE Builder Card

[English](https://github.com/sergey08/ve-builder-card/blob/main/README.md) · **Español**

[![Abrir en Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=sergey08&repository=ve-builder-card&category=plugin)

Crea tu propio panel del vehículo en Home Assistant. Combina información del coche, controles de carga, ubicación, gastos y un esquema del vehículo desde un editor visual. Utiliza las entidades que ofrecen tus integraciones; la tarjeta no requiere una cuenta del fabricante.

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

## Novedades de la 1.10.1 · Mapa y climatización

El mapa utiliza una vista fotográfica. Muestra puertas, ventanillas, capó, maletero, presiones y marcha cuando se configuran sus entidades. Cada apertura se resalta por separado. El indicador de la toma de carga es informativo.

Desde el editor puedes configurar la temperatura del habitáculo, la calefacción, la refrigeración, el desempañado delantero y trasero, el volante calefactable y la calefacción o ventilación de los asientos. Los controles y niveles disponibles dependen de tus entidades de Home Assistant. **Apagar todo** desactiva los controles configurados del habitáculo.

## Cuatro tarjetas, juntas o por separado

VE Builder Card ofrece cuatro tipos de tarjeta:

| Tarjeta | Qué muestra |
| --- | --- |
| **Coche y acciones** | Imagen del coche, lecturas principales, botones de acción y ubicación GPS. |
| **Mapa del coche** | Esquema del vehículo con la presión de los neumáticos y las aperturas. |
| **Batería** | Nivel de carga, autonomía, potencia, precalentamiento, modos y límites de carga. |
| **Gastos y ahorro** | Fuentes de carga, gastos y ahorro. |

En Home Assistant, ve a **Añadir tarjeta → VE Builder Card → Apartados de la tarjeta**. Para combinar apartados, marca dos o más y pulsa **Añadir apartados seleccionados** una vez. Para tener tarjetas separadas, añade una VE Builder Card nueva por cada una y marca un solo apartado. Puedes combinar ambos formatos en el mismo panel.

El editor de Batería tiene tres entradas independientes: **Batería**, **Modos de carga** y **Límites de carga**. La potencia y el precalentamiento se configuran en **Batería**. El Mapa del coche permite usar una regla común de caída de presión a partir de la referencia en frío de cada eje. Se admiten las configuraciones de tarjetas existentes.
