const browser = globalThis.browser ?? globalThis.chrome;
const STORAGE_KEY = "safFilters";
const ENABLED_KEY = "safEnabled";

let filters = [];

const filterList = document.getElementById("filter-list");
const globalToggle = document.getElementById("global-toggle");
const addForm = document.getElementById("add-filter-form");
const newFilterInput = document.getElementById("new-filter-input");

function saveFilters() {
  browser.storage.local.set({ [STORAGE_KEY]: filters });
}

function renderFilters() {
  filterList.innerHTML = "";

  filters.forEach((filter, index) => {
    const li = document.createElement("li");
    li.className = "filter-item" + (filter.enabled ? "" : " disabled");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = filter.enabled;
    checkbox.setAttribute("aria-label", `Enable filter: ${filter.value}`);
    checkbox.addEventListener("change", () => {
      filters[index].enabled = checkbox.checked;
      li.className = "filter-item" + (checkbox.checked ? "" : " disabled");
      saveFilters();
    });

    const label = document.createElement("span");
    label.className = "filter-value";
    label.textContent = filter.value;
    label.title = filter.value;

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "×";
    deleteBtn.setAttribute("aria-label", `Remove filter: ${filter.value}`);
    deleteBtn.addEventListener("click", () => {
      filters.splice(index, 1);
      saveFilters();
      renderFilters();
    });

    li.appendChild(checkbox);
    li.appendChild(label);
    li.appendChild(deleteBtn);
    filterList.appendChild(li);
  });
}

globalToggle.addEventListener("change", () => {
  browser.storage.local.set({ [ENABLED_KEY]: globalToggle.checked });
});

addForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const value = newFilterInput.value.trim();
  if (!value) return;

  const duplicate = filters.some(f => f.value.toLowerCase() === value.toLowerCase());
  if (duplicate) {
    newFilterInput.setCustomValidity("Filter already exists");
    newFilterInput.reportValidity();
    return;
  }

  newFilterInput.setCustomValidity("");
  filters.push({ value, enabled: true });
  saveFilters();
  renderFilters();
  newFilterInput.value = "";
  newFilterInput.focus();
});

newFilterInput.addEventListener("input", () => {
  newFilterInput.setCustomValidity("");
});

browser.storage.local.get({ [STORAGE_KEY]: [], [ENABLED_KEY]: true })
  .then(data => {
    filters = data[STORAGE_KEY];
    globalToggle.checked = data[ENABLED_KEY];
    renderFilters();
  })
  .catch(err => console.error("[SAF popup] storage error:", err));
