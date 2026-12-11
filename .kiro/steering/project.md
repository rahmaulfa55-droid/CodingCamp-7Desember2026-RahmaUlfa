# Project: Expense & Budget Visualizer

## Purpose
A browser-based single-page application for tracking daily expenses, visualising spending by category, and reviewing monthly summaries. All data is stored client-side — no backend, no build step, no framework.

## Tech Stack & Hard Constraints
| Concern | Constraint |
|---|---|
| Markup | HTML5 — single file: `index.html` |
| Styles | Vanilla CSS — single file: `css/style.css` |
| Logic | Vanilla JS (ES2020+, IIFE strict-mode) — single file: `js/app.js` |
| Persistence | Browser `localStorage` only |
| Frameworks | **None** — no React, Vue, Svelte, Angular, etc. |
| CSS processors | **None** — no Sass, PostCSS, Tailwind, etc. |
| Bundlers | **None** — files served as-is |
| External scripts | Chart.js CDN only (`chart.js@4.4.1`) |

## File Structure (fixed — do not add files)
```
expense-budget-visualizer/
├── index.html
├── css/
│   └── style.css   ← only CSS file
├── js/
│   └── app.js      ← only JS file
└── README.md
```

## localStorage Keys
| Key | Content |
|---|---|
| `ebv_transactions_v1` | JSON array of transaction objects |
| `ebv_categories_v1` | JSON array of category name strings |
| `ebv_theme_v1` | `"light"` or `"dark"` |

## Code Conventions
- All JS in a single IIFE: `(() => { "use strict"; ... })();`
- DOM queries once at the top, stored in `const`.
- State in three `let` vars: `transactions`, `categories`, `chartInstance`.
- Every mutation ends with `renderAll()`.
- Currency always via `formatCurrency(value)`.
- Dates always `YYYY-MM-DD` ISO strings.
- IDs: `${Date.now()}-${Math.random().toString(36).slice(2,7)}`.
- All colours via CSS custom properties — no inline hex except `CHART_PALETTE`.

## Theme System
- Theme attribute lives on `<html data-theme="light|dark">`.
- Colours defined in `:root`, overridden in `[data-theme="dark"]`.
- Chart re-renders after every theme toggle.

## Accessibility
- Every interactive element has `aria-label` or a visible label.
- Errors use `role="alert"` + `aria-live="polite"`.
- Chart canvas has `aria-label`; text legend renders below for screen readers.
- Screen-reader-only text uses `.sr-only`.
