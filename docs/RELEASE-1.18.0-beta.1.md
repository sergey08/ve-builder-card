# **VE Builder Card 1.18.0-beta.1 · AC/DC badge on recent charges (beta)**

## English

- **Recent charges** sessions now carry an **AC** (green) or **DC** (blue) badge next to the date, and the last-charge summary includes the type too.
- Configure the new optional entities under **Costs and savings → Recent charges** in the visual editor, or as `recent_charges.power_entity` and `recent_charges.voltage_entity` in YAML. Existing configurations keep working; without these entities no badge is shown.
- How the type is decided: charging voltage wins when available — mains voltage (about 230 V) means AC, pack voltage above 300 V means DC fast charging. Without voltage, a session peak power of 12 kW or more means DC, above the 11 kW ceiling of onboard AC chargers (the same rule the XPengTK data panel uses, with its 20 kW live threshold); a slow DC session under that peak therefore reads as AC. No usable signal means no badge, never an invented type.

Beta for validation in Home Assistant. The stable release is still v1.17.0.

## Español

- Las sesiones de **Cargas recientes** llevan ahora una pastilla **AC** (verde) o **DC** (azul) junto a la fecha, y el resumen de última carga incluye también el tipo.
- Configura las nuevas entidades opcionales en **Gastos y ahorro → Cargas recientes** del editor visual, o como `recent_charges.power_entity` y `recent_charges.voltage_entity` en YAML. Las configuraciones existentes siguen funcionando; sin estas entidades no se muestra pastilla.
- Cómo se decide el tipo: el voltaje de carga manda cuando está —voltaje de red (unos 230 V) es AC; voltaje de batería por encima de 300 V es carga rápida DC—. Sin voltaje, una potencia pico de sesión de 12 kW o más es DC, por encima del techo de 11 kW de los cargadores AC de a bordo (la misma regla del panel de datos de XPengTK, con su umbral en vivo de 20 kW); una sesión DC lenta bajo ese pico se lee por tanto como AC. Sin señal usable no hay pastilla, nunca un tipo inventado.

Versión beta para validación en Home Assistant. La estable sigue siendo v1.17.0.
