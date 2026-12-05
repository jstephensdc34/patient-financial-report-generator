/// <reference types="node" />
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { SHARE_LIFETIME_DAYS, isReportAvailable, ownsReport, matchesPlan } from '../../supabase/functions/share-report/policy';

describe('shared report access', () => {
  test('links last 90 days', () => assert.equal(SHARE_LIFETIME_DAYS, 90));
  test('expired links cannot be read', () => assert.equal(isReportAvailable('2026-12-05T00:00:00Z', null, Date.parse('2026-12-05T00:00:00Z')), false));
  test('revoked links cannot be read', () => assert.equal(isReportAvailable('2027-03-05T00:00:00Z', '2026-12-04T00:00:00Z', Date.parse('2026-12-05T00:00:00Z')), false));
  test('active links can be read', () => assert.equal(isReportAvailable('2027-03-05T00:00:00Z', null, Date.parse('2026-12-05T00:00:00Z')), true));
  test('another staff member cannot share a report', () => assert.equal(ownsReport('owner', 'other'), false));
  test('owner can share a report', () => assert.equal(ownsReport('owner', 'owner'), true));
  test('estimates must belong to the verification being shared', () => assert.equal(matchesPlan('verification-a', 'verification-b'), false));
});