import apiClient from './client';
import { generateUUID } from '@/utils/uuid';
import { getDeviceToken } from '../storage';

// REGISTER
export interface RegisterOtpRequestPayload {
  phoneNumber: string;
  method: 'SMS' | 'WHATSAPP';
}

export interface RegisterOtpVerifyPayload {
  phoneNumber: string;
  otpCode: string;
}

export interface RegisterPinSetupPayload {
  pin: string;
  fullName: string;
  occupationId: number;
  email?: string;
  continueAsNew: boolean;
  verifyToken: string;
  fcmToken?: string;
}

export interface EmailOtpRequestPayload {
  email: string;
}

export type EmailOtpRequestResponse = {
  status: string;
  message: string;
  data: {
    retryAfterSeconds: number;
  };
};

export interface EmailOtpVerifyPayload {
  email: string;
  otpCode: string;
}

export type EmailOtpVerifyResponse = {
  status: string;
  message: string;
  data: {
    email: string;
    isEmailVerified: boolean;
  };
};

export type RegisterOtpResponse = {
  status: string;
  message: string;
  data: {
    retryAfterSeconds: number;
  };
};

export type RegisterOtpVerifyResponse = {
  status: string;
  message: string;
  data: {
    verificationToken: string;
    session: {
      currentStep: string;
      expiresAt: string;
      sessionId: string;
    };
  };
};

export type RegisterPinSetupResponse = {
  status: string;
  message: string;
  data: {
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: string;
    status: 'ACTIVE' | 'ACTIVATION_PENDING';
  };
};

// LOGIN
export interface LoginOtpRequestPayload {
  phoneNumber: string;
  method: 'SMS' | 'WHATSAPP';
}

export interface LoginOtpVerifyPayload {
  phoneNumber: string;
  otpCode: string;
}

export interface LoginPayload {
  phoneNumber: string;
  pin: string;
}

export type LoginOtpResponse = {
  status: string;
  message: string;
  data: {
    retryAfterSeconds: number;
    // Trusted Device: when true, BE recognised the device from `X-Device-Token` and already
    // issued `verificationToken` (verifyMethod: TRUSTED_DEVICE), so there is no OTP to enter.
    otpSkipped?: boolean;
    verificationToken?: string;
    expiresAt?: string;
  };
};

export type LoginOtpVerifyResponse = {
  status: string;
  message: string;
  data: {
    verificationToken: string;
    session: {
      currentStep: string;
      expiresAt: string;
      sessionId: string;
    };
  };
};

export type LoginResponse = {
  status: string;
  message: string;
  data: {
    accessToken: string;
    refreshToken: string;
    expiresAt: string;
    // Trusted Device token, re-issued on every successful login. Its expiry is the dormancy
    // window after which the next login is challenged with an OTP again.
    deviceToken?: string;
    deviceTokenExpiresAt?: string;
  };
};

//Refresh Token
export interface RefreshTokenPayload {
  refreshToken: string;
}

export type RefreshTokenResponse = {
  status: string;
  message: string;
  data: {
    accessToken: string;
    expiresAt: string;
    refreshToken: string;
  };
};

// FORGOT PIN
export interface ForgotPinOtpRequestPayload {
  phoneNumber: string;
  method: 'SMS' | 'WHATSAPP';
}

export type ForgotPinOtpRequestResponse = {
  status: string;
  message: string;
  data: {
    retryAfterSeconds: number;
  };
};

export interface ForgotPinOtpVerifyPayload {
  phoneNumber: string;
  otpCode: string;
}

export type ForgotPinOtpVerifyResponse = {
  status: string;
  message: string;
  data: {
    verificationToken: string;
  };
};

export interface ForgotPinResetPayload {
  pin: string;
}

export type ForgotPinResetResponse = {
  status: string;
  message: string;
  data: {};
};

// DELETE ACCOUNT
export interface DeleteAccountOtpRequestPayload {
  method: 'SMS' | 'WHATSAPP';
}

export type DeleteAccountOtpRequestResponse = {
  status: string;
  message: string;
  data: {
    retryAfterSeconds: number;
  };
};

export interface DeleteAccountOtpVerifyPayload {
  otpCode: string;
}

export type DeleteAccountOtpVerifyResponse = {
  status: string;
  message: string;
  data: {
    expiresAt: string;
    verificationToken: string;
  };
};

export interface DeleteAccountPayload {
  pin: string;
  reason: string;
  verifyToken: string;
}

export type DeleteAccountResponse = {
  status: string;
  message: string;
  data: {};
};

export type CancelAccountDeletionResponse = {
  status: string;
  message: string;
  data: {};
};

export type LogoutResponse = {
  status: string;
  message: string;
  data: {};
};

export interface PinValidatePayload {
  pin: string;
}

export type PinValidateResponse = {
  status: string;
  message: string;
  data: {
    valid: boolean;
  };
};

// CHANGE PIN
export interface ChangePinPayload {
  oldPin: string;
  newPin: string;
}

export type ChangePinResponse = {
  status: string;
  message: string;
  data: {
    message?: string;
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: string;
  };
};

export interface PhoneCheckRequestPayload {
  phoneNumber: string;
}

export type PhoneCheckResponse = {
  status: string;
  message: string;
  data: {
    isExists: boolean;
  };
};

export const authApi = {
  checkPhoneNumber: async (payload: PhoneCheckRequestPayload): Promise<PhoneCheckResponse> => {
    const { data } = await apiClient.post<PhoneCheckResponse>('/v1/auth/phone/check', payload, {
      noNeedAuth: true,
    });
    return data;
  },
  registerRequestOtp: async (payload: RegisterOtpRequestPayload): Promise<RegisterOtpResponse> => {
    const { data } = await apiClient.post<RegisterOtpResponse>(
      '/v1/onboarding/otp/request',
      payload,
      { noNeedAuth: true },
    );
    return data;
  },
  registerVerifyOtp: async (
    payload: RegisterOtpVerifyPayload,
  ): Promise<RegisterOtpVerifyResponse> => {
    const { data } = await apiClient.post<RegisterOtpVerifyResponse>(
      '/v1/onboarding/otp/verify',
      payload,
      { noNeedAuth: true },
    );
    return data;
  },
  registerPinSetup: async ({
    verifyToken,
    fcmToken,
    ...body
  }: RegisterPinSetupPayload): Promise<RegisterPinSetupResponse> => {
    const { data } = await apiClient.post<RegisterPinSetupResponse>(
      '/v1/onboarding/pin-setup',
      { ...body, fcm_token: fcmToken },
      {
        headers: { Authorization: `bearer ${verifyToken}` },
      },
    );
    return data;
  },
  requestEmailOtp: async (payload: EmailOtpRequestPayload): Promise<EmailOtpRequestResponse> => {
    const { data } = await apiClient.post<EmailOtpRequestResponse>(
      '/v1/onboarding/email/otp/request',
      payload,
    );
    return data;
  },
  verifyEmailOtp: async (payload: EmailOtpVerifyPayload): Promise<EmailOtpVerifyResponse> => {
    const { data } = await apiClient.post<EmailOtpVerifyResponse>(
      '/v1/onboarding/email/otp/verify',
      payload,
    );
    return data;
  },
  loginRequestOtp: async (payload: LoginOtpRequestPayload): Promise<LoginOtpResponse> => {
    // X-Device-Token is attached here rather than in the global request interceptor: this is
    // the only endpoint that acts on it, and the trust credential should not be broadcast to
    // every request. Absent/expired token simply means BE challenges with an OTP as before.
    const deviceToken = getDeviceToken();

    const { data } = await apiClient.post<LoginOtpResponse>('/v1/auth/login/otp/request', payload, {
      noNeedAuth: true,
      ...(deviceToken ? { headers: { 'X-Device-Token': deviceToken } } : {}),
    });
    return data;
  },
  loginVerifyOtp: async (payload: LoginOtpVerifyPayload): Promise<LoginOtpVerifyResponse> => {
    const { data } = await apiClient.post<LoginOtpVerifyResponse>(
      '/v1/auth/login/otp/verify',
      payload,
      { noNeedAuth: true },
    );
    return data;
  },
  login: async (payload: LoginPayload): Promise<LoginResponse> => {
    // skipAuthRetry: a 401 here means the submitted PIN is wrong (business validation),
    // not an expired/invalid session, so it must not trigger the global forced logout.
    const { data } = await apiClient.post<LoginResponse>('/v1/auth/login', payload, {
      skipAuthRetry: true,
    });
    return data;
  },
  refreshToken: async (payload: RefreshTokenPayload): Promise<RefreshTokenResponse> => {
    const { data } = await apiClient.post<RefreshTokenResponse>('/v1/auth/refresh', payload);
    return data;
  },
  forgotPinRequestOtp: async (
    payload: ForgotPinOtpRequestPayload,
  ): Promise<ForgotPinOtpRequestResponse> => {
    const { data } = await apiClient.post<ForgotPinOtpRequestResponse>(
      '/v1/pin/forgot/otp/request',
      payload,
      { noNeedAuth: true },
    );
    return data;
  },
  forgotPinVerifyOtp: async (
    payload: ForgotPinOtpVerifyPayload,
  ): Promise<ForgotPinOtpVerifyResponse> => {
    const { data } = await apiClient.post<ForgotPinOtpVerifyResponse>(
      '/v1/pin/forgot/otp/verify',
      payload,
      { noNeedAuth: true },
    );
    return data;
  },
  forgotPinReset: async (payload: ForgotPinResetPayload): Promise<ForgotPinResetResponse> => {
    const { data } = await apiClient.post<ForgotPinResetResponse>('/v1/pin/reset', payload, {
      headers: { 'X-Idempotency-Key': generateUUID() },
    });
    return data;
  },
  deleteAccountRequestOtp: async (
    payload: DeleteAccountOtpRequestPayload,
  ): Promise<DeleteAccountOtpRequestResponse> => {
    const { data } = await apiClient.post<DeleteAccountOtpRequestResponse>(
      '/v1/account/delete/otp/request',
      payload,
    );
    return data;
  },
  deleteAccountVerifyOtp: async (
    payload: DeleteAccountOtpVerifyPayload,
  ): Promise<DeleteAccountOtpVerifyResponse> => {
    const { data } = await apiClient.post<DeleteAccountOtpVerifyResponse>(
      '/v1/account/delete/otp/verify',
      payload,
    );
    return data;
  },
  deleteAccount: async ({
    verifyToken,
    ...body
  }: DeleteAccountPayload): Promise<DeleteAccountResponse> => {
    const { data } = await apiClient.post<DeleteAccountResponse>('/v1/account/delete', body, {
      headers: { 'Verify-Token': verifyToken },
    });
    return data;
  },
  cancelAccountDeletion: async (): Promise<CancelAccountDeletionResponse> => {
    const { data } = await apiClient.post<CancelAccountDeletionResponse>(
      '/v1/account/delete/cancel',
    );
    return data;
  },
  logout: async (accessToken: string): Promise<LogoutResponse> => {
    const { data } = await apiClient.post<LogoutResponse>('/v1/auth/logout', undefined, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return data;
  },
  validatePin: async (payload: PinValidatePayload): Promise<PinValidateResponse> => {
    const { data } = await apiClient.post<PinValidateResponse>('/v1/pin/validate', payload, {
      skipAuthRetry: true,
    });
    return data;
  },
  changePin: async (payload: ChangePinPayload): Promise<ChangePinResponse> => {
    const { data } = await apiClient.post<ChangePinResponse>('/v1/pin/change', payload, {
      headers: { 'X-Idempotency-Key': generateUUID() },
      skipAuthRetry: true,
    });
    return data;
  },
};
