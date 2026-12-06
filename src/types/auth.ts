export type ThemeMode = 'light' | 'dark';

export type AuthStep =
  | 'email'
  | 'code'
  | 'register'
  | 'password'
  | 'authenticated';

export interface OtpConfig {
  length: number;
  ttlMs: number;
  ttlLabel: string;
  resendCooldownSec: number;
  charset: 'numeric' | 'alphanumeric';
}

export interface OtpChallenge {
  email: string;
  code: string;
  createdAt: number;
  expiresAt: number;
}

export interface Account {
  id: string;
  email: string;
  name: string;
  username: string;
  passwordHash: string;
  createdAt: number;
}
