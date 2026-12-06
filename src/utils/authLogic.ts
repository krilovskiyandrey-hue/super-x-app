import type { Account, OtpChallenge, OtpConfig } from '../types/auth';

export const DEFAULT_OTP_CONFIG: OtpConfig = {
  length: 6,
  ttlMs: 15 * 60 * 1000, // 15 минут
  ttlLabel: '15 минут',
  resendCooldownSec: 60,
  charset: 'numeric',
};

const NUMERIC_CHARS = '0123456789';
const ALPHANUMERIC_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,32}$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateEmail(email: string): { valid: boolean; error?: string } {
  const normalized = normalizeEmail(email);
  if (!normalized) {
    return { valid: false, error: 'Введите адрес электронной почты' };
  }
  if (!EMAIL_REGEX.test(normalized)) {
    return {
      valid: false,
      error: 'Некорректный формат email. Например: example@mail.com',
    };
  }
  return { valid: true };
}

export function generateOtpCode(config: Partial<OtpConfig> = {}): string {
  const merged = { ...DEFAULT_OTP_CONFIG, ...config };
  const alphabet =
    merged.charset === 'alphanumeric' ? ALPHANUMERIC_CHARS : NUMERIC_CHARS;
  const length = Math.max(4, Math.min(10, merged.length));

  let result = '';
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * alphabet.length);
    result += alphabet[idx];
  }
  return result;
}

export function createOtpChallenge(
  email: string,
  now = Date.now(),
  config: Partial<OtpConfig> = {}
): OtpChallenge {
  const merged = { ...DEFAULT_OTP_CONFIG, ...config };
  const normalizedEmail = normalizeEmail(email);
  return {
    email: normalizedEmail,
    code: generateOtpCode(merged),
    createdAt: now,
    expiresAt: now + merged.ttlMs,
  };
}

export function verifyOtpChallenge(
  challenge: OtpChallenge | null,
  email: string,
  inputCode: string,
  now = Date.now()
): {
  ok: boolean;
  reason?: 'missing' | 'email_mismatch' | 'expired' | 'invalid';
  error?: string;
} {
  const normalizedEmail = normalizeEmail(email);
  const cleanedInput = inputCode.trim();

  if (!cleanedInput) {
    return {
      ok: false,
      reason: 'invalid',
      error: 'Введите пароль из письма',
    };
  }

  if (!challenge) {
    return {
      ok: false,
      reason: 'missing',
      error: 'Сначала запросите пароль на электронную почту',
    };
  }

  if (challenge.email !== normalizedEmail) {
    return {
      ok: false,
      reason: 'email_mismatch',
      error: 'Этот код был отправлен на другой адрес email',
    };
  }

  if (now > challenge.expiresAt) {
    return {
      ok: false,
      reason: 'expired',
      error: 'Срок действия пароля истёк. Запросите код повторно',
    };
  }

  if (cleanedInput !== challenge.code) {
    return {
      ok: false,
      reason: 'invalid',
      error: 'Неверный пароль из письма. Попробуйте ещё раз',
    };
  }

  return { ok: true };
}

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '');
}

export function validateRegistrationInput(
  name: string,
  username: string,
  password: string,
  confirmPassword: string,
  existingAccounts: Account[] = [],
  currentEmail?: string
): {
  valid: boolean;
  errors: {
    name?: string;
    username?: string;
    password?: string;
    confirmPassword?: string;
  };
} {
  const errors: {
    name?: string;
    username?: string;
    password?: string;
    confirmPassword?: string;
  } = {};

  const cleanName = name.trim();
  const cleanUsername = normalizeUsername(username);

  if (cleanName.length < 2) {
    errors.name = 'Имя должно содержать минимум 2 символа';
  }

  if (!cleanUsername) {
    errors.username = 'Укажите @username';
  } else if (!USERNAME_REGEX.test(cleanUsername)) {
    errors.username = 'От 3 до 32 символов: латинские буквы, цифры или _';
  } else {
    const normalizedCurrent = currentEmail ? normalizeEmail(currentEmail) : '';
    const taken = existingAccounts.some(
      (acc) =>
        acc.username.toLowerCase() === cleanUsername.toLowerCase() &&
        normalizeEmail(acc.email) !== normalizedCurrent
    );
    if (taken) {
      errors.username = 'Это имя пользователя уже занято';
    }
  }

  if (!password || password.length < 6) {
    errors.password = 'Пароль должен содержать минимум 6 символов';
  }

  if (confirmPassword !== password) {
    errors.confirmPassword = 'Пароли не совпадают';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export async function hashPassword(password: string, email: string): Promise<string> {
  const salted = `${normalizeEmail(email)}::${password}`;
  const data = new TextEncoder().encode(salted);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyAccountPassword(
  account: Account,
  password: string
): Promise<boolean> {
  if (!password) return false;
  const candidateHash = await hashPassword(password, account.email);
  return candidateHash === account.passwordHash;
}

export function findAccountByEmail(
  accounts: Account[],
  email: string
): Account | undefined {
  const normalized = normalizeEmail(email);
  return accounts.find((acc) => normalizeEmail(acc.email) === normalized);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TG';
  return parts
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
