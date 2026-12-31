import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomToken, hashToken, TOKEN_PATTERN, SIGNING_LIFETIME_HOURS, SHARE_LIFETIME_DAYS } from './sharedReportPolicy';
test('signing links last 48 hours', () => assert.equal(SIGNING_LIFETIME_HOURS, 48));
test('snapshot links last 90 days', () => assert.equal(SHARE_LIFETIME_DAYS, 90));
test('tokens contain 256 random bits and are not repeated', () => { const a = randomToken(); const b = randomToken(); assert.equal(a.length, 64); assert.equal(TOKEN_PATTERN.test(a), true); assert.notEqual(a, b); });
test('stored token is SHA-256 rather than the bearer secret', async () => { assert.equal(await hashToken('a'.repeat(64)), 'ffe054fe7ae0cb6dc65c3af9b61d5209f439851db43d0ba5997337df154668eb'); });
test('malformed tokens cannot be hashed for requests', async () => { await assert.rejects(hashToken('not-a-token'), /Invalid link/); });
