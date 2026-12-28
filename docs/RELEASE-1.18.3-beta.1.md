# **VE Builder Card 1.18.3-beta.1 — Trip times honest with sparse polling!**<br>**¡Horas de viaje honestas con sondeo escaso!**

## English

- **Recent trips** without a gear sensor no longer starts a trip at the odometer reading before the first increment. With sparse polling — a car that reports every ~10 minutes while driving and stays silent parked — that reading could be the history window seed hours earlier, or the last poll before a long park, so trips appeared to start long before departure (issue #23). The start is now estimated from the wake-up reading after the silence, and the end extends to the last moving speed reading shortly after the final increment. Trips rebuilt from a gear sensor are unchanged.

After updating from the Marketplace, reload the panel; if trip times do not change, clear the app frontend cache.

## Español

- **Viajes recientes** sin sensor de marcha ya no empieza un viaje en la lectura del odómetro anterior al primer incremento. Con sondeo escaso —un coche que informa cada ~10 minutos en marcha y calla aparcado— esa lectura podía ser la semilla de la ventana de historial horas antes, o el último sondeo antes de un aparcamiento largo, y los viajes parecían empezar mucho antes de salir (issue #23). El inicio se estima ahora desde la lectura de despertar tras el silencio, y el fin se extiende hasta la última lectura de velocidad en movimiento poco después del incremento final. Los viajes reconstruidos con sensor de marcha no cambian.

Tras actualizar desde el Marketplace, recarga el panel; si las horas de viaje no cambian, borra la caché del frontend de la app.

