import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import KycIntroView from '@/features/kyc/kycIntro';
import { trackPostHogEvent } from '@/analytics/posthog';
import { EmailVerificationFlow } from '@/features/main/profile/components/EmailVerificationFlow';
import { useGetProfileMeQuery } from '@/features/user/hooks/useGetProfileMeQuery';
import { useTranslation } from 'react-i18next';

const KycIntroScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { t } = useTranslation();
  const isOnboardingFlow = route.params?.flow === 'onboarding';
  const startKycImmediately = route.params?.startKycImmediately === true;
  const shouldRestoreTermsSheet = useRef(false);
  const [termsSheetRestoreKey, setTermsSheetRestoreKey] = useState(0);
  const [onboardingEmailOverride, setOnboardingEmailOverride] = useState<string | undefined>();
  const [shouldShowEmailVerification, setShouldShowEmailVerification] =
    useState(startKycImmediately);
  const {
    data: profileData,
    isLoading: isProfileLoading,
    isError: isProfileError,
    refetch: refetchProfile,
  } = useGetProfileMeQuery();

  useFocusEffect(
    useCallback(() => {
      if (shouldRestoreTermsSheet.current) {
        shouldRestoreTermsSheet.current = false;
        setTermsSheetRestoreKey((key) => key + 1);
      }
    }, [navigation]),
  );

  // Return to whoever opened KycIntro: Profile when tapped from the KYC badge, home after
  // register (RootNavigator puts MainTabs underneath). Home is only a fallback.
  const leave = () =>
    navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MainTabs');

  useEffect(() => {
    if (startKycImmediately && !isProfileLoading && profileData?.data?.isEmailVerified) {
      navigation.replace('CaptureKtp');
    }
  }, [isProfileLoading, navigation, profileData?.data?.isEmailVerified, startKycImmediately]);

  if (isProfileLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (isProfileError && !profileData?.data) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>{t('emailGate.profileLoadError')}</Text>
        <TouchableOpacity onPress={() => void refetchProfile()}>
          <Text style={styles.retryText}>{t('authEntry.retry')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (shouldShowEmailVerification && !profileData?.data?.isEmailVerified) {
    return (
      <EmailVerificationFlow
        email={onboardingEmailOverride ?? profileData?.data?.email ?? ''}
        isVerified={false}
        continueToKyc
        onEmailChange={setOnboardingEmailOverride}
        onBack={() => {
          if (startKycImmediately) {
            leave();
          } else {
            setShouldShowEmailVerification(false);
          }
        }}
        onDone={() => {
          trackPostHogEvent('kyc_verification_started', {
            entry_point: 'kyc_intro',
          });
          navigation.replace('CaptureKtp');
        }}
      />
    );
  }

  return (
    <KycIntroView
      onPressBack={leave}
      onPressContinueKyc={() => {
        if (!profileData?.data?.isEmailVerified) {
          setShouldShowEmailVerification(true);
          return;
        }
        trackPostHogEvent('kyc_verification_started', {
          entry_point: 'kyc_intro',
        });
        navigation.navigate('CaptureKtp');
      }}
      onPressSkip={leave}
      isOnboardingFlow={isOnboardingFlow}
      termsSheetRestoreKey={termsSheetRestoreKey}
      onPressReadFullTerms={() => {
        shouldRestoreTermsSheet.current = true;
        navigation.navigate('KycFullTerms');
      }}
      onPressReadPrivacyPolicy={() => {
        shouldRestoreTermsSheet.current = true;
        navigation.navigate('KycPrivacyPolicy');
      }}
    />
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  errorText: {
    marginBottom: 16,
    color: '#666666',
    fontSize: 14,
    fontFamily: 'Switzer-Regular',
    textAlign: 'center',
  },
  retryText: {
    color: '#3478F6',
    fontSize: 16,
    fontFamily: 'Switzer-Medium',
  },
});

export default KycIntroScreen;
