import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, CheckCircle2, Mail } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import HeaderToolbar from '@/components/molecules/HeaderToolbar';
import { queryClient } from '@/api/queryClient';
import {
  getEmailOtpErrorCode,
  getEmailOtpRequestErrorMessage,
  getEmailOtpVerificationErrorMessage,
} from '@/features/user/utils/emailOtpErrors';
import {
  useRequestEmailOtpMutation,
  useVerifyEmailOtpMutation,
} from '@/features/user/hooks/useEmailVerificationMutations';

type VerificationStep = 'email' | 'code' | 'verified';

interface EmailVerificationFlowProps {
  email: string;
  isVerified: boolean;
  continueToKyc?: boolean;
  onEmailChange: (email: string) => void;
  onBack: () => void;
  onDone: () => void;
}

export const EmailVerificationFlow = ({
  email,
  isVerified,
  continueToKyc = false,
  onEmailChange,
  onBack,
  onDone,
}: EmailVerificationFlowProps) => {
  const { t } = useTranslation();
  const [step, setStep] = useState<VerificationStep>(isVerified ? 'verified' : 'email');
  const [emailTouched, setEmailTouched] = useState(false);
  const [code, setCode] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);
  const [emailError, setEmailError] = useState('');
  const [codeError, setCodeError] = useState('');
  const [codeRequiresResend, setCodeRequiresResend] = useState(false);
  const [resendSucceeded, setResendSucceeded] = useState(false);
  const codeInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const requestEmailOtp = useRequestEmailOtpMutation();
  const verifyEmailOtp = useVerifyEmailOtpMutation();

  const normalizedEmail = email.trim();
  const emailDomain = normalizedEmail.split('@')[1] ?? '';
  const isEmailValid =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) &&
    emailDomain.split('.').every((part) => part.length > 0);
  const resendCountdownText =
    resendSeconds >= 60
      ? t('settings.resendAfterMinutes', {
          minutes: Math.floor(resendSeconds / 60),
          seconds: resendSeconds % 60,
        })
      : t('settings.resendAfter', { count: resendSeconds });

  useEffect(() => {
    if (step !== 'code' || resendSeconds === 0) return;

    const timer = setTimeout(() => {
      setResendSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendSeconds, step]);

  const markEmailVerified = (refreshProfile = false) => {
    setEmailError('');
    setCodeError('');
    setStep('verified');
    if (refreshProfile) void queryClient.invalidateQueries({ queryKey: ['profile-me'] });
  };

  const handleRequestCode = async (isResend = false) => {
    setEmailError('');
    setCodeError('');
    setResendSucceeded(false);

    try {
      const response = await requestEmailOtp.mutateAsync({ email: normalizedEmail });
      setCode('');
      setResendSeconds(Math.max(0, response.data.retryAfterSeconds));
      setCodeRequiresResend(false);
      setStep('code');
      setResendSucceeded(isResend);
    } catch (error) {
      const code = getEmailOtpErrorCode(error);
      const message = getEmailOtpRequestErrorMessage(error, {
        requestFailed: t('settings.requestFailed'),
        emailAlreadyRegistered: t('settings.emailAlreadyRegistered'),
        emailAlreadyVerified: t('settings.emailAlreadyVerified'),
      });
      if (code === 'EMAIL_ALREADY_VERIFIED') {
        markEmailVerified(true);
        return;
      }
      if (isResend || step === 'code') setCodeError(message);
      else setEmailError(message);
    }
  };

  const handleBack = () => {
    if (step === 'code') {
      setStep('email');
      return;
    }

    onBack();
  };

  const handleVerifyCode = async () => {
    if (code.length !== 6 || verifyEmailOtp.isPending || codeRequiresResend) return;
    Keyboard.dismiss();
    setCodeError('');
    try {
      const response = await verifyEmailOtp.mutateAsync({
        email: normalizedEmail,
        otpCode: code,
      });
      if (!response.data.isEmailVerified) {
        setCodeError(t('settings.requestFailed'));
        return;
      }
      markEmailVerified();
    } catch (error) {
      const code = getEmailOtpErrorCode(error);
      const message = getEmailOtpVerificationErrorMessage(error, {
        requestFailed: t('settings.requestFailed'),
        codeWrong: t('settings.codeWrong'),
        codeExpired: t('settings.codeExpired'),
        codeAttemptsExceeded: t('settings.codeAttemptsExceeded'),
        emailAlreadyVerified: t('settings.emailAlreadyVerified'),
      });
      if (['OTP_EXPIRED', 'OTP_ATTEMPTS_EXCEEDED'].includes(code ?? '')) {
        setCodeRequiresResend(true);
      }
      if (code === 'EMAIL_ALREADY_VERIFIED') {
        markEmailVerified(true);
        return;
      }
      setCodeError(message);
    }
  };

  const renderEmailStep = () => (
    <>
      <View style={styles.content}>
        <Text style={styles.title}>{t('settings.checkEmailTitle')}</Text>
        <Text style={styles.description}>{t('settings.checkEmailDescription')}</Text>

        <Text style={styles.emailLabel}>{t('settings.emailLabel')}</Text>
        <TextInput
          style={[
            styles.emailInput,
            styles.emailInputAfterLabel,
            (emailTouched && !isEmailValid) || emailError !== '' ? styles.inputError : null,
          ]}
          value={email}
          onChangeText={(value) => {
            onEmailChange(value);
            setEmailError('');
            setEmailTouched(true);
          }}
          onBlur={() => setEmailTouched(true)}
          editable={!requestEmailOtp.isPending}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="nama@example.com"
          placeholderTextColor="#A3A3A3"
        />
        {emailTouched && !isEmailValid && (
          <Text style={styles.errorText}>{t('settings.invalidEmail')}</Text>
        )}
        {emailError !== '' && <Text style={styles.errorText}>{emailError}</Text>}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.primaryButton,
            (!isEmailValid || requestEmailOtp.isPending) && styles.disabledButton,
          ]}
          disabled={!isEmailValid || requestEmailOtp.isPending}
          activeOpacity={0.8}
          onPress={() => {
            Keyboard.dismiss();
            void handleRequestCode();
          }}>
          <Text
            style={[
              styles.primaryButtonText,
              (!isEmailValid || requestEmailOtp.isPending) && styles.disabledButtonText,
            ]}>
            {t('settings.sendCode')}
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );

  const renderCodeStep = () => (
    <>
      <View style={styles.content}>
        <Text style={styles.title}>{t('settings.enterCodeTitle')}</Text>
        <Text style={styles.description}>
          {t('settings.codeSentDescription', { email: normalizedEmail })}
        </Text>

        <TouchableOpacity
          activeOpacity={1}
          style={styles.codeFields}
          onPress={() => {
            if (!verifyEmailOtp.isPending && !codeRequiresResend) {
              codeInputRef.current?.focus();
            }
          }}>
          {Array.from({ length: 6 }, (_, index) => (
            <View
              key={index}
              style={[
                styles.codeCell,
                index === code.length && styles.codeCellActive,
                codeError !== '' && styles.codeCellError,
              ]}>
              <Text style={styles.codeDigit}>{code[index] ?? ''}</Text>
            </View>
          ))}
          <TextInput
            ref={codeInputRef}
            style={styles.hiddenCodeInput}
            value={code}
            onChangeText={(value) => {
              setCode(value.replace(/\D/g, '').slice(0, 6));
              setResendSucceeded(false);
              setCodeError('');
            }}
            keyboardType="number-pad"
            maxLength={6}
            autoFocus
            caretHidden
            editable={!verifyEmailOtp.isPending && !codeRequiresResend}
          />
        </TouchableOpacity>

        {codeError !== '' && <Text style={styles.codeErrorText}>{codeError}</Text>}
        {resendSucceeded && (
          <View style={[styles.noticeCard, styles.successNoticeCard]}>
            <View style={[styles.noticeIcon, styles.successNoticeIcon]}>
              <Check size={14} color="#FFFFFF" strokeWidth={3} />
            </View>
            <View style={styles.noticeTextContainer}>
              <Text style={[styles.noticeTitle, styles.successNoticeText]}>
                {t('settings.newCodeSent')}
              </Text>
              <Text style={[styles.noticeDescription, styles.successNoticeText]}>
                {t('settings.useLatestCode')}
              </Text>
            </View>
          </View>
        )}

        <TouchableOpacity
          disabled={resendSeconds > 0 || requestEmailOtp.isPending}
          onPress={() => {
            Keyboard.dismiss();
            void handleRequestCode(true);
          }}
          style={styles.resendButton}>
          <Text
            style={[
              styles.resendText,
              resendSeconds === 0 && !requestEmailOtp.isPending && styles.resendTextActive,
            ]}>
            {resendSeconds > 0 ? resendCountdownText : t('settings.resendCode')}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.primaryButton,
            (code.length !== 6 || verifyEmailOtp.isPending || codeRequiresResend) &&
              styles.disabledButton,
          ]}
          disabled={code.length !== 6 || verifyEmailOtp.isPending || codeRequiresResend}
          activeOpacity={0.8}
          onPress={handleVerifyCode}>
          <Text
            style={[
              styles.primaryButtonText,
              (code.length !== 6 || verifyEmailOtp.isPending || codeRequiresResend) &&
                styles.disabledButtonText,
            ]}>
            {t('settings.verifyEmail')}
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );

  const renderVerifiedStep = () => (
    <>
      <View style={styles.content}>
        <View style={styles.successIcon}>
          <CheckCircle2 size={28} color="#16A34A" strokeWidth={2} />
        </View>
        <Text style={[styles.title, styles.verifiedTitle]}>{t('settings.emailVerifiedTitle')}</Text>
        <Text style={styles.description}>{t('settings.emailVerifiedDescription')}</Text>

        <View style={styles.verifiedEmailCard}>
          <View style={styles.verifiedMailIcon}>
            <Mail size={24} color="#3478F6" />
          </View>
          <Text style={styles.verifiedEmailText} numberOfLines={1}>
            {normalizedEmail}
          </Text>
          <View style={styles.verifiedBadge}>
            <Text style={styles.verifiedBadgeText}>{t('settings.emailVerified')}</Text>
          </View>
        </View>
        {continueToKyc && (
          <Text style={styles.kycContinuationText}>{t('settings.kycContinuationDescription')}</Text>
        )}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.primaryButton} activeOpacity={0.8} onPress={onDone}>
          <Text style={styles.primaryButtonText}>
            {t(continueToKyc ? 'settings.continueKyc' : 'settings.backToSettings')}
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <HeaderToolbar
        title={t('settings.verifyEmailHeader')}
        onPressBack={handleBack}
        titleStyle="medium"
        backgroundColor="#FFFFFF"
      />
      {step === 'email'
        ? renderEmailStep()
        : step === 'code'
          ? renderCodeStep()
          : renderVerifiedStep()}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  title: {
    color: '#111111',
    fontSize: 24,
    fontFamily: 'Switzer-Semibold',
  },
  verifiedTitle: {
    marginTop: 20,
  },
  description: {
    marginTop: 4,
    color: '#000000',
    fontSize: 16,
    lineHeight: 20,
    fontFamily: 'Switzer-Regular',
  },
  emailInput: {
    height: 52,
    marginTop: 20,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 10,
    color: '#171717',
    fontSize: 16,
    fontFamily: 'Switzer-Medium',
    backgroundColor: '#FFFFFF',
  },
  emailLabel: {
    marginTop: 20,
    color: '#171717',
    fontSize: 12,
    fontFamily: 'Switzer-Regular',
  },
  emailInputAfterLabel: {
    marginTop: 4,
  },
  inputError: {
    borderColor: '#EF4444',
  },
  errorText: {
    marginTop: 6,
    color: '#EF4444',
    fontSize: 12,
    fontFamily: 'Switzer-Regular',
  },
  codeFields: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    position: 'relative',
  },
  codeCell: {
    width: 44,
    height: 48,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeCellActive: {
    borderColor: '#3478F6',
  },
  codeCellError: {
    borderColor: '#EF4444',
  },
  codeDigit: {
    color: '#171717',
    fontSize: 20,
    fontFamily: 'Switzer-Medium',
  },
  codeErrorText: {
    marginTop: 16,
    color: '#EF4444',
    fontSize: 14,
    lineHeight: 18,
    fontFamily: 'Switzer-Regular',
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 24,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 10,
  },
  successNoticeCard: {
    backgroundColor: '#DCFCE7',
  },
  noticeIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successNoticeIcon: {
    backgroundColor: '#16A34A',
  },
  noticeTextContainer: {
    flex: 1,
  },
  noticeTitle: {
    fontSize: 16,
    fontFamily: 'Switzer-Medium',
  },
  noticeDescription: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 17,
    fontFamily: 'Switzer-Regular',
  },
  successNoticeText: {
    color: '#16A34A',
  },
  hiddenCodeInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0,
    color: 'transparent',
  },
  resendButton: {
    alignSelf: 'flex-start',
    marginTop: 16,
  },
  resendText: {
    color: '#000000',
    fontSize: 14,
    fontFamily: 'Switzer-Regular',
  },
  resendTextActive: {
    color: '#3478F6',
    fontFamily: 'Switzer-Medium',
  },
  successIcon: {
    width: 56,
    height: 56,
    marginTop: 4,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DCFCE7',
  },
  verifiedEmailCard: {
    minHeight: 64,
    marginTop: 20,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  verifiedMailIcon: {
    width: 40,
    height: 40,
    marginRight: 10,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EAF1FF',
  },
  verifiedEmailText: {
    flex: 1,
    color: '#000000',
    fontSize: 16,
    fontFamily: 'Switzer-Medium',
  },
  verifiedBadge: {
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#DCFCE7',
  },
  verifiedBadgeText: {
    color: '#16A34A',
    fontSize: 14,
    fontFamily: 'Switzer-Medium',
  },
  kycContinuationText: {
    marginTop: 16,
    color: '#666666',
    fontSize: 13,
    lineHeight: 18,
    fontFamily: 'Switzer-Regular',
  },
  footer: {
    gap: 8,
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  secondaryButton: {
    height: 48,
    borderWidth: 1,
    borderColor: '#D4D4D4',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#171717',
    fontSize: 14,
    fontFamily: 'Switzer-Medium',
  },
  primaryButton: {
    height: 48,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3478F6',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Switzer-Medium',
  },
  disabledButton: {
    backgroundColor: '#E5E5E5',
  },
  disabledButtonText: {
    color: '#A3A3A3',
  },
});
