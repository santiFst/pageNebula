import { productos } from './data/productos.js';
import { formatearMoneda } from './utils/formatters.js';
import {
  obtenerCarrito,
  agregarAlCarrito,
  cambiarCantidad,
  eliminarDelCarrito,
  obtenerResumenCarrito
} from './cart.js';

// Referencias a elementos del DOM
const catalogoGrid = document.getElementById('catalogo-grid');
const botonesFiltro = document.querySelectorAll('.filter-btn');

// Referencias del Carrito
const btnAbrirCarrito = document.getElementById('btn-abrir-carrito');
const btnCerrarCarrito = document.getElementById('btn-cerrar-carrito');
const cartDrawer = document.getElementById('cart-drawer');
const cartOverlay = document.getElementById('cart-overlay');
const cartItemsContainer = document.getElementById('cart-items');
const contadorCarrito = document.getElementById('contador-carrito');
const cartTotalPrecio = document.getElementById('cart-total-precio');

/**
 * Abre o cierra el panel lateral del carrito
 */
function toggleCarrito(abrir) {
  if (abrir) {
    cartDrawer.classList.add('open');
    cartOverlay.classList.remove('hidden');
  } else {
    cartDrawer.classList.remove('open');
    cartOverlay.classList.add('hidden');
  }
}

/**
 * Renderiza el contenido actual del carrito y actualiza totales
 */
function actualizarInterfazCarrito() {
  const items = obtenerCarrito();
  const { totalUnidades, totalPrecio } = obtenerResumenCarrito();

  // Actualizar badge superior y total inferior
  contadorCarrito.textContent = totalUnidades;
  cartTotalPrecio.textContent = formatearMoneda(totalPrecio);

  if (items.length === 0) {
    cartItemsContainer.innerHTML = `<p class="cart-empty">Tu carrito está vacío.<br>Agrega dispositivos del catálogo para comenzar.</p>`;
    return;
  }

  cartItemsContainer.innerHTML = items.map(item => `
    <div class="cart-item">
      <img src="${item.imagen}" alt="${item.nombre}">
      <div class="cart-item-info">
        <h4 class="cart-item-title">${item.nombre}</h4>
        <span class="cart-item-price">${formatearMoneda(item.precio * item.cantidad)}</span>
        <div class="cart-item-controls">
          <button class="qty-btn" data-action="restar" data-id="${item.id}">-</button>
          <span>${item.cantidad}</span>
          <button class="qty-btn" data-action="sumar" data-id="${item.id}">+</button>
          <button class="remove-btn" data-action="eliminar" data-id="${item.id}">Eliminar</button>
        </div>
      </div>
    </div>
  `).join('');
}

/**
 * Renderiza una lista de productos dentro de la grilla HTML
 */
function renderizarCatalogo(listaProductos) {
  if (listaProductos.length === 0) {
    catalogoGrid.innerHTML = `<p class="empty-msg">No hay dispositivos disponibles en esta categoría por el momento.</p>`;
    return;
  }

  catalogoGrid.innerHTML = listaProductos.map(producto => `
    <article class="product-card">
      <div class="product-badge">${producto.estado}</div>
      <div class="product-image">
        <img src="${producto.imagen}" alt="${producto.nombre}" loading="lazy">
      </div>
      <div class="product-info">
        <span class="product-brand">${producto.marca}</span>
        <h3 class="product-title">${producto.nombre}</h3>
        <p class="product-specs">${producto.especificaciones}</p>
        <div class="product-bottom">
          <span class="product-price">${formatearMoneda(producto.precio)}</span>
          <button 
            class="btn-add" 
            data-id="${producto.id}"
            ${!producto.disponible ? 'disabled' : ''}
          >
            ${producto.disponible ? 'Agregar' : 'Agotado'}
          </button>
        </div>
      </div>
    </article>
  `).join('');
}

/**
 * Configura los eventos de clic para filtrar por categoría
 */
function inicializarFiltros() {
  botonesFiltro.forEach(boton => {
    boton.addEventListener('click', (e) => {
      botonesFiltro.forEach(btn => btn.classList.remove('active'));
      e.target.classList.add('active');

      const categoriaSeleccionada = e.target.dataset.categoria;
      
      if (categoriaSeleccionada === 'todos') {
        renderizarCatalogo(productos);
      } else {
        const filtrados = productos.filter(
          item => item.categoria.toLowerCase() === categoriaSeleccionada.toLowerCase()
        );
        renderizarCatalogo(filtrados);
      }
    });
  });
}

/**
 * Configura todos los listeners de interacción (Delegación de eventos)
 */
function inicializarEventos() {
  // Abrir y cerrar carrito
  btnAbrirCarrito.addEventListener('click', () => toggleCarrito(true));
  btnCerrarCarrito.addEventListener('click', () => toggleCarrito(false));
  cartOverlay.addEventListener('click', () => toggleCarrito(false));

  // Agregar producto desde el catálogo (Delegación)
  catalogoGrid.addEventListener('click', (e) => {
    const btnAgregar = e.target.closest('.btn-add');
    if (!btnAgregar) return;

    const idProducto = btnAgregar.dataset.id;
    const productoEncontrado = productos.find(p => p.id === idProducto);
    
    if (productoEncontrado) {
      agregarAlCarrito(productoEncontrado);
      actualizarInterfazCarrito();
      toggleCarrito(true); // Abre el carrito automáticamente para dar feedback inmediato
    }
  });

  // Controles dentro del carrito (+, -, Eliminar)
  cartItemsContainer.addEventListener('click', (e) => {
    const action = e.target.dataset.action;
    const id = e.target.dataset.id;
    if (!action || !id) return;

    if (action === 'sumar') cambiarCantidad(id, 1);
    if (action === 'restar') cambiarCantidad(id, -1);
    if (action === 'eliminar') eliminarDelCarrito(id);

    actualizarInterfazCarrito();
  });
}

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
  renderizarCatalogo(productos);
  inicializarFiltros();
  inicializarEventos();
  actualizarInterfazCarrito(); // Restaura visualmente si había algo en localStorage
});