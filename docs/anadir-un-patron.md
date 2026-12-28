# Añadir un patrón

Hacen falta dos cambios: el dibujo, en `web/vida.js`, y su botón, en `web/index.html`. Este ejemplo añade el parpadeador, tres celdas que alternan entre horizontal y vertical.

## 1. Añade el dibujo

En `web/vida.js`, dentro de `PATRONES`:

```js
parpadeador: { rle: '3o!', nota: 'Parpadeador: alterna entre dos posiciones.' },
```

`nota` es el texto que sale debajo del tablero.

## 2. Añade el botón

En `web/index.html`, junto a los demás patrones:

```html
<button type="button" data-patron="parpadeador">Parpadeador</button>
```

El valor de `data-patron` tiene que ser igual que el nombre que has puesto en `PATRONES`.

## 3. Compruébalo

Recarga la página y pulsa el botón. Verás tres celdas vivas que alternan.

## El formato RLE

| Símbolo | Significado |
| --- | --- |
| `b` | Celda muerta |
| `o` | Celda viva |
| `$` | Fin de fila |
| `!` | Fin del patrón |
| Un número | Repite el símbolo siguiente |

Así, `bo$2bo$3o!` es el planeador:

```
. O .
. . O
O O O
```

En [LifeWiki](https://conwaylife.com/wiki/) hay muchos patrones en este formato. Copia solo el dibujo, sin las líneas que empiezan por `#` ni la que empieza por `x =`. Comprueba que sean para la regla B3/S23, la del Juego de la Vida.

El tablero tiene al menos 40 columnas y 16 filas. Si el patrón es mayor, se corta lo que sobresale.
