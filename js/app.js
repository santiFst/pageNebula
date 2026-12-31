import { ubicacionesColombia } from './data/colombia.js';
import { cargarProductosDesdeSheets } from './data/productos.js';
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

let productos = []; // Almacena los productos cargados desde Google Apps Script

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
    mostrarPasoCheckout(false);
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

  btnContinuarPedido.disabled = items.length === 0;
  btnContinuarPedido.style.opacity = items.length === 0 ? '0.5' : '1';

  if (items.length === 0) {
    cartItemsContainer.innerHTML = `<p class="cart-empty">Tu carrito está vacío.<br>Agrega dispositivos del catálogo para comenzar.</p>`;
    return;
  }

  cartItemsContainer.innerHTML = items.map(item => {
    const limiteStock = Number(item.maxStock) > 0 ? Number(item.maxStock) : 99;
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
 * Genera los botones de categorías y enlaces del footer dinámicamente
 */
function generarBotonesCategorias(listaProductos) {
  const contenedorFiltros = document.getElementById('filtros-categorias');
  const contenedorFooter = document.getElementById('footer-categorias');

  const categoriasUnicas = [
    ...new Set(listaProductos.map(p => p.categoria).filter(Boolean))
  ];

  if (contenedorFiltros) {
    contenedorFiltros.innerHTML = [
      `<button class="filter-btn active" data-categoria="todos">Todos</button>`,
      ...categoriasUnicas.map(cat => {
        const etiqueta = cat.charAt(0).toUpperCase() + cat.slice(1);
        return `<button class="filter-btn" data-categoria="${cat}">${etiqueta}</button>`;
      })
    ].join('');
  }

  if (contenedorFooter) {
    contenedorFooter.innerHTML = [
      ...categoriasUnicas.map(cat => {
        const etiqueta = cat.charAt(0).toUpperCase() + cat.slice(1);
        return `<li><a href="#catalogo-grid" data-footer-cat="${cat}">${etiqueta}</a></li>`;
      }),
      `<li><a href="#catalogo-grid" data-footer-cat="todos">Ver todo el inventario</a></li>`
    ].join('');
  }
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

    const stockTotal = tieneSabores
      ? producto.sabores.reduce((acc, s) => acc + Number(s.stock), 0)
      : Number(producto.stock ?? 0);

    const hayStock = stockTotal > 0;

    // Selecciona automáticamente el primer sabor con unidades disponibles
    const primerSaborDisponible = tieneSabores
      ? producto.sabores.findIndex(s => Number(s.stock) > 0)
      : -1;

    // Imagen inicial acorde al sabor que queda seleccionado al cargar la tarjeta
    const saborInicial = tieneSabores
      ? (primerSaborDisponible !== -1 ? producto.sabores[primerSaborDisponible] : producto.sabores[0])
      : null;
    const imagenInicial = (saborInicial && saborInicial.imagen)
      ? saborInicial.imagen
      : producto.imagen;

    const selectorSaboresHTML = tieneSabores ? `
      <select class="flavor-select" data-id="${producto.id}" ${!hayStock ? 'disabled' : ''}>
        ${producto.sabores.map((s, idx) => `
          <option 
            value="${s.nombre}" 
            data-stock="${s.stock}"
            data-imagen="${s.imagen || producto.imagen}"
            ${Number(s.stock) === 0 ? 'disabled' : ''}
            ${idx === primerSaborDisponible ? 'selected' : ''}
          >
            ${s.nombre} ${Number(s.stock) === 0 ? '(Agotado)' : `(${s.stock} disp.)`}
          </option>
        `).join('')}
      </select>
    ` : '';

    return `
      <div class="product-item-wrapper">
        <div class="product-top-stock ${hayStock ? '' : 'out'}">
          <span>Stock preliminar:</span>
          <strong>${hayStock ? `${stockTotal} ${stockTotal === 1 ? 'unidad' : 'unidades'}` : 'Agotado (0)'}</strong>
        </div>

        <article class="product-card">
          <div class="product-badge ${hayStock ? '' : 'out'}">
            ${hayStock ? 'Disponible' : 'Agotado'}
          </div>

          <div class="product-image">
            <img src="${imagenInicial}" alt="${producto.nombre}" loading="lazy">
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
 * Configura los eventos de clic para filtrar por categoría (delegación)
 */
function inicializarFiltros() {
  const contenedorFiltros = document.getElementById('filtros-categorias');
  if (!contenedorFiltros) return;

  contenedorFiltros.addEventListener('click', (e) => {
    const boton = e.target.closest('.filter-btn');
    if (!boton) return;

    contenedorFiltros.querySelectorAll('.filter-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    boton.classList.add('active');

    const categoriaSeleccionada = boton.dataset.categoria.toLowerCase();

    if (categoriaSeleccionada === 'todos') {
      renderizarCatalogo(productos);
    } else {
      const filtrados = productos.filter(
        p => p.categoria.toLowerCase() === categoriaSeleccionada
      );
      renderizarCatalogo(filtrados);
    }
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

  // 3. Envío del formulario hacia WhatsApp (con verificación de tratamiento de datos)
  checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const checkDatos = document.getElementById('acepto-datos');
    if (checkDatos && !checkDatos.checked) {
      alert('Debes autorizar el tratamiento de datos personales para continuar con el pedido.');
      return;
    }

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
      if (!infoSabor || Number(infoSabor.stock) <= 0) return;

      itemParaCarrito.id = `${productoBase.id}::${saborElegido}`;
      itemParaCarrito.nombre = `${productoBase.nombre} (${saborElegido})`;
      itemParaCarrito.maxStock = Number(infoSabor.stock);
      itemParaCarrito.imagen = infoSabor.imagen || productoBase.imagen;
    } else {
      itemParaCarrito.maxStock = Number(productoBase.stock ?? 99);
    }

    agregarAlCarrito(itemParaCarrito);
    actualizarInterfazCarrito();
    toggleCarrito(true);
  });

  // 4.1 Actualizar etiqueta de stock e imagen de la tarjeta al cambiar de sabor
  catalogoGrid.addEventListener('change', (e) => {
    const selectSabor = e.target.closest('.flavor-select');
    if (!selectSabor) return;

    const wrapper = selectSabor.closest('.product-item-wrapper');
    const card = selectSabor.closest('.product-card');
    const stockLabel = wrapper ? wrapper.querySelector('.product-top-stock strong') : null;
    const imgTarjeta = card
      ? card.querySelector('.product-image img')
      : (wrapper ? wrapper.querySelector('.product-image img') : null);

    const idProducto = selectSabor.dataset.id;
    const saborElegido = selectSabor.value;
    const productoBase = productos.find(p => String(p.id) === String(idProducto));
    const infoSabor = productoBase?.sabores?.find(s => s.nombre === saborElegido);
    const opcionElegida = selectSabor.options[selectSabor.selectedIndex];

    const stockSabor = infoSabor
      ? Number(infoSabor.stock)
      : Number(opcionElegida?.dataset.stock || 0);

    if (stockLabel) {
      stockLabel.textContent = stockSabor > 0
        ? `${stockSabor} ${stockSabor === 1 ? 'unidad' : 'unidades'} (este sabor)`
        : 'Agotado (0)';
    }

    const nuevaImagen = infoSabor?.imagen || opcionElegida?.dataset.imagen || productoBase?.imagen;
    if (imgTarjeta && nuevaImagen) {
      imgTarjeta.src = nuevaImagen;
      imgTarjeta.alt = `${productoBase?.nombre || ''} - ${saborElegido}`.trim();
    }
  });

  // 5. Controles dentro del carrito (+, -, Eliminar)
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
  const contenedorFooter = document.getElementById('footer-categorias');
  if (contenedorFooter) {
    contenedorFooter.addEventListener('click', (e) => {
      const enlace = e.target.closest('[data-footer-cat]');
      if (!enlace) return;

      const cat = enlace.dataset.footerCat;
      const botonFiltro = document.querySelector(`.filter-btn[data-categoria="${cat}"]`);
      if (botonFiltro) botonFiltro.click();
    });
  }
}

/**
 * Puebla los selectores en cascada de Departamento y Ciudad de Colombia
 */
function inicializarUbicaciones() {
  const departamentos = Object.keys(ubicacionesColombia);

  departamentos.forEach(depto => {
    const option = document.createElement('option');
    option.value = depto;
    option.textContent = depto;
    selectDepartamento.appendChild(option);
  });

  selectDepartamento.addEventListener('change', (e) => {
    const deptoSeleccionado = e.target.value;
    selectCiudad.innerHTML = '<option value="">Selecciona una ciudad o municipio...</option>';

    if (!deptoSeleccionado) {
      selectCiudad.disabled = true;
      return;
    }

    selectCiudad.disabled = false;
    const ciudades = ubicacionesColombia[deptoSeleccionado] || [];

    ciudades.forEach(ciudad => {
      const option = document.createElement('option');
      option.value = ciudad;
      option.textContent = ciudad;
      selectCiudad.appendChild(option);
    });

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

    btnLimpiarBusqueda.classList.toggle('hidden', terminoRaw.length === 0);

    if (termino.length === 0) {
      searchDropdown.classList.add('hidden');
      renderizarCatalogo(productos);
      return;
    }

    const coincidencias = productos.filter(prod => {
      const textoProducto = normalizarTexto(
        `${prod.nombre} ${prod.marca} ${prod.especificaciones}`
      );
      return textoProducto.includes(termino);
    });

    renderizarCatalogo(coincidencias);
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

  btnLimpiarBusqueda.addEventListener('click', () => {
    inputBusqueda.value = '';
    btnLimpiarBusqueda.classList.add('hidden');
    searchDropdown.classList.add('hidden');
    renderizarCatalogo(productos);
    inputBusqueda.focus();
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrapper')) {
      searchDropdown.classList.add('hidden');
    }
  });

  inputBusqueda.addEventListener('focus', () => {
    if (inputBusqueda.value.trim().length > 0) {
      searchDropdown.classList.remove('hidden');
    }
  });
}

/**
 * Controla el modal de verificación de mayoría de edad (+18)
 */
function inicializarVerificacionEdad() {
  const overlay = document.getElementById('age-gate-overlay');
  const btnYes = document.getElementById('btn-age-yes');
  const btnNo = document.getElementById('btn-age-no');

  if (!overlay || !btnYes || !btnNo) return;

  const verificado = sessionStorage.getItem('nebula_age_verified');
  if (verificado === 'true') return;

  overlay.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  btnYes.addEventListener('click', () => {
    sessionStorage.setItem('nebula_age_verified', 'true');
    overlay.classList.add('hidden');
    document.body.style.overflow = '';
  });

  btnNo.addEventListener('click', () => {
    window.location.href = 'https://www.google.com';
  });
}

/**
 * Controla el bloqueo obligatorio del checkbox de datos y el modal de política legal
 */
function inicializarPoliticaDatos() {
  const modalPrivacidad = document.getElementById('privacy-modal-overlay');
  const btnAbrirPrivacidad = document.getElementById('btn-abrir-privacidad');
  const btnCerrarPrivacidad = document.getElementById('btn-cerrar-privacidad');
  const checkDatos = document.getElementById('acepto-datos');

  // Bloquea el botón de WhatsApp mientras el checkbox no esté marcado
  if (checkDatos && btnEnviarWhatsapp) {
    btnEnviarWhatsapp.disabled = !checkDatos.checked;
    btnEnviarWhatsapp.style.opacity = checkDatos.checked ? '1' : '0.5';
    btnEnviarWhatsapp.style.cursor = checkDatos.checked ? 'pointer' : 'not-allowed';

    checkDatos.addEventListener('change', () => {
      btnEnviarWhatsapp.disabled = !checkDatos.checked;
      btnEnviarWhatsapp.style.opacity = checkDatos.checked ? '1' : '0.5';
      btnEnviarWhatsapp.style.cursor = checkDatos.checked ? 'pointer' : 'not-allowed';
    });
  }

  if (!modalPrivacidad || !btnAbrirPrivacidad || !btnCerrarPrivacidad) return;

  btnAbrirPrivacidad.addEventListener('click', (e) => {
    e.preventDefault();
    modalPrivacidad.classList.remove('hidden');
  });

  btnCerrarPrivacidad.addEventListener('click', () => {
    modalPrivacidad.classList.add('hidden');
  });

  modalPrivacidad.addEventListener('click', (e) => {
    if (e.target === modalPrivacidad) {
      modalPrivacidad.classList.add('hidden');
    }
  });
}

// Inicialización
document.addEventListener('DOMContentLoaded', async () => {
  // 0. Modales legales (+18 y Política de Datos)
  inicializarVerificacionEdad();
  inicializarPoliticaDatos();

  // 1. Activar UI y eventos de inmediato (sin esperar la red)
  actualizarInterfazCarrito();
  inicializarFiltros();
  inicializarBuscador();
  inicializarUbicaciones();
  inicializarEventos();

  // 2. Cargar inventario desde Apps Script y pintar catálogo
  catalogoGrid.innerHTML = `<p class="empty-msg">Cargando inventario actualizado...</p>`;
  productos = await cargarProductosDesdeSheets();

  generarBotonesCategorias(productos);
  renderizarCatalogo(productos);
});