const STORAGE_KEY = 'nebula_cart';

// Cargamos el estado inicial desde localStorage o iniciamos vacío
let carrito = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

/**
 * Guarda el estado actual del carrito en localStorage
 */
function guardarCarrito() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(carrito));
}

/**
 * Devuelve una copia del carrito actual
 */
export function obtenerCarrito() {
  return [...carrito];
}

/**
 * Agrega un producto o incrementa su cantidad si ya existe
 * @param {Object} producto - Objeto del catálogo
 */
export function agregarAlCarrito(producto) {
  const itemExistente = carrito.find(item => item.id === producto.id);

  if (itemExistente) {
    itemExistente.cantidad += 1;
  } else {
    carrito.push({
      id: producto.id,
      nombre: producto.nombre,
      precio: producto.precio,
      imagen: producto.imagen,
      cantidad: 1
    });
  }

  guardarCarrito();
}

/**
 * Modifica la cantidad de un producto (+1 o -1)
 * Si la cantidad llega a 0, lo elimina del carrito
 */
export function cambiarCantidad(id, delta) {
  const index = carrito.findIndex(item => item.id === id);
  if (index === -1) return;

  carrito[index].cantidad += delta;

  if (carrito[index].cantidad <= 0) {
    carrito.splice(index, 1);
  }

  guardarCarrito();
}

/**
 * Elimina un producto por completo sin importar su cantidad
 */
export function eliminarDelCarrito(id) {
  carrito = carrito.filter(item => item.id !== id);
  guardarCarrito();
}

/**
 * Calcula la suma total en pesos y el número total de unidades
 */
export function obtenerResumenCarrito() {
  return carrito.reduce(
    (acumulado, item) => {
      acumulado.totalUnidades += item.cantidad;
      acumulado.totalPrecio += item.precio * item.cantidad;
      return acumulado;
    },
    { totalUnidades: 0, totalPrecio: 0 }
  );
}