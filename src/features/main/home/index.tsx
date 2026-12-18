import { AppState, Image, Text, View, ScrollView, RefreshControl } from 'react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useTheme } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from './styles.ts';
import { useTranslation } from 'react-i18next';
import SizedBox from '../../../components/SizedBox';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TransferLimitCard } from './components/TransferLimitCard.tsx';
import { RecentActivityItem } from './components/RecentActivityItem.tsx';
import { RecentRecipient } from './components/RecentRecipient.tsx';
import { SearchBar } from './components/SearchBar.tsx';
import { UnprotectedAccount } from './components/UnprotectedAccount.tsx';
import { EmailVerificationCard } from './components/EmailVerificationCard.tsx';
import { DeletionInProgressBanner } from './components/DeletionInProgressBanner.tsx';
import {
  RecentActivitySkeleton,
  RecentBeneficiarySkeleton,
  TransferLimitSkeleton,
} from './components/HomeSkeletons.tsx';
import { NotificationIconWithBadge } from '@/components/molecules/NotificationIconWithBadge';
import { storage, StorageKey } from '../../../storage/index.ts';
import { CompleteAccountPopup } from '@/components/molecules/CompleteAccountPopup';
import { useAuthStore } from '@/storage/useAuthStore.ts';
import { useGetHomeAggregateQuery } from './hooks/useGetHomeAggregateQuery.ts';
import { useGetProfile } from '@/hooks/useMeMutation.ts';
import { useGetProfileMeQuery } from '@/features/user/hooks/useGetProfileMeQuery.ts';
import { KycUnverifiedBanner } from '@/features/kyc/components/KycUnverifiedBanner';
import LogoDoitpay from '@/assets/icons/ic-logo.svg';
import EmptyHomeIcon from '@/assets/icons/ic-empty-home.svg';
import { trackPostHogEvent } from '@/analytics/posthog';
import { useKycGateStore } from '@/storage/useKycGateStore';
import { useTabBarScrollHandler } from '@/navigation/TabBarScrollContext';

interface HomeViewProps {
  goToSearchAccount: () => void;
  onPressBack: () => void;
  goToBankAccounts: () => void;
  goToNotification: () => void;
  onAddEmail: (mode: 'add' | 'verify') => void;
  isPinLocked: boolean;
  goToTransactionDetail: (params: {
    id: string;
    referenceId?: string;
    type?: string;
    status?: string;
  }) => void;
  goToTransferDetail: (params: { bankData: any; accountData: any; beneficiaryId: string }) => void;
}

export const HomeView = (props: HomeViewProps) => {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { t } = useTranslation();
  const handleTabBarScroll = useTabBarScrollHandler();

  const [isAccountSheetMounted, setIsAccountSheetMounted] = useState(false);
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);
  const { isNewUser, setIsNewUser } = useAuthStore();
  const emailGateStatus = useKycGateStore((state) => state.emailGateStatus);
  const openEmailGate = useKycGateStore((state) => state.openEmailGate);
  const hasAutoOpenedMissingEmailGate = useRef(false);

  const { data: homeAggregate, isLoading, refetch } = useGetHomeAggregateQuery();
  const { data: profile, refetch: refetchProfile } = useGetProfileMeQuery();
  const isHomeFocused = useIsFocused();

  const refreshHomeData = useCallback(() => {
    void Promise.all([refetch(), refetchProfile()]);
  }, [refetch, refetchProfile]);

  const handlePullRefresh = useCallback(async () => {
    setIsPullRefreshing(true);
    try {
      await Promise.all([refetch(), refetchProfile()]);
    } finally {
      setIsPullRefreshing(false);
    }
  }, [refetch, refetchProfile]);

  useFocusEffect(
    useCallback(() => {
      refreshHomeData();
    }, [refreshHomeData]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active' && isHomeFocused) {
        refreshHomeData();
      }
    });

    return () => subscription.remove();
  }, [isHomeFocused, refreshHomeData]);

  const homeData = homeAggregate?.data;
  const transferLimit = homeData?.transferLimit;
  const recentTransactions = homeData?.recentTransactions ?? [];
  const recentBeneficiaries = homeData?.recentBeneficiaries ?? [];
  const transferQuota = homeData?.transferQuota;
  const emailFlowMode = profile?.data?.email?.trim() ? 'verify' : 'add';
  const hasKycPending = homeData?.pendingActions.some((a) => a.code === 'KYC_INCOMPLETE') ?? false;
  const hasTrackedHomeViewRef = useRef(false);

  useEffect(() => {
    if (
      hasAutoOpenedMissingEmailGate.current ||
      props.isPinLocked ||
      !isHomeFocused ||
      !profile?.data
    ) {
      return;
    }

    if (!profile.data.email?.trim() && profile.data.isEmailVerified === false) {
      hasAutoOpenedMissingEmailGate.current = true;
      if (emailGateStatus !== 'missing') openEmailGate('missing', 'home');
    }
  }, [emailGateStatus, isHomeFocused, openEmailGate, profile?.data, props.isPinLocked]);

  useEffect(() => {
    if (hasTrackedHomeViewRef.current) return;

    trackPostHogEvent('home_viewed', {
      account_status: hasKycPending ? 'PENDING_APPROVAL' : 'ACTIVE',
    });
    hasTrackedHomeViewRef.current = true;
  }, [hasKycPending]);

  useEffect(() => {
    if (isNewUser) {
      setIsNewUser(false);
    }
  }, [isNewUser]);

  useEffect(() => {
    const hasShown = false;
    if (!hasShown && isNewUser) {
      setTimeout(() => {
        handleOpenAccountSheet();
      }, 500);
      storage.set(StorageKey.HAS_SHOWN_COMPLETE_ACCOUNT_HOME, true);
    }
  }, []);

  const handleOpenAccountSheet = useCallback(() => {
    setIsAccountSheetMounted(true);
  }, []);

  const handleGoToAddBank = () => {
    setIsAccountSheetMounted(false);
    storage.set(StorageKey.HAS_SHOWN_COMPLETE_ACCOUNT_HOME, true);
    props.goToBankAccounts();
  };

  const onCloseCompleteModal = () => {
    setIsAccountSheetMounted(false);
    storage.set(StorageKey.HAS_SHOWN_COMPLETE_ACCOUNT_HOME, true);
  };

  return (
    <SafeAreaView style={styles.safeAreaContainer}>
      <View style={[styles.headerContainer, { flex: 1 }]}>
        <View style={styles.headerWrapper}>
          <LogoDoitpay />
          <NotificationIconWithBadge onPress={props.goToNotification} />
        </View>
        <KycUnverifiedBanner
          kycStatus={profile?.data?.kycStatus}
          isEmailVerified={profile?.data?.isEmailVerified}
          style={{ marginBottom: 12 }}
        />

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 30 }}
          onScroll={handleTabBarScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isPullRefreshing} onRefresh={handlePullRefresh} />
          }>
          <DeletionInProgressBanner isShow={profile?.data?.isRequestDeleteAccount ?? false} />
          <View style={styles.dailyLimitWrapper}>
            {isLoading || !homeData ? (
              <TransferLimitSkeleton />
            ) : (
              <TransferLimitCard
                freeTransferQuotaRemaining={transferQuota?.freeTransferQuotaRemaining ?? 0}
                freeTransferQuotaTotal={transferQuota?.freeTransferQuotaTotal ?? 0}
                freeTransferQuotaUsed={transferQuota?.freeTransferQuotaUsed ?? 0}
                transferFee={transferQuota?.transferFee ?? 0}
                maxLimit={(transferLimit?.maxAmount ?? 0) - (transferLimit?.usage ?? 0)}
                amountReceived={transferLimit?.amountReceived ?? 0}
                isKycVerified={!hasKycPending}
                freeQuotaResetType={transferQuota?.freeQuotaResetType}
              />
            )}
          </View>

          <View style={styles.mainWrapper}>
            {recentBeneficiaries.length > 0 || recentTransactions.length > 0 ? (
              <View style={{ flex: 1 }}>
                <SearchBar onPress={props.goToSearchAccount} />
                <SizedBox height={24} />
                <View>
                  <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 12 }}>
                    {t('home.lastSend')}
                  </Text>
                  {isLoading ? (
                    <RecentBeneficiarySkeleton />
                  ) : recentBeneficiaries.length === 0 ? (
                    <View style={styles.sectionEmptyContainer}>
                      <Image
                        source={require('../../../assets/images/ic-empty-beneficiary.png')}
                        style={styles.sectionEmptyImage}
                      />
                      <Text style={styles.sectionEmptyText}>Belum ada penerima terakhir</Text>
                    </View>
                  ) : (
                    <View style={{ marginRight: -24 }}>
                      <RecentRecipient
                        data={recentBeneficiaries}
                        onPressItem={(b) =>
                          props.goToTransferDetail({
                            bankData: { shortName: b.bankCode, logoUrl: null },
                            accountData: {
                              accountHolderName: b.name,
                              accountNumber: b.accountNumber,
                            },
                            beneficiaryId: b.id,
                          })
                        }
                      />
                    </View>
                  )}
                </View>

                <SizedBox height={24} />
                <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 12 }}>
                  {t('home.lastActivity')}
                </Text>
                <View style={{ paddingBottom: 75 }}>
                  {isLoading ? (
                    <RecentActivitySkeleton />
                  ) : recentTransactions.length === 0 ? (
                    <View style={styles.sectionEmptyContainer}>
                      <Text style={styles.sectionEmptyText}>Belum ada aktivitas transaksi</Text>
                    </View>
                  ) : (
                    recentTransactions.map((item) => (
                      <RecentActivityItem
                        key={item.id}
                        item={item}
                        onPress={() =>
                          props.goToTransactionDetail({
                            id: item.id,
                            referenceId: item.referenceId,
                            type: item.type,
                            status: item.status,
                          })
                        }
                      />
                    ))
                  )}
                </View>
              </View>
            ) : (
              <View style={styles.sectionEmptyContainer}>
                <EmptyHomeIcon />
                <Text
                  style={{
                    color: colors.text,
                    fontFamily: 'Switzer-Semibold',
                    fontSize: 22,
                  }}>
                  Belum ada aktivitas
                </Text>
                <Text
                  style={{
                    textAlign: 'center',
                    color: colors.text,
                    fontFamily: 'Switzer-Regular',
                    fontSize: 14,
                    marginTop: 6,
                    lineHeight: 20,
                  }}>
                  Lakukan transfer, atau terima uang untuk melihat aktivitas terbaru di sini
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
      {isAccountSheetMounted && (
        <CompleteAccountPopup
          isVisible={false}
          onClose={onCloseCompleteModal}
          onAddAccount={handleGoToAddBank}
          withButtonClose={true}
        />
      )}
    </SafeAreaView>
  );
};
