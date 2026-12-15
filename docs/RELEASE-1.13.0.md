# **VE Builder Card 1.13.0 - Daily parked history and battery health! ¡Histórico diario y salud de la batería!**

## English

### Daily parked-consumption history and battery health

The Parked consumption section gains a daily history: one bar per day (7 days by default, configurable up to 30 in the visual editor or with `battery.parked.history_days`, 0 to hide) from Home Assistant long-term statistics, plus the daily average of complete days. Today is faded as a partial day, and sensors without long-term statistics simply omit the history.

Battery health (state of health) is now shown just below the battery illustration when you configure `battery.soh_entity` in the visual editor or YAML. The battery trend chart from 1.12.0 is removed; old `show_chart`/`chart_hours` options are ignored and existing configurations keep working.

## Español

### Histórico diario de consumo en estacionamiento y salud de la batería

El apartado Consumo en estacionamiento incorpora un histórico diario: una barra por día (7 días por defecto, configurable hasta 30 en el editor visual o con `battery.parked.history_days`, 0 para ocultarlo) desde las estadísticas a largo plazo de Home Assistant, con la media diaria de los días completos. Hoy va atenuado como día parcial y los sensores sin estadísticas a largo plazo simplemente omiten el histórico.

La salud de la batería (estado de salud) se muestra ahora justo debajo de la ilustración de la batería al configurar `battery.soh_entity` en el editor visual o en YAML. El gráfico de evolución de la batería de la 1.12.0 se retira; las opciones antiguas `show_chart`/`chart_hours` se ignoran y las configuraciones existentes siguen funcionando.
