import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/api/auth';
import { queryClient } from '@/api/queryClient';

export const useRequestEmailOtpMutation = () =>
  useMutation({
    mutationFn: authApi.requestEmailOtp,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['profile-me'] }),
  });

export const useVerifyEmailOtpMutation = () =>
  useMutation({
    mutationFn: authApi.verifyEmailOtp,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['profile-me'] }),
  });
