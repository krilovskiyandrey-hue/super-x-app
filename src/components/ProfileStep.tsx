import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import type { Account } from '../types/auth';
import {
  normalizeUsername,
  validateRegistrationInput,
} from '../utils/authLogic';
import { SuperXLogo } from './SuperXLogo';

interface ProfileStepProps {
  email: string;
  existingAccounts: Account[];
  onBack: () => void;
  onCompleteRegistration: (
    name: string,
    username: string,
    password: string
  ) => Promise<void>;
}

export const ProfileStep: React.FC<ProfileStepProps> = ({
  email,
  existingAccounts,
  onBack,
  onCompleteRegistration,
}) => {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    username?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const check = validateRegistrationInput(
      name,
      username,
      password,
      confirmPassword,
      existingAccounts,
      email
    );

    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onCompleteRegistration(
        name.trim(),
        normalizeUsername(username),
        password
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[380px] mx-auto">
      <div className="flex flex-col items-center text-center">
        <SuperXLogo size="lg" shape="circle" />

        <h1 className="mt-5 text-[24px] font-semibold tracking-tight text-[var(--tg-text-primary)]">
          Регистрация в Super X
        </h1>
        <p className="mt-1.5 text-[14px] text-[var(--tg-text-secondary)] leading-relaxed">
          Почта{' '}
          <span className="font-medium text-[var(--tg-text-primary)]">
            {email}
          </span>{' '}
          подтверждена. Заполните данные и задайте пароль.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-3.5">
        <div>
          <label
            htmlFor="profile-name-input"
            className="block text-[12.5px] font-medium text-[var(--tg-text-secondary)] mb-1 ml-1"
          >
            Имя
          </label>
          <input
            id="profile-name-input"
            type="text"
            autoFocus
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            placeholder="Имя"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'profile-name-error' : undefined}
            className={`w-full h-11 px-4 rounded-xl bg-[var(--tg-bg-primary)] text-[15px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] border focus:outline-none ${
              errors.name
                ? 'border-rose-500 focus:border-rose-500'
                : 'border-[var(--tg-border)] focus:border-[var(--tg-accent)]'
            }`}
          />
          {errors.name && (
            <p
              id="profile-name-error"
              role="alert"
              className="mt-1 ml-1 text-[12.5px] text-rose-500 font-medium"
            >
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="profile-username-input"
            className="block text-[12.5px] font-medium text-[var(--tg-text-secondary)] mb-1 ml-1"
          >
            Имя пользователя
          </label>
          <input
            id="profile-username-input"
            type="text"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (errors.username)
                setErrors((prev) => ({ ...prev, username: undefined }));
            }}
            placeholder="@username"
            aria-invalid={Boolean(errors.username)}
            aria-describedby={errors.username ? 'profile-username-error' : undefined}
            className={`w-full h-11 px-4 rounded-xl bg-[var(--tg-bg-primary)] text-[15px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] border focus:outline-none ${
              errors.username
                ? 'border-rose-500 focus:border-rose-500'
                : 'border-[var(--tg-border)] focus:border-[var(--tg-accent)]'
            }`}
          />
          {errors.username && (
            <p
              id="profile-username-error"
              role="alert"
              className="mt-1 ml-1 text-[12.5px] text-rose-500 font-medium"
            >
              {errors.username}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="profile-password-input"
            className="block text-[12.5px] font-medium text-[var(--tg-text-secondary)] mb-1 ml-1"
          >
            Придумайте пароль
          </label>
          <div className="relative">
            <input
              id="profile-password-input"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password)
                  setErrors((prev) => ({ ...prev, password: undefined }));
              }}
              placeholder="Минимум 6 символов"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'profile-password-error' : undefined}
              className={`w-full h-11 pl-4 pr-11 rounded-xl bg-[var(--tg-bg-primary)] text-[15px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] border focus:outline-none ${
                errors.password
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
          {errors.password && (
            <p
              id="profile-password-error"
              role="alert"
              className="mt-1 ml-1 text-[12.5px] text-rose-500 font-medium"
            >
              {errors.password}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="profile-confirm-password-input"
            className="block text-[12.5px] font-medium text-[var(--tg-text-secondary)] mb-1 ml-1"
          >
            Повторите пароль
          </label>
          <input
            id="profile-confirm-password-input"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirmPassword)
                setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
            }}
            placeholder="Повторите пароль"
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={
              errors.confirmPassword ? 'profile-confirm-password-error' : undefined
            }
            className={`w-full h-11 px-4 rounded-xl bg-[var(--tg-bg-primary)] text-[15px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] border focus:outline-none ${
              errors.confirmPassword
                ? 'border-rose-500 focus:border-rose-500'
                : 'border-[var(--tg-border)] focus:border-[var(--tg-accent)]'
            }`}
          />
          {errors.confirmPassword && (
            <p
              id="profile-confirm-password-error"
              role="alert"
              className="mt-1 ml-1 text-[12.5px] text-rose-500 font-medium"
            >
              {errors.confirmPassword}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 w-full h-12 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] disabled:opacity-75 text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tg-accent)]"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Сохранение...</span>
            </>
          ) : (
            <span>Завершить регистрацию</span>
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
