export const EMAILJS_CONFIG = {
  serviceId: 'service_uovvrhf',
  templateId: 'template_l4espqk',
  publicKey: 'YRZv5Nil1kBKr8zEU',
  endpoint: 'https://api.emailjs.com/api/v1.0/email/send',
} as const;

export interface SendOtpEmailResult {
  ok: boolean;
  error?: string;
}

export function buildEmailJsPayload(params: {
  email: string;
  code: string;
  time: string;
}) {
  return {
    service_id: EMAILJS_CONFIG.serviceId,
    template_id: EMAILJS_CONFIG.templateId,
    user_id: EMAILJS_CONFIG.publicKey,
    template_params: {
      email: params.email,
      passcode: params.code,
      time: params.time,
    },
  };
}

export async function sendOtpEmail(params: {
  email: string;
  code: string;
  time: string;
}): Promise<SendOtpEmailResult> {
  try {
    const response = await fetch(EMAILJS_CONFIG.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(buildEmailJsPayload(params)),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => '');
      return {
        ok: false,
        error: details
          ? `Не удалось отправить письмо (${response.status}): ${details}`
          : `Не удалось отправить письмо (код ответа ${response.status}). Попробуйте ещё раз.`,
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Ошибка сети при отправке письма. Проверьте интернет-соединение и попробуйте снова.',
    };
  }
}
