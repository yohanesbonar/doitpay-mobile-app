import { isAxiosError } from 'axios';

interface EmailOtpErrorResponse {
  error?: {
    code?: string;
    message?: string;
  };
}

interface EmailOtpRequestErrorMessages {
  requestFailed: string;
  emailAlreadyRegistered: string;
  emailAlreadyVerified: string;
}

interface EmailOtpVerificationErrorMessages {
  requestFailed: string;
  codeWrong: string;
  codeExpired: string;
  codeAttemptsExceeded: string;
  emailAlreadyVerified: string;
}

const getEmailOtpApiError = (error: unknown) =>
  isAxiosError<EmailOtpErrorResponse>(error) ? error.response?.data?.error : undefined;

export const getEmailOtpErrorCode = (error: unknown) => getEmailOtpApiError(error)?.code;

export const getEmailOtpRequestErrorMessage = (
  error: unknown,
  messages: EmailOtpRequestErrorMessages,
) => {
  const apiError = getEmailOtpApiError(error);
  if (apiError?.code === 'EMAIL_ALREADY_REGISTERED') return messages.emailAlreadyRegistered;
  if (apiError?.code === 'EMAIL_ALREADY_VERIFIED') return messages.emailAlreadyVerified;
  return apiError?.message || messages.requestFailed;
};

export const getEmailOtpVerificationErrorMessage = (
  error: unknown,
  messages: EmailOtpVerificationErrorMessages,
) => {
  const apiError = getEmailOtpApiError(error);
  if (apiError?.code === 'INVALID_OTP') return messages.codeWrong;
  if (apiError?.code === 'OTP_EXPIRED') return messages.codeExpired;
  if (apiError?.code === 'OTP_ATTEMPTS_EXCEEDED') return messages.codeAttemptsExceeded;
  if (apiError?.code === 'EMAIL_ALREADY_VERIFIED') return messages.emailAlreadyVerified;
  return apiError?.message || messages.requestFailed;
};
