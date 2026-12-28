# Construye el Juego de la Vida desde cero

## Qué vas a montar

Un tablero en el que dibujas celdas y las ves evolucionar, con patrones, velocidad ajustable y botón para volver atrás. Es una versión reducida de [mi proyecto](https://vida.programaconjose.com/): las reglas y los colores son los mismos, y te aviso donde he simplificado el código.

Necesitas un navegador actual, un editor de texto y saber lo básico de HTML y JavaScript: variables, funciones y bucles. No hay que instalar nada más.

Crea una carpeta con tres archivos vacíos: `index.html`, `estilo.css` y `vida.js`. En cada paso, añade el código al final de `vida.js`, salvo que te diga otra cosa.

## Paso 1: la página y el tablero

En `index.html` van el tablero y todos los controles. Los botones no harán nada todavía.

```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Juego de la Vida</title>
  <link rel="stylesheet" href="estilo.css">
  <script src="vida.js" defer></script>
</head>
<body>
  <h1>El Juego de la Vida</h1>

  <canvas id="lienzo" width="960" height="480" tabindex="0" role="application"
    aria-label="Tablero. Flechas para moverte, Intro para cambiar una celda y espacio para iniciar o pausar."></canvas>
  <p>Generación <b id="generacion">0</b> · Vivas <b id="poblacion">0</b></p>

  <p>
    <button id="marcha">Iniciar</button>
    <button id="atras">Atrás</button>
    <button id="paso">Un paso</button>
    <button id="azar">Al azar</button>
    <button id="vaciar">Vaciar</button>
  </p>
  <p>
    <button data-patron="canon">Cañón de Gosper</button>
    <button data-patron="planeador">Planeador</button>
    <button data-patron="pulsar">Púlsar</button>
  </p>
  <p>
    <label>Velocidad <input id="velocidad" type="range" min="1" max="30" value="12"></label>
    <label>Celdas
      <select id="tamano">
        <option value="10">Pequeñas</option>
        <option value="15" selected>Medianas</option>
        <option value="24">Grandes</option>
      </select>
    </label>
    <label><input id="bordes" type="checkbox"> Unir los bordes</label>
  </p>
</body>
</html>
```

En `estilo.css`:

```css
body {
  max-width: 960px;
  margin: 0 auto;
  padding: 24px 16px;
  background: #0c1512;
  color: #f0f5f1;
  font: 17px/1.6 system-ui, sans-serif;
}
canvas {
  display: block;
  width: 100%;
  cursor: crosshair;
  touch-action: none;
}
button, select {
  min-height: 44px;
  padding: 0 14px;
  border: 2px solid #4ce48f;
  background: #0c1512;
  color: #4ce48f;
  font: inherit;
  cursor: pointer;
}
b { color: #4ce48f; }
label { margin-right: 16px; }
:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
```

**Por qué así.** `<canvas>` es una superficie en la que se dibuja con JavaScript. Pintar miles de cuadrados ahí cuesta menos que crear miles de elementos HTML. `defer` hace que el script espere a que la página esté leída, y `touch-action: none` evita que el dedo mueva la página mientras dibujas.

**Compruébalo.** Abre `index.html` con doble clic. Verás el título y los controles; el tablero aún es un hueco vacío.

**Error habitual.** Si quitas `defer`, el script se ejecuta antes de que exista el tablero y fallará en el paso siguiente.

## Paso 2: guardar las celdas

```js
const $ = (id) => document.getElementById(id);
const lienzo = $('lienzo');
const ctx = lienzo.getContext('2d');

let columnas = 64;
let filas = 32;
let celdas = new Uint8Array(columnas * filas);
let generacion = 0;

function indice(x, y) {
  return y * columnas + x;
}
```

**Por qué así.** Un `Uint8Array` es una lista de números enteros de 0 a 255 que empieza llena de ceros. Guardo todo el tablero en una sola lista, fila tras fila, y `indice()` traduce columna y fila a su posición. Cada número es la edad de la celda: 0 si está muerta, 1 si acaba de nacer y así en adelante.

**Compruébalo.** Recarga, abre la consola del navegador (F12) y escribe:

```text
indice(3, 2)
```

Tiene que responder `131`: dos filas de 64 celdas, más 3.

**Error habitual.** Escribir `x * columnas + y`. El dibujo saldría girado.

## Paso 3: contar las ocho vecinas

```js
let bordesUnidos = false;

function contarVecinas(x, y) {
  let vecinas = 0;

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      let vx = x + dx;
      let vy = y + dy;

      if (bordesUnidos) {
        vx = (vx + columnas) % columnas;
        vy = (vy + filas) % filas;
      } else if (vx < 0 || vy < 0 || vx >= columnas || vy >= filas) {
        continue;
      }
      if (celdas[indice(vx, vy)]) vecinas++;
    }
  }
  return vecinas;
}
```

**Por qué así.** Los dos bucles recorren el cuadrado de 3 x 3 que rodea a la celda y se saltan el centro. Con los bordes separados, lo que queda fuera del tablero no cuenta. Con los bordes unidos, el operador `%` (el resto de una división) lleva la columna -1 a la última, y la que se pasa por la derecha a la primera.

En mi proyecto, este recuento está dentro de `siguiente()`. Aquí lo he separado para que puedas probarlo solo.

**Compruébalo.** En la consola:

```text
celdas[indice(5, 5)] = 1
contarVecinas(6, 5)
contarVecinas(5, 5)
```

Las dos últimas respuestas son `1` y `0`: una celda no es vecina de sí misma.

**Error habitual.** Olvidar el `continue` del centro. Cada celda viva se contaría a sí misma.

## Paso 4: aplicar las reglas en un tablero nuevo

```js
function siguiente() {
  const nueva = new Uint8Array(celdas.length);

  for (let y = 0; y < filas; y++) {
    for (let x = 0; x < columnas; x++) {
      const i = indice(x, y);
      const vecinas = contarVecinas(x, y);
      const edad = celdas[i];

      if (edad && (vecinas === 2 || vecinas === 3))
        nueva[i] = Math.min(edad + 1, 255);
      else if (!edad && vecinas === 3)
        nueva[i] = 1;
    }
  }
  return nueva;
}
```

**Por qué así.** El primer `if` mantiene viva a la celda que tiene dos o tres vecinas, y le suma uno a su edad. El segundo hace nacer a la que tiene tres justas. Las que mueren no necesitan código, porque el tablero nuevo ya empieza a cero. `Math.min` frena la edad en 255: si pasara de ahí, un `Uint8Array` volvería a 0 y la celda moriría de golpe.

Todas las celdas cambian a la vez. Por eso leo de `celdas` y escribo en `nueva`.

**Compruébalo.** Recarga y prueba en la consola un parpadeador, tres celdas en fila que alternan entre horizontal y vertical:

```text
[4, 5, 6].forEach((x) => { celdas[indice(x, 5)] = 1 })
celdas = siguiente()
[4, 5, 6].map((y) => celdas[indice(5, y)])
```

La respuesta es `[1, 2, 1]`: la fila se ha puesto en vertical y la celda del centro es la única que ya existía.

**Error habitual.** Escribir el resultado en el mismo tablero. Las primeras celdas cambiarían antes de que las siguientes las contasen, y las figuras se deshacen.

## Paso 5: dibujar y colorear por edad

```js
let cursor = null;

function colorDe(edad) {
  if (!edad) return '#141d1a';
  if (edad === 1) return '#eafff1';
  return edad < 12 ? '#4ce48f' : '#249157';
}

function pintar() {
  const lado = lienzo.width / columnas;
  let poblacion = 0;

  ctx.fillStyle = '#0a100e';
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);

  for (let y = 0; y < filas; y++) {
    for (let x = 0; x < columnas; x++) {
      const edad = celdas[indice(x, y)];
      if (edad) poblacion++;
      ctx.fillStyle = colorDe(edad);
      ctx.fillRect(x * lado, y * lado, lado - 1, lado - 1);
    }
  }

  if (cursor) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(cursor.x * lado, cursor.y * lado, lado, lado);
  }

  $('generacion').textContent = generacion;
  $('poblacion').textContent = poblacion;
}

pintar();
```

**Por qué así.** En cada pasada se borra todo y se vuelve a pintar, sin llevar la cuenta de qué ha cambiado. El píxel que resto a cada lado deja ver el fondo y forma la cuadrícula. `cursor` guardará la celda elegida con el teclado; de momento está vacío.

He simplificado una cosa: mi proyecto adapta la resolución a cada pantalla para que el dibujo salga más nítido.

**Compruébalo.** Recarga: ya se ve la cuadrícula. En la consola:

```text
[4, 5, 6].forEach((x) => { celdas[indice(x, 5)] = 1 })
pintar()
celdas = siguiente(); pintar()
```

Aparecen tres celdas blancas en fila y luego se ponen en vertical, con la del centro verde.

**Error habitual.** Cambiar `celdas` y no llamar a `pintar()`. Los datos están bien, pero la pantalla enseña los de antes.

## Paso 6: animar, pausar y avanzar un paso

```js
let enMarcha = false;
let intervalo = 1000 / 12;
let anterior = 0;
let acumulado = 0;

function guardar() {}

function marcha(valor) {
  enMarcha = valor;
  acumulado = 0;
  $('marcha').textContent = valor ? 'Pausar' : 'Iniciar';
}

function avanzar() {
  guardar();
  celdas = siguiente();
  generacion++;
  pintar();
}

function fotograma(ahora) {
  const delta = Math.min(ahora - anterior, 200);
  anterior = ahora;
  if (enMarcha) {
    acumulado += delta;
    if (acumulado >= intervalo) {
      acumulado %= intervalo;
      avanzar();
    }
  }
  requestAnimationFrame(fotograma);
}
requestAnimationFrame(fotograma);

$('marcha').addEventListener('click', () => marcha(!enMarcha));

$('paso').addEventListener('click', () => {
  marcha(false);
  avanzar();
});

$('azar').addEventListener('click', () => {
  guardar();
  celdas = Uint8Array.from({ length: columnas * filas }, () => (Math.random() < 0.25 ? 1 : 0));
  generacion = 0;
  pintar();
  marcha(true);
});

$('vaciar').addEventListener('click', () => {
  guardar();
  marcha(false);
  celdas = new Uint8Array(columnas * filas);
  generacion = 0;
  pintar();
});
```

**Por qué así.** `requestAnimationFrame` avisa cada vez que la pantalla se va a refrescar, normalmente unas 60 veces por segundo. Sumo el tiempo transcurrido y solo avanzo cuando se cumple el intervalo, así la velocidad no depende de la pantalla. `guardar()` está vacía a propósito: la completarás en el paso 10.

**Compruébalo.** Pulsa «Al azar». El tablero cobra vida y el contador sube. Pulsa «Pausar» y después «Un paso»: avanza una sola generación.

**Error habitual.** Llamar a `avanzar()` en cada fotograma, sin mirar el tiempo. En una pantalla de 144 Hz iría más del doble de rápido que en una de 60.

## Paso 7: dibujar con ratón, dedo y teclado

```js
let trazo = null;

function celdaEn(evento) {
  const caja = lienzo.getBoundingClientRect();
  return {
    x: Math.floor(((evento.clientX - caja.left) / caja.width) * columnas),
    y: Math.floor(((evento.clientY - caja.top) / caja.height) * filas),
  };
}

function poner(x, y, valor) {
  if (x >= 0 && y >= 0 && x < columnas && y < filas) celdas[indice(x, y)] = valor;
}

lienzo.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  lienzo.setPointerCapture(e.pointerId);
  const { x, y } = celdaEn(e);
  guardar();
  trazo = { x, y, valor: celdas[indice(x, y)] ? 0 : 1 };
  cursor = null;
  poner(x, y, trazo.valor);
  pintar();
});

lienzo.addEventListener('pointermove', (e) => {
  if (!trazo) return;
  const { x, y } = celdaEn(e);
  const pasos = Math.max(Math.abs(x - trazo.x), Math.abs(y - trazo.y));
  for (let i = 1; i <= pasos; i++) {
    poner(
      Math.round(trazo.x + ((x - trazo.x) * i) / pasos),
      Math.round(trazo.y + ((y - trazo.y) * i) / pasos),
      trazo.valor,
    );
  }
  trazo.x = x;
  trazo.y = y;
  pintar();
});

lienzo.addEventListener('pointerup', () => { trazo = null; });
lienzo.addEventListener('pointercancel', () => { trazo = null; });

lienzo.addEventListener('keydown', (e) => {
  const flechas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  cursor ??= { x: columnas >> 1, y: filas >> 1 };

  if (flechas[e.key]) {
    const [dx, dy] = flechas[e.key];
    cursor.x = (cursor.x + dx + columnas) % columnas;
    cursor.y = (cursor.y + dy + filas) % filas;
  } else if (e.key === 'Enter') {
    guardar();
    poner(cursor.x, cursor.y, celdas[indice(cursor.x, cursor.y)] ? 0 : 1);
  } else if (e.key === ' ') {
    marcha(!enMarcha);
  } else {
    return;
  }
  e.preventDefault();
  pintar();
});
```

**Por qué así.** Los eventos `pointer` sirven para ratón, dedo y lápiz con el mismo código. La primera celda decide si el trazo pinta o borra. Si mueves deprisa, el navegador se salta posiciones, así que el bucle rellena el camino entre dos puntos. `preventDefault()` evita que las flechas y el espacio desplacen la página.

En esta versión he quitado los avisos para lectores de pantalla y la pausa mientras dibujas, que sí están en mi proyecto.

**Compruébalo.** Arrastra por el tablero y sale una línea; repite empezando sobre una celda viva y se borra. Después, muévete con las flechas y pulsa Intro.

**Error habitual.** Usar `clientX` sin restar la posición del tablero. Las celdas aparecen lejos del puntero.

## Paso 8: añadir patrones

```js
const PATRONES = {
  canon: '24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob2o4bobo$10bo5bo7bo$11bo3bo$12b2o!',
  planeador: 'bo$2bo$3o!',
  pulsar: '2b3o3b3o2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2$2b3o3b3o$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!',
};

function leerRLE(texto) {
  const vivas = [];
  let x = 0;
  let y = 0;
  let ancho = 0;
  for (const [, numero, simbolo] of texto.matchAll(/(\d*)([bo$])/g)) {
    const veces = Number(numero) || 1;
    if (simbolo === '$') {
      y += veces;
      x = 0;
      continue;
    }
    if (simbolo === 'o') for (let i = 0; i < veces; i++) vivas.push([x + i, y]);
    x += veces;
    ancho = Math.max(ancho, x);
  }
  return { vivas, ancho, alto: y + 1 };
}

function cargar(clave) {
  const { vivas, ancho, alto } = leerRLE(PATRONES[clave]);
  const x0 = Math.floor((columnas - ancho) / 2);
  const y0 = Math.floor((filas - alto) / 2);
  guardar();
  celdas = new Uint8Array(columnas * filas);
  for (const [x, y] of vivas) poner(x0 + x, y0 + y, 1);
  generacion = 0;
  pintar();
}

document.querySelectorAll('[data-patron]').forEach((boton) => {
  boton.addEventListener('click', () => {
    cargar(boton.dataset.patron);
    marcha(true);
  });
});

cargar('canon');
```

**Por qué así.** RLE es el formato habitual para compartir patrones: `b` es una celda muerta, `o` una viva, `$` salta de fila y el número de delante repite. `bo$2bo$3o!` es el planeador. Puedes copiar otros de [LifeWiki](https://conwaylife.com/wiki/), sin la línea que empieza por `x =`.

**Compruébalo.** Recarga y pulsa «Iniciar». El cañón lanza un planeador cada 30 generaciones.

**Error habitual.** Borrar el número de un salto como `2$`. Desaparece la fila vacía y el púlsar ya no funciona.

## Paso 9: velocidad, tamaño y bordes unidos

```js
$('velocidad').addEventListener('input', () => {
  intervalo = 1000 / Number($('velocidad').value);
});

$('bordes').addEventListener('change', () => {
  bordesUnidos = $('bordes').checked;
});

function encajar(origen, nuevasColumnas, nuevasFilas) {
  const nuevas = new Uint8Array(nuevasColumnas * nuevasFilas);
  const mx = Math.floor((nuevasColumnas - origen.columnas) / 2);
  const my = Math.floor((nuevasFilas - origen.filas) / 2);
  for (let y = 0; y < origen.filas; y++) {
    for (let x = 0; x < origen.columnas; x++) {
      const nx = x + mx;
      const ny = y + my;
      if (nx >= 0 && ny >= 0 && nx < nuevasColumnas && ny < nuevasFilas) {
        nuevas[ny * nuevasColumnas + nx] = origen.celdas[y * origen.columnas + x];
      }
    }
  }
  return nuevas;
}

$('tamano').addEventListener('change', () => {
  const lado = Number($('tamano').value);
  const nuevasColumnas = lienzo.width / lado;
  const nuevasFilas = lienzo.height / lado;
  celdas = encajar({ celdas, columnas, filas }, nuevasColumnas, nuevasFilas);
  columnas = nuevasColumnas;
  filas = nuevasFilas;
  cursor = null;
  pintar();
});
```

**Por qué así.** Cambiar el tamaño de las celdas es cambiar cuántas caben. `encajar()` copia el dibujo en el centro del tablero nuevo. Los tres tamaños dividen 960 y 480 sin decimales, así que las columnas y las filas siempre son números enteros.

Al pasar a celdas grandes se pierde lo que queda fuera. Mi proyecto lo recupera si vuelves al tamaño anterior sin haber avanzado ni dibujado.

**Compruébalo.** Elige «Planeador», marca «Unir los bordes» y sube la velocidad: sale por un lado y entra por el contrario. Con el cañón, sus propios planeadores dan la vuelta y acaban rompiéndolo.

**Error habitual.** Cambiar `columnas` antes de copiar las celdas. Las posiciones de la lista ya no corresponden y el dibujo se descoloca.

## Paso 10: volver atrás

Busca la línea `function guardar() {}` del paso 6 y sustitúyela por esto:

```js
// Sustituye a la función vacía del paso 6
const historial = [];

function guardar() {
  historial.push({ celdas: celdas.slice(), columnas, filas, generacion });
  if (historial.length > 300) historial.shift();
}
```

Y añade al final de `vida.js`:

```js
$('atras').addEventListener('click', () => {
  const previo = historial.pop();
  if (!previo) return;
  marcha(false);
  celdas = encajar(previo, columnas, filas);
  generacion = previo.generacion;
  pintar();
});
```

**Por qué así.** Las reglas no se pueden aplicar al revés, porque tableros distintos pueden acabar en el mismo resultado. La solución es guardar una copia antes de cada cambio. El límite de 300 evita que la memoria crezca sin parar.

**Compruébalo.** Recarga, pulsa «Un paso» tres veces y «Atrás» otras tres. Vuelves a la generación 0. También deshace un trazo o un «Vaciar».

**Error habitual.** Guardar `celdas` sin `.slice()`. No sería una copia, sino la misma lista, y al dibujar cambiarías también el historial.

## El resultado

Ya tienes el juego completo. El código final del tutorial está en la carpeta [`tutorial`](https://github.com/josan57/juego-vida/tree/main/tutorial) del repositorio, y la versión de mi web, en la carpeta [`web`](https://github.com/josan57/juego-vida/tree/main/web).
