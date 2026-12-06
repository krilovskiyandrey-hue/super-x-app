import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import type { Account } from '../types/auth';
import { verifyAccountPassword } from '../utils/authLogic';
import { SuperXLogo } from './SuperXLogo';

interface PasswordStepProps {
  account: Account;
  onBack: () => void;
  onSuccess: () => void;
}

export const PasswordStep: React.FC<PasswordStepProps> = ({
  account,
  onBack,
  onSuccess,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checking) return;

    if (!password) {
      setError('Введите пароль от аккаунта');
      return;
    }

    setChecking(true);
    try {
      const ok = await verifyAccountPassword(account, password);
      if (!ok) {
        setError('Неверный пароль. Попробуйте ещё раз');
        return;
      }
      setError(undefined);
      onSuccess();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="w-full max-w-[380px] mx-auto">
      <div className="flex flex-col items-center text-center">
        <SuperXLogo size="lg" shape="circle" />

        <h1 className="mt-5 text-[24px] font-semibold tracking-tight text-[var(--tg-text-primary)]">
          Вход в Super X
        </h1>
        <p className="mt-1.5 text-[14px] text-[var(--tg-text-secondary)] leading-relaxed">
          Почта{' '}
          <span className="font-medium text-[var(--tg-text-primary)]">
            {account.email}
          </span>{' '}
          подтверждена. Введите постоянный пароль аккаунта.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="login-password-input"
            className="block text-[12.5px] font-medium text-[var(--tg-text-secondary)] mb-1.5 ml-1"
          >
            Пароль аккаунта
          </label>
          <div className="relative">
            <input
              id="login-password-input"
              type={showPassword ? 'text' : 'password'}
              autoFocus
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(undefined);
              }}
              placeholder="Введите пароль"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'login-password-error' : undefined}
              className={`w-full h-12 pl-4 pr-11 rounded-xl bg-[var(--tg-bg-primary)] text-[15px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] border focus:outline-none ${
                error
                  ? 'border-rose-500 focus:border-rose-500'
                  : 'border-[var(--tg-border)] focus:border-[var(--tg-accent)]'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:bg-[var(--tg-bg-hover)]"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {error && (
            <p
              id="login-password-error"
              role="alert"
              className="mt-1.5 ml-1 text-[13px] text-rose-500 font-medium"
            >
              {error}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={checking}
          className="w-full h-12 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] disabled:opacity-75 text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tg-accent)]"
        >
          {checking ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Проверка...</span>
            </>
          ) : (
            <span>Войти</span>
          )}
        </button>

        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13.5px] font-medium text-[var(--tg-text-secondary)] hover:text-[var(--tg-text-primary)] hover:bg-[var(--tg-bg-hover)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Другой email</span>
          </button>
        </div>
      </form>
    </div>
  );
};
