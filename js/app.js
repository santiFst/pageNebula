import { ubicacionesColombia } from './data/colombia.js';
import { productos } from './data/productos.js';
import { formatearMoneda } from './utils/formatters.js';
import {
  obtenerCarrito,
  agregarAlCarrito,
  cambiarCantidad,
  eliminarDelCarrito,
  obtenerResumenCarrito
} from './cart.js';
import { enviarPedidoWhatsApp } from './whatsapp.js';

// Referencias a elementos del DOM
const catalogoGrid = document.getElementById('catalogo-grid');
const botonesFiltro = document.querySelectorAll('.filter-btn');
const selectDepartamento = document.getElementById('cliente-departamento');
const selectCiudad = document.getElementById('cliente-ciudad');
const inputBusqueda = document.getElementById('input-busqueda');
const btnLimpiarBusqueda = document.getElementById('btn-limpiar-busqueda');
const searchDropdown = document.getElementById('search-dropdown');

// Referencias del Carrito y Checkout
const btnAbrirCarrito = document.getElementById('btn-abrir-carrito');
const btnCerrarCarrito = document.getElementById('btn-cerrar-carrito');
const cartDrawer = document.getElementById('cart-drawer');
const cartOverlay = document.getElementById('cart-overlay');
const cartDrawerTitle = document.getElementById('cart-drawer-title');

const cartStepItems = document.getElementById('cart-step-items');
const checkoutForm = document.getElementById('checkout-form');
const btnContinuarPedido = document.getElementById('btn-continuar-pedido');
const btnVolverCarrito = document.getElementById('btn-volver-carrito');
const btnEnviarWhatsapp = document.getElementById('btn-enviar-whatsapp');

const cartItemsContainer = document.getElementById('cart-items');
const contadorCarrito = document.getElementById('contador-carrito');
const cartTotalPrecio = document.getElementById('cart-total-precio');

/**
 * Alterna entre la vista de productos (paso 1) y el formulario de envío (paso 2)
 */
function mostrarPasoCheckout(mostrarFormulario) {
  if (mostrarFormulario) {
    cartDrawerTitle.textContent = 'Datos de Envío';
    cartStepItems.classList.add('hidden');
    btnContinuarPedido.classList.add('hidden');

    checkoutForm.classList.remove('hidden');
    btnEnviarWhatsapp.classList.remove('hidden');
  } else {
    cartDrawerTitle.textContent = 'Tu Pedido';
    cartStepItems.classList.remove('hidden');
    btnContinuarPedido.classList.remove('hidden');

    checkoutForm.classList.add('hidden');
    btnEnviarWhatsapp.classList.add('hidden');
  }
}

/**
 * Abre o cierra el panel lateral del carrito
 */
function toggleCarrito(abrir) {
  if (abrir) {
    mostrarPasoCheckout(false); // Siempre abre en la vista de productos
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

  contadorCarrito.textContent = totalUnidades;
  cartTotalPrecio.textContent = formatearMoneda(totalPrecio);

  // Deshabilitar botón de continuar si el carrito está vacío
  btnContinuarPedido.disabled = items.length === 0;
  btnContinuarPedido.style.opacity = items.length === 0 ? '0.5' : '1';

  if (items.length === 0) {
    cartItemsContainer.innerHTML = `<p class="cart-empty">Tu carrito está vacío.<br>Agrega dispositivos del catálogo para comenzar.</p>`;
    return;
  }

  cartItemsContainer.innerHTML = items.map(item => {
    const limiteStock = item.maxStock ?? 99;
    const alcanzoMaximo = item.cantidad >= limiteStock;

    return `
      <div class="cart-item">
        <img src="${item.imagen}" alt="${item.nombre}">
        <div class="cart-item-info">
          <h4 class="cart-item-title">${item.nombre}</h4>
          <span class="cart-item-price">${formatearMoneda(item.precio * item.cantidad)}</span>
          <div class="cart-item-controls">
            <button class="qty-btn" data-action="restar" data-id="${item.id}">-</button>
            <span>${item.cantidad}</span>
            <button 
              class="qty-btn" 
              data-action="sumar" 
              data-id="${item.id}"
              ${alcanzoMaximo ? 'disabled style="opacity: 0.4; cursor: not-allowed;"' : ''}
            >+</button>
            <button class="remove-btn" data-action="eliminar" data-id="${item.id}">Eliminar</button>
          </div>
          ${alcanzoMaximo ? `<small style="color: var(--text-secondary); font-size: 0.72rem;">Máx. disponible (${limiteStock})</small>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

/**
 * Renderiza una lista de productos dentro de la grilla HTML
 */
function renderizarCatalogo(listaProductos) {
  if (listaProductos.length === 0) {
    catalogoGrid.innerHTML = `<p class="empty-msg">No hay dispositivos disponibles en esta categoría por el momento.</p>`;
    return;
  }

  catalogoGrid.innerHTML = listaProductos.map(producto => {
    const tieneSabores = Array.isArray(producto.sabores) && producto.sabores.length > 0;
    
    // Calculamos si hay al menos 1 unidad disponible en total
    const stockTotal = tieneSabores
      ? producto.sabores.reduce((acc, s) => acc + s.stock, 0)
      : (producto.stock ?? 0);

    const hayStock = stockTotal > 0;

    // Generamos el selector de sabores si aplica
    const selectorSaboresHTML = tieneSabores ? `
      <select class="flavor-select" data-id="${producto.id}" ${!hayStock ? 'disabled' : ''}>
        ${producto.sabores.map(s => `
          <option value="${s.nombre}" data-stock="${s.stock}" ${s.stock === 0 ? 'disabled' : ''}>
            ${s.nombre} ${s.stock === 0 ? '(Agotado)' : `(${s.stock} disp.)`}
          </option>
        `).join('')}
      </select>
    ` : '';

    return `
      <div class="product-item-wrapper">
        <!-- Cantidad preliminar encima de la tarjeta -->
        <div class="product-top-stock ${hayStock ? '' : 'out'}">
          <span>Stock preliminar:</span>
          <strong>${hayStock ? `${stockTotal} ${stockTotal === 1 ? 'unidad' : 'unidades'}` : 'Agotado (0)'}</strong>
        </div>

        <article class="product-card">
          <div class="product-badge ${hayStock ? '' : 'out'}">
            ${hayStock ? 'Disponible' : 'Agotado'}
          </div>

          <div class="product-image">
            <img src="${producto.imagen}" alt="${producto.nombre}" loading="lazy">
          </div>
          <div class="product-info">
            <span class="product-brand">${producto.marca}</span>
            <h3 class="product-title">${producto.nombre}</h3>
            <p class="product-specs">${producto.especificaciones}</p>
            ${selectorSaboresHTML}
            <div class="product-bottom">
              <span class="product-price">${formatearMoneda(producto.precio)}</span>
              <button 
                class="btn-add" 
                data-id="${producto.id}"
                ${!hayStock ? 'disabled' : ''}
              >
                ${hayStock ? 'Agregar' : 'Sin stock'}
              </button>
            </div>
          </div>
        </article>
      </div>
    `;
  }).join('');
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
 * Configura todos los listeners de interacción
 */
function inicializarEventos() {
  // 1. Abrir y cerrar carrito
  btnAbrirCarrito.addEventListener('click', () => toggleCarrito(true));
  btnCerrarCarrito.addEventListener('click', () => toggleCarrito(false));
  cartOverlay.addEventListener('click', () => toggleCarrito(false));

  // 2. Navegación entre Paso 1 (Carrito) y Paso 2 (Formulario envío)
  btnContinuarPedido.addEventListener('click', () => {
    if (obtenerCarrito().length > 0) {
      mostrarPasoCheckout(true);
    }
  });

  btnVolverCarrito.addEventListener('click', () => mostrarPasoCheckout(false));

  // 3. Envío del formulario hacia WhatsApp
  checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const items = obtenerCarrito();
    const { totalPrecio } = obtenerResumenCarrito();

    const datosCliente = {
      nombre: document.getElementById('cliente-nombre').value.trim(),
      identificacion: document.getElementById('cliente-identificacion').value.trim(),
      departamento: document.getElementById('cliente-departamento').value,
      ciudad: document.getElementById('cliente-ciudad').value,
      direccion: document.getElementById('cliente-direccion').value.trim(),
      metodoPago: document.getElementById('cliente-pago').value,
      notas: document.getElementById('cliente-notas').value.trim()
    };

    enviarPedidoWhatsApp(items, totalPrecio, datosCliente);
  });

  // 4. Agregar producto desde el catálogo
  catalogoGrid.addEventListener('click', (e) => {
    const btnAgregar = e.target.closest('.btn-add');
    if (!btnAgregar) return;

    const card = btnAgregar.closest('.product-card');
    const idProducto = btnAgregar.dataset.id;
    const productoBase = productos.find(p => p.id === idProducto);
    if (!productoBase) return;

    const selectSabor = card.querySelector('.flavor-select');
    let itemParaCarrito = { ...productoBase };

    if (selectSabor) {
      const saborElegido = selectSabor.value;
      const infoSabor = productoBase.sabores.find(s => s.nombre === saborElegido);
      if (!infoSabor || infoSabor.stock <= 0) return;

      // ID compuesto para diferenciar sabores del mismo dispositivo en el carrito
      itemParaCarrito.id = `${productoBase.id}::${saborElegido}`;
      itemParaCarrito.nombre = `${productoBase.nombre} (${saborElegido})`;
      itemParaCarrito.maxStock = infoSabor.stock;
    } else {
      itemParaCarrito.maxStock = productoBase.stock ?? 99;
    }

    agregarAlCarrito(itemParaCarrito);
    actualizarInterfazCarrito();
    toggleCarrito(true);
  });

  // 5. Controles dentro del carrito (+, -, Eliminar) — ¡SOLO UNA VEZ!
  cartItemsContainer.addEventListener('click', (e) => {
    const action = e.target.dataset.action;
    const id = e.target.dataset.id;
    if (!action || !id) return;

    if (action === 'sumar') cambiarCantidad(id, 1);
    if (action === 'restar') cambiarCantidad(id, -1);
    if (action === 'eliminar') eliminarDelCarrito(id);

    actualizarInterfazCarrito();
  });

  // 6. Enlaces rápidos de categoría en el Footer
  document.querySelectorAll('[data-footer-cat]').forEach(enlace => {
    enlace.addEventListener('click', () => {
      const cat = enlace.dataset.footerCat;
      const botonFiltro = document.querySelector(`.filter-btn[data-categoria="${cat}"]`);
      if (botonFiltro) botonFiltro.click();
    });
  });
}

/**
 * Puebla los selectores en cascada de Departamento y Ciudad de Colombia
 */
function inicializarUbicaciones() {
  // 1. Llenar los departamentos usando Object.keys()
  const departamentos = Object.keys(ubicacionesColombia);
  
  departamentos.forEach(depto => {
    const option = document.createElement('option');
    option.value = depto;
    option.textContent = depto;
    selectDepartamento.appendChild(option);
  });

  // 2. Escuchar cuando el usuario cambie de departamento
  selectDepartamento.addEventListener('change', (e) => {
    const deptoSeleccionado = e.target.value;

    // Reiniciar el selector de ciudad
    selectCiudad.innerHTML = '<option value="">Selecciona una ciudad o municipio...</option>';

    if (!deptoSeleccionado) {
      selectCiudad.disabled = true;
      return;
    }

    // Habilitar y llenar con las ciudades del departamento elegido
    selectCiudad.disabled = false;
    const ciudades = ubicacionesColombia[deptoSeleccionado] || [];

    ciudades.forEach(ciudad => {
      const option = document.createElement('option');
      option.value = ciudad;
      option.textContent = ciudad;
      selectCiudad.appendChild(option);
    });

    // Opción de respaldo por si el cliente está en un municipio no listado
    const optionOtro = document.createElement('option');
    optionOtro.value = 'Otro municipio (ver notas)';
    optionOtro.textContent = 'Otro municipio (indicar en notas)';
    selectCiudad.appendChild(optionOtro);
  });
}

/**
 * Normaliza cadenas de texto (minúsculas y sin tildes) para búsquedas precisas
 */
function normalizarTexto(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Configura la barra de búsqueda dinámica con lista desplegable en tiempo real
 */
function inicializarBuscador() {
  inputBusqueda.addEventListener('input', (e) => {
    const terminoRaw = e.target.value.trim();
    const termino = normalizarTexto(terminoRaw);

    // Mostrar u ocultar botón de limpiar (X)
    btnLimpiarBusqueda.classList.toggle('hidden', terminoRaw.length === 0);

    // Si el campo está vacío, cerramos desplegable y mostramos todo el catálogo
    if (termino.length === 0) {
      searchDropdown.classList.add('hidden');
      renderizarCatalogo(productos);
      return;
    }

    // Filtramos por nombre, marca o especificaciones
    const coincidencias = productos.filter(prod => {
      const textoProducto = normalizarTexto(
        `${prod.nombre} ${prod.marca} ${prod.especificaciones}`
      );
      return textoProducto.includes(termino);
    });

    // Actualizamos también la grilla principal en tiempo real
    renderizarCatalogo(coincidencias);

    // Mostramos la lista desplegable
    searchDropdown.classList.remove('hidden');

    if (coincidencias.length === 0) {
      searchDropdown.innerHTML = `
        <div class="search-no-results">
          No se encontraron coincidencias para "<strong>${terminoRaw}</strong>"
        </div>
      `;
      return;
    }

    searchDropdown.innerHTML = coincidencias
      .map(prod => {
        const stockItem = Array.isArray(prod.sabores)
          ? prod.sabores.reduce((acc, s) => acc + Number(s.stock), 0)
          : Number(prod.stock ?? 0);

        return `
          <div class="search-result-item" data-id="${prod.id}">
            <img src="${prod.imagen}" alt="${prod.nombre}">
            <div class="search-result-info">
              <div class="search-result-title">${prod.nombre}</div>
              <div class="search-result-meta">${prod.marca} • ${stockItem > 0 ? `${stockItem} disp.` : 'Agotado'}</div>
            </div>
            <div class="search-result-price">${formatearMoneda(prod.precio)}</div>
          </div>
        `;
      })
      .join('');
  });

  // Al hacer clic en una opción de la lista desplegable
  searchDropdown.addEventListener('click', (e) => {
    const item = e.target.closest('.search-result-item');
    if (!item) return;

    const productoElegido = productos.find(p => p.id === item.dataset.id);
    if (productoElegido) {
      inputBusqueda.value = productoElegido.nombre;
      searchDropdown.classList.add('hidden');
      renderizarCatalogo([productoElegido]);
    }
  });

  // Botón X para limpiar búsqueda
  btnLimpiarBusqueda.addEventListener('click', () => {
    inputBusqueda.value = '';
    btnLimpiarBusqueda.classList.add('hidden');
    searchDropdown.classList.add('hidden');
    renderizarCatalogo(productos);
    inputBusqueda.focus();
  });

  // Cerrar el desplegable si el usuario hace clic fuera del buscador
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrapper')) {
      searchDropdown.classList.add('hidden');
    }
  });

  // Reabrir desplegable al volver a hacer foco si hay texto escrito
  inputBusqueda.addEventListener('focus', () => {
    if (inputBusqueda.value.trim().length > 0) {
      searchDropdown.classList.remove('hidden');
    }
  });
}

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
  renderizarCatalogo(productos);
  inicializarFiltros();
  inicializarEventos();
  actualizarInterfazCarrito();
  inicializarUbicaciones();
  inicializarBuscador();
});