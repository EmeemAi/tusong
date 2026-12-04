/**
 * Configuración de TuSong — España (EUR)
 * Modelo de 3 Packs (Efecto Ancla) + Plus Entrega Express (< 24 hs).
 */
window.TUSONG_CONFIG = {
  brandName: "TuSong",
  country: "ES",
  currency: "EUR",
  currencySymbol: "€",

  // 3 Packs estratégicos (Precios exactos en Euros)
  packs: {
    esencial: {
      id: "esencial",
      name: "Pack Esencial",
      badge: "",
      price: 18,
      delivery: "24–48 horas",
      features: [
        "1 canción completa personalizada (MP3 HD)",
        "Letra original incluida en PDF",
        "Entrega digital por email en 24–48 hs",
      ],
    },
    regalo: {
      id: "regalo",
      name: "Pack Regalo",
      badge: "Más elegido",
      price: 27,
      delivery: "24–48 horas",
      features: [
        "2 versiones musicales distintas (ej. Pop + Acústica)",
        "Tarjeta dedicatoria ilustrada en PDF para regalar",
        "MP3 HD + Letra personalizada completa",
      ],
    },
    vip: {
      id: "vip",
      name: "Pack VIP Estudio",
      badge: "Todo incluido",
      price: 48,
      delivery: "Prioritaria",
      features: [
        "2 versiones musicales + Pista Instrumental (Karaoke)",
        "Video vertical (Reel/Lyric) listo para emocionar y compartir",
        "Portada de álbum + Tarjeta PDF dedicatoria",
      ],
    },
  },

  // Plus adicional por Entrega Express en menos de 24 horas
  expressAddon: {
    enabled: true,
    label: "Entrega Express (< 24 hs)",
    description: "Prioridad máxima en estudio: la recibes en menos de 24 horas (ideal si tu fecha es mañana).",
    price: 9,
  },

  // --- Pasarela de Pago Internacional (España / Europa) ---
  // Opción 1 (Recomendada): Client ID de PayPal Empresas (habilita Tarjeta Visa/Mastercard + PayPal + Apple Pay embebidos)
  paypalClientId: "BAAxTvhNawFYU8buIerg2kbSs2Ai6TC_Prp3IxUS0hLxu7d8I3VXKHD7Cs2EX_T4v4dl1vX6dyb0BgHz8g",

  // Opción 2: Gumroad Overlay (habilita Apple Pay + Google Pay en 1 clic encima de la web)
  gumroadUrl: "https://dariodelreal.gumroad.com/l/awspvs",

  // Opción 3: Usuario de PayPal.me (ej. "tusonges" -> genera https://paypal.me/tusonges/27EUR)
  paypalMeUsername: "",

  // Opción 3: Links externos por total o checkout (ej. Gumroad / Stripe / PayPal Payment Links)
  checkoutUrls: {
    // Ejemplo: "18": "https://...", "27": "https://..."
  },

  // Registro en Google Sheets + aviso a Gmail (Google Apps Script)
  orderWebhookUrl: "https://script.google.com/macros/s/AKfycbw9GgPA6MynRjRERiMAxPrxx6V4luwTO1YImXVFHSz1zGzkoRPXhssT76l62Toyflg8cw/exec",

  // Soporte opcional
  whatsappNumber: "5491178130971",
  deliveryEmail: "pedidos@tusong.com",
};
