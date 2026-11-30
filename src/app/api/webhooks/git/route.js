// Webhook receiver for "push" events from a Git provider.
// A commit message containing "closes #<taskId>" marks that task as done.
import { handler, json, ApiError, badRequest } from '@/lib/http';
import { verifySignature, extractClosedTaskIds } from '@/lib/webhook';
import { query } from '@/lib/db';
import { publish } from '@/lib/events';

const DELIVERY_RE = /^[A-Za-z0-9-]{8,64}$/;

export const POST = handler(async (request) => {
  const raw = await request.text();
  if (raw.length > 100_000) throw new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Payload is too large');

  // 1. Authenticity: the signature must match the shared secret.
  const signature = request.headers.get('x-webhook-signature-256');
  if (!verifySignature(raw, signature, process.env.WEBHOOK_SECRET)) {
    throw new ApiError(401, 'INVALID_SIGNATURE', 'Webhook signature is not valid');
  }

  // 2. Headers and payload validation.
  const event = request.headers.get('x-webhook-event');
  const deliveryId = request.headers.get('x-webhook-delivery');
  if (event !== 'push') throw badRequest({ event: 'only "push" events are supported' });
  if (!deliveryId || !DELIVERY_RE.test(deliveryId)) throw badRequest({ delivery: 'invalid delivery id' });
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw badRequest({ body: 'payload must be JSON' });
  }
  if (!Array.isArray(payload?.commits) || payload.commits.length > 100) {
    throw badRequest({ commits: 'commits must be an array (max 100)' });
  }

  // 3. Idempotency: the same delivery is never processed twice (replay protection).
  const inserted = await query(
    `INSERT INTO webhook_deliveries (delivery_id, event, result) VALUES ($1, $2, 'processing')
     ON CONFLICT (delivery_id) DO NOTHING RETURNING delivery_id`,
    [deliveryId, event],
  );
  if (inserted.rowCount === 0) {
    return json({ ok: true, duplicate: true, message: 'Delivery already processed' });
  }

  // 4. Verifiable action: close the referenced tasks.
  const ids = extractClosedTaskIds(payload.commits);
  const closed = [];
  for (const id of ids) {
    const { rows } = await query(
      `UPDATE tasks SET status = 'done', updated_at = now()
        WHERE id = $1 AND status <> 'done' RETURNING id, title, project_id`,
      [id],
    );
    if (rows[0]) {
      closed.push(rows[0].id);
      publish('task.updated', {
        id: rows[0].id,
        title: rows[0].title,
        status: 'done',
        projectId: rows[0].project_id,
        by: 'Git webhook',
      });
    }
  }
  const result = `closed tasks: [${closed.join(', ')}]`;
  await query('UPDATE webhook_deliveries SET result = $1 WHERE delivery_id = $2', [result, deliveryId]);
  return json({ ok: true, referenced: ids, closed });
});
