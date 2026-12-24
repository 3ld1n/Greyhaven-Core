# Greyhaven Core

**0.1.0-alpha.1 · Observe** is a read-only SillyTavern UI extension. It answers one question. Can Core follow host changes and coexist with the existing UI without participating in roleplay?

Open **Extensions → Greyhaven Core → Observe** on a disposable test installation. The panel displays connection status, chat type, card and group counts, whether a persona label is present, detected event hooks, listener count and refresh count. It starts collapsed. Tap **Refresh status** for a fresh reading.

See [installation, tests and rollback](docs/test-runbook.md) and [architecture decisions](docs/decisions.md).

## Scope

No runtime packages, build step, server plugin, API key, model, database or other Greyhaven extension is required. Core never calls legacy extensions, stores a world, reads message bodies, writes settings or adds prompt text. Existing extensions may independently do these things. The adapter checks for a nonempty persona label without retaining or displaying the label. Counts reflect host arrays. They do not imply working identity resolution.

## Development

- Run `node --test tests/*.test.js` from the repository root using a recent Node version (tested with 24). No dependency installation is necessary.
- For a visual fixture, serve only this project locally with `python3 -m http.server 8364 --bind 127.0.0.1`. Open [the synthetic test](http://127.0.0.1:8364/tests/browser.html) on that computer. Stop the local server with Ctrl+C. Never load the test script into an actual host.
- Production imports start at `index.js`. Only `src/adapters/sillytavern/host.js` reads the host API. The portable controller receives a sanitized binding. The UI renders fixed labels and primitive values using text nodes.
- Keep real data, personal identifiers, saved roleplay exports, tokens and private addresses out of source, fixtures, commits and logs.

This is a private development build. Auto-update is off. No standalone application or migration is included.
