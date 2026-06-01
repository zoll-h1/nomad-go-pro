import React from 'react';
import { View, StyleSheet, Switch } from 'react-native';
import { colors } from '../../theme';
import { QCText } from './Text';

interface Props {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  accent?: 'primary' | 'warning';
}

export function SettingRow({ label, description, value, onValueChange, accent = 'primary' }: Props) {
  const thumb = value
    ? accent === 'warning'
      ? colors.warning
      : colors.primary
    : colors.textMuted;

  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <QCText variant="body">{label}</QCText>
        {description ? (
          <QCText variant="bodySm" color="textMuted" style={{ marginTop: 4 }}>
            {description}
          </QCText>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: colors.primaryDark }}
        thumbColor={thumb}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  text: {
    flex: 1,
    paddingRight: 12,
  },
});
