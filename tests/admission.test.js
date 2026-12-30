import test from 'node:test';
import assert from 'node:assert/strict';
import { ADMISSION_OPEN_DATE } from '../src/features/admission/lib/ADMISSION_OPEN_DATE.js';
import { isValidEmail } from '../src/features/admission/lib/isValidEmail.js';

test('admission opens at midnight Norwegian time regardless of visitor time zone', () => {
  assert.equal(ADMISSION_OPEN_DATE.toISOString(), '2026-12-31T23:00:00.000Z');
});

test('email must be complete enough to receive the receipt', () => {
  assert.equal(isValidEmail(' ola@eksempel.no '), true);
  for (const bad of ['', 'ola@', 'ola@eksempel', 'ola eksempel.no', 'o la@eksempel.no']) assert.equal(isValidEmail(bad), false, bad);
});
