import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  TextInput,
  Keyboard,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTheme } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from './styles.ts';
import HeaderToolbar from '../../../components/molecules/HeaderToolbar/index.tsx';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import FlowIndicator from '../../../components/molecules/FlowIndicator/index.tsx';
import { Formik, FormikProps } from 'formik';
import * as Yup from 'yup';
import Button from '../../../components/atoms/Button/index.tsx';
import { useBlurOnFulfill, useClearByFocusCell } from 'react-native-confirmation-code-field';
import _ from 'lodash';
import {
  useRegisterRequestOtp,
  useRegisterVerifyOtp,
  useRegisterPinSetup,
  useLoginRequestOtp,
  useLoginVerifyOtp,
  useLogin,
  useCheckPhoneNumber,
} from '../../../hooks/useAuthMutation.ts';
import type { LoginOtpResponse } from '../../../api/auth.ts';
import InputPhoneNumber from './components/InputPhoneNumber.tsx';
import InputOTPNumber from './components/InputOTPNumber.tsx';
import Toast from 'react-native-toast-message';
import CreateAndConfirmPIN from './components/CreateAndConfirmPIN.tsx';
import InputFullName from './components/InputFullName.tsx';
import {
  getCrashlytics,
  log as logCrashlytics,
  setUserId,
} from '@react-native-firebase/crashlytics';
import { BIOMETRY_TYPE } from 'react-native-keychain';
import { Eye, Fingerprint, ScanFace } from 'lucide-react-native';
import { identifyPostHogUser, trackPostHogEvent } from '@/analytics/posthog';
import { PersistentStorageKey, storage } from '@/storage';
import {
  clearBiometricLoginCredential,
  getBiometricLoginCredential,
  getSupportedBiometryType,
} from '@/utils/BiometricAuth';

export interface PhoneNumberFormValues {
  phoneNumber: string;
  countryCode: string;
}

export interface PersonalDataFormValues {
  fullName: string;
  occupationId: string;
  email: string;
}

export const AuthEntry = () => {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { t } = useTranslation();
  const navigation = useNavigation();
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;
  const [isLoginState, setIsLoginState] = useState(false);

  const CELL_COUNT_OTP = 6;
  const [bottomSpacing, setBottomSpacing] = useState(32);
  const [valueOTP, setValueOTP] = useState('');
  const [timerOTP, setTimerOTP] = useState(30);
  const [phoneNumbData, setPhoneNumData] = useState({ phoneNumber: '', countryCode: '' });
  const [verificationToken, setVerificationToken] = useState('');
  // Trusted device: OTP step (step 2) was never shown, which the back handler has to know.
  const [isOtpSkipped, setIsOtpSkipped] = useState(false);
  const ref = useBlurOnFulfill({ value: valueOTP, cellCount: CELL_COUNT_OTP });
  const [props, getCellOnLayoutHandler] = useClearByFocusCell({
    value: valueOTP,
    setValue: setValueOTP,
  });

  const [pin, setPin] = useState('');
  const [confirmationPin, setConfirmationPin] = useState('');
  const [isErrorPIN, setIsErrorPIN] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const PIN_LENGTH = 6;
  const [isNextButtonEnabled, setIsNextButtonEnabled] = useState(false);
  const [personalDataInput, setPersonalDataInput] = useState({
    fullName: '',
    occupationId: '',
    email: '',
  });
  const [isBiometricLoginPending, setIsBiometricLoginPending] = useState(false);
  const [biometryType, setBiometryType] = useState<BIOMETRY_TYPE | null>(null);
  const biometricLoginEnabled =
    storage.getBoolean(PersistentStorageKey.BIOMETRIC_LOGIN_ENABLED) ?? false;

  const clearBiometricLoginForDifferentAccount = async (phoneNumber: string) => {
    if (!biometricLoginEnabled) return;

    const configuredPhoneNumber = storage.getString(
      PersistentStorageKey.BIOMETRIC_LOGIN_PHONE_NUMBER,
    );
    if (configuredPhoneNumber === phoneNumber) return;

    await clearBiometricLoginCredential();
    storage.set(PersistentStorageKey.BIOMETRIC_LOGIN_ENABLED, false);
    storage.remove(PersistentStorageKey.BIOMETRIC_LOGIN_PHONE_NUMBER);
    setBiometryType(null);
  };

  const getErrorMessage = (err: any, fallback: string) => {
    return (
      err?.response?.data?.error?.message ??
      err?.response?.data?.message ??
      err?.error?.message ??
      err?.message ??
      fallback
    );
  };

  const { mutate: registerRequestOTP, isPending: isRequesting } = useRegisterRequestOtp();
  const { mutate: registerVerifyOTP, isPending: isVerifying } = useRegisterVerifyOtp();
  const { mutate: registerSetupPin, isPending: isSettingPin } = useRegisterPinSetup();

  const { mutate: loginRequestOTP, isPending: isLoginRequesting } = useLoginRequestOtp();
  const { mutate: loginVerifyOTP, isPending: isLoginVerifying } = useLoginVerifyOtp();
  const { mutate: loginMutate, isPending: isSettingPinLogin } = useLogin();
  const { mutate: checkPhoneNumber, isPending: isCheckingPhoneNumber } = useCheckPhoneNumber();

  const handlePressPIN = () => {
    inputRef.current?.focus();
  };

  const renderDotsPIN = (code: string, hasError: boolean) => {
    const dots = [];
    for (let i = 0; i < PIN_LENGTH; i++) {
      const isFilled = i < code.length;
      dots.push(
        <View
          key={i}
          style={[styles.dot, isFilled && styles.dotFilled, hasError && styles.dotError]}
        />,
      );
    }
    return dots;
  };

  const biometricAction =
    biometryType === BIOMETRY_TYPE.FACE_ID || biometryType === BIOMETRY_TYPE.FACE ? (
      <>
        <ScanFace size={28} color="#4A80F0" />
        <Text style={{ color: '#4A80F0' }}>{t('authEntry.useFaceId')}</Text>
      </>
    ) : biometryType === BIOMETRY_TYPE.TOUCH_ID || biometryType === BIOMETRY_TYPE.FINGERPRINT ? (
      <>
        <Fingerprint size={28} color="#4A80F0" />
        <Text style={{ color: '#4A80F0' }}>{t('authEntry.useFingerprint')}</Text>
      </>
    ) : biometryType === BIOMETRY_TYPE.IRIS ? (
      <>
        <Eye size={28} color="#4A80F0" />
        <Text style={{ color: '#4A80F0' }}>{t('authEntry.useIris')}</Text>
      </>
    ) : null;

  const formikRef = useRef<FormikProps<PhoneNumberFormValues>>(null);
  const personalDataFormikRef = useRef<FormikProps<PersonalDataFormValues>>(null);

  useEffect(() => {
    if (currentStep == 3) {
      setPin('');
    } else if (currentStep == 4) {
      setConfirmationPin('');
    } else if (currentStep == 2) {
      setValueOTP('');
    }
  }, [currentStep]);

  useEffect(() => {
    if (valueOTP?.length === 6 && currentStep === 2) {
      const { phoneNumber, countryCode } = phoneNumbData;
      const formattedPhone = (countryCode + phoneNumber).replace('+', '');

      if (!isLoginState) {
        registerVerifyOTP(
          {
            phoneNumber: formattedPhone,
            otpCode: valueOTP,
          },
          {
            onSuccess: (res: any) => {
              if (res?.status === 'error') {
                setValueOTP('');
                Toast.show({
                  type: 'error',
                  text1: res?.error?.message ?? 'OTP invalid',
                });
                return;
              }
              setVerificationToken(res?.data?.verificationToken ?? '');
              setCurrentStep(3);
            },
            onError: (err: any) => {
              setValueOTP('');
              const msg =
                err?.response?.data?.error?.message ?? err?.error?.message ?? 'OTP tidak valid';
              Toast.show({
                type: 'error',
                text1: msg,
              });
            },
          },
        );
      } else {
        loginVerifyOTP(
          {
            phoneNumber: formattedPhone,
            otpCode: valueOTP,
          },
          {
            onSuccess: (res: any) => {
              if (res?.status === 'error') {
                setValueOTP('');
                Toast.show({
                  type: 'error',
                  text1: res?.error?.message ?? 'OTP tidak valid',
                });
                return;
              }
              setCurrentStep(4);
            },
            onError: (err: any) => {
              setValueOTP('');
              const msg =
                err?.response?.data?.error?.message ?? err?.error?.message ?? 'OTP tidak valid';
              Toast.show({
                type: 'error',
                text1: msg,
              });
            },
          },
        );
      }
      return;
    }
  }, [valueOTP]);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const keyboardDidShowListener = Keyboard.addListener(showEvt, () => {
      setBottomSpacing(16);
    });

    const keyboardDidHideListener = Keyboard.addListener(hideEvt, () => {
      setBottomSpacing(24);
    });

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimerOTP((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const PhoneSchema = Yup.object().shape({
    phoneNumber: Yup.string().min(9, 'Nomor terlalu pendek').required('Wajib diisi'),
  });

  const FullNameSchema = useMemo(
    () =>
      Yup.object().shape({
        fullName: Yup.string().min(3, 'Nama terlalu pendek').required('Wajib diisi'),
        occupationId: Yup.string().required('Wajib diisi'),
        email: Yup.string()
          .trim()
          .email(t('authEntry.emailInvalid'))
          .test('email-domain-dot', t('authEntry.emailInvalid'), (value) => {
            if (!value) return true;
            const domain = value.slice(value.lastIndexOf('@') + 1);
            return Boolean(
              domain && domain.includes('.') && domain.split('.').every((part) => part.length > 0),
            );
          })
          .required(t('authEntry.emailRequired')),
      }),
    [t],
  );

  useEffect(() => {
    if (formikRef?.current) {
      const { phoneNumber, countryCode } = formikRef?.current?.values;
      if (!_.isEmpty(phoneNumber)) {
        let data = {
          phoneNumber: phoneNumber,
          countryCode: countryCode,
        };
        setPhoneNumData(data);
      }
    }
  }, [formikRef?.current?.values]);

  const detailStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <Formik<PhoneNumberFormValues>
            innerRef={formikRef}
            initialValues={{ phoneNumber: '', countryCode: '+62' }}
            validationSchema={PhoneSchema}
            onSubmit={(values) => console.log('Form Data:', values)}>
            <InputPhoneNumber styles={styles} />
          </Formik>
        );
      case 2:
        return (
          <InputOTPNumber
            styles={styles}
            valueOTP={valueOTP}
            setValueOTP={setValueOTP}
            timerOTP={timerOTP}
            phoneNumbData={phoneNumbData}
            CELL_COUNT_OTP={CELL_COUNT_OTP}
            otpFieldProps={props}
            getCellOnLayoutHandler={getCellOnLayoutHandler}
            onResendOtp={handleSendOtp}
            isPending={isRequesting || isLoginRequesting}
          />
        );
      case 3:
      case 4:
        return (
          <CreateAndConfirmPIN
            step={currentStep}
            isLoginState={isLoginState}
            pin={pin}
            confirmationPin={confirmationPin}
            isErrorPIN={isErrorPIN}
            styles={styles}
            inputRef={inputRef}
            handlePressPIN={handlePressPIN}
            renderDotsPIN={renderDotsPIN}
            PIN_LENGTH={PIN_LENGTH}
            onChangeText={(text) => {
              handlePINChange(text);
            }}
            biometricLoginAvailable={Boolean(
              biometricLoginEnabled && isLoginState && biometricAction,
            )}
            biometricAction={biometricAction}
            onBiometricLoginPress={handleBiometricLogin}
            isBiometricLoginPending={isBiometricLoginPending}
            showNumericKeypad
            onForgotPinPress={
              isLoginState ? () => (navigation as any).navigate('ForgotPin') : undefined
            }
          />
        );
      case 5:
        return (
          <Formik<PersonalDataFormValues>
            innerRef={personalDataFormikRef}
            initialValues={{ fullName: '', occupationId: '', email: '' }}
            validationSchema={FullNameSchema}
            onSubmit={(values) => console.log('Form Data:', values)}>
            <InputFullName styles={styles} onPersonalDataChange={setPersonalDataInput} />
          </Formik>
        );
      default:
        return '';
    }
  };

  // Trusted device: BE answers `otpSkipped` on the OTP request itself, so the choice between
  // showing the OTP step and jumping straight to PIN entry is made here - one place for both
  // call sites below.
  const handleLoginOtpRequested = (res: LoginOtpResponse) => {
    const otpSkipped = res?.data?.otpSkipped === true;
    setIsOtpSkipped(otpSkipped);

    if (otpSkipped) {
      // useLoginRequestOtp has already stored the verification token, so step 2 is not needed.
      setCurrentStep(4);
      return;
    }

    setTimerOTP(res.data.retryAfterSeconds || 30);
    setCurrentStep(2);
  };

  const requestOtpForPhone = (formattedPhone: string, loginState: boolean) => {
    if (loginState) {
      loginRequestOTP(
        { phoneNumber: formattedPhone, method: 'SMS' },
        {
          onSuccess: handleLoginOtpRequested,
          onError: (err: any) => {
            console.error('error loginRequestOTP', err);
            Toast.show({
              type: 'error',
              text1: getErrorMessage(err, 'Gagal mengirim OTP'),
            });
          },
        },
      );
      return;
    }

    trackPostHogEvent('signup_started', {
      signup_step: 'phone_start',
      account_status: 'PENDING_APPROVAL',
    });
    registerRequestOTP(
      { phoneNumber: formattedPhone, method: 'SMS' },
      {
        onSuccess: (res) => {
          setTimerOTP(res.data.retryAfterSeconds || 30);
          setCurrentStep(2);
        },
        onError: (err: any) => {
          console.error('error registerRequestOTP', err);
          Toast.show({
            type: 'error',
            text1: getErrorMessage(err, 'Gagal mengirim OTP'),
          });
        },
      },
    );
  };

  const handleSendOtp = () => {
    const { phoneNumber, countryCode } = phoneNumbData;
    const formattedPhone = (countryCode + phoneNumber).replace('+', '');
    requestOtpForPhone(formattedPhone, isLoginState);
  };

  const finishLogin = (formattedPhone: string, res: unknown) => {
    logCrashlytics(getCrashlytics(), 'User login success');
    setUserId(getCrashlytics(), formattedPhone);
    console.log('Login success:', res);
    identifyPostHogUser(formattedPhone, {
      account_status: 'ACTIVE',
    });
    trackPostHogEvent('login_success', {
      account_status: 'ACTIVE',
    });
    Toast.show({
      type: 'success',
      text1: 'Berhasil login',
    });

    Keyboard.dismiss();
    navigation.navigate('MainTabs', { isLoginState });
  };

  const loginWithPin = (formattedPhone: string, loginPin: string) => {
    loginMutate(
      {
        phoneNumber: formattedPhone,
        pin: loginPin,
      },
      {
        onSuccess: (res) => finishLogin(formattedPhone, res),
        onError: (err: any) => {
          const code = err?.response?.data?.error?.code ?? err?.error?.code;
          if (code === 'USER_ACTIVATION_PENDING') {
            setConfirmationPin('');
            (navigation as any).navigate('KycPendingStatus');
            return;
          }

          setConfirmationPin('');
          const msg = err?.response?.data?.error?.message ?? err?.error?.message ?? 'PIN salah';
          Toast.show({
            type: 'error',
            text1: msg,
          });
        },
      },
    );
  };

  const handleBiometricLogin = async () => {
    if (isBiometricLoginPending || isSettingPinLogin) return;

    setIsBiometricLoginPending(true);
    try {
      const credential = await getBiometricLoginCredential(t('authEntry.biometricPromptTitle'));
      if (!credential) {
        storage.set(PersistentStorageKey.BIOMETRIC_LOGIN_ENABLED, false);
        storage.remove(PersistentStorageKey.BIOMETRIC_LOGIN_PHONE_NUMBER);
        setBiometryType(null);
        try {
          await clearBiometricLoginCredential();
        } catch (error) {
          console.error('Failed to clear unavailable biometric login credentials', error);
        }
        inputRef.current?.focus();
        Toast.show({ type: 'error', text1: t('authEntry.biometricCredentialUnavailable') });
        return;
      }

      const { phoneNumber, countryCode } = phoneNumbData;
      const formattedPhone = (countryCode + phoneNumber).replace('+', '');
      if (credential.phoneNumber !== formattedPhone) {
        try {
          await clearBiometricLoginCredential();
          storage.set(PersistentStorageKey.BIOMETRIC_LOGIN_ENABLED, false);
          storage.remove(PersistentStorageKey.BIOMETRIC_LOGIN_PHONE_NUMBER);
          setBiometryType(null);
        } catch (error) {
          console.error('Failed to clear biometric setup after account mismatch', error);
        }
        inputRef.current?.focus();
        Toast.show({ type: 'error', text1: t('authEntry.biometricAccountMismatch') });
        return;
      }

      loginWithPin(formattedPhone, credential.pin);
    } catch (error) {
      console.error('Biometric login failed', error);
      inputRef.current?.focus();
      Toast.show({ type: 'error', text1: t('authEntry.biometricAuthenticationFailed') });
    } finally {
      setIsBiometricLoginPending(false);
    }
  };

  useEffect(() => {
    if (!biometricLoginEnabled) {
      setBiometryType(null);
      return;
    }

    let isMounted = true;
    getSupportedBiometryType()
      .then((supportedType) => {
        if (isMounted) setBiometryType(supportedType);
      })
      .catch((error) => {
        console.error('Failed to detect supported biometrics on login', error);
        if (isMounted) setBiometryType(null);
      });

    return () => {
      isMounted = false;
    };
  }, [biometricLoginEnabled]);

  useEffect(() => {
    if (currentStep == 1) {
      const isValid = formikRef.current?.isValid;
      const isDirty = formikRef.current?.dirty;
      if (!isValid || !isDirty) {
        setIsNextButtonEnabled(false);
      } else {
        setIsNextButtonEnabled(true);
      }
    } else if (currentStep == 2) {
      if (valueOTP.length == 6) {
        setIsNextButtonEnabled(true);
      } else {
        setIsNextButtonEnabled(false);
      }
    } else if (currentStep == 5) {
      if (!FullNameSchema.isValidSync(personalDataInput)) {
        setIsNextButtonEnabled(false);
      } else {
        setIsNextButtonEnabled(true);
      }
    }
  }, [
    formikRef.current?.isValid,
    formikRef.current?.dirty,
    personalDataInput,
    FullNameSchema,
    currentStep,
    valueOTP,
  ]);

  const handlePINChange = (text: string) => {
    if (isErrorPIN) setIsErrorPIN(false);

    if (text.length <= PIN_LENGTH) {
      if (currentStep === 3) {
        setPin(text);
      } else {
        setConfirmationPin(text);
      }
    }

    if (text.length === PIN_LENGTH) {
      if (currentStep === 3) {
        setTimeout(() => {
          setCurrentStep(4);
        }, 250);
      } else {
        if (!isLoginState) {
          if (text === pin) {
            setTimeout(() => {
              setCurrentStep(5);
            }, 250);
          } else {
            setIsErrorPIN(true);
            setConfirmationPin('');
          }
        } else {
          const { phoneNumber, countryCode } = phoneNumbData;
          const formattedPhone = (countryCode + phoneNumber).replace('+', '');
          loginWithPin(formattedPhone, text);
        }
      }
    }
  };

  const onPressNext = () => {
    // STEP 1: Request OTP
    Keyboard.dismiss();
    if (currentStep === 1) {
      const values = formikRef.current?.values;
      if (values) {
        const { phoneNumber, countryCode } = values;
        const formattedPhone = (countryCode + phoneNumber).replace('+', '');

        checkPhoneNumber(
          { phoneNumber: formattedPhone },
          {
            onSuccess: async (res) => {
              try {
                await clearBiometricLoginForDifferentAccount(formattedPhone);
              } catch (error) {
                console.error('Failed to clear biometric setup for a different account', error);
                Toast.show({
                  type: 'error',
                  text1: getErrorMessage(error, t('authEntry.biometricResetFailed')),
                });
                return;
              }

              const accountExists = res.data.isExists;
              setIsLoginState(accountExists);
              requestOtpForPhone(formattedPhone, accountExists);
            },
            onError: (err: any) => {
              console.error('error checkPhoneNumber', err);
              Toast.show({
                type: 'error',
                text1: getErrorMessage(err, 'Gagal memeriksa nomor handphone'),
              });
            },
          },
        );
      }
      return;
    }

    if (currentStep === 5) {
      const fullName = personalDataFormikRef.current?.values?.fullName ?? '';
      const occupationId = Number(personalDataFormikRef.current?.values?.occupationId ?? 0);
      const email = personalDataFormikRef.current?.values?.email?.trim() ?? '';
      const { phoneNumber, countryCode } = phoneNumbData;
      const formattedPhone = (countryCode + phoneNumber).replace('+', '');

      trackPostHogEvent('signup_personal_data_submitted', {
        occupationId,
      });

      registerSetupPin(
        {
          pin,
          fullName,
          occupationId,
          email,
          continueAsNew: true,
          verifyToken: verificationToken,
        },
        {
          onSuccess: (res) => {
            logCrashlytics(getCrashlytics(), 'User register setup pin');
            setUserId(getCrashlytics(), formattedPhone);
            identifyPostHogUser(formattedPhone, {
              name: fullName.trim(),
            });
            Keyboard.dismiss();
            // With an access token RootNavigator finishes the auth transition at Home. Without one,
            // the user waits for admin approval.
            if (!res?.data?.accessToken) {
              (navigation as any).navigate('KycPendingStatus');
            }
          },
          onError: (err: any) => {
            Toast.show({
              type: 'error',
              text1: getErrorMessage(err, 'Gagal menyimpan PIN'),
            });
          },
        },
      );
      return;
    }
    if (currentStep == 1 || currentStep == 2) {
      setIsNextButtonEnabled(false);
    }
    if (!isLoginState) {
      console.log('bonlog 1');
      setCurrentStep((prev) => Math.min(prev + 1, 10));
    } else {
      console.log('bonlog 1');
      if (currentStep == 2) {
        setCurrentStep((prev) => Math.min(prev + 2, 10));
      } else {
        setCurrentStep((prev) => Math.min(prev + 1, 10));
      }
    }
  };

  const title = t(
    currentStep == 1
      ? 'authEntry.phoneNumber'
      : currentStep == 2
        ? 'authEntry.verification'
        : currentStep == 3 || currentStep == 4
          ? 'authEntry.pin'
          : currentStep == 5
            ? 'authEntry.personalDataTitle'
            : '-',
  );

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, backgroundColor: colors.pageBackground }}
        enabled={true}>
        <View style={{ flex: 1 }}>
          <HeaderToolbar
            title={title}
            onPressBack={
              currentStep == 3
                ? undefined
                : () => {
                    if (currentStep > 1) {
                      if (!isLoginState) {
                        setCurrentStep((prev) => Math.max(prev - 1, 1));
                      } else {
                        if (currentStep == 4) {
                          // Normally step 4 (PIN) is reached from step 2 (OTP), so back skips
                          // over the unused step 3. On a trusted device step 2 never happened,
                          // so going back there would strand the user on an OTP screen they
                          // were never shown - return to the phone number input instead.
                          setCurrentStep(isOtpSkipped ? 1 : 2);
                        } else {
                          setCurrentStep((prev) => Math.max(prev - 1, 1));
                        }
                      }
                    } else navigation.goBack();
                  }
            }
            titlePosition="center"
            titleStyle="medium"
          />
          {isLoginState ? (
            <View style={{ marginBottom: -22 }} />
          ) : currentStep > 1 ? (
            <FlowIndicator
              totalSteps={totalSteps}
              currentStep={Math.ceil(currentStep / 2)}
              barStep={currentStep}
            />
          ) : null}

          {detailStep()}
          <View
            style={{
              position: 'absolute',
              bottom: bottomSpacing,
              left: 16,
              right: 16,
            }}>
            {currentStep == 3 || currentStep == 4 || currentStep == 2 ? null : (
              <Button
                type="regular"
                onPress={() => onPressNext()}
                loading={
                  isRequesting ||
                  isCheckingPhoneNumber ||
                  isVerifying ||
                  isLoginRequesting ||
                  isLoginVerifying ||
                  isSettingPin
                }
                title={t(
                  currentStep === 1
                    ? 'authEntry.sendOTPNumber'
                    : currentStep === 5
                      ? 'authEntry.continue'
                      : 'authEntry.verification',
                )}
                style={{
                  backgroundColor:
                    isNextButtonEnabled &&
                    !isVerifying &&
                    !isRequesting &&
                    !isLoginRequesting &&
                    !isLoginVerifying &&
                    !isSettingPin
                      ? colors.buttonBlue
                      : colors.disableButton,
                }}
                color={colors.buttonBlue}
                textColor="white"
                disable={
                  !isNextButtonEnabled ||
                  isCheckingPhoneNumber ||
                  isVerifying ||
                  isRequesting ||
                  isLoginRequesting ||
                  isLoginVerifying ||
                  isSettingPin
                }
              />
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
};
