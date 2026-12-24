# Architecture decisions · 0.1.0-alpha.1

## 001 · Observe before integrating

Some legacy getters can persist data. Core subscribes only to host lifecycle and binding changes. It never calls a legacy getter, handles a generated action or maps a persona. The automated tests use synthetic values and traps for unintended access.

## 002 · Keep the host behind an adapter

Host names, context fields, event mapping and selection of the settings container live in the adapter. The portable controller exposes an immutable diagnostic projection through getContext(). The UI owns only its panel. No public global API is installed.

## 003 · Dispose before replacing

Event subscriptions require a matching removal method. Unsupported hosts can still show manual readings. The adapter invalidates old callbacks and the controller coalesces same-turn notifications. The previous panel disposes its own listeners before a replacement mounts. A bounded startup retry handles a late settings container. There is no recurring poll or page-wide observer.

## 004 · No persistence in this release

Refresh counts are session-local diagnostics and start over on reload. Future state must use a separate store and a deliberate test mode. Normal sessions will share a world while experimental sessions will fork a checkpoint. Those semantics require new tests before implementation reaches private data.

## Next candidate · 0.1.0-alpha.2

Gate on successful copied-host smoke tests first. Add only a user-triggered, memory-only fixture with two synthetic aliases, one character ID, two sessions, a shared test world, a validated marker and scope-filtered events. Keep Observe as the default. No legacy linking, generation, browser database or live edits.

Acceptance checks

1. Link the two explicit aliases. Reordering a list retains one ID. An ambiguous or already claimed alias is rejected.
2. Record one marker in A and open B. Both show the same world revision and character. B starts with an empty context.
3. Resend the exact command. The original receipt returns and the event count stays at one. Reject changed payloads that reuse its ID.
4. Reject stale revisions, stale sessions, other-world commands and unknown actors without side effects. Only the intended listener receives the committed event.
5. Leave the fixture or reload. All synthetic state disappears. Refresh Observe and repeat the alpha.1 regression checks.

Versioned persistence, snapshot forks and restore testing remain a separate alpha.3 decision.
