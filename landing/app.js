(function () {
  const cfg = window.TUSONG_CONFIG || {};
  const packs = cfg.packs || {};
  const expressCfg = cfg.expressAddon || { enabled: true, price: 9, label: "Entrega Express (< 24 hs)" };

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  }

  // --- Audio & Video Coordination ---
  const heroVideo = document.getElementById("heroVideo");
  const reelUnmuteBtn = document.getElementById("reelUnmuteBtn");
  const audioPlayers = ["demo1", "demo2", "demo3", "demo4"].map((id) => ({
    id,
    audio: document.getElementById(`audio-${id}`),
    card: document.querySelector(`[data-audio-card="${id}"]`),
    btn: document.querySelector(`[data-play-btn="${id}"]`),
    range: document.querySelector(`[data-range="${id}"]`),
    time: document.querySelector(`[data-time="${id}"]`),
  }));

  function pauseAllAudio(exceptId) {
    audioPlayers.forEach((p) => {
      if (p.id !== exceptId && p.audio && !p.audio.paused) {
        p.audio.pause();
      }
    });
  }

  if (heroVideo) {
    heroVideo.addEventListener("play", () => {
      if (!heroVideo.muted) pauseAllAudio(null);
    });
    heroVideo.addEventListener("volumechange", () => {
      if (!heroVideo.muted && reelUnmuteBtn) {
        reelUnmuteBtn.classList.add("hidden");
        pauseAllAudio(null);
      } else if (heroVideo.muted && reelUnmuteBtn) {
        reelUnmuteBtn.classList.remove("hidden");
      }
    });
  }

  if (reelUnmuteBtn && heroVideo) {
    reelUnmuteBtn.addEventListener("click", () => {
      pauseAllAudio(null);
      heroVideo.muted = false;
      heroVideo.currentTime = 0;
      heroVideo.play().catch(() => {});
      reelUnmuteBtn.classList.add("hidden");
    });
  }

  audioPlayers.forEach((p) => {
    if (!p.audio) return;

    const updateUI = () => {
      const dur = p.audio.duration || 0;
      const cur = p.audio.currentTime || 0;
      p.time.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;
      if (dur > 0) {
        p.range.value = String(Math.round((cur / dur) * 100));
      }
    };

    p.audio.addEventListener("loadedmetadata", updateUI);
    p.audio.addEventListener("timeupdate", updateUI);

    p.audio.addEventListener("play", () => {
      pauseAllAudio(p.id);
      if (heroVideo && !heroVideo.paused) heroVideo.pause();
      p.btn.textContent = "❚❚";
      p.card.classList.add("is-playing");
    });

    p.audio.addEventListener("pause", () => {
      p.btn.textContent = "▶";
      p.card.classList.remove("is-playing");
    });

    p.audio.addEventListener("ended", () => {
      p.btn.textContent = "▶";
      p.card.classList.remove("is-playing");
      p.range.value = "0";
    });

    p.btn.addEventListener("click", () => {
      if (p.audio.paused) {
        p.audio.play().catch(() => {});
      } else {
        p.audio.pause();
      }
    });

    p.range.addEventListener("input", () => {
      const dur = p.audio.duration || 0;
      if (dur > 0) {
        p.audio.currentTime = (Number(p.range.value) / 100) * dur;
      }
    });
  });

  // --- 5-Step Page-by-Page Wizard State ---
  const state = {
    step: 1,
    occasion: "Aniversario / Pareja",
    style: "Balada acústica",
    voice: "Voz masculina",
    packId: packs.regalo ? "regalo" : Object.keys(packs)[0] || "regalo",
    express: false,
  };

  const els = {
    stepperCard: document.getElementById("stepperCard"),
    panes: document.querySelectorAll(".step-pane"),
    stepCounter: document.getElementById("stepCounter"),
    stepperProgress: document.getElementById("stepperProgress"),
    occasionBtns: document.querySelectorAll("#occasionGrid .stepper-option"),
    occasionFeedback: document.getElementById("occasionFeedback"),
    styleBtns: document.querySelectorAll("#styleChips .chip-btn"),
    voiceBtns: document.querySelectorAll("#voiceChips .chip-btn"),
    recipientName: document.getElementById("recipientName"),
    senderName: document.getElementById("senderName"),
    nickname: document.getElementById("nickname"),
    memories: document.getElementById("memories"),
    dedication: document.getElementById("dedication"),
    fillExampleBtn: document.getElementById("fillExampleBtn"),

    packsGrid: document.getElementById("packsGrid"),
    expressToggle: document.getElementById("expressToggle"),
    expressPricePill: document.getElementById("expressPricePill"),

    clientEmail: document.getElementById("clientEmail"),
    clientWhatsapp: document.getElementById("clientWhatsapp"),

    errStep2: document.getElementById("errStep2"),
    errStep3: document.getElementById("errStep3"),
    errStep5: document.getElementById("errStep5"),

    finalPackBadge: document.getElementById("finalPackBadge"),
    finalPackTitle: document.getElementById("finalPackTitle"),
    finalTotalDisplay: document.getElementById("finalTotalDisplay"),
    prevOccasion: document.getElementById("prevOccasion"),
    prevRecipient: document.getElementById("prevRecipient"),
    prevStyleVoice: document.getElementById("prevStyleVoice"),
    prevDelivery: document.getElementById("prevDelivery"),

    paypalDirectBtn: document.getElementById("paypalDirectBtn"),
    paypalContainer: document.getElementById("paypal-button-container"),
    gumroadPayBtn: document.getElementById("gumroadPayBtn"),
    gumroadHiddenLink: document.getElementById("gumroadHiddenLink"),
    payDivider: document.getElementById("payDivider"),
    sendChatBtn: document.getElementById("sendChatBtn"),
    checkoutStatus: document.getElementById("checkoutStatus"),
  };

  function getSelectedPack() {
    return (
      packs[state.packId] || {
        id: "regalo",
        name: "Pack Regalo",
        price: 27,
        delivery: "24–48 horas",
        features: [],
      }
    );
  }

  function getTotalAmount() {
    const pack = getSelectedPack();
    const extra = state.express && expressCfg.enabled ? Number(expressCfg.price || 9) : 0;
    return Number(pack.price || 27) + extra;
  }

  function clearStepErrors() {
    [els.errStep2, els.errStep3, els.errStep5].forEach((el) => {
      if (el) {
        el.textContent = "";
        el.classList.remove("show");
      }
    });
  }

  function showStepError(el, msg) {
    clearStepErrors();
    if (el) {
      el.textContent = msg;
      el.classList.add("show");
    }
  }

  // --- Render 3 Pack Cards ---
  function renderPacks() {
    if (!els.packsGrid) return;
    const packList = Object.values(packs);
    els.packsGrid.innerHTML = "";

    packList.forEach((pack) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pack-card" + (pack.id === state.packId ? " active" : "") + (pack.id === "regalo" ? " is-popular" : "");
      btn.dataset.pack = pack.id;

      const badgeHtml = pack.badge ? `<span class="pack-badge">${pack.badge}</span>` : `<span class="pack-badge" style="opacity:0.7;">Estándar</span>`;
      const featsHtml = (pack.features || []).map((f) => `<li>✓ ${f}</li>`).join("");

      btn.innerHTML = `
        ${badgeHtml}
        <h4 class="pack-name">${pack.name}</h4>
        <div class="pack-price">${pack.price} €</div>
        <ul class="pack-features">${featsHtml}</ul>
      `;

      btn.addEventListener("click", () => {
        state.packId = pack.id;
        renderPacks();
        syncFinalSummary();
      });

      els.packsGrid.appendChild(btn);
    });

    if (els.expressPricePill && expressCfg.price) {
      els.expressPricePill.textContent = `+${expressCfg.price} €`;
    }
  }

  function syncFinalSummary() {
    const pack = getSelectedPack();
    const total = getTotalAmount();

    if (els.finalPackBadge) {
      els.finalPackBadge.textContent = state.express ? `${pack.name} + Express (< 24 hs)` : pack.name;
    }
    if (els.finalPackTitle) {
      els.finalPackTitle.textContent = state.express ? `${pack.name} ⚡ Express` : pack.name;
    }
    if (els.finalTotalDisplay) {
      els.finalTotalDisplay.textContent = `${total} €`;
    }
    if (els.prevOccasion) els.prevOccasion.textContent = state.occasion;
    if (els.prevRecipient) els.prevRecipient.textContent = els.recipientName.value.trim() || "Por definir";
    if (els.prevStyleVoice) els.prevStyleVoice.textContent = `${state.style} · ${state.voice}`;
    if (els.prevDelivery) {
      els.prevDelivery.textContent = state.express ? "⚡ Express (< 24 horas)" : pack.delivery || "24–48 horas";
    }
    if (els.paypalDirectBtn) {
      els.paypalDirectBtn.textContent = `💳 Confirmar y Pagar ${total} € (Tarjeta / PayPal)`;
    }
    if (els.gumroadPayBtn && cfg.gumroadUrl) {
      els.gumroadPayBtn.textContent = ` Pago rápido · Apple Pay / Google Pay (${total} €)`;
    }
  }

  // --- Step Navigation with Step-Level Validation ---
  function validateBeforeAdvance(currentStep, targetStep) {
    if (targetStep <= currentStep) return true;
    clearStepErrors();

    if (targetStep >= 3 && !els.recipientName.value.trim()) {
      showStepError(els.errStep2, "Por favor escribe para quién es la canción antes de continuar.");
      els.recipientName.focus();
      return false;
    }

    if (targetStep >= 4 && !els.memories.value.trim()) {
      showStepError(els.errStep3, "Cuéntanos al menos 1 o 2 recuerdos reales para poder escribir la letra.");
      els.memories.focus();
      return false;
    }

    return true;
  }

  function goToStep(stepNum) {
    const target = Math.max(1, Math.min(5, Number(stepNum)));
    if (!validateBeforeAdvance(state.step, target)) return;

    state.step = target;
    els.panes.forEach((pane) => {
      pane.classList.toggle("active", Number(pane.dataset.step) === state.step);
    });
    if (els.stepCounter) {
      els.stepCounter.textContent = state.step === 5 ? "Paso 5 de 5 · Resumen y Pago" : `Paso ${state.step} de 5`;
    }
    if (els.stepperProgress) {
      els.stepperProgress.style.width = `${state.step * 20}%`;
    }

    syncFinalSummary();
    if (state.step === 5) {
      mountPayPalButtonsIfConfigured();
    }

    if (els.stepperCard) {
      els.stepperCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  document.querySelectorAll("[data-next]").forEach((btn) => {
    btn.addEventListener("click", () => goToStep(btn.dataset.next));
  });

  document.querySelectorAll("[data-prev]").forEach((btn) => {
    btn.addEventListener("click", () => goToStep(btn.dataset.prev));
  });

  els.occasionBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      els.occasionBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.occasion = btn.dataset.value || "Aniversario / Pareja";
      if (els.occasionFeedback && btn.dataset.reply) {
        els.occasionFeedback.textContent = btn.dataset.reply;
      }
      syncFinalSummary();
      setTimeout(() => goToStep(2), 180);
    });
  });

  els.styleBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      els.styleBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.style = btn.dataset.value;
      syncFinalSummary();
    });
  });

  els.voiceBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      els.voiceBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.voice = btn.dataset.value;
      syncFinalSummary();
    });
  });

  if (els.expressToggle) {
    els.expressToggle.addEventListener("change", () => {
      state.express = Boolean(els.expressToggle.checked);
      syncFinalSummary();
    });
  }

  [els.recipientName, els.senderName].forEach((input) => {
    if (input) input.addEventListener("input", syncFinalSummary);
  });

  if (els.fillExampleBtn) {
    els.fillExampleBtn.addEventListener("click", () => {
      if (!els.recipientName.value.trim()) els.recipientName.value = "Laura";
      if (!els.senderName.value.trim()) els.senderName.value = "Carlos";
      if (els.nickname) els.nickname.value = "Mi pequeña";
      els.memories.value =
        "Nos conocimos en Madrid bajo la lluvia hace 4 años, siempre cantamos en el coche rumbo a la playa y desayunamos café juntos los domingos.";
      if (els.dedication) {
        els.dedication.value = "Gracias por estos 4 años maravillosos, quiero caminar toda la vida a tu lado.";
      }
      clearStepErrors();
      syncFinalSummary();
    });
  }

  // --- Order Payload & Validation ---
  function validateFinalStep() {
    const mail = els.clientEmail.value.trim();
    if (!mail || !mail.includes("@") || !mail.includes(".")) {
      showStepError(els.errStep5, "Introduce un correo electrónico válido para enviarte la canción.");
      els.clientEmail.focus();
      return false;
    }
    clearStepErrors();
    return true;
  }

  function buildStoryText() {
    const nick = els.nickname ? els.nickname.value.trim() : "";
    const mem = els.memories.value.trim();
    const ded = els.dedication ? els.dedication.value.trim() : "";

    const parts = [];
    if (nick) parts.push(`Apodo: ${nick}`);
    if (mem) parts.push(`Historia: ${mem}`);
    if (ded) parts.push(`Mensaje final: ${ded}`);
    return parts.join(" | ");
  }

  function getOrderPayload(statusTag, paymentId) {
    const pack = getSelectedPack();
    const total = getTotalAmount();
    return {
      status: statusTag || "ES_PAID",
      paymentId: paymentId || "",
      country: "ES",
      currency: "EUR",
      price: `${total} €`,
      pack: pack.name,
      express: state.express ? "Sí (< 24h, +9 €)" : "No (24-48h)",
      occasion: `${state.occasion} [${pack.name}${state.express ? " + Express" : ""}]`,
      recipient: els.recipientName.value.trim(),
      sender: els.senderName.value.trim(),
      style: state.style,
      voice: state.voice,
      memories: buildStoryText(),
      email: els.clientEmail.value.trim(),
      whatsapp: els.clientWhatsapp.value.trim(),
      createdAt: new Date().toISOString(),
    };
  }

  function submitOrderToWebhook(statusTag, paymentId) {
    const payload = getOrderPayload(statusTag, paymentId);
    try {
      localStorage.setItem("tusong_last_order", JSON.stringify(payload));
    } catch (_) {}

    if (!cfg.orderWebhookUrl) {
      return Promise.resolve();
    }

    const req = fetch(cfg.orderWebhookUrl, {
      method: "POST",
      mode: "no-cors",
      keepalive: true,
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(payload),
    }).catch(() => {});

    return Promise.race([
      req,
      new Promise((resolve) => setTimeout(resolve, 1800)),
    ]);
  }

  function showStatus(msg, isWarning) {
    els.checkoutStatus.textContent = msg;
    els.checkoutStatus.style.background = isWarning
      ? "rgba(244, 162, 54, 0.22)"
      : "rgba(34, 197, 94, 0.2)";
    els.checkoutStatus.style.borderColor = isWarning
      ? "rgba(244, 162, 54, 0.5)"
      : "rgba(34, 197, 94, 0.45)";
    els.checkoutStatus.style.color = isWarning ? "#fef3c7" : "#d1fae5";
    els.checkoutStatus.classList.add("show");
  }

  // --- PayPal SDK (Embedded Card + PayPal) — Sends order ONLY after payment capture ---
  let paypalSdkLoaded = false;

  function mountPayPalButtonsIfConfigured() {
    if (!cfg.paypalClientId || !els.paypalContainer || paypalSdkLoaded) return;

    els.paypalDirectBtn.style.display = "none";
    els.paypalContainer.innerHTML =
      '<p style="text-align:center;font-size:0.84rem;color:#564a6c;margin:0.5rem 0;">Cargando pago seguro con Tarjeta y PayPal...</p>';
    paypalSdkLoaded = true;

    const script = document.createElement("script");
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(cfg.paypalClientId)}&currency=EUR&intent=capture`;
    script.onload = () => {
      if (!window.paypal) return;
      els.paypalContainer.innerHTML = "";
      window.paypal
        .Buttons({
          style: { layout: "vertical", shape: "pill", label: "pay" },
          onClick: (data, actions) => {
            if (!validateFinalStep()) return actions.reject();
            return actions.resolve();
          },
          createOrder: (data, actions) => {
            const pack = getSelectedPack();
            const total = getTotalAmount().toFixed(2);
            return actions.order.create({
              purchase_units: [
                {
                  description: `TuSong - ${pack.name}${state.express ? " + Express" : ""} (${state.occasion})`,
                  amount: { currency_code: "EUR", value: total },
                },
              ],
            });
          },
          onApprove: (data, actions) => {
            return actions.order.capture().then(async (details) => {
              const txId = (details && details.id) || (data && data.orderID) || "";
              showStatus("✓ ¡Pago confirmado! Registrando tu pedido...", false);
              await submitOrderToWebhook(`PAGADO_PAYPAL (${txId})`, txId);
              window.location.href = "gracias.html";
            });
          },
          onError: () => {
            showStatus("No se pudo completar el pago con PayPal. Por favor inténtalo de nuevo.", true);
          },
        })
        .render("#paypal-button-container");
    };
    document.body.appendChild(script);
  }

  if (els.paypalDirectBtn) {
    els.paypalDirectBtn.addEventListener("click", () => {
      if (!validateFinalStep()) return;

      const total = getTotalAmount();
      const customUrl = cfg.checkoutUrls && cfg.checkoutUrls[String(total)];
      if (customUrl) {
        window.open(customUrl, "_blank", "noopener");
        return;
      }

      if (cfg.paypalMeUsername) {
        window.open(`https://paypal.me/${cfg.paypalMeUsername}/${total}EUR`, "_blank", "noopener");
        return;
      }

      showStatus(
        "Falta conectar el Client ID de PayPal en config.js para mostrar aquí dentro el formulario incrustado de Tarjeta y PayPal. El pedido solo se enviará una vez confirmado el pago.",
        true
      );
    });
  }

    if (els.sendChatBtn) {
    els.sendChatBtn.addEventListener("click", () => {
      const pack = getSelectedPack();
      const total = getTotalAmount();
      const rec = els.recipientName.value.trim();
      const story = buildStoryText();
      const lines = [
        `¡Hola TuSong! 👋 Tengo una consulta antes de finalizar mi pedido (${pack.name} · ${total} €):`,
      ];
      if (rec) lines.push(`• Para: ${rec} (${state.occasion})`);
      lines.push(`• Estilo: ${state.style} (${state.voice})`);
      if (story) lines.push(`• Detalles: ${story}`);
      const waNum = cfg.whatsappNumber || "5491178130971";
      window.open(`https://wa.me/${waNum}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener");
    });
  }

  // --- Gumroad Overlay (Apple Pay / Google Pay 1-Click) — Sends order ONLY on sale ---
  if (cfg.gumroadUrl && els.gumroadPayBtn && els.gumroadHiddenLink) {
    els.gumroadPayBtn.style.display = "inline-flex";
    if (els.payDivider) els.payDivider.style.display = "flex";

    els.gumroadPayBtn.addEventListener("click", () => {
      if (!validateFinalStep()) return;
      const mail = encodeURIComponent(els.clientEmail.value.trim());
      const base = cfg.gumroadUrl;
      const sep = base.includes("?") ? "&" : "?";
      els.gumroadHiddenLink.href = `${base}${sep}wanted=true&email=${mail}`;
      els.gumroadHiddenLink.click();
    });

    window.addEventListener("message", async (event) => {
      if (!event.origin || !event.origin.includes("gumroad.com")) return;
      const data = event.data;
      if (data && (data.post_message_name === "sale" || data.type === "sale")) {
        const saleId = data.sale_id || data.id || "";
        showStatus("✓ ¡Pago confirmado con éxito! Registrando tu pedido...", false);
        await submitOrderToWebhook(`PAGADO_GUMROAD (${saleId})`, saleId);
        window.location.href = "gracias.html";
      }
    });
  }

  // --- Floating Assistant Drawer ---
  const fab = document.getElementById("assistantFab");
  const drawer = document.getElementById("assistantDrawer");
  const closeBtn = document.getElementById("assistantClose");
  const messagesBox = document.getElementById("assistantMessages");
  const quickChips = document.querySelectorAll(".quick-chip");

  function toggleDrawer(open) {
    const shouldOpen = typeof open === "boolean" ? open : !drawer.classList.contains("open");
    drawer.classList.toggle("open", shouldOpen);
    fab.setAttribute("aria-expanded", String(shouldOpen));
  }

  if (fab) fab.addEventListener("click", () => toggleDrawer());
  if (closeBtn) closeBtn.addEventListener("click", () => toggleDrawer(false));

  quickChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const key = chip.dataset.q;

      const answers = {
        packs: `Tienes 3 opciones: <strong>Pack Esencial (18 €)</strong>, <strong>Pack Regalo (27 €, con 2 versiones y tarjeta PDF)</strong> y <strong>Pack VIP con Video (48 €)</strong>.`,
        tiempo: `La entrega estándar es de <strong>24 a 48 horas</strong>. Si tienes prisa, en el paso 4 puedes añadir <strong>Entrega Express (&lt; 24 hs) por +9 €</strong>.`,
        entrega: `Te enviamos todo directamente a tu correo electrónico en formato MP3 HD listo para escuchar, descargar y dedicar.`,
        hablar: `¡Claro! Toca el botón de abajo para abrir nuestro chat directo por WhatsApp.`,
      };

      const userMsg = document.createElement("div");
      userMsg.className = "msg-bubble msg-user";
      userMsg.textContent = chip.textContent;
      messagesBox.appendChild(userMsg);

      const botMsg = document.createElement("div");
      botMsg.className = "msg-bubble msg-bot";
      botMsg.innerHTML = answers[key] || "Completa los 5 pasos arriba y al final verás tu resumen.";
      messagesBox.appendChild(botMsg);

      if (key === "hablar") {
        const waNum = cfg.whatsappNumber || "5491178130971";
        const linkBtn = document.createElement("a");
        linkBtn.href = `https://wa.me/${waNum}?text=${encodeURIComponent("¡Hola TuSong! Tengo una consulta sobre mi canción personalizada.")}`;
        linkBtn.target = "_blank";
        linkBtn.rel = "noopener";
        linkBtn.className = "btn btn-primary btn-sm";
        linkBtn.style.marginTop = "4px";
        linkBtn.textContent = "Abrir WhatsApp ↗";
        messagesBox.appendChild(linkBtn);
      }

      messagesBox.scrollTop = messagesBox.scrollHeight;
    });
  });

  // Init
  renderPacks();
  syncFinalSummary();
})();
