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

let enMarcha = false;
let intervalo = 1000 / 12;
let anterior = 0;
let acumulado = 0;

const historial = [];

function guardar() {
  historial.push({ celdas: celdas.slice(), columnas, filas, generacion });
  if (historial.length > 300) historial.shift();
}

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

$('atras').addEventListener('click', () => {
  const previo = historial.pop();
  if (!previo) return;
  marcha(false);
  celdas = encajar(previo, columnas, filas);
  generacion = previo.generacion;
  pintar();
});
