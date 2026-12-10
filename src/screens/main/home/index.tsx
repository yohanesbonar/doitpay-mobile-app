import { useNavigation } from '@react-navigation/native';
import { HomeView } from '../../../features/main/home';
import React from 'react';
import { trackPostHogEvent } from '@/analytics/posthog';
import { useTransferFeatureAvailability } from '@/features/transfer/hooks/useTransferFeatureAvailability';
import { useKycGate } from '@/hooks/useKycGate';

const HomeScreen = ({ isPinLocked }: { isPinLocked: boolean }) => {
  const navigation = useNavigation<any>();
  const { transferEnabled, isLoading: isFeatureLoading } = useTransferFeatureAvailability();

  const canTransfer = isFeatureLoading || transferEnabled;
  const runWithKycGate = useKycGate('home');

  const goToSearchAccount = () => {
    runWithKycGate(() => {
      trackPostHogEvent('transfer_started', {
        entry_point: 'home_search_account',
      });

      navigation.navigate('SearchAccount');
    });
  };

  const onPressBack = () => {
    navigation.goBack();
  };

  const goToBankAccounts = () => {
    navigation.navigate('BankAccounts');
  };

  const goToAddEmail = () => {
    navigation.navigate('Settings', {
      openEmailSettings: true,
      emailVerificationSource: 'home',
    });
  };

  const goToNotifications = () => {
    navigation.navigate('Notification');
  };

  const goToTransactionDetail = (params: {
    id: string;
    referenceId?: string;
    type?: string;
    status?: string;
  }) => {
    navigation.navigate('TransactionDetail', {
      transactionId: params.id,
      referenceId: params.referenceId ?? '',
      type: params.type ?? '',
      status: params.status,
    });
  };

  const goToTransferDetail = (params: {
    bankData: any;
    accountData: any;
    beneficiaryId: string;
  }) => {
    if (!canTransfer) {
      return;
    }

    runWithKycGate(() => {
      trackPostHogEvent('transfer_started', {
        entry_point: 'home_recent_beneficiary',
        destination_bank: params.bankData?.shortName || params.bankData?.name || 'unknown',
      });

      navigation.navigate('TransferDetail', params);
    });
  };

  return (
    <HomeView
      goToSearchAccount={goToSearchAccount}
      onPressBack={onPressBack}
      goToBankAccounts={goToBankAccounts}
      goToNotification={goToNotifications}
      onAddEmail={goToAddEmail}
      isPinLocked={isPinLocked}
      goToTransactionDetail={goToTransactionDetail}
      goToTransferDetail={goToTransferDetail}
    />
  );
};

export default HomeScreen;
