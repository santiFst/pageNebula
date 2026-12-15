const STORAGE_KEY = 'nebula_carrito';

export function obtenerCarrito() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    const parsed = data ? JSON.parse(data) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Error leyendo carrito:', error);
    return [];
  }
}

export function guardarCarrito(carrito) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(carrito));
}

export function agregarAlCarrito(producto) {
  const carrito = obtenerCarrito();
  const existente = carrito.find(item => item.id === producto.id);
  const limiteStock = Number(producto.maxStock) > 0 ? Number(producto.maxStock) : 99;

  if (existente) {
    existente.maxStock = limiteStock;
    if (existente.cantidad < limiteStock) {
      existente.cantidad += 1;
    } else {
      alert(`Solo hay ${limiteStock} unidades disponibles de ${producto.nombre}.`);
    }
  } else {
    carrito.push({
      id: producto.id,
      nombre: producto.nombre,
      precio: Number(producto.precio),
      imagen: producto.imagen,
      cantidad: 1,
      maxStock: limiteStock
    });
  }

  guardarCarrito(carrito);
  return carrito;
}

export function cambiarCantidad(id, delta) {
  let carrito = obtenerCarrito();
  const item = carrito.find(i => i.id === id);

  if (item) {
    const limiteStock = Number(item.maxStock) > 0 ? Number(item.maxStock) : 99;
    const nuevaCantidad = Number(item.cantidad) + Number(delta);

    if (delta > 0 && nuevaCantidad > limiteStock) {
      return carrito;
    }

    if (nuevaCantidad <= 0) {
      carrito = carrito.filter(i => i.id !== id);
    } else {
      item.cantidad = nuevaCantidad;
    }
  }

  guardarCarrito(carrito);
  return carrito;
}

export function eliminarDelCarrito(id) {
  const carrito = obtenerCarrito().filter(i => i.id !== id);
  guardarCarrito(carrito);
  return carrito;
}

export function obtenerResumenCarrito() {
  const carrito = obtenerCarrito();
  const totalUnidades = carrito.reduce((acc, item) => acc + Number(item.cantidad), 0);
  const totalPrecio = carrito.reduce((acc, item) => acc + Number(item.precio) * Number(item.cantidad), 0);
  return { totalUnidades, totalPrecio };
}