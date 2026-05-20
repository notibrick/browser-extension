# NotiBrick Toggle — Browser Extension

A Chrome / Brave / Edge (Chromium-based) browser extension to flip a NotiBrick toggle
from the toolbar. Designed for the "ON AIR" use case: one click to go live, one click
to go dark.

## What it does

- Click the toolbar icon to open the popup.
- The popup reads the current toggle state via `GET /toggle/value`.
- One button flips it via `POST /toggle/set`, which republishes to MQTT — your ESP32
  on-air sign reacts immediately.

## Install (developer mode)

1. Clone or download this repo.
2. In Chrome / Brave, open `chrome://extensions`.
3. Toggle **Developer mode** (top right).
4. Click **Load unpacked** and select this folder.
5. Pin the extension to your toolbar.

## Configure

1. Right-click the extension icon → **Options**, or click the gear in the popup.
2. Fill in:
   - **API base URL** — e.g. `https://your-host/api/v1`
   - **Toggle API token** — the `api_token` shown on a toggle-type token page
3. Click **Test connection** to verify, then **Save**.

The settings are stored via `chrome.storage.sync`, so they roam with your Chrome
profile across machines (token included — only sync this on machines you trust).

## API contract this extension expects

- `GET {apiBaseUrl}/toggle/value`
  - Header: `X-Api-Token: <token>`
  - Response: `{ "toggle_value": bool, "last_updated": iso8601 | null }`
- `POST {apiBaseUrl}/toggle/set`
  - Body: `{ "api_token": "<token>", "value": bool }`
  - Response: `{ "success": true, "toggle_value": bool, "mqtt_published": bool, ... }`

## File layout

```
manifest.json   — MV3 manifest
popup.html/css/js — toolbar UI
options.html/css/js — settings page
icons/          — 16 / 48 / 128 px PNG icons
```

## Permissions

- `storage` — to persist your API URL and token.
- `host_permissions: http://*/*` and `https://*/*` — needed because the popup runs
  in an extension context and fetch() to your API would otherwise hit CORS. If you
  want to tighten this, replace both entries in `manifest.json` with the exact
  origin of your API host (e.g. `https://api.example.com/*`).

## Troubleshooting

- **"This token is not a toggle token" (HTTP 422)** — you pasted a counter token.
  Toggle and counter tokens are distinct; create a toggle token in the dashboard.
- **"Invalid or inactive API token" (HTTP 401)** — token was revoked or you copied
  it wrong. Re-copy from the token detail page.
- **Saved, but MQTT publish failed** — the API persisted the value, but the broker
  was unreachable. Your sign will see the new state on next republish; from the
  dashboard, click **Republish state**.
- **Network error / CORS** — confirm `apiBaseUrl` is reachable from your browser.
  In the popup's failure message, the underlying error from `fetch()` is shown.

## Related repos

Part of the [NotiBrick](https://github.com/notibrick) family:
- [notibrick/notibrick](https://github.com/notibrick/notibrick) — backend, frontend, MQTT broker
- [notibrick/firmware](https://github.com/notibrick/firmware) — ESP32 sketch
- [notibrick/desktop-watcher](https://github.com/notibrick/desktop-watcher) — auto-toggle from macOS/Windows
- [notibrick/hass-card](https://github.com/notibrick/hass-card) — Home Assistant Lovelace card

## License

MIT — see [LICENSE](LICENSE).
