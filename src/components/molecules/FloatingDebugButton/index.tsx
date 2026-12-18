import React, { useEffect, useRef } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const DRAG_ACTIVATION_DISTANCE = 8;
const EDGE_INSET = 8;
const HEADER_PROTECTED_HEIGHT = 56;
const BOTTOM_BAR_PROTECTED_HEIGHT = 90;

type FloatingDebugButtonProps = {
  visible: boolean;
  showLogger: boolean;
  showStorybook: boolean;
  onPressLogger: () => void;
  onPressStorybook: () => void;
  onLongPress: () => void;
};

export default function FloatingDebugButton({
  visible,
  showLogger,
  showStorybook,
  onPressLogger,
  onPressStorybook,
  onLongPress,
}: FloatingDebugButtonProps) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const safeAreaInsets = useSafeAreaInsets();
  const initialPosition = {
    x: Math.max(EDGE_INSET, windowWidth - 108),
    y: Math.max(EDGE_INSET, windowHeight - 180),
  };
  const positionRef = useRef(initialPosition);
  const dragStartRef = useRef(initialPosition);
  const buttonSizeRef = useRef({ width: 100, height: 40 });
  const hasMeasuredButtonRef = useRef(false);
  const windowSizeRef = useRef({
    width: windowWidth,
    height: windowHeight,
    topInset: safeAreaInsets.top,
    bottomInset: safeAreaInsets.bottom,
  });
  const left = useRef(new Animated.Value(initialPosition.x)).current;
  const top = useRef(new Animated.Value(initialPosition.y)).current;
  windowSizeRef.current = {
    width: windowWidth,
    height: windowHeight,
    topInset: safeAreaInsets.top,
    bottomInset: safeAreaInsets.bottom,
  };

  const clampPosition = (x: number, y: number) => {
    const maxX = Math.max(
      EDGE_INSET,
      windowSizeRef.current.width - buttonSizeRef.current.width - EDGE_INSET,
    );
    const minY = windowSizeRef.current.topInset + HEADER_PROTECTED_HEIGHT + EDGE_INSET;
    const bottomProtectedHeight = Math.max(
      windowSizeRef.current.bottomInset,
      BOTTOM_BAR_PROTECTED_HEIGHT,
    );
    const maxY = Math.max(
      minY,
      windowSizeRef.current.height -
        bottomProtectedHeight -
        buttonSizeRef.current.height -
        EDGE_INSET,
    );

    return {
      x: Math.max(EDGE_INSET, Math.min(x, maxX)),
      y: Math.max(minY, Math.min(y, maxY)),
    };
  };

  const updatePosition = (x: number, y: number) => {
    const nextPosition = clampPosition(x, y);
    positionRef.current = nextPosition;
    left.setValue(nextPosition.x);
    top.setValue(nextPosition.y);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponderCapture: (_, gestureState) =>
        Math.hypot(gestureState.dx, gestureState.dy) > DRAG_ACTIVATION_DISTANCE,
      onPanResponderGrant: () => {
        dragStartRef.current = positionRef.current;
      },
      onPanResponderMove: (_, gestureState) => {
        updatePosition(
          dragStartRef.current.x + gestureState.dx,
          dragStartRef.current.y + gestureState.dy,
        );
      },
      onPanResponderRelease: () => {
        const { width } = windowSizeRef.current;
        const buttonWidth = buttonSizeRef.current.width;
        const currentPosition = positionRef.current;
        const maxX = Math.max(EDGE_INSET, width - buttonWidth - EDGE_INSET);
        const snapX = currentPosition.x + buttonWidth / 2 < width / 2 ? EDGE_INSET : maxX;
        const snapY = clampPosition(currentPosition.x, currentPosition.y).y;

        positionRef.current = { x: snapX, y: snapY };
        Animated.parallel([
          Animated.spring(left, {
            toValue: snapX,
            useNativeDriver: false,
            speed: 20,
            bounciness: 5,
          }),
          Animated.spring(top, {
            toValue: snapY,
            useNativeDriver: false,
            speed: 20,
            bounciness: 5,
          }),
        ]).start();
      },
      onPanResponderTerminationRequest: () => false,
    }),
  ).current;

  useEffect(() => {
    updatePosition(positionRef.current.x, positionRef.current.y);
  }, [windowWidth, windowHeight, safeAreaInsets.top, safeAreaInsets.bottom]);

  if (!visible || (!showLogger && !showStorybook)) return null;

  return (
    <Animated.View
      {...panResponder.panHandlers}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        buttonSizeRef.current = { width, height };

        if (!hasMeasuredButtonRef.current) {
          hasMeasuredButtonRef.current = true;
          updatePosition(windowSizeRef.current.width - width - EDGE_INSET, positionRef.current.y);
          return;
        }

        updatePosition(positionRef.current.x, positionRef.current.y);
      }}
      style={[styles.position, { left, top }]}>
      <View style={styles.actions}>
        {showLogger && (
          <Pressable
            accessibilityRole="button"
            style={[styles.button, styles.loggerButton]}
            onPress={onPressLogger}
            onLongPress={onLongPress}>
            <Text style={styles.buttonText}>Logger</Text>
          </Pressable>
        )}
        {showStorybook && (
          <Pressable
            accessibilityRole="button"
            style={[styles.button, styles.storybookButton]}
            onPress={onPressStorybook}
            onLongPress={onLongPress}>
            <Text style={styles.buttonText}>Storybook</Text>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  position: {
    position: 'absolute',
    zIndex: 99999,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  loggerButton: {
    backgroundColor: '#007AFF',
  },
  storybookButton: {
    backgroundColor: '#5856D6',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
