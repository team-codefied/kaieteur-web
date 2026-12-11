import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIMITS, passwordProblems, validateContact, validateDateRange, validateLogin, validateNewsletter, validateRegister } from '../src/validation.ts';

const good = { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', subject: 'Support', message: 'Hello, I need help with my account.' };

test('contact: valid input has no errors', () => {
  assert.deepEqual(validateContact(good), {});
});

test('contact: every required field is reported', () => {
  const e = validateContact({});
  for (const k of ['firstName', 'lastName', 'email', 'subject', 'message']) assert.ok(e[k], `missing error for ${k}`);
});

test('contact: rejects bad email, unknown subject, short and long messages', () => {
  assert.ok(validateContact({ ...good, email: 'nope' }).email);
  assert.ok(validateContact({ ...good, subject: 'Hacking' }).subject);
  assert.ok(validateContact({ ...good, message: 'short' }).message);
  assert.ok(validateContact({ ...good, message: 'x'.repeat(LIMITS.contactMessage + 1) }).message);
  assert.equal(validateContact({ ...good, message: 'x'.repeat(LIMITS.contactMessage) }).message, undefined);
});

test('contact: whitespace-only values count as empty', () => {
  assert.ok(validateContact({ ...good, firstName: '   ' }).firstName);
});

test('newsletter: email required and well formed', () => {
  assert.ok(validateNewsletter({}).email);
  assert.ok(validateNewsletter({ email: 'a@b' }).email);
  assert.deepEqual(validateNewsletter({ email: ' sam@example.org ' }), {});
});

test('password rules', () => {
  assert.ok(passwordProblems('short1'));
  assert.ok(passwordProblems('longbutnodigits'));
  assert.ok(passwordProblems('12345678'));
  assert.equal(passwordProblems('Kaieteur2026!'), null);
});

test('register: age limits and terms', () => {
  const base = { name: 'Sam', email: 'sam@example.com', password: 'Kaieteur2026!', dob: '1995-06-01', acceptTerms: true };
  assert.deepEqual(validateRegister(base), {});
  const twelve = new Date(Date.now() - 12 * 365.25 * 864e5).toISOString().slice(0, 10);
  assert.ok(validateRegister({ ...base, dob: twelve }).dob);
  assert.ok(validateRegister({ ...base, dob: 'not-a-date' }).dob);
  assert.ok(validateRegister({ ...base, acceptTerms: false }).acceptTerms);
});

test('login: requires both fields', () => {
  const e = validateLogin({});
  assert.ok(e.email && e.password);
});

test('date range: end before start is rejected, same day allowed', () => {
  assert.ok(validateDateRange({ from: '2027-02-01', to: '2027-01-01' }).to);
  assert.deepEqual(validateDateRange({ from: '2027-02-01', to: '2027-02-01' }), {});
  assert.deepEqual(validateDateRange({ from: '2027-02-01' }), {});
});
