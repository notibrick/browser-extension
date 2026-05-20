const SETTINGS_KEYS = ["apiBaseUrl", "apiToken"];

const $ = (id) => document.getElementById(id);

function normalizeBase(url) {
  return url.trim().replace(/\/+$/, "");
}

function load() {
  chrome.storage.sync.get(SETTINGS_KEYS, (settings) => {
    if (settings.apiBaseUrl) $("apiBaseUrl").value = settings.apiBaseUrl;
    if (settings.apiToken) $("apiToken").value = settings.apiToken;
  });
}

function showStatus(msg, kind) {
  const el = $("status");
  el.textContent = msg;
  el.className = `status ${kind}`;
}

function clearStatus() {
  $("status").className = "status hidden";
}

async function save(event) {
  event.preventDefault();
  const apiBaseUrl = normalizeBase($("apiBaseUrl").value);
  const apiToken = $("apiToken").value.trim();
  if (!apiBaseUrl || !apiToken) {
    showStatus("Both fields are required.", "err");
    return;
  }
  await chrome.storage.sync.set({ apiBaseUrl, apiToken });
  showStatus("Saved.", "ok");
}

async function test() {
  clearStatus();
  const apiBaseUrl = normalizeBase($("apiBaseUrl").value);
  const apiToken = $("apiToken").value.trim();
  if (!apiBaseUrl || !apiToken) {
    showStatus("Fill in both fields first.", "err");
    return;
  }
  $("test-btn").disabled = true;
  try {
    const res = await fetch(`${apiBaseUrl}/toggle/value`, {
      headers: { "X-Api-Token": apiToken },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      showStatus(`HTTP ${res.status}: ${body.error || "request failed"}`, "err");
      return;
    }
    const state = body.toggle_value ? "ON" : "off";
    showStatus(`Connected. Current state: ${state}.`, "ok");
  } catch (e) {
    showStatus(`Failed: ${e.message}`, "err");
  } finally {
    $("test-btn").disabled = false;
  }
}

function toggleVisibility() {
  const input = $("apiToken");
  const btn = $("toggle-visibility");
  if (input.type === "password") {
    input.type = "text";
    btn.textContent = "hide";
  } else {
    input.type = "password";
    btn.textContent = "show";
  }
}

$("settings-form").addEventListener("submit", save);
$("test-btn").addEventListener("click", test);
$("toggle-visibility").addEventListener("click", toggleVisibility);

load();
