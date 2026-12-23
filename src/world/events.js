/** A tiny event hub: on(event, listener) to listen, tell(event, value) to call everybody who does. */
export function makeEvents() {
  const listeners = {};
  return {
    on(event, listener) { (listeners[event] ??= []).push(listener); },
    tell(event, value) { for (const listener of listeners[event] ?? []) listener(value); },
  };
}
