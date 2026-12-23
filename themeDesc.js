// # UI Theme & Design System (`CLAUDE.md`)

// ## 1. Aesthetic Direction
// **Classic High-Density Light-Mode Enterprise ERP / POS**
// - Utility-first, spreadsheet-style, keyboard-driven interface optimized for rapid data entry and long office/shop hours under bright lighting.
// - High information density over decorative whitespace: show critical line-item details, totals, status, and shortcuts on a single screen without unnecessary scrolling or animations.
// - Crisp 1px borders, sharp minimal radii (`2px`–`4px`), zero heavy drop shadows or glassmorphism.

// ## 2. Color Palette (CSS Variables / Tailwind Tokens)
// ```css
// :root {
//   /* Primary Brand / Structural Blue */
//   --color-primary: #2b6cb0;        /* Table headers, primary actions, active tabs, Net Amount highlight */
//   --color-primary-dark: #1e4e8c;   /* Hover states, top window/app bar */
//   --color-primary-soft: #dbeafe;   /* Footer totals bar, subtle selected states */

//   /* Surfaces & Borders */
//   --color-bg-app: #e9eef5;         /* Outer workspace canvas / panel background */
//   --color-bg-surface: #ffffff;     /* Main data grid, cards, inputs */
//   --color-bg-sidebar: #f1f5f9;     /* Right-hand summary / totals sidebar */
//   --color-border-strong: #7f9db9;  /* Outer table frame, primary section dividers */
//   --color-border-subtle: #cbd5e1;  /* Inner grid cells, input borders */

//   /* Typography */
//   --color-text-primary: #0f172a;   /* Main cell text, values, headings */
//   --color-text-secondary: #475569; /* Sub-labels (e.g., Rack/Batch metadata), form labels */
//   --color-text-on-primary: #ffffff;

//   /* Semantic & Highlight Accents */
//   --color-row-active: #f9d8e2;     /* Active / currently editing / empty entry row highlight */
//   --color-accent-warning: #f59e0b; /* Section badges (e.g., "Sales Bill"), secondary "Add" buttons */
//   --color-accent-danger: #dc2626;  /* Help/Alert/Close/Destructive actions */
//   --color-accent-success: #15803d; /* Profit amount, positive margins, saved states */
// }