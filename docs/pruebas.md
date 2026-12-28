# Pruebas

## Automáticas

Están en `pruebas/reglas.test.js` y se ejecutan con `npm test`. Usan las funciones reales de `web/vida.js`.

| Prueba | Resultado esperado |
| --- | --- |
| Una celda sola | Muere en la generación siguiente. |
| Un bloque de 2 x 2 | No cambia. |
| Una celda con cuatro vecinas | Muere. |
| Un parpadeador | Cambia de posición y vuelve a la suya en 2 generaciones. |
| El planeador | Avanza una celda en diagonal cada 4 generaciones. |
| La nave ligera | Avanza dos celdas cada 4 generaciones. |
| El púlsar | Se repite cada 3 generaciones. |
| El cañón de Gosper | Pasa de 36 a 41 celdas en 30 generaciones, y a 46 en 60. |
| El planeador con los bordes unidos | Da la vuelta y regresa a su sitio. |
| La edad | Sube de uno en uno y se queda en 255. |
| El doble tablero | Calcular la generación siguiente no toca la anterior. |
| Agrandar y reducir | El dibujo queda igual. |

## A mano, en el navegador

1. Pulsa «Vaciar» y dibuja un cuadrado de 2 x 2. Pulsa «Un paso»: no cambia.
2. Vacía, dibuja tres celdas en fila y pulsa «Un paso» dos veces: se ponen en vertical y vuelven.
3. Carga el planeador con «Unir los bordes» marcado: sale por un lado y entra por el contrario.
4. Pulsa «Vaciar» y después «Atrás»: vuelve el dibujo, con su texto.
5. Pausa, cambia a celdas grandes y vuelve a medianas: el dibujo no pierde celdas.
6. Llega al tablero con el tabulador, muévete con las flechas y pulsa Intro.
