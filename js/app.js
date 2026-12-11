/* ==========================================================================
   CONTROLADOR PRINCIPAL DE MIS COMPRAS
   ========================================================================== */

(function () {
  const I = window.AppIcons;
  const Cfg = window.AppConfig;
  const Store = window.AppStorage;
  const Scraper = window.AppScraper;
  const UI = window.AppUI;

  let state = Store.loadState();
  let currentTheme = Store.loadTheme();
  let highOnlyFilter = false;
  let activeHistoryProductId = null;
  let currentModalSource = "web";

  function initIcons() {
    document.getElementById("brandIcon").innerHTML = I.bag;
    document.getElementById("iconRefreshAll").innerHTML = I.refresh;
    document.getElementById("iconBackupMenu").innerHTML = I.dots;
    document.getElementById("iconExport").innerHTML = I.download;
    document.getElementById("iconImport").innerHTML = I.upload;
    document.getElementById("iconReset").innerHTML = I.refresh;
    document.getElementById("iconPlusMain").innerHTML = I.plus;
    document.getElementById("iconQuickLink").innerHTML = I.link;
    document.getElementById("iconSpark").innerHTML = I.spark;
    document.getElementById("kpiIconTotal").innerHTML = I.bag;
    document.getElementById("kpiIconSaved").innerHTML = I.wallet;
    document.getElementById("kpiIconNeeded").innerHTML = I.target;
    document.getElementById("kpiIconGoal").innerHTML = I.calendar;
    document.getElementById("iconSearch").innerHTML = I.search;
    document.getElementById("iconEmptyBag").innerHTML = I.bag;
    document.getElementById("iconEmptyPlus").innerHTML = I.plus;
    document.getElementById("iconCloseProduct").innerHTML = I.close;
    document.getElementById("iconCloseSavings").innerHTML = I.close;
    document.getElementById("iconCloseHistory").innerHTML = I.close;
    document.getElementById("iconTabWeb").innerHTML = I.globe;
    document.getElementById("iconTabIg").innerHTML = I.instagram;
    document.getElementById("iconModalExtract").innerHTML = I.spark;
    document.getElementById("iconIgBadge").innerHTML = I.instagram;
    document.getElementById("iconUploadImg").innerHTML = I.upload;
  }

  function applyTheme(theme) {
    currentTheme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    Store.saveTheme(theme);
    const isLight = theme === "light";
    document.getElementById("iconThemeToggle").innerHTML = isLight ? I.moon : I.sun;
    document.getElementById("labelThemeToggle").textContent = isLight ? "Oscuro" : "Claro";
    const mobIcon = document.getElementById("iconMobileTheme");
    const mobLabel = document.getElementById("labelMobileTheme");
    if (mobIcon) mobIcon.innerHTML = isLight ? I.moon : I.sun;
    if (mobLabel) mobLabel.textContent = isLight ? "Modo Oscuro" : "Modo Claro";
  }

  function populateCategorySelects() {
    const filterSelect = document.getElementById("filterCategory");
    const modalSelect = document.getElementById("prodCategory");

    Cfg.CATEGORIES.forEach((cat) => {
      const opt1 = document.createElement("option");
      opt1.value = cat.id;
      opt1.textContent = `Categoría: ${cat.label}`;
      filterSelect.appendChild(opt1);

      const opt2 = document.createElement("option");
      opt2.value = cat.id;
      opt2.textContent = cat.label;
      modalSelect.appendChild(opt2);
    });
  }

  function showToast(msg) {
    const container = document.getElementById("toastContainer");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  function getFilteredProducts() {
    const q = document.getElementById("filterSearch").value.trim().toLowerCase();
    const cat = document.getElementById("filterCategory").value;
    const prio = document.getElementById("filterPriority").value;
    const status = document.getElementById("filterStatus").value;
    const sort = document.getElementById("filterSort").value;
    const saved = Number(state.savedAmount) || 0;

    const hasActiveFilters =
      q !== "" || cat !== "all" || prio !== "all" || status !== "pending" || highOnlyFilter;
    document.getElementById("btnClearFilters").classList.toggle("hidden", !hasActiveFilters);

    let list = state.products.filter((item) => {
      if (highOnlyFilter && (item.purchased || item.priority !== "alta")) return false;
      if (cat !== "all" && item.category !== cat) return false;
      if (prio !== "all" && item.priority !== prio) return false;

      if (status === "pending" && item.purchased) return false;
      if (status === "purchased" && !item.purchased) return false;
      if (status === "affordable" && (item.purchased || (Number(item.price) || 0) > saved)) return false;
      if (
        status === "target" &&
        (item.purchased || !(Number(item.targetPrice) > 0 && Number(item.price) <= Number(item.targetPrice)))
      ) {
        return false;
      }
      if (status === "instagram" && item.source !== "instagram") return false;

      if (q) {
        const hay = `${item.title} ${item.store} ${item.igAccount || ""} ${item.notes || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const prioRank = { alta: 1, media: 2, baja: 3 };
    list.sort((a, b) => {
      if (sort === "priority") {
        return (prioRank[a.priority] || 2) - (prioRank[b.priority] || 2);
      }
      if (sort === "price-asc") {
        return (Number(a.price) || 0) - (Number(b.price) || 0);
      }
      if (sort === "price-desc") {
        return (Number(b.price) || 0) - (Number(a.price) || 0);
      }
      if (sort === "drop") {
        const dropA = a.history && a.history.length > 1 ? a.history[0].price - a.price : 0;
        const dropB = b.history && b.history.length > 1 ? b.history[0].price - b.price : 0;
        return dropB - dropA;
      }
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });

    return list;
  }

  function renderAll() {
    document.getElementById("currencySelect").value = state.currency;
    const mobCurr = document.getElementById("mobileCurrencySelect");
    if (mobCurr) mobCurr.value = state.currency;
    UI.renderKPIs(state, highOnlyFilter);
    const filtered = getFilteredProducts();
    UI.renderProducts(filtered, state);
  }

  /* ========================================================================
     MODO CON ENLACE VS VISTO EN INSTAGRAM (DENTRO DEL MODAL AÑADIR)
     ======================================================================== */
  function setModalSource(source) {
    currentModalSource = source;
    const isIg = source === "instagram";
    document.getElementById("tabSourceWeb").classList.toggle("active", !isIg);
    document.getElementById("tabSourceIg").classList.toggle("active", isIg);
    document.getElementById("webSourceSection").classList.toggle("hidden", isIg);
    document.getElementById("igSourceSection").classList.toggle("hidden", !isIg);

    if (isIg) {
      updateInstagramTemplate(true);
    }
  }

  function updateInstagramTemplate(resetKeywordIfEmpty) {
    const catId = document.getElementById("prodCategory").value;
    const catObj = Cfg.CATEGORIES.find((c) => c.id === catId) || Cfg.CATEGORIES[0];
    const keywordInput = document.getElementById("prodKeyword");

    if (resetKeywordIfEmpty && !keywordInput.value.trim()) {
      keywordInput.value = catObj.defaultKeyword;
    }
    const word = keywordInput.value.trim() || catObj.defaultKeyword;
    const msg = catObj.igTemplate.replace("{keyword}", word);
    document.getElementById("prodIgMessage").value = msg;
  }

  function openProductModal(product = null, initialUrl = "") {
    const form = document.getElementById("productForm");
    form.reset();
    document.getElementById("prodId").value = product ? product.id : "";
    document.getElementById("productModalTitle").textContent = product
      ? "Editar compra"
      : "Añadir a Mis Compras";

    const source = product ? product.source || "web" : "web";
    setModalSource(source);

    if (product) {
      document.getElementById("prodUrl").value = product.url || "";
      document.getElementById("prodIgAccount").value = product.igAccount || "";
      document.getElementById("prodKeyword").value = product.keyword || "";
      document.getElementById("prodTitle").value = product.title || "";
      document.getElementById("prodStore").value = product.store || "";
      document.getElementById("prodPrice").value = product.price || "";
      document.getElementById("prodTargetPrice").value = product.targetPrice || "";
      document.getElementById("prodCategory").value = product.category || "tecnologia";
      document.getElementById("prodPriority").value = product.priority || "media";
      document.getElementById("prodAvailability").value = product.availability || "available";
      document.getElementById("prodImage").value = product.image || "";
      document.getElementById("prodNotes").value = product.notes || "";
      if (source === "instagram") {
        updateInstagramTemplate(true);
      }
      setImagePreview(product.image || "");
    } else {
      document.getElementById("prodCategory").value = "tecnologia";
      document.getElementById("prodPriority").value = "media";
      document.getElementById("prodAvailability").value = "available";
      setImagePreview("");
      if (initialUrl) {
        document.getElementById("prodUrl").value = initialUrl;
      }
    }

    document.getElementById("productModal").classList.remove("hidden");
    if (initialUrl && !product) {
      runUrlExtraction(initialUrl);
    }
  }

  function setImagePreview(src) {
    const wrap = document.getElementById("prodImagePreviewWrap");
    const img = document.getElementById("prodImagePreview");
    if (src) {
      img.src = src;
      wrap.classList.remove("hidden");
    } else {
      img.src = "";
      wrap.classList.add("hidden");
    }
  }

  async function runUrlExtraction(urlStr) {
    if (!urlStr) {
      showToast("Pega primero un enlace válido.");
      return;
    }
    const statusEl = document.getElementById("extractStatus");
    statusEl.textContent = "Extrayendo datos del producto...";
    const meta = await Scraper.fetchProductMetadata(urlStr);

    if (meta.title && !document.getElementById("prodTitle").value) {
      document.getElementById("prodTitle").value = meta.title;
    }
    if (meta.store && !document.getElementById("prodStore").value) {
      document.getElementById("prodStore").value = meta.store;
    }
    if (meta.image && !document.getElementById("prodImage").value) {
      document.getElementById("prodImage").value = meta.image;
      setImagePreview(meta.image);
    }
    if (meta.description && !document.getElementById("prodNotes").value) {
      document.getElementById("prodNotes").value = meta.description.slice(0, 180);
    }
    statusEl.textContent = `Datos obtenidos desde ${meta.store}. Completa el precio y guarda.`;
  }

  /* ========================================================================
     COMPRESIÓN DE IMAGEN LOCAL Y PEGADO CON CTRL+V
     ======================================================================== */
  function compressImageFile(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const maxW = 720;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.8));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ========================================================================
     MODAL DE HISTORIAL DE PRECIOS
     ======================================================================== */
  function openHistoryModal(productId) {
    const item = state.products.find((p) => p.id === productId);
    if (!item) return;
    activeHistoryProductId = productId;

    document.getElementById("histProdName").textContent = item.title;
    document.getElementById("histProdStore").textContent = item.store || "Tienda";

    const hist = Array.isArray(item.history) && item.history.length
      ? item.history
      : [{ date: item.createdAt || new Date().toISOString().slice(0, 10), price: item.price }];

    const prices = hist.map((h) => Number(h.price) || 0);
    document.getElementById("histInitial").textContent = UI.formatMoney(prices[0], state.currency);
    document.getElementById("histMin").textContent = UI.formatMoney(Math.min(...prices), state.currency);
    document.getElementById("histMax").textContent = UI.formatMoney(Math.max(...prices), state.currency);
    document.getElementById("histCurrent").textContent = UI.formatMoney(item.price, state.currency);

    UI.renderPriceChart(hist, state.currency);

    const logEl = document.getElementById("historyLogList");
    logEl.innerHTML = [...hist]
      .reverse()
      .map(
        (h) => `
        <div class="history-log-row">
          <span class="muted">${h.date}</span>
          <strong class="mono">${UI.formatMoney(h.price, state.currency)}</strong>
        </div>`
      )
      .join("");

    document.getElementById("inputNewPricePoint").value = "";
    document.getElementById("historyModal").classList.remove("hidden");
  }

  /* ========================================================================
     MODAL DE AHORRO Y META
     ======================================================================== */
  function openSavingsModal() {
    document.getElementById("inputAddSaving").value = "";
    document.getElementById("inputExactSaving").value = state.savedAmount;
    document.getElementById("inputContribution").value = state.contribution || "";
    document.getElementById("selectFrequency").value = state.frequency || "monthly";

    const step = (Cfg.CURRENCIES[state.currency] || Cfg.CURRENCIES.COP).step;
    const quickSteps = [step, step * 2, step * 5, step * 10];
    const row = document.getElementById("quickAmountsRow");
    row.innerHTML = quickSteps
      .map(
        (amt) =>
          `<button type="button" class="chip-mini" data-quick-add="${amt}">+${UI.formatMoney(amt, state.currency)}</button>`
      )
      .join("");

    document.getElementById("savingsModal").classList.remove("hidden");
  }

  /* ========================================================================
     EVENTOS E INICIALIZACIÓN
     ======================================================================== */
  function bindEvents() {
    // Cambiar tema Claro / Oscuro (escritorio y móvil)
    document.getElementById("btnThemeToggle").addEventListener("click", () => {
      applyTheme(currentTheme === "light" ? "dark" : "light");
    });
    document.getElementById("btnMobileThemeToggle").addEventListener("click", () => {
      applyTheme(currentTheme === "light" ? "dark" : "light");
    });

    // Cambiar moneda (escritorio y móvil)
    document.getElementById("currencySelect").addEventListener("change", (e) => {
      state.currency = e.target.value;
      Store.saveState(state);
      renderAll();
    });
    const mobCurrSelect = document.getElementById("mobileCurrencySelect");
    mobCurrSelect.addEventListener("click", (e) => e.stopPropagation());
    mobCurrSelect.addEventListener("change", (e) => {
      state.currency = e.target.value;
      Store.saveState(state);
      renderAll();
    });

    // Actualizar precios y disponibilidad global
    document.getElementById("btnRefreshAll").addEventListener("click", async () => {
      const btn = document.getElementById("btnRefreshAll");
      const iconWrap = document.getElementById("iconRefreshAll");
      btn.disabled = true;
      iconWrap.classList.add("is-spinning");

      const res = await Scraper.refreshAllProducts(state.products);
      Store.saveState(state);
      renderAll();

      iconWrap.classList.remove("is-spinning");
      btn.disabled = false;
      showToast(`Actualización lista: ${res.checked} revisados, ${res.updatedCount} actualizados.`);
    });

    // Menú de Respaldo JSON
    const backupDropdown = document.getElementById("backupDropdown");
    document.getElementById("btnBackupMenu").addEventListener("click", (e) => {
      e.stopPropagation();
      backupDropdown.classList.toggle("hidden");
    });
    document.addEventListener("click", () => backupDropdown.classList.add("hidden"));

    document.getElementById("btnExportJson").addEventListener("click", () => {
      Store.exportBackup(state);
      showToast("Respaldo JSON descargado.");
    });

    document.getElementById("inputImportJson").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const imported = JSON.parse(ev.target.result);
          if (imported && Array.isArray(imported.products)) {
            state = imported;
            Store.saveState(state);
            renderAll();
            showToast("Respaldo importado correctamente.");
          }
        } catch {
          showToast("El archivo JSON no es válido.");
        }
      };
      reader.readAsText(file);
    });

    document.getElementById("btnResetDemo").addEventListener("click", () => {
      state = Store.getDefaultState();
      Store.saveState(state);
      renderAll();
      showToast("Ejemplos iniciales restaurados.");
    });

    // Barra rápida de enlace
    document.getElementById("btnQuickExtract").addEventListener("click", () => {
      const url = document.getElementById("quickUrlInput").value.trim();
      document.getElementById("quickUrlInput").value = "";
      openProductModal(null, url);
    });

    document.getElementById("quickUrlInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        document.getElementById("btnQuickExtract").click();
      }
    });

    // Botones Añadir
    document.getElementById("btnOpenAdd").addEventListener("click", () => openProductModal());
    document.getElementById("btnEmptyAdd").addEventListener("click", () => openProductModal());

    // Pestañas dentro del modal Añadir (Con enlace vs Visto en Instagram)
    document.getElementById("tabSourceWeb").addEventListener("click", () => setModalSource("web"));
    document.getElementById("tabSourceIg").addEventListener("click", () => setModalSource("instagram"));

    // Generador dinámico de mensaje Instagram al cambiar categoría o palabra clave
    document.getElementById("prodCategory").addEventListener("change", () => {
      if (currentModalSource === "instagram") {
        const catId = document.getElementById("prodCategory").value;
        const catObj = Cfg.CATEGORIES.find((c) => c.id === catId) || Cfg.CATEGORIES[0];
        document.getElementById("prodKeyword").value = catObj.defaultKeyword;
        updateInstagramTemplate(false);
      }
    });

    document.getElementById("prodKeyword").addEventListener("input", () => {
      updateInstagramTemplate(false);
    });

    document.getElementById("btnCopyIgMsg").addEventListener("click", async () => {
      const text = document.getElementById("prodIgMessage").value;
      try {
        await navigator.clipboard.writeText(text);
        showToast("Mensaje estándar copiado al portapapeles.");
      } catch {
        showToast("No se pudo copiar automáticamente.");
      }
    });

    // Extraer dentro del modal
    document.getElementById("btnModalExtract").addEventListener("click", () => {
      const url = document.getElementById("prodUrl").value.trim();
      runUrlExtraction(url);
    });

    // Subir imagen o pegar captura Ctrl+V
    document.getElementById("prodImageFile").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const dataUrl = await compressImageFile(file);
      document.getElementById("prodImage").value = dataUrl;
      setImagePreview(dataUrl);
    });

    document.getElementById("prodImage").addEventListener("input", (e) => {
      setImagePreview(e.target.value.trim());
    });

    document.getElementById("btnRemovePreview").addEventListener("click", () => {
      document.getElementById("prodImage").value = "";
      setImagePreview("");
    });

    document.addEventListener("paste", async (e) => {
      const modalOpen = !document.getElementById("productModal").classList.contains("hidden");
      if (!modalOpen || !e.clipboardData) return;
      const items = e.clipboardData.items;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            const dataUrl = await compressImageFile(file);
            document.getElementById("prodImage").value = dataUrl;
            setImagePreview(dataUrl);
            showToast("Captura pegada desde el portapapeles.");
          }
        }
      }
    });

    // Guardar formulario de producto
    document.getElementById("productForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const id = document.getElementById("prodId").value;
      const isIg = currentModalSource === "instagram";
      const price = Number(document.getElementById("prodPrice").value) || 0;
      const igAccount = document.getElementById("prodIgAccount").value.trim();
      const storeInput = document.getElementById("prodStore").value.trim();
      const today = new Date().toISOString().slice(0, 10);

      const payload = {
        id: id || "item-" + Date.now(),
        source: currentModalSource,
        url: isIg ? "" : document.getElementById("prodUrl").value.trim(),
        igAccount: isIg ? igAccount : "",
        keyword: isIg ? document.getElementById("prodKeyword").value.trim() : "",
        title: document.getElementById("prodTitle").value.trim(),
        store: storeInput || (isIg ? igAccount || "Instagram" : "Tienda Web"),
        price,
        targetPrice: Number(document.getElementById("prodTargetPrice").value) || 0,
        category: document.getElementById("prodCategory").value,
        priority: document.getElementById("prodPriority").value,
        availability: document.getElementById("prodAvailability").value,
        image: document.getElementById("prodImage").value.trim(),
        notes: document.getElementById("prodNotes").value.trim()
      };

      if (id) {
        const idx = state.products.findIndex((p) => p.id === id);
        if (idx !== -1) {
          const prev = state.products[idx];
          const history = Array.isArray(prev.history) ? [...prev.history] : [];
          if (Number(prev.price) !== price) {
            history.push({ date: today, price });
          }
          state.products[idx] = { ...prev, ...payload, history };
        }
        showToast("Producto actualizado.");
      } else {
        state.products.unshift({
          ...payload,
          purchased: false,
          createdAt: today,
          history: [{ date: today, price }]
        });
        showToast("Producto añadido a Mis Compras.");
      }

      Store.saveState(state);
      document.getElementById("productModal").classList.add("hidden");
      renderAll();
    });

    // Acciones en tarjetas (Comprado, Historial, Editar, Eliminar)
    document.getElementById("productsGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.getAttribute("data-action");
      const id = btn.getAttribute("data-id");
      const idx = state.products.findIndex((p) => p.id === id);
      if (idx === -1) return;

      const item = state.products[idx];
      if (action === "toggle-bought") {
        const nextState = !item.purchased;
        item.purchased = nextState;
        if (nextState && state.savedAmount >= item.price) {
          state.savedAmount = Math.max(0, state.savedAmount - item.price);
          showToast("Marcado como comprado y descontado de tu ahorro.");
        } else {
          showToast(nextState ? "Marcado como comprado." : "Devuelto a pendientes.");
        }
        Store.saveState(state);
        renderAll();
      } else if (action === "history") {
        openHistoryModal(id);
      } else if (action === "edit") {
        openProductModal(item);
      } else if (action === "delete") {
        state.products.splice(idx, 1);
        Store.saveState(state);
        renderAll();
        showToast("Producto eliminado.");
      }
    });

    // Registrar nuevo precio en modal historial
    document.getElementById("btnAddPricePoint").addEventListener("click", () => {
      const val = Number(document.getElementById("inputNewPricePoint").value);
      if (!activeHistoryProductId || !(val > 0)) return;
      const item = state.products.find((p) => p.id === activeHistoryProductId);
      if (!item) return;

      const today = new Date().toISOString().slice(0, 10);
      item.price = val;
      if (!Array.isArray(item.history)) item.history = [];
      item.history.push({ date: today, price: val });

      Store.saveState(state);
      renderAll();
      openHistoryModal(activeHistoryProductId);
      showToast("Nuevo precio registrado.");
    });

    // KPIs y Modal de Ahorro
    document.getElementById("btnToggleHighOnly").addEventListener("click", () => {
      highOnlyFilter = !highOnlyFilter;
      renderAll();
    });

    document.getElementById("kpiSavedValue").addEventListener("click", openSavingsModal);
    document.getElementById("btnOpenSavings").addEventListener("click", openSavingsModal);
    document.getElementById("btnOpenGoalPlan").addEventListener("click", openSavingsModal);

    document.getElementById("quickAmountsRow").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-quick-add]");
      if (!chip) return;
      const add = Number(chip.getAttribute("data-quick-add")) || 0;
      state.savedAmount = Math.max(0, (Number(state.savedAmount) || 0) + add);
      document.getElementById("inputExactSaving").value = state.savedAmount;
      Store.saveState(state);
      renderAll();
      showToast(`Abonado +${UI.formatMoney(add, state.currency)} a tu ahorro.`);
    });

    document.getElementById("btnApplySavingAdd").addEventListener("click", () => {
      const add = Number(document.getElementById("inputAddSaving").value) || 0;
      if (add === 0) return;
      state.savedAmount = Math.max(0, (Number(state.savedAmount) || 0) + add);
      document.getElementById("inputAddSaving").value = "";
      document.getElementById("inputExactSaving").value = state.savedAmount;
      Store.saveState(state);
      renderAll();
      showToast("Ahorro actualizado.");
    });

    document.getElementById("btnApplySavingExact").addEventListener("click", () => {
      const exact = Math.max(0, Number(document.getElementById("inputExactSaving").value) || 0);
      state.savedAmount = exact;
      Store.saveState(state);
      renderAll();
      showToast("Saldo de ahorro fijado.");
    });

    document.getElementById("btnSaveGoalPlan").addEventListener("click", () => {
      state.contribution = Math.max(0, Number(document.getElementById("inputContribution").value) || 0);
      state.frequency = document.getElementById("selectFrequency").value;
      Store.saveState(state);
      document.getElementById("savingsModal").classList.add("hidden");
      renderAll();
      showToast("Plan de ahorro guardado.");
    });

    // Filtros desplegables y búsqueda
    ["filterSearch", "filterCategory", "filterPriority", "filterStatus", "filterSort"].forEach((id) => {
      const el = document.getElementById(id);
      el.addEventListener(id === "filterSearch" ? "input" : "change", renderAll);
    });

    document.getElementById("btnClearFilters").addEventListener("click", () => {
      document.getElementById("filterSearch").value = "";
      document.getElementById("filterCategory").value = "all";
      document.getElementById("filterPriority").value = "all";
      document.getElementById("filterStatus").value = "pending";
      document.getElementById("filterSort").value = "priority";
      highOnlyFilter = false;
      renderAll();
    });

    // Cerrar modales
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("data-close-modal");
        document.getElementById(targetId).classList.add("hidden");
      });
    });

    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) {
          backdrop.classList.add("hidden");
        }
      });
    });
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initIcons();
    applyTheme(currentTheme);
    populateCategorySelects();
    bindEvents();
    renderAll();
    registerServiceWorker();
  });
})();
