/** @param {import('../ports/host.js').HostAdapter} host */
export function createGreyhaven(host) {
    let view;
    let revision = 0;
    let pending = 0;
    let render;

    function refresh(signal = 'Manual') {
        if (!render) return;
        pending++;
        const binding = host.readBinding();
        const capabilities = host.capabilities();
        const status = !binding.connected ? 'Unavailable'
            : capabilities.chat && capabilities.persona ? 'Connected' : 'Limited';
        view = Object.freeze({ ...binding, listeners: capabilities.listeners,
            chatEvents: capabilities.chat, personaEvents: capabilities.persona,
            status, signal, revision: ++revision });
        render(view);
    }

    function start(update, initial = 'Startup') {
        render = update;
        // Some hosts send a ready event synchronously during registration.
        host.onBindingChange(signal => {
            const token = ++pending;
            queueMicrotask(() => { if (token === pending) refresh(signal); });
        });
        refresh(initial);
    }

    function dispose() {
        pending++;
        render = undefined;
        host.dispose();
        view = undefined;
    }

    return Object.freeze({ start, refresh: () => {
        if (!render) return;
        if (view?.status === 'Connected') refresh();
        else start(render, 'Manual');
    }, dispose, getContext: () => view });
}
