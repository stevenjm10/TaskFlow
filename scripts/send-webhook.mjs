// Simulates a Git provider: sends a signed "push" event to the webhook receiver.
// Usage: npm run webhook:send -- "Fix header layout, closes #3"
import { randomUUID } from 'node:crypto';
import { sign } from '../src/lib/webhook.js';

if (!process.env.WEBHOOK_SECRET) {
  try {
    process.loadEnvFile('.env');
  } catch {}
}

const message = process.argv[2] || 'Update docs, closes #1';
const url = `${process.env.APP_ORIGIN || 'http://localhost:3000'}/api/webhooks/git`;
const body = JSON.stringify({
  repository: 'taskflow-demo',
  commits: [{ id: randomUUID().slice(0, 8), message, author: 'git-bot' }],
});
const delivery = randomUUID();

const response = await fetch(url, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Webhook-Event': 'push',
    'X-Webhook-Delivery': delivery,
    'X-Webhook-Signature-256': sign(body, process.env.WEBHOOK_SECRET),
  },
  body,
});
console.log(`Delivery ${delivery} -> HTTP ${response.status}`);
console.log(await response.text());
