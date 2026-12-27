// Custom Next.js server: serves the application and a WebSocket endpoint at /ws.
// The WebSocket only accepts users with a valid session cookie and pushes
// real-time notifications published by the API (task/project changes, webhook events).
import { createServer } from 'node:http';
import next from 'next';
import { WebSocketServer } from 'ws';
import { getUserBySessionToken, readTokenFromCookieHeader } from './src/lib/session.js';
import { getUserByRealtimeToken } from './src/lib/realtime-token.js';
import { subscribe } from './src/lib/events.js';

const port = Number(process.env.PORT || 3000);
const dev = process.env.NODE_ENV !== 'production';

if (!process.env.DATABASE_URL) {
  try {
    process.loadEnvFile('.env');
  } catch {
    console.error('Create a .env file (see .env.example) before starting the server');
    process.exit(1);
  }
}

const app = next({ dev, port });
const handle = app.getRequestHandler();
await app.prepare();
const upgradeNext = app.getUpgradeHandler();

const server = createServer((req, res) => handle(req, res));
const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });

server.on('upgrade', async (req, socket, head) => {
  const { pathname, searchParams } = new URL(req.url, `http://${req.headers.host}`);
  if (pathname !== '/ws') return upgradeNext(req, socket, head); // Next.js dev (HMR) sockets

  const allowedOrigin = process.env.APP_ORIGIN;
  const originOk = !allowedOrigin || req.headers.origin === allowedOrigin;
  let user = null;
  if (originOk) {
    // 1) short-lived token (works across domains, e.g. API Gateway + load balancer)
    // 2) session cookie (same domain, local environment)
    user = searchParams.has('token')
      ? await getUserByRealtimeToken(searchParams.get('token'))
      : await getUserBySessionToken(readTokenFromCookieHeader(req.headers.cookie));
  }
  if (!user) {
    socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    ws.user = user;
    wss.emit('connection', ws);
  });
});

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'connected', payload: { user: ws.user.name }, at: new Date().toISOString() }));
  ws.on('message', () => {}); // the channel is server -> client only
});

subscribe((event) => {
  const message = JSON.stringify(event);
  for (const client of wss.clients) {
    if (client.readyState === client.OPEN) client.send(message);
  }
});

server.listen(port, () => {
  console.log(`> TaskFlow ready on http://localhost:${port} (${dev ? 'development' : 'production'})`);
});
