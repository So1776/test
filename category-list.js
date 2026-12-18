const entryList = document.querySelector("#entry-list");
const addEntryButton = document.querySelector("#add-entry");
const entryDialog = document.querySelector("#entry-dialog");
const entryForm = document.querySelector("#entry-form");
const entryName = document.querySelector("#entry-name");
const entryDescription = document.querySelector("#entry-description");
const cancelEntryButton = document.querySelector("#cancel-entry");
const listStatus = document.querySelector("#category-entry-list-status");
const categoryPage = document.querySelector("[data-category-id]");
const storageKey = "fah-archive-category-items";
const params = new URLSearchParams(window.location.search);
let categoryId = categoryPage.dataset.categoryId;
let categoryName = categoryPage.dataset.categoryName;
let categoryHref = categoryPage.dataset.categoryHref || `${window.location.pathname}`;

if (categoryPage.dataset.customCategory === "true") {
  const customCategoryId = params.get("id");
  try {
    const categories = JSON.parse(localStorage.getItem("fah-archive-categories") || "[]");
    const category = Array.isArray(categories)
      ? categories.find((entry) => entry.id === customCategoryId)
      : null;
    if (category) {
      categoryId = `custom:${category.id}`;
      categoryName = category.name;
      categoryHref = `Category.html?id=${encodeURIComponent(category.id)}`;
      document.querySelector("#page-title").textContent = category.name;
      document.querySelector("#category-description").textContent =
        `${category.name} in the FAH universe.`;
      document.title = `FAH ${category.name}`;
    } else {
      categoryId = null;
      document.querySelector("#page-title").textContent = "Category not found";
      document.querySelector("#category-description").textContent =
        "This category may have been removed.";
    }
  } catch {
    categoryId = null;
    document.querySelector("#page-title").textContent = "Category unavailable";
    document.querySelector("#category-description").textContent =
      "The saved category could not be loaded.";
  }
}

function getCategoryItems() {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
  return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
}

function saveCategoryItems(items) {
  localStorage.setItem(storageKey, JSON.stringify(items));
}

function getEntries() {
  const items = getCategoryItems();
  return Array.isArray(items[categoryId]) ? items[categoryId] : [];
}

function renderEntries() {
  entryList.replaceChildren();
  listStatus.textContent = "";

  getEntries().forEach((entry) => {
    const item = document.createElement("div");
    item.className = "category-entry-item";

    const link = document.createElement("a");
    const entryParams = new URLSearchParams({
      categoryId,
      categoryName,
      categoryHref,
      entryId: entry.id
    });
    link.href = `CategoryEntry.html?${entryParams}`;
    link.textContent = entry.name;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-entry";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", `Remove ${entry.name}`);
    removeButton.addEventListener("click", () => {
      try {
        const items = getCategoryItems();
        items[categoryId] = (Array.isArray(items[categoryId]) ? items[categoryId] : [])
          .filter((savedEntry) => savedEntry.id !== entry.id);
        saveCategoryItems(items);
        renderEntries();
      } catch {
        listStatus.textContent = "This page could not be removed from this browser.";
      }
    });

    item.append(link, removeButton);
    entryList.append(item);
  });
}

addEntryButton.disabled = !categoryId;
addEntryButton.addEventListener("click", () => {
  entryForm.reset();
  entryDialog.showModal();
  entryName.focus();
});

cancelEntryButton.addEventListener("click", () => entryDialog.close());
entryName.addEventListener("input", () => entryName.setCustomValidity(""));

entryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = entryName.value.trim();
  if (!name) {
    entryName.setCustomValidity("Enter a page title.");
    entryForm.reportValidity();
    return;
  }
  entryName.setCustomValidity("");

  try {
    const items = getCategoryItems();
    const entries = Array.isArray(items[categoryId]) ? items[categoryId] : [];
    entries.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      description: entryDescription.value.trim()
    });
    items[categoryId] = entries;
    saveCategoryItems(items);
    renderEntries();
    entryDialog.close();
  } catch {
    listStatus.textContent = "This page could not be saved in this browser.";
  }
});

try {
  if (categoryId) renderEntries();
} catch {
  listStatus.textContent = "Pages in this category could not be loaded.";
}
