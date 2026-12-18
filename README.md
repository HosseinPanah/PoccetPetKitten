# PocetPetKitten

A local-first pixel-art virtual kitten game. Adopt a companion, care for their needs, explore the bedroom, and keep a life journal.

## Run

Serve this folder over HTTP on localhost or deploy it to any static HTTPS host. ES modules and service workers require a web origin. Opening index.html directly from the filesystem is unsupported.

With Node.js 22 or newer installed, run:

```
node tools/serve.mjs
```

Open http://localhost:8080. An alternative port can be passed as the first argument. Node is only used for the optional local server, tests and art generation. The game itself uses HTML, CSS, JavaScript and Canvas 2D with no dependencies.

On a supported browser, use its install-app option. After the first successful load and service-worker installation, the app can be played offline. The service worker requires HTTPS or localhost.

## Care

Use Bed, Food, Water, Toilet, Play and Pet to care for your cat. Click objects in the scene to open their controls. Food is finite and the pantry can be collected once per 24 hours. Water is consumed automatically when clean and available. Sleep restores energy. Neglected hunger and thirst independently damage health. A death is permanent and the life stays in the journal. You may adopt another cat afterward.

The game uses UTC elapsed timestamps for aging and care, including while closed. One real day equals one game day. System-clock changes can affect elapsed-time calculations. Backward clock changes do not process time twice. Small changes do not trigger special penalties.

The journal stores up to eight photos per life. Settings provides music and sound controls, display options, language selection, notifications, fullscreen where supported, and JSON backup tools. Persian interface translation covers core controls; some descriptive text remains in English.

## Saves and privacy

IndexedDB stores lives, memories and photos on this browser and origin. Preferences use localStorage. Nothing is uploaded. Clearing site data, uninstalling an app, changing browsers or changing the host can make saves unavailable. Export a JSON backup from Settings and use Import backup to restore it. Import replaces the current local save after confirmation. The previous valid save is retained locally for corruption recovery.

Notifications require permission and depend on browser and operating-system support. They are checked while the app runs or resumes and are not guaranteed when the app is closed.

## Development

```
node --test tests/*.test.js
node tools/art.mjs
```

The art generator recreates the original PNG bedroom, transparent scene elements, tilemap, coat-specific sprite sheets, icons and animation metadata. The source graphics are deterministic. Tests use Node's built-in test runner. For time simulation, tests pass explicit timestamps to the simulation functions; no accelerated clock is available in normal play. The optional browser smoke test runs with Microsoft Edge on Windows using `node tests/browser-smoke.mjs`. Set EDGE_PATH to use another compatible Chromium executable.

## Files

- `src/` contains the simulation, rendering, interface, audio and storage modules.
- `assets/` contains original pixel art and animation metadata.
- `tools/` contains the optional server and artwork generator.
- `service-worker.js` caches the local game for offline use.
- `tests/` contains automated simulation and validation tests.


