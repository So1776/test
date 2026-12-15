    const organizationList = document.querySelector("#organization-list");
    const addOrganizationButton = document.querySelector("#add-organization");
    const organizationDialog = document.querySelector("#organization-dialog");
    const organizationForm = document.querySelector("#organization-form");
    const organizationName = document.querySelector("#organization-name");
    const organizationDescription = document.querySelector("#organization-description");
    const cancelOrganization = document.querySelector("#cancel-organization");
    const storageKey = "fah-archive-organizations";

    function getOrganizations() {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
        return Array.isArray(saved) ? saved : [];
      } catch {
        return [];
      }
    }

    function saveOrganizations(organizations) {
      localStorage.setItem(storageKey, JSON.stringify(organizations));
    }

    function renderOrganizations() {
      organizationList.replaceChildren();

      getOrganizations().forEach((organization) => {
        const item = document.createElement("div");
        item.className = "organization-item";

        const link = document.createElement("a");
        link.href = `Organization.html?id=${encodeURIComponent(organization.id)}`;
        link.textContent = organization.name;

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-organization";
        removeButton.textContent = "×";
        removeButton.setAttribute("aria-label", `Remove ${organization.name}`);
        removeButton.addEventListener("click", () => {
          const organizations = getOrganizations().filter((entry) => entry.id !== organization.id);
          saveOrganizations(organizations);
          renderOrganizations();
        });

        item.append(link, removeButton);
        organizationList.append(item);
      });
    }

    addOrganizationButton.addEventListener("click", () => {
      organizationForm.reset();
      organizationDialog.showModal();
      organizationName.focus();
    });

    cancelOrganization.addEventListener("click", () => organizationDialog.close());

    organizationName.addEventListener("input", () => organizationName.setCustomValidity(""));

    organizationForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const name = organizationName.value.trim();
      if (!name) {
        organizationName.setCustomValidity("Enter an organization name.");
        organizationForm.reportValidity();
        return;
      }
      organizationName.setCustomValidity("");

      const organizations = getOrganizations();
      organizations.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name,
        description: organizationDescription.value.trim()
      });
      saveOrganizations(organizations);
      renderOrganizations();
      organizationDialog.close();
    });

    renderOrganizations();