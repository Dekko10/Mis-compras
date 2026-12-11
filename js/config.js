/* ==========================================================================
   CONFIGURACIÓN, CATEGORÍAS, MONEDAS Y PLANTILLAS DE INSTAGRAM
   ========================================================================== */

window.AppConfig = {
  STORAGE_KEY: "mis_compras_v3_data",
  THEME_KEY: "mis_compras_theme",

  CURRENCIES: {
    COP: { symbol: "$", locale: "es-CO", decimals: 0, step: 50000 },
    USD: { symbol: "$", locale: "en-US", decimals: 2, step: 25 },
    EUR: { symbol: "€", locale: "es-ES", decimals: 2, step: 25 },
    MXN: { symbol: "$", locale: "es-MX", decimals: 0, step: 500 }
  },

  CATEGORIES: [
    {
      id: "tecnologia",
      label: "Tecnología",
      defaultKeyword: "dispositivo",
      igTemplate: "Hola, buen día. Vi este {keyword} en su perfil y me gustaría saber precio, disponibilidad y métodos de envío. ¡Gracias!"
    },
    {
      id: "perifericos",
      label: "Periféricos",
      defaultKeyword: "periférico",
      igTemplate: "Hola, ¿cómo están? Me interesa este {keyword} que publicaron. ¿Lo tienen disponible para entrega inmediata y qué garantía tiene?"
    },
    {
      id: "muebles",
      label: "Muebles",
      defaultKeyword: "mueble",
      igTemplate: "Hola, buen día. Me interesa este {keyword}. ¿Me podrían confirmar medidas exactas, colores disponibles y valor del envío?"
    },
    {
      id: "moda",
      label: "Moda",
      defaultKeyword: "ropa",
      igTemplate: "Hola, ¿cómo están? Vi esta {keyword} en su Instagram y me encantó. ¿Qué tallas tienen disponibles y cuánto cuesta el envío?"
    },
    {
      id: "productividad",
      label: "Productividad",
      defaultKeyword: "artículo",
      igTemplate: "Hola, buen día. Quisiera más información sobre este {keyword} (precio, disponibilidad y tiempos de entrega). ¡Gracias!"
    },
    {
      id: "moto",
      label: "Moto",
      defaultKeyword: "accesorio de moto",
      igTemplate: "Hola, buenas. Me interesa este {keyword} que vi en su página. ¿Tienen disponibilidad inmediata y compatibilidad confirmada?"
    },
    {
      id: "caprichos",
      label: "Caprichos",
      defaultKeyword: "artículo",
      igTemplate: "Hola, ¿cómo están? Vi este {keyword} en su publicación y quisiera saber si aún está disponible y cómo es el proceso de compra."
    },
    {
      id: "otros",
      label: "Otros",
      defaultKeyword: "producto",
      igTemplate: "Hola, buen día. Me interesa este {keyword} que publicaron. ¿Me confirman precio y disponibilidad? ¡Muchas gracias!"
    }
  ],

  KNOWN_STORES: {
    "amazon.com": "Amazon",
    "amazon.es": "Amazon España",
    "mercadolibre.com.co": "Mercado Libre",
    "mercadolibre.com": "Mercado Libre",
    "falabella.com": "Falabella",
    "exito.com": "Éxito",
    "alkosto.com": "Alkosto",
    "apple.com": "Apple Store",
    "nike.com": "Nike",
    "adidas.co": "Adidas",
    "zara.com": "Zara",
    "ikea.com": "IKEA",
    "aliexpress.com": "AliExpress",
    "temu.com": "Temu",
    "instagram.com": "Instagram"
  },

  DEFAULT_PRODUCTS: [
    {
      id: "demo-1",
      source: "web",
      title: "Teclado Mecánico Inalámbrico 75% Low-Profile",
      store: "Amazon",
      url: "https://www.amazon.com",
      image: "",
      category: "perifericos",
      priority: "alta",
      availability: "available",
      price: 420000,
      targetPrice: 390000,
      notes: "Switches táctiles silenciosos, retroiluminación blanca y batería de larga duración.",
      purchased: false,
      createdAt: "2026-12-01",
      history: [
        { date: "2026-11-20", price: 480000 },
        { date: "2026-12-01", price: 450000 },
        { date: "2026-12-10", price: 420000 }
      ]
    },
    {
      id: "demo-2",
      source: "instagram",
      igAccount: "@urban_riders_col",
      keyword: "chaqueta",
      title: "Chaqueta Impermeable con Protecciones para Moto",
      store: "@urban_riders_col",
      url: "",
      image: "",
      category: "moto",
      priority: "alta",
      availability: "available",
      price: 360000,
      targetPrice: 340000,
      notes: "Talla M, color negro mate con reflectivos discretos y forro térmico desmontable.",
      purchased: false,
      createdAt: "2026-12-05",
      history: [
        { date: "2026-12-05", price: 360000 }
      ]
    },
    {
      id: "demo-3",
      source: "web",
      title: "Silla Ergonómica de Malla con Soporte Lumbar",
      store: "Mercado Libre",
      url: "https://www.mercadolibre.com.co",
      image: "",
      category: "muebles",
      priority: "media",
      availability: "available",
      price: 690000,
      targetPrice: 620000,
      notes: "Reposabrazos 3D ajustables y base metálica reforzada.",
      purchased: false,
      createdAt: "2026-12-07",
      history: [
        { date: "2026-12-02", price: 740000 },
        { date: "2026-12-07", price: 690000 }
      ]
    }
  ]
};
