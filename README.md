# El Juego de la Vida

El Juego de la Vida de Conway en JavaScript, sin librerías. Dibujas celdas en un tablero y cuatro reglas deciden cuáles nacen, siguen vivas o mueren.

**Pruébalo:** <https://vida.programaconjose.com/>

![El tablero con el cañón de Gosper en marcha](docs/captura.png)

Lo he hecho con ayuda de IA.

## Qué puedes hacer

- Dibujar y borrar con ratón, dedo o teclado.
- Iniciar, pausar, avanzar un paso, volver atrás, rellenar al azar y vaciar.
- Cargar seis patrones: cañón de Gosper, planeador, nave ligera, púlsar, pentominó R y bellota.
- Cambiar la velocidad y el tamaño de las celdas, y unir los bordes.
- Ver la edad de cada celda por su color.

## Ejecutarlo en tu ordenador

`web/vida.js` es un módulo de JavaScript, y los navegadores no cargan módulos desde un archivo abierto con doble clic. Hace falta un servidor local. Con Python:

```
python -m http.server 8000 --directory web
```

O con PHP:

```
php -S localhost:8000 -t web
```

Después, abre <http://localhost:8000>.

## Pasar las pruebas

Con Node.js 20 o posterior, sin instalar nada más:

```
npm test
```

## Carpetas

```
web/        La página: HTML, estilos, código y fuentes
docs/       Documentación y tutorial
tutorial/   Código final del tutorial, en versión reducida
pruebas/    Pruebas automáticas de las reglas
```

## Documentación

- [Cómo funciona](docs/como-funciona.md)
- [Controles](docs/controles.md)
- [Añadir un patrón](docs/anadir-un-patron.md)
- [Pruebas](docs/pruebas.md)
- [Tutorial: constrúyelo desde cero](docs/tutorial.md)
- [Cambios](CHANGELOG.md)

## Licencia

El código tiene licencia [MIT](LICENSE). Las fuentes Inter y JetBrains Mono conservan la suya, SIL Open Font License, incluida en `web/fuentes`.
