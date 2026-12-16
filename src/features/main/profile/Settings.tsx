import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, Mail, Trash2 } from 'lucide-react-native';
import { SettingItem } from '@/components/molecules/SettingsItem';
import DeviceInfo from 'react-native-device-info';
import { TermsAndConditionContent } from './components/TermsAndConditionContent';
import { PrivacyAndPolicyContent } from './components/PrivacyAndPolicyContent';
import { EmailVerificationFlow } from './components/EmailVerificationFlow';
import { useGetNotificationsPreferences } from '@/features/notification/hooks/useGetNotificationsPreferencesQuery';
import { useUpdateNotificationPreferenceMutation } from '@/features/notification/hooks/useUpdateNotificationPreferenceMutation';
import { NotifKey, NotificationPreference } from '@/features/notification/types';
import { useTranslation } from 'react-i18next';
import { useGetProfileMeQuery } from '@/features/user/hooks/useGetProfileMeQuery';
import { KycStatus } from '@/features/onboarding/kyc/types';

type EmailFlowEntryPoint = 'home' | 'bankList' | 'kycGate' | 'settings';

const getEmailFlowEntryPoint = (source?: string): EmailFlowEntryPoint =>
  source === 'home' || source === 'bankList' || source === 'kycGate' ? source : 'settings';

export const Settings = ({ navigation, route }: any) => {
  const appVersion = DeviceInfo.getVersion();
  const { t } = useTranslation();

  const [openTnc, setOpenTnc] = useState<boolean>(false);
  const [openPnp, setOpenPnp] = useState<boolean>(false);
  const [openEmailSettings, setOpenEmailSettings] = useState(
    Boolean(route?.params?.openEmailSettings),
  );
  const [emailFlowEntryPoint, setEmailFlowEntryPoint] = useState<EmailFlowEntryPoint>(() =>
    getEmailFlowEntryPoint(route?.params?.emailVerificationSource),
  );
  const [continueToKyc, setContinueToKyc] = useState(Boolean(route?.params?.continueToKyc));
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const { data: profileData } = useGetProfileMeQuery();
  const email = emailDraft ?? profileData?.data?.email ?? '';
  const isEmailVerified = profileData?.data?.isEmailVerified ?? false;
  const shouldContinueToKyc = continueToKyc && profileData?.data?.kycStatus !== KycStatus.VERIFIED;

  useEffect(() => {
    if (!route?.params?.openEmailSettings) return;

    setOpenEmailSettings(true);
    setEmailFlowEntryPoint(getEmailFlowEntryPoint(route?.params?.emailVerificationSource));
    setContinueToKyc(Boolean(route?.params?.continueToKyc));
    setEmailDraft(null);
    navigation.setParams({
      openEmailSettings: false,
      emailVerificationSource: undefined,
      continueToKyc: undefined,
    });
  }, [
    navigation,
    route?.params?.continueToKyc,
    route?.params?.emailVerificationSource,
    route?.params?.openEmailSettings,
  ]);

  const { data: notificationsPreferences } = useGetNotificationsPreferences();

  const serverCategories = notificationsPreferences?.data?.categories;
  const [optimisticCategories, setOptimisticCategories] = useState<
    NotificationPreference['categories'] | undefined
  >(undefined);

  const categories = optimisticCategories ?? serverCategories;

  const { mutate: updatePreference, isPending } = useUpdateNotificationPreferenceMutation('', {
    onError: () => setOptimisticCategories(undefined),
  });

  const toggleSwitch = (key: NotifKey) => {
    if (!notificationsPreferences?.data) return;
    const {
      emailEnabled,
      locale,
      pushEnabled,
      categories: currentCategories,
    } = notificationsPreferences.data;
    const newCategories = { ...currentCategories, [key]: !currentCategories[key] };
    setOptimisticCategories(newCategories);
    updatePreference({
      emailEnabled,
      locale,
      pushEnabled,
      categories: newCategories,
    });
  };

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={openEmailSettings ? ['left', 'right', 'bottom'] : undefined}>
      {!openTnc && !openPnp && !openEmailSettings && (
        <>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <ChevronLeft size={24} color="#1A1A1A" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Pengaturan</Text>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.content, { paddingBottom: 40 }]}>
            {/* TODO: unhide this once the KYC process is complete */}
            {/* <Text style={styles.sectionTitle}>UMUM</Text>
            <SettingItem title="Bahasa" sub="Bahasa Indonesia" icon={Globe} />
            <SettingItem title="Zona Waktu" sub="WIB (GMT+7)" icon={Clock} /> */}

            <Text style={[styles.sectionTitle, { marginTop: 24 }]}>NOTIFIKASI</Text>
            <SettingItem
              title="General Notification"
              sub="Notifikasi transfer & keamanan"
              type="switch"
              value={categories?.general ?? false}
              onPress={() => toggleSwitch('general')}
              disabled={isPending}
            />
            <SettingItem
              title="Notifikasi Pembayaran"
              sub="VA diterima & Transfer selesai"
              type="switch"
              value={categories?.transaction ?? false}
              onPress={() => toggleSwitch('transaction')}
              disabled={isPending}
            />
            <SettingItem
              title="Pengingat Transfer"
              sub="Reminder jika VA belum dibayar"
              type="switch"
              value={categories?.reminder ?? false}
              onPress={() => toggleSwitch('reminder')}
              disabled={isPending}
            />
            <SettingItem
              title="Tips & Promosi"
              sub="Tips penggunaan & penawaran"
              type="switch"
              value={categories?.marketing ?? false}
              onPress={() => toggleSwitch('marketing')}
              disabled={isPending}
            />

            <Text style={[styles.sectionTitle, { marginTop: 24 }]}>TENTANG</Text>
            <SettingItem onPress={() => setOpenTnc(true)} title="Syarat & Ketentuan" />
            <SettingItem onPress={() => setOpenPnp(true)} title="Kebijakan Privasi" />
            <SettingItem title="Versi Aplikasi" sub={appVersion} />

            <Text style={[styles.sectionTitle, { marginTop: 24 }]}>AKUN</Text>
            <TouchableOpacity
              style={styles.emailItem}
              onPress={() => {
                setEmailFlowEntryPoint('settings');
                setEmailDraft(null);
                setOpenEmailSettings(true);
              }}
              disabled={isEmailVerified}
              activeOpacity={0.7}>
              <View style={styles.emailItemLeft}>
                <Mail size={22} color="#5C5C5C" strokeWidth={1.5} />
                <View style={styles.emailItemText}>
                  <Text style={styles.emailItemTitle}>Email</Text>
                  <Text style={styles.emailItemSub}>{email || t('settings.noEmail')}</Text>
                </View>
              </View>
              <View style={styles.emailItemRight}>
                <View
                  style={[
                    styles.emailStatus,
                    isEmailVerified ? styles.emailVerifiedStatus : styles.emailUnverifiedStatus,
                  ]}>
                  <Text
                    style={[
                      styles.emailStatusText,
                      isEmailVerified
                        ? styles.emailVerifiedStatusText
                        : styles.emailUnverifiedStatusText,
                    ]}>
                    {isEmailVerified ? t('settings.emailVerified') : t('settings.emailUnverified')}
                  </Text>
                </View>
                {!isEmailVerified && <ChevronRight size={20} color="#737373" />}
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.deleteItem}
              onPress={() => navigation.navigate('DeleteAccount')}
              activeOpacity={0.7}>
              <View style={styles.deleteItemLeft}>
                <Trash2 size={22} color="#E25C5C" strokeWidth={1.5} />
                <View>
                  <Text style={styles.deleteItemTitle}>Hapus Akun</Text>
                  <Text style={styles.deleteItemSub}>Hapus akun dan data secara permanen</Text>
                </View>
              </View>
              <ChevronLeft
                size={20}
                color="#E25C5C"
                style={{ transform: [{ rotate: '180deg' }] }}
              />
            </TouchableOpacity>
          </ScrollView>
        </>
      )}

      {openTnc && <TermsAndConditionContent onClose={() => setOpenTnc(false)} />}
      {openPnp && <PrivacyAndPolicyContent onClose={() => setOpenPnp(false)} />}
      {openEmailSettings && (
        <EmailVerificationFlow
          email={email}
          isVerified={isEmailVerified}
          continueToKyc={shouldContinueToKyc}
          onEmailChange={setEmailDraft}
          onBack={() => {
            if (emailFlowEntryPoint !== 'settings') {
              navigation.goBack();
              return;
            }
            setOpenEmailSettings(false);
          }}
          onDone={() => {
            if (shouldContinueToKyc) {
              navigation.replace('KycIntro');
              return;
            }
            setEmailDraft(null);
            setOpenEmailSettings(false);
          }}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFF' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, gap: 16 },
  headerTitle: { fontFamily: 'Switzer-Semibold', fontSize: 22, color: '#1A1A1A' },
  content: { paddingHorizontal: 20 },
  sectionTitle: { fontSize: 12, fontFamily: 'Switzer-Medium', color: '#737373', marginBottom: 8 },
  emailItem: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  emailItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  emailItemText: {
    flex: 1,
  },
  emailItemTitle: {
    color: '#1A1A1A',
    fontSize: 16,
    fontFamily: 'Switzer-Medium',
  },
  emailItemSub: {
    marginTop: 2,
    color: '#737373',
    fontSize: 12,
    fontFamily: 'Switzer-Regular',
  },
  emailItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emailStatus: {
    minHeight: 26,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 28,
  },
  emailUnverifiedStatus: {
    backgroundColor: '#FFF7CC',
  },
  emailVerifiedStatus: {
    backgroundColor: '#DCFCE7',
  },
  emailStatusText: {
    fontSize: 12,
    fontFamily: 'Switzer-Regular',
  },
  emailUnverifiedStatusText: {
    color: '#D97706',
  },
  emailVerifiedStatusText: {
    color: '#16A34A',
  },
  deleteItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  deleteItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  deleteItemTitle: {
    fontSize: 16,
    fontFamily: 'Switzer-Medium',
    color: '#E25C5C',
  },
  deleteItemSub: {
    fontSize: 12,
    fontFamily: 'Switzer-Regular',
    color: '#E25C5C',
    marginTop: 2,
    opacity: 0.7,
  },
});
