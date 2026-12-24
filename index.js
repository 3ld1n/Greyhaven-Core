import { createHost, findSettingsRoot } from './src/adapters/sillytavern/host.js';
import { createGreyhaven } from './src/core/context.js';
import { mountPanel } from './src/ui/diagnostics.js';

const version = '0.1.0-alpha.1';
let stop;
let timer;

export function dispose() {
    clearTimeout(timer);
    stop?.();
    stop = undefined;
}

export function start() {
    dispose();
    function mount(attempt) {
        const root = findSettingsRoot(document);
        if (root) {
            stop = mountPanel(root, createGreyhaven(createHost()), version);
        } else if (attempt < 40) {
            timer = setTimeout(() => mount(attempt + 1), 250);
        } else {
            console.warn('[Greyhaven Core] Settings panel unavailable. Reload to retry.');
        }
    }
    mount(0);
}

if (typeof document !== 'undefined') start();
