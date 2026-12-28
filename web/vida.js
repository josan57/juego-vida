// El Juego de la Vida de Conway. Sin dependencias.
// Cada <section data-vida> de la página se convierte en un tablero.

// ---------- Motor: no sabe nada de la pantalla ----------

// Cada celda guarda su edad: 0 = muerta, 1 = recién nacida, 2, 3... = generaciones viva.
export function siguiente(celdas, columnas, filas, bordesUnidos = true) {
  const nueva = new Uint8Array(celdas.length);

  for (let y = 0; y < filas; y++) {
    for (let x = 0; x < columnas; x++) {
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
          if (celdas[vy * columnas + vx]) vecinas++;
        }
      }

      const i = y * columnas + x;
      const edad = celdas[i];
      if (edad && (vecinas === 2 || vecinas === 3)) nueva[i] = Math.min(edad + 1, 255);
      else if (!edad && vecinas === 3) nueva[i] = 1;
    }
  }
  return nueva;
}

// Lee un patrón en formato RLE, el habitual en las colecciones del Juego de la Vida:
// b = muerta, o = viva, $ = fin de fila, y un número delante repite el símbolo.
export function leerRLE(texto) {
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

export const PATRONES = {
  canon: {
    rle: '24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob2o4bobo$10bo5bo7bo$11bo3bo$12b2o!',
    nota: 'Cañón de Gosper: dispara un planeador cada 30 generaciones.',
  },
  planeador: { rle: 'bo$2bo$3o!', nota: 'Planeador: avanza una celda en diagonal cada 4 generaciones.' },
  nave: { rle: 'bo2bo$o$o3bo$4o!', nota: 'Nave ligera: avanza dos celdas en horizontal cada 4 generaciones.' },
  pulsar: {
    rle: '2b3o3b3o2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2$2b3o3b3o$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!',
    nota: 'Púlsar: repite el mismo ciclo cada 3 generaciones.',
  },
  pentomino: { rle: 'b2o$2o$bo!', nota: 'Pentominó R: cinco celdas que crecen durante cientos de generaciones.' },
  bellota: { rle: 'bo$3bo$2o2b3o!', nota: 'Bellota: siete celdas que, sin bordes, tardan 5.206 generaciones en calmarse.' },
};

// Copia un tablero, centrado, en otro de distinto tamaño. Lo que no cabe se queda fuera.
export function encajar(origen, columnas, filas) {
  const celdas = new Uint8Array(columnas * filas);
  const mx = Math.floor((columnas - origen.columnas) / 2);
  const my = Math.floor((filas - origen.filas) / 2);
  for (let y = 0; y < origen.filas; y++) {
    for (let x = 0; x < origen.columnas; x++) {
      const nx = x + mx;
      const ny = y + my;
      if (nx >= 0 && ny >= 0 && nx < columnas && ny < filas) {
        celdas[ny * columnas + nx] = origen.celdas[y * origen.columnas + x];
      }
    }
  }
  return celdas;
}

// ---------- Interfaz ----------

const HISTORIAL_MAXIMO = 300;

function montar(raiz) {
  const $ = (nombre) => raiz.querySelector(`[data-${nombre}]`);
  const lienzo = $('lienzo');
  const ctx = lienzo.getContext('2d');
  const botonMarcha = $('marcha');
  const velocidad = $('velocidad');
  const tamano = $('tamano');
  const bordes = $('bordes');
  const aviso = $('aviso');
  const voz = $('voz'); // texto oculto para lectores de pantalla
  const menosMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let columnas = 0;
  let filas = 0;
  let celdas = new Uint8Array(0);
  let generacion = 0;
  let enMarcha = false;
  let historial = [];
  let original = null; // tablero anterior al último cambio de tamaño
  let anchoAnterior = 0;
  let cursor = null; // celda elegida con el teclado
  let ultimoFotograma = 0;
  let acumulado = 0;

  function pintar() {
    const lado = lienzo.width / columnas;
    const hueco = Math.max(1, Math.round(lado * 0.12));
    ctx.fillStyle = '#0a100e';
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);

    let poblacion = 0;
    for (let y = 0; y < filas; y++) {
      for (let x = 0; x < columnas; x++) {
        const edad = celdas[y * columnas + x];
        if (edad) poblacion++;
        ctx.fillStyle = !edad ? '#141d1a' : edad === 1 ? '#eafff1' : edad < 12 ? '#4ce48f' : '#249157';
        const x0 = Math.round(x * lado);
        const y0 = Math.round(y * lado);
        ctx.fillRect(x0, y0, Math.round((x + 1) * lado) - x0 - hueco, Math.round((y + 1) * lado) - y0 - hueco);
      }
    }
    if (cursor && document.activeElement === lienzo) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, hueco);
      ctx.strokeRect(cursor.x * lado, cursor.y * lado, lado, lado);
    }

    $('generacion').textContent = generacion.toLocaleString('es-ES');
    $('poblacion').textContent = poblacion.toLocaleString('es-ES');
    $('atras').disabled = historial.length === 0;
    return poblacion;
  }

  function guardar() {
    historial.push({ celdas: celdas.slice(), columnas, filas, generacion, texto: aviso.textContent });
    if (historial.length > HISTORIAL_MAXIMO) historial.shift();
  }

  function marcha(valor) {
    enMarcha = valor;
    acumulado = 0;
    botonMarcha.textContent = valor ? 'Pausar' : 'Iniciar';
  }

  function avanzar() {
    guardar();
    celdas = siguiente(celdas, columnas, filas, bordes.checked);
    generacion++;
  }

  function sinVida() {
    marcha(false);
    aviso.textContent = 'No queda ninguna celda viva. Dibuja algunas o elige un patrón.';
  }

  function atras() {
    const anterior = historial.pop();
    if (!anterior) return;
    marcha(false);
    generacion = anterior.generacion;
    aviso.textContent = anterior.texto;
    const mismoTamano = anterior.columnas === columnas && anterior.filas === filas;
    celdas = mismoTamano ? anterior.celdas : encajar(anterior, columnas, filas);
    pintar();
  }

  function cargar(clave) {
    const { rle, nota } = PATRONES[clave];
    const { vivas, ancho, alto } = leerRLE(rle);
    const x0 = Math.floor((columnas - ancho) / 2);
    const y0 = Math.floor((filas - alto) / 2);
    guardar();
    celdas = new Uint8Array(columnas * filas);
    for (const [x, y] of vivas) {
      const cx = x0 + x;
      const cy = y0 + y;
      if (cx >= 0 && cy >= 0 && cx < columnas && cy < filas) celdas[cy * columnas + cx] = 1;
    }
    generacion = 0;
    aviso.textContent = nota;
    pintar();
  }

  // Ajusta el tablero al ancho disponible y conserva el dibujo centrado.
  function ajustar() {
    const ancho = lienzo.clientWidth;
    if (!ancho) return;
    anchoAnterior = ancho;
    const nuevasColumnas = Math.max(40, Math.floor(ancho / Number(tamano.value)));
    const alto = Math.min(Math.max(ancho * 0.5, 300), 520);
    const nuevasFilas = Math.max(16, Math.round(alto / (ancho / nuevasColumnas)));

    if (nuevasColumnas !== columnas || nuevasFilas !== filas) {
      // Si nada ha cambiado desde el último ajuste, parte del tablero original:
      // así vuelven las celdas que no cabían.
      if (original?.resultado !== celdas) original = { celdas, columnas, filas };
      celdas = encajar(original, nuevasColumnas, nuevasFilas);
      original.resultado = celdas;
      columnas = nuevasColumnas;
      filas = nuevasFilas;
      cursor = null;
    }
    const escala = Math.min(window.devicePixelRatio || 1, 2);
    lienzo.width = Math.round(ancho * escala);
    lienzo.height = Math.round((lienzo.width * filas) / columnas);
    pintar();
  }

  // Dibujar con ratón, dedo o lápiz. La primera celda decide si se pinta o se borra.
  let trazo = null;

  function celdaEn(evento) {
    const caja = lienzo.getBoundingClientRect();
    return {
      x: Math.floor(((evento.clientX - caja.left) / caja.width) * columnas),
      y: Math.floor(((evento.clientY - caja.top) / caja.height) * filas),
    };
  }

  function poner(x, y, valor) {
    original = null;
    if (x >= 0 && y >= 0 && x < columnas && y < filas) celdas[y * columnas + x] = valor;
  }

  lienzo.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    lienzo.setPointerCapture(e.pointerId);
    const { x, y } = celdaEn(e);
    guardar();
    trazo = { x, y, valor: celdas[y * columnas + x] ? 0 : 1 };
    cursor = null;
    poner(x, y, trazo.valor);
    pintar();
  });

  lienzo.addEventListener('pointermove', (e) => {
    if (!trazo) return;
    const { x, y } = celdaEn(e);
    // Rellena el camino para que un movimiento rápido no deje huecos.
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

  for (const tipo of ['pointerup', 'pointercancel']) {
    lienzo.addEventListener(tipo, () => { trazo = null; });
  }

  const centro = () => ({ x: columnas >> 1, y: filas >> 1 });

  function decirCelda() {
    const viva = celdas[cursor.y * columnas + cursor.x];
    voz.textContent = `Columna ${cursor.x + 1}, fila ${cursor.y + 1}, ${viva ? 'viva' : 'muerta'}`;
  }

  // Al llegar con el tabulador se ve en qué celda estás.
  lienzo.addEventListener('focus', () => {
    if (!lienzo.matches(':focus-visible')) return;
    cursor ??= centro();
    pintar();
  });

  lienzo.addEventListener('keydown', (e) => {
    const flechas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (flechas[e.key]) {
      const [dx, dy] = flechas[e.key];
      cursor ??= centro();
      cursor.x = (cursor.x + dx + columnas) % columnas;
      cursor.y = (cursor.y + dy + filas) % filas;
      decirCelda();
    } else if (e.key === 'Enter') {
      cursor ??= centro();
      guardar();
      poner(cursor.x, cursor.y, celdas[cursor.y * columnas + cursor.x] ? 0 : 1);
      decirCelda();
    } else if (e.key === ' ') {
      marcha(!enMarcha);
    } else {
      return;
    }
    e.preventDefault();
    pintar();
  });
  lienzo.addEventListener('blur', pintar);

  botonMarcha.addEventListener('click', () => marcha(!enMarcha));
  $('paso').addEventListener('click', () => {
    marcha(false);
    avanzar();
    if (pintar() === 0) sinVida();
  });
  $('atras').addEventListener('click', atras);
  $('azar').addEventListener('click', () => {
    guardar();
    celdas = Uint8Array.from({ length: columnas * filas }, () => (Math.random() < 0.25 ? 1 : 0));
    generacion = 0;
    aviso.textContent = 'Tablero al azar, con una de cada cuatro celdas viva.';
    pintar();
    marcha(true);
  });
  $('vaciar').addEventListener('click', () => {
    guardar();
    marcha(false);
    celdas = new Uint8Array(columnas * filas);
    generacion = 0;
    aviso.textContent = 'Tablero vacío. Pulsa o arrastra para dibujar.';
    pintar();
  });
  tamano.addEventListener('change', ajustar);
  raiz.querySelectorAll('[data-patron]').forEach((boton) => {
    boton.addEventListener('click', () => {
      cargar(boton.dataset.patron);
      marcha(true);
    });
  });

  function fotograma(ahora) {
    const delta = Math.min(ahora - ultimoFotograma, 200);
    ultimoFotograma = ahora;
    if (enMarcha && !trazo) {
      acumulado += delta;
      const intervalo = 1000 / Number(velocidad.value);
      if (acumulado >= intervalo) {
        acumulado %= intervalo;
        avanzar();
        if (pintar() === 0) sinVida();
      }
    }
    requestAnimationFrame(fotograma);
  }

  ajustar();
  cargar('canon');
  historial = [];
  pintar();
  marcha(!menosMovimiento);
  new ResizeObserver(() => {
    if (lienzo.clientWidth !== anchoAnterior) ajustar();
  }).observe(lienzo);
  requestAnimationFrame(fotograma);
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-vida]').forEach(montar);
