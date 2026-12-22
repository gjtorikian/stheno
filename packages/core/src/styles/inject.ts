/**
 * CSS-in-JS injection for Stheno styles.
 * This module auto-injects the highlight CSS into the document head
 * when the library is imported.
 */

const STYLE_ID = "stheno-styles";

const sthenoStyles = `/* Stheno Syntax Highlighting CSS Variables
 * Light theme (default) and dark theme with CSS custom properties
 */

/* ============================================
   Light Theme (Default)
   ============================================ */
:root {
  /* Keywords and operators */
  --stheno-keyword-color: #d73a49;
  --stheno-operator-color: #d73a49;

  /* Names and identifiers */
  --stheno-name-color: #e36209;
  --stheno-property-color: #005cc5;
  --stheno-function-color: #005cc5;
  --stheno-definition-color: #e36209;
  --stheno-class-color: #6f42c1;
  --stheno-type-color: #005cc5;

  /* Literals */
  --stheno-string-color: #032f62;
  --stheno-number-color: #005cc5;
  --stheno-constant-color: #005cc5;
  --stheno-atom-color: #e36209;

  /* URLs and links */
  --stheno-url-color: #032f62;
  --stheno-link-color: #005cc5;

  /* Comments and meta */
  --stheno-comment-color: #6a737d;
  --stheno-meta-color: #6a737d;

  /* Headings */
  --stheno-heading-color: #005cc5;

  /* Invalid */
  --stheno-invalid-color: #cb2431;

  /* Frontmatter */
  --stheno-frontmatter-color: #6a737d;
  --stheno-frontmatter-bg: #fdf6e3a0;
  --stheno-frontmatter-border: #e8dfc8;

  /* Liquid */
  --stheno-liquid-color: #005cc5;

  /* Lists */
  --stheno-list-bullet-color: #6a737d;
  --stheno-blockquote-border-color: #dfe2e5;
  --stheno-blockquote-text-color: #6a737d;

  /* Fenced Code Blocks */
  --stheno-code-block-bg: #818b981f;
  --stheno-code-block-border: #e1e4e8;
}

/* ============================================
   Dark Theme
   ============================================ */
.stheno-dark {
  /* Keywords and operators */
  --stheno-keyword-color: #d61fda;
  --stheno-operator-color: #d61fda;

  /* Names and identifiers */
  --stheno-name-color: #fb923c;
  --stheno-property-color: #ba17ba;
  --stheno-function-color: #ba17ba;
  --stheno-definition-color: #fb923c;
  --stheno-class-color: #ee3ff6;
  --stheno-type-color: #ee3ff6;

  /* Literals */
  --stheno-string-color: #f874fe;
  --stheno-number-color: #f874fe;
  --stheno-constant-color: #f874fe;
  --stheno-atom-color: #fb923c;

  /* URLs and links */
  --stheno-url-color: #771f7b;
  --stheno-link-color: #ee3ff6;

  /* Comments and meta */
  --stheno-comment-color: #94a3b8;
  --stheno-meta-color: #94a3b8;

  /* Headings */
  --stheno-heading-color: #ee3ff6;

  /* Invalid */
  --stheno-invalid-color: #ef4444;

  /* Frontmatter */
  --stheno-frontmatter-color: #94a3b8;
  --stheno-frontmatter-bg: #2d2a24a0;
  --stheno-frontmatter-border: #4a463a;

  /* Liquid */
  --stheno-liquid-color: #ee3ff6;

  /* Lists */
  --stheno-list-bullet-color: #8b949e;
  --stheno-blockquote-border-color: #30363d;
  --stheno-blockquote-text-color: #8b949e;

  /* Fenced Code Blocks */
  --stheno-code-block-bg: #6969691a;
  --stheno-code-block-border: #30363d;
}

/* ============================================
   Class Definitions
   ============================================ */

/* Keywords and operators */
.stheno-keyword {
  color: var(--stheno-keyword-color);
}

.stheno-operator {
  color: var(--stheno-operator-color);
}

/* Names and identifiers */
.stheno-name {
  color: var(--stheno-name-color);
}

.stheno-property {
  color: var(--stheno-property-color);
}

.stheno-function {
  color: var(--stheno-function-color);
}

.stheno-definition {
  color: var(--stheno-definition-color);
}

.stheno-class {
  color: var(--stheno-class-color);
}

.stheno-type {
  color: var(--stheno-type-color);
}

/* Literals */
.stheno-string {
  color: var(--stheno-string-color);
}

.stheno-number {
  color: var(--stheno-number-color);
}

.stheno-constant {
  color: var(--stheno-constant-color);
}

.stheno-atom {
  color: var(--stheno-atom-color);
}

/* URLs and links */
.stheno-link:not(.stheno-url):not(.stheno-meta) {
  color: var(--stheno-link-color);
  text-decoration: underline;
}

.stheno-link.stheno-url {
  color: var(--stheno-url-color);
}

/* When both link and meta are present (brackets), use meta styling only */
.stheno-link.stheno-meta {
  color: var(--stheno-meta-color);
  text-decoration: none;
}

/* Comments and meta */
.stheno-comment {
  color: var(--stheno-comment-color);
}

.stheno-meta {
  color: var(--stheno-meta-color);
}

/* Inline previews */
.stheno-preview {
  color: var(--stheno-link-color);
  background: var(--stheno-code-block-bg);
  border-radius: 3px;
  cursor: text;
}

/* Inline code styling */
.stheno-code {
  background-color: var(--stheno-code-block-bg);
  border-radius: 3px;
  padding: 0.2em 0;
}

/* Text formatting */
.stheno-strong {
  font-weight: 900;
}

.stheno-emphasis {
  font-style: italic;
}

.stheno-strikethrough {
  text-decoration: line-through;
}

/* When both heading level and meta are present (the # in headings),
   meta styling takes precedence for syntax characters */
.stheno-h1,
.stheno-h2,
.stheno-h3,
.stheno-h4,
.stheno-h5,
.stheno-h6 {
  font-weight: bold;
}

/* Invalid */
.stheno-invalid {
  color: var(--stheno-invalid-color);
}

/* Frontmatter */
.stheno-frontmatter-start,
.stheno-frontmatter-end {
  color: var(--stheno-frontmatter-color);
}

.stheno-frontmatter-content {
  color: var(--stheno-frontmatter-color);
}

/* Liquid */
.stheno-liquid-output {
  color: var(--stheno-liquid-color);
}

.stheno-liquid-brace {
  color: var(--stheno-liquid-color);
}

/* ============================================
   List Styling
   ============================================ */

/* Line-level list classes */
.stheno-line-ul,
.stheno-line-ol {
  /* Base list line styling */
}

/* List item nesting depth */
.stheno-line-li-1 {
  padding-left: 0;
}

.stheno-line-li-2 {
  padding-left: 2ch;
}

.stheno-line-li-3 {
  padding-left: 4ch;
}

.stheno-line-li-4 {
  padding-left: 6ch;
}

.stheno-line-li-5 {
  padding-left: 8ch;
}

/* List bullet styling */
.stheno-list-bullet {
  color: var(--stheno-list-bullet-color);
  user-select: none;
}

/* Task list styling */
.stheno-line-task {
  /* Task line styling */
}

.stheno-task-marker {
  color: var(--stheno-list-bullet-color);
  user-select: none;
}

.stheno-task-checked {
  text-decoration: line-through;
  opacity: 0.7;
}

/* Blockquote styling */
.stheno-line-blockquote {
  border-left: 3px solid var(--stheno-blockquote-border-color);
  padding-left: 1em;
  color: var(--stheno-blockquote-text-color);
}

/* Horizontal rule styling */
.stheno-hr {
  color: var(--stheno-meta-color);
  font-weight: 900;
}

.stheno-h1 {
  font-size: 2em;
}

.stheno-h2 {
  font-size: 1.5em;
}

.stheno-h3 {
  font-size: 1.25em;
}

.stheno-h4,
.stheno-h5,
.stheno-h6 {
  font-size: 1em;
}

/* The heading decoration and the highlight style each add a span with the same
   class. Reset the inner span so that the em value applies one time only. */
.stheno-h1 .stheno-h1,
.stheno-h2 .stheno-h2,
.stheno-h3 .stheno-h3 {
  font-size: 1em;
}

/* ============================================
   Fenced Code Block Styling
   ============================================ */

/* Line-level styling for fenced code blocks */
.stheno-fenced-code-line {
  background-color: var(--stheno-code-block-bg);
  border-left: 3px solid var(--stheno-code-block-border);
  padding-left: 1em;
  position: relative;
}

.stheno-fenced-code-first {
  border-top-left-radius: 6px;
  border-top-right-radius: 6px;
  padding-top: 0.5em;
}

.stheno-fenced-code-last {
  border-bottom-left-radius: 6px;
  border-bottom-right-radius: 6px;
  padding-bottom: 0.5em;
}

/* ============================================
   Frontmatter Block Styling
   ============================================ */

/* Line-level styling for frontmatter blocks */
.stheno-frontmatter-line {
  background-color: var(--stheno-frontmatter-bg);
  border-left: 3px solid var(--stheno-frontmatter-border);
  padding-left: 1em;
  position: relative;
}

.stheno-frontmatter-first {
  border-top-left-radius: 6px;
  border-top-right-radius: 6px;
  padding-top: 0.5em;
}

.stheno-frontmatter-last {
  border-bottom-left-radius: 6px;
  border-bottom-right-radius: 6px;
  padding-bottom: 0.5em;
}
`;

/**
 * Injects Stheno styles into the document head.
 * Called automatically on import, but can be called manually if needed.
 */
export function injectStyles(): void {
  // Skip if not in browser environment
  if (typeof document === "undefined") return;

  // Skip if already injected
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = sthenoStyles;
  document.head.appendChild(style);
}

/**
 * Removes Stheno styles from the document head.
 * Useful for cleanup in SPA environments.
 */
export function removeStyles(): void {
  if (typeof document === "undefined") return;

  const existing = document.getElementById(STYLE_ID);
  if (existing) {
    existing.remove();
  }
}

/**
 * Returns the raw CSS string for manual usage.
 * Useful if you want to include styles in your own build process.
 */
export function getStyles(): string {
  return sthenoStyles;
}

// Auto-inject styles on import
injectStyles();
