# File & Folder Rules

One CSS file. One JS file. Period.

- `css/style.css` — all styles, all themes, all responsive breakpoints
- `js/app.js` — all logic, all event listeners, all rendering
- `index.html` — single HTML entry point; loads both files

**Never create:**
- Additional `.css` or `.js` files
- Any `node_modules`, `package.json`, or build config
- Any framework or library files (local copies of React, Vue, etc.)
- Inline `<style>` blocks or `<script>` blocks in `index.html` (the two existing `<link>` and `<script>` tags are the only allowed ones)
