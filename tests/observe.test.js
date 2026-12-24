import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync, readdirSync } from 'node:fs';
import { createHost, findSettingsRoot } from '../src/adapters/sillytavern/host.js';
import { createGreyhaven } from '../src/core/context.js';

function fixture() {
    const bus = new EventEmitter();
    let raw = { characterId: 0, groupId: null, chatId: 'hidden-chat', name1: 'hidden-label',
        characters: [{ name: 'hidden-card' }], groups: [], eventSource: bus,
        eventTypes: { CHAT_CHANGED: 'c', PERSONA_CHANGED: 'p', APP_READY: 'r', MESSAGE_SENT: 'm' } };
    const calls = [];
    const host = createHost(() => raw);
    const core = createGreyhaven(host);
    return { host, bus, core, calls, raw, set: next => { raw = next; },
        start: () => core.start(v => calls.push(v)) };
}

test('manifest, package and UI agree, with no runtime dependencies', () => {
    const m = JSON.parse(readFileSync('manifest.json'));
    const pkg = JSON.parse(readFileSync('package.json'));
    assert.equal(m.version, pkg.version);
    assert.equal(m.auto_update, false);
    assert.equal(pkg.private, true);
    assert.deepEqual(m.dependencies, []);
    assert.equal(pkg.dependencies, undefined);
    assert.ok(readFileSync(m.js, 'utf8').includes("'" + m.version + "'"));
    assert.ok(readFileSync(m.css, 'utf8').includes('#greyhaven-core-observe'));
});

test('domain works without DOM or host globals and accepts a portable fake', () => {
    const fake = { readBinding: () => ({ connected: true, chat: 'None' }),
        capabilities: () => ({ listeners: 0 }), onBindingChange() {}, dispose() {} };
    const core = createGreyhaven(fake);
    core.start(() => {});
    assert.equal(core.getContext().status, 'Limited');
    core.dispose();
    assert.equal(core.getContext(), undefined);
});

test('redacts labels and IDs, counts cards without opening their contents', () => {
    const f = fixture();
    const forbidden = [];
    for (const key of ['chat', 'chatMetadata', 'extensionSettings', 'generateRaw', 'setExtensionPrompt',
        'saveSettingsDebounced', 'saveMetadataDebounced', 'accountStorage', 'saveChat']) {
        Object.defineProperty(f.raw, key, { get() { forbidden.push(key); throw Error(); } });
    }
    Object.freeze(f.raw);
    f.start();
    const v = f.core.getContext();
    assert.equal(v.status, 'Connected');
    assert.equal(v.chat, 'Solo');
    assert.equal(v.cards, 1);
    assert.equal(v.personaLabel, true);
    assert.ok(Object.isFrozen(v));
    assert.doesNotMatch(JSON.stringify(v), /hidden/);
    assert.deepEqual(forbidden, []);
    assert.equal(f.bus.listenerCount('m'), 0);
});

test('fresh context, latest signal wins, chat ID zero and group precedence', async () => {
    const f = fixture();
    f.start();
    f.bus.emit('c', { message: 'hidden' });
    f.set({ ...f.raw, getCurrentChatId: () => 0, groupId: 0, groups: [{}] });
    f.bus.emit('p', 'hidden');
    await Promise.resolve();
    assert.equal(f.calls.length, 2);
    assert.equal(f.calls[1].chat, 'Group');
    assert.equal(f.calls[1].signal, 'Persona');
    assert.equal(f.calls[1].groups, 1);
    assert.doesNotMatch(JSON.stringify(f.calls), /hidden/);
});

test('no active chat and ambiguous owner never imply a solo character', () => {
    const f = fixture();
    f.raw.getCurrentChatId = () => null;
    assert.equal(f.host.readBinding().chat, 'None');
    f.set({ chatId: 'opaque', characterId: -1 });
    assert.equal(f.host.readBinding().chat, 'Unresolved');
});

test('duplicate event values, remount, immediate ready and queued disposal', async () => {
    const f = fixture();
    f.raw.eventTypes.CHAT_LOADED = 'c';
    const on = f.bus.on.bind(f.bus);
    f.bus.on = (key, fn) => { on(key, fn); if (key === 'r') fn(); };
    f.start();
    f.start();
    await Promise.resolve();
    assert.equal(f.bus.listenerCount('c'), 1);
    assert.equal(f.calls.length, 2);
    assert.equal(f.core.getContext().listeners, 3);
    f.bus.emit('c');
    f.core.dispose();
    f.core.dispose();
    f.bus.emit('p');
    await Promise.resolve();
    assert.equal(f.calls.length, 2);
    assert.deepEqual(f.bus.eventNames(), []);
});

test('missing and throwing contexts fail safely, manual refresh reconnects', () => {
    const f = fixture();
    f.set(null);
    f.start();
    assert.equal(f.core.getContext().status, 'Unavailable');
    f.set({ getCurrentChatId() { throw Error('hidden'); } });
    f.core.refresh();
    assert.equal(f.core.getContext().status, 'Unavailable');
    f.set(f.raw);
    f.core.refresh();
    assert.equal(f.core.getContext().status, 'Connected');
    assert.equal(f.core.getContext().revision, 3);
    assert.equal(f.core.getContext().signal, 'Manual');
});

test('unremovable or partially failing listeners never accumulate', () => {
    const f = fixture();
    f.set({ ...f.raw, eventSource: { on() { assert.fail(); } } });
    f.start();
    assert.equal(f.core.getContext().status, 'Limited');
    f.set(f.raw);
    const on = f.bus.on.bind(f.bus);
    f.bus.on = (k, fn) => { on(k, fn); if (k === 'p') throw Error(); };
    f.core.refresh();
    assert.deepEqual(f.bus.eventNames(), []);
    assert.equal(f.core.getContext().listeners, 0);
});

test('supports off-only emitters and older settings container', () => {
    const f = fixture();
    f.raw.eventSource = { on: f.bus.on.bind(f.bus), off: f.bus.off.bind(f.bus) };
    f.start();
    assert.equal(f.bus.listenerCount('p'), 1);
    f.core.dispose();
    assert.deepEqual(f.bus.eventNames(), []);
    assert.equal(findSettingsRoot({ getElementById: id => id === 'extensions_settings' ? 1 : null }), 1);
});

test('production modules have no storage, prompt, generation or data transport calls', () => {
    const files = ['index.js', ...readdirSync('src', { recursive: true })
        .filter(file => file.endsWith('.js')).map(file => 'src/' + file)];
    for (const file of files) {
        const source = readFileSync(file, 'utf8');
        assert.doesNotMatch(source, /\b(indexedDB|localStorage|sessionStorage|fetch|WebSocket|XMLHttpRequest|sendBeacon|setExtensionPrompt|generateRaw|saveSettingsDebounced|saveMetadataDebounced|chatMetadata|extensionSettings|innerHTML|MutationObserver|setInterval)\b/);
        if (!file.includes('/adapters/')) assert.doesNotMatch(source, /\b(SillyTavern|eventSource|eventTypes)\b/);
    }
});
