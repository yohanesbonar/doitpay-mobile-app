import React, { useEffect, useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
  NavigationContainerRef,
} from '@react-navigation/native';
import { useTheme } from '../theme/ThemeProvider';
import { ActivityIndicator, StatusBar, View } from 'react-native';

import Onboarding from '../screens/onboarding/onboardingLanding';
import { AuthEntry } from '../features/onboarding/authEntry';
import BankList from '../screens/transfer/bankList';
import AddBankRecipient from '../screens/transfer/addBankAccount';
import { useAuthStore } from '../storage/useAuthStore';
import MainTabNavigator from './page-navigators/MainTabNavigator';
import { Settings } from '../features/main/profile/Settings';
import { Security } from '../features/main/profile/Security';
import { BankAccounts } from '../features/main/profile/BankAccount';
import { HelpCenter } from '../features/main/profile/HelpCenter';
import { EStatement } from '../features/main/profile/EStatement';
import Profile from '../features/main/profile';
import TransferDetail from '../screens/transfer/transferDetail';
import PaymentInstruction from '../screens/transfer/paymentInstruction';
import ManualBankPaymentScreen from '../screens/transfer/manualBankPayment';
import ManualBankVerificationScreen from '../screens/transfer/manualBankVerification';
import TransferProcessing from '../screens/transfer/transferProcessing';
import PaymentReceipt from '../screens/transfer/paymentReceipt';
import SearchAccountScreen from '../screens/transfer/searchAccount';
import WelcomeTransferScreen from '../screens/transfer/welcomeTransfer';
import { ForgotPin } from '@/features/onboarding/forgot-pin';
import { BeneficiaryScreen } from '@/screens/main/beneficiary/beneficiary-screen';
import RequestPaymentScreen from '../screens/transfer/requestPayment';
import { NotificationListScreen } from '@/screens/notification/NotificationListScreen';
import TransferFailedScreen from '../screens/transfer/transferFailed';
import PaymentExpired from '../screens/transfer/paymentExpired';
import { TransactionDetailScreen } from '@/screens/transaction/transaction-detail';
import { TransactionHistoryScreen } from '@/screens/main/transaction-history/transaction-history';
import { DeleteAccount } from '@/features/main/profile/DeleteAccount';
import { DeleteAccountStatus } from '@/features/main/profile/DeleteAccountStatus';
import { ChangePin } from '@/features/main/profile/ChangePin';
import { ChangePinSuccess } from '@/features/main/profile/ChangePinSuccess';
import { BiometricLoginSetup } from '@/features/main/profile/BiometricLoginSetup';
import DisputeHelpCenterScreen from '@/screens/dispute/helpCenter';
import DisputeIssueTypeScreen from '@/screens/dispute/issueType';
import DisputeAttachmentScreen from '@/screens/dispute/attachment';
import DisputeReviewScreen from '@/screens/dispute/review';
import DisputeSubmittedScreen from '@/screens/dispute/submitted';
import DisputeListScreen from '@/screens/dispute/list';
import DisputeDetailScreen from '@/screens/dispute/detail';
import DisputeAddResponseScreen from '@/screens/dispute/addResponse';
import DisputeReportCenterScreen from '@/screens/dispute/reportCenter';
import ActivateQrisScreen from '@/screens/kyc/activateQris';
import CaptureKtpScreen from '@/screens/kyc/captureKtp';
import CaptureSelfieScreen from '@/screens/kyc/captureSelfie';
import ConfirmDataScreen from '@/screens/kyc/confirmData';
import DataSubmittedScreen from '@/screens/kyc/dataSubmitted';
import KycIntroScreen from '@/screens/kyc/kycIntro';
import KycFullTermsScreen from '@/screens/kyc/fullTerms';
import KycPrivacyPolicyScreen from '@/screens/kyc/privacyPolicy';
import KycResultScreen from '@/screens/kyc/kycResult';
import { useKycResultRedirect } from '@/hooks/useKycResultRedirect';
import { KycRequiredSheet } from '@/features/kyc/kycGate/KycRequiredSheet';
import { useKycGateStore } from '@/storage/useKycGateStore';
import { EmailActionRequiredBottomSheet } from '@/components/molecules/EmailActionRequiredBottomSheet';
import { useGetProfileMeQuery } from '@/features/user/hooks/useGetProfileMeQuery';
import { KycPendingStatus } from '@/features/onboarding/kyc/KycPendingStatus';

const Stack = createNativeStackNavigator();

interface RootNavigatorProps {
  navigationRef: React.RefObject<NavigationContainerRef<any>>;
  isPinLocked?: boolean;
  onReady?: () => void;
  onStateChange?: () => void;
}

export default function RootNavigator({
  navigationRef,
  isPinLocked = false,
  onReady,
  onStateChange,
}: RootNavigatorProps) {
  const { colors, theme } = useTheme();
  const navigationTheme = theme === 'light' ? DefaultTheme : DarkTheme;
  const [isNavReady, setIsNavReady] = useState(false);

  const accessToken = useAuthStore((state) => state.accessToken);
  const isAuthenticated = !!accessToken;
  const kycGateStatus = useKycGateStore((state) => state.gateStatus);
  const kycGateEntryPoint = useKycGateStore((state) => state.gateEntryPoint);
  const closeKycGate = useKycGateStore((state) => state.closeGate);
  const emailGateStatus = useKycGateStore((state) => state.emailGateStatus);
  const closeEmailGate = useKycGateStore((state) => state.closeEmailGate);
  const pendingForgotPinRedirect = useAuthStore((state) => state.pendingForgotPinRedirect);
  const clearPendingForgotPinRedirect = useAuthStore(
    (state) => state.clearPendingForgotPinRedirect,
  );
  const pendingHomeRedirect = useAuthStore((state) => state.pendingHomeRedirect);
  const setPendingHomeRedirect = useAuthStore((state) => state.setPendingHomeRedirect);

  const {
    data: profileData,
    isLoading: isProfileLoading,
    refetch: refetchProfile,
  } = useGetProfileMeQuery({
    enabled: isAuthenticated,
  });
  const isPendingDeletion = !!profileData?.data?.isRequestDeleteAccount;

  const initialRouteName = !isAuthenticated
    ? undefined
    : isProfileLoading
      ? 'AuthLoading'
      : isPendingDeletion
        ? 'DeleteAccountStatus'
        : 'MainTabs';

  // Handle redirect DeleteAccountStatus dengan aman setelah NavigationContainer benar-benar ready
  useEffect(() => {
    if (!isNavReady || !isAuthenticated || isProfileLoading || !isPendingDeletion) return;

    if (navigationRef.current?.isReady()) {
      const currentRoute = navigationRef.current.getCurrentRoute()?.name;
      if (currentRoute !== 'DeleteAccountStatus') {
        navigationRef.current.reset({
          index: 0,
          routes: [{ name: 'DeleteAccountStatus' }],
        });
      }
    }
  }, [isNavReady, isAuthenticated, isProfileLoading, isPendingDeletion, navigationRef]);

  useEffect(() => {
    if (!isNavReady || isAuthenticated || !pendingForgotPinRedirect) return;

    if (navigationRef.current?.isReady()) {
      navigationRef.current.reset({ index: 0, routes: [{ name: 'ForgotPin' }] });
      clearPendingForgotPinRedirect();
    }
  }, [
    isNavReady,
    isAuthenticated,
    pendingForgotPinRedirect,
    navigationRef,
    clearPendingForgotPinRedirect,
  ]);

  // Newly registered users with an access token finish onboarding at Home after their profile loads.
  useEffect(() => {
    if (!isNavReady || !isAuthenticated || isProfileLoading || !pendingHomeRedirect) return;
    if (isPendingDeletion) {
      setPendingHomeRedirect(false);
      return;
    }

    if (navigationRef.current?.isReady()) {
      navigationRef.current.reset({
        index: 0,
        routes: [{ name: 'MainTabs' }],
      });
      setPendingHomeRedirect(false);
    }
  }, [
    isNavReady,
    isAuthenticated,
    isProfileLoading,
    isPendingDeletion,
    pendingHomeRedirect,
    navigationRef,
    setPendingHomeRedirect,
  ]);

  useKycResultRedirect({
    navigationRef,
    enabled:
      isNavReady &&
      isAuthenticated &&
      !isProfileLoading &&
      !isPendingDeletion &&
      !pendingHomeRedirect,
    kycStatus: profileData?.data?.kycStatus,
    refetchProfile,
  });

  const handleOnReady = () => {
    setIsNavReady(true);
    onReady?.();
  };

  return (
    <NavigationContainer
      theme={navigationTheme}
      ref={navigationRef}
      onReady={handleOnReady}
      onStateChange={onStateChange}>
      <StatusBar
        backgroundColor={colors.background}
        barStyle={theme === 'dark' ? 'light-content' : 'dark-content'}
      />
      <Stack.Navigator initialRouteName={initialRouteName} screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <Stack.Group>
            <Stack.Screen name="MainApp" component={Onboarding} />
            <Stack.Screen name="AuthEntry" component={AuthEntry} />
            <Stack.Screen name="ForgotPin" component={ForgotPin} />
            <Stack.Screen name="KycPendingStatus" component={KycPendingStatus} />
          </Stack.Group>
        ) : isProfileLoading ? (
          <Stack.Screen name="AuthLoading">
            {() => (
              <View
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  alignItems: 'center',
                  backgroundColor: colors.background,
                }}>
                <ActivityIndicator size="large" />
              </View>
            )}
          </Stack.Screen>
        ) : (
          <Stack.Group>
            <Stack.Screen name="MainTabs">
              {() => <MainTabNavigator isPinLocked={isPinLocked} />}
            </Stack.Screen>
            <Stack.Screen name="BankList" component={BankList} />
            <Stack.Screen name="AddBankRecipient" component={AddBankRecipient} />
            <Stack.Screen name="TransferDetail" component={TransferDetail} />
            <Stack.Screen name="PaymentInstruction" component={PaymentInstruction} />
            <Stack.Screen name="ManualBankPayment" component={ManualBankPaymentScreen} />
            <Stack.Screen
              name="ManualBankVerification"
              component={ManualBankVerificationScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="TransferProcessing"
              component={TransferProcessing}
              options={{
                gestureEnabled: false,
                headerShown: false,
              }}
            />
            <Stack.Screen
              name="PaymentReceipt"
              component={PaymentReceipt}
              options={{
                gestureEnabled: false,
                headerShown: false,
              }}
            />
            <Stack.Screen name="Settings" component={Settings} />
            <Stack.Screen name="Security" component={Security} />
            <Stack.Screen name="BiometricLoginSetup" component={BiometricLoginSetup} />
            <Stack.Screen name="BankAccounts" component={BankAccounts} />
            <Stack.Screen name="HelpCenter" component={HelpCenter} />
            <Stack.Screen name="EStatement" component={EStatement} />
            <Stack.Screen name="Beneficiary" component={BeneficiaryScreen} />
            <Stack.Screen name="History" component={TransactionHistoryScreen} />
            <Stack.Screen name="Profile" component={Profile} />
            <Stack.Screen name="SearchAccount" component={SearchAccountScreen} />
            <Stack.Screen name="RequestPayment" component={RequestPaymentScreen} />
            <Stack.Screen name="Notification" component={NotificationListScreen} />
            <Stack.Screen name="TransferFailed" component={TransferFailedScreen} />
            <Stack.Screen name="PaymentExpired" component={PaymentExpired} />
            <Stack.Screen name="TransactionDetail" component={TransactionDetailScreen} />
            <Stack.Screen name="DeleteAccount" component={DeleteAccount} />
            <Stack.Screen name="DeleteAccountStatus" component={DeleteAccountStatus} />
            <Stack.Screen name="ChangePin" component={ChangePin} />
            <Stack.Screen
              name="ChangePinSuccess"
              component={ChangePinSuccess}
              options={{ gestureEnabled: false }}
            />
            <Stack.Screen name="DisputeHelpCenter" component={DisputeHelpCenterScreen} />
            <Stack.Screen name="DisputeReportCenter" component={DisputeReportCenterScreen} />
            <Stack.Screen name="DisputeIssueType" component={DisputeIssueTypeScreen} />
            <Stack.Screen name="DisputeAttachment" component={DisputeAttachmentScreen} />
            <Stack.Screen name="DisputeReview" component={DisputeReviewScreen} />
            <Stack.Screen name="DisputeSubmitted" component={DisputeSubmittedScreen} />
            <Stack.Screen name="DisputeList" component={DisputeListScreen} />
            <Stack.Screen name="DisputeDetail" component={DisputeDetailScreen} />
            <Stack.Screen name="DisputeAddResponse" component={DisputeAddResponseScreen} />
            <Stack.Screen name="ActivateQris" component={ActivateQrisScreen} />
            <Stack.Screen name="KycIntro" component={KycIntroScreen} />
            <Stack.Screen name="KycFullTerms" component={KycFullTermsScreen} />
            <Stack.Screen name="KycPrivacyPolicy" component={KycPrivacyPolicyScreen} />
            <Stack.Screen name="KycResult" component={KycResultScreen} />
            <Stack.Screen name="CaptureKtp" component={CaptureKtpScreen} />
            <Stack.Screen name="CaptureSelfie" component={CaptureSelfieScreen} />
            <Stack.Screen name="ConfirmKycData" component={ConfirmDataScreen} />
            <Stack.Screen name="KycDataSubmitted" component={DataSubmittedScreen} />
          </Stack.Group>
        )}
      </Stack.Navigator>
      {isAuthenticated && (
        <KycRequiredSheet
          status={kycGateStatus}
          entryPoint={kycGateEntryPoint}
          onClose={closeKycGate}
          onNavigate={(route) => {
            closeKycGate();
            navigationRef.current?.navigate(route);
          }}
        />
      )}
      {isAuthenticated && (
        <EmailActionRequiredBottomSheet
          emailStatus={emailGateStatus}
          onClose={closeEmailGate}
          onAddEmail={() => {
            closeEmailGate();
            navigationRef.current?.navigate('Settings', {
              openEmailSettings: true,
              emailVerificationSource: 'kycGate',
              continueToKyc: true,
            });
          }}
          onVerifyEmail={() => {
            closeEmailGate();
            navigationRef.current?.navigate('Settings', {
              openEmailSettings: true,
              emailVerificationSource: 'kycGate',
              continueToKyc: true,
            });
          }}
        />
      )}
    </NavigationContainer>
  );
}
