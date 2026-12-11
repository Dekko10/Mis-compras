/* ==========================================================================
   PERSISTENCIA EN LOCALSTORAGE, TEMA CLARO/OSCURO Y RESPALDO JSON
   ========================================================================== */

window.AppStorage = {
  getDefaultState() {
    return {
      currency: "COP",
      savedAmount: 500000,
      contribution: 250000,
      frequency: "monthly",
      products: JSON.parse(JSON.stringify(window.AppConfig.DEFAULT_PRODUCTS))
    };
  },

  loadState() {
    try {
      const raw = localStorage.getItem(window.AppConfig.STORAGE_KEY);
      if (!raw) return this.getDefaultState();
      const parsed = JSON.parse(raw);
      return {
        currency: parsed.currency || "COP",
        savedAmount: Number(parsed.savedAmount) || 0,
        contribution: Number(parsed.contribution) || 0,
        frequency: parsed.frequency || "monthly",
        products: Array.isArray(parsed.products) ? parsed.products : []
      };
    } catch (err) {
      console.warn("Error leyendo almacenamiento local:", err);
      return this.getDefaultState();
    }
  },

  saveState(state) {
    try {
      localStorage.setItem(window.AppConfig.STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error("Error guardando datos:", err);
    }
  },

  loadTheme() {
    return localStorage.getItem(window.AppConfig.THEME_KEY) || "light";
  },

  saveTheme(theme) {
    localStorage.setItem(window.AppConfig.THEME_KEY, theme);
  },

  exportBackup(state) {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `mis-compras-respaldo-${today}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
};
