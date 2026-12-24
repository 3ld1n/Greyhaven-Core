const panelId = 'greyhaven-core-observe';
const stopEvent = 'greyhaven-core-dispose';
const rows = [
    ['status', 'Host'], ['chat', 'Chat'], ['personaLabel', 'Persona label'],
    ['cards', 'Character cards'], ['groups', 'Groups'],
    ['chatEvents', 'Chat events'], ['personaEvents', 'Persona events'],
    ['listeners', 'Active listeners'], ['signal', 'Last update'], ['revision', 'Refresh count'],
];

function format(value) {
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    return value == null ? 'Unknown' : String(value);
}

export function mountPanel(root, core, version) {
    const doc = root.ownerDocument;
    const previous = doc.getElementById(panelId);
    if (previous) previous.dispatchEvent(new Event(stopEvent));
    function element(tag, text) {
        const node = doc.createElement(tag);
        if (text) node.textContent = text;
        return node;
    }
    const panel = element('details');
    panel.id = panelId;
    const title = element('summary', 'Greyhaven Core');
    title.append(element('span', 'Observe'));
    const about = element('p', 'v' + version + ' · Read-only diagnostics');
    const list = element('dl');
    const values = new Map();
    for (const [key, label] of rows) {
        const cell = element('dd');
        cell.dataset.field = key;
        list.append(element('dt', label), cell);
        values.set(key, cell);
    }
    const note = element('p');
    const button = element('button', 'Refresh status');
    button.type = 'button';
    const update = view => {
        for (const [key, cell] of values) {
            const next = format(view[key]);
            if (cell.textContent !== next) cell.textContent = next;
        }
        const hint = view.status === 'Connected' ? 'No game data is saved or sent by Core.'
            : 'Some host features are unavailable. Refresh after the page finishes loading.';
        if (note.textContent !== hint) note.textContent = hint;
    };
    const refresh = core.refresh;
    button.addEventListener('click', refresh);
    let disposed = false;
    function dispose() {
        if (disposed) return;
        disposed = true;
        button.removeEventListener('click', refresh);
        panel.removeEventListener(stopEvent, dispose);
        core.dispose();
        panel.remove();
    }
    panel.addEventListener(stopEvent, dispose);
    panel.append(title, about, list, button, note);
    root.append(panel);
    core.start(update);
    return dispose;
}
