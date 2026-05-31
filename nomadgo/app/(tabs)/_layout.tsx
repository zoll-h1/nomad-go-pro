import React from 'react';
import { Tabs } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { colors } from '../../src/theme';
import { QCText } from '../../src/components/ui/Text';

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  return (
    <View
      style={[
        styles.icon,
        { backgroundColor: focused ? colors.primary : 'transparent' },
      ]}
    >
      <QCText
        variant="caption"
        style={{ color: focused ? colors.text : colors.textMuted }}
      >
        {label}
      </QCText>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        tabBarStyle: {
          backgroundColor: colors.bgElevated,
          borderTopColor: colors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Map',
          headerShown: false,
          tabBarIcon: ({ focused }) => <TabIcon label="MAP" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="quests"
        options={{
          title: 'Quests',
          tabBarIcon: ({ focused }) => <TabIcon label="QUESTS" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => <TabIcon label="ME" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  icon: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
});
