# Carbon Trigger Browser Extension

Carbon Trigger is a Chromium browser extension that shows the latest electricity carbon intensity for a selected India Energy Maps zone. It presents a color-coded dot in the browser toolbar and a popup with the carbon-intensity reading, fossil-fuel share when available, and recent readings.

The extension reports electricity carbon intensity; it does not measure a device's electricity consumption. The information is intended to help users consider the carbon impact of electricity use in their selected zone.

## Contents

- [Features](#features)
- [Requirements](#requirements)
- [Build the extension](#build-the-extension)
- [Load the extension in a browser](#load-the-extension-in-a-browser)
- [Use the popup](#use-the-popup)
- [Data source and API requests](#data-source-and-api-requests)
- [Caching, history, and local data](#caching-history-and-local-data)
- [Toolbar indicator](#toolbar-indicator)
- [Architecture and project files](#architecture-and-project-files)
- [Permissions and API-key handling](#permissions-and-api-key-handling)
- [Testing and verification](#testing-and-verification)
- [Troubleshooting](#troubleshooting)
- [License and acknowledgement](#license-and-acknowledgement)

## Features

- Supports five India Energy Maps zones: `northern`, `western`, `southern`, `eastern`, and `north-eastern`.
- Fetches the latest hourly carbon-intensity value using lifecycle factors.
- Displays carbon intensity in grams of CO₂ per kilowatt-hour (g/kWh).
- Displays the fossil-fuel percentage if the API provides it.
- Updates the toolbar icon color to give a quick visual indication of the reading.
- Caches readings per zone for 30 minutes.
- Keeps up to 20 successful API readings in local history and displays the 10 most recent.
- Retries transient network and server failures, with progress shown in the popup.
- Uses an older cached reading as a fallback if a refresh fails.

## Requirements

- Node.js 18 or later
- npm 9 or later
- Google Chrome, Microsoft Edge, or another Chromium browser with Manifest V3 support
- An India Energy Maps API key

## Build the extension

Clone or download the repository, open a terminal in the project root, and install its dependencies:

```sh
npm install
```

Create a production bundle:

```sh
npm run build
```

Webpack writes the popup JavaScript bundle to `dist/main.js`. The `dist` directory also contains the extension manifest, popup HTML and styles, image assets, and background service worker used to load the extension.

### Available npm scripts

| Command | What it does |
| --- | --- |
| `npm install` | Installs dependencies from the package manifest and lockfile. |
| `npm run build` | Builds the production popup bundle. |
| `npm run dev` | Builds in development mode with source maps enabled. |
| `npm run watch` | Runs webpack in watch mode and rebuilds when source files change. |
| `npm test` | Not implemented yet; the current script exits with an error. |

Source maps are enabled only when webpack is run with development mode. The `dev` script sets that mode; `watch` does not set a mode and therefore uses webpack's default mode.

## Load the extension in a browser

1. Run `npm run build` from the repository root.
2. Open the extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
3. Enable **Developer mode**.
4. Choose **Load unpacked**.
5. Select the repository's `dist` directory.
6. Pin Carbon Trigger to the toolbar if desired, then select its icon to open the popup.

After rebuilding the bundle, reload the extension on the browser's extensions page to use the updated code.

## Use the popup

### First-time setup

1. Open the Carbon Trigger popup.
2. Select one of the supported zones.
3. Enter an India Energy Maps API key.
4. Submit the form.

The zone must be one of the five supported values. The API key must contain at least 20 non-whitespace characters to pass the local format check. This check only verifies a minimum length; the API determines whether a key is valid.

The key field is masked by default. Use **Show** or **Hide** to toggle its visibility.

### Returning users

The extension saves the API key and selected zone locally. When the popup is opened later, it loads the saved details and attempts to show a reading. A fresh cached value is displayed immediately; otherwise, the extension contacts the API.

Choose **Change region** to clear the saved API key and zone and return to setup. This action does not clear cached readings or reading history.

### Results and request states

- **Live data:** A successful API response is shown and saved to the cache and history.
- **Cached data:** A still-fresh cached result is shown without a network request.
- **Older cached data:** If the latest request fails and an older cache entry exists, the popup shows that reading with a notice that live data is unavailable.
- **Error:** If the request fails and no cache entry is available, the popup displays an error message.
- **Loading:** The popup shows the current attempt and a progress indicator. Retry waits include a countdown.

The extension does not continuously poll the API in the background. A request is made when the popup initializes for a returning user or after the setup form is submitted.

## Data source and API requests

The extension calls the India Energy Maps carbon-intensity endpoint:

```text
GET https://api.energymap.in/developer/v1/carbon-intensity/by-zone
```

It sends these query parameters:

| Parameter | Value | Purpose |
| --- | --- | --- |
| `zone` | Selected supported zone | Selects the regional data. |
| `hours` | `0` | Requests the latest value. |
| `factors` | `lifecycle` | Requests lifecycle carbon-intensity factors. |

The API key is sent in the `X-API-Key` request header. Requests have a 15-second timeout.

The API module parses carbon-intensity and fossil-share values from supported response-field variants. A response must contain a finite numeric carbon intensity to be accepted; fossil-fuel share is optional. The displayed carbon intensity is rounded to a whole number, while a provided fossil-fuel percentage is displayed to two decimal places.

### Retry behavior

The client makes at most four attempts: one initial request and up to three retries. It retries:

- Network failures and timeouts
- HTTP 408 (request timeout)
- HTTP 429 (rate limit)
- HTTP 5xx server errors

Other HTTP 4xx responses are not retried. Retry delays use exponential backoff starting at one second, with jitter and a 15-second maximum. A numeric `Retry-After` header is honored up to that same maximum. If all attempts fail, the popup uses an older cached reading if available; otherwise, it shows an error.

The popup gives more specific messages for rejected API keys (401/403), missing or unsupported data (400/404), rate limiting (429), and network failures.

## Caching, history, and local data

The extension uses browser `localStorage` for credentials, per-zone cache entries, and reading history.

| Data | Storage key or format | Behavior |
| --- | --- | --- |
| API key | `apiKey` | Saved after a valid form submission and removed by **Change region**. |
| Selected zone | `regionName` | Saved with the API key. |
| Cache | `carbonCache:<ZONE>` | One cache entry per zone; zone text is stored in uppercase in the key. |
| History | `carbonHistory` | Newest readings first; limited to 20 entries. |

Each cache entry contains the fetch timestamp, expiration timestamp, and carbon data. Its lifetime is 30 minutes. Expired entries are retained so they can be used as a fallback if a refresh fails. Cache hits are not added as new history entries; only successful network fetches are recorded. The popup displays at most 10 history entries.

Clearing credentials does not delete cache or history. Cache and history are also retained if local-storage writes fail; those writes are best-effort optimizations and failures are logged.

## Toolbar indicator

The toolbar icon is drawn by the Manifest V3 background service worker. It starts as a green dot on extension installation or browser startup. When the popup renders a reading, it sends the carbon-intensity color to the service worker, which draws the dot using `OffscreenCanvas`.

The color is selected from the configured scale by choosing the nearest intensity reference:

| Reference intensity (g/kWh) | Color |
| ---: | --- |
| 0 | Green (`#2AA364`) |
| 150 | Yellow (`#F5EB4D`) |
| 600 | Brown (`#9E4229`) |
| 750 | Dark brown (`#381D02`) |
| 800 | Dark brown (`#381D02`) |

This is a nearest-reference scale, not a continuous gradient. If two reference points are equally close, the earlier point in the scale is selected.

## Architecture and project files

### Source modules

| File | Responsibility |
| --- | --- |
| `src/index.js` | Webpack entry point. Imports the app, starts popup bootstrap, and exports selected pure helpers for testing. |
| `src/app.js` | Coordinates startup, form submission, loading, result display, cache fallback, and reset behavior. |
| `src/api.js` | Calls the India Energy Maps API, parses response shapes, applies retry/backoff behavior, and supports cancellation of superseded requests. |
| `src/storage.js` | Reads and writes credentials, cache entries, and history in `localStorage`. |
| `src/ui.js` | Finds popup elements, manages validation feedback and views, and renders progress, results, and history. |
| `src/icon.js` | Maps carbon intensity to a color and sends icon-update messages to the background service worker. |
| `src/validation.js` | Provides pure validation helpers for API keys, zones, carbon data, and cache entries. |
| `src/config.js` | Defines shared API, zone, timeout, retry, cache, history, and icon-scale settings. |
| `src/types.js` | Documents shared data shapes using JSDoc typedefs; it contains no runtime code. |

### Extension and build files

| File or directory | Responsibility |
| --- | --- |
| `webpack.config.js` | Configures webpack and enables source maps only in development mode. |
| `package.json` | Declares npm scripts, runtime dependencies, development dependencies, Node/npm requirements, and package metadata. |
| `package-lock.json` | Locks the npm dependency tree for reproducible installs. |
| `dist/manifest.json` | Declares the Manifest V3 extension, popup, background service worker, and host permissions. |
| `dist/index.html` | Popup markup and form fields. |
| `dist/styles.css` | Popup styling. |
| `dist/background.js` | Service worker that handles icon-update messages and draws the toolbar dot. |
| `dist/main.js` | Webpack-generated popup bundle. |
| `dist/images/` | Popup artwork and extension icon assets. |
| `privacy-policy.html` | Privacy policy to host publicly for store submissions. |

## Permissions and API-key handling

The Manifest V3 manifest grants host access only to `https://api.energymap.in/*`, which is the host used for carbon-intensity requests.

The API key is stored in the extension's local storage and sent to the API in the request header. Do not treat browser local storage as encrypted secret storage. Avoid sharing browser profiles or extension data containing a key, and revoke or replace the key through the provider if it is exposed.

## Publishing

Before submitting, host `privacy-policy.html` at a public URL and make sure the store listing includes screenshots and a support contact. In each store dashboard, accurately disclose that the API key is stored locally and sent directly to India Energy Maps, and justify the API host permission. The extension does not execute remotely hosted code.

To create a store package, run `npm run build`, then ZIP the **contents** of `dist` so that `manifest.json` is at the ZIP root. Upload the package separately through the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) and [Microsoft Edge Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/public/login). The stores require developer accounts and review before publication. Increase the manifest version for every later package submission.

## Testing and verification

There is currently no automated test suite configured. The `npm test` command is a placeholder that exits with an error. The available project build check is:

```sh
npm run build
```

For a manual smoke test, load `dist` as an unpacked extension and verify:

1. The setup form accepts a supported zone and a sufficiently long key.
2. An invalid zone or too-short key receives validation feedback.
3. A valid API response displays carbon intensity and fossil-fuel percentage when provided.
4. The toolbar dot changes color after a reading is rendered.
5. Reopening the popup uses a fresh cache entry when available.
6. After a cache entry expires, a successful fetch updates the result and history.
7. A failed refresh displays an older cached result when one exists.
8. **Change region** clears saved credentials and returns to setup.

Use a test API key only for a live API smoke test. Automated tests should mock the API and browser extension APIs rather than depend on a real key or live network.

## Troubleshooting

| Symptom | Possible cause or action |
| --- | --- |
| The API key is rejected | Confirm the key is active and correct. The local form check only checks its minimum length. |
| The popup reports no data for a zone | Verify the selected zone and try again later. |
| A rate-limit message appears | The API returned HTTP 429. Wait before trying again; transient failures are retried automatically. |
| An older reading appears | The latest request failed and the extension displayed a retained cache entry. The popup indicates the age of the reading. |
| The extension shows a network error | Check connectivity and confirm that the browser can reach the India Energy Maps API. |
| Changes to source files are not visible | Run `npm run build`, then reload the extension from the browser's extensions page. |
| The toolbar icon remains at its default color | Open the popup and allow a reading to load; the default icon is used at installation/startup and after credentials are cleared. |

## License and acknowledgement

The `package.json` metadata declares the project license as MIT.

The toolbar-dot concept was inspired by the [Energy Lollipop extension](https://energylollipop.com/).
