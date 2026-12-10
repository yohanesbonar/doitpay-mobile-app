import apiClient from './client';
import { authApi } from './auth';

jest.mock('./client', () => ({
  __esModule: true,
  default: { post: jest.fn() },
}));

jest.mock('../storage', () => ({
  getDeviceToken: jest.fn(),
}));

describe('email verification API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('requests an email OTP using the authenticated onboarding endpoint', async () => {
    const response = {
      status: 'success',
      message: 'Success request OTP',
      data: { retryAfterSeconds: 30 },
    };
    jest.mocked(apiClient.post).mockResolvedValue({ data: response } as never);

    await expect(authApi.requestEmailOtp({ email: 'user@example.com' })).resolves.toEqual(response);
    expect(apiClient.post).toHaveBeenCalledWith('/v1/onboarding/email/otp/request', {
      email: 'user@example.com',
    });
  });

  it('verifies an email OTP and returns the server verification state', async () => {
    const response = {
      status: 'success',
      message: 'OTP verified successfully',
      data: { email: 'user@example.com', isEmailVerified: true },
    };
    jest.mocked(apiClient.post).mockResolvedValue({ data: response } as never);

    await expect(
      authApi.verifyEmailOtp({ email: 'user@example.com', otpCode: '123456' }),
    ).resolves.toEqual(response);
    expect(apiClient.post).toHaveBeenCalledWith('/v1/onboarding/email/otp/verify', {
      email: 'user@example.com',
      otpCode: '123456',
    });
  });
});
