import React from 'react';
import { Platform, StatusBar, StyleProp, ViewStyle } from 'react-native';
import { Edge, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

type ScreenContainerProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  edges?: Edge[];
  backgroundColor?: string;
};

const DEFAULT_EDGES: Edge[] = ['top', 'bottom'];

export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  style,
  edges = DEFAULT_EDGES,
  backgroundColor = '#fff',
}) => {
  const insets = useSafeAreaInsets();

  const needsTopFallback = edges.includes('top') && insets.top === 0;
  const fallbackTop = needsTopFallback && Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

  const containerStyle: StyleProp<ViewStyle> = [
    { flex: 1, backgroundColor },
    edges.includes('bottom') ? { paddingBottom: insets.bottom } : null,
    fallbackTop ? { paddingTop: fallbackTop } : null,
    style,
  ];

  return (
    <SafeAreaView style={containerStyle} edges={edges}>
      {children}
    </SafeAreaView>
  );
};


