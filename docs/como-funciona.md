# Cómo funciona

Todo el código está en `web/vida.js` y tiene dos partes. El motor (`siguiente`, `leerRLE` y `encajar`) solo trabaja con datos. La interfaz (`montar`) se ocupa de la pantalla y de los controles. Al estar separados, las reglas se pueden probar sin navegador.

## El tablero

Las celdas se guardan en `celdas`, un `Uint8Array`: una lista de números enteros de 0 a 255. Las filas van una detrás de otra, y la celda de la columna `x` y la fila `y` está en la posición `y * columnas + x`.

`ajustar()` calcula cuántas columnas y filas caben según el ancho de la página y el tamaño elegido. Hay siempre 40 columnas como mínimo, para que quepa el cañón de Gosper, que ocupa 36.

## El recuento de vecinas

`siguiente()` recorre todas las celdas. Para cada una, dos bucles visitan el cuadrado de 3 x 3 que la rodea, se saltan el centro y suman las vivas.

## El doble tablero

`siguiente()` lee de `celdas` y escribe en `nueva`. Si usara un solo tablero, las primeras celdas cambiarían antes de que las demás las contasen, y el resultado sería otro.

## La edad de las celdas

Cada número es la edad: 0 es una celda muerta; 1, una recién nacida. Mientras vive, suma uno por generación hasta 255, el máximo de un `Uint8Array`.

`pintar()` elige el color según la edad:

| Edad | Color |
| --- | --- |
| 0 | Fondo del tablero |
| 1 | Blanco |
| De 2 a 11 | Verde |
| 12 o más | Verde oscuro |

## Los bordes unidos

Sin la opción marcada, lo que queda fuera del tablero cuenta como muerto. Con «Unir los bordes», `siguiente()` usa el resto de la división (`%`) para que cada lado continúe en el contrario.

Un patrón se puede encontrar consigo mismo al dar la vuelta. Es lo que le pasa al cañón de Gosper: sus planeadores vuelven y acaban destruyéndolo.

## Los patrones

`leerRLE()` traduce un texto en formato RLE a una lista de celdas vivas, y `cargar()` las coloca en el centro. Tienes el formato explicado en [Añadir un patrón](anadir-un-patron.md).

El tablero tiene límites, y eso cambia lo que tardan algunos patrones en calmarse. La bellota necesita [5.206 generaciones](https://conwaylife.com/wiki/Acorn) en un espacio sin bordes; aquí choca antes con ellos y termina mucho antes.

## El dibujo en pantalla

`pintar()` borra el `<canvas>` y lo vuelve a dibujar entero. Además, cuenta las celdas vivas y actualiza los contadores.

`ajustar()` adapta la resolución a la densidad de la pantalla, hasta el doble, para que las celdas salgan nítidas. `pintar()` redondea las posiciones por el mismo motivo.

## El bucle de animación

`fotograma()` se repite con `requestAnimationFrame`, que avisa antes de cada refresco de pantalla. Va sumando el tiempo que pasa, y solo llama a `avanzar()` cuando se cumple el intervalo que marca la velocidad.

Mientras dibujas, el juego espera. Si no queda ninguna celda viva, se pausa.

Si el sistema pide reducir el movimiento, la página se abre en pausa.

## El botón Atrás

Las reglas no se pueden aplicar al revés, porque tableros distintos pueden dar el mismo resultado. Por eso `guardar()` copia el tablero antes de cada cambio y `atras()` recupera la última copia. Se conservan 300.

Cada copia incluye el tamaño del tablero, la generación y el texto de debajo.

## Los cambios de tamaño

`encajar()` copia el dibujo centrado en un tablero de otro tamaño. Lo que no cabe queda fuera, pero `ajustar()` conserva el tablero original: si vuelves al tamaño anterior sin haber avanzado ni dibujado, las celdas reaparecen.
