import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';

// Minimal document substitute. Layout and browser styling require the browser fixture.
class Element extends EventTarget {
    children = [];
    dataset = {};
    constructor(tag, owner) {
        super();
        this.tag = tag;
        this.ownerDocument = owner;
    }
    append(...nodes) {
        for (const node of nodes) {
            node.parent = this;
            this.children.push(node);
        }
    }
    remove() {
        this.parent.children = this.parent.children.filter(n => n !== this);
    }
    find(predicate) {
        if (predicate(this)) return this;
        for (const child of this.children) {
            const match = child.find(predicate);
            if (match) return match;
        }
    }
}

test('actual entry module mounts once, updates, reconnects and tears down', async t => {
    const doc = {
        createElement: tag => new Element(tag, doc),
        getElementById: id => root.find(n => n.id === id),
    };
    const root = doc.createElement('div');
    root.id = 'extensions_settings2';
    globalThis.document = doc;
    t.after(() => { delete globalThis.document; delete globalThis.SillyTavern; });
    const first = await import('../index.js');
    const get = key => root.find(n => n.dataset.field === key).textContent;
    const click = () => root.find(n => n.tag === 'button').dispatchEvent(new Event('click'));
    assert.equal(get('status'), 'Unavailable');
    const ctx = { eventTypes: { CHAT_CHANGED: 'chat', PERSONA_CHANGED: 'persona' },
        eventSource: new EventEmitter(), chatId: 'private-fixture', characterId: 0, name1: 'private-fixture' };
    globalThis.SillyTavern = { getContext: () => ctx };
    click();
    assert.equal(get('status'), 'Connected');
    assert.equal(get('revision'), '2');
    assert.equal(get('signal'), 'Manual');
    assert.equal(get('chat'), 'Solo');
    ctx.groupId = 'private-fixture';
    ctx.eventSource.emit('chat');
    await Promise.resolve();
    assert.equal(get('chat'), 'Group');
    assert.equal(get('revision'), '3');
    assert.equal(root.find(n => n.textContent?.includes('private-fixture')), undefined);
    first.start();
    const second = await import('../index.js?second');
    first.dispose();
    assert.equal(root.children.length, 1);
    assert.equal(ctx.eventSource.listenerCount('chat'), 1);
    ctx.eventSource.emit('persona');
    await Promise.resolve();
    assert.equal(get('signal'), 'Persona');
    second.dispose();
    assert.equal(root.children.length, 0);
    assert.deepEqual(ctx.eventSource.eventNames(), []);
});
