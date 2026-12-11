# Spec: Expense & Budget Visualizer

## Overview
Single-page expense tracker. No server. No build. Pure HTML + CSS + JS.

## Features

### 1 — Total Balance
- Sums all transaction amounts.
- Updates after every add or delete.
- Displayed in `.balance-amount` via `formatCurrency`.

### 2 — Add Transaction Form
Fields: Item Name (text), Amount (number, min 0.01), Date (date, defaults to today), Category (select).

Validation rules:
- Name must be non-empty after trim.
- Amount must be a number > 0.
- Category must be a non-empty string present in `categories`.
- Date defaults to `getTodayISO()` when blank.
- Error shown in `#form-error` (`role="alert"`).

On success: push to `transactions`, save to localStorage, reset form, call `renderAll()`.

### 3 — Custom Categories
- Toggle `#custom-cat-box` with `#toggle-custom-cat` button.
- Validate: non-empty, not a duplicate (case-insensitive).
- Push to `categories`, save, re-render `<select>`, select the new category.

### 4 — Transaction List
- Rendered as `<ul id="transaction-list">` of `<li class="transaction-item">`.
- Shows: name, amount, category badge, date, delete button.
- Sorted by `#sort-select` (newest / amount-desc / amount-asc / category-asc).
- Empty state: `#empty-list-msg` shown when list is empty.
- Delete: removes by `id`, saves, calls `renderAll()`.

### 5 — Spending Pie Chart
- Uses Chart.js when available; falls back to `drawFallbackPieChart` (Canvas 2D API).
- Data: `getCategoryTotals(transactions)` — sum per category.
- Colours: `CHART_PALETTE` indexed by category position.
- Custom text legend in `#chart-legend` (Chart.js built-in legend disabled).
- Empty state: `#empty-chart-msg` shown when no data.
- Re-rendered on theme toggle.

### 6 — Monthly Summary
- Filtered by `#month-filter` (type=month, defaults to current month).
- Shows: monthly total, transaction count, top category.
- Category breakdown: label, percentage bar, amount per row.
- Empty state paragraph when no transactions in selected month.

### 7 — Dark / Light Theme
- Toggle button `#theme-toggle` in header.
- Persisted to `ebv_theme_v1` in localStorage.
- Applied via `data-theme` attribute on `<html>`.
- Chart re-renders on toggle to update border colours.

## Data Model

### Transaction object
```json
{
  "id": "1718000000000-ab3f1",
  "name": "Coffee",
  "amount": 4.50,
  "category": "Food",
  "date": "2024-06-10",
  "createdAt": 1718000000000
}
```

### Storage schema
```
localStorage["ebv_transactions_v1"] = JSON.stringify(Transaction[])
localStorage["ebv_categories_v1"]   = JSON.stringify(string[])
localStorage["ebv_theme_v1"]        = "light" | "dark"
```

## Render Flow
```
state mutation
  └─► saveToStorage()
        └─► renderAll()
              ├─► renderBalance()
              ├─► renderTransactions()
              ├─► renderChart()
              └─► renderMonthlySummary()
```

## Out of Scope
- No budget limits or alerts
- No income vs expense split
- No data export or import
- No multi-currency
- No user accounts or sync
