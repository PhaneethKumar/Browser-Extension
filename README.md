# Carbon Trigger Browser Extension

<p align="center"><img src="dist/images/icon-300.png" alt="Carbon Trigger logo: a green leaf with a lightning bolt" width="120" /></p>

Carbon Trigger is a Chromium browser extension (Chrome, Edge and other Manifest V3 browsers) that shows how "clean" or "dirty" the electricity is right now in your part of India. It uses live data from [India Energy Maps](https://api.energymap.in) and shows it in two places:

- **A colored dot in the browser toolbar** for a quick glance (green = low carbon, dark brown = high carbon).
- **A popup** with the exact carbon-intensity reading, the fossil-fuel share (when available) and your recent readings.

> **Note:** The extension reports the carbon intensity of the electricity *grid* in your selected zone. It does not measure how much electricity your own device uses. The idea is to help you decide *when* using electricity has a lower carbon impact.

## About this project

This project was built as part of Microsoft's [Web Development for Beginners](https://github.com/microsoft/Web-Dev-For-Beginners) curriculum, in the browser extension project. It was then extended well beyond the basic lesson with caching, reading history, retry handling, input validation and a service-worker-drawn toolbar icon.

## Get it from Microsoft Edge Add-ons

Carbon Trigger has been submitted to the **Microsoft Edge Add-ons** store (version 0.1.0) and is currently in review. Once it is approved, it will be listed publicly and you can install it in one click, without building it yourself.

**How to find it once it is live:**

1. Open Microsoft Edge and go to the [Edge Add-ons store](https://microsoftedge.microsoft.com/addons).
2. Search for **Carbon Trigger**. You can also try the keywords `carbon usage tracker`, `carbon intensity`, `chrome extension` or `edge extension`.
3. Or browse the **News And Weather** category, where the extension is listed.
4. Click **Get**, then **Add extension**.

> **Status:** In review. The direct store link will be added here once the extension is published. Until then, you can build and load it yourself using the steps below.

---

## Table of contents

- [About this project](#about-this-project)
- [Get it from Microsoft Edge Add-ons](#get-it-from-microsoft-edge-add-ons)
- [Features](#features)
- [Quick start](#quick-start)
- [Requirements](#requirements)
- [Build the extension](#build-the-extension)
- [Load the extension in a browser](#load-the-extension-in-a-browser)
- [Using the popup](#using-the-popup)
- [How it works](#how-it-works)
- [Data source and API requests](#data-source-and-api-requests)
- [Retry behavior](#retry-behavior)
- [Caching, history and local data](#caching-history-and-local-data)
- [Toolbar indicator](#toolbar-indicator)
- [Project structure](#project-structure)
- [Privacy](#privacy)
- [Permissions and API-key handling](#permissions-and-api-key-handling)
- [Publishing to the stores](#publishing-to-the-stores)
- [Testing and verification](#testing-and-verification)
- [Troubleshooting](#troubleshooting)
- [License and acknowledgements](#license-and-acknowledgements)

---

## Features

- Supports five India Energy Maps zones: `northern`, `western`, `southern`, `eastern` and `north-eastern`.
- Fetches the latest hourly carbon-intensity value using **lifecycle** emission factors.
- Shows carbon intensity in grams of CO₂ per kilowatt-hour (g/kWh).
- Shows the fossil-fuel percentage when the API provides it (or when it can be calculated from the fuel mix).
- Changes the toolbar icon color to match the current reading.
- Caches each zone's reading for **30 minutes** so the API is not called unnecessarily.
- Keeps up to **20** past readings and shows the **10** most recent.
- Automatically retries temporary network and server failures, with a progress bar and countdown.
- Falls back to an older cached reading (with a notice) if a refresh fails.
- Validates the form with clear, accessible feedback and a Show/Hide toggle for the API key.

---

## Quick start

The steps below build and load the extension yourself. Once the extension is live in the Edge Add-ons store, you can install it from there instead.

```sh
npm install
npm run build
```

Then open `chrome://extensions` (or `edge://extensions`), enable **Developer mode**, click **Load unpacked** and select the `dist` folder. You will need an India Energy Maps API key to see data.

---

## Requirements

| Requirement | Version / details |
| --- | --- |
| Node.js | 18 or later |
| npm | 9 or later |
| Browser | Chrome, Edge or another Chromium browser with Manifest V3 support |
| API key | An India Energy Maps API key |

---

## Build the extension

1. Clone or download the repository and open a terminal in the project root.
2. Install the dependencies:

   ```sh
   npm install
   ```

3. Create a production bundle:

   ```sh
   npm run build
   ```

Webpack reads `src/index.js` and writes the bundled popup script to `dist/main.js`. The `dist` folder also holds everything else the browser needs: the manifest, popup HTML and CSS, images and the background service worker. Because `dist` is the folder you load into the browser, it is committed to the repository.

### npm scripts

| Command | What it does |
| --- | --- |
| `npm install` | Installs dependencies from `package.json` and `package-lock.json`. |
| `npm run build` | Builds the production bundle (`webpack --mode=production`). |
| `npm run dev` | Builds in development mode with source maps. |
| `npm run watch` | Rebuilds automatically whenever a source file changes. |
| `npm test` | Placeholder only. No tests exist yet, so it exits with an error. |

Source maps are generated only in development mode (see `webpack.config.js`). The `dev` script sets that mode; `watch` does not set a mode, so it uses webpack's default.

---

## Load the extension in a browser

1. Run `npm run build` from the project root.
2. Open the extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
3. Turn on **Developer mode**.
4. Click **Load unpacked**.
5. Select the project's `dist` folder.
6. (Optional) Pin Carbon Trigger to the toolbar, then click its icon to open the popup.

After rebuilding, click the **reload** button for the extension on the extensions page so the browser picks up your changes.

---

## Using the popup

### First-time setup

1. Open the popup.
2. Choose a **Zone** from the drop-down list.
3. Enter your **India Energy Maps API key**.
4. Click **Submit**.

Validation rules:

- The zone must be one of the five supported values.
- The API key must be at least **20 characters** (spaces at the ends are ignored). This only checks the length; the API itself decides whether the key is actually valid.
- The key field is hidden by default. Click **Show** / **Hide** to reveal or mask it.

### Returning users

Your API key and zone are saved in the browser. The next time you open the popup it loads them and shows a reading straight away: a fresh cached value is shown instantly, otherwise the extension contacts the API.

Click **Change region** to remove the saved key and zone and return to the setup form. This also resets the toolbar dot to green. It does **not** delete cached readings or history.

### What you can see

| State | What happens |
| --- | --- |
| **Live data** | A successful API response is shown, then saved to the cache and history. The note reads "Live data, fetched …". |
| **Cached data** | A cached reading less than 30 minutes old is shown without a network request. |
| **Older cached data** | If a refresh fails but an older cached reading exists, that reading is shown with a notice that live data is unavailable. |
| **Error** | If the request fails and no cached reading exists, an error message is shown. |
| **Loading** | A progress bar shows the current attempt, including a countdown during retries. |

The extension **does not poll the API in the background**. It fetches data only when a returning user opens the popup or when the setup form is submitted.

---

## How it works

```mermaid
flowchart TD
    A[Popup opens] --> B{Saved key and valid zone?}
    B -- No --> C[Show setup form and green icon]
    B -- Yes --> D{Fresh cache under 30 min?}
    D -- Yes --> H[Show cached reading]
    D -- No --> E[Fetch from API with retries]
    E -- Success --> F[Save to cache and history]
    F --> G[Show live reading]
    E -- Failure --> I{Older cache available?}
    I -- Yes --> J[Show older reading with notice]
    I -- No --> K[Show error message]
    G --> L[Popup sends color to service worker]
    H --> L
    J --> L
    L --> M[Service worker redraws toolbar dot]
```

In plain terms: the **popup** (`index.html` + `main.js`) does all the fetching and displaying. When it has a reading, it works out a color and sends a message to the **background service worker** (`background.js`), whose only job is to redraw the toolbar dot. A service worker is used because Manifest V3 extensions cannot keep a normal background page running.

---

## Data source and API requests

The extension calls the India Energy Maps carbon-intensity endpoint:

```text
GET https://api.energymap.in/developer/v1/carbon-intensity/by-zone
```

| Query parameter | Value | Purpose |
| --- | --- | --- |
| `zone` | The selected zone | Chooses the regional data. |
| `hours` | `0` | Requests the latest value. |
| `factors` | `lifecycle` | Uses lifecycle carbon-intensity factors. |

The API key is sent in the `X-API-Key` request header. Each request times out after **15 seconds**.

### Reading the response

`src/api.js` is tolerant of several response layouts. It looks for the data in the response itself, in a `data` field, in the first item of an array, or in an `items` array, and accepts several field names for each value:

- **Carbon intensity** (required): for example `carbonIntensity`, `carbon_intensity`, `gco2_per_kwh`, `value` or `kg_co2e_per_mwh`. A response without a finite numeric carbon intensity is rejected as "Unexpected API response shape" and is **not** retried.
- **Fossil-fuel percentage** (optional): for example `fossilFuelPercentage`, `fossil_share_pct` or `fossil_fuel_share`. If none is present, the extension adds up the `thermal`/`coal` and `gas` shares from the fuel mix when they exist.

The carbon intensity is displayed rounded to a whole number, and the fossil-fuel percentage to two decimal places (one decimal place in the history list). If the API does not provide a fossil-fuel share, the popup says so.

### Error messages

| Situation | Message shown |
| --- | --- |
| HTTP 401 / 403 | The API key was rejected. |
| HTTP 400 / 404 | No data for the requested region. |
| HTTP 429 | Rate limit reached; try again in a few minutes. |
| Network error | The API could not be reached; check the extension's network permissions. |
| Anything else | Could not reach the service after 4 attempts. |

---

## Retry behavior

The client makes **at most 4 attempts** (one initial request plus up to three retries). It retries only temporary problems:

- Network failures and timeouts
- HTTP 408 (request timeout)
- HTTP 429 (too many requests)
- HTTP 5xx (server errors)

Other 4xx responses (such as a rejected key) and malformed responses are **not** retried, because they would fail again.

| Setting | Value |
| --- | --- |
| Base delay | 1 second, doubling each retry (1 s, 2 s, 4 s) |
| Jitter | Up to 250 ms of random extra delay |
| Maximum delay | 15 seconds |
| `Retry-After` header | Honored when it is a number, up to the 15-second maximum |

If the popup is reset or a newer request starts while waiting, the old request is cancelled and its result is never shown.

---

## Caching, history and local data

The extension uses the browser's `localStorage` for credentials, cache and history.

| Data | Storage key | Behavior |
| --- | --- | --- |
| API key | `apiKey` | Saved after a valid form submission; removed by **Change region**. |
| Selected zone | `regionName` | Saved together with the API key. |
| Cache | `carbonCache:<ZONE>` | One entry per zone (zone name in uppercase). Holds the fetch time, expiry time and data. |
| History | `carbonHistory` | Newest first, maximum 20 entries. |

Details:

- A cache entry is **fresh for 30 minutes**. Expired entries are kept so they can be used as a fallback if a refresh fails.
- Only successful **network** fetches are added to the history. Cache hits are not.
- The popup shows the 10 most recent history entries.
- Unreadable or malformed stored entries are ignored rather than crashing the popup.
- If a `localStorage` write fails (for example the quota is full), the failure is logged and the popup keeps working.
- **Change region** clears only the key and zone, not the cache or history.

---

## Toolbar indicator

The toolbar icon is a colored dot drawn by the background service worker using `OffscreenCanvas`. It is green when the extension is installed, when the browser starts, and after **Change region**. Whenever the popup shows a reading, it updates the dot.

The color is the one belonging to the **nearest reference value** on the scale below. It is not a smooth gradient, and if two reference values are equally close, the lower one wins.

| Reference intensity (g/kWh) | Color |
| ---: | --- |
| 0 | Green `#2AA364` |
| 150 | Yellow `#F5EB4D` |
| 600 | Brown `#9E4229` |
| 750 | Dark brown `#381D02` |
| 800 | Dark brown `#381D02` |

For example, a reading of 400 g/kWh is closer to 600 than to 150, so the dot turns brown.

---

## Project structure

```text
.
├── src/
│   ├── index.js        Webpack entry point; starts the app
│   ├── app.js          App flow: startup, submit, load, cache fallback, reset
│   ├── api.js          API call, response parsing, retries, cancellation
│   ├── storage.js      localStorage: credentials, cache, history
│   ├── ui.js           All page changes: views, validation feedback, rendering
│   ├── icon.js         Intensity to color, messages to the service worker
│   ├── validation.js   Pure validation helpers
│   ├── config.js       Shared constants and settings
│   └── types.js        JSDoc type definitions (no runtime code)
├── dist/
│   ├── manifest.json   Manifest V3 definition
│   ├── index.html      Popup markup
│   ├── styles.css      Popup styling (supports light and dark mode)
│   ├── background.js   Service worker that draws the toolbar dot
│   ├── main.js         Generated popup bundle (do not edit by hand)
│   └── images/         icon-128.png (toolbar/store icon), icon-300.png (logo), plants-people.png (popup artwork)
├── release/            ZIP package of the extension for Microsoft Edge Add-ons
├── webpack.config.js   Webpack settings (source maps in development only)
├── package.json        Scripts, dependencies, Node/npm requirements
└── package-lock.json   Locked dependency versions
```

### Source modules

| File | Responsibility |
| --- | --- |
| `src/index.js` | Entry point. Starts the popup and re-exports a few pure helpers for future unit tests. |
| `src/app.js` | Coordinates startup, form submission, loading, result display, cache fallback and reset. Contains no low-level storage, network or page code. |
| `src/api.js` | Calls the API, parses several response shapes, applies retry/backoff and supports cancelling superseded requests. Knows nothing about the page. |
| `src/storage.js` | The only file that reads or writes `localStorage`. |
| `src/ui.js` | The only file that touches the page. Builds the progress bar, data-source note and history list, switches views, validates the form and renders results. |
| `src/icon.js` | Maps intensity to a color and asks the service worker to redraw the dot. Safe to call outside an extension. |
| `src/validation.js` | Pure functions for checking API keys, zones, carbon data and cache entries. |
| `src/config.js` | Every setting in one place: storage keys, zones, API URL, timeouts, retries, cache lifetime, history limits and the color scale. |
| `src/types.js` | Shared JSDoc typedefs such as `CarbonData`, `CacheEntry` and `HistoryEntry`. |

### Dependencies

| Package | Type | Purpose |
| --- | --- | --- |
| `axios` | Runtime | Makes the HTTP request to the API. |
| `webpack`, `webpack-cli` | Development | Bundle `src/` into `dist/main.js`. |

---

## Privacy

Carbon Trigger has a privacy policy, which is also provided to the Microsoft Edge Add-ons store. In short:

- Your **API key and zone are stored only in your browser**, on your device.
- Your API key is sent **only to India Energy Maps** (`api.energymap.in`) to fetch carbon-intensity data.
- The extension **collects no personal information** and has no analytics or tracking.
- It does **not** read your browsing activity or the pages you visit.
- Nothing is sent to the developer.

Choosing **Change region** removes your saved key and zone. Cached readings and history remain in your browser until you clear the extension's data or remove the extension.

## Permissions and API-key handling

The manifest requests a single host permission, `https://api.energymap.in/*`, which is the only server the extension talks to. It does not execute remotely hosted code.

Your API key is stored in the extension's `localStorage` and sent only to India Energy Maps in a request header. **Browser local storage is not encrypted.** Do not share a browser profile that contains your key, and revoke or replace the key with the provider if you think it has been exposed.

---

## Publishing to the stores

The `release` folder contains a ZIP package of the extension, ready to upload to the **Microsoft Edge Add-ons** store. It is a ZIP of the contents of `dist`, so `manifest.json` sits at the root of the ZIP.

To publish (or publish an update):

1. Run `npm run build` so `dist/main.js` is up to date.
2. Increase the `version` in `dist/manifest.json`. Every new submission needs a higher version than the last.
3. Create a new ZIP of the **contents** of `dist` (not the `dist` folder itself) and place it in `release`.
4. Upload the ZIP in the [Microsoft Edge Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/public/login). A developer account is required, and submissions are reviewed before they go live.
5. In the store listing, add screenshots and a support contact, add your privacy policy URL, and disclose that the API key is stored locally and sent directly to India Energy Maps. Justify the `https://api.energymap.in/*` host permission.

The same ZIP can also be submitted to the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole), since both browsers use Chromium and Manifest V3.

Because the extension stores an API key and calls an external service, the store listing needs a public privacy policy URL. Use the same policy link in the privacy section of the store submission.

---

## Testing and verification

There is no automated test suite yet, and `npm test` is a placeholder that exits with an error. The available check is:

```sh
npm run build
```

### Manual smoke test

Load `dist` as an unpacked extension and check that:

1. The setup form accepts a supported zone and a long-enough key.
2. An invalid zone or a too-short key shows validation feedback.
3. A valid response shows carbon intensity and, when provided, the fossil-fuel percentage.
4. The toolbar dot changes color after a reading is shown.
5. Reopening the popup uses a fresh cache entry when one exists.
6. After the cache expires, a successful fetch updates the result and the history.
7. A failed refresh shows an older cached reading when one exists.
8. **Change region** clears the saved key and zone and returns to setup.

Use a test API key only for live smoke tests. Future automated tests should mock the API and the browser extension APIs instead of using a real key or the live network. The pure helpers re-exported from `src/index.js` (`isValidApiKey`, `isValidRegionCode`, `isValidCacheEntry`, `isCacheFresh`, `isRetryableError`, `getRetryDelay`, `formatAge`, `getColorForIntensity`) are good first candidates.

---

## Troubleshooting

| Symptom | Possible cause or fix |
| --- | --- |
| "The API key was rejected" | Check the key is active and typed correctly. The form only checks its length. |
| "No data for the region you requested" | Check the selected zone and try again later. |
| Rate-limit message | The API returned HTTP 429. Wait a few minutes. Temporary failures are retried automatically. |
| An older reading appears | The latest request failed, so a retained cache entry is shown with its age. |
| "The Energy Maps API could not be reached" | Check your connection and that the browser can reach `api.energymap.in`. |
| My code changes don't appear | Run `npm run build`, then reload the extension on the extensions page. |
| The toolbar icon stays green | Open the popup and let a reading load. Green is the default after install, browser start and **Change region**. |

---

## License and acknowledgements

Released under the **MIT** license, as declared in `package.json`.

Built as part of Microsoft's [Web Development for Beginners](https://github.com/microsoft/Web-Dev-For-Beginners) curriculum.

The toolbar-dot idea was inspired by the [Energy Lollipop extension](https://energylollipop.com/).