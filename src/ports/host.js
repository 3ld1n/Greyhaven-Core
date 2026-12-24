/**
 * @typedef {'Startup'|'Chat'|'Persona'|'Group'|'Character'|'Ready'|'Manual'} Signal
 * @typedef {object} Binding
 * @property {boolean} connected
 * @property {'Group'|'Solo'|'None'|'Unresolved'} chat
 * @property {number|null} cards
 * @property {number|null} groups
 * @property {boolean} personaLabel
 *
 * @typedef {object} HostAdapter
 * @property {() => Binding} readBinding Sanitized, current snapshot. Never the host object.
 * @property {() => {chat:boolean, persona:boolean, listeners:number}} capabilities
 * @property {(handler:(signal:Signal)=>void) => void} onBindingChange
 * @property {() => void} dispose
 */
export {};
