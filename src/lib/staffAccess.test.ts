import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasStaffApproval } from './staffAccess';

test('an account without a staff role is not approved', () => {
  assert.equal(hasStaffApproval([]), false);
});

test('staff and admin roles are approved', () => {
  assert.equal(hasStaffApproval(['staff']), true);
  assert.equal(hasStaffApproval(['admin']), true);
});

test('unrelated roles do not grant disclosure access', () => {
  assert.equal(hasStaffApproval(['viewer']), false);
});
