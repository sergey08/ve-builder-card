# **VE Builder Card 1.18.1-beta.1 · Action labels follow the card language (beta)**

## English

- Standard action labels saved in the configuration now follow the card language, like other standard labels already did: an action named «Actualizar» reads **Refresh** in English, **Aktualisieren** in German, and so on. The known set covers refresh, lock/unlock, turn on/off, open/close, wake up, climate, preheat, heat/cool, start/stop charging, pause and resume, in all seven languages. Custom names are never rewritten, and the stored configuration is not modified.
- Translation audit of all seven languages: interface keys that were used in code but had never entered the catalogues are now translated everywhere — among them «Encender» (the cabin heating/cooling toggle), percentage/energy charge limits, seat layout and centre rear seat labels, OTA/update sensors, window names, and the charging-source mode options. A regression test now checks that every interface key used in code is translated in all seven languages.

Beta for validation in Home Assistant. After updating from the Marketplace, reload the panel; if labels do not change, clear the app frontend cache.

## Español

- Las etiquetas de acción estándar guardadas en la configuración siguen ahora el idioma de la tarjeta, como ya hacían el resto de nombres estándar: una acción llamada «Actualizar» se lee **Refresh** en inglés, **Aktualisieren** en alemán, etc. El conjunto conocido cubre actualizar, bloquear/desbloquear, encender/apagar, abrir/cerrar, despertar, climatizar, precalentar, calentar/enfriar, iniciar/detener carga, pausar y reanudar, en los siete idiomas. Los nombres personalizados no se reescriben nunca y la configuración guardada no se modifica.
- Auditoría de traducciones de los siete idiomas: las claves de interfaz usadas en código que nunca habían entrado en los catálogos están ahora traducidas en todas partes; entre ellas «Encender» (el interruptor de calefacción/refrigeración de cabina), los límites de carga por porcentaje/energía, la distribución de plazas y el asiento trasero central, los sensores OTA/de actualización, los nombres de ventanillas y las opciones de modo de fuentes de carga. Un test de regresión comprueba ahora que toda clave de interfaz usada en código está traducida en los siete idiomas.

Versión beta para validación en Home Assistant. Tras actualizar desde el Marketplace, recarga el panel; si las etiquetas no cambian, borra la caché del frontend de la app.

