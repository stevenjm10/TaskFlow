// In-process event hub. Route handlers publish events here and the
// WebSocket server (server.mjs) forwards them to the connected browsers.
const globalForHub = globalThis;

if (!globalForHub.__taskflowHub) {
  globalForHub.__taskflowHub = { listeners: new Set() };
}

export function publish(type, payload) {
  const event = { type, payload, at: new Date().toISOString() };
  for (const listener of globalForHub.__taskflowHub.listeners) {
    try {
      listener(event);
    } catch (error) {
      console.error('event listener failed', error);
    }
  }
  return event;
}

export function subscribe(listener) {
  globalForHub.__taskflowHub.listeners.add(listener);
  return () => globalForHub.__taskflowHub.listeners.delete(listener);
}
