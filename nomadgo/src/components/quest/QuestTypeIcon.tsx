import React from 'react';
import { View, StyleSheet } from 'react-native';
import { QuestType } from '../../types';
import { colors, radius } from '../../theme';
import { QCText } from '../ui/Text';

const TYPE_COLOR: Record<QuestType, string> = {
  scan: colors.questScan,
  trivia: colors.questTrivia,
  photo: colors.questPhoto,
  puzzle: colors.questPuzzle,
  social: colors.questSocial,
  boss: colors.questBoss,
};

const TYPE_LABEL: Record<QuestType, string> = {
  scan: 'QR',
  trivia: '?',
  photo: 'CAM',
  puzzle: 'GEAR',
  social: 'PPL',
  boss: 'BOSS',
};

interface Props {
  type: QuestType;
  chaos?: boolean;
  size?: number;
}

export function QuestTypeIcon({ type, chaos, size = 36 }: Props) {
  const bg = chaos ? colors.questChaos : TYPE_COLOR[type];
  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          borderRadius: radius.md,
          backgroundColor: bg,
        },
      ]}
    >
      <QCText
        variant="caption"
        style={{ color: type === 'boss' ? colors.text : '#0B1020' }}
      >
        {TYPE_LABEL[type]}
      </QCText>
    </View>
  );
}

export function colorForQuestType(type: QuestType, chaos = false) {
  return chaos ? colors.questChaos : TYPE_COLOR[type];
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
