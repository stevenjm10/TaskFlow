// Webhook signature verification (HMAC-SHA256 over the raw request body).
import { createHmac, timingSafeEqual } from 'node:crypto';

export function sign(rawBody, secret) {
  return 'sha256=' + createHmac('sha256', secret).update(rawBody).digest('hex');
}

export function verifySignature(rawBody, signature, secret) {
  if (!secret || typeof signature !== 'string') return false;
  const expected = Buffer.from(sign(rawBody, secret));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

// Finds references such as "closes #12" or "fixes #7" in commit messages.
export function extractClosedTaskIds(commits) {
  const ids = new Set();
  for (const commit of commits) {
    const message = typeof commit?.message === 'string' ? commit.message : '';
    for (const match of message.matchAll(/\b(?:close[sd]?|fix(?:e[sd])?)\s+#(\d{1,9})\b/gi)) {
      ids.add(Number(match[1]));
    }
  }
  return [...ids];
}
