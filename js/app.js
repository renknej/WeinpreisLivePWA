/**
 * WeinpreisLive PWA — UI controller.
 */

import {
  collectAvailableVarieties,
  COUNTRY_META,
  countryFlag,
  dealMatchesQuery,
  fetchLiveOffers,
  filterOffersByWineColor,
  formatDistance,
  isCheaperThan,
  matchOffers,
  NoOffersFoundError,
  normalizeQuery,
  normalizeWineColor,
  PRESET_LOCATIONS_BY_COUNTRY,
  SUPPORTED_COUNTRIES
} from "./wine-service.js";
import {
  DEFAULT_CITY,
  DEFAULT_COUNTRY,
  DEFAULT_LATITUDE,
  DEFAULT_LONGITUDE,
  DEFAULT_POSTAL_CODE,
  findNearbyStoresViaNominatim,
  findNearbyStoresViaOverpass,
  geocodeCityNominatim,
  openShopNavigation,
  resolveLocation
} from "./location-service.js";
import { initWineBackground } from "./background.js";

const CACHE_KEY = "weinpreislive.cache.v2";
const WINE_COLOR_KEY = "weinpreislive.wineColor.v1";
const FAVORITE_QUERY_KEY = "weinpreislive.favoriteQuery.v1";
const LEGACY_MANUAL_LOC_KEY = "weinpreislive.manualLocation.v1";

const ICONS = {
  store:
    '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M20 4H4v2h16V4zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6h1zm-9 4H6v-4h6v4z"/></svg>',
  directions:
    '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M21.71 11.29l-9-9c-.39-.39-1.02-.39-1.41 0l-9 9c-.39.39-.39 1.02 0 1.41l9 9c.39.39 1.02.39 1.41 0l9-9c.39-.38.39-1.02 0-1.41zM14 14.5V12h-4v3H8v-4c0-.55.45-1 1-1h5V7.5l3.5 3.5-3.5 3.5z"/></svg>',
  refresh:
    '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>',
  star:
    '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>',
  starOutline:
    '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z"/></svg>',
  close:
    '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>',
  pin:
    '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>'
};

const state = {
  rawOffers: [],
  nearbyStores: [],
  deals: [],
  isLoading: false,
  errorMessage: null,
  latitude: DEFAULT_LATITUDE,
  longitude: DEFAULT_LONGITUDE,
  cityName: DEFAULT_CITY,
  postalCode: DEFAULT_POSTAL_CODE,
  country: DEFAULT_COUNTRY,
  manualLocation: null,
  isManualLocation: false,
  wineColor: "red",
  sortMode: "unit",
  favoriteQuery: "",
  staleNotice: null,
  lastUpdated: null,
  dialogCountryTab: DEFAULT_COUNTRY
};

let wineBgController = { setWineColor() {} };
let refreshSeq = 0;

// MARK: - Helpers & storage

const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
}

function formatTime(ms) {
  try {
    return new Date(ms).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

function announce(message) {
  const region = document.getElementById("sr-status");
  if (region) region.textContent = message;
}

function loadPref(key, fallback = "") {
  try {
    const val = window.localStorage.getItem(key);
    return val != null ? val : fallback;
  } catch {
    return fallback;
  }
}

function savePref(key, value) {
  try {
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors in private browsing.
  }
}

function setManualLocation(loc) {
  state.manualLocation =
    loc && Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude) ? loc : null;
}

function loadCache() {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.rawOffers)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveCache() {
  try {
    window.localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: state.lastUpdated ?? Date.now(),
        location: {
          latitude: state.latitude,
          longitude: state.longitude,
          cityName: state.cityName,
          postalCode: state.postalCode,
          country: state.country,
          isManualLocation: state.isManualLocation
        },
        rawOffers: state.rawOffers.slice(0, 220),
        nearbyStores: state.nearbyStores.slice(0, 120)
      })
    );
  } catch {
    // Optional caching.
  }
}

function applyWineTheme(color) {
  const normalized = normalizeWineColor(color);
  document.documentElement.dataset.wine = normalized;
  const metaTheme = document.getElementById("meta-theme-color");
  if (metaTheme) {
    metaTheme.setAttribute("content", normalized === "white" ? "#f5e396" : "#5c0919");
  }
  wineBgController.setWineColor(normalized);
}

/** Recomputes displayed deals from rawOffers + nearbyStores for the active Red/White toggle. */
function recomputeDeals() {
  const colored = filterOffersByWineColor(state.rawOffers, state.wineColor);
  state.deals = matchOffers(
    colored,
    state.nearbyStores,
    state.sortMode,
    state.cityName,
    state.favoriteQuery,
    { latitude: state.latitude, longitude: state.longitude },
    state.country
  );
  if (state.deals.length === 0 && !state.isLoading) {
    state.errorMessage = new NoOffersFoundError(state.country, state.wineColor, state.favoriteQuery).message;
  } else if (state.deals.length > 0) {
    state.errorMessage = null;
  }
}

// MARK: - Rendering

function renderLocationButton() {
  const btn = document.getElementById("location-button");
  const resetBtn = document.getElementById("location-reset-button");
  if (btn) {
    const flag = countryFlag(state.country);
    const label = state.isManualLocation
      ? `Test-Standort: ${flag} ${state.cityName} ▾`
      : `${flag} ${state.cityName} · Standort wählen ▾`;
    btn.classList.toggle("is-manual", state.isManualLocation);
    btn.innerHTML = `${ICONS.pin}<span class="location-pill-label">${escapeHtml(label)}</span>`;
    btn.setAttribute(
      "aria-label",
      `Standort: ${state.cityName} (${COUNTRY_META[state.country].name}). Standort zum Gustieren oder Debuggen ändern`
    );
  }
  if (resetBtn) {
    resetBtn.hidden = !state.isManualLocation;
  }
}

function renderHeader() {
  const header = document.getElementById("store-header");
  if (!header) return;
  const deal = state.deals[0];

  if (deal) {
    const distance = formatDistance(deal.distanceMeters);
    header.innerHTML = `
      <button type="button" class="store-button" data-action="directions"
        aria-label="${escapeHtml(`Route zu ${deal.storeName} in der Navigations-App öffnen`)}">
        <span class="store-name-row">
          <span class="store-icon">${ICONS.store}</span>
          <span class="store-name">${escapeHtml(deal.storeName)}</span>
          <span class="store-icon">${ICONS.directions}</span>
        </span>
        <span class="store-address">${escapeHtml(deal.storeAddress)}</span>
        ${distance ? `<span class="store-distance">${escapeHtml(distance)} entfernt</span>` : ""}
      </button>`;
  } else if (state.isLoading) {
    header.innerHTML = `
      <div class="store-placeholder">
        <div class="store-placeholder-title">Suche Geschäfte in der Nähe…</div>
        <div class="store-placeholder-subtitle">${escapeHtml(state.cityName)}</div>
      </div>`;
  } else {
    header.innerHTML = `
      <div class="store-placeholder">
        <div class="store-placeholder-title">WeinpreisLive</div>
      </div>`;
  }
}

function renderWineToggle() {
  document.querySelectorAll(".wine-pill").forEach((btn) => {
    const selected = btn.dataset.wineColor === state.wineColor;
    btn.setAttribute("aria-pressed", String(selected));
  });
}

function renderStaleNotice() {
  const notice = document.getElementById("stale-notice");
  if (!notice) return;
  if (state.staleNotice) {
    notice.textContent = state.staleNotice;
    notice.hidden = false;
  } else {
    notice.textContent = "";
    notice.hidden = true;
  }
}

function renderHero() {
  const hero = document.getElementById("hero");
  if (!hero) return;
  const deal = state.deals[0];
  const colorLabel = state.wineColor === "white" ? "Weißwein" : "Rotwein";

  if (deal) {
    const isFav = Boolean(state.favoriteQuery) && dealMatchesQuery(deal, state.favoriteQuery);
    hero.innerHTML = `
      <button type="button" class="hero-deal-button" data-action="hero-directions"
        aria-label="${escapeHtml(`${deal.wineName}, ${deal.formattedPrice} bei ${deal.storeName}. Route zum Shop öffnen`)}">
        ${isFav ? `<span class="hero-favorite-badge">${ICONS.star}<span>Favorit</span></span>` : ""}
        <span class="hero-brand">${escapeHtml(deal.wineName)}</span>
        <span class="hero-price">${escapeHtml(deal.formattedPrice)}</span>
        ${deal.unitDetails ? `<span class="hero-unit">${escapeHtml(deal.unitDetails)}</span>` : ""}
        <span class="hero-route-cta">${ICONS.directions}<span>Route zum Shop</span></span>
      </button>`;
  } else if (state.isLoading) {
    const searchLabel = state.favoriteQuery
      ? `Suche ${state.favoriteQuery}-Angebote…`
      : `Suche ${colorLabel}-Angebote…`;
    hero.innerHTML = `
      <div class="hero-loading">
        <span class="spinner" role="progressbar" aria-label="Angebote werden geladen"></span>
        <span class="hero-loading-text">${escapeHtml(searchLabel)}</span>
      </div>`;
  } else if (state.errorMessage) {
    hero.innerHTML = `
      <p class="hero-error">${escapeHtml(state.errorMessage)}</p>
      <div class="hero-error-actions">
        ${
          state.favoriteQuery
            ? `<button type="button" class="retry-button" data-action="clear-variety">${ICONS.close}<span>Alle Sorten anzeigen</span></button>`
            : ""
        }
        <button type="button" class="retry-button" data-action="retry">
          ${ICONS.refresh}<span>Erneut suchen</span>
        </button>
      </div>`;
  } else {
    hero.innerHTML = "";
  }
}

function dealCardHtml(deal, heroDeal, heroIsFavorite) {
  const distance = formatDistance(deal.distanceMeters);
  const isFav = Boolean(state.favoriteQuery) && dealMatchesQuery(deal, state.favoriteQuery);
  const isCheaper = heroIsFavorite && isCheaperThan(deal, heroDeal, state.sortMode);
  const aria = `${deal.wineName}, ${deal.formattedPrice} bei ${deal.storeName}. Route zum Shop öffnen`;

  return `
    <button type="button" class="deal-card" data-deal-id="${escapeHtml(deal.id)}" aria-label="${escapeHtml(aria)}">
      <span class="card-brand-row">
        <span class="card-brand">${escapeHtml(deal.wineName)}</span>
        ${isFav ? `<span aria-hidden="true">${ICONS.star}</span>` : ""}
      </span>
      <span class="card-price-row">
        <span class="card-price">${escapeHtml(deal.formattedPrice)}</span>
        ${isCheaper ? '<span class="card-cheaper-badge">Günstiger</span>' : ""}
      </span>
      <span class="card-meta">
        <span>${ICONS.store}</span>
        <span class="card-store">${escapeHtml(deal.storeName)}</span>
        <span>${ICONS.directions}</span>
        ${distance ? `<span class="card-distance">${escapeHtml(distance)}</span>` : ""}
      </span>
    </button>`;
}

function renderDeals() {
  const col = document.getElementById("deals-col");
  const list = document.getElementById("deals-list");
  if (!col || !list) return;
  const heroDeal = state.deals[0];
  const heroIsFav = Boolean(state.favoriteQuery) && heroDeal != null && dealMatchesQuery(heroDeal, state.favoriteQuery);
  const others = state.deals.slice(1, 25);
  col.classList.toggle("has-others", others.length > 0);
  list.innerHTML = others.map((deal) => dealCardHtml(deal, heroDeal, heroIsFav)).join("");
}

function renderControls() {
  document.querySelectorAll(".sort-pill").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.sort === state.sortMode));
  });

  const varietyBtn = document.getElementById("variety-button");
  if (varietyBtn) {
    const active = Boolean(state.favoriteQuery);
    varietyBtn.classList.toggle("is-active", active);
    varietyBtn.innerHTML = `${active ? ICONS.star : ICONS.starOutline}<span class="variety-button-label">${escapeHtml(active ? state.favoriteQuery : "Rebsorte")}</span>`;
  }

  const refreshBtn = document.getElementById("refresh-button");
  if (refreshBtn) {
    refreshBtn.disabled = state.isLoading;
    refreshBtn.setAttribute("aria-busy", String(state.isLoading));
    refreshBtn.innerHTML = state.isLoading
      ? '<span class="spinner spinner-small" aria-hidden="true"></span>'
      : ICONS.refresh;
  }
}

function render() {
  renderLocationButton();
  renderHeader();
  renderWineToggle();
  renderStaleNotice();
  renderHero();
  renderDeals();
  renderControls();
}

// MARK: - Dialogs

function renderLocationDialog() {
  const closeBtn = document.getElementById("location-dialog-close");
  if (closeBtn && !closeBtn.innerHTML) closeBtn.innerHTML = ICONS.close;

  const gpsBtn = document.getElementById("use-gps-button");
  if (gpsBtn) {
    gpsBtn.classList.toggle("is-active", !state.isManualLocation);
    gpsBtn.innerHTML = `${ICONS.pin}<span>${
      !state.isManualLocation
        ? "Aktueller Standort aktiv (Standard / GPS)"
        : "Zurück zum aktuellen Standort (GPS)"
    }</span>`;
  }

  const tabsEl = document.getElementById("country-tabs");
  if (tabsEl) {
    tabsEl.innerHTML = SUPPORTED_COUNTRIES.map((code) => {
      const meta = COUNTRY_META[code];
      const selected = state.dialogCountryTab === code;
      return `<button type="button" class="country-tab${selected ? " is-selected" : ""}" data-country="${code}" role="tab" aria-selected="${String(selected)}">${meta.flag} ${escapeHtml(meta.name)}</button>`;
    }).join("");
  }

  const hubsEl = document.getElementById("location-hubs");
  if (hubsEl) {
    const hubs = PRESET_LOCATIONS_BY_COUNTRY[state.dialogCountryTab] ?? [];
    hubsEl.innerHTML = `
      <section>
        <h3 class="chip-section-title">Städte &amp; Weinregionen in ${escapeHtml(COUNTRY_META[state.dialogCountryTab].name)}</h3>
        <div class="chip-grid">
          ${hubs
            .map((hub) => {
              const selected =
                state.isManualLocation &&
                state.country === state.dialogCountryTab &&
                normalizeQuery(state.cityName) === normalizeQuery(hub.name);
              return `<button type="button" class="chip${selected ? " is-selected" : ""}"
                data-hub-country="${state.dialogCountryTab}"
                data-hub-name="${escapeHtml(hub.name)}"
                data-hub-lat="${hub.lat}"
                data-hub-lon="${hub.lon}"
                data-hub-zip="${escapeHtml(hub.zip)}">${escapeHtml(hub.name)}</button>`;
            })
            .join("")}
        </div>
      </section>`;
  }
}

function openLocationDialog() {
  const dialog = document.getElementById("location-dialog");
  if (!dialog) return;
  state.dialogCountryTab = state.country;
  const err = document.getElementById("location-search-error");
  if (err) err.hidden = true;
  renderLocationDialog();
  if (typeof dialog.showModal === "function" && !dialog.open) dialog.showModal();
  else dialog.setAttribute("open", "");
  document.getElementById("location-button")?.setAttribute("aria-expanded", "true");
}

function closeLocationDialog() {
  const dialog = document.getElementById("location-dialog");
  if (!dialog) return;
  if (typeof dialog.close === "function" && dialog.open) dialog.close();
  else dialog.removeAttribute("open");
  document.getElementById("location-button")?.setAttribute("aria-expanded", "false");
}

function renderVarietyDialog() {
  const closeBtn = document.getElementById("variety-dialog-close");
  if (closeBtn && !closeBtn.innerHTML) closeBtn.innerHTML = ICONS.close;
  const body = document.getElementById("variety-dialog-body");
  const input = document.getElementById("variety-search-input");
  const submit = document.getElementById("variety-search-submit");
  if (!body) return;

  const query = String(input?.value ?? "").trim();
  const normQuery = normalizeQuery(query);
  if (submit) submit.disabled = !query;

  const list = collectAvailableVarieties(state.deals, state.wineColor);
  const favKey = normalizeQuery(state.favoriteQuery);
  const filtered = normQuery ? list.filter((entry) => entry.key.includes(normQuery)) : list;

  const sections = [];
  if (!normQuery) {
    sections.push(`
      <section>
        <div class="chip-grid">
          <button type="button" class="chip${!favKey ? " is-selected" : ""}" data-variety="">Alle Sorten</button>
        </div>
      </section>`);
  }

  if (filtered.length > 0) {
    sections.push(`
      <section>
        <h3 class="chip-section-title">${state.wineColor === "white" ? "Beliebte Weißweine" : "Beliebte Rotweine"}</h3>
        <div class="chip-grid">
          ${filtered
            .map(
              (entry) => `
            <button type="button" class="chip${entry.key === favKey ? " is-selected" : ""}" data-variety="${escapeHtml(entry.name)}">
              <span>${escapeHtml(entry.name)}</span>
              ${entry.count > 0 ? `<span class="chip-count">${entry.count}</span>` : ""}
            </button>`
            )
            .join("")}
        </div>
      </section>`);
  }

  if (normQuery && !filtered.some((e) => e.key === normQuery)) {
    sections.push(`
      <section>
        <h3 class="chip-section-title">Eigene Suche</h3>
        <div class="chip-grid">
          <button type="button" class="chip" data-variety="${escapeHtml(query)}">${escapeHtml(query)}</button>
        </div>
      </section>`);
  }

  body.innerHTML = sections.join("");
}

function openVarietyDialog() {
  const dialog = document.getElementById("variety-dialog");
  if (!dialog) return;
  const input = document.getElementById("variety-search-input");
  if (input) input.value = "";
  renderVarietyDialog();
  if (typeof dialog.showModal === "function" && !dialog.open) dialog.showModal();
  else dialog.setAttribute("open", "");
  document.getElementById("variety-button")?.setAttribute("aria-expanded", "true");
}

function closeVarietyDialog() {
  const dialog = document.getElementById("variety-dialog");
  if (!dialog) return;
  if (typeof dialog.close === "function" && dialog.open) dialog.close();
  else dialog.removeAttribute("open");
  document.getElementById("variety-button")?.setAttribute("aria-expanded", "false");
}

// MARK: - Actions & Refresh

async function refresh() {
  const seq = ++refreshSeq;
  const isOnline = typeof navigator === "undefined" || navigator.onLine !== false;
  const cached = loadCache();

  if (!isOnline && cached) {
    state.rawOffers = cached.rawOffers;
    state.nearbyStores = cached.nearbyStores ?? [];
    state.latitude = cached.location?.latitude ?? state.latitude;
    state.longitude = cached.location?.longitude ?? state.longitude;
    state.cityName = cached.location?.cityName ?? state.cityName;
    state.postalCode = cached.location?.postalCode ?? state.postalCode;
    state.country = cached.location?.country ?? state.country;
    state.staleNotice = `Offline – Angebote von ${formatTime(cached.savedAt)}`;
    state.isLoading = false;
    recomputeDeals();
    render();
    return;
  }

  state.isLoading = true;
  state.errorMessage = null;
  state.staleNotice = null;
  render();

  try {
    const loc = await resolveLocation({ manualLocation: state.manualLocation });
    if (seq !== refreshSeq) return;
    state.latitude = loc.latitude;
    state.longitude = loc.longitude;
    state.cityName = loc.city;
    state.postalCode = loc.postalCode;
    state.country = loc.country;
    state.isManualLocation = Boolean(loc.isManual);
    renderLocationButton();

    const [offers, overpassStores] = await Promise.all([
      fetchLiveOffers({
        country: loc.country,
        city: loc.city,
        postalCode: loc.postalCode,
        latitude: loc.latitude,
        longitude: loc.longitude,
        favoriteQuery: state.favoriteQuery
      }),
      findNearbyStoresViaOverpass(loc.latitude, loc.longitude, loc.city, fetch, 6000, loc.country).catch(() => [])
    ]);
    if (seq !== refreshSeq) return;

    let stores = overpassStores;
    if (stores.length === 0 && offers.length > 0) {
      const chainHints = [...new Set(offers.map((o) => o.chain).filter(Boolean))];
      stores = await findNearbyStoresViaNominatim(loc.latitude, loc.longitude, loc.city, fetch, {
        chainHints,
        country: loc.country
      }).catch(() => []);
      if (seq !== refreshSeq) return;
    }

    state.rawOffers = offers;
    state.nearbyStores = stores;
    state.lastUpdated = Date.now();
    state.isLoading = false;
    recomputeDeals();
    if (state.rawOffers.length > 0 && !state.favoriteQuery) saveCache();
    render();

    if (state.deals[0]) {
      announce(
        `Bestes Angebot: ${state.deals[0].wineName} für ${state.deals[0].formattedPrice} bei ${state.deals[0].storeName}.`
      );
    }
  } catch (error) {
    if (seq !== refreshSeq) return;
    state.isLoading = false;
    if (cached && cached.rawOffers.length > 0) {
      state.rawOffers = cached.rawOffers;
      state.nearbyStores = cached.nearbyStores ?? [];
      state.staleNotice = "Aktualisierung fehlgeschlagen – zuletzt geladene Angebote werden angezeigt.";
      recomputeDeals();
    } else {
      state.errorMessage =
        error instanceof Error
          ? error.message
          : "Angebote konnten nicht geladen werden. Bitte Verbindung prüfen.";
    }
    render();
  }
}

function switchWineColor(nextColor) {
  const normalized = normalizeWineColor(nextColor);
  if (state.wineColor === normalized) return;
  state.wineColor = normalized;
  savePref(WINE_COLOR_KEY, normalized);
  applyWineTheme(normalized);
  const hadVariety = Boolean(state.favoriteQuery);
  if (hadVariety) {
    state.favoriteQuery = "";
    savePref(FAVORITE_QUERY_KEY, "");
    state.deals = [];
    state.errorMessage = null;
    refresh();
  } else {
    recomputeDeals();
    render();
  }
  announce(`${normalized === "white" ? "Weißwein" : "Rotwein"}-Angebote angezeigt.`);
}

function switchSortMode(mode) {
  if (mode !== "unit" && mode !== "liter") return;
  if (state.sortMode === mode) return;
  state.sortMode = mode;
  recomputeDeals();
  render();
}

function selectFavoriteVariety(raw) {
  const next = String(raw ?? "").trim();
  const changed = next !== state.favoriteQuery;
  state.favoriteQuery = next;
  savePref(FAVORITE_QUERY_KEY, next);
  closeVarietyDialog();
  if (changed) {
    state.deals = [];
    state.errorMessage = null;
    refresh();
  } else {
    recomputeDeals();
    render();
  }
}

// MARK: - Events & Startup

function bindEvents() {
  document.getElementById("store-header")?.addEventListener("click", (event) => {
    if (event.target.closest(".store-button") && state.deals[0]) {
      openShopNavigation(state.deals[0], state.cityName);
    }
  });

  document.getElementById("hero")?.addEventListener("click", (event) => {
    if (event.target.closest('[data-action="clear-variety"]')) {
      selectFavoriteVariety("");
      return;
    }
    if (event.target.closest('[data-action="retry"]')) {
      refresh();
      return;
    }
    if (event.target.closest('[data-action="hero-directions"]') && state.deals[0]) {
      openShopNavigation(state.deals[0], state.cityName);
    }
  });

  document.getElementById("deals-list")?.addEventListener("click", (event) => {
    const card = event.target.closest(".deal-card");
    if (!card) return;
    const deal = state.deals.find((entry) => entry.id === card.dataset.dealId);
    if (deal) openShopNavigation(deal, state.cityName);
  });

  document.querySelectorAll(".wine-pill").forEach((button) => {
    button.addEventListener("click", () => switchWineColor(button.dataset.wineColor));
  });

  document.querySelectorAll(".sort-pill").forEach((button) => {
    button.addEventListener("click", () => switchSortMode(button.dataset.sort));
  });

  document.getElementById("refresh-button")?.addEventListener("click", () => refresh());

  // Location dialog events
  document.getElementById("location-button")?.addEventListener("click", () => openLocationDialog());
  document.getElementById("location-reset-button")?.addEventListener("click", () => {
    setManualLocation(null);
    refresh();
  });
  document.getElementById("location-dialog-close")?.addEventListener("click", () => closeLocationDialog());
  const locDialog = document.getElementById("location-dialog");
  locDialog?.addEventListener("click", (event) => {
    if (event.target === locDialog) closeLocationDialog();
  });

  document.getElementById("use-gps-button")?.addEventListener("click", () => {
    setManualLocation(null);
    closeLocationDialog();
    refresh();
  });

  document.getElementById("country-tabs")?.addEventListener("click", (event) => {
    const tab = event.target.closest(".country-tab");
    if (!tab) return;
    state.dialogCountryTab = tab.dataset.country;
    renderLocationDialog();
  });

  document.getElementById("location-hubs")?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-hub-name]");
    if (!btn) return;
    setManualLocation({
      country: btn.dataset.hubCountry,
      city: btn.dataset.hubName,
      latitude: Number(btn.dataset.hubLat),
      longitude: Number(btn.dataset.hubLon),
      postalCode: btn.dataset.hubZip
    });
    closeLocationDialog();
    refresh();
  });

  document.getElementById("location-search-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = document.getElementById("location-search-input");
    const err = document.getElementById("location-search-error");
    const query = String(input?.value ?? "").trim();
    if (!query) return;
    if (err) err.hidden = true;
    const found = await geocodeCityNominatim(query);
    if (!found) {
      if (err) {
        err.textContent = "Ort in AT, DE, FR oder IT nicht gefunden. Bitte anders eingeben.";
        err.hidden = false;
      }
      return;
    }
    setManualLocation(found);
    if (input) input.value = "";
    closeLocationDialog();
    refresh();
  });

  // Variety dialog events
  document.getElementById("variety-button")?.addEventListener("click", () => openVarietyDialog());
  document.getElementById("variety-dialog-close")?.addEventListener("click", () => closeVarietyDialog());
  const varDialog = document.getElementById("variety-dialog");
  varDialog?.addEventListener("click", (event) => {
    if (event.target === varDialog) closeVarietyDialog();
  });

  document.getElementById("variety-search-input")?.addEventListener("input", () => renderVarietyDialog());
  document.getElementById("variety-search-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = document.getElementById("variety-search-input")?.value ?? "";
    if (value.trim()) selectFavoriteVariety(value);
  });
  document.getElementById("variety-dialog-body")?.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-variety]");
    if (!chip) return;
    selectFavoriteVariety(chip.dataset.variety ?? "");
  });

  window.addEventListener("online", () => {
    if (state.staleNotice && !state.isLoading) refresh();
  });
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  const register = () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {});
  };
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}

function init() {
  // Always start on real current location (GPS); remove legacy persisted manual override
  savePref(LEGACY_MANUAL_LOC_KEY, "");
  state.manualLocation = null;
  state.wineColor = normalizeWineColor(loadPref(WINE_COLOR_KEY, "red"));
  state.favoriteQuery = loadPref(FAVORITE_QUERY_KEY, "");
  const canvas = document.getElementById("wine-bg");
  if (canvas) wineBgController = initWineBackground(canvas, state.wineColor);
  applyWineTheme(state.wineColor);
  bindEvents();
  registerServiceWorker();
  render();
  refresh();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
