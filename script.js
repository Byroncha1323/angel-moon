/* ==========================================================================
   ANGEL MOON — Lógica Principal, CRM y Asistente WhatsApp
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
  let lastOrderSubmitAt = 0;

  if (orderForm) {
    orderForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const hpInput = document.getElementById("orderCompany");
      if (hpInput && hpInput.value.trim() !== "") {
        return; // Bloqueo silencioso antispam (honeypot)
      }

      const now = Date.now();
      if (now - lastOrderSubmitAt < 5000) {
        if (formFeedback) {
          formFeedback.className = "form-feedback is-error";
          formFeedback.textContent = "Por favor espera unos segundos antes de enviar otra solicitud.";
        }
        return;
      }

      const nameEl = document.getElementById("customerName");
      const serviceEl = document.getElementById("serviceType");
      const detailsEl = document.getElementById("orderDetails");

      [nameEl, serviceEl, detailsEl].forEach((el) => {
        if (el) {
          el.classList.remove("input-invalid");
          el.removeAttribute("aria-invalid");
        }
      });

      const name = (nameEl?.value || "").trim();
      const service = serviceEl?.value || "";
      const details = (detailsEl?.value || "").trim();

      if (name.length < 2) {
        nameEl?.classList.add("input-invalid");
        nameEl?.setAttribute("aria-invalid", "true");
        nameEl?.focus();
        if (formFeedback) {
          formFeedback.className = "form-feedback is-error";
          formFeedback.textContent = "Por favor escribe tu nombre completo (mínimo 2 caracteres).";
        }
        return;
      }

      if (details.length < 5) {
        detailsEl?.classList.add("input-invalid");
        detailsEl?.setAttribute("aria-invalid", "true");
        detailsEl?.focus();
        if (formFeedback) {
          formFeedback.className = "form-feedback is-error";
          formFeedback.textContent = "Indícanos talla, color o detalles de entrega (mínimo 5 caracteres).";
        }
        return;
      }

      lastOrderSubmitAt = now;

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
        formFeedback.className = "form-feedback is-success";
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

  let lastChatSentAt = 0;

  if (chatbotForm && chatbotInput) {
    chatbotForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const hpChat = document.getElementById("chatbotHp");
      if (hpChat && hpChat.value.trim() !== "") return;

      const now = Date.now();
      if (now - lastChatSentAt < 800) return;

      const userQuestion = chatbotInput.value.trim();
      if (!userQuestion) return;
      lastChatSentAt = now;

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

  /* 9. Protocolo Interno ante Situaciones Críticas y Estrategia Multicanal */
  const crisisTabs = document.querySelectorAll(".crisis-tab");
  const crisisWorkspace = document.getElementById("crisisWorkspace");

  const CRISIS_DATA = {
    viral: {
      badge: "Crisis 01 · Reputación Digital",
      strategy: "Disculpa breve, sin culpar a la clienta, acción concreta con plazo",
      title: "Video viral contra la empresa",
      complaint:
        "\"Acabo de ver un video en redes diciendo que una blusa llegó diferente a la foto y que no contestaron rápido. ¿Cómo sé que mi compra en ANGEL MOON es segura?\"",
      botTrigger: "Vi un video viral con una queja sobre una prenda, ¿qué respuesta dan?",
      channels: [
        {
          id: "whatsapp",
          name: "WhatsApp",
          tone: "Cercano, breve y resolutivo",
          body:
            "¡Hola! 🤍 Lamentamos la preocupación que generó ese video. En ANGEL MOON ya contactamos directamente a la clienta para revisar su prenda y resolver el caso hoy mismo.\n\n" +
            "Para tu tranquilidad, antes de cada entrega o envío por Uber Flash enviamos fotografía y medidas reales. ¿Te gustaría verificar la prenda que te interesa?",
        },
        {
          id: "email",
          name: "Correo Electrónico",
          tone: "Formal, ≤120 palabras y con plazo",
          body:
            "Asunto: Seguimiento y compromiso de calidad — ANGEL MOON\n\n" +
            "Estimada clienta:\n" +
            "Lamentamos sinceramente la inquietud generada por el video que circula en redes sociales. Entendemos lo importante que es recibir exactamente la prenda esperada.\n\n" +
            "Hoy mismo nuestra encargada contactó a la compradora para revisar el pedido y aplicar nuestra garantía de cambio en menos de 24 horas. En cada compra enviamos verificación fotográfica previa a la entrega.\n\n" +
            "Atentamente,\nEquipo de Atención al Cliente · ANGEL MOON",
        },
        {
          id: "social",
          name: "Redes Sociales",
          tone: "Público, sereno y transparente",
          body:
            "En ANGEL MOON agradecemos cada comentario. 🤍 Lamentamos el inconveniente presentado; hoy mismo contactamos por mensaje privado a la clienta para darle una solución directa en menos de 24 horas.\n\n" +
            "Seguimos reforzando la verificación de medidas y fotos reales antes de cada entrega. Gracias por su confianza ✨.",
        },
      ],
    },
    asistente: {
      badge: "Crisis 02 · Atención Automatizada",
      strategy: "Disculpa inmediata + escalado humano con hora definida",
      title: "Respuesta inapropiada del asistente",
      complaint:
        "\"Le pregunté al asistente virtual por un cambio de talla y sentí que la respuesta fue fría y no resolvió mi problema.\"",
      botTrigger: "El asistente me dio una respuesta inapropiada y no resolvió mi consulta.",
      channels: [
        {
          id: "whatsapp",
          name: "WhatsApp",
          tone: "Cálido, directo y humano",
          body:
            "¡Hola! 🙏 Te pedimos una sincera disculpa porque la respuesta automática no fue clara ni cálida como mereces.\n\n" +
            "A partir de este momento te atiendo personalmente. Indícame la talla o prenda que necesitas cambiar y hoy mismo, antes de las 5:00 p. m., coordinamos la solución. 💖",
        },
        {
          id: "email",
          name: "Correo Electrónico",
          tone: "Formal, correctivo y con plazo",
          body:
            "Asunto: Disculpa y seguimiento personalizado a su consulta — ANGEL MOON\n\n" +
            "Estimada clienta:\n" +
            "Lamentamos sinceramente el inconveniente ocasionado por la respuesta de nuestro asistente virtual. Su experiencia es muy importante para nosotros.\n\n" +
            "Hoy mismo escalamos su caso a la encargada de tienda y estamos corrigiendo el flujo automático. Antes de las 5:00 p. m. recibirá confirmación directa por WhatsApp (+506 7097-3956) o por este medio para resolver su cambio.\n\n" +
            "Atentamente,\nServicio al Cliente · ANGEL MOON",
        },
        {
          id: "social",
          name: "Redes Sociales",
          tone: "Transparente y cercano",
          body:
            "¡Gracias por avisarnos! 🙏 Lamentamos si nuestro asistente automático no respondió con la calidez que caracteriza a ANGEL MOON. Ya corregimos el mensaje y nuestra encargada te atiende hoy mismo por WhatsApp (+506 7097-3956) para resolver tu caso. 🤍",
        },
      ],
    },
    datos: {
      badge: "Crisis 03 · Privacidad y Bases de Datos",
      strategy: "Protección de datos, calma y acción verificable",
      title: "Filtración de base de datos",
      complaint:
        "\"Me preocupa que mi número de teléfono, correo y datos de apartado hayan quedado expuestos. ¿Qué está haciendo ANGEL MOON?\"",
      botTrigger: "Me preocupa una posible filtración de datos personales y privacidad.",
      channels: [
        {
          id: "whatsapp",
          name: "WhatsApp",
          tone: "Sereno, claro y protector",
          body:
            "Hola, entendemos tu preocupación y te pedimos tranquilidad. 🔒 En ANGEL MOON solo guardamos los datos mínimos para tu entrega y nunca almacenamos tarjetas ni claves.\n\n" +
            "Hoy mismo auditamos y restringimos nuestros accesos. Si deseas verificar o eliminar tu ficha de cliente, respóndenos por aquí y lo hacemos en menos de 2 horas.",
        },
        {
          id: "email",
          name: "Correo Electrónico",
          tone: "Institucional, concreto y verificable",
          body:
            "Asunto: Informe de seguridad y protección de datos personales — ANGEL MOON\n\n" +
            "Estimada clienta:\n" +
            "Lamentamos la preocupación generada respecto a la privacidad de su información. En ANGEL MOON solo solicitamos datos básicos de contacto y no almacenamos datos bancarios ni tarjetas.\n\n" +
            "Hoy mismo reforzamos los permisos de acceso a nuestra base de datos. Si desea revisar, actualizar o eliminar su registro, responda a este correo y lo procesaremos en menos de 24 horas.\n\n" +
            "Atentamente,\nDirección de Servicio al Cliente · ANGEL MOON",
        },
        {
          id: "social",
          name: "Redes Sociales",
          tone: "Preventivo y tranquilizador",
          body:
            "Comunicado importante 🔒✨: En ANGEL MOON protegemos sus datos personales con acceso restringido y nunca solicitamos contraseñas ni tarjetas por chat. Hoy reforzamos nuestros controles preventivos. Ante cualquier duda, escríbanos por nuestros canales oficiales.",
        },
      ],
    },
    proveedor: {
      badge: "Crisis 04 · Cadena de Suministro",
      strategy: "Respaldo total del apartado 50% y opciones inmediatas",
      title: "Proveedor clave dejó de operar",
      complaint:
        "\"Aparté un conjunto con el 50% para este sábado y me preocupa saber si el cierre del proveedor afectará mi entrega.\"",
      botTrigger: "Un proveedor dejó de operar, ¿qué pasa con mi apartado del 50%?",
      channels: [
        {
          id: "whatsapp",
          name: "WhatsApp",
          tone: "Honesto y con solución inmediata",
          body:
            "¡Hola! 💎 Lamentamos el inconveniente por el cierre de uno de nuestros proveedores. Queremos darte tranquilidad: tu apartado del 50% está 100% respaldado.\n\n" +
            "Hoy mismo puedes elegir entre dos opciones: 1) cambio por una prenda equivalente para este sábado, o 2) reembolso total por SINPE Móvil en menos de 24 horas. ¿Cuál prefieres?",
        },
        {
          id: "email",
          name: "Correo Electrónico",
          tone: "Formal, transparente y con garantía",
          body:
            "Asunto: Respaldo garantizado a su apartado del 50% — ANGEL MOON\n\n" +
            "Estimada clienta:\n" +
            "Lamentamos sinceramente los inconvenientes ocasionados por el cese de operaciones de uno de nuestros proveedores. En ANGEL MOON respaldamos íntegramente su abono del 50%.\n\n" +
            "Le ofrecemos dos soluciones inmediatas: elegir una prenda equivalente disponible para entrega este sábado, o recibir el reembolso del 100% de su abono vía SINPE Móvil en menos de 24 horas. Quedamos atentos a su preferencia.\n\n" +
            "Atentamente,\nEquipo ANGEL MOON",
        },
        {
          id: "social",
          name: "Redes Sociales",
          tone: "Transparente y de respaldo",
          body:
            "En ANGEL MOON la transparencia es primero ✨. Ante el cierre de un proveedor externo, ya activamos aliados alternos. Todas las clientas con apartado del 50% tienen garantizado hoy mismo el cambio por una prenda equivalente o su reembolso total en menos de 24 horas. 🤍",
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
          <h3>Escenario: ${escapeHTML(item.title)}</h3>
          <p class="crisis-quote">${escapeHTML(item.complaint)}</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm js-simulate-crisis-bot" data-trigger="${escapeHTML(item.botTrigger)}">
          Probar respuesta en el Asistente ↓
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
        closeAdminModal();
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

  /* 10. Panel de Administración (Control Interno de Boutique y CRM) */
  const ADMIN_ORDERS_KEY = "angel_moon_admin_orders_v2";
  const ADMIN_CLIENTS_KEY = "angel_moon_admin_clients_v1";
  const ADMIN_CRISIS_KEY = "angel_moon_admin_crisis_v2";
  const ADMIN_SAT_KEY = "angel_moon_admin_sat_v1";
  const ADMIN_AUTH_KEY = "angel_moon_admin_auth_v1";
  const ADMIN_TOKEN_KEY = "angel_moon_admin_token_v1";

  function getDefaultAdminClients() {
    return [
      {
        id: "AM001",
        name: "María Rodríguez",
        phone: "8888-1111",
        ig: "@maria.ejemplo",
        channel: "Instagram",
        pay: "SINPE",
        prefs: "Blusas y pantalones",
        segment: "Frecuente",
        notes: "Prefiere entregas personales",
      },
      {
        id: "AM002",
        name: "Ana López",
        phone: "8888-2222",
        ig: "@ana.ejemplo",
        channel: "WhatsApp",
        pay: "Efectivo",
        prefs: "Pantalones",
        segment: "Nuevo",
        notes: "Primera compra",
      },
      {
        id: "AM003",
        name: "Sofía Vargas",
        phone: "8888-3333",
        ig: "@sofia.ejemplo",
        channel: "Instagram",
        pay: "SINPE",
        prefs: "Vestidos",
        segment: "En riesgo",
        notes: "Tiene una consulta pendiente",
      },
    ];
  }

  function getDefaultAdminOrders() {
    return [
      {
        id: "PED001",
        date: "2026-11-20",
        name: "María Rodríguez",
        phone: "8888-1111",
        email: "maria@ejemplo.com",
        category: "Blusas Satinadas y Casuales",
        details: "Blusa satinada talla M",
        price: 12500,
        abono: 12500,
        delivery: "Personal",
        source: "Instagram",
        status: "Entregado",
      },
      {
        id: "PED002",
        date: "2026-11-25",
        name: "Ana López",
        phone: "8888-2222",
        email: "ana@ejemplo.com",
        category: "Pantalones Palazzo y Tiro Alto",
        details: "Pantalón palazzo talla S, apartado 50%",
        price: 17500,
        abono: 8750,
        delivery: "Uber Flash",
        source: "WhatsApp",
        status: "Apartado 50%",
      },
      {
        id: "PED003",
        date: "2026-11-18",
        name: "Sofía Vargas",
        phone: "8888-3333",
        email: "sofia@ejemplo.com",
        category: "Vestidos Midi y de Ocasión",
        details: "Vestido midi vino, confirmar talla",
        price: 16500,
        abono: 0,
        delivery: "Por coordinar",
        source: "Asistente 5 Pasos",
        status: "Pendiente",
      },
    ];
  }

  function getDefaultAdminCrisis() {
    return [
      {
        id: "SEG001",
        date: "2026-11-25",
        client: "Ana López",
        channel: "WhatsApp",
        type: "Pago pendiente / Apartado",
        summary: "Confirmar saldo pendiente del pantalón (₡8.750) con recordatorio amable.",
        status: "En revisión",
      },
      {
        id: "SEG002",
        date: "2026-12-06",
        client: "Usuario TikTok (@moda.cr)",
        channel: "Redes Sociales",
        type: "Video viral contra la empresa",
        summary: "Comentario por tono de blusa. Se respondió público y por privado en <24 h.",
        status: "Resuelto",
      },
      {
        id: "SEG003",
        date: "2026-12-07",
        client: "Daniela Mora",
        channel: "WhatsApp",
        type: "Respuesta inapropiada del asistente",
        summary: "Escalado directo a encargada antes de las 5:00 p. m. y flujo ajustado.",
        status: "Resuelto",
      },
      {
        id: "SEG004",
        date: "2026-12-07",
        client: "Andrea Solís",
        channel: "Correo Electrónico",
        type: "Filtración de base de datos",
        summary: "Consulta preventiva de privacidad. Se envió informe de seguridad y acceso restringido.",
        status: "En revisión",
      },
      {
        id: "SEG005",
        date: "2026-12-08",
        client: "Paula Jiménez",
        channel: "WhatsApp",
        type: "Proveedor clave dejó de operar",
        summary: "Apartado 50% protegido: se ofreció prenda equivalente o reembolso SINPE en <24 h.",
        status: "Escalado",
      },
    ];
  }

  function getDefaultAdminSat() {
    return [
      {
        id: "SAT001",
        date: "2026-11-22",
        client: "María Rodríguez",
        rating: 5,
        comment: "Buena atención y entrega coordinada en Parque Central.",
        rebuy: "Sí",
      },
      {
        id: "SAT002",
        date: "2026-11-25",
        client: "Ana López",
        rating: 4,
        comment: "Le gustó la prenda; espera completar el saldo de su apartado.",
        rebuy: "Sí",
      },
    ];
  }

  function formatColones(amount) {
    const num = Number(amount) || 0;
    return "₡" + num.toLocaleString("es-CR");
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
    const nextNum = String(orders.length + 1).padStart(3, "0");
    orders.unshift({
      id: "PED" + nextNum,
      date: today,
      name: record.name || "Clienta",
      phone: record.phone || "-",
      email: record.email || "-",
      category: record.category || "-",
      details: record.details || "-",
      price: Number(record.price) || 0,
      abono: Number(record.abono) || 0,
      delivery: record.delivery || "Por coordinar",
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
  const adminClientsBody = document.getElementById("adminClientsBody");
  const adminCrisisBody = document.getElementById("adminCrisisBody");
  const adminSatBody = document.getElementById("adminSatBody");
  const adminReportsGrid = document.getElementById("adminReportsGrid");
  const adminSearchInput = document.getElementById("adminSearchInput");
  const adminStatusFilter = document.getElementById("adminStatusFilter");
  const toggleNewOrderRowBtn = document.getElementById("toggleNewOrderRowBtn");
  const adminNewOrderForm = document.getElementById("adminNewOrderForm");
  const toggleNewClientRowBtn = document.getElementById("toggleNewClientRowBtn");
  const adminNewClientForm = document.getElementById("adminNewClientForm");
  const toggleNewCrisisRowBtn = document.getElementById("toggleNewCrisisRowBtn");
  const adminNewCrisisForm = document.getElementById("adminNewCrisisForm");
  const toggleNewSatRowBtn = document.getElementById("toggleNewSatRowBtn");
  const adminNewSatForm = document.getElementById("adminNewSatForm");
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
    const clients = loadStorageArray(ADMIN_CLIENTS_KEY, getDefaultAdminClients);
    const crises = loadStorageArray(ADMIN_CRISIS_KEY, getDefaultAdminCrisis);
    const sats = loadStorageArray(ADMIN_SAT_KEY, getDefaultAdminSat);

    const apartados = orders.filter((o) => o.status === "Apartado 50%").length;
    const entregados = orders.filter((o) => o.status === "Entregado").length;
    const crisisPendientes = crises.filter((c) => c.status !== "Resuelto").length;
    const avgRating = sats.length
      ? (sats.reduce((acc, s) => acc + (Number(s.rating) || 0), 0) / sats.length).toFixed(1)
      : "—";

    if (adminKpis) {
      adminKpis.innerHTML = `
        <div class="admin-kpi-pill"><strong>${clients.length}</strong><span>Clientes CRM</span></div>
        <div class="admin-kpi-pill"><strong>${orders.length}</strong><span>Pedidos</span></div>
        <div class="admin-kpi-pill"><strong>${apartados}</strong><span>Apartados 50%</span></div>
        <div class="admin-kpi-pill"><strong>${crisisPendientes}</strong><span>Casos Abiertos</span></div>
        <div class="admin-kpi-pill"><strong>${avgRating}/5</strong><span>Satisfacción CX</span></div>
      `;
    }

    if (adminOrdersBody) {
      const q = (adminSearchInput?.value || "").trim().toLowerCase();
      const statusFilter = adminStatusFilter?.value || "all";

      const filtered = orders.filter((o) => {
        const matchesStatus = statusFilter === "all" || o.status === statusFilter;
        const matchesQuery =
          !q ||
          o.id.toLowerCase().includes(q) ||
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
              const saldo = Math.max(0, (Number(o.price) || 0) - (Number(o.abono) || 0));
              const montoHTML = o.price
                ? `${formatColones(o.price)}<br><small>Abono: ${formatColones(o.abono)} · Saldo: ${formatColones(saldo)}</small>`
                : escapeHTML(o.details);
              const waMsg = `Hola ${o.name} ✨, te escribimos de ANGEL MOON sobre tu pedido ${o.id} (${o.category}). Estado actual: ${o.status}.`;
              return `
                <tr>
                  <td><strong>${escapeHTML(o.id)}</strong><br><small>${escapeHTML(o.date)}</small></td>
                  <td><strong>${escapeHTML(o.name)}</strong><br><small>${escapeHTML(o.phone)}</small></td>
                  <td>${escapeHTML(o.category)}<br><small>${escapeHTML(o.details)}</small></td>
                  <td>${montoHTML}</td>
                  <td>${escapeHTML(o.delivery || "Por coordinar")}</td>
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
          if (!window.confirm(`¿Seguro que deseas eliminar el pedido ${id}? Esta acción no se puede deshacer.`)) return;
          const current = loadStorageArray(ADMIN_ORDERS_KEY, getDefaultAdminOrders).filter(
            (x) => x.id !== id
          );
          saveStorageArray(ADMIN_ORDERS_KEY, current);
          renderAdminDashboard();
        });
      });
    }

    if (adminClientsBody) {
      const segments = ["Nuevo", "Frecuente", "En riesgo"];
      adminClientsBody.innerHTML = clients.length
        ? clients
            .map((c) => {
              const segOpts = segments
                .map(
                  (sg) =>
                    `<option value="${escapeHTML(sg)}" ${c.segment === sg ? "selected" : ""}>${escapeHTML(sg)}</option>`
                )
                .join("");
              return `
                <tr>
                  <td><strong>${escapeHTML(c.id)}</strong></td>
                  <td><strong>${escapeHTML(c.name)}</strong><br><small>${escapeHTML(c.notes || "")}</small></td>
                  <td>${escapeHTML(c.phone)}<br><small>${escapeHTML(c.ig || "-")}</small></td>
                  <td>${escapeHTML(c.channel)} · ${escapeHTML(c.pay)}</td>
                  <td>${escapeHTML(c.prefs || "-")}</td>
                  <td>
                    <select class="admin-status-select js-client-segment" data-id="${escapeHTML(c.id)}">
                      ${segOpts}
                    </select>
                  </td>
                  <td>
                    <button type="button" class="admin-mini-btn admin-mini-btn-danger js-delete-client" data-id="${escapeHTML(c.id)}">Eliminar</button>
                  </td>
                </tr>
              `;
            })
            .join("")
        : `<tr><td colspan="7">No hay clientes registrados.</td></tr>`;

      adminClientsBody.querySelectorAll(".js-client-segment").forEach((sel) => {
        sel.addEventListener("change", () => {
          const id = sel.getAttribute("data-id");
          const current = loadStorageArray(ADMIN_CLIENTS_KEY, getDefaultAdminClients);
          const idx = current.findIndex((x) => x.id === id);
          if (idx >= 0) {
            current[idx].segment = sel.value;
            saveStorageArray(ADMIN_CLIENTS_KEY, current);
            renderAdminDashboard();
          }
        });
      });

      adminClientsBody.querySelectorAll(".js-delete-client").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          if (!window.confirm(`¿Seguro que deseas eliminar la ficha del cliente ${id}?`)) return;
          const current = loadStorageArray(ADMIN_CLIENTS_KEY, getDefaultAdminClients).filter(
            (x) => x.id !== id
          );
          saveStorageArray(ADMIN_CLIENTS_KEY, current);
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
                  <td><strong>${escapeHTML(c.id)}</strong><br><small>${escapeHTML(c.date)}</small></td>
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
          if (!window.confirm(`¿Seguro que deseas eliminar el caso ${id}?`)) return;
          const current = loadStorageArray(ADMIN_CRISIS_KEY, getDefaultAdminCrisis).filter(
            (x) => x.id !== id
          );
          saveStorageArray(ADMIN_CRISIS_KEY, current);
          renderAdminDashboard();
        });
      });
    }

    if (adminSatBody) {
      adminSatBody.innerHTML = sats.length
        ? sats
            .map(
              (s) => `
              <tr>
                <td><strong>${escapeHTML(s.id)}</strong><br><small>${escapeHTML(s.date)}</small></td>
                <td><strong>${escapeHTML(s.client)}</strong></td>
                <td>${"★".repeat(Number(s.rating) || 0)} (${escapeHTML(s.rating)}/5)</td>
                <td>${escapeHTML(s.comment)}</td>
                <td>${escapeHTML(s.rebuy)}</td>
                <td>
                  <button type="button" class="admin-mini-btn admin-mini-btn-danger js-delete-sat" data-id="${escapeHTML(s.id)}">Eliminar</button>
                </td>
              </tr>
            `
            )
            .join("")
        : `<tr><td colspan="6">No hay encuestas registradas.</td></tr>`;

      adminSatBody.querySelectorAll(".js-delete-sat").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          if (!window.confirm(`¿Seguro que deseas eliminar la encuesta ${id}?`)) return;
          const current = loadStorageArray(ADMIN_SAT_KEY, getDefaultAdminSat).filter(
            (x) => x.id !== id
          );
          saveStorageArray(ADMIN_SAT_KEY, current);
          renderAdminDashboard();
        });
      });
    }

    if (adminReportsGrid) {
      const nuevos = clients.filter((c) => c.segment === "Nuevo").length;
      const frecuentes = clients.filter((c) => c.segment === "Frecuente").length;
      const enRiesgo = clients.filter((c) => c.segment === "En riesgo").length;
      const rebuyCount = sats.filter((s) => s.rebuy === "Sí").length;

      adminReportsGrid.innerHTML = `
        <div class="admin-report-card">
          <h3>Resumen del CRM en Vivo</h3>
          <ul class="admin-report-list">
            <li><span>Total de clientes</span><strong>${clients.length} (Nuevos: ${nuevos} · Frecuentes: ${frecuentes} · En riesgo: ${enRiesgo})</strong></li>
            <li><span>Pedidos registrados</span><strong>${orders.length}</strong></li>
            <li><span>Pedidos entregados</span><strong>${entregados}</strong></li>
            <li><span>Casos / reclamos abiertos</span><strong>${crisisPendientes}</strong></li>
            <li><span>Calificación promedio (1–5)</span><strong>${avgRating}</strong></li>
            <li><span>Clientes que volverían a comprar</span><strong>${rebuyCount} de ${sats.length}</strong></li>
          </ul>
        </div>
        <div class="admin-report-card">
          <h3>Seguridad y Protección de Datos</h3>
          <ul class="admin-security-list">
            <li>🔒 <strong>Acceso restringido:</strong> Panel protegido con usuario y contraseña para uso exclusivo de la administradora.</li>
            <li>🛡️ <strong>Minimización de datos:</strong> Solo se registran datos necesarios para pedidos y entregas; nunca tarjetas ni claves.</li>
            <li>🚫 <strong>Control anti-duplicados:</strong> Verificación automática de teléfono para evitar fichas repetidas en el CRM.</li>
            <li>📦 <strong>Respaldo seguro:</strong> Exportación a CSV con formato UTF-8 para respaldo local de la tienda.</li>
          </ul>
        </div>
      `;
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
    adminLoginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const user = (document.getElementById("adminUser")?.value || "").trim().toLowerCase();
      const pass = document.getElementById("adminPass")?.value || "";

      if (!user || !pass) {
        if (adminLoginError) adminLoginError.textContent = "Ingresa usuario y contraseña.";
        return;
      }

      if (adminLoginError) adminLoginError.textContent = "Verificando credenciales...";

      try {
        const res = await fetch("/api/admin-auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user, pass }),
        });
        const data = await res.json();

        if (res.ok && data.ok && data.token) {
          try {
            sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);
          } catch {
            // Ignorar
          }
          setAdminAuthenticated(true);
          if (adminLoginError) adminLoginError.textContent = "";
          adminLoginForm.reset();
          syncAdminViews();
        } else {
          if (adminLoginError) {
            adminLoginError.textContent = data.error || "Usuario o contraseña incorrectos.";
          }
        }
      } catch {
        if (adminLoginError) {
          adminLoginError.textContent = "No se pudo conectar con el servidor de autenticación.";
        }
      }
    });
  }

  if (adminLogoutBtn) {
    adminLogoutBtn.addEventListener("click", () => {
      try {
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      } catch {
        // Ignorar
      }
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

  if (toggleNewClientRowBtn && adminNewClientForm) {
    toggleNewClientRowBtn.addEventListener("click", () => {
      adminNewClientForm.hidden = !adminNewClientForm.hidden;
    });
    adminNewClientForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const phone = document.getElementById("newClientPhone")?.value.trim() || "";
      const clients = loadStorageArray(ADMIN_CLIENTS_KEY, getDefaultAdminClients);
      const duplicate = clients.some((c) => c.phone.replace(/\D/g, "") === phone.replace(/\D/g, ""));
      if (duplicate) {
        alert("Este número de teléfono ya está registrado en el CRM (control anti-duplicados).");
        return;
      }
      const nextCode = "AM" + String(clients.length + 1).padStart(3, "0");
      clients.unshift({
        id: nextCode,
        name: document.getElementById("newClientName")?.value.trim() || "Clienta",
        phone,
        ig: document.getElementById("newClientIg")?.value.trim() || "-",
        channel: document.getElementById("newClientChannel")?.value || "Instagram",
        pay: document.getElementById("newClientPay")?.value || "SINPE",
        prefs: document.getElementById("newClientPrefs")?.value.trim() || "-",
        segment: document.getElementById("newClientSegment")?.value || "Nuevo",
        notes: "Registrado desde Admin",
      });
      saveStorageArray(ADMIN_CLIENTS_KEY, clients);
      adminNewClientForm.reset();
      adminNewClientForm.hidden = true;
      renderAdminDashboard();
    });
  }

  if (toggleNewSatRowBtn && adminNewSatForm) {
    toggleNewSatRowBtn.addEventListener("click", () => {
      adminNewSatForm.hidden = !adminNewSatForm.hidden;
    });
    adminNewSatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const sats = loadStorageArray(ADMIN_SAT_KEY, getDefaultAdminSat);
      const nextCode = "SAT" + String(sats.length + 1).padStart(3, "0");
      sats.unshift({
        id: nextCode,
        date: new Date().toISOString().slice(0, 10),
        client: document.getElementById("newSatClient")?.value.trim() || "Clienta",
        rating: Number(document.getElementById("newSatRating")?.value) || 5,
        comment: document.getElementById("newSatComment")?.value.trim() || "-",
        rebuy: document.getElementById("newSatRebuy")?.value || "Sí",
      });
      saveStorageArray(ADMIN_SAT_KEY, sats);
      adminNewSatForm.reset();
      adminNewSatForm.hidden = true;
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
      const nextCode = "SEG" + String(crises.length + 1).padStart(3, "0");
      crises.unshift({
        id: nextCode,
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
      const escapeCsv = (val) => {
        const str = String(val || "");
        const safe = /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
        return `"${safe.replace(/"/g, '""')}"`;
      };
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

  /* 11. Aviso de cookies y Analítica respetuosa con la privacidad */
  const COOKIE_CONSENT_KEY = "angel_moon_cookie_consent_v1";
  const cookieBanner = document.getElementById("cookieBanner");
  const cookieAcceptBtn = document.getElementById("cookieAcceptBtn");
  const cookieEssentialBtn = document.getElementById("cookieEssentialBtn");

  function enableAnalytics() {
    if (document.querySelector('script[data-am-analytics="1"]')) return;
    window.va =
      window.va ||
      function () {
        (window.vaq = window.vaq || []).push(arguments);
      };
    const s = document.createElement("script");
    s.src = "/_vercel/insights/script.js";
    s.defer = true;
    s.dataset.amAnalytics = "1";
    document.head.appendChild(s);
  }

  function handleCookieChoice(choice) {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, choice);
    } catch {
      // Ignorar
    }
    if (cookieBanner) cookieBanner.hidden = true;
    if (choice === "all") {
      enableAnalytics();
    }
  }

  let savedCookieChoice = null;
  try {
    savedCookieChoice = localStorage.getItem(COOKIE_CONSENT_KEY);
  } catch {
    savedCookieChoice = null;
  }

  if (savedCookieChoice === "all") {
    enableAnalytics();
  } else if (!savedCookieChoice && cookieBanner) {
    cookieBanner.hidden = false;
  }

  if (cookieAcceptBtn) {
    cookieAcceptBtn.addEventListener("click", () => handleCookieChoice("all"));
  }
  if (cookieEssentialBtn) {
    cookieEssentialBtn.addEventListener("click", () => handleCookieChoice("essential"));
  }
});
