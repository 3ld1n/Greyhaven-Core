# Greyhaven Core 0.1.0-alpha.1 · SillyTavern test guide

**Goal** — Confirm that one small Observe panel follows chat and persona changes while your other extensions keep working. No model connection, generation, roleplay messages, server plugin or API keys are needed. The panel cannot create a world, import a character or save a game in this version.

## 1. Set up a safe test

Use the computer or server that runs SillyTavern for file installation. If you normally use your iPhone to play, the phone only needs the test site's address after installation.

1. Use a separate SillyTavern installation with its own data directory, test account and browser profile. Match your normal version. Never point this copy at your active data directory or media folders. Avoid sharing the same browser origin with your live world. Keep your existing server and its network settings unchanged.
2. Start with two generic test cards, two personas and a group containing both cards. Use no real names or personal data. Prepare one solo chat and one group chat in advance. Leave model connections off. Start with third-party extensions disabled on the test copy.
3. Before using a copy of valuable data, confirm a private backup can be restored. Include the actual host user data, chats, cards, personas, extension files, settings, media and plugin data. Phone can hold local attachments and reference images in browser IndexedDB on each device. A server backup alone does not verify those. Never clear site data as a troubleshooting step.
4. Before adding Core, run through the chat switches once. Note any existing errors, pauses or UI quirks. For the later compatibility test, compare equivalent copies with the other extensions enabled, once without Core and once with it. Some older extensions can write settings or migrate information when opened.

## 2. Install from the ZIP

1. Extract the ZIP on the host computer. Open the extracted **Greyhaven-Core** folder. Its first level should contain **manifest.json**, **index.js**, **style.css** and **src**. Keep the folder together.
2. Stop the disposable server, then locate its active user folder under the configured data directory. The usual per-user destination is `data/<user-handle>/extensions/Greyhaven-Core/`. Replace the placeholder with the actual folder name. For example, use `data/default-user/extensions/Greyhaven-Core/` only if that is your test account. If the destination already exists, stop and preserve it before proceeding.
3. Copy the folder into that user's **extensions** directory. If you use a remote server, transfer the folder with your normal private file manager or SFTP. Check that **manifest.json** is directly inside **Greyhaven-Core**. Avoid an extra nested directory. Leave other extension folders untouched.
4. Start the test server. Open the test instance and reload the page. In the top bar open **Extensions** (the stacked blocks icon). Look under the extension settings, including the second column on desktop. Scroll down on mobile. If it is disabled in **Manage extensions**, enable **Greyhaven Core** on the copy and reload.
5. Expand **Greyhaven Core** with the **Observe** badge. Check for **v0.1.0-alpha.1 · Read-only diagnostics**. There is no separate wand button, chat popup or phone app.

A private GitHub repository is optional for these steps. Do not paste a token into an extension installer URL. A manual copy is sufficient.

Reference · [Official SillyTavern UI extension documentation](https://docs.sillytavern.app/for-contributors/writing-extensions/)

## 3. Check the panel

| Reading | Expected meaning |
| --- | --- |
| Host | **Connected** when context and both main event hooks are available. This status says nothing about model connectivity. |
| Chat | **Solo** for an individual chat, **Group** for a group, **None** when the host provides no active chat ID. **Unresolved** means a reliable type could not be determined. |
| Persona label | **Yes** means the host supplies a nonempty user label. Switching between two valid personas usually leaves this at Yes. This does not prove identity linking. |
| Character cards / Groups | Current host array sizes. Counts may differ from a filtered list. Private names never appear. |
| Chat events / Persona events | Both should say **Yes** on a compatible host. |
| Active listeners | A positive number on a connected host. It depends on the host version. It should stay stable during repeated switches. |
| Last update / Refresh count | The last recognized event category and a temporary counter. A host action can emit several events. The panel may combine them. |

## 4. Run the acceptance checks

| Check | Action | Pass condition |
| --- | --- | --- |
| 1 · Load | Open the panel twice. | One panel, expected version, readable fields and no repeating errors. |
| 2 · Manual | Let the host settle and tap **Refresh status** once. | Last update becomes **Manual**, count rises by one and listener count stays stable. |
| 3 · Chats | Go from solo to group and back. Reopen the settings panel after each switch without using Refresh. | **Solo → Group → Solo** automatically. The refresh count increases. |
| 4 · Persona | Remain in the same chat. Note the count, then switch the test persona. | Count rises automatically. Last update may show **Persona** or a subsequent host signal. Neither persona name is shown. |
| 5 · Repetition | Alternate chats five times. Collapse and reopen the section. | Still one panel. No growing listener count, missing controls or continuous refresh when idle. |
| 6 · Reload | Reload the test page twice and open the panel again. | One panel returns with a fresh counter. Startup events can make the initial count greater than one. Test chats remain intact. |
| 7 · Coexistence | On the disposable copy repeat with Life, Phone, Wardrobe, Motion and the mobile UI enabled. Open and close their existing controls. Do not initiate paid actions. | Clock, Phone, outfit UI, Motion controls, composer, group picker and scrolling behave like the control run. No automatic reply or Core prompt. |
| 8 · iPhone | Open the isolated instance through your existing private access method. Repeat checks 2–4 in portrait. | Text fits, the button is tappable and returning to chat keeps the composer usable. |
| 9 · Rollback | Disable only Core in the test instance and reload. | The panel disappears. Other controls and saved test data remain available. |

If you have desktop developer tools, compare console warnings and Network activity against the baseline. Loading the extension files is expected. Core should initiate no application requests, generation, metadata or settings saves. The host and older extensions can make their own requests. Check the initiator before attributing a change. Do not share raw console logs, requests, exports or credentials.

## 5. Troubleshooting and recovery

- **No panel** — Check the test user folder, direct manifest location, extension list and browser console. Look for a missing module or CSS file. Reload once. Never reinstall the other extensions to solve this.
- **Unavailable** — Host context was absent or threw an error. Wait for startup, then tap **Refresh status** to reconnect.
- **Limited** — One of the primary events or its listener cleanup method is missing. Try a manual refresh, then record the host build and the two event flags. Manual refresh alone does not pass automatic switching.
- **Something changed unexpectedly** — Stop testing. Disable Core and reload. If the UI cannot open, stop only the test server, move the Core folder outside its extensions directory, then restart that copy. Preserve the test copy for comparison and leave the live installation alone.

## 6. Report back

Copy just these lines, omitting any private information.

- SillyTavern version and browser
- Core version and Host status
- Chat events / Persona events
- Listener count before and after five switches
- Manual refresh, solo/group switch and persona switch — pass or fail
- Reload, other extensions, iPhone layout and rollback — pass, fail or untested
- First failing step and a redacted error message, if any

Use the result to decide whether alpha.1 needs a fix. Alpha.2 will test synthetic identity linking and shared normal-session state in memory only. Details are in the included decisions document.
