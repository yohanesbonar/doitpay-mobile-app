import React, { useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Dimensions,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CheckCircle2,
  Clock,
  XCircle,
  TriangleAlert,
  FlagIcon,
  Share2,
  Undo2,
} from 'lucide-react-native';
import HeaderToolbar from '@/components/molecules/HeaderToolbar';
import { FeeInfoButton } from '@/components/molecules/FeeInfoButton';
import { styles, receiptStyles } from './styles';
import { formatNumber } from '@/utils/Common';
import ViewShot from 'react-native-view-shot';
import Share from 'react-native-share';
import { useFocusEffect } from '@react-navigation/native';
import { TransactionStatus, TransactionType } from '@/features/transaction/types';
import { useTransactionReceiptQuery } from '@/features/transaction/hooks/useTransactionReceiptQuery';
import { TransactionReceiptData } from '@/features/transaction/api/transaction';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const STATUS_CONFIG: Record<
  string,
  { label: string; color: string; Icon: React.ComponentType<any> }
> = {
  [TransactionStatus.SUCCESS_TRANSFER]: {
    label: 'Transfer Berhasil',
    color: '#3B82F6',
    Icon: CheckCircle2,
  },
  [TransactionStatus.SUCCESS_RECEIVE]: {
    label: 'Dana Berhasil Diterima',
    color: '#16A34A',
    Icon: CheckCircle2,
  },
  [TransactionStatus.PENDING]: {
    label: 'Transaksi Diproses',
    color: '#D97706',
    Icon: Clock,
  },
  VERIFYING: {
    label: 'Bukti Transfer Sedang Diverifikasi',
    color: '#D97706',
    Icon: Clock,
  },
  [TransactionStatus.CANCELED]: {
    label: 'Transaksi Dibatalkan',
    color: '#6B7280',
    Icon: XCircle,
  },
  [TransactionStatus.FAILED]: {
    label: 'Transaksi Gagal',
    color: '#EF4444',
    Icon: XCircle,
  },
  [TransactionStatus.REJECTED]: {
    label: 'Transaksi Ditolak',
    color: '#EF4444',
    Icon: XCircle,
  },
  [TransactionStatus.REFUNDED]: {
    label: 'Dana Dikembalikan',
    color: '#3B82F6',
    Icon: Undo2,
  },
};

const deriveStatus = (type: string, status?: string): string => {
  if (status && STATUS_CONFIG[status]) return status;
  if (type === TransactionType.RECEIVE_IN) return TransactionStatus.SUCCESS_RECEIVE;
  return TransactionStatus.SUCCESS_TRANSFER;
};

const formatDateTime = (dateStr: string) => {
  const date = new Date(dateStr);
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${day}/${month}/${year}, ${hours}:${minutes} WIB`;
};

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const formatDateTimeReceipt = (dateStr: string) => {
  const date = new Date(dateStr);
  const day = date.getDate().toString().padStart(2, '0');
  const month = MONTH_NAMES[date.getMonth()];
  const year = date.getFullYear();
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');
  return `${day} ${month} ${year}  ${hours}:${minutes}:${seconds}`;
};

export interface TransactionDetailProps {
  transactionId: string;
  referenceId: string;
  type: string;
  status?: string;
  onPressBack: () => void;
  onPressReportIssue: () => void;
  onContinuePayment?: (receipt: TransactionReceiptData) => void;
  isLoadingContinue?: boolean;
}

export const TransactionDetail = ({
  transactionId,
  referenceId,
  type,
  status,
  onPressBack,
  onPressReportIssue,
  onContinuePayment,
  isLoadingContinue,
}: TransactionDetailProps) => {
  const viewShotRef = useRef<any>(null);

  const {
    data: receiptResponse,
    isLoading,
    refetch,
  } = useTransactionReceiptQuery(referenceId, type);
  const receipt = receiptResponse?.data;
  const hasFocusedOnce = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (hasFocusedOnce.current) {
        void refetch();
      }
      hasFocusedOnce.current = true;
    }, [refetch]),
  );

  const resolvedStatus = deriveStatus(type, receipt?.status ?? status);
  const isRefunded = resolvedStatus === TransactionStatus.REFUNDED;
  const displayAmount = isRefunded ? receipt?.refundAmount : (receipt?.amount ?? 0);
  const formattedDisplayAmount = displayAmount == null ? '-' : formatNumber(displayAmount);
  const {
    label: statusLabel,
    color: statusColor,
    Icon: StatusIcon,
  } = STATUS_CONFIG[resolvedStatus] ?? STATUS_CONFIG[TransactionStatus.SUCCESS_TRANSFER];

  const isReceiveIn = type === TransactionType.RECEIVE_IN;
  const isManualBankTransfer =
    !isReceiveIn &&
    (receipt?.uniqueCode != null ||
      (!receipt?.paymentMethod?.trim() &&
        Boolean(receipt?.beneficiaryBankName && receipt?.beneficiaryAccountNumber)));
  const shouldShowAmount = isRefunded || !isManualBankTransfer;
  const isQris = receipt?.paymentMethod?.toUpperCase() === 'QRIS';
  const paymentMethodLabel = isManualBankTransfer
    ? `Transfer Bank - ${receipt?.beneficiaryBankName || '-'}`
    : receipt?.paymentMethod || '-';

  const senderName = receipt?.senderName || '-';
  const senderBank = receipt?.paymentMethod || '-';
  const senderLogoUri = receipt?.paymentMethodLogoUrl;

  const maskAccountNumber = (accountNumber?: string) => {
    if (!accountNumber || accountNumber.length <= 3) {
      return accountNumber || '';
    }

    const lastThree = accountNumber.slice(-3);
    return `${'*'.repeat(accountNumber.length - 3)}${lastThree}`;
  };

  const recipientName = receipt?.beneficiaryName || '-';
  const recipientBank = receipt?.beneficiaryAccountNumber
    ? `${receipt?.beneficiaryBankName || '-'} - ${maskAccountNumber(receipt.beneficiaryAccountNumber)}`
    : receipt?.beneficiaryBankName || '-';
  const recipientLogoUri = receipt?.beneficiaryBankLogo;

  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const doitpayLogo = require('../../../assets/images/ic-doitpay-white.png');

  const normalizeUri = (uri: string) => (uri.startsWith('file://') ? uri : `file://${uri}`);

  const handleShare = async () => {
    try {
      const uri = await viewShotRef.current.capture();
      await Share.open({
        url: normalizeUri(uri),
        title: 'Bagikan Bukti',
        message: `Bukti Transaksi sebesar Rp ${formattedDisplayAmount}`,
      });
    } catch (error) {
      console.log('Share error:', error);
    }
  };

  const renderReceiptContent = () => (
    <>
      <View style={[styles.statusCard, { backgroundColor: statusColor }]}>
        <View style={[styles.statusIcon, isRefunded && styles.refundedStatusIcon]}>
          <StatusIcon size={isRefunded ? 38 : 65} color="#FFFFFF" />
        </View>
        <Text style={styles.statusTitle}>{statusLabel}</Text>
        <Text style={styles.statusAmount}>Rp {formattedDisplayAmount}</Text>
        <View style={styles.curveCutout} />
      </View>

      <View style={styles.recipientBox}>
        <View style={styles.recipientLeft}>
          <View style={styles.bankLogoWrapper}>
            <Image
              source={{ uri: receipt?.paymentMethodLogoUrl }}
              style={{ width: 30, height: 30 }}
              resizeMode="contain"
            />
          </View>
          <View style={styles.recipientInfo}>
            <Text style={styles.recipientName} numberOfLines={1}>
              {receipt?.beneficiaryName ?? '-'}
            </Text>
            <Text style={styles.recipientMethod}>{paymentMethodLabel}</Text>
          </View>
        </View>
      </View>

      <View style={[styles.detailsCard, isRefunded && styles.refundedDetailsCard]}>
        <Text style={styles.sectionTitle}>Detail Transaksi</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>ID Transaksi</Text>
          <Text style={styles.detailValue}>{receipt?.id || transactionId}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Tanggal & Waktu</Text>
          <Text style={styles.detailValue}>
            {receipt?.createdAt ? formatDateTime(receipt.createdAt) : '-'}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Metode Pembayaran</Text>
          <Text style={styles.detailValue}>{paymentMethodLabel}</Text>
        </View>
        {shouldShowAmount && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Jumlah</Text>
            <Text style={styles.detailValue}>
              Rp {formatNumber((receipt?.amount ?? 0).toString())}
            </Text>
          </View>
        )}

        {isManualBankTransfer && receipt?.uniqueCode != null && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Kode Unik</Text>
            <Text style={styles.detailValue}>Rp {formatNumber(receipt.uniqueCode.toString())}</Text>
          </View>
        )}
        {!isManualBankTransfer && (
          <View style={styles.detailRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.detailLabelWithIcon}>Biaya Admin</Text>
              <FeeInfoButton message="Biaya jasa admin yang dibebankan kepada merchant" />
            </View>
            <Text style={styles.detailValue}>
              Rp {formatNumber((receipt?.fee ?? 0).toString())}{' '}
              {receipt?.percentageFee && `(${receipt?.percentageFee}%)`}
            </Text>
          </View>
        )}
        <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
          <Text style={styles.detailLabel}>Total</Text>
          <Text style={styles.detailValue}>
            Rp {formatNumber((receipt?.totalAmount ?? 0).toString())}
          </Text>
        </View>
      </View>
      {isRefunded && (
        <View style={styles.refundSuccessCard}>
          <View style={styles.refundSuccessHeader}>
            <CheckCircle2 size={20} color="#16A34A" />
            <Text style={styles.refundSuccessTitle}>Refund berhasil</Text>
          </View>
          <Text style={styles.refundSuccessMessage}>
            Dana Rp {formattedDisplayAmount} sudah dikembalikan ke saldo kamu.
          </Text>
        </View>
      )}
    </>
  );

  const renderReceiptForCapture = () => (
    <View style={receiptStyles.container}>
      <View style={[receiptStyles.header, { backgroundColor: statusColor }]}>
        <Image source={doitpayLogo} style={receiptStyles.logo} resizeMode="contain" />
        <Text style={receiptStyles.statusText}>{statusLabel}</Text>
      </View>

      <View style={receiptStyles.nominalCard}>
        <Text style={receiptStyles.nominalLabel}>Nominal</Text>
        <View style={receiptStyles.nominalRow}>
          <Text style={receiptStyles.nominalCurrency}>Rp</Text>
          <Text style={receiptStyles.nominalAmount}>{formattedDisplayAmount}</Text>
        </View>
      </View>

      {!isReceiveIn && (
        <View style={receiptStyles.partySection}>
          <View style={receiptStyles.partyRow}>
            <View style={receiptStyles.partyLogo}>
              {senderLogoUri ? (
                <Image
                  source={{ uri: senderLogoUri }}
                  style={{ width: 30, height: 30 }}
                  resizeMode="contain"
                />
              ) : (
                <Image
                  source={doitpayLogo}
                  style={{ width: 30, height: 30 }}
                  resizeMode="contain"
                />
              )}
            </View>
            <View style={receiptStyles.partyInfo}>
              <Text style={receiptStyles.partyBank}>{senderBank}</Text>
            </View>
          </View>

          <View style={receiptStyles.dashedConnector} />

          <View style={receiptStyles.partyRow}>
            <View style={receiptStyles.partyLogo}>
              {recipientLogoUri ? (
                <Image
                  source={{ uri: recipientLogoUri }}
                  style={{ width: 30, height: 30 }}
                  resizeMode="contain"
                />
              ) : (
                <Image
                  source={doitpayLogo}
                  style={{ width: 30, height: 30 }}
                  resizeMode="contain"
                />
              )}
            </View>
            <View style={receiptStyles.partyInfo}>
              <Text style={receiptStyles.partyName} numberOfLines={1}>
                {recipientName}
              </Text>
              <Text style={receiptStyles.partyBank}>{recipientBank}</Text>
            </View>
          </View>
        </View>
      )}

      <View style={receiptStyles.detailSection}>
        <Text style={receiptStyles.receiptSectionTitle}>Detail Transaksi</Text>

        <View style={receiptStyles.receiptDetailRow}>
          <Text style={receiptStyles.receiptDetailLabel}>ID Transaksi</Text>
          <Text style={receiptStyles.receiptDetailValue}>{receipt?.id || transactionId}</Text>
        </View>
        <View style={receiptStyles.receiptDetailRow}>
          <Text style={receiptStyles.receiptDetailLabel}>Tanggal & Waktu</Text>
          <Text style={receiptStyles.receiptDetailValue}>
            {receipt?.createdAt ? formatDateTimeReceipt(receipt.createdAt) : '-'}
          </Text>
        </View>
        <View style={receiptStyles.receiptDetailRow}>
          <Text style={receiptStyles.receiptDetailLabel}>Metode Pembayaran</Text>
          <Text style={receiptStyles.receiptDetailValue}>{paymentMethodLabel}</Text>
        </View>
        {shouldShowAmount && (
          <View style={receiptStyles.receiptDetailRow}>
            <Text style={receiptStyles.receiptDetailLabel}>Jumlah</Text>
            <Text style={receiptStyles.receiptDetailValue}>
              Rp {formatNumber((receipt?.amount ?? 0).toString())}
            </Text>
          </View>
        )}
        {isManualBankTransfer && receipt?.uniqueCode != null && (
          <View style={receiptStyles.receiptDetailRow}>
            <Text style={receiptStyles.receiptDetailLabel}>Kode Unik</Text>
            <Text style={receiptStyles.receiptDetailValue}>
              Rp {formatNumber(receipt.uniqueCode.toString())}
            </Text>
          </View>
        )}
        {!isManualBankTransfer && receipt?.fee != null && (
          <View style={receiptStyles.receiptDetailRow}>
            <Text style={receiptStyles.receiptDetailLabel}>Biaya Admin</Text>
            <Text style={receiptStyles.receiptDetailValue}>
              Rp {formatNumber(receipt.fee.toString())}
            </Text>
          </View>
        )}
        {receipt?.totalAmount != null && (
          <View style={receiptStyles.receiptDetailRow}>
            <Text style={receiptStyles.receiptDetailLabel}>Total</Text>
            <Text style={receiptStyles.receiptDetailValue}>
              Rp {formatNumber(receipt.totalAmount.toString())}
            </Text>
          </View>
        )}
      </View>

      <View style={receiptStyles.footer}>
        <Text style={receiptStyles.footerText}>PT Indoraya Sehati Remmitance</Text>
        <Text style={receiptStyles.footerText}>©{new Date().getFullYear()}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <HeaderToolbar
        title="Detail Transaksi"
        onPressBack={onPressBack}
        titlePosition="left"
        titleStyle="medium"
      />

      <View style={{ flex: 1 }}>
        {isLoading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#3B82F6" />
          </View>
        ) : (
          <>
            <ViewShot
              ref={viewShotRef}
              options={{ format: 'png', quality: 1.0 }}
              style={{
                position: 'absolute',
                top: -9999,
                left: 0,
                width: SCREEN_WIDTH,
                backgroundColor: '#FFFFFF',
              }}>
              {renderReceiptForCapture()}
            </ViewShot>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              {renderReceiptContent()}
            </ScrollView>
          </>
        )}

        <View style={styles.footerContainer}>
          {resolvedStatus === TransactionStatus.PENDING ? (
            <TouchableOpacity
              style={[styles.continuePaymentButton, isLoadingContinue && { opacity: 0.6 }]}
              onPress={() => receipt && onContinuePayment?.(receipt)}
              disabled={isLoadingContinue || !receipt}>
              {isLoadingContinue ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.continuePaymentButtonText}>Lanjutkan Pembayaran</Text>
              )}
            </TouchableOpacity>
          ) : (
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionButton} onPress={onPressReportIssue}>
                <TriangleAlert size={18} color="#111827" style={{ marginRight: 8 }} />
                <Text style={styles.actionText}>Laporkan Masalah</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
                <Share2 size={18} color="#111827" style={{ marginRight: 8 }} />
                <Text style={styles.actionText}>Bagikan</Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity style={styles.backButton} onPress={onPressBack}>
            <Text style={styles.backButtonText}>Kembali ke Daftar Transaksi</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};
