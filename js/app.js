(() => {
  "use strict";

  const STORAGE_KEYS = {
    TRANSACTIONS: "ebv_transactions_v1",
    CATEGORIES: "ebv_categories_v1",
    THEME: "ebv_theme_v1",
  };

  const DEFAULT_CATEGORIES = ["Food", "Transport", "Fun"];
  const CHART_PALETTE = [
    "#22c55e",
    "#f97316",
    "#3b82f6",
    "#a855f7",
    "#eab308",
    "#ec4899",
    "#14b8a6",
    "#6366f1",
  ];

  // DOM Elements
  const form = document.getElementById("transaction-form");
  const itemNameInput = document.getElementById("item-name");
  const itemAmountInput = document.getElementById("item-amount");
  const itemDateInput = document.getElementById("item-date");
  const itemCategorySelect = document.getElementById("item-category");
  const formError = document.getElementById("form-error");

  const toggleCustomCatBtn = document.getElementById("toggle-custom-cat");
  const customCatBox = document.getElementById("custom-cat-box");
  const customCatInput = document.getElementById("custom-cat-input");
  const saveCustomCatBtn = document.getElementById("save-custom-cat");

  const totalBalanceEl = document.getElementById("total-balance");
  const transactionListEl = document.getElementById("transaction-list");
  const emptyListMsgEl = document.getElementById("empty-list-msg");
  const sortSelect = document.getElementById("sort-select");

  const chartCanvas = document.getElementById("spending-chart");
  const emptyChartMsgEl = document.getElementById("empty-chart-msg");
  const chartLegendEl = document.getElementById("chart-legend");

  const monthFilterInput = document.getElementById("month-filter");
  const monthlyTotalEl = document.getElementById("monthly-total");
  const monthlyCountEl = document.getElementById("monthly-count");
  const monthlyTopCatEl = document.getElementById("monthly-top-cat");
  const monthlyBreakdownEl = document.getElementById("monthly-breakdown");

  const themeToggleBtn = document.getElementById("theme-toggle");
  const themeIconEl = document.getElementById("theme-icon");
  const themeLabelEl = document.getElementById("theme-label");

  let transactions = loadFromStorage(STORAGE_KEYS.TRANSACTIONS, []);
  let categories = loadFromStorage(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES);
  let chartInstance = null;

  // Helpers
  function loadFromStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return Array.isArray(fallback) ? [...fallback] : fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return Array.isArray(fallback) ? [...fallback] : fallback;
    }
  }

  function saveToStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  function formatCurrency(value) {
    return `$${Number(value || 0).toFixed(2)}`;
  }

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getCategoryColor(category) {
    const idx = categories.indexOf(category);
    const paletteIndex = idx >= 0 ? idx : Math.abs(hashString(category));
    return CHART_PALETTE[paletteIndex % CHART_PALETTE.length];
  }

  function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return hash;
  }

  // Theme Management (Challenge: Dark/Light Mode)
  function applyTheme(theme) {
    const resolved = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", resolved);
    themeIconEl.textContent = resolved === "dark" ? "☀️" : "🌙";
    themeLabelEl.textContent = resolved === "dark" ? "Light" : "Dark";
    saveToStorage(STORAGE_KEYS.THEME, resolved);
  }

  themeToggleBtn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
    renderChart();
  });

  // Categories Management (Challenge: Custom Categories)
  function renderCategories(selectedValue) {
    const prev = selectedValue || itemCategorySelect.value;
    itemCategorySelect.innerHTML = "";
    categories.forEach((cat) => {
      const option = document.createElement("option");
      option.value = cat;
      option.textContent = cat;
      itemCategorySelect.appendChild(option);
    });
    if (categories.includes(prev)) {
      itemCategorySelect.value = prev;
    }
  }

  toggleCustomCatBtn.addEventListener("click", () => {
    customCatBox.classList.toggle("hidden");
    if (!customCatBox.classList.contains("hidden")) {
      customCatInput.focus();
    }
  });

  function addCustomCategory() {
    const rawName = customCatInput.value.trim();
    if (!rawName) {
      formError.textContent = "Please enter a custom category name.";
      return;
    }
    const exists = categories.some(
      (cat) => cat.toLowerCase() === rawName.toLowerCase()
    );
    if (exists) {
      formError.textContent = "That category already exists.";
      return;
    }
    formError.textContent = "";
    categories.push(rawName);
    saveToStorage(STORAGE_KEYS.CATEGORIES, categories);
    renderCategories(rawName);
    customCatInput.value = "";
    customCatBox.classList.add("hidden");
  }

  saveCustomCatBtn.addEventListener("click", addCustomCategory);
  customCatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addCustomCategory();
    }
  });

  // Transaction CRUD
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = itemNameInput.value.trim();
    const amount = parseFloat(itemAmountInput.value);
    const category = itemCategorySelect.value;
    const date = itemDateInput.value || getTodayISO();

    if (!name || Number.isNaN(amount) || amount <= 0 || !category || !date) {
      formError.textContent =
        "Please fill in all fields with a valid item name and amount greater than 0.";
      return;
    }

    formError.textContent = "";
    const newTx = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      amount: Math.round(amount * 100) / 100,
      category,
      date,
      createdAt: Date.now(),
    };

    transactions.push(newTx);
    saveToStorage(STORAGE_KEYS.TRANSACTIONS, transactions);

    form.reset();
    itemDateInput.value = getTodayISO();
    renderCategories(category);
    itemNameInput.focus();

    renderAll();
  });

  function deleteTransaction(id) {
    transactions = transactions.filter((tx) => tx.id !== id);
    saveToStorage(STORAGE_KEYS.TRANSACTIONS, transactions);
    renderAll();
  }

  // Sorting (Challenge: Sort by Amount or Category)
  function getSortedTransactions() {
    const sortBy = sortSelect.value;
    const copy = [...transactions];

    switch (sortBy) {
      case "amount-desc":
        return copy.sort((a, b) => b.amount - a.amount);
      case "amount-asc":
        return copy.sort((a, b) => a.amount - b.amount);
      case "category-asc":
        return copy.sort((a, b) =>
          a.category.localeCompare(b.category) || b.createdAt - a.createdAt
        );
      case "newest":
      default:
        return copy.sort((a, b) => b.createdAt - a.createdAt);
    }
  }

  sortSelect.addEventListener("change", renderTransactions);
  monthFilterInput.addEventListener("change", renderMonthlySummary);

  // Rendering
  function renderBalance() {
    const total = transactions.reduce((sum, tx) => sum + tx.amount, 0);
    totalBalanceEl.textContent = formatCurrency(total);
  }

  function renderTransactions() {
    const sorted = getSortedTransactions();
    transactionListEl.innerHTML = "";

    if (sorted.length === 0) {
      emptyListMsgEl.classList.remove("hidden");
      return;
    }

    emptyListMsgEl.classList.add("hidden");

    sorted.forEach((tx) => {
      const li = document.createElement("li");
      li.className = "transaction-item";

      const infoDiv = document.createElement("div");
      infoDiv.className = "transaction-info";

      const nameEl = document.createElement("span");
      nameEl.className = "transaction-name";
      nameEl.textContent = tx.name;

      const metaDiv = document.createElement("div");
      metaDiv.className = "transaction-meta";

      const amountEl = document.createElement("span");
      amountEl.className = "transaction-amount";
      amountEl.textContent = formatCurrency(tx.amount);

      const badgeEl = document.createElement("span");
      badgeEl.className = "category-badge";
      badgeEl.textContent = tx.category;

      const dateEl = document.createElement("span");
      dateEl.className = "transaction-date";
      dateEl.textContent = tx.date;

      metaDiv.append(amountEl, badgeEl, dateEl);
      infoDiv.append(nameEl, metaDiv);

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn-delete";
      deleteBtn.textContent = "Delete";
      deleteBtn.setAttribute("aria-label", `Delete ${tx.name}`);
      deleteBtn.addEventListener("click", () => deleteTransaction(tx.id));

      li.append(infoDiv, deleteBtn);
      transactionListEl.appendChild(li);
    });
  }

  function getCategoryTotals(txList) {
    return txList.reduce((acc, tx) => {
      acc[tx.category] = (acc[tx.category] || 0) + tx.amount;
      return acc;
    }, {});
  }

  function renderChart() {
    const totals = getCategoryTotals(transactions);
    const labels = Object.keys(totals);
    const data = Object.values(totals);
    const colors = labels.map(getCategoryColor);

    chartLegendEl.innerHTML = "";

    if (labels.length === 0) {
      chartCanvas.classList.add("hidden");
      emptyChartMsgEl.classList.remove("hidden");
      if (chartInstance) {
        chartInstance.destroy();
        chartInstance = null;
      }
      return;
    }

    chartCanvas.classList.remove("hidden");
    emptyChartMsgEl.classList.add("hidden");

    // Render accessible custom legend
    labels.forEach((label, idx) => {
      const item = document.createElement("span");
      item.className = "legend-item";

      const swatch = document.createElement("span");
      swatch.className = "legend-swatch";
      swatch.style.backgroundColor = colors[idx];

      const text = document.createElement("span");
      text.textContent = `${label}: ${formatCurrency(data[idx])}`;

      item.append(swatch, text);
      chartLegendEl.appendChild(item);
    });

    if (typeof window.Chart !== "undefined") {
      if (chartInstance) {
        chartInstance.destroy();
      }
      const isDark =
        document.documentElement.getAttribute("data-theme") === "dark";
      chartInstance = new window.Chart(chartCanvas, {
        type: "pie",
        data: {
          labels,
          datasets: [
            {
              data,
              backgroundColor: colors,
              borderColor: isDark ? "#1e293b" : "#ffffff",
              borderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => `${ctx.label}: ${formatCurrency(ctx.parsed)}`,
              },
            },
          },
        },
      });
    } else {
      drawFallbackPieChart(chartCanvas, data, colors);
    }
  }

  function drawFallbackPieChart(canvas, data, colors) {
    const size = 240;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, size, size);

    const total = data.reduce((sum, val) => sum + val, 0);
    if (total <= 0) return;

    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 8;
    let startAngle = -Math.PI / 2;

    data.forEach((value, idx) => {
      const sliceAngle = (value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = colors[idx];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle =
        document.documentElement.getAttribute("data-theme") === "dark"
          ? "#1e293b"
          : "#ffffff";
      ctx.stroke();
      startAngle += sliceAngle;
    });
  }

  // Monthly Summary View (Challenge: Monthly Summary)
  function renderMonthlySummary() {
    const selectedMonth = monthFilterInput.value || getTodayISO().slice(0, 7);
    const filtered = transactions.filter(
      (tx) => tx.date && tx.date.startsWith(selectedMonth)
    );

    const total = filtered.reduce((sum, tx) => sum + tx.amount, 0);
    monthlyTotalEl.textContent = formatCurrency(total);
    monthlyCountEl.textContent = String(filtered.length);

    const totals = getCategoryTotals(filtered);
    const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);

    monthlyTopCatEl.textContent = entries.length > 0 ? entries[0][0] : "—";
    monthlyBreakdownEl.innerHTML = "";

    if (entries.length === 0) {
      const p = document.createElement("p");
      p.className = "empty-state";
      p.textContent = "No transactions recorded for this month.";
      monthlyBreakdownEl.appendChild(p);
      return;
    }

    entries.forEach(([category, amount]) => {
      const pct = total > 0 ? Math.round((amount / total) * 100) : 0;

      const row = document.createElement("div");
      row.className = "breakdown-row";

      const label = document.createElement("span");
      label.textContent = `${category} (${pct}%)`;

      const track = document.createElement("div");
      track.className = "breakdown-bar-track";

      const fill = document.createElement("div");
      fill.className = "breakdown-bar-fill";
      fill.style.width = `${pct}%`;
      fill.style.backgroundColor = getCategoryColor(category);

      track.appendChild(fill);

      const amt = document.createElement("span");
      amt.className = "breakdown-amount";
      amt.textContent = formatCurrency(amount);

      row.append(label, track, amt);
      monthlyBreakdownEl.appendChild(row);
    });
  }

  function renderAll() {
    renderBalance();
    renderTransactions();
    renderChart();
    renderMonthlySummary();
  }

  // Initialize
  function init() {
    const savedTheme = loadFromStorage(STORAGE_KEYS.THEME, "light");
    applyTheme(savedTheme);

    itemDateInput.value = getTodayISO();
    monthFilterInput.value = getTodayISO().slice(0, 7);

    renderCategories();
    renderAll();
  }

  init();
})();
