# **VE Builder Card 1.18.0 · AC/DC badge on recent charges**

## English

- **Recent charges** sessions now carry an **AC** (green) or **DC** (blue) badge next to the date, and the last-charge summary includes the type too.
- Configure the new optional entities under **Costs and savings → Recent charges** in the visual editor, or as `recent_charges.power_entity` and `recent_charges.voltage_entity` in YAML. Existing configurations keep working; without these entities no badge is shown.
- How the type is decided: charging voltage wins when available — mains voltage (about 230 V) means AC, pack voltage above 300 V means DC fast charging. Without voltage, a session peak power of 12 kW or more means DC, above the 11 kW ceiling of onboard AC chargers; a slow DC session under that peak therefore reads as AC.
- If the car stops reporting charge power and voltage for a whole long plug-in session (asleep, short top-up inside an 11–24 h connection), the classification falls back to the strongest reading in the 12 hours before plugging in — never after the session ends, so a later fast charge cannot relabel a home session. No signal at all means no badge, never an invented type.

After updating from the Marketplace, reload the panel; if the badge does not appear, clear the app frontend cache.

## Español

- Las sesiones de **Cargas recientes** llevan ahora una pastilla **AC** (verde) o **DC** (azul) junto a la fecha, y el resumen de última carga incluye también el tipo.
- Configura las nuevas entidades opcionales en **Gastos y ahorro → Cargas recientes** del editor visual, o como `recent_charges.power_entity` y `recent_charges.voltage_entity` en YAML. Las configuraciones existentes siguen funcionando; sin estas entidades no se muestra pastilla.
- Cómo se decide el tipo: el voltaje de carga manda cuando está —voltaje de red (unos 230 V) es AC; voltaje de batería por encima de 300 V es carga rápida DC—. Sin voltaje, una potencia pico de sesión de 12 kW o más es DC, por encima del techo de 11 kW de los cargadores AC de a bordo; una sesión DC lenta bajo ese pico se lee por tanto como AC.
- Si el coche deja de reportar potencia y voltaje durante toda una sesión larga enchufado (dormido, carga corta dentro de una conexión de 11–24 h), la clasificación recurre a la lectura más fuerte de las 12 horas anteriores a conectar la manguera —nunca después de terminar la sesión, para que una carga rápida posterior no reetiquete una sesión de casa—. Sin ninguna señal no hay pastilla, nunca un tipo inventado.

Tras actualizar desde el Marketplace, recarga el panel; si la pastilla no aparece, borra la caché del frontend de la app.
