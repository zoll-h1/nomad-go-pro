import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Quest } from '../../types';
import { colors, spacing } from '../../theme';
import { Card } from '../ui/Card';
import { QCText } from '../ui/Text';
import { Pill } from '../ui/Badge';
import { QuestTypeIcon } from './QuestTypeIcon';
import { formatDistance } from '../../lib/distance';

interface Props {
  quest: Quest;
  distanceM?: number;
  onPress?: () => void;
}

export function QuestCard({ quest, distanceM, onPress }: Props) {
  const inRange = distanceM != null && distanceM <= 100;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}>
      <Card>
        <View style={styles.row}>
          <QuestTypeIcon type={quest.type} chaos={quest.chaos_mode} size={44} />
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <QCText variant="h2" numberOfLines={1}>
              {quest.title}
            </QCText>
            <QCText variant="bodySm" color="textMuted" numberOfLines={2}>
              {quest.description}
            </QCText>
            <View style={styles.metaRow}>
              <Pill label={`${quest.xp_reward} XP`} color={colors.bgElevated} textColor={colors.xp} />
              <Pill label={quest.difficulty.toUpperCase()} color={colors.bgElevated} textColor={colors.text} />
              {distanceM != null && (
                <Pill
                  label={formatDistance(distanceM)}
                  color={inRange ? colors.success : colors.bgElevated}
                  textColor={inRange ? '#0B1020' : colors.text}
                />
              )}
              {quest.chaos_mode && (
                <Pill label="CHAOS" color={colors.questChaos} textColor="#0B1020" />
              )}
            </View>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
});
