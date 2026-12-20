# **VE Builder Card 1.18.0-beta.2 · AC/DC badge when the car stays silent (beta)**

## English

- Fix over v1.18.0-beta.1: some plug-in sessions showed no **AC**/**DC** badge even with `recent_charges.power_entity` and `voltage_entity` configured. The car can stop reporting charge power and voltage for a whole long plug-in session (asleep, short top-up inside a 11–24 h connection), so the in-session peak found no usable signal.
- The classification now falls back to the strongest power/voltage reading in the 12 hours before plugging in — never after the session ends, so a later fast charge cannot relabel a home session. Voltage still wins (mains ≈230 V = AC, pack >300 V = DC); without voltage, peak ≥12 kW = DC. No signal at all still means no badge, never an invented type.
- Verified against real history: the five latest home sessions (14–18 Dec) now all classify as AC.

Beta for validation in Home Assistant. The stable release is still v1.17.0. After updating from HACS, reload the panel; if the badge still does not appear, clear the app frontend cache.

## Español

- Corrección sobre la v1.18.0-beta.1: algunas sesiones no mostraban la pastilla **AC**/**DC** aun con `recent_charges.power_entity` y `voltage_entity` configuradas. El coche puede dejar de reportar potencia y voltaje de carga durante toda una sesión larga enchufado (dormido, carga corta dentro de una conexión de 11–24 h), así que el pico dentro de la sesión no encontraba señal usable.
- La clasificación recurre ahora a la lectura más fuerte de potencia/voltaje en las 12 horas anteriores a conectar la manguera —nunca después de terminar la sesión, para que una carga rápida posterior no reetiquete una sesión de casa—. El voltaje sigue mandando (red ≈230 V = AC; batería >300 V = DC); sin voltaje, pico ≥12 kW = DC. Sin ninguna señal sigue sin haber pastilla, nunca un tipo inventado.
- Verificado con historial real: las cinco últimas sesiones de casa (14–18 dic) se clasifican ahora como AC.

Versión beta para validación en Home Assistant. La estable sigue siendo v1.17.0. Tras actualizar desde HACS, recarga el panel; si la pastilla sigue sin aparecer, borra la caché del frontend de la app.
