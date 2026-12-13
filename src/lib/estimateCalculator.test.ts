/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateEstimate, calculatePaymentOptions } from './estimateCalculator';
import type { VerificationForm, Procedure, FeeSchedule } from '../types';

const verification: VerificationForm = {
  id: 'verification', patientName: 'Test Patient', date: '2026-11-03',
  insuranceCompanyId: 'insurance',
  individualDeductible: { total: 1000, remaining: 0 },
  familyDeductible: { total: 0, remaining: 0 },
  individualOOPMax: { total: 0, remaining: 0 },
  familyOOPMax: { total: 0, remaining: 0 },
  coInsurance: 20, copay: 25, additionalComments: '', selectedDisclosures: [],
};
const procedures: Procedure[] = [
  { id: 'adjustment', name: 'Adjustment', code: '1', baselineCost: 100 },
  { id: 'therapy', name: 'Therapy', code: '2', baselineCost: 50 },
];
const schedule: FeeSchedule = {
  insuranceId: 'insurance',
  items: procedures.map(p => ({ procedureId: p.id, covered: true, feeAmount: p.baselineCost })),
};
const items = (first: number, second: number) => [
  { procedureId: 'adjustment', visitCount: first },
  { procedureId: 'therapy', visitCount: second },
];

test('multiple services share one $25 copay per visit', () => {
  const { summary } = calculateEstimate(verification, schedule, procedures, items(3, 3));
  assert.equal(summary.patientCopays, 75);
  assert.equal(summary.patientPays, 165);
  assert.equal(summary.insurancePays, 285);
  assert.equal(summary.totalBilled, 450);
});

test('unequal service counts charge copays for visits, not the sum of services', () => {
  const { summary } = calculateEstimate(verification, schedule, procedures, items(2, 4));
  assert.equal(summary.patientCopays, 100);
});

test('deductible is applied chronologically across services before the visit copay', () => {
  const { summary } = calculateEstimate({ ...verification,
    individualDeductible: { total: 1000, remaining: 150 },
  }, schedule, procedures, items(2, 2));
  assert.equal(summary.patientToDeductible, 150);
  assert.equal(summary.patientCopays, 25);
  assert.equal(summary.patientPays, 205);
});

test('visit limit counts visits once regardless of the number of services', () => {
  const { summary, rows } = calculateEstimate({ ...verification, visitLimit: 2 }, schedule, procedures, items(3, 3));
  assert.equal(summary.patientCopays, 50);
  assert.equal(summary.patientSelfPay, 150);
  assert.deepEqual(rows.map(r => r.visitsOverLimit), [1, 1]);
});

test('a copay can span service balances without exceeding the billed amount', () => {
  const lowFees = { ...schedule, items: schedule.items.map(i => ({ ...i, feeAmount: 20 })) };
  const { summary } = calculateEstimate(verification, lowFees, procedures, items(1, 1));
  assert.equal(summary.patientCopays, 25);
  assert.equal(summary.patientPays + summary.insurancePays, 40);
});

test('self-pay-only visits do not incur a copay', () => {
  const selfPay = { ...schedule, items: schedule.items.map(i => ({ ...i, covered: false })) };
  const { summary } = calculateEstimate(verification, selfPay, procedures, items(3, 3));
  assert.equal(summary.patientCopays, 0);
});
test('good faith estimate prices every service at self-pay with no insurance', () => {
  const { summary, rows } = calculateEstimate(verification, schedule, procedures, items(3, 2), { goodFaithEstimate: true });
  assert.equal(summary.insurancePays, 0);
  assert.equal(summary.patientCopays, 0);
  assert.equal(summary.patientPays, 400);
  assert.equal(rows[0].patientSelfPay, 300);
});

test('pay in full applies the discount and installments split the total', () => {
  const o = calculatePaymentOptions(400, 10, 3);
  assert.equal(o.payInFullTotal, 360);
  assert.equal(o.savings, 40);
  assert.equal(o.monthlyPayment, 133.33);
});
