import { formatearMoneda } from './utils/formatters.js';

// REEMPLAZA ESTE NÚMERO POR EL WHATSAPP DE NEBULA (57 + 10 dígitos)
const TELEFONO_TIENDA = '573174779636';

/**
 * Construye el texto estructurado del pedido y abre WhatsApp
 * @param {Array} items - Productos del carrito
 * @param {Number} total - Valor total del pedido
 * @param {Object} datosCliente - Información del formulario de envío
 */
export function enviarPedidoWhatsApp(items, total, datosCliente) {
  // 1. Formateamos la lista de equipos con formato WhatsApp (*negrita*)
  const listaProductos = items
    .map(
      item =>
        `• ${item.cantidad}x *${item.nombre}* (${formatearMoneda(item.precio * item.cantidad)})`
    )
    .join('\n');

  // 2. Armamos el cuerpo completo del mensaje
  const mensaje = [
    `Hola * NEBULA *, quiero realizar el siguiente pedido:`,
    ``,
    `* RESUMEN DEL PEDIDO: *`,
    listaProductos,
    ``,
    `* Total estimado: * ${formatearMoneda(total)}`,
    ``,
    `* DATOS DE ENVÍO NACIONAL: *`,
    `• *Nombre:* ${datosCliente.nombre}`,
    `• *Identificación:* ${datosCliente.identificacion}`,
    `• *Destino:* ${datosCliente.ciudad}, ${datosCliente.departamento}`,
    `• *Dirección:* ${datosCliente.direccion}`,
    `• *Método de pago:* ${datosCliente.metodoPago}`,
    datosCliente.notas ? `• *Notas:* ${datosCliente.notas}` : null,
    ``,
    `Quedo atento para confirmar disponibilidad y datos de pago/despacho.`
  ]
    .filter(linea => linea !== null) // Elimina la línea de notas si quedó vacía
    .join('\n');

  // 3. Codificamos el texto y abrimos la API oficial wa.me en una nueva pestaña
  const url = `https://wa.me/${TELEFONO_TIENDA}?text=${encodeURIComponent(mensaje)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}