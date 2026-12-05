import { test, expect } from 'bun:test';
import { randomToken, hashToken, TOKEN_PATTERN, SIGNING_LIFETIME_HOURS, SHARE_LIFETIME_DAYS } from './sharedReportPolicy';
test('signing links last 48 hours', () => expect(SIGNING_LIFETIME_HOURS).toBe(48));
test('snapshot links last 90 days', () => expect(SHARE_LIFETIME_DAYS).toBe(90));
test('tokens contain 256 random bits and are not repeated', () => { const a = randomToken(); const b = randomToken(); expect(a.length).toBe(64); expect(TOKEN_PATTERN.test(a)).toBe(true); expect(a).not.toBe(b); });
test('stored token is SHA-256 rather than the bearer secret', async () => { const token = 'a'.repeat(64); expect(await hashToken(token)).toBe('ffe054fe7ae0cb6dc65c3af9b61d5209f439851db43d0ba5997337df154668eb'); });
test('malformed tokens cannot be hashed for requests', async () => { await expect(hashToken('not-a-token')).rejects.toThrow('Invalid link'); });
