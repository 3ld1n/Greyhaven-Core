// Never subscribe to generation, message, prompt or legacy extension events.
const signals = {
    APP_READY: 'Ready',
    CHAT_CHANGED: 'Chat', CHAT_LOADED: 'Chat', CHAT_CREATED: 'Chat',
    CHAT_RENAMED: 'Chat', CHAT_DELETED: 'Chat', GROUP_CHAT_CREATED: 'Chat',
    GROUP_UPDATED: 'Group',
    PERSONA_CHANGED: 'Persona', PERSONA_UPDATED: 'Persona', PERSONA_RENAMED: 'Persona',
    PERSONA_CREATED: 'Persona', PERSONA_DELETED: 'Persona',
    CHARACTER_EDITED: 'Character', CHARACTER_RENAMED: 'Character',
    CHARACTER_DELETED: 'Character', CHARACTER_DUPLICATED: 'Character',
};

const hasRef = value => (typeof value === 'string' && value.trim().length > 0)
    || (Number.isSafeInteger(value) && value >= 0);
const count = list => Array.isArray(list) ? list.length : null;

export function findSettingsRoot(doc) {
    return doc.getElementById('extensions_settings2') ?? doc.getElementById('extensions_settings');
}

/** @returns {import('../../ports/host.js').HostAdapter} */
export function createHost(read = () => globalThis.SillyTavern?.getContext?.()) {
    const removers = new Map();
    const active = new Set();
    let epoch = 0;

    function dispose() {
        epoch++;
        for (const remove of removers.values()) {
            try { remove(); } catch { /* A detached emitter cannot reactivate this epoch. */ }
        }
        removers.clear();
        active.clear();
    }

    function readBinding() {
        try {
            const ctx = read();
            if (!ctx || typeof ctx !== 'object') throw new Error();
            const id = typeof ctx.getCurrentChatId === 'function' ? ctx.getCurrentChatId() : ctx.chatId;
            const chat = !hasRef(id) ? 'None' : hasRef(ctx.groupId) ? 'Group'
                : hasRef(ctx.characterId) ? 'Solo' : 'Unresolved';
            return Object.freeze({
                connected: true, chat, cards: count(ctx.characters), groups: count(ctx.groups),
                personaLabel: typeof ctx.name1 === 'string' && ctx.name1.trim().length > 0,
            });
        } catch {
            return Object.freeze({ connected: false, chat: 'Unresolved', cards: null,
                groups: null, personaLabel: false });
        }
    }

    function onBindingChange(handler) {
        dispose();
        const current = epoch;
        try {
            const ctx = read();
            const bus = ctx?.eventSource;
            const remove = bus?.removeListener ?? bus?.off;
            if (typeof bus?.on !== 'function' || typeof remove !== 'function') return;
            for (const [key, signal] of Object.entries(signals)) {
                const event = ctx.eventTypes?.[key];
                if (typeof event !== 'string' || !event || removers.has(event)) continue;
                const listener = () => { if (current === epoch) handler(signal); };
                removers.set(event, () => remove.call(bus, event, listener));
                bus.on(event, listener);
                active.add(key);
            }
        } catch {
            dispose();
        }
    }

    return {
        readBinding, onBindingChange, dispose,
        capabilities: () => Object.freeze({
            chat: active.has('CHAT_CHANGED'), persona: active.has('PERSONA_CHANGED'),
            listeners: removers.size,
        }),
    };
}
