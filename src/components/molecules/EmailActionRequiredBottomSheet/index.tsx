import React from 'react';
import { Mail } from 'lucide-react-native';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AppBottomSheet } from '@/components/molecules/AppBottomSheet';
import { useTranslation } from 'react-i18next';
import { type EmailGateStatus } from '@/storage/useKycGateStore';

interface EmailActionRequiredBottomSheetProps {
  emailStatus: EmailGateStatus | null;
  onClose: () => void;
  onAddEmail: () => void;
  onVerifyEmail: () => void;
}

export const EmailActionRequiredBottomSheet = ({
  emailStatus,
  onClose,
  onAddEmail,
  onVerifyEmail,
}: EmailActionRequiredBottomSheetProps) => {
  const { t } = useTranslation();
  const isMissingEmail = emailStatus === 'missing';

  return (
    <AppBottomSheet isVisible={emailStatus !== null} onClose={onClose}>
      <View style={styles.container}>
        <View style={styles.iconContainer}>
          <Mail size={28} color="#3981FF" strokeWidth={1.8} />
        </View>
        <Text style={styles.title}>
          {t(isMissingEmail ? 'emailGate.addTitle' : 'emailGate.verifyTitle')}
        </Text>
        <Text style={styles.description}>
          {t(isMissingEmail ? 'emailGate.addDescription' : 'emailGate.verifyDescription')}
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          activeOpacity={0.85}
          onPress={isMissingEmail ? onAddEmail : onVerifyEmail}>
          <Text style={styles.primaryButtonText}>
            {t(isMissingEmail ? 'emailGate.addAction' : 'emailGate.verifyAction')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryButton} activeOpacity={0.7} onPress={onClose}>
          <Text style={styles.secondaryButtonText}>{t('emailGate.later')}</Text>
        </TouchableOpacity>
      </View>
    </AppBottomSheet>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  iconContainer: {
    width: 56,
    height: 56,
    marginBottom: 12,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EAF1FF',
  },
  title: {
    color: '#111111',
    fontSize: 24,
    fontFamily: 'Switzer-Semibold',
  },
  description: {
    marginTop: 6,
    marginBottom: 36,
    color: '#111111',
    fontSize: 16,
    lineHeight: 24,
    fontFamily: 'Switzer-Regular',
  },
  primaryButton: {
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3981FF',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Switzer-Medium',
  },
  secondaryButton: {
    height: 48,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#D4D4D4',
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#111111',
    fontSize: 16,
    fontFamily: 'Switzer-Regular',
  },
});
