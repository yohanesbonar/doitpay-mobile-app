jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: { show: jest.fn() },
}));
jest.mock('../../storage/useAuthStore', () => ({
  useAuthStore: { getState: jest.fn() },
}));
jest.mock('../../api/queryClient', () => ({
  queryClient: { clear: jest.fn() },
}));
jest.mock('../../api/auth', () => ({
  authApi: { logout: jest.fn() },
}));

import { formatOTPTimer } from './index';

describe('formatOTPTimer', () => {
  it('formats durations over a minute as minutes and seconds', () => {
    expect(formatOTPTimer(75)).toBe('1 menit 15 detik');
  });

  it('includes zero seconds for exact minutes', () => {
    expect(formatOTPTimer(120)).toBe('2 menit 0 detik');
  });

  it('formats durations under a minute as seconds', () => {
    expect(formatOTPTimer(45)).toBe('45 detik');
  });
});
