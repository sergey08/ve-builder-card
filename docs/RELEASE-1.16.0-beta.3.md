# VE Builder Card 1.16.0-beta.3

## English

Trip summary and editor improvements from beta.1 and beta.2, plus a configurable summary period. The Recent trips summary now covers the last `summary_days` days — 7 by default, from 1 to 30 — settable in YAML (`statistics.trips.summary_days`) or with the new **Trip summary days** field next to **Show trip summary** in the visual editor. The period is trimmed to the configured `days` history when that is shorter, and the summary title always labels the real period, including the singular last day. Existing configurations are unchanged: without the option the summary still covers 7 days.

## Español

Resumen de viajes y mejoras del editor de la beta.1 y la beta.2, y periodo del resumen configurable. El resumen de Viajes recientes cubre ahora los últimos `summary_days` días —7 por defecto, de 1 a 30—, configurable en YAML (`statistics.trips.summary_days`) o con el nuevo campo **Días del resumen de viajes** junto a **Mostrar resumen de viajes** en el editor visual. El periodo se recorta al historial configurado en `days` si este es más corto, y el título del resumen etiqueta siempre el periodo real, incluido el último día en singular. Las configuraciones existentes no cambian: sin la opción el resumen sigue cubriendo 7 días.
