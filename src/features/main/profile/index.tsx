import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Settings, CreditCard, ShieldCheck, HelpCircle, FileText } from 'lucide-react-native';
import { useTheme } from '../../../theme/ThemeProvider';
import { createStyles } from './styles';
import ProfileMenuItem from './components/ProfileMenuItem';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { handleLogout } from '@/utils/Common';
import { NotificationIconWithBadge } from '@/components/molecules/NotificationIconWithBadge';
import { useGetProfileMeQuery } from '@/features/user/hooks/useGetProfileMeQuery';
import { ProfileCard } from './components/ProfileCard';
import { KycCard } from './components/KycCard';
import { ProfileCardSkeleton } from './components/ProfileCardSkeleton';
import { KycCardSkeleton } from './components/KycCardSkeleton';
import { useGetLimitMeQuery } from '@/features/user/hooks/useGetLimitMeQuery';
import { KycStatus } from '@/features/onboarding/kyc/types';
import { KycUnverifiedBanner } from '@/features/kyc/components/KycUnverifiedBanner';
import DeviceInfo from 'react-native-device-info';
import { LogoutConfirmationModal } from './components/LogoutConfirmationModal';
import { useKycGate } from '@/hooks/useKycGate';
import { useTabBarScrollHandler } from '@/navigation/TabBarScrollContext';

export const Profile = () => {
  const appVersion = DeviceInfo.getVersion();

  const { colors } = useTheme();
  const styles = createStyles(colors);
  const navigation = useNavigation<any>();
  const runWithKycGate = useKycGate('profile');
  const handleTabBarScroll = useTabBarScrollHandler();

  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);

  const {
    data: profileData,
    isLoading: loadingProfile,
    refetch: refetchProfile,
  } = useGetProfileMeQuery();
  const { data: limitData, isLoading: loadingLimit, refetch: refetchLimit } = useGetLimitMeQuery();
  const kycStatus = profileData?.data?.kycStatus;

  const onPressKycBadge = () => {
    if (kycStatus === KycStatus.REJECTED || kycStatus === KycStatus.PENDING) {
      // KycResult loads /v1/kyc/status itself (reason, attempts).
      navigation.navigate('KycResult');
      return;
    }
    // ProfileCard disables the badge when verified, so anything left is unverified.
    runWithKycGate(() => navigation.navigate('KycIntro'));
  };

  const isLoading = loadingProfile || loadingLimit;

  const handlePullRefresh = useCallback(async () => {
    setIsPullRefreshing(true);
    try {
      await Promise.all([refetchProfile(), refetchLimit()]);
    } finally {
      setIsPullRefreshing(false);
    }
  }, [refetchProfile, refetchLimit]);

  useFocusEffect(
    useCallback(() => {
      refetchProfile();
      refetchLimit();
    }, [refetchProfile, refetchLimit]),
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profil</Text>
        <NotificationIconWithBadge onPress={() => navigation.navigate('Notification')} />
      </View>
      {/* Pulled up over the header's marginBottom so it sits right under the header divider. */}
      <KycUnverifiedBanner
        kycStatus={kycStatus}
        isEmailVerified={profileData?.data?.isEmailVerified}
        style={{ marginTop: -14, marginBottom: 14 }}
      />
      <ScrollView
        style={styles.container}
        onScroll={handleTabBarScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isPullRefreshing} onRefresh={handlePullRefresh} />
        }>
        {isLoading || !profileData ? (
          <ProfileCardSkeleton />
        ) : (
          <ProfileCard {...profileData.data} onPressKycBadge={onPressKycBadge} />
        )}
        {isLoading || !profileData || !limitData ? (
          <KycCardSkeleton />
        ) : (
          <KycCard
            limitAmount={limitData?.data?.dailyLimitTotal - limitData?.data?.dailyLimitUsed || 0}
            kycStatus={profileData.data.kycStatus}
          />
        )}

        <View style={styles.menuSection}>
          <ProfileMenuItem
            title="Pengaturan"
            icon={Settings}
            onPress={() => navigation.navigate('Settings')}
          />
          <ProfileMenuItem
            title="E-Statement"
            icon={FileText}
            onPress={() => navigation.navigate('EStatement')}
          />
          <ProfileMenuItem
            title="Rekening Bank"
            icon={CreditCard}
            onPress={() => navigation.navigate('BankAccounts')}
          />
          <ProfileMenuItem
            title="Keamanan & PIN"
            icon={ShieldCheck}
            onPress={() => navigation.navigate('Security')}
          />
          <ProfileMenuItem
            title="Pusat Bantuan"
            icon={HelpCircle}
            onPress={() => navigation.navigate('HelpCenter')}
            showBorder={false}
          />
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          activeOpacity={0.7}
          onPress={() =>
            setTimeout(() => {
              setIsModalVisible(true);
            }, 250)
          }>
          <Text style={styles.logoutText}>Keluar</Text>
        </TouchableOpacity>
        <View style={{ alignItems: 'center', marginTop: 20, marginBottom: 200 }}>
          <Text style={{ fontSize: 14 }}>Versi {appVersion}</Text>
        </View>
      </ScrollView>
      <LogoutConfirmationModal
        visible={isModalVisible}
        colors={colors}
        styles={styles}
        onClose={() => setIsModalVisible(false)}
        onConfirm={() => {
          setIsModalVisible(false);
          handleLogout();
        }}
      />
    </SafeAreaView>
  );
};

export default Profile;
