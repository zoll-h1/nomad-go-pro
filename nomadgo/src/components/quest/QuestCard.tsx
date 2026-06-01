import React, { memo } from 'react';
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
  urgencyLabel?: string | null;
  onPress?: () => void;
}

function QuestCardInner({ quest, distanceM, urgencyLabel, onPress }: Props) {
  const inRange = distanceM != null && distanceM <= 100;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [{ opacity: pressed ? 0.92 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] }]}
    >
      <Card style={urgencyLabel ? styles.urgent : undefined}>
        <View style={styles.row}>
          <QuestTypeIcon type={quest.type} chaos={quest.chaos_mode} size={48} />
          <View style={styles.body}>
            <QCText variant="h2" numberOfLines={1}>
              {quest.title}
            </QCText>
            <QCText variant="bodySm" color="textMuted" numberOfLines={2} style={styles.desc}>
              {quest.description}
            </QCText>
            <View style={styles.metaRow}>
              <Pill label={`${quest.xp_reward} XP`} color={colors.bgElevated} textColor={colors.xp} />
              <Pill label={quest.difficulty} color={colors.bgElevated} textColor={colors.text} />
              {distanceM != null && (
                <Pill
                  label={formatDistance(distanceM)}
                  color={inRange ? colors.success : colors.bgElevated}
                  textColor={inRange ? '#0B1020' : colors.text}
                />
              )}
              {quest.chaos_mode && (
                <Pill label="Chaos" color={colors.questChaos} textColor="#0B1020" />
              )}
              {urgencyLabel && (
                <Pill label={urgencyLabel} color={colors.danger} textColor="#1a0000" />
              )}
            </View>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

export const QuestCard = memo(QuestCardInner);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  body: { flex: 1, marginLeft: spacing.md },
  desc: { marginTop: 4 },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  urgent: {
    borderColor: colors.danger,
    borderWidth: 1.5,
  },
});
