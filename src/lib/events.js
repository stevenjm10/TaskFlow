// Event hub shared by every instance of the application.
// Route handlers call publish(); PostgreSQL LISTEN/NOTIFY carries the event to every
// running instance (several instances run behind the load balancer), and the
// WebSocket server of each instance (server.mjs) forwards it to its browsers.
import pg from 'pg';
import { query } from './db.js';

const CHANNEL = 'taskflow_events';
const RECONNECT_MS = 5000;

const globalForHub = globalThis;
if (!globalForHub.__taskflowHub) {
  globalForHub.__taskflowHub = { listeners: new Set(), client: null, started: false, retry: null };
}
const hub = globalForHub.__taskflowHub;

// Hands an event to the listeners registered in this process.
function deliver(event) {
  for (const listener of hub.listeners) {
    try {
      listener(event);
    } catch (error) {
      console.error('event listener failed', error);
    }
  }
}

// Closes a broken connection and tries to listen again a few seconds later.
function scheduleReconnect(client) {
  if (hub.client === client) hub.client = null;
  client.end().catch(() => {});
  if (!hub.retry) {
    hub.retry = setTimeout(() => {
      hub.retry = null;
      listen();
    }, RECONNECT_MS);
  }
}

// Opens a dedicated connection that LISTENs on the channel.
async function listen() {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  client.on('notification', (message) => {
    try {
      deliver(JSON.parse(message.payload));
    } catch (error) {
      console.error('invalid event payload', error);
    }
  });
  client.on('error', (error) => {
    console.error('event connection lost:', error.message);
    scheduleReconnect(client);
  });
  try {
    await client.connect();
    await client.query(`LISTEN ${CHANNEL}`);
    hub.client = client;
    console.log(`Listening for events on PostgreSQL channel "${CHANNEL}"`);
  } catch (error) {
    console.error('could not listen for events:', error.message);
    scheduleReconnect(client);
  }
}

// Sends the event to every instance (including this one) through PostgreSQL.
// If the database cannot be reached, the event is still delivered locally.
export function publish(type, payload) {
  const event = { type, payload, at: new Date().toISOString() };
  query('SELECT pg_notify($1, $2)', [CHANNEL, JSON.stringify(event)]).catch((error) => {
    console.error('event not sent through PostgreSQL, delivering locally:', error.message);
    deliver(event);
  });
  return event;
}

// Registers a listener; the first call starts listening on PostgreSQL.
export function subscribe(listener) {
  hub.listeners.add(listener);
  if (!hub.started) {
    hub.started = true;
    listen();
  }
  return () => hub.listeners.delete(listener);
}