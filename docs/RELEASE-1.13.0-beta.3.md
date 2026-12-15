# VE Builder Card 1.13.0-beta.3

## English

The Parked consumption section gains a daily history: one bar per day (7 days by default, configurable up to 30 in the visual editor or with `battery.parked.history_days`, 0 to hide) from Home Assistant long-term statistics, plus the daily average of complete days. Today is faded as a partial day; sensors without long-term statistics omit the history.

## Español

El apartado Consumo en estacionamiento incorpora un histórico diario: una barra por día (7 días por defecto, configurable hasta 30 en el editor visual o con `battery.parked.history_days`, 0 para ocultarlo) desde las estadísticas a largo plazo de Home Assistant, con la media diaria de los días completos. Hoy va atenuado como día parcial; los sensores sin estadísticas a largo plazo omiten el histórico.

The battery trend chart is removed; an optional battery health row (`battery.parked.soh_entity`) replaces it.

Se retira el gráfico de evolución de la batería; lo sustituye una fila opcional de salud de la batería (`battery.parked.soh_entity`).

Battery health now sits just below the battery illustration (`battery.soh_entity`).

La salud de la batería se muestra ahora justo debajo de la ilustración de la batería (`battery.soh_entity`).
