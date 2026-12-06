import type { Account, ThemeMode } from '../types/auth';

const KEYS = {
  ACCOUNTS: 'tg_auth_accounts_v1',
  SESSION_EMAIL: 'tg_auth_session_email_v1',
  THEME: 'tg_auth_theme_v1',
};

export function loadAccounts(): Account[] {
  try {
    const raw = localStorage.getItem(KEYS.ACCOUNTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Account[]) : [];
  } catch {
    return [];
  }
}

export function saveAccounts(accounts: Account[]): void {
  try {
    localStorage.setItem(KEYS.ACCOUNTS, JSON.stringify(accounts));
  } catch {
    // ignore storage errors
  }
}

export function loadSessionEmail(): string | null {
  try {
    const raw = localStorage.getItem(KEYS.SESSION_EMAIL);
    return raw ? raw : null;
  } catch {
    return null;
  }
}

export function saveSessionEmail(email: string | null): void {
  try {
    if (email) {
      localStorage.setItem(KEYS.SESSION_EMAIL, email);
    } else {
      localStorage.removeItem(KEYS.SESSION_EMAIL);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(KEYS.THEME);
    return raw === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(KEYS.THEME, theme);
  } catch {
    // ignore storage errors
  }
}
