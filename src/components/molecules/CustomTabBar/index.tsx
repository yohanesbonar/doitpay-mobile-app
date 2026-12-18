import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { BlurView } from '@react-native-community/blur';
import { MaterialTopTabBarProps } from '@react-navigation/material-top-tabs';
import { ChevronUp, Home, History, Users, User, Send } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme/ThemeProvider';
import { useTabBarScroll } from '../../../navigation/TabBarScrollContext';
import { useTranslation } from 'react-i18next';
import { createStyles } from './styles';

export default function CustomTabBar({ state, navigation }: MaterialTopTabBarProps) {
  const { colors, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const styles = createStyles();
  const { isMinimized, expand, reset } = useTabBarScroll();
  const { t } = useTranslation();
  const animation = useRef(new Animated.Value(0)).current;
  const tabs: { key: string; label: string; isAction?: boolean }[] = [
    { key: 'homepage', label: t('mainTabNav.homepage') },
    { key: 'history', label: t('mainTabNav.history') },
    { key: 'transfer', label: t('mainTabNav.transfer'), isAction: true },
    { key: 'beneficiary', label: t('mainTabNav.beneficiary') },
    { key: 'profile', label: t('mainTabNav.profile') },
  ];

  useEffect(() => {
    const transition = Animated.spring(animation, {
      toValue: isMinimized ? 1 : 0,
      damping: 22,
      stiffness: 190,
      mass: 0.8,
      useNativeDriver: false,
    });

    transition.start();
    return () => transition.stop();
  }, [animation, isMinimized]);

  useEffect(() => {
    reset();
  }, [reset, state.index]);

  const openTransfer = () =>
    navigation.navigate({
      name: 'BankList',
      merge: true,
      params: { fromTabBar: true },
    });

  const renderIcon = (key: string, color: string, focused: boolean) => {
    const iconProps = {
      color,
      size: 23,
      strokeWidth: focused ? 2.5 : 2,
    };

    switch (key) {
      case 'homepage':
        return <Home {...iconProps} />;
      case 'history':
        return <History {...iconProps} />;
      case 'beneficiary':
        return <Users {...iconProps} />;
      case 'profile':
        return <User {...iconProps} />;
      default:
        return null;
    }
  };

  const fullBarWidth = windowWidth - 32;
  const minimizedBarWidth = Math.min(fullBarWidth, 264);
  const barWidth = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [fullBarWidth, minimizedBarWidth],
  });
  const barHeight = animation.interpolate({ inputRange: [0, 1], outputRange: [82, 46] });
  const bottomOffset = Math.max(insets.bottom, 8) + 8;
  const labelOpacity = animation.interpolate({ inputRange: [0, 0.65, 1], outputRange: [1, 0, 0] });
  const labelTranslateY = animation.interpolate({ inputRange: [0, 1], outputRange: [0, 5] });
  const transferLabelMargin = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [25, 4],
  });
  const fabScale = animation.interpolate({ inputRange: [0, 1], outputRange: [1, 0.62] });
  const fabTranslateY = animation.interpolate({ inputRange: [0, 1], outputRange: [0, 24] });
  const fullBarOpacity = animation.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0, 0] });
  const glassTint =
    Platform.OS === 'android'
      ? // ? 'rgba(255, 255, 255, 0.84)'
        'rgba(255, 255, 255, 0.12)'
      : 'rgba(255, 255, 255, 0.12)';
  const blurType =
    Platform.OS === 'ios'
      ? theme === 'dark'
        ? 'ultraThinMaterialDark'
        : 'ultraThinMaterialLight'
      : theme === 'dark'
        ? 'dark'
        : 'light';

  return (
    <Animated.View style={[styles.outerContainer, { bottom: bottomOffset }]}>
      <Animated.View
        pointerEvents={isMinimized ? 'none' : 'auto'}
        style={[
          styles.tabBarContainer,
          {
            width: barWidth,
            height: barHeight,
            opacity: fullBarOpacity,
            borderColor: theme === 'dark' ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.36)',
          },
        ]}>
        <BlurView
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          blurType={blurType}
          blurAmount={Platform.OS === 'ios' ? 18 : 12}
          reducedTransparencyFallbackColor={glassTint}
        />
        <View pointerEvents="none" style={[styles.glassTint, { backgroundColor: glassTint }]} />

        <Animated.View style={[styles.tabItemsRow, { height: barHeight }]}>
          {tabs.map((tab) => {
            const route = state.routes.find((item) => item.name === tab.label);
            const isAction = Boolean(tab.isAction);
            const isFocused = route?.key === state.routes[state.index]?.key;

            const onPress = () => {
              if (isAction) {
                openTransfer();
                return;
              }
              if (!route) return;

              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate({
                  name: route.name,
                  merge: true,
                  params: { fromTabBar: true },
                });
              }
            };

            const iconColor = isFocused ? '#3981FF' : colors.text;

            return (
              <TouchableOpacity
                key={tab.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: isFocused }}
                accessibilityLabel={tab.label}
                onPress={onPress}
                style={styles.tabItem}
                activeOpacity={0.75}>
                {!isAction && renderIcon(tab.key, iconColor, isFocused)}
                <Animated.Text
                  style={[
                    styles.label,
                    {
                      color: isFocused ? '#3981FF' : colors.text,
                      opacity: labelOpacity,
                      marginTop: isAction ? transferLabelMargin : 4,
                      transform: [{ translateY: labelTranslateY }],
                    },
                  ]}>
                  {tab.label}
                </Animated.Text>
              </TouchableOpacity>
            );
          })}
        </Animated.View>
      </Animated.View>

      <Animated.View pointerEvents={isMinimized ? 'none' : 'auto'} style={styles.fabButton}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t('mainTabNav.transfer')}
          accessibilityElementsHidden={isMinimized}
          importantForAccessibility={isMinimized ? 'no-hide-descendants' : 'auto'}
          onPress={openTransfer}
          activeOpacity={0.9}>
          <Animated.View
            style={[
              styles.fabInner,
              {
                opacity: fullBarOpacity,
                transform: [{ translateY: fabTranslateY }, { scale: fabScale }],
              },
            ]}>
            <Send size={27} color="#FFFFFF" strokeWidth={2.2} />
          </Animated.View>
        </TouchableOpacity>
      </Animated.View>

      <Animated.View
        pointerEvents={isMinimized ? 'auto' : 'none'}
        style={[styles.minimizedActions, { opacity: animation }]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t('mainTabNav.expandNavigation')}
          onPress={expand}
          style={[
            styles.expandButton,
            {
              backgroundColor: glassTint,
              borderColor: theme === 'dark' ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.5)',
            },
          ]}
          activeOpacity={0.8}>
          <BlurView
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
            blurType={blurType}
            blurAmount={Platform.OS === 'ios' ? 18 : 12}
            reducedTransparencyFallbackColor={glassTint}
          />
          <View pointerEvents="none" style={[styles.glassTint, { backgroundColor: glassTint }]} />
          <ChevronUp size={23} color={colors.text} strokeWidth={2.4} />
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t('mainTabNav.transfer')}
          onPress={openTransfer}
          style={styles.compactTransferButton}
          activeOpacity={0.9}>
          <Send size={23} color="#FFFFFF" strokeWidth={2.2} />
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
}
