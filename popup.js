const SETTINGS_KEYS = ["apiBaseUrl", "apiToken"];

const $ = (id) => document.getElementById(id);

let currentValue = null;
let lastUpdated = null;
let settings = {};
let inFlight = false;

function getSettings() {
  return new Promise((resolve) => chrome.storage.sync.get(SETTINGS_KEYS, resolve));
}

function normalizeBase(url) {
  return url.replace(/\/+$/, "");
}

async function fetchState() {
  const url = `${normalizeBase(settings.apiBaseUrl)}/toggle/value`;
  const res = await fetch(url, { headers: { "X-Api-Token": settings.apiToken } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return { value: !!body.toggle_value, lastUpdated: body.last_updated || null };
}

async function setState(value) {
  const url = `${normalizeBase(settings.apiBaseUrl)}/toggle/set`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ api_token: settings.apiToken, value }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) {
    throw new Error(body.error || body.message || `HTTP ${res.status}`);
  }
  return body;
}

function showNotConfigured() {
  $("status-card").classList.add("hidden");
  $("toggle-btn").classList.add("hidden");
  $("meta").classList.add("hidden");
  $("not-configured").classList.remove("hidden");
}

function hideNotConfigured() {
  $("not-configured").classList.add("hidden");
  $("status-card").classList.remove("hidden");
  $("toggle-btn").classList.remove("hidden");
}

function setStatusLoading() {
  const card = $("status-card");
  card.className = "status-card status-unknown";
  $("state-label").textContent = "Loading…";
  $("state-sub").textContent = "Reading current value";
  $("toggle-btn").disabled = true;
}

function renderState(value, updated) {
  hideError();
  const card = $("status-card");
  const btn = $("toggle-btn");
  const btnLabel = $("toggle-label");
  if (value === true) {
    card.className = "status-card status-on";
    $("state-label").textContent = "ON AIR";
    $("state-sub").textContent = "Toggle is live";
    btnLabel.textContent = "Turn off";
  } else {
    card.className = "status-card status-off";
    $("state-label").textContent = "Off";
    $("state-sub").textContent = "Toggle is idle";
    btnLabel.textContent = "Go on air";
  }
  btn.disabled = inFlight;
  renderMeta(updated);
}

function renderMeta(updated) {
  const meta = $("meta");
  const text = $("meta-text");
  if (!updated) {
    text.textContent = "no updates yet";
  } else {
    const d = new Date(updated);
    text.textContent = `updated ${formatRelative(d)}`;
  }
  meta.classList.remove("hidden");
}

function formatRelative(date) {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return date.toLocaleString();
}

function showError(msg) {
  const card = $("status-card");
  card.className = "status-card status-error";
  $("state-label").textContent = "Error";
  $("state-sub").textContent = msg;
  $("toggle-btn").disabled = false;
  const err = $("error-banner");
  $("error-text").textContent = msg;
  err.classList.remove("hidden");
}

function hideError() {
  $("error-banner").classList.add("hidden");
}

async function refresh() {
  setStatusLoading();
  try {
    const { value, lastUpdated: updated } = await fetchState();
    currentValue = value;
    lastUpdated = updated;
    renderState(value, updated);
  } catch (e) {
    showError(e.message);
  }
}

async function handleToggle() {
  if (inFlight) return;
  const nextValue = currentValue === true ? false : true;
  inFlight = true;
  $("toggle-btn").disabled = true;
  try {
    const result = await setState(nextValue);
    currentValue = !!result.toggle_value;
    lastUpdated = result.timestamp || new Date().toISOString();
    renderState(currentValue, lastUpdated);
    if (result.mqtt_published === false) {
      showError(
        result.mqtt_error
          ? `Saved, but MQTT publish failed: ${result.mqtt_error}`
          : "Saved, but MQTT publish failed."
      );
    }
  } catch (e) {
    showError(e.message);
  } finally {
    inFlight = false;
    $("toggle-btn").disabled = false;
  }
}

async function init() {
  settings = await getSettings();
  if (!settings.apiBaseUrl || !settings.apiToken) {
    showNotConfigured();
    return;
  }
  hideNotConfigured();
  await refresh();
}

$("toggle-btn").addEventListener("click", handleToggle);
$("refresh-btn").addEventListener("click", refresh);
$("open-settings").addEventListener("click", () => chrome.runtime.openOptionsPage());
$("goto-settings").addEventListener("click", () => chrome.runtime.openOptionsPage());

init();
