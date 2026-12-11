/* ==========================================================================
   EXTRACCIÓN DE METADATOS DESDE ENLACE Y ACTUALIZACIÓN DE PRECIOS
   ========================================================================== */

window.AppScraper = {
  detectStore(urlStr) {
    try {
      const host = new URL(urlStr).hostname.replace(/^www\./, "").toLowerCase();
      for (const [domain, label] of Object.entries(window.AppConfig.KNOWN_STORES)) {
        if (host === domain || host.endsWith("." + domain)) {
          return label;
        }
      }
      const parts = host.split(".");
      const main = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
      return main.charAt(0).toUpperCase() + main.slice(1);
    } catch {
      return "Tienda Web";
    }
  },

  titleFromSlug(urlStr) {
    try {
      const path = new URL(urlStr).pathname;
      const segments = path.split("/").filter(Boolean);
      const candidate = segments.sort((a, b) => b.length - a.length)[0] || "";
      const cleaned = candidate
        .replace(/[-_]+/g, " ")
        .replace(/\b(dp|gp|product|item|p|sku|mlc|mco)\b/gi, "")
        .replace(/\s+/g, " ")
        .trim();
      if (cleaned.length > 4) {
        return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
      }
      return "";
    } catch {
      return "";
    }
  },

  async fetchProductMetadata(urlStr) {
    const store = this.detectStore(urlStr);
    const fallbackTitle = this.titleFromSlug(urlStr);

    try {
      const apiUrl = `https://api.microlink.io/?url=${encodeURIComponent(urlStr)}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6500);
      const res = await fetch(apiUrl, { signal: controller.signal });
      clearTimeout(timeout);

      if (res.ok) {
        const json = await res.json();
        const data = json && json.data ? json.data : {};
        return {
          title: (data.title || fallbackTitle || "").trim(),
          description: (data.description || "").trim(),
          image: (data.image && data.image.url) || (data.logo && data.logo.url) || "",
          store: (data.publisher || store).trim()
        };
      }
    } catch {
      // Respaldo silencioso si no hay red o CORS bloquea
    }

    return {
      title: fallbackTitle,
      description: "",
      image: "",
      store
    };
  },

  async refreshAllProducts(products) {
    let checked = 0;
    let updatedCount = 0;
    const today = new Date().toISOString().slice(0, 10);

    for (const item of products) {
      if (item.purchased) continue;
      checked++;

      if (item.url) {
        const meta = await this.fetchProductMetadata(item.url);
        if (meta.image && !item.image) {
          item.image = meta.image;
          updatedCount++;
        }
        if (meta.store && (!item.store || item.store === "Tienda Web")) {
          item.store = meta.store;
        }
      }

      if (!Array.isArray(item.history) || item.history.length === 0) {
        item.history = [{ date: today, price: Number(item.price) || 0 }];
      }
    }

    return { checked, updatedCount };
  }
};
