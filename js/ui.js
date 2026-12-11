/* ==========================================================================
   RENDERIZADO DE INTERFAZ: KPIS, STICKERS EN LÍNEA, TARJETAS Y GRÁFICOS SVG
   ========================================================================== */

window.AppUI = {
  formatMoney(amount, currencyCode) {
    const cfg = window.AppConfig.CURRENCIES[currencyCode] || window.AppConfig.CURRENCIES.COP;
    const val = Number(amount) || 0;
    try {
      return new Intl.NumberFormat(cfg.locale, {
        style: "currency",
        currency: currencyCode,
        minimumFractionDigits: cfg.decimals,
        maximumFractionDigits: cfg.decimals
      }).format(val);
    } catch {
      return `${cfg.symbol}${val.toLocaleString()}`;
    }
  },

  getCategoryLabel(catId) {
    const found = window.AppConfig.CATEGORIES.find((c) => c.id === catId);
    return found ? found.label : "Otros";
  },

  renderKPIs(state, highOnlyFilter) {
    const pending = state.products.filter((p) => !p.purchased);
    const filteredForTotal = highOnlyFilter
      ? pending.filter((p) => p.priority === "alta")
      : pending;

    const total = filteredForTotal.reduce((sum, p) => sum + (Number(p.price) || 0), 0);
    const saved = Number(state.savedAmount) || 0;
    const needed = Math.max(0, total - saved);
    const pct = total > 0 ? Math.min(100, Math.round((saved / total) * 100)) : 100;

    document.getElementById("kpiTotalValue").textContent = this.formatMoney(total, state.currency);
    document.getElementById("kpiTotalCount").textContent = `${filteredForTotal.length} artículo${filteredForTotal.length === 1 ? "" : "s"}`;

    const btnHigh = document.getElementById("btnToggleHighOnly");
    btnHigh.classList.toggle("active", highOnlyFilter);

    document.getElementById("kpiSavedValue").textContent = this.formatMoney(saved, state.currency);
    document.getElementById("kpiNeededValue").textContent = this.formatMoney(needed, state.currency);
    document.getElementById("kpiProgressFill").style.width = `${pct}%`;
    document.getElementById("kpiProgressPct").textContent = `${pct}%`;

    const affordable = pending.filter((p) => (Number(p.price) || 0) <= saved).length;
    document.getElementById("kpiAffordableCount").textContent = `${affordable} te alcanza${affordable === 1 ? "" : "n"} hoy`;

    const contrib = Number(state.contribution) || 0;
    const goalEl = document.getElementById("kpiGoalTime");
    if (needed === 0) {
      goalEl.textContent = "Meta cubierta";
    } else if (contrib <= 0) {
      goalEl.textContent = "Define aporte";
    } else {
      const periods = Math.ceil(needed / contrib);
      const unitMap = {
        weekly: periods === 1 ? "semana" : "semanas",
        biweekly: periods === 1 ? "quincena" : "quincenas",
        monthly: periods === 1 ? "mes" : "meses"
      };
      goalEl.textContent = `${periods} ${unitMap[state.frequency] || "meses"}`;
    }
  },

  renderPrioritySticker(priority) {
    const I = window.AppIcons;
    if (priority === "alta") {
      return `<span class="sticker-pill prio-alta">${I.flame}<span>Alta</span></span>`;
    }
    if (priority === "baja") {
      return `<span class="sticker-pill prio-baja">${I.arrowDown}<span>Baja</span></span>`;
    }
    return `<span class="sticker-pill prio-media">${I.minusCircle}<span>Media</span></span>`;
  },

  renderProducts(products, state) {
    const grid = document.getElementById("productsGrid");
    const empty = document.getElementById("emptyState");
    const summary = document.getElementById("resultsSummary");
    const I = window.AppIcons;

    summary.textContent = `Mostrando ${products.length} producto${products.length === 1 ? "" : "s"}`;

    if (products.length === 0) {
      grid.innerHTML = "";
      empty.classList.remove("hidden");
      return;
    }

    empty.classList.add("hidden");
    const saved = Number(state.savedAmount) || 0;

    grid.innerHTML = products
      .map((item) => {
        const price = Number(item.price) || 0;
        const target = Number(item.targetPrice) || 0;
        const canAfford = !item.purchased && price > 0 && saved >= price;
        const hitTarget = !item.purchased && target > 0 && price <= target;
        const isIg = item.source === "instagram";

        // Variación de precio respecto al registro inicial
        let deltaHtml = "";
        if (Array.isArray(item.history) && item.history.length > 1) {
          const firstPrice = Number(item.history[0].price) || price;
          if (firstPrice > 0 && firstPrice !== price) {
            const diffPct = Math.round(((price - firstPrice) / firstPrice) * 100);
            if (diffPct < 0) {
              deltaHtml = `<span class="price-delta down">${diffPct}%</span>`;
            } else if (diffPct > 0) {
              deltaHtml = `<span class="price-delta up">+${diffPct}%</span>`;
            }
          }
        }

        const mediaHtml = item.image
          ? `<img src="${this.escapeAttr(item.image)}" alt="${this.escapeAttr(item.title)}" loading="lazy" />`
          : `<div class="card-media-placeholder">${isIg ? I.instagram : I.bag}<span>${this.getCategoryLabel(item.category)}</span></div>`;

        const storeIcon = isIg ? I.instagram : I.globe;
        const storeLabel = item.store || (isIg ? item.igAccount || "Instagram" : "Tienda");

        return `
          <article class="product-card ${item.purchased ? "is-purchased" : ""}" data-id="${item.id}">
            <div class="card-media">
              ${mediaHtml}
              <div class="card-top-overlay">
                <span class="sticker-pill sticker-neutral">${this.getCategoryLabel(item.category)}</span>
                ${this.renderPrioritySticker(item.priority)}
              </div>
            </div>

            <div class="card-body">
              <div class="card-store-row">
                <span class="store-tag">${storeIcon}<span>${this.escapeHtml(storeLabel)}</span></span>
                ${isIg ? `<span class="sticker-pill sticker-emerald">${I.instagram}<span>Instagram</span></span>` : ""}
              </div>

              <h3 class="card-title">${this.escapeHtml(item.title)}</h3>

              ${item.notes ? `<p class="card-notes">${this.escapeHtml(item.notes)}</p>` : ""}

              <div class="badges-row">
                ${canAfford ? `<span class="sticker-pill sticker-emerald">${I.wallet}<span>Me alcanza</span></span>` : ""}
                ${hitTarget ? `<span class="sticker-pill sticker-emerald">${I.target}<span>Objetivo</span></span>` : ""}
                ${item.purchased ? `<span class="sticker-pill sticker-emerald">${I.check}<span>Comprado</span></span>` : ""}
              </div>

              <div class="card-price-block">
                <span class="card-price mono">${this.formatMoney(price, state.currency)}</span>
                ${deltaHtml}
              </div>

              <div class="card-actions">
                <button type="button" class="btn btn-emerald-soft" data-action="toggle-bought" data-id="${item.id}">
                  <span class="btn-icon">${I.check}</span>
                  <span>${item.purchased ? "Comprado" : "Marcar comprado"}</span>
                </button>

                <div class="card-actions-group">
                  ${
                    item.url
                      ? `<a href="${this.escapeAttr(item.url)}" target="_blank" rel="noopener noreferrer" class="icon-action-btn" title="Abrir tienda">${I.external}</a>`
                      : ""
                  }
                  <button type="button" class="icon-action-btn" data-action="history" data-id="${item.id}" title="Historial de precios">
                    ${I.chart}
                  </button>
                  <button type="button" class="icon-action-btn" data-action="edit" data-id="${item.id}" title="Editar">
                    ${I.edit}
                  </button>
                  <button type="button" class="icon-action-btn danger" data-action="delete" data-id="${item.id}" title="Eliminar">
                    ${I.trash}
                  </button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  },

  renderPriceChart(history, currency) {
    const container = document.getElementById("priceChartContainer");
    if (!Array.isArray(history) || history.length === 0) {
      container.innerHTML = `<span class="muted">Sin registros de precio</span>`;
      return;
    }

    const points = history.map((h) => ({ date: h.date, price: Number(h.price) || 0 }));
    if (points.length === 1) {
      points.push({ date: points[0].date, price: points[0].price });
    }

    const prices = points.map((p) => p.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const span = max - min || 1;

    const w = 480;
    const h = 130;
    const padX = 16;
    const padY = 18;

    const coords = points.map((p, idx) => {
      const x = padX + (idx / (points.length - 1)) * (w - padX * 2);
      const y = h - padY - ((p.price - min) / span) * (h - padY * 2);
      return { x, y, ...p };
    });

    const polyPoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const areaPoints = `${coords[0].x.toFixed(1)},${h - padY} ${polyPoints} ${coords[coords.length - 1].x.toFixed(1)},${h - padY}`;

    const dots = coords
      .map(
        (c) => `
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="var(--emerald-bright)" stroke="var(--bg-surface)" stroke-width="2">
          <title>${c.date}: ${this.formatMoney(c.price, currency)}</title>
        </circle>`
      )
      .join("");

    container.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        <defs>
          <linearGradient id="emeraldAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--emerald-bright)" stop-opacity="0.32" />
            <stop offset="100%" stop-color="var(--emerald-bright)" stop-opacity="0.0" />
          </linearGradient>
        </defs>
        <polygon points="${areaPoints}" fill="url(#emeraldAreaGrad)" />
        <polyline fill="none" stroke="var(--emerald-bright)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${polyPoints}" />
        ${dots}
      </svg>
    `;
  },

  escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  },

  escapeAttr(str) {
    return String(str || "").replace(/"/g, "&quot;");
  }
};
