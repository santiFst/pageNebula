// Pega aquí tu URL terminada en /exec generada por Apps Script
const API_INVENTARIO_URL = "https://script.google.com/macros/s/AKfycbwfji27JRfarCoxDvHNvW2yIcCKeXvhZJkX5V9is53WGtOz52eBkEBZoBiDIFfHy_UAZw/exec";

export async function cargarProductosDesdeSheets() {
  try {
    const respuesta = await fetch(API_INVENTARIO_URL, {
      method: 'GET',
      redirect: 'follow' // Importante: Google Apps Script hace una redirección 302 al entregar el JSON
    });

    if (!respuesta.ok) {
      throw new Error(`Error HTTP: ${respuesta.status}`);
    }

    const datos = await respuesta.json();

    if (datos.error) {
      console.error("Error desde Apps Script:", datos.error);
      return [];
    }

    return Array.isArray(datos) ? datos : [];
  } catch (error) {
    console.error("Error cargando inventario desde Apps Script:", error);
    return [];
  }
}