# ANGEL MOON — Fashion • Style • More

**Proyecto Final • Curso: Servicio al Cliente • Año 2026**

Sitio web oficial de la boutique femenina **ANGEL MOON**, desarrollado en **HTML5, CSS3 y JavaScript puro** (`index.html`, `styles.css`, `script.js`) siguiendo la regla de diseño y color **60-30-10** extraída del logotipo oficial (`logo.png`).

## Características Principales

- **Regla de Color 60-30-10**:
  - **60% Dominante**: Marfil cálido y blanco limpio (`#FDF9F7` / `#FFFFFF`).
  - **30% Secundario**: Rosa seda empolvado (`#F6E3E0` / `#ECCFD0`) y vino espresso (`#382227`).
  - **10% Acento**: Oro rosa metálico (`#B86D78` / `#9B545F`).
- **Indicador de Horario en Vivo**: Muestra automáticamente si la tienda está *Abierta ahora* o *Cerrada ahora* (`Lunes a Sábado, 9:00 a.m. – 6:00 p.m.`).
- **Catálogo Interactivo + Selección Directa**:
  - Filtros por categoría (`Todos`, `Blusas y Tops`, `Vestidos y Conjuntos`, `Pantalones y Faldas`, `Accesorios y Temporada`).
  - Botón directo en cada tarjeta para preseleccionar la categoría en el formulario de pedido/apartado y guardar la solicitud en `localStorage`.
- **Conexión Profesional a WhatsApp API (`https://wa.me/50670973956` + `api/whatsapp.js`)**:
  - Toda la lista de prendas seleccionadas y los datos de la clienta se guardan en la página y se envían estructurados a WhatsApp con un solo clic.
- **Asistente Virtual de Moda Dual**:
  - **Modo Preguntas Frecuentes (FAQ)**: Respuestas inmediatas sobre precios, tallas, métodos de pago (`SINPE Móvil` y `Efectivo`), apartados del 50%, entregas en Parque Central (San José) los sábados desde mediodía, envíos y contención/escalado ante quejas o crisis.
  - **Modo Pedido Paso a Paso (5 niveles)**: Guía a la clienta validando nombre, teléfono, correo, categoría (menú 1 al 9) y detalles, autollena el formulario inferior y genera la ficha lista para enviar a WhatsApp.
- **Fase 5 — Protocolo de Crisis y Atención Multicanal (`#crisis`)**:
  - Modelado de las **4 Crisis Críticas**: *Video viral contra la empresa*, *Respuesta inapropiada del asistente*, *Filtración de base de datos* y *Proveedor clave dejó de operar*.
  - Respuestas oficiales con coherencia de marca y tono adaptado para los **3 canales**: **WhatsApp**, **Correo Electrónico** y **Redes Sociales**, con copia rápida y simulación en vivo en el asistente.
- **Panel de Administración / Detrás de Telón (`Admin` en la barra superior)**:
  - Acceso protegido con usuario y contraseña (`admin` / `angelmoon2026` o `administradora` / `angelmoon2026`).
  - Control completo de registros de pedidos y apartados (50%), cambio de estados (`Pendiente`, `Apartado 50%`, `Pagado`, `Entregado`, `Cancelado`), registro manual, seguimiento de quejas/crisis y exportación a CSV.
