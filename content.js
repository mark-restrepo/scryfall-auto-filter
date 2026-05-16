const browser = globalThis.browser ?? globalThis.chrome;
const STORAGE_KEY = "safFilters";
const ENABLED_KEY = "safEnabled";

// Selectors for every search input we instrument
const SEARCH_SELECTORS = [
  "#header-search-field",
  ".homepage-form-field",
];

let activeFilters = [];
let extensionEnabled = true;

// Per-input cleanup functions, keyed by the ghost element's id
const ghostCleanups = new Map();

// --- Utilities ---

function filterAlreadyInQuery(query, filter) {
  return query.toLowerCase().includes(filter.toLowerCase());
}

function buildAppendedQuery(query, filters) {
  const toAdd = filters.filter(
    f => f.enabled && f.value.trim() && !filterAlreadyInQuery(query, f.value.trim())
  );
  if (toAdd.length === 0) return query;
  return query.trim() + " " + toAdd.map(f => f.value.trim()).join(" ");
}

function applyFilters(input) {
  if (!extensionEnabled || activeFilters.length === 0) return;
  const newQuery = buildAppendedQuery(input.value, activeFilters);
  if (newQuery !== input.value) {
    input.value = newQuery;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

// --- Ghost text overlay ---

function ghostIdFor(input) {
  return "saf-ghost-" + (input.id || input.className.split(" ")[0]);
}

function removeGhostFor(input) {
  const ghostId = ghostIdFor(input);
  const el = document.getElementById(ghostId);
  if (el) el.remove();
  const cleanup = ghostCleanups.get(ghostId);
  if (cleanup) { cleanup(); ghostCleanups.delete(ghostId); }
}

function removeAllGhosts() {
  document.querySelectorAll("[id^='saf-ghost-']").forEach(el => el.remove());
  ghostCleanups.forEach(fn => fn());
  ghostCleanups.clear();
}

function setupGhostForInput(input) {
  removeGhostFor(input);

  const pendingFilters = activeFilters.filter(f => f.enabled && f.value.trim());
  if (!extensionEnabled || pendingFilters.length === 0) return;

  const computed = window.getComputedStyle(input);
  const rect = input.getBoundingClientRect();
  const ghostId = ghostIdFor(input);

  const ghost = document.createElement("div");
  ghost.id = ghostId;
  ghost.className = "saf-ghost";
  ghost.style.top    = (rect.top + window.scrollY) + "px";
  ghost.style.left   = (rect.left + window.scrollX) + "px";
  ghost.style.width  = rect.width + "px";
  ghost.style.height = rect.height + "px";
  ghost.style.paddingTop    = computed.paddingTop;
  ghost.style.paddingRight  = computed.paddingRight;
  ghost.style.paddingBottom = computed.paddingBottom;
  ghost.style.paddingLeft   = computed.paddingLeft;
  ghost.style.font          = computed.font;
  ghost.style.letterSpacing = computed.letterSpacing;

  const scroller = document.createElement("div");
  scroller.className = "saf-ghost-scroller";

  const mirror = document.createElement("span");
  mirror.className = "saf-ghost-mirror";
  mirror.style.color = computed.color;

  const ghostSpan = document.createElement("span");
  ghostSpan.className = "saf-ghost-text";
  ghostSpan.style.color = computed.color;

  scroller.appendChild(mirror);
  scroller.appendChild(ghostSpan);
  ghost.appendChild(scroller);
  document.body.appendChild(ghost);

  const prevColor = input.style.color;
  const prevCaret = input.style.caretColor;
  input.style.color = "transparent";
  input.style.caretColor = computed.color;

  function sync() {
    const query = input.value;
    mirror.textContent = query;
    const toShow = pendingFilters
      .filter(f => !filterAlreadyInQuery(query, f.value.trim()))
      .map(f => f.value.trim());
    ghostSpan.textContent = toShow.length ? " " + toShow.join(" ") : "";
    scroller.style.transform = `translateX(-${input.scrollLeft}px)`;
  }

  function reposition() {
    const r = input.getBoundingClientRect();
    ghost.style.top    = (r.top + window.scrollY) + "px";
    ghost.style.left   = (r.left + window.scrollX) + "px";
    ghost.style.width  = r.width + "px";
    ghost.style.height = r.height + "px";
  }

  input.addEventListener("input", sync);
  input.addEventListener("scroll", sync);
  window.addEventListener("resize", reposition);
  sync();

  ghostCleanups.set(ghostId, () => {
    input.style.color = prevColor;
    input.style.caretColor = prevCaret;
    input.removeEventListener("input", sync);
    input.removeEventListener("scroll", sync);
    window.removeEventListener("resize", reposition);
  });
}

function setupAllGhosts() {
  removeAllGhosts();
  SEARCH_SELECTORS.forEach(selector => {
    const input = document.querySelector(selector);
    if (input) setupGhostForInput(input);
  });
}

// --- Event interception ---

function attachListenersForInput(input) {
  const form = input.closest("form");
  if (form) {
    form.addEventListener("submit", () => applyFilters(input), { capture: true });
  }
  // Scryfall's JS handles Enter on the input directly; form submit fires after
  input.addEventListener("keydown", e => {
    if (e.key === "Enter") applyFilters(input);
  }, { capture: true });
}

function attachAllListeners() {
  SEARCH_SELECTORS.forEach(selector => {
    const input = document.querySelector(selector);
    if (input) attachListenersForInput(input);
  });
}

// --- Init ---

function loadAndRun(data) {
  activeFilters = data[STORAGE_KEY] ?? [];
  extensionEnabled = data[ENABLED_KEY] ?? true;
  attachAllListeners();
  setupAllGhosts();
}

function init() {
  browser.storage.local.get({ [STORAGE_KEY]: [], [ENABLED_KEY]: true })
    .then(loadAndRun)
    .catch(err => console.error("[SAF] storage error:", err));
}

browser.storage.onChanged.addListener(changes => {
  if (changes[STORAGE_KEY]) activeFilters = changes[STORAGE_KEY].newValue;
  if (changes[ENABLED_KEY]) extensionEnabled = changes[ENABLED_KEY].newValue;
  setupAllGhosts();
});

init();
