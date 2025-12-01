import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

type TabType = 'explore' | 'hotlist' | 'messages' | 'quotes' | 'profile' | 'settings';

type BottomTabNavigatorProps = {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
};

type TabConfig = {
  key: TabType;
  label: string;
  iconName: keyof typeof MaterialCommunityIcons.glyphMap;
};

const tabs: TabConfig[] = [
  { key: 'messages', label: 'Messages', iconName: 'message-text' },
  { key: 'hotlist', label: 'Hotlist', iconName: 'heart-circle' },
  { key: 'explore', label: 'Explore', iconName: 'compass-rose' },
  { key: 'quotes', label: 'Quotes', iconName: 'book-open-variant' },
  { key: 'profile', label: 'Profile', iconName: 'account-cog' },
];

export const BottomTabNavigator: React.FC<BottomTabNavigatorProps> = ({ activeTab, onTabChange }) => {
  const insets = useSafeAreaInsets();
  
  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 15) }]}>
      <View style={styles.container}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={tab.label}
              onPress={() => onTabChange(tab.key)}
              style={[styles.tab, isActive && styles.tabActive]}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name={tab.iconName}
                size={tab.key === 'explore' ? 34 : 28}
                color={isActive ? '#6E00B3' : '#6b7280'}
                style={styles.icon}
              />
              <Text style={[styles.label, isActive && styles.labelActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    pointerEvents: 'box-none',
  },
  container: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 48,
    paddingVertical: 8,
    paddingHorizontal: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 12,
    minWidth: '100%',
    maxWidth: '100%',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  tabActive: {
    // Active state handled by icon/label colors
  },
  icon: {
    marginBottom: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    color: '#6b7280',
    marginTop: 2,
  },
  labelActive: {
    color: '#3C0061',
    fontWeight: '600',
  },
});

