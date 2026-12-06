import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import type {
  Account,
  AuthStep,
  OtpChallenge,
  ThemeMode,
} from './types/auth';
import {
  DEFAULT_OTP_CONFIG,
  createOtpChallenge,
  findAccountByEmail,
  hashPassword,
  normalizeEmail,
} from './utils/authLogic';
import { sendOtpEmail } from './utils/emailService';
import {
  loadAccounts,
  loadSessionEmail,
  loadTheme,
  saveAccounts,
  saveSessionEmail,
  saveTheme,
} from './utils/authStorage';
import { EmailStep } from './components/EmailStep';
import { CodeStep } from './components/CodeStep';
import { ProfileStep } from './components/ProfileStep';
import { PasswordStep } from './components/PasswordStep';
import { MessengerLayout } from './components/MessengerLayout';
import { SuperXLogo } from './components/SuperXLogo';

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [accounts, setAccounts] = useState<Account[]>(() => loadAccounts());
  const [sessionEmail, setSessionEmail] = useState<string | null>(() => loadSessionEmail());

  const initialAccount = sessionEmail
    ? findAccountByEmail(accounts, sessionEmail) ?? null
    : null;

  const [step, setStep] = useState<AuthStep>(() =>
    initialAccount ? 'authenticated' : 'email'
  );
  const [pendingEmail, setPendingEmail] = useState<string>(
    initialAccount?.email ?? ''
  );
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  const [activeAccount, setActiveAccount] = useState<Account | null>(initialAccount);

  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [sendEmailError, setSendEmailError] = useState<string | undefined>(undefined);
  const [isResending, setIsResending] = useState(false);
  const [resendError, setResendError] = useState<string | undefined>(undefined);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveAccounts(accounts);
  }, [accounts]);

  useEffect(() => {
    saveSessionEmail(sessionEmail);
  }, [sessionEmail]);

  const handleSubmitEmail = async (rawEmail: string) => {
    const normalized = normalizeEmail(rawEmail);
    const nextChallenge = createOtpChallenge(
      normalized,
      Date.now(),
      DEFAULT_OTP_CONFIG
    );

    setIsSendingEmail(true);
    setSendEmailError(undefined);

    const result = await sendOtpEmail({
      email: normalized,
      code: nextChallenge.code,
      time: DEFAULT_OTP_CONFIG.ttlLabel,
    });

    setIsSendingEmail(false);

    if (!result.ok) {
      setSendEmailError(result.error);
      return;
    }

    setPendingEmail(normalized);
    setChallenge(nextChallenge);
    setResendError(undefined);
    setStep('code');
  };

  const handleResendCode = async () => {
    if (!pendingEmail || isResending) return;

    const nextChallenge = createOtpChallenge(
      pendingEmail,
      Date.now(),
      DEFAULT_OTP_CONFIG
    );

    setIsResending(true);
    setResendError(undefined);

    const result = await sendOtpEmail({
      email: pendingEmail,
      code: nextChallenge.code,
      time: DEFAULT_OTP_CONFIG.ttlLabel,
    });

    setIsResending(false);

    if (!result.ok) {
      setResendError(result.error);
      return;
    }

    setChallenge(nextChallenge);
  };

  const handleCodeVerified = () => {
    setChallenge(null);
    setResendError(undefined);

    const existing = findAccountByEmail(accounts, pendingEmail);
    if (existing) {
      setActiveAccount(existing);
      setStep('password');
    } else {
      setStep('register');
    }
  };

  const handleCompleteRegistration = async (
    name: string,
    username: string,
    password: string
  ) => {
    const email = normalizeEmail(pendingEmail);
    const passwordHash = await hashPassword(password, email);

    const newAccount: Account = {
      id: `acc-${Date.now()}`,
      email,
      name,
      username,
      passwordHash,
      createdAt: Date.now(),
    };

    setAccounts((prev) => [...prev, newAccount]);
    setActiveAccount(newAccount);
    setSessionEmail(newAccount.email);
    setStep('authenticated');
  };

  const handlePasswordVerified = () => {
    if (!activeAccount) return;
    setSessionEmail(activeAccount.email);
    setStep('authenticated');
  };

  const handleLogout = () => {
    setSessionEmail(null);
    setActiveAccount(null);
    setChallenge(null);
    setSendEmailError(undefined);
    setResendError(undefined);
    setStep('email');
  };

  const handleUpdateAccountName = (nextName: string) => {
    if (!activeAccount) return;
    const clean = nextName.trim();
    if (!clean) return;
    const updated = { ...activeAccount, name: clean };
    setActiveAccount(updated);
    setAccounts((prev) =>
      prev.map((acc) => (acc.id === updated.id ? updated : acc))
    );
  };

  const handleToggleTheme = () => {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'));
  };

  if (step === 'authenticated' && activeAccount) {
    return (
      <MessengerLayout
        account={activeAccount}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onUpdateAccountName={handleUpdateAccountName}
        onAddAccount={() => {
          setPendingEmail('');
          handleLogout();
        }}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="min-h-screen w-full bg-[var(--tg-bg-secondary)] dark:bg-[var(--tg-bg-secondary)] text-[var(--tg-text-primary)] flex flex-col justify-between relative overflow-y-auto">
      {/* Top Bar: Brand & Theme Toggle */}
      <header className="w-full px-4 sm:px-6 h-14 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 select-none">
          <SuperXLogo size="xs" />
          <span className="text-[16px] font-bold tracking-tight text-[var(--tg-text-primary)]">
            Super X
          </span>
        </div>

        <button
          type="button"
          onClick={handleToggleTheme}
          aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
          className="h-10 px-3.5 rounded-full bg-[var(--tg-bg-primary)] border border-[var(--tg-border)] text-[13px] font-medium text-[var(--tg-text-secondary)] hover:text-[var(--tg-text-primary)] hover:bg-[var(--tg-bg-hover)] inline-flex items-center gap-2 shadow-2xs"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4" />
              <span>Светлая тема</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4" />
              <span>Тёмная тема</span>
            </>
          )}
        </button>
      </header>

      {/* Main Centered Auth Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-6">
        <div className="w-full max-w-[440px] rounded-3xl bg-[var(--tg-bg-primary)] border border-[var(--tg-border)] shadow-sm px-6 py-9 sm:px-9 sm:py-10">
          {step === 'email' && (
            <EmailStep
              initialEmail={pendingEmail}
              isSubmitting={isSendingEmail}
              serverError={sendEmailError}
              onClearServerError={() => setSendEmailError(undefined)}
              onSubmitEmail={handleSubmitEmail}
            />
          )}

          {step === 'code' && (
            <CodeStep
              email={pendingEmail}
              challenge={challenge}
              codeLength={DEFAULT_OTP_CONFIG.length}
              resendCooldownSec={DEFAULT_OTP_CONFIG.resendCooldownSec}
              isResending={isResending}
              resendError={resendError}
              onBack={() => {
                setSendEmailError(undefined);
                setResendError(undefined);
                setStep('email');
              }}
              onResend={handleResendCode}
              onVerified={handleCodeVerified}
            />
          )}

          {step === 'register' && (
            <ProfileStep
              email={pendingEmail}
              existingAccounts={accounts}
              onBack={() => {
                setChallenge(null);
                setStep('email');
              }}
              onCompleteRegistration={handleCompleteRegistration}
            />
          )}

          {step === 'password' && activeAccount && (
            <PasswordStep
              account={activeAccount}
              onBack={() => {
                setActiveAccount(null);
                setChallenge(null);
                setStep('email');
              }}
              onSuccess={handlePasswordVerified}
            />
          )}
        </div>
      </main>

      <footer className="h-10 shrink-0" aria-hidden="true" />
    </div>
  );
}

export default App;
