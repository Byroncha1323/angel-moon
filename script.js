/* ==========================================================================
   ANGEL MOON — Lógica Principal, Fase 5 Multicanal y Asistente WhatsApp
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const WHATSAPP_PHONE = "50670973956";
  const WHATSAPP_BASE_URL = `https://wa.me/${WHATSAPP_PHONE}`;
  const STORAGE_ORDER_KEY = "angel_moon_saved_order_v2";
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /**
   * Escapa caracteres HTML en textos ingresados por la clienta
   */
  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /**
   * Genera la URL oficial de la API de WhatsApp con el mensaje pre-cargado
   */
  function buildWhatsAppUrl(text) {
    if (!text) return WHATSAPP_BASE_URL;
    return `${WHATSAPP_BASE_URL}?text=${encodeURIComponent(text)}`;
  }

  /**
   * Guarda en localStorage la última solicitud de la clienta y actualiza el botón flotante
   */
  function saveOrderToPageMemory(orderText) {
    try {
      localStorage.setItem(STORAGE_ORDER_KEY, orderText);
    } catch {
      // Ignorar si el navegador bloquea storage
    }
    const floatLink = document.getElementById("whatsappFloatLink");
    if (floatLink && orderText) {
      floatLink.href = buildWhatsAppUrl(orderText);
    }
  }

  /* 1. Año actual en el footer */
  const yearEl = document.getElementById("currentYear");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  /* 2. Menú móvil */
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");

  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* 3. Estado en vivo del horario de atención */
  const statusDot = document.getElementById("statusDot");
  const statusText = document.getElementById("statusText");

  function updateStoreStatus() {
    if (!statusDot || !statusText) return;

    const now = new Date();
    const day = now.getDay(); // 0 = Domingo, 1..6 = Lunes a Sábado
    const minutes = now.getHours() * 60 + now.getMinutes();

    let isOpen = false;
    let message = "";

    if (day >= 1 && day <= 6) {
      // Lunes a Sábado: 9:00 a.m. (540) a 6:00 p.m. (1080)
      isOpen = minutes >= 540 && minutes < 1080;
      message = isOpen
        ? "Abierta ahora · Lun-Sáb hasta las 6:00 p.m. (Entregas Sáb 12 m.d.)"
        : "Cerrada ahora · Atención Lun-Sáb de 9:00 a.m. a 6:00 p.m.";
    } else {
      isOpen = false;
      message = "Domingo: envíanos tu consulta o apartado por WhatsApp";
    }

    statusDot.classList.toggle("open", isOpen);
    statusDot.classList.toggle("closed", !isOpen);
    statusText.textContent = message;
  }

  updateStoreStatus();
  setInterval(updateStoreStatus, 60000);

  /* 4. Filtro de colección y precios */
  const filterButtons = document.querySelectorAll(".filter-btn");
  const serviceCards = document.querySelectorAll(".service-card");

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;

      filterButtons.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");

      serviceCards.forEach((card) => {
        const match = filter === "all" || card.dataset.category === filter;
        card.classList.toggle("hidden", !match);
      });
    });
  });

  /* 4b. Selección rápida desde tarjetas del catálogo hacia el formulario */
  const cardSelectButtons = document.querySelectorAll(".btn-card-select");
  const serviceSelect = document.getElementById("serviceType");
  const orderDetailsInput = document.getElementById("orderDetails");
  const contactSection = document.getElementById("contacto");

  cardSelectButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const label = btn.getAttribute("data-category-label");
      if (serviceSelect && label) {
        serviceSelect.value = label;
      }
      if (contactSection) {
        contactSection.scrollIntoView({ behavior: "smooth" });
      }
      if (orderDetailsInput) {
        setTimeout(() => orderDetailsInput.focus(), 400);
      }
    });
  });

  /* 5. Pestañas de Calidad y Compromiso */
  const qTabs = document.querySelectorAll(".q-tab");
  const qPanels = document.querySelectorAll(".q-panel");

  qTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const targetId = `panel-${tab.dataset.qtab}`;

      qTabs.forEach((t) => t.classList.remove("active"));
      qPanels.forEach((p) => p.classList.remove("active"));

      tab.classList.add("active");
      const targetPanel = document.getElementById(targetId);
      if (targetPanel) targetPanel.classList.add("active");
    });
  });

  /* 6. Formulario rápido para preparar pedido y abrir WhatsApp con el texto listo */
  const orderForm = document.getElementById("whatsappOrderForm");
  const formFeedback = document.getElementById("formFeedback");

  if (orderForm) {
    orderForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const name = document.getElementById("customerName").value.trim();
      const service = document.getElementById("serviceType").value;
      const details = document.getElementById("orderDetails").value.trim();

      const formattedMessage =
        `Hola ANGEL MOON ✨, mi nombre es ${name}.\n` +
        `• Prenda de interés: ${service}\n` +
        `• Detalles / Talla: ${details}`;

      saveOrderToPageMemory(formattedMessage);
      addAdminOrderRecord({
        name,
        phone: "Por WhatsApp",
        email: "-",
        category: service,
        details,
        source: "Formulario Web",
        status: details.toLowerCase().includes("apart") ? "Apartado 50%" : "Pendiente",
      });

      let copied = false;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(formattedMessage);
          copied = true;
        } catch {
          copied = false;
        }
      }

      if (formFeedback) {
        formFeedback.textContent = copied
          ? "✅ Pedido guardado y copiado. Abriendo WhatsApp con tu solicitud lista..."
          : "Abriendo WhatsApp oficial de ANGEL MOON con tu solicitud...";
      }

      window.open(buildWhatsAppUrl(formattedMessage), "_blank", "noopener,noreferrer");
    });
  }

  /* 7. Chatbot de Preguntas Frecuentes (FAQ) de ANGEL MOON */
  const chatbotMessages = document.getElementById("chatbotMessages");
  const chatbotForm = document.getElementById("chatbotForm");
  const chatbotInput = document.getElementById("chatbotInput");
  const chatbotReset = document.getElementById("chatbotReset");
  const faqChips = document.querySelectorAll(".faq-chip");

  const FAQ_DATA = {
    ropa: {
      question: "¿Qué tipo de ropa venden y cómo sé si está disponible?",
      answer:
        "• <strong>¿Qué tipo de ropa venden?</strong> Contamos con diferentes prendas y estilos femeninos (blusas, tops, vestidos, conjuntos, pantalones, jeans y accesorios) para que encuentres opciones que se adapten a tus gustos y preferencias.<br>" +
        "• <strong>¿Cómo saber si está disponible?</strong> Envíanos una fotografía de la prenda que te interesa por WhatsApp y con gusto verificaremos su disponibilidad inmediata.",
    },
    precios: {
      question: "¿Cuáles son los precios y qué tallas tienen?",
      answer:
        "• <strong>Precios:</strong> Los precios varían según cada prenda (accesorios desde ₡2.500, tops desde ₡8.900, blusas desde ₡12.500 y vestidos/conjuntos desde ₡16.500). Si nos compartes una fotografía, te confirmaremos su precio exacto.<br>" +
        "• <strong>Tallas disponibles:</strong> Las tallas dependen de cada prenda (XS, S, M, L y 26 a 34). Escríbenos cuál te interesa para verificar las medidas y la disponibilidad.",
    },
    apartados: {
      question: "¿Realizan apartados y qué pasa si no cancelo a tiempo?",
      answer:
        "• <strong>¿Realizan apartados?</strong> ¡Sí! Puedes apartar tu prenda abonando el <strong>50% de su valor</strong>. El monto restante debe cancelarse en la fecha acordada.<br>" +
        "• <strong>¿Qué sucede si no cancelo en la fecha acordada?</strong> Para mantener el orden de los apartados, es importante respetar la fecha de pago establecida. De lo contrario, no podremos continuar con el apartado.",
    },
    entregas: {
      question: "¿Dónde realizan entregas personales y hacen envíos?",
      answer:
        "• <strong>Entregas personales:</strong> Realizamos entregas personales en <strong>San José, en el Parque Central, los sábados a partir del mediodía</strong>.<br>" +
        "• <strong>Envíos:</strong> ¡Claro! Escríbenos tu ubicación para consultar las opciones de envío disponibles y sus respectivos costos.",
    },
    pagos: {
      question: "¿Qué métodos de pago aceptan y cómo compro?",
      answer:
        "• <strong>¿Cómo realizar una compra?</strong> ¡Es muy sencillo! Envíanos una fotografía de la prenda que deseas o completa el pedido paso a paso aquí mismo y te ayudaremos con el proceso.<br>" +
        "• <strong>Métodos de pago:</strong> Aceptamos pagos mediante <strong>SINPE Móvil o efectivo</strong>. Puedes elegir la opción que te resulte más cómoda.",
    },
    cambios: {
      question: "¿Puedo cambiar una prenda o hablar con la encargada?",
      answer:
        "• <strong>¿Puedo cambiar una prenda?</strong> Para consultar si es posible realizar un cambio, comunícate directamente con la encargada y revisaremos tu caso.<br>" +
        "• <strong>¿Cómo hablar con una persona?</strong> ¡Por supuesto! Déjanos tu consulta en WhatsApp y la encargada continuará atendiéndote personalmente.",
    },
    canales: {
      question: "¿Cuáles son los canales de comunicación de la tienda?",
      answer:
        "Puedes encontrarnos y comunicarte con <strong>ANGEL MOON</strong> a través de:<br>" +
        "• <strong>WhatsApp Business (+506 7097-3956):</strong> Atención personalizada, consultas, recepción de pedidos, catálogos, pagos y entregas.<br>" +
        "• <strong>Instagram:</strong> Fotografías de prendas, conjuntos, novedades, promociones, historias y reels.<br>" +
        "• <strong>TikTok:</strong> Videos de prendas, combinaciones de outfits y tendencias.<br>" +
        "• <strong>Facebook:</strong> Publicaciones de productos, Marketplace y grupos de ventas.",
    },
  };

  function getDirectContactFollowupHTML(questionContext = "") {
    const waHref = buildWhatsAppUrl(
      questionContext
        ? `Hola ANGEL MOON, tengo una consulta sobre: ${questionContext}`
        : "Hola ANGEL MOON, me gustaría recibir atención personalizada."
    );
    return `
      <div class="chat-direct-followup">
        <p>¿Deseas enviar la fotografía de una prenda o hablar con la encargada?</p>
        <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="chat-wa-link">
          💬 Contactar directamente por WhatsApp
        </a>
      </div>
    `;
  }

  function appendChatMessage(role, htmlContent, includeFollowup = false, questionContext = "") {
    if (!chatbotMessages) return;

    const msgDiv = document.createElement("div");
    msgDiv.className = `chat-msg ${role}`;

    const bubbleDiv = document.createElement("div");
    bubbleDiv.className = "chat-bubble";
    bubbleDiv.innerHTML =
      htmlContent + (includeFollowup ? getDirectContactFollowupHTML(questionContext) : "");

    msgDiv.appendChild(bubbleDiv);
    chatbotMessages.appendChild(msgDiv);
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
  }

  function matchFreeTextQuestion(rawText) {
    const text = rawText.toLowerCase();

    if (
      text.includes("queja") ||
      text.includes("reclamo") ||
      text.includes("molesta") ||
      text.includes("mal servicio") ||
      text.includes("problema") ||
      text.includes("estafa")
    ) {
      return (
        "Lamentamos sinceramente cualquier inconveniente que hayas tenido con tu experiencia en <strong>ANGEL MOON</strong>. 🤍<br><br>" +
        "Tu tranquilidad y confianza son nuestra prioridad. Te invito a escribirnos directamente por <strong>WhatsApp</strong> con los detalles o fotografía de tu caso para que nuestra encargada te brinde una solución inmediata y personalizada."
      );
    }
    if (text.includes("video") || text.includes("viral") || text.includes("comentario")) {
      return (
        "Agradecemos que nos lo comuniques. En <strong>ANGEL MOON</strong> escuchamos con respeto y transparencia cada experiencia compartida en redes. ✨<br><br>" +
        "Queremos revisar tu caso de inmediato para darte una respuesta justa y verificar tu prenda o pedido directamente con la encargada."
      );
    }
    if (
      text.includes("inapropiad") ||
      text.includes("groser") ||
      text.includes("asistente") ||
      text.includes("bot") ||
      text.includes("mala respuesta")
    ) {
      return (
        "Te pedimos una sincera disculpa si alguna respuesta automática no fue clara o adecuada. 🙏<br><br>" +
        "Ya estamos escalando tu consulta para que nuestra encargada te atienda de forma directa, amable y humana a través de WhatsApp."
      );
    }
    if (
      text.includes("datos") ||
      text.includes("filtracion") ||
      text.includes("filtración") ||
      text.includes("privacidad") ||
      text.includes("seguridad")
    ) {
      return (
        "En <strong>ANGEL MOON</strong> protegemos tus datos personales (nombre, teléfono y correo) con total confidencialidad y únicamente para coordinar tus pedidos y apartados. 🔒<br><br>" +
        "Si tienes cualquier inquietud sobre tu información o deseas solicitar su revisión o eliminación, comunícate de inmediato con nuestra encargada por WhatsApp o correo oficial."
      );
    }
    if (
      text.includes("proveedor") ||
      text.includes("dejo de operar") ||
      text.includes("dejó de operar") ||
      text.includes("retraso") ||
      text.includes("no llega")
    ) {
      return (
        "Comprendemos tu preocupación. Cuando un proveedor externo presenta inconvenientes, en <strong>ANGEL MOON</strong> respaldamos el 100% de tu apartado. 💎<br><br>" +
        "Te ofrecemos cambio inmediato por una prenda equivalente de nuestra colección o el reintegro total de tu abono. Escríbenos por WhatsApp para resolverlo hoy mismo."
      );
    }
    if (
      text.includes("gracias") ||
      text.includes("adios") ||
      text.includes("adiós") ||
      text.includes("chao") ||
      text.includes("hasta luego")
    ) {
      return (
        "¡Gracias por escribirnos! 💖 Esperamos que hayas encontrado algo que te guste. " +
        "Recuerda que estamos aquí para ayudarte cuando quieras renovar tu estilo. ¡Será un gusto tenerte de vuelta!"
      );
    }
    if (
      text.includes("apartado") ||
      text.includes("apartar") ||
      text.includes("50%") ||
      text.includes("abono") ||
      text.includes("fecha") ||
      text.includes("no cancelo")
    ) {
      return FAQ_DATA.apartados.answer;
    }
    if (
      text.includes("entrega") ||
      text.includes("envio") ||
      text.includes("envío") ||
      text.includes("parque central") ||
      text.includes("san jose") ||
      text.includes("san josé") ||
      text.includes("sabado") ||
      text.includes("sábado") ||
      text.includes("mediodia") ||
      text.includes("ubicacion")
    ) {
      return FAQ_DATA.entregas.answer;
    }
    if (
      text.includes("sinpe") ||
      text.includes("pago") ||
      text.includes("pagar") ||
      text.includes("efectivo") ||
      text.includes("comprar") ||
      text.includes("compra")
    ) {
      return FAQ_DATA.pagos.answer;
    }
    if (
      text.includes("precio") ||
      text.includes("costo") ||
      text.includes("cuanto") ||
      text.includes("cuánto") ||
      text.includes("talla") ||
      text.includes("medida")
    ) {
      return FAQ_DATA.precios.answer;
    }
    if (
      text.includes("ropa") ||
      text.includes("prenda") ||
      text.includes("disponible") ||
      text.includes("vestido") ||
      text.includes("blusa") ||
      text.includes("conjunto") ||
      text.includes("pantalon") ||
      text.includes("jean") ||
      text.includes("accesorio")
    ) {
      return FAQ_DATA.ropa.answer;
    }
    if (
      text.includes("cambio") ||
      text.includes("cambiar") ||
      text.includes("encargada") ||
      text.includes("persona") ||
      text.includes("hablar")
    ) {
      return FAQ_DATA.cambios.answer;
    }
    if (
      text.includes("instagram") ||
      text.includes("tiktok") ||
      text.includes("facebook") ||
      text.includes("redes") ||
      text.includes("canal") ||
      text.includes("horario")
    ) {
      return FAQ_DATA.canales.answer;
    }

    // Mensaje oficial del documento cuando el chatbot no comprende una pregunta
    return (
      "¡Disculpa! No logré comprender tu consulta. ¿Podrías explicarme un poquito más? " +
      "Si lo prefieres, puedo comunicarte con la encargada por WhatsApp para brindarte una atención personalizada."
    );
  }

  faqChips.forEach((chip) => {
    if (chip.id === "startStepOrderBtn") return;
    chip.addEventListener("click", () => {
      const key = chip.dataset.faq;
      const item = FAQ_DATA[key];
      if (!item) return;

      stepBotActive = false;
      stepSession = null;

      appendChatMessage("user", item.question, false);
      setTimeout(() => {
        appendChatMessage("bot", item.answer, true, item.question);
      }, 220);
    });
  });

  /* 8. Modo Bot Paso a Paso (Nombre -> Teléfono -> Correo -> Menú 1 al 9 -> Detalles -> Enviar armado a WhatsApp) */
  const startStepOrderBtn = document.getElementById("startStepOrderBtn");
  let stepBotActive = false;
  let stepSession = null;
  const webSessionId = "web-" + Math.random().toString(36).slice(2, 10);

  const STEP_SERVICE_MENU = {
    "1": "1. Blusas Satinadas y Casuales (₡12.500 – ₡14.900)",
    "2": "2. Tops y Bodys Modernos (₡8.900 – ₡11.900)",
    "3": "3. Vestidos Midi y de Ocasión (₡16.500 – ₡21.900)",
    "4": "4. Conjuntos Coordinados 2 Piezas (₡18.900 – ₡24.500)",
    "5": "5. Pantalones Palazzo y Tiro Alto (₡17.500 – ₡19.900)",
    "6": "6. Jeans y Faldas Modernas (₡13.900 – ₡21.500)",
    "7": "7. Blazers y Suéteres de Temporada (₡14.500 – ₡22.900)",
    "8": "8. Bolsos y Carteras (₡10.500 – ₡12.900)",
    "9": "9. Accesorios Femeninos Rose Gold (Desde ₡2.500)",
  };

  function buildWhatsAppOrderText(session) {
    return (
      `Hola ANGEL MOON ✨, quiero realizar el siguiente pedido / apartado:\n` +
      `• Nombre: ${session.name}\n` +
      `• Teléfono: ${session.phone}\n` +
      `• Correo: ${session.email}\n` +
      `• Prenda / Categoría: ${session.serviceName}\n` +
      `• Talla y Detalles: ${session.details}`
    );
  }

  async function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  function renderNumberedMenuButtonsHTML() {
    const buttons = Object.entries(STEP_SERVICE_MENU)
      .map(
        ([num, label]) =>
          `<button type="button" class="chat-num-btn" data-menu-num="${num}">${label}</button>`
      )
      .join("");
    return `<div class="chat-menu-options">${buttons}</div>`;
  }

  function attachStepBotInteractiveListeners(containerEl, completedSession) {
    // Botones del menú numérico (1 al 9)
    containerEl.querySelectorAll(".chat-num-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const num = btn.getAttribute("data-menu-num");
        if (!num) return;
        handleStepBotUserInput(num);
      });
    });

    // Acciones finales cuando el pedido está completo
    if (completedSession) {
      const waText = buildWhatsAppOrderText(completedSession);
      const waUrlWithText = buildWhatsAppUrl(waText);
      const sendWaBtn = containerEl.querySelector(".js-send-order-wa");
      const copyOrderBtn = containerEl.querySelector(".js-copy-order-wa");
      const noticeEl = containerEl.querySelector(".js-copied-notice");

      if (sendWaBtn) {
        sendWaBtn.href = waUrlWithText;
        sendWaBtn.addEventListener("click", async (e) => {
          e.preventDefault();
          await copyTextToClipboard(waText);
          if (noticeEl) {
            noticeEl.textContent =
              "✅ ¡Abriendo WhatsApp de ANGEL MOON con tu pedido ya escrito!";
          }
          window.open(waUrlWithText, "_blank", "noopener,noreferrer");
        });
      }

      if (copyOrderBtn) {
        copyOrderBtn.addEventListener("click", async () => {
          const copied = await copyTextToClipboard(waText);
          if (noticeEl) {
            noticeEl.textContent = copied
              ? "✅ ¡Ficha copiada al portapapeles! Lista para enviar en WhatsApp."
              : "No se pudo copiar automáticamente.";
          }
        });
      }
    }
  }

  function appendStepBotMessage(htmlContent, extraHTML = "", completedSession = null) {
    if (!chatbotMessages) return;

    const msgDiv = document.createElement("div");
    msgDiv.className = "chat-msg bot";

    const bubbleDiv = document.createElement("div");
    bubbleDiv.className = "chat-bubble";
    bubbleDiv.innerHTML = htmlContent + extraHTML;

    msgDiv.appendChild(bubbleDiv);
    chatbotMessages.appendChild(msgDiv);
    attachStepBotInteractiveListeners(bubbleDiv, completedSession);
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
  }

  async function processLocalOrRemoteStep(userText) {
    const clean = (userText || "").trim();
    const lower = clean.toLowerCase();

    // Sincronizar en segundo plano con /api/whatsapp en Vercel
    if (window.location.protocol.startsWith("http")) {
      fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "simulate",
          sessionId: webSessionId,
          text: clean,
          session: stepSession,
        }),
      }).catch(() => {});
    }

    const isReset =
      !stepSession ||
      lower === "hola" ||
      lower === "inicio" ||
      lower === "menu" ||
      lower === "menú" ||
      lower === "reiniciar";

    if (isReset || stepSession.step === "COMPLETED") {
      stepSession = {
        step: "ASK_NAME",
        name: "",
        phone: "",
        email: "",
        serviceNumber: "",
        serviceName: "",
        details: "",
      };
      if (chatbotInput) {
        chatbotInput.placeholder = "Paso 1: Escribe tu nombre completo...";
      }
      appendStepBotMessage(
        "¡Perfecto! Vamos a preparar tu pedido o apartado paso a paso para <strong>ANGEL MOON</strong>. 👗✨<br><br>" +
          "<strong>Paso 1 de 5:</strong> Por favor escribe tu <strong>nombre completo</strong>:"
      );
      return;
    }

    if (stepSession.step === "ASK_NAME") {
      if (clean.length < 2) {
        appendStepBotMessage("Por favor escribe tu <strong>nombre completo</strong> para continuar:");
        return;
      }
      stepSession.name = clean;
      stepSession.step = "ASK_PHONE";
      if (chatbotInput) {
        chatbotInput.placeholder = "Paso 2: Escribe tu número de teléfono (ej. 8888-8888)...";
      }
      appendStepBotMessage(
        `¡Mucho gusto, <strong>${escapeHTML(stepSession.name)}</strong>! 💖<br><br>` +
          `<strong>Paso 2 de 5:</strong> Indícanos tu <strong>número de teléfono</strong> de contacto (ej. 8888-8888):`
      );
      return;
    }

    if (stepSession.step === "ASK_PHONE") {
      const digits = clean.replace(/\D/g, "");
      if (digits.length < 7) {
        appendStepBotMessage("Por favor ingresa un <strong>número de teléfono válido</strong> (ej. 8888-8888):");
        return;
      }
      stepSession.phone = clean;
      stepSession.step = "ASK_EMAIL";
      if (chatbotInput) {
        chatbotInput.placeholder = "Paso 3: Escribe tu correo electrónico (ej. maria@correo.com)...";
      }
      appendStepBotMessage(
        `Teléfono registrado (<strong>${escapeHTML(stepSession.phone)}</strong>). 📱<br><br>` +
          `<strong>Paso 3 de 5:</strong> Ahora escribe tu <strong>correo electrónico</strong>:`
      );
      return;
    }

    if (stepSession.step === "ASK_EMAIL") {
      if (!EMAIL_REGEX.test(clean)) {
        appendStepBotMessage("Por favor ingresa un <strong>correo electrónico válido</strong> (ej. clienta@correo.com):");
        return;
      }
      stepSession.email = clean;
      stepSession.step = "ASK_SERVICE";
      if (chatbotInput) {
        chatbotInput.placeholder = "Paso 4: Escribe un número del 1 al 9 o haz clic en una opción...";
      }
      appendStepBotMessage(
        `¡Gracias, <strong>${escapeHTML(stepSession.name)}</strong>! Ya guardamos tus datos.<br><br>` +
          `<strong>Paso 4 de 5:</strong> Escribe el <strong>número (del 1 al 9)</strong> o haz clic en la categoría de prenda que buscas:`,
        renderNumberedMenuButtonsHTML()
      );
      return;
    }

    if (stepSession.step === "ASK_SERVICE") {
      const match = clean.match(/^[1-9]$/);
      const num = match ? match[0] : null;
      if (!num || !STEP_SERVICE_MENU[num]) {
        appendStepBotMessage(
          "Por favor responde con un <strong>número del 1 al 9</strong> o selecciona una categoría de la lista:",
          renderNumberedMenuButtonsHTML()
        );
        return;
      }
      stepSession.serviceNumber = num;
      stepSession.serviceName = STEP_SERVICE_MENU[num];
      stepSession.step = "ASK_DETAILS";
      if (chatbotInput) {
        chatbotInput.placeholder = "Paso 5: Escribe talla, color, si deseas apartado 50% o entrega...";
      }
      appendStepBotMessage(
        `Has seleccionado:<br>✅ <strong>${stepSession.serviceName}</strong><br><br>` +
          `<strong>Paso 5 de 5:</strong> Escribe la <strong>talla deseada, color, cantidad</strong> y si deseas <strong>apartado con el 50%</strong> o entrega el sábado en Parque Central / envío:`
      );
      return;
    }

    if (stepSession.step === "ASK_DETAILS") {
      stepSession.details = clean;
      stepSession.step = "COMPLETED";
      stepBotActive = false;
      if (chatbotInput) {
        chatbotInput.placeholder = "Escribe tu pregunta aquí (ej. tallas, apartados, SINPE, entregas)...";
      }

      const completedSnapshot = { ...stepSession };
      const waFormatted = buildWhatsAppOrderText(completedSnapshot);
      const waDirectUrl = buildWhatsAppUrl(waFormatted);
      saveOrderToPageMemory(waFormatted);
      addAdminOrderRecord({
        name: completedSnapshot.name,
        phone: completedSnapshot.phone,
        email: completedSnapshot.email,
        category: completedSnapshot.serviceName,
        details: completedSnapshot.details,
        source: "Asistente 5 Pasos",
        status: completedSnapshot.details.toLowerCase().includes("apart") ? "Apartado 50%" : "Pendiente",
      });
      await copyTextToClipboard(waFormatted);

      // Rellenar también el formulario de contacto inferior automáticamente
      const nameInput = document.getElementById("customerName");
      const detailsInput = document.getElementById("orderDetails");
      const cleanServiceOption = completedSnapshot.serviceName.replace(/^\d+\.\s*/, "");
      if (nameInput) nameInput.value = completedSnapshot.name;
      if (serviceSelect && cleanServiceOption) {
        serviceSelect.value = cleanServiceOption;
      }
      if (detailsInput) {
        detailsInput.value = `Tel: ${completedSnapshot.phone} | Correo: ${completedSnapshot.email} | Prenda: ${completedSnapshot.serviceName} | Detalles: ${completedSnapshot.details}`;
      }

      const summaryHTML =
        `🎉 <strong>¡Ficha de Pedido / Apartado Lista para Enviar!</strong><br><br>` +
        `• <strong>Clienta:</strong> ${escapeHTML(completedSnapshot.name)}<br>` +
        `• <strong>Teléfono:</strong> ${escapeHTML(completedSnapshot.phone)}<br>` +
        `• <strong>Correo:</strong> ${escapeHTML(completedSnapshot.email)}<br>` +
        `• <strong>Categoría:</strong> ${escapeHTML(completedSnapshot.serviceName)}<br>` +
        `• <strong>Talla y Detalles:</strong> ${escapeHTML(completedSnapshot.details)}<br><br>` +
        `Tu pedido ya quedó guardado y pre-cargado. Haz clic abajo para abrir el WhatsApp de <strong>ANGEL MOON</strong> con toda tu lista ya escrita:`;

      const actionsHTML = `
        <div class="chat-order-summary-actions">
          <a href="${waDirectUrl}" target="_blank" rel="noopener noreferrer" class="chat-wa-link js-send-order-wa">
            📲 Enviar Pedido Armado a WhatsApp Ahora
          </a>
          <button type="button" class="chat-copy-btn js-copy-order-wa">
            📋 Volver a copiar ficha del pedido
          </button>
          <span class="chat-copied-notice js-copied-notice">✅ Ficha guardada y lista para enviar en WhatsApp</span>
        </div>
      `;

      appendStepBotMessage(summaryHTML, actionsHTML, completedSnapshot);
    }
  }

  async function handleStepBotUserInput(text) {
    appendChatMessage("user", escapeHTML(text), false);
    await processLocalOrRemoteStep(text);
    if (chatbotInput) chatbotInput.focus();
  }

  if (startStepOrderBtn) {
    startStepOrderBtn.addEventListener("click", async () => {
      stepBotActive = true;
      stepSession = null;
      appendChatMessage("user", "Quiero hacer un pedido o apartado paso a paso", false);
      await processLocalOrRemoteStep("hola");
      if (chatbotInput) chatbotInput.focus();
    });
  }

  if (chatbotForm && chatbotInput) {
    chatbotForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const userQuestion = chatbotInput.value.trim();
      if (!userQuestion) return;

      chatbotInput.value = "";
      const lower = userQuestion.toLowerCase();

      if (
        stepBotActive ||
        lower === "hola" ||
        lower === "menu" ||
        lower === "menú" ||
        lower === "pedido"
      ) {
        stepBotActive = true;
        await handleStepBotUserInput(userQuestion);
        return;
      }

      appendChatMessage("user", escapeHTML(userQuestion), false);
      const answerHTML = matchFreeTextQuestion(userQuestion);
      setTimeout(() => {
        appendChatMessage("bot", answerHTML, true, userQuestion);
      }, 250);
    });
  }

  if (chatbotReset && chatbotMessages) {
    chatbotReset.addEventListener("click", () => {
      stepBotActive = false;
      stepSession = null;
      if (chatbotInput) {
        chatbotInput.placeholder = "Escribe tu pregunta aquí (ej. tallas, apartados, SINPE, entregas, cambios)...";
      }
      chatbotMessages.innerHTML = `
        <div class="chat-msg bot">
          <div class="chat-bubble">
            ¡Holaaa! 👋 Bienvenida a <strong>ANGEL MOON</strong>. Gracias por escribirnos. Estamos felices de ayudarte.<br><br>
            ¿Qué información necesitas?<br>
            • Ver prendas disponibles.<br>
            • Consultar precios y tallas.<br>
            • Información sobre apartados.<br>
            • Información sobre entregas.<br><br>
            <em>¡Estamos para servirte! Selecciona una opción a la izquierda o escribe tu consulta abajo.</em>
          </div>
        </div>
      `;
    });
  }

  /* 9. Fase 5: Protocolo de 4 Crisis Críticas y Estrategia Multicanal */
  const crisisTabs = document.querySelectorAll(".crisis-tab");
  const crisisWorkspace = document.getElementById("crisisWorkspace");

  const CRISIS_DATA = {
    viral: {
      badge: "Crisis 01 · Reputación Digital",
      strategy: "Tono empático, transparente y orientado a solución",
      title: "Video viral contra la empresa",
      complaint:
        "\"Acabo de ver un video en TikTok diciendo que una blusa llegó diferente a la foto y que no contestaron rápido. ¿Cómo sé que mi compra en ANGEL MOON es segura?\"",
      botTrigger: "Vi un video viral con una queja sobre una prenda, ¿qué respuesta dan?",
      channels: [
        {
          id: "whatsapp",
          name: "WhatsApp",
          tone: "Cercano y resolutivo",
          body:
            "¡Holaaa! 🤍 Gracias por escribirnos con total confianza. En ANGEL MOON tomamos cada comentario con mucha seriedad.\n\n" +
            "Ya estamos atendiendo personalmente ese caso con la clienta para revisar la prenda y darle una solución justa hoy mismo. Recuerda que antes de cada envío o entrega te enviamos foto y medidas reales de tu prenda para tu tranquilidad. ¿Te gustaría que revisemos juntas la prenda que te interesa?",
        },
        {
          id: "email",
          name: "Correo Electrónico",
          tone: "Formal y estructurado",
          body:
            "Asunto: Respuesta oficial y compromiso de calidad — ANGEL MOON\n\n" +
            "Estimada clienta:\n" +
            "Agradecemos que se haya comunicado con nosotros. En ANGEL MOON nuestra prioridad es la satisfacción y transparencia en cada compra.\n\n" +
            "Respecto a la situación mencionada, nuestra encargada ya estableció contacto directo para realizar la revisión correspondiente y aplicar nuestra política de garantía y cambio. Reafirmamos nuestro compromiso de enviar verificación fotográfica previa en cada pedido.\n\n" +
            "Quedamos a su entera disposición,\nEquipo ANGEL MOON · Fashion • Style • More",
        },
        {
          id: "social",
          name: "Redes Sociales",
          tone: "Público, sereno y humano",
          body:
            "En ANGEL MOON escuchamos con respeto cada experiencia. 🤍 Ya nos pusimos en contacto directo por mensaje privado para revisar el caso y brindar una solución inmediata.\n\n" +
            "Seguimos mejorando cada detalle para ofrecerles prendas de calidad, medidas verificadas y atención honesta. Gracias por su confianza ✨.",
        },
      ],
    },
    asistente: {
      badge: "Crisis 02 · Atención Automatizada",
      strategy: "Disculpa inmediata + escalado humano",
      title: "Respuesta inapropiada del asistente",
      complaint:
        "\"Le pregunté al asistente virtual por un cambio de talla y sentí que la respuesta fue fría y no resolvió mi problema.\"",
      botTrigger: "El asistente me dio una respuesta inapropiada y no resolvió mi consulta.",
      channels: [
        {
          id: "whatsapp",
          name: "WhatsApp",
          tone: "Cálido y directo",
          body:
            "¡Hola! 🙏 Te pedimos una sincera disculpa si la respuesta automática del asistente no fue clara ni cálida como mereces.\n\n" +
            "A partir de este momento te atiendo personalmente. Cuéntame qué talla o cambio necesitas revisar y lo solucionamos juntas de inmediato. 💖",
        },
        {
          id: "email",
          name: "Correo Electrónico",
          tone: "Formal y correctivo",
          body:
            "Asunto: Disculpa por atención automatizada y seguimiento personalizado — ANGEL MOON\n\n" +
            "Estimada clienta:\n" +
            "Lamentamos sinceramente el inconveniente ocasionado por la respuesta de nuestro asistente virtual. Su retroalimentación es muy valiosa para nosotros.\n\n" +
            "Hemos escalado su caso directamente a la encargada de tienda y estamos ajustando el flujo del asistente para evitar que vuelva a ocurrir. Puede responder a este correo o escribirnos al +506 7097-3956 para resolver su cambio de inmediato.\n\n" +
            "Atentamente,\nDirección de Servicio al Cliente · ANGEL MOON",
        },
        {
          id: "social",
          name: "Redes Sociales",
          tone: "Transparente y cercano",
          body:
            "¡Gracias por avisarnos! 🙏 Nuestra esencia en ANGEL MOON es el trato amable y cercano. Lamentamos si nuestro bot automático no estuvo a la altura; ya estamos ajustándolo y nuestra encargada te atiende directo por WhatsApp (+506 7097-3956) para ayudarte hoy mismo. 🤍",
        },
      ],
    },
    datos: {
      badge: "Crisis 03 · Privacidad y Seguridad",
      strategy: "Respaldo institucional, calma y acción clara",
      title: "Filtración de base de datos",
      complaint:
        "\"Me preocupa que mi número de teléfono, correo y datos de apartado hayan quedado expuestos. ¿Qué está haciendo ANGEL MOON?\"",
      botTrigger: "Me preocupa una posible filtración de datos personales y privacidad.",
      channels: [
        {
          id: "whatsapp",
          name: "WhatsApp",
          tone: "Sereno y protector",
          body:
            "Hola, entendemos completamente tu preocupación y agradecemos que nos escribas. 🔒\n\n" +
            "En ANGEL MOON protegemos tus datos (nombre, teléfono y correo) exclusivamente para coordinar tus pedidos y apartados. Ya revisamos nuestros accesos de forma preventiva y te confirmamos que no solicitamos contraseñas ni datos bancarios por chat. Si deseas actualizar o eliminar tu registro, solo indícanos y lo hacemos al instante.",
        },
        {
          id: "email",
          name: "Correo Electrónico",
          tone: "Institucional y verificable",
          body:
            "Asunto: Aviso preventivo sobre protección de datos personales — ANGEL MOON\n\n" +
            "Estimada clienta:\n" +
            "En ANGEL MOON la seguridad de su información es prioritaria. Ante cualquier consulta sobre nuestra base de datos, le informamos que hemos reforzado nuestros controles de acceso y que jamás almacenamos datos financieros ni tarjetas (los pagos se realizan únicamente vía SINPE Móvil o efectivo).\n\n" +
            "Si desea ejercer su derecho de verificación o eliminación de sus datos de contacto, puede solicitarlo respondiendo a este correo.\n\n" +
            "Cordialmente,\nEquipo ANGEL MOON",
        },
        {
          id: "social",
          name: "Redes Sociales",
          tone: "Claro y preventivo",
          body:
            "Comunicado importante para nuestra comunidad ANGEL MOON 🔒✨: Protegemos tus datos personales con total responsabilidad. Recordamos que nunca solicitamos claves, códigos ni datos de tarjetas por mensaje. Ante cualquier duda, escríbenos por nuestros canales oficiales verificados.",
        },
      ],
    },
    proveedor: {
      badge: "Crisis 04 · Cadena de Suministro",
      strategy: "Garantía del 50% de apartado y alternativas",
      title: "Proveedor clave dejó de operar",
      complaint:
        "\"Aparté un conjunto con el 50% para este sábado y me preocupa saber si el cierre del proveedor afectará mi entrega.\"",
      botTrigger: "Un proveedor dejó de operar, ¿qué pasa con mi apartado del 50%?",
      channels: [
        {
          id: "whatsapp",
          name: "WhatsApp",
          tone: "Honesto y con opciones",
          body:
            "¡Hola! 💎 Queremos darte total tranquilidad con tu apartado en ANGEL MOON.\n\n" +
            "Debido a que uno de nuestros proveedores dejó de operar, activamos nuestro plan de respaldo con proveedores alternos de igual calidad. Tu abono del 50% está 100% protegido: puedes elegir una prenda equivalente de la nueva colección o solicitar el reintegro completo de tu dinero sin ningún problema. ¿Cuál opción prefieres?",
        },
        {
          id: "email",
          name: "Correo Electrónico",
          tone: "Formal y con garantías",
          body:
            "Asunto: Actualización sobre su apartado y garantía de respaldo — ANGEL MOON\n\n" +
            "Estimada clienta:\n" +
            "Le informamos con total transparencia que uno de nuestros proveedores externos ha cesado operaciones recientemente. No obstante, en ANGEL MOON respaldamos íntegramente su apartado del 50%.\n\n" +
            "Ponemos a su disposición dos alternativas inmediatas:\n" +
            "1. Cambio por una prenda equivalente disponible para entrega este sábado en Parque Central o envío.\n" +
            "2. Reembolso del 100% de su abono vía SINPE Móvil en menos de 24 horas.\n\n" +
            "Agradecemos su comprensión y confianza,\nANGEL MOON",
        },
        {
          id: "social",
          name: "Redes Sociales",
          tone: "Transparente y tranquilizador",
          body:
            "En ANGEL MOON la honestidad va primero ✨. Ante el cierre de un proveedor externo, ya trabajamos con nuevos aliados manteniendo nuestra calidad y precios. Todas nuestras clientas con apartado activo tienen su 50% totalmente respaldado (cambio prioritario o reintegro inmediato). ¡Gracias por confiar en nosotras! 🤍",
        },
      ],
    },
  };

  function renderCrisisWorkspace(crisisKey) {
    if (!crisisWorkspace) return;
    const item = CRISIS_DATA[crisisKey];
    if (!item) return;

    const channelsHTML = item.channels
      .map(
        (ch) => `
        <article class="channel-card">
          <div>
            <div class="channel-header">
              <span class="channel-title">${escapeHTML(ch.name)}</span>
              <span class="channel-tone">${escapeHTML(ch.tone)}</span>
            </div>
            <p class="channel-body">${escapeHTML(ch.body)}</p>
          </div>
          <div class="channel-actions">
            <button type="button" class="btn-copy-channel" data-copy-text="${escapeHTML(ch.body)}">
              📋 Copiar respuesta
            </button>
            <span class="channel-copy-status" aria-live="polite"></span>
          </div>
        </article>
      `
      )
      .join("");

    crisisWorkspace.innerHTML = `
      <div class="crisis-complaint-card">
        <div class="crisis-complaint-info">
          <div class="crisis-meta">
            <span class="crisis-badge">${escapeHTML(item.badge)}</span>
            <span class="crisis-badge crisis-badge-strategy">${escapeHTML(item.strategy)}</span>
          </div>
          <h3>Queja simulada: ${escapeHTML(item.title)}</h3>
          <p class="crisis-quote">${escapeHTML(item.complaint)}</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm js-simulate-crisis-bot" data-trigger="${escapeHTML(item.botTrigger)}">
          Probar queja en el Asistente ↓
        </button>
      </div>
      <div class="crisis-channels-grid">
        ${channelsHTML}
      </div>
    `;

    // Listeners para copiar cada versión multicanal
    crisisWorkspace.querySelectorAll(".btn-copy-channel").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const textToCopy = btn.getAttribute("data-copy-text") || "";
        const statusEl = btn.parentElement?.querySelector(".channel-copy-status");
        const copied = await copyTextToClipboard(textToCopy);
        if (statusEl) {
          statusEl.textContent = copied ? "✅ Copiado" : "No se pudo copiar";
          setTimeout(() => {
            statusEl.textContent = "";
          }, 2500);
        }
      });
    });

    // Listener para probar la queja directamente en el chatbot
    const simBtn = crisisWorkspace.querySelector(".js-simulate-crisis-bot");
    if (simBtn) {
      simBtn.addEventListener("click", () => {
        const triggerText = simBtn.getAttribute("data-trigger");
        const chatSection = document.getElementById("preguntas");
        if (chatSection) {
          chatSection.scrollIntoView({ behavior: "smooth" });
        }
        if (triggerText) {
          stepBotActive = false;
          stepSession = null;
          appendChatMessage("user", escapeHTML(triggerText), false);
          const replyHTML = matchFreeTextQuestion(triggerText);
          setTimeout(() => {
            appendChatMessage("bot", replyHTML, true, triggerText);
          }, 280);
        }
      });
    }
  }

  if (crisisTabs.length && crisisWorkspace) {
    renderCrisisWorkspace("viral");

    crisisTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const key = tab.getAttribute("data-crisis");
        if (!key) return;
        crisisTabs.forEach((t) => {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        renderCrisisWorkspace(key);
      });
    });
  }

  /* 10. Panel de Administración (Detrás de Telón) */
  const ADMIN_ORDERS_KEY = "angel_moon_admin_orders_v1";
  const ADMIN_CRISIS_KEY = "angel_moon_admin_crisis_v1";
  const ADMIN_AUTH_KEY = "angel_moon_admin_auth_v1";
  const ADMIN_USERS = {
    admin: "angelmoon2026",
    administradora: "angelmoon2026",
  };

  function getDefaultAdminOrders() {
    return [
      {
        id: "ord-1",
        date: "2026-12-05",
        name: "Sofía Valverde",
        phone: "8842-1930",
        email: "sofia.v@correo.com",
        category: "Vestidos Midi y de Ocasión (₡16.500 – ₡21.900)",
        details: "Talla M, vestido midi vino, apartado 50% (₡10.950 SINPE), entrega Sábado Parque Central.",
        source: "Asistente 5 Pasos",
        status: "Apartado 50%",
      },
      {
        id: "ord-2",
        date: "2026-12-06",
        name: "Camila Rojas",
        phone: "7120-4481",
        email: "camila.r@correo.com",
        category: "Blusas Satinadas y Casuales (₡12.500 – ₡14.900)",
        details: "Talla S, blusa satinada crema, pago completo SINPE Móvil, envío San José.",
        source: "WhatsApp",
        status: "Entregado",
      },
      {
        id: "ord-3",
        date: "2026-12-07",
        name: "Valeria Méndez",
        phone: "8391-5502",
        email: "valeria.m@correo.com",
        category: "Conjuntos Coordinados 2 Piezas (₡18.900 – ₡24.500)",
        details: "Talla L, conjunto sastrero 2 piezas, consulta disponibilidad y medidas.",
        source: "Formulario Web",
        status: "Pendiente",
      },
    ];
  }

  function getDefaultAdminCrisis() {
    return [
      {
        id: "cr-1",
        date: "2026-12-06",
        client: "Usuario TikTok (@moda.cr)",
        channel: "Redes Sociales",
        type: "Video viral contra la empresa",
        summary: "Comentario por diferencia de tono en blusa. Se respondió público y por privado con cambio inmediato.",
        status: "Resuelto",
      },
      {
        id: "cr-2",
        date: "2026-12-07",
        client: "Daniela Mora",
        channel: "WhatsApp",
        type: "Respuesta inapropiada del asistente",
        summary: "Bot no entendió solicitud de cambio. Escalado a encargada y ajuste de respuestas en script.js.",
        status: "Resuelto",
      },
      {
        id: "cr-3",
        date: "2026-12-07",
        client: "Andrea Solís",
        channel: "Correo Electrónico",
        type: "Filtración de base de datos",
        summary: "Consulta preventiva sobre privacidad de teléfono y correo. Se envió comunicado formal de respaldo.",
        status: "En revisión",
      },
      {
        id: "cr-4",
        date: "2026-12-08",
        client: "Paula Jiménez",
        channel: "WhatsApp",
        type: "Proveedor clave dejó de operar",
        summary: "Apartado 50% afectado por cierre de proveedor. Se ofreció prenda equivalente o reembolso total.",
        status: "Escalado",
      },
    ];
  }

  function loadStorageArray(key, fallbackFn) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignorar errores de storage
    }
    const seed = fallbackFn();
    try {
      localStorage.setItem(key, JSON.stringify(seed));
    } catch {
      // Ignorar
    }
    return seed;
  }

  function saveStorageArray(key, arr) {
    try {
      localStorage.setItem(key, JSON.stringify(arr));
    } catch {
      // Ignorar
    }
  }

  function addAdminOrderRecord(record) {
    const orders = loadStorageArray(ADMIN_ORDERS_KEY, getDefaultAdminOrders);
    const today = new Date().toISOString().slice(0, 10);
    orders.unshift({
      id: "ord-" + Date.now(),
      date: today,
      name: record.name || "Clienta",
      phone: record.phone || "-",
      email: record.email || "-",
      category: record.category || "-",
      details: record.details || "-",
      source: record.source || "Web",
      status: record.status || "Pendiente",
    });
    saveStorageArray(ADMIN_ORDERS_KEY, orders);
    if (adminDashboardView && !adminDashboardView.hidden) {
      renderAdminDashboard();
    }
  }

  const openAdminBtn = document.getElementById("openAdminBtn");
  const closeAdminBtn = document.getElementById("closeAdminBtn");
  const adminModalOverlay = document.getElementById("adminModalOverlay");
  const adminLoginView = document.getElementById("adminLoginView");
  const adminDashboardView = document.getElementById("adminDashboardView");
  const adminLoginForm = document.getElementById("adminLoginForm");
  const adminLoginError = document.getElementById("adminLoginError");
  const adminLogoutBtn = document.getElementById("adminLogoutBtn");
  const adminKpis = document.getElementById("adminKpis");
  const adminOrdersBody = document.getElementById("adminOrdersBody");
  const adminCrisisBody = document.getElementById("adminCrisisBody");
  const adminSearchInput = document.getElementById("adminSearchInput");
  const adminStatusFilter = document.getElementById("adminStatusFilter");
  const toggleNewOrderRowBtn = document.getElementById("toggleNewOrderRowBtn");
  const adminNewOrderForm = document.getElementById("adminNewOrderForm");
  const toggleNewCrisisRowBtn = document.getElementById("toggleNewCrisisRowBtn");
  const adminNewCrisisForm = document.getElementById("adminNewCrisisForm");
  const exportAdminCsvBtn = document.getElementById("exportAdminCsvBtn");

  function isAdminAuthenticated() {
    try {
      return sessionStorage.getItem(ADMIN_AUTH_KEY) === "1";
    } catch {
      return false;
    }
  }

  function setAdminAuthenticated(val) {
    try {
      if (val) sessionStorage.setItem(ADMIN_AUTH_KEY, "1");
      else sessionStorage.removeItem(ADMIN_AUTH_KEY);
    } catch {
      // Ignorar
    }
  }

  function renderAdminDashboard() {
    const orders = loadStorageArray(ADMIN_ORDERS_KEY, getDefaultAdminOrders);
    const crises = loadStorageArray(ADMIN_CRISIS_KEY, getDefaultAdminCrisis);

    if (adminKpis) {
      const apartados = orders.filter((o) => o.status === "Apartado 50%").length;
      const entregados = orders.filter((o) => o.status === "Entregado").length;
      const crisisPendientes = crises.filter((c) => c.status !== "Resuelto").length;

      adminKpis.innerHTML = `
        <div class="admin-kpi-pill"><strong>${orders.length}</strong><span>Total Registros</span></div>
        <div class="admin-kpi-pill"><strong>${apartados}</strong><span>Apartados 50%</span></div>
        <div class="admin-kpi-pill"><strong>${entregados}</strong><span>Entregados</span></div>
        <div class="admin-kpi-pill"><strong>${crisisPendientes}</strong><span>Crisis Activas</span></div>
      `;
    }

    if (adminOrdersBody) {
      const q = (adminSearchInput?.value || "").trim().toLowerCase();
      const statusFilter = adminStatusFilter?.value || "all";

      const filtered = orders.filter((o) => {
        const matchesStatus = statusFilter === "all" || o.status === statusFilter;
        const matchesQuery =
          !q ||
          o.name.toLowerCase().includes(q) ||
          o.phone.toLowerCase().includes(q) ||
          o.category.toLowerCase().includes(q) ||
          o.details.toLowerCase().includes(q) ||
          o.status.toLowerCase().includes(q);
        return matchesStatus && matchesQuery;
      });

      const statuses = ["Pendiente", "Apartado 50%", "Pagado", "Entregado", "Cancelado"];

      adminOrdersBody.innerHTML = filtered.length
        ? filtered
            .map((o) => {
              const optionsHTML = statuses
                .map(
                  (st) =>
                    `<option value="${escapeHTML(st)}" ${o.status === st ? "selected" : ""}>${escapeHTML(st)}</option>`
                )
                .join("");
              const waMsg = `Hola ${o.name} ✨, te escribimos de ANGEL MOON sobre tu solicitud (${o.category}). Estado actual: ${o.status}.`;
              return `
                <tr>
                  <td>${escapeHTML(o.date)}</td>
                  <td><strong>${escapeHTML(o.name)}</strong></td>
                  <td>${escapeHTML(o.phone)}<br><small>${escapeHTML(o.email)}</small></td>
                  <td>${escapeHTML(o.category)}</td>
                  <td>${escapeHTML(o.details)}</td>
                  <td>${escapeHTML(o.source)}</td>
                  <td>
                    <select class="admin-status-select js-order-status" data-id="${escapeHTML(o.id)}">
                      ${optionsHTML}
                    </select>
                  </td>
                  <td>
                    <div class="admin-row-actions">
                      <a href="${buildWhatsAppUrl(waMsg)}" target="_blank" rel="noopener noreferrer" class="admin-mini-btn">WhatsApp</a>
                      <button type="button" class="admin-mini-btn admin-mini-btn-danger js-delete-order" data-id="${escapeHTML(o.id)}">Eliminar</button>
                    </div>
                  </td>
                </tr>
              `;
            })
            .join("")
        : `<tr><td colspan="8">No hay registros que coincidan con la búsqueda.</td></tr>`;

      adminOrdersBody.querySelectorAll(".js-order-status").forEach((sel) => {
        sel.addEventListener("change", () => {
          const id = sel.getAttribute("data-id");
          const current = loadStorageArray(ADMIN_ORDERS_KEY, getDefaultAdminOrders);
          const idx = current.findIndex((x) => x.id === id);
          if (idx >= 0) {
            current[idx].status = sel.value;
            saveStorageArray(ADMIN_ORDERS_KEY, current);
            renderAdminDashboard();
          }
        });
      });

      adminOrdersBody.querySelectorAll(".js-delete-order").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          const current = loadStorageArray(ADMIN_ORDERS_KEY, getDefaultAdminOrders).filter(
            (x) => x.id !== id
          );
          saveStorageArray(ADMIN_ORDERS_KEY, current);
          renderAdminDashboard();
        });
      });
    }

    if (adminCrisisBody) {
      const crisisStatuses = ["En revisión", "Escalado", "Resuelto"];
      adminCrisisBody.innerHTML = crises.length
        ? crises
            .map((c) => {
              const optionsHTML = crisisStatuses
                .map(
                  (st) =>
                    `<option value="${escapeHTML(st)}" ${c.status === st ? "selected" : ""}>${escapeHTML(st)}</option>`
                )
                .join("");
              return `
                <tr>
                  <td>${escapeHTML(c.date)}</td>
                  <td><strong>${escapeHTML(c.client)}</strong><br><small>${escapeHTML(c.channel)}</small></td>
                  <td>${escapeHTML(c.type)}</td>
                  <td>${escapeHTML(c.summary)}</td>
                  <td>
                    <select class="admin-status-select js-crisis-status" data-id="${escapeHTML(c.id)}">
                      ${optionsHTML}
                    </select>
                  </td>
                  <td>
                    <button type="button" class="admin-mini-btn admin-mini-btn-danger js-delete-crisis" data-id="${escapeHTML(c.id)}">Eliminar</button>
                  </td>
                </tr>
              `;
            })
            .join("")
        : `<tr><td colspan="6">No hay incidencias registradas.</td></tr>`;

      adminCrisisBody.querySelectorAll(".js-crisis-status").forEach((sel) => {
        sel.addEventListener("change", () => {
          const id = sel.getAttribute("data-id");
          const current = loadStorageArray(ADMIN_CRISIS_KEY, getDefaultAdminCrisis);
          const idx = current.findIndex((x) => x.id === id);
          if (idx >= 0) {
            current[idx].status = sel.value;
            saveStorageArray(ADMIN_CRISIS_KEY, current);
            renderAdminDashboard();
          }
        });
      });

      adminCrisisBody.querySelectorAll(".js-delete-crisis").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          const current = loadStorageArray(ADMIN_CRISIS_KEY, getDefaultAdminCrisis).filter(
            (x) => x.id !== id
          );
          saveStorageArray(ADMIN_CRISIS_KEY, current);
          renderAdminDashboard();
        });
      });
    }
  }

  function syncAdminViews() {
    const loggedIn = isAdminAuthenticated();
    if (adminLoginView) adminLoginView.hidden = loggedIn;
    if (adminDashboardView) adminDashboardView.hidden = !loggedIn;
    if (loggedIn) {
      renderAdminDashboard();
    }
  }

  function openAdminModal() {
    if (!adminModalOverlay) return;
    adminModalOverlay.hidden = false;
    document.body.style.overflow = "hidden";
    if (adminLoginError) adminLoginError.textContent = "";
    syncAdminViews();
    if (!isAdminAuthenticated()) {
      document.getElementById("adminUser")?.focus();
    }
  }

  function closeAdminModal() {
    if (!adminModalOverlay) return;
    adminModalOverlay.hidden = true;
    document.body.style.overflow = "";
  }

  if (openAdminBtn) {
    openAdminBtn.addEventListener("click", () => {
      if (mainNav && mainNav.classList.contains("open")) {
        mainNav.classList.remove("open");
        menuToggle?.setAttribute("aria-expanded", "false");
      }
      openAdminModal();
    });
  }

  if (closeAdminBtn) {
    closeAdminBtn.addEventListener("click", closeAdminModal);
  }

  if (adminModalOverlay) {
    adminModalOverlay.addEventListener("click", (e) => {
      if (e.target === adminModalOverlay) closeAdminModal();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && adminModalOverlay && !adminModalOverlay.hidden) {
      closeAdminModal();
    }
  });

  if (adminLoginForm) {
    adminLoginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const user = (document.getElementById("adminUser")?.value || "").trim().toLowerCase();
      const pass = document.getElementById("adminPass")?.value || "";
      if (ADMIN_USERS[user] && ADMIN_USERS[user] === pass) {
        setAdminAuthenticated(true);
        if (adminLoginError) adminLoginError.textContent = "";
        adminLoginForm.reset();
        syncAdminViews();
      } else if (adminLoginError) {
        adminLoginError.textContent = "Usuario o contraseña incorrectos.";
      }
    });
  }

  if (adminLogoutBtn) {
    adminLogoutBtn.addEventListener("click", () => {
      setAdminAuthenticated(false);
      syncAdminViews();
    });
  }

  document.querySelectorAll(".admin-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.getAttribute("data-atab");
      document.querySelectorAll(".admin-tab").forEach((t) => t.classList.remove("active"));
      document.querySelectorAll(".admin-panel").forEach((p) => p.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(`adminPanel-${target}`)?.classList.add("active");
    });
  });

  if (adminSearchInput) adminSearchInput.addEventListener("input", renderAdminDashboard);
  if (adminStatusFilter) adminStatusFilter.addEventListener("change", renderAdminDashboard);

  if (toggleNewOrderRowBtn && adminNewOrderForm) {
    toggleNewOrderRowBtn.addEventListener("click", () => {
      adminNewOrderForm.hidden = !adminNewOrderForm.hidden;
    });
    adminNewOrderForm.addEventListener("submit", (e) => {
      e.preventDefault();
      addAdminOrderRecord({
        name: document.getElementById("newOrderName")?.value.trim(),
        phone: document.getElementById("newOrderPhone")?.value.trim(),
        email: document.getElementById("newOrderEmail")?.value.trim() || "-",
        category: document.getElementById("newOrderCategory")?.value.trim(),
        details: document.getElementById("newOrderDetails")?.value.trim(),
        source: "Registro Manual Admin",
        status: document.getElementById("newOrderStatus")?.value || "Pendiente",
      });
      adminNewOrderForm.reset();
      adminNewOrderForm.hidden = true;
      renderAdminDashboard();
    });
  }

  if (toggleNewCrisisRowBtn && adminNewCrisisForm) {
    toggleNewCrisisRowBtn.addEventListener("click", () => {
      adminNewCrisisForm.hidden = !adminNewCrisisForm.hidden;
    });
    adminNewCrisisForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const crises = loadStorageArray(ADMIN_CRISIS_KEY, getDefaultAdminCrisis);
      crises.unshift({
        id: "cr-" + Date.now(),
        date: new Date().toISOString().slice(0, 10),
        client: document.getElementById("newCrisisClient")?.value.trim() || "Clienta",
        type: document.getElementById("newCrisisType")?.value || "Video viral contra la empresa",
        channel: document.getElementById("newCrisisChannel")?.value || "WhatsApp",
        summary: document.getElementById("newCrisisSummary")?.value.trim() || "-",
        status: "En revisión",
      });
      saveStorageArray(ADMIN_CRISIS_KEY, crises);
      adminNewCrisisForm.reset();
      adminNewCrisisForm.hidden = true;
      renderAdminDashboard();
    });
  }

  if (exportAdminCsvBtn) {
    exportAdminCsvBtn.addEventListener("click", () => {
      const orders = loadStorageArray(ADMIN_ORDERS_KEY, getDefaultAdminOrders);
      const headers = ["Fecha", "Clienta", "Telefono", "Correo", "Categoria", "Detalles", "Origen", "Estado"];
      const escapeCsv = (val) => `"${String(val || "").replace(/"/g, '""')}"`;
      const rows = orders.map((o) =>
        [o.date, o.name, o.phone, o.email, o.category, o.details, o.source, o.status]
          .map(escapeCsv)
          .join(",")
      );
      const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "angel-moon-registros.csv";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    });
  }
});
