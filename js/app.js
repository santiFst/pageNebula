import { productos } from './data/productos.js';
import { formatearMoneda } from './utils/formatters.js';

// Referencias a elementos del DOM
const catalogoGrid = document.getElementById('catalogo-grid');
const botonesFiltro = document.querySelectorAll('.filter-btn');

/**
 * Renderiza una lista de productos dentro de la grilla HTML
 * @param {Array} listaProductos - Arreglo de objetos producto a mostrar
 */
function renderizarCatalogo(listaProductos) {
  // Si no hay productos en esa categoría
  if (listaProductos.length === 0) {
    catalogoGrid.innerHTML = `<p class="empty-msg">No hay dispositivos disponibles en esta categoría por el momento.</p>`;
    return;
  }

  // Transformamos cada objeto producto en un bloque HTML y los unimos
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
      // 1. Actualizar clase visual 'active'
      botonesFiltro.forEach(btn => btn.classList.remove('active'));
      e.target.classList.add('active');

      // 2. Filtrar el arreglo de datos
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

// Inicialización de la aplicación cuando carga el DOM
document.addEventListener('DOMContentLoaded', () => {
  renderizarCatalogo(productos);
  inicializarFiltros();
});