import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createOtpChallenge,
  findAccountByEmail,
  formatCountdown,
  generateOtpCode,
  getInitials,
  hashPassword,
  validateEmail,
  validateRegistrationInput,
  verifyAccountPassword,
  verifyOtpChallenge,
} from './authLogic';
import { buildEmailJsPayload } from './emailService';
import type { Account } from '../types/auth';

test('validateEmail rejects empty and malformed emails and accepts valid ones', () => {
  assert.equal(validateEmail('').valid, false);
  assert.equal(validateEmail('not-an-email').valid, false);
  assert.equal(validateEmail('user@domain').valid, false);
  assert.equal(validateEmail('user @domain.com').valid, false);
  assert.equal(validateEmail('  example@mail.com ').valid, true);
});

test('generateOtpCode produces 6-digit numeric code by default', () => {
  const numeric = generateOtpCode();
  assert.match(numeric, /^\d{6}$/);
});

test('verifyOtpChallenge strictly accepts only matching code for same email before 15m expiry', () => {
  const now = 1_000_000;
  const challenge = createOtpChallenge('example@mail.com', now);

  const wrong = verifyOtpChallenge(challenge, 'example@mail.com', '000000', now + 5000);
  assert.equal(wrong.ok, false);
  assert.equal(wrong.reason, 'invalid');
  assert.equal(wrong.error, 'Неверный пароль из письма. Попробуйте ещё раз');

  const mismatch = verifyOtpChallenge(challenge, 'other@mail.com', challenge.code, now + 5000);
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.reason, 'email_mismatch');

  const expired = verifyOtpChallenge(
    challenge,
    'example@mail.com',
    challenge.code,
    now + 15 * 60 * 1000 + 1
  );
  assert.equal(expired.ok, false);
  assert.equal(expired.reason, 'expired');

  const ok = verifyOtpChallenge(challenge, '  EXAMPLE@MAIL.COM ', challenge.code, now + 60_000);
  assert.equal(ok.ok, true);
});

test('validateRegistrationInput validates name, username, password length, and confirmation', () => {
  const existing: Account[] = [
    {
      id: '1',
      email: 'taken@mail.com',
      name: 'Пользователь',
      username: 'taken_user',
      passwordHash: 'hash',
      createdAt: 100,
    },
  ];

  const shortPassword = validateRegistrationInput(
    'Имя',
    '@new_user',
    '12345',
    '12345',
    existing,
    'example@mail.com'
  );
  assert.equal(shortPassword.valid, false);
  assert.ok(shortPassword.errors.password);

  const mismatchPassword = validateRegistrationInput(
    'Имя',
    '@new_user',
    'secret123',
    'secret456',
    existing,
    'example@mail.com'
  );
  assert.equal(mismatchPassword.valid, false);
  assert.ok(mismatchPassword.errors.confirmPassword);

  const takenUsername = validateRegistrationInput(
    'Имя',
    '@taken_user',
    'secret123',
    'secret123',
    existing,
    'example@mail.com'
  );
  assert.equal(takenUsername.valid, false);
  assert.ok(takenUsername.errors.username);

  const valid = validateRegistrationInput(
    'Имя',
    '@new_user',
    'secret123',
    'secret123',
    existing,
    'example@mail.com'
  );
  assert.equal(valid.valid, true);
});

test('hashPassword and verifyAccountPassword verify permanent account passwords accurately', async () => {
  const hash = await hashPassword('myStrongPass1', 'example@mail.com');
  const account: Account = {
    id: 'acc-1',
    email: 'example@mail.com',
    name: 'Имя',
    username: 'username',
    passwordHash: hash,
    createdAt: 1,
  };

  assert.equal(await verifyAccountPassword(account, 'myStrongPass1'), true);
  assert.equal(await verifyAccountPassword(account, 'wrongPass'), false);
  assert.equal(await verifyAccountPassword(account, ''), false);
});

test('findAccountByEmail matches case-insensitively and formatCountdown pads seconds', () => {
  const accounts: Account[] = [
    {
      id: '1',
      email: 'example@mail.com',
      name: 'Имя',
      username: 'username',
      passwordHash: 'abc',
      createdAt: 1,
    },
  ];
  assert.ok(findAccountByEmail(accounts, '  EXAMPLE@MAIL.COM '));
  assert.equal(findAccountByEmail(accounts, 'none@mail.com'), undefined);
  assert.equal(formatCountdown(900), '15:00');
  assert.equal(formatCountdown(9), '0:09');
  assert.equal(getInitials('Имя'), 'И');
});

test('buildEmailJsPayload sends email, passcode, and time template parameters', () => {
  const payload = buildEmailJsPayload({
    email: 'example@mail.com',
    code: '123456',
    time: '15 минут',
  });
  assert.equal(payload.service_id, 'service_uovvrhf');
  assert.equal(payload.template_id, 'template_l4espqk');
  assert.equal(payload.user_id, 'YRZv5Nil1kBKr8zEU');
  assert.deepEqual(payload.template_params, {
    email: 'example@mail.com',
    passcode: '123456',
    time: '15 минут',
  });
});
