import test from 'node:test';
import assert from 'node:assert/strict';
import { siguiente, leerRLE, encajar, PATRONES } from '../web/vida.js';

const LADO = 60;

// Coloca un patrón a partir de la celda (20, 20) de un tablero vacío.
function tablero(rle) {
  const celdas = new Uint8Array(LADO * LADO);
  for (const [x, y] of leerRLE(rle).vivas) celdas[(y + 20) * LADO + x + 20] = 1;
  return celdas;
}

function avanzar(celdas, veces, unidos = false) {
  for (let i = 0; i < veces; i++) celdas = siguiente(celdas, LADO, LADO, unidos);
  return celdas;
}

// Lista de celdas vivas, desplazada si hace falta, para comparar sin mirar la edad.
function vivas(celdas, dx = 0, dy = 0) {
  const lista = [];
  celdas.forEach((edad, i) => {
    if (edad) lista.push(`${(i % LADO) + dx},${Math.floor(i / LADO) + dy}`);
  });
  return lista.sort();
}

test('una celda sola muere', () => {
  assert.equal(vivas(avanzar(tablero('o!'), 1)).length, 0);
});

test('un bloque no cambia', () => {
  const bloque = tablero('2o$2o!');
  assert.deepEqual(vivas(avanzar(bloque, 1)), vivas(bloque));
});

test('una celda con cuatro vecinas muere', () => {
  const cruz = avanzar(tablero('bo$3o$bo!'), 1);
  assert.equal(cruz[21 * LADO + 21], 0);
});

test('un parpadeador alterna y vuelve a su forma en 2 generaciones', () => {
  const inicio = tablero('3o!');
  assert.deepEqual(vivas(avanzar(inicio, 1)), ['21,19', '21,20', '21,21']);
  assert.deepEqual(vivas(avanzar(inicio, 2)), vivas(inicio));
});

test('el planeador avanza una celda en diagonal cada 4 generaciones', () => {
  const inicio = tablero(PATRONES.planeador.rle);
  assert.deepEqual(vivas(avanzar(inicio, 4)), vivas(inicio, 1, 1));
});

test('la nave ligera avanza dos celdas cada 4 generaciones', () => {
  const inicio = tablero(PATRONES.nave.rle);
  assert.deepEqual(vivas(avanzar(inicio, 4)), vivas(inicio, -2, 0));
});

test('el púlsar se repite cada 3 generaciones', () => {
  const inicio = tablero(PATRONES.pulsar.rle);
  assert.notDeepEqual(vivas(avanzar(inicio, 1)), vivas(inicio));
  assert.deepEqual(vivas(avanzar(inicio, 3)), vivas(inicio));
});

test('el cañón añade un planeador, de 5 celdas, cada 30 generaciones', () => {
  const inicio = tablero(PATRONES.canon.rle);
  assert.equal(vivas(inicio).length, 36);
  assert.equal(vivas(avanzar(inicio, 30)).length, 41);
  assert.equal(vivas(avanzar(inicio, 60)).length, 46);
});

test('con los bordes unidos, el planeador vuelve al punto de partida', () => {
  const inicio = tablero(PATRONES.planeador.rle);
  assert.deepEqual(vivas(avanzar(inicio, LADO * 4, true)), vivas(inicio));
});

test('la edad sube en cada generación y se queda en 255', () => {
  const bloque = tablero('2o$2o!');
  assert.equal(avanzar(bloque, 1)[20 * LADO + 20], 2);
  assert.equal(avanzar(bloque, 300)[20 * LADO + 20], 255);
});

test('calcular la generación siguiente no modifica el tablero anterior', () => {
  const inicio = tablero('3o!');
  const copia = inicio.slice();
  siguiente(inicio, LADO, LADO);
  assert.deepEqual(inicio, copia);
});

test('al agrandar y volver a reducir, el dibujo queda igual', () => {
  const pequeno = { celdas: Uint8Array.from([1, 0, 0, 1]), columnas: 2, filas: 2 };
  const grande = { celdas: encajar(pequeno, 6, 6), columnas: 6, filas: 6 };
  assert.deepEqual(encajar(grande, 2, 2), pequeno.celdas);
});
