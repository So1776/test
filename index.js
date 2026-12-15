    const categoryNav = document.querySelector("#category-nav");
    const addCategoryButton = document.querySelector("#add-category");
    const categoryDialog = document.querySelector("#category-dialog");
    const categoryForm = document.querySelector("#category-form");
    const categoryName = document.querySelector("#category-name");
    const cancelCategory = document.querySelector("#cancel-category");
    const storageKey = "fah-archive-categories";

    function getCustomCategories() {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
        return Array.isArray(saved) ? saved : [];
      } catch {
        return [];
      }
    }

    function saveCustomCategories(categories) {
      localStorage.setItem(storageKey, JSON.stringify(categories));
    }

    function renderCustomCategories() {
      categoryNav.querySelectorAll(".category-item").forEach((item) => item.remove());

      getCustomCategories().forEach((category) => {
        const item = document.createElement("div");
        item.className = "category-item";

        const link = document.createElement("a");
        link.href = `Category.html?id=${encodeURIComponent(category.id)}`;
        link.textContent = category.name;

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-category";
        removeButton.textContent = "×";
        removeButton.setAttribute("aria-label", `Remove ${category.name}`);
        removeButton.addEventListener("click", () => {
          const categories = getCustomCategories().filter((entry) => entry.id !== category.id);
          saveCustomCategories(categories);
          renderCustomCategories();
        });

        item.append(link, removeButton);
        categoryNav.insertBefore(item, addCategoryButton);
      });
    }

    addCategoryButton.addEventListener("click", () => {
      categoryForm.reset();
      categoryDialog.showModal();
      categoryName.focus();
    });

    cancelCategory.addEventListener("click", () => categoryDialog.close());

    categoryName.addEventListener("input", () => categoryName.setCustomValidity(""));

    categoryForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const name = categoryName.value.trim();
      if (!name) {
        categoryName.setCustomValidity("Enter a category name.");
        categoryForm.reportValidity();
        return;
      }
      categoryName.setCustomValidity("");

      const categories = getCustomCategories();
      categories.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name
      });
      saveCustomCategories(categories);
      renderCustomCategories();
      categoryDialog.close();
    });

    renderCustomCategories();