import React, { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, Pencil, RefreshCw } from 'lucide-react';
import type { OtpChallenge } from '../types/auth';
import { formatCountdown, verifyOtpChallenge } from '../utils/authLogic';
import { SuperXLogo } from './SuperXLogo';

interface CodeStepProps {
  email: string;
  challenge: OtpChallenge | null;
  codeLength: number;
  resendCooldownSec: number;
  isResending: boolean;
  resendError?: string;
  onBack: () => void;
  onResend: () => Promise<void>;
  onVerified: () => void;
}

export const CodeStep: React.FC<CodeStepProps> = ({
  email,
  challenge,
  codeLength,
  resendCooldownSec,
  isResending,
  resendError,
  onBack,
  onResend,
  onVerified,
}) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [cooldownLeft, setCooldownLeft] = useState(resendCooldownSec);
  const [ttlLeft, setTtlLeft] = useState(0);

  useEffect(() => {
    setCode('');
    setError(undefined);
    setCooldownLeft(resendCooldownSec);
  }, [challenge?.createdAt, resendCooldownSec]);

  useEffect(() => {
    const tick = () => {
      if (challenge) {
        setTtlLeft(Math.max(0, Math.ceil((challenge.expiresAt - Date.now()) / 1000)));
        const elapsed = Math.floor((Date.now() - challenge.createdAt) / 1000);
        setCooldownLeft(Math.max(0, resendCooldownSec - elapsed));
      } else {
        setTtlLeft(0);
        setCooldownLeft(0);
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [challenge, resendCooldownSec]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = verifyOtpChallenge(challenge, email, code);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(undefined);
    onVerified();
  };

  const displayedError = error || resendError;

  return (
    <div className="w-full max-w-[380px] mx-auto">
      <div className="flex flex-col items-center text-center">
        <SuperXLogo size="md" />

        <div className="mt-5 flex items-center gap-1.5 max-w-full">
          <span className="text-[17px] font-semibold text-[var(--tg-text-primary)] truncate">
            {email}
          </span>
          <button
            type="button"
            onClick={onBack}
            aria-label="Изменить email"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:text-[var(--tg-accent)] hover:bg-[var(--tg-bg-hover)] transition-colors shrink-0"
          >
            <Pencil className="w-4 h-4" />
          </button>
        </div>

        <h1 className="mt-2 text-[22px] font-semibold tracking-tight text-[var(--tg-text-primary)]">
          Введите код из письма
        </h1>
        <p className="mt-1.5 text-[14px] text-[var(--tg-text-secondary)] leading-relaxed">
          6-значный пароль отправлен на указанную почту. Если письма нет, проверьте папки «Входящие» и «Спам».
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1.5 px-1">
            <label
              htmlFor="auth-code-input"
              className="text-[12.5px] font-medium text-[var(--tg-text-secondary)]"
            >
              Код из письма
            </label>
            <span className="text-[12px] text-[var(--tg-text-secondary)] tabular-nums">
              {ttlLeft > 0 ? `Действует ${formatCountdown(ttlLeft)}` : 'Срок действия истёк'}
            </span>
          </div>

          <input
            id="auth-code-input"
            type="text"
            inputMode="numeric"
            autoFocus
            autoComplete="one-time-code"
            maxLength={codeLength}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\s+/g, ''));
              if (error) setError(undefined);
            }}
            placeholder={'•'.repeat(codeLength)}
            aria-invalid={Boolean(displayedError)}
            aria-describedby={displayedError ? 'auth-code-error' : undefined}
            className={`w-full h-13 px-4 rounded-xl bg-[var(--tg-bg-primary)] font-mono text-[22px] font-semibold text-center tracking-[0.35em] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] placeholder:tracking-[0.35em] border tabular-nums focus:outline-none ${
              displayedError
                ? 'border-rose-500 focus:border-rose-500'
                : 'border-[var(--tg-border)] focus:border-[var(--tg-accent)]'
            }`}
          />

          {displayedError && (
            <p
              id="auth-code-error"
              role="alert"
              className="mt-1.5 ml-1 text-[13px] text-rose-500 font-medium"
            >
              {displayedError}
            </p>
          )}
        </div>

        <button
          type="submit"
          className="w-full h-12 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-[15px] font-semibold transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tg-accent)]"
        >
          Подтвердить
        </button>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13.5px] font-medium text-[var(--tg-text-secondary)] hover:text-[var(--tg-text-primary)] hover:bg-[var(--tg-bg-hover)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Назад</span>
          </button>

          <button
            type="button"
            disabled={cooldownLeft > 0 || isResending}
            onClick={onResend}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13.5px] font-medium tabular-nums transition-colors ${
              cooldownLeft > 0 || isResending
                ? 'text-[var(--tg-text-muted)] cursor-not-allowed'
                : 'text-[var(--tg-accent)] hover:bg-[var(--tg-accent-soft)]'
            }`}
          >
            {isResending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>
              {isResending
                ? 'Отправка...'
                : cooldownLeft > 0
                  ? `Отправить повторно (${formatCountdown(cooldownLeft)})`
                  : 'Отправить код повторно'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
