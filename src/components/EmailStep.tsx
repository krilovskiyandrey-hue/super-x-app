import React, { useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import { validateEmail } from '../utils/authLogic';
import { SuperXLogo } from './SuperXLogo';

interface EmailStepProps {
  initialEmail: string;
  isSubmitting: boolean;
  serverError?: string;
  onClearServerError: () => void;
  onSubmitEmail: (email: string) => Promise<void>;
}

export const EmailStep: React.FC<EmailStepProps> = ({
  initialEmail,
  isSubmitting,
  serverError,
  onClearServerError,
  onSubmitEmail,
}) => {
  const [email, setEmail] = useState(initialEmail);
  const [validationError, setValidationError] = useState<string | undefined>(undefined);

  const displayedError = validationError || serverError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const check = validateEmail(email);
    if (!check.valid) {
      setValidationError(check.error);
      return;
    }
    setValidationError(undefined);
    await onSubmitEmail(email.trim());
  };

  return (
    <div className="w-full max-w-[380px] mx-auto">
      <div className="flex flex-col items-center text-center">
        <SuperXLogo size="lg" />

        <h1 className="mt-6 text-[24px] font-semibold tracking-tight text-[var(--tg-text-primary)]">
          Вход в Super X
        </h1>
        <p className="mt-2 text-[14.5px] text-[var(--tg-text-secondary)] leading-relaxed max-w-[320px]">
          Введите адрес электронной почты — мы отправим одноразовый 6-значный код для входа или регистрации.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
        <div>
          <label
            htmlFor="auth-email-input"
            className="block text-[12.5px] font-medium text-[var(--tg-text-secondary)] mb-1.5 ml-1"
          >
            Электронная почта
          </label>
          <input
            id="auth-email-input"
            type="email"
            autoFocus
            autoComplete="email"
            disabled={isSubmitting}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (validationError) setValidationError(undefined);
              if (serverError) onClearServerError();
            }}
            placeholder="example@mail.com"
            aria-invalid={Boolean(displayedError)}
            aria-describedby={displayedError ? 'auth-email-error' : undefined}
            className={`w-full h-12 px-4 rounded-xl bg-[var(--tg-bg-primary)] text-[15px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] border focus:outline-none disabled:opacity-60 ${
              displayedError
                ? 'border-rose-500 focus:border-rose-500'
                : 'border-[var(--tg-border)] focus:border-[var(--tg-accent)]'
            }`}
          />
          {displayedError && (
            <p
              id="auth-email-error"
              role="alert"
              className="mt-1.5 ml-1 text-[13px] text-rose-500 font-medium"
            >
              {displayedError}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-12 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] disabled:opacity-75 text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tg-accent)]"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Отправка письма...</span>
            </>
          ) : (
            <>
              <span>Продолжить</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>
    </div>
  );
};
