# VE Builder Card 1.17.0-beta.5

## English

Clicking a trip's inline route map now opens it **enlarged in a
dialog**, fitted to the route and reusing the already loaded points,
so opening it never re-requests history. The dialog title shows the
trip date and distance, with the start/end legend and the same
OpenTopoMap attribution underneath.

Zoom with the **+/− buttons**, the **mouse wheel**, **pinch** or
**double-click** — around the pointer — and **drag** to pan with
mouse or touch. Tiles are recalculated for each zoom level, clamped
to the provider's range (2–17) with the same tile cap, a tile that
fails to load is still dropped leaving the route over a neutral
background, and panning stops at the world edges. While the dialog is
open, sensor updates neither close it nor reset its zoom and pan,
and the open route and chosen day underneath are untouched. Close it
with the × button, Escape or a click outside; focus moves to the
close button on open and back to the inline map on close. No
configuration changes; everything else from beta.4 is unchanged.

## Español

Al hacer clic en el mapa de ruta en línea de un viaje se abre ahora
**ampliado en una ventana**, ajustado a la ruta y reutilizando los
puntos ya cargados, así que abrirlo nunca vuelve a pedir el
historial. El título de la ventana muestra la fecha y la distancia
del viaje, con la leyenda de inicio/fin y la misma atribución de
OpenTopoMap debajo.

Zoom con los **botones +/−**, la **rueda del ratón**, **pellizco** o
**doble clic** —alrededor del puntero— y **arrastre** para desplazar
con ratón o táctil. Las teselas se recalculan para cada nivel de
zoom, limitado al rango del proveedor (2–17) con el mismo tope de
teselas, una tesela que no carga se sigue retirando dejando la ruta
sobre fondo neutro y el desplazamiento se detiene en los bordes del
mundo. Mientras la ventana está abierta, las actualizaciones de
sensores no la cierran ni reinician su zoom y desplazamiento, y la
ruta abierta y el día elegido debajo quedan intactos. Se cierra con
el botón ×, Escape o un clic fuera; el foco va al botón de cierre al
abrir y vuelve al mapa en línea al cerrar. Sin cambios de
configuración; el resto de la beta.4 no cambia.
