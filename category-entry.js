const entryTitle = document.querySelector("#entry-title");
const entryContent = document.querySelector("#entry-content");
const editPageButton = document.querySelector("#edit-page");
const pageEditor = document.querySelector("#page-editor");
const pageText = document.querySelector("#page-text");
const formattingToolbar = document.querySelector(".formatting-toolbar");
const insertLinkButton = document.querySelector("#insert-link");
const textColorInput = document.querySelector("#text-color");
const cancelEditButton = document.querySelector("#cancel-edit");
const editorStatus = document.querySelector("#editor-status");
const backLink = document.querySelector("#back-to-category");
const params = new URLSearchParams(window.location.search);
const categoryId = params.get("categoryId");
const entryId = params.get("entryId");
const storageKey = "fah-archive-category-items";
const alignmentCommands = new Set([
  "justifyLeft", "justifyCenter", "justifyRight", "justifyFull"
]);
let savedSelection = null;
let itemsByCategory = {};
let entries = [];
let entry;

function safeLink(url) {
  const value = url.trim();
  if (!value) return null;
  try {
    const parsedUrl = new URL(value, document.baseURI);
    return ["http:", "https:", "mailto:"].includes(parsedUrl.protocol) ? value : null;
  } catch {
    return null;
  }
}

function safeTextColor(color) {
  if (/^#[\da-f]{6}$/i.test(color)) return color;
  const rgb = color.match(/^rgb\(\s*(\d{1,3}),\s*(\d{1,3}),\s*(\d{1,3})\s*\)$/i);
  if (!rgb) return null;
  const channels = rgb.slice(1).map(Number);
  if (channels.some((channel) => channel > 255)) return null;
  return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

function safeTextAlignment(alignment) {
  return ["left", "center", "right", "justify"].includes(alignment) ? alignment : null;
}

function sanitizeNode(node) {
  const allowedTags = new Set([
    "A", "B", "BLOCKQUOTE", "BR", "EM", "FONT", "H2", "H3", "I", "LI", "OL",
    "P", "SPAN", "STRONG", "U", "UL"
  ]);
  const alignableTags = new Set(["BLOCKQUOTE", "H2", "H3", "LI", "P"]);
  if (node.nodeType === Node.TEXT_NODE) {
    return document.createTextNode(node.textContent);
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return document.createDocumentFragment();
  }

  const tagName = node.tagName.toUpperCase();
  if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "SVG", "MATH"].includes(tagName)) {
    return document.createDocumentFragment();
  }
  const children = [...node.childNodes].map(sanitizeNode);
  if (!allowedTags.has(tagName)) {
    const fragment = document.createDocumentFragment();
    children.forEach((child) => fragment.append(child));
    return fragment;
  }

  const cleanNode = document.createElement(tagName === "FONT" ? "span" : tagName.toLowerCase());
  if (tagName === "SPAN" || tagName === "FONT") {
    const color = safeTextColor(
      tagName === "FONT" ? node.getAttribute("color") || "" : node.style.color
    );
    if (color) cleanNode.style.color = color;
  }
  if (alignableTags.has(tagName)) {
    const alignment = safeTextAlignment(node.style.textAlign);
    if (alignment) cleanNode.style.textAlign = alignment;
  }
  if (tagName === "A") {
    const href = safeLink(node.getAttribute("href") || "");
    if (href) {
      cleanNode.setAttribute("href", href);
      cleanNode.setAttribute("rel", "noopener noreferrer");
    }
  }
  children.forEach((child) => cleanNode.append(child));
  return cleanNode;
}

function sanitizeHtml(html) {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  const cleanContent = document.createElement("div");
  [...parsed.body.childNodes].map(sanitizeNode).forEach((node) => cleanContent.append(node));
  return cleanContent.innerHTML;
}

function renderEntryText() {
  if (typeof entry.contentHtml === "string") {
    entryContent.innerHTML = sanitizeHtml(entry.contentHtml);
  } else {
    entryContent.textContent = entry.description || "No text has been added to this page yet.";
  }
}

function hideEditor() {
  pageEditor.hidden = true;
  entryContent.hidden = false;
  editPageButton.hidden = false;
}

try {
  const categoryName = params.get("categoryName") || "category";
  const categoryHref = params.get("categoryHref") || "index.html";
  const parsedCategoryHref = new URL(categoryHref, window.location.href);
  if (parsedCategoryHref.origin === window.location.origin
    && parsedCategoryHref.pathname.endsWith(".html")) {
    backLink.href = `${parsedCategoryHref.pathname}${parsedCategoryHref.search}`;
  }
  document.title = `FAH ${categoryName}`;

  const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
  itemsByCategory = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  entries = Array.isArray(itemsByCategory[categoryId]) ? itemsByCategory[categoryId] : [];
  entry = entries.find((item) => item.id === entryId);
  if (entry) {
    entryTitle.textContent = entry.name;
    document.title = `FAH ${entry.name}`;
    renderEntryText();
    editPageButton.hidden = false;
  } else {
    entryTitle.textContent = "Page not found";
    entryContent.textContent = "This page may have been removed.";
  }
} catch {
  entryTitle.textContent = "Page unavailable";
  entryContent.textContent = "The saved page could not be loaded.";
}

editPageButton.addEventListener("click", () => {
  pageText.innerHTML = typeof entry.contentHtml === "string"
    ? sanitizeHtml(entry.contentHtml)
    : "";
  if (typeof entry.contentHtml !== "string" && entry.description) {
    pageText.textContent = entry.description;
  }
  entryContent.hidden = true;
  editPageButton.hidden = true;
  pageEditor.hidden = false;
  editorStatus.textContent = "";
  pageText.focus();
});

formattingToolbar.addEventListener("mousedown", (event) => {
  if (event.target.closest("button")) event.preventDefault();
});

textColorInput.addEventListener("pointerdown", () => {
  const selection = window.getSelection();
  if (selection && selection.rangeCount > 0 && pageText.contains(selection.anchorNode)) {
    savedSelection = selection.getRangeAt(0).cloneRange();
  }
});

textColorInput.addEventListener("input", () => {
  if (savedSelection) {
    pageText.focus();
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(savedSelection);
  }
  document.execCommand("foreColor", false, textColorInput.value);
  savedSelection = null;
});

formattingToolbar.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-command]");
  if (!button) return;
  pageText.focus();
  document.execCommand(button.dataset.command, false, button.dataset.value || null);
  if (alignmentCommands.has(button.dataset.command)) {
    formattingToolbar.querySelectorAll("[data-command^='justify']").forEach((alignmentButton) => {
      alignmentButton.setAttribute("aria-pressed", String(alignmentButton === button));
    });
  }
});

insertLinkButton.addEventListener("click", () => {
  const url = window.prompt("Enter a web address for the link:");
  if (url === null) return;
  const href = safeLink(url);
  if (!href) {
    editorStatus.textContent = "Enter a valid http, https, mailto, or relative link.";
    return;
  }
  pageText.focus();
  document.execCommand("createLink", false, href);
  editorStatus.textContent = "";
});

cancelEditButton.addEventListener("click", () => {
  hideEditor();
  editorStatus.textContent = "";
});

pageEditor.addEventListener("submit", (event) => {
  event.preventDefault();
  let savedItems;
  try {
    savedItems = JSON.parse(localStorage.getItem(storageKey) || "{}");
  } catch {
    editorStatus.textContent = "Your changes could not be saved in this browser.";
    return;
  }
  if (!savedItems || typeof savedItems !== "object" || Array.isArray(savedItems)) {
    editorStatus.textContent = "Your changes could not be saved in this browser.";
    return;
  }
  const savedEntries = Array.isArray(savedItems[categoryId]) ? savedItems[categoryId] : [];
  const entryIndex = savedEntries.findIndex((item) => item.id === entryId);
  if (entryIndex < 0) {
    editorStatus.textContent = "This page could not be found. Your changes were not saved.";
    return;
  }

  savedEntries[entryIndex].contentHtml = sanitizeHtml(pageText.innerHTML);
  savedItems[categoryId] = savedEntries;
  try {
    localStorage.setItem(storageKey, JSON.stringify(savedItems));
  } catch {
    editorStatus.textContent = "Your changes could not be saved in this browser.";
    return;
  }

  itemsByCategory = savedItems;
  entries = savedEntries;
  entry = entries[entryIndex];
  renderEntryText();
  hideEditor();
  editorStatus.textContent = "Changes saved.";
});
