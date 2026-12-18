import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

type TabBarScrollContextValue = {
  isMinimized: boolean;
  handleScroll: (offsetY: number) => void;
  expand: () => void;
  reset: () => void;
};

const SCROLL_DIRECTION_THRESHOLD = 6;
const noop = () => {};

const TabBarScrollContext = createContext<TabBarScrollContextValue>({
  isMinimized: false,
  handleScroll: noop,
  expand: noop,
  reset: noop,
});

export const TabBarScrollProvider = ({ children }: { children: React.ReactNode }) => {
  const [isMinimized, setIsMinimized] = useState(false);
  const lastOffsetY = useRef(0);
  const accumulatedDelta = useRef(0);

  const handleScroll = useCallback((offsetY: number) => {
    const delta = offsetY - lastOffsetY.current;
    lastOffsetY.current = offsetY;

    if (offsetY <= 8) {
      accumulatedDelta.current = 0;
      setIsMinimized(false);
      return;
    }

    accumulatedDelta.current += delta;
    if (accumulatedDelta.current >= SCROLL_DIRECTION_THRESHOLD) {
      setIsMinimized(true);
      accumulatedDelta.current = 0;
    } else if (accumulatedDelta.current <= -SCROLL_DIRECTION_THRESHOLD) {
      setIsMinimized(false);
      accumulatedDelta.current = 0;
    }
  }, []);

  const reset = useCallback(() => {
    lastOffsetY.current = 0;
    accumulatedDelta.current = 0;
    setIsMinimized(false);
  }, []);

  const expand = useCallback(() => {
    accumulatedDelta.current = 0;
    setIsMinimized(false);
  }, []);

  return (
    <TabBarScrollContext.Provider value={{ isMinimized, handleScroll, expand, reset }}>
      {children}
    </TabBarScrollContext.Provider>
  );
};

export const useTabBarScroll = () => useContext(TabBarScrollContext);

export const useTabBarScrollHandler = () => {
  const { handleScroll } = useTabBarScroll();

  return useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) =>
      handleScroll(event.nativeEvent.contentOffset.y),
    [handleScroll],
  );
};
