import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../../src/lib/password.js';
import { hashToken, readTokenFromCookieHeader } from '../../src/lib/session.js';
import { sign, verifySignature, extractClosedTaskIds } from '../../src/lib/webhook.js';
import { parseProjectId, escapeXml } from '../../src/lib/soap.js';

test('passwords are hashed with a random salt and verified', async () => {
  const a = await hashPassword('GoodPass123');
  const b = await hashPassword('GoodPass123');
  assert.notEqual(a, b);
  assert.match(a, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  assert.equal(await verifyPassword('GoodPass123', a), true);
  assert.equal(await verifyPassword('WrongPass123', a), false);
});

test('session tokens are stored only as SHA-256 hashes', () => {
  assert.match(hashToken('abc'), /^[0-9a-f]{64}$/);
  assert.equal(readTokenFromCookieHeader('a=1; tf_session=tok%3D; b=2'), 'tok=');
});

test('webhook signature: valid, tampered body and wrong secret', () => {
  const body = '{"commits":[]}';
  const signature = sign(body, 'secret');
  assert.equal(verifySignature(body, signature, 'secret'), true);
  assert.equal(verifySignature(body + ' ', signature, 'secret'), false);
  assert.equal(verifySignature(body, signature, 'other'), false);
  assert.equal(verifySignature(body, undefined, 'secret'), false);
});

test('webhook extracts task references from commit messages', () => {
  const ids = extractClosedTaskIds([{ message: 'Fix nav, closes #4 and fixes #7' }, { message: 'Closes #4' }, { message: 'refs #9' }, {}]);
  assert.deepEqual(ids, [4, 7]);
});

test('SOAP parser rejects DTDs (XXE) and invalid ids, and output is escaped', () => {
  assert.equal(parseProjectId('<!DOCTYPE x [<!ENTITY e SYSTEM "file:///etc/passwd">]><GetProjectStatusRequest/>').error, 'DTDs are not allowed');
  assert.ok(parseProjectId('<GetProjectStatusRequest><projectId>abc</projectId></GetProjectStatusRequest>').error);
  assert.equal(parseProjectId('<t:GetProjectStatusRequest><t:projectId>12</t:projectId></t:GetProjectStatusRequest>').projectId, 12);
  assert.equal(escapeXml('<a & "b">'), '&lt;a &amp; &quot;b&quot;&gt;');
});
