import { useCallback } from 'react';
import { useGetProfileMeQuery } from '@/features/user/hooks/useGetProfileMeQuery';
import { KycStatus } from '@/features/onboarding/kyc/types';
import { useKycGateStore } from '@/storage/useKycGateStore';
import Toast from 'react-native-toast-message';
import { useTranslation } from 'react-i18next';

interface KycGateOptions {
  requireKyc?: boolean;
  requireEmailVerification?: boolean;
}

/**
 * Opens email verification before KYC for unverified users; otherwise preserves the
 * existing KYC gate behavior. The backend remains responsible for authorization.
 */
export const useKycGate = (
  entryPoint: string,
  { requireKyc = true, requireEmailVerification = false }: KycGateOptions = {},
) => {
  const { t } = useTranslation();
  const { data, refetch } = useGetProfileMeQuery();
  const openGate = useKycGateStore((state) => state.openGate);
  const openEmailGate = useKycGateStore((state) => state.openEmailGate);

  return useCallback(
    async (action: () => void) => {
      const cachedStatus = data?.data?.kycStatus;
      if (cachedStatus === KycStatus.VERIFIED && !requireEmailVerification) {
        action();
        return;
      }

      // Cache may be stale (e.g. KYC approved since the last /v1/me), so confirm before blocking.
      const { data: fresh } = await refetch();
      const profile = fresh?.data ?? data?.data;
      if (!profile) {
        Toast.show({ type: 'error', text1: t('emailGate.profileLoadError') });
        return;
      }
      const status = profile.kycStatus ?? cachedStatus;
      const emailIsVerified = profile.isEmailVerified;

      if ((requireEmailVerification || status === KycStatus.UNVERIFIED) && !emailIsVerified) {
        openEmailGate(profile.email?.trim() ? 'unverified' : 'missing', entryPoint);
      } else if (status && status !== KycStatus.VERIFIED && requireKyc) {
        openGate(status, entryPoint);
      } else {
        action();
      }
    },
    [data, refetch, openGate, openEmailGate, entryPoint, requireKyc, requireEmailVerification, t],
  );
};
