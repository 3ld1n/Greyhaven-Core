// Isolated fixture. Never import this file in the extension.
const result = document.getElementById('result');
const check = (ok, label) => { if (!ok) throw new Error(label); };
const field = key => document.querySelector('[data-field="' + key + '"]').textContent;
const events = new EventTarget();
const registered = new Set();
let touches = 0;
const guard = () => { touches++; throw Error('unexpected access'); };
const context = {
    characterId: 0, groupId: null, chatId: 'hidden-chat', name1: 'hidden-persona',
    characters: [{ name: 'hidden-name' }], groups: [{}],
    eventTypes: { CHAT_CHANGED: 'chat', PERSONA_CHANGED: 'persona', GROUP_UPDATED: 'group' },
    eventSource: {
        on(key, fn) { registered.add(fn); events.addEventListener(key, fn); },
        removeListener(key, fn) { registered.delete(fn); events.removeEventListener(key, fn); },
    },
    generateRaw: guard, setExtensionPrompt: guard, saveSettingsDebounced: guard,
    saveMetadataDebounced: guard, saveChat: guard,
    get chat() { return guard(); }, get chatMetadata() { return guard(); },
    get extensionSettings() { return guard(); },
};
try {
    check(!globalThis.SillyTavern, 'requires an isolated page');
    globalThis.SillyTavern = { getContext: () => context };
    const entry = await import('../index.js');
    const panel = () => document.getElementById('greyhaven-core-observe');
    check(field('status') === 'Connected' && field('chat') === 'Solo', 'first render');
    panel().querySelector('button').click();
    check(field('signal') === 'Manual' && field('revision') === '2', 'manual refresh');
    context.groupId = 0;
    events.dispatchEvent(new Event('chat'));
    await Promise.resolve();
    check(field('chat') === 'Group', 'group switch');
    events.dispatchEvent(new Event('persona'));
    await Promise.resolve();
    check(field('signal') === 'Persona', 'persona switch');
    entry.start();
    await import('../index.js?second');
    check(document.querySelectorAll('#greyhaven-core-observe').length === 1, 'single panel');
    check(registered.size === 3, 'one listener per host event');
    const second = await import('../index.js?second');
    second.dispose();
    check(!panel() && registered.size === 0, 'full cleanup');
    entry.start();
    panel().open = true;
    check(!panel().textContent.includes('hidden') && !touches, 'read-only and redacted');
    check(panel().scrollWidth <= panel().clientWidth + 1, 'narrow layout');
    result.textContent = 'PASS · 9 browser checks';
} catch (err) {
    result.textContent = 'FAIL · ' + err.message;
    throw err;
}
