# VE Builder Card 1.17.0-beta.4

## English

The trip route map now draws over **OpenTopoMap** tiles instead of
`tile.openstreetmap.org`, whose tile usage policy blocks this use with
403 "Access blocked" images (seen on desktop Home Assistant while the
same route loaded on mobile). OpenTopoMap allows embedding its tiles
without an account or API key — CARTO's basemaps were considered, but
they now require an API key, and OpenFreeMap serves vector tiles only,
which this dependency-free SVG map cannot draw.

Tiles come from the `a`/`b`/`c.tile.opentopomap.org` subdomains, zoom
is capped at the provider's maximum of 17, and the tile count cap is
unchanged. Attribution under the map now reads "Map data ©
OpenStreetMap contributors, SRTM · Map style © OpenTopoMap (CC-BY-SA)"
with links. Privacy is unchanged in kind: OpenTopoMap receives the
area of the route being viewed (tile coordinates only), and
coordinates are never stored in the configuration or exports. A tile
that fails to load — offline or a provider error — is now removed, so
the route stays readable over the neutral background instead of
showing broken or blocked images. Everything else from beta.3 is
unchanged, including the latitude/longitude route map and the day
picker.

## Español

El mapa de ruta de cada viaje se dibuja ahora sobre teselas de
**OpenTopoMap** en lugar de `tile.openstreetmap.org`, cuya política de
uso de teselas bloquea este uso con imágenes 403 «Access blocked»
(visto en Home Assistant de escritorio mientras la misma ruta cargaba
en el móvil). OpenTopoMap permite incrustar sus teselas sin cuenta ni
clave API: se valoraron los mapas base de CARTO, pero ahora exigen
clave API, y OpenFreeMap solo sirve teselas vectoriales, que este mapa
SVG sin dependencias no puede dibujar.

Las teselas vienen de los subdominios `a`/`b`/`c.tile.opentopomap.org`,
el zoom se limita al máximo del proveedor, 17, y el tope de teselas no
cambia. La atribución bajo el mapa dice ahora «Map data © OpenStreetMap
contributors, SRTM · Map style © OpenTopoMap (CC-BY-SA)», con enlaces.
La privacidad no cambia en esencia: OpenTopoMap recibe la zona de la
ruta que estás viendo (solo coordenadas de tesela) y las coordenadas
nunca se guardan en la configuración ni en las exportaciones. Una
tesela que no carga —sin conexión o por error del proveedor— se retira
ahora, así la ruta se sigue leyendo sobre el fondo neutro en lugar de
mostrar imágenes rotas o bloqueadas. El resto de la beta.3 no cambia,
incluidos el mapa de ruta por latitud/longitud y el selector de día.
