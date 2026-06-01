/**
 * Horizontal carousel showing active seasonal events. Tapping a card
 * filters the quest feed to that event's quests.
 */
import React from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { QCText } from '../ui/Text';
import { Pill } from '../ui/Badge';
import { SeasonalEvent } from '../../types';

interface Props {
  events: SeasonalEvent[];
  activeSlug: string | null;
  onSelect: (event: SeasonalEvent | null) => void;
}

export function EventsCarousel({ events, activeSlug, onSelect }: Props) {
  if (events.length === 0) return null;
  return (
    <View style={{ marginBottom: spacing.sm }}>
      <View style={styles.headerRow}>
        <QCText variant="caption" color="textMuted">EVENTS</QCText>
        {activeSlug && (
          <Pressable onPress={() => onSelect(null)}>
            <QCText variant="caption" color="accent">SHOW ALL</QCText>
          </Pressable>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {events.map((e) => {
          const isActive = e.slug === activeSlug;
          return (
            <Pressable
              key={e.id}
              onPress={() => onSelect(isActive ? null : e)}
              style={[
                styles.card,
                {
                  borderColor: isActive ? colors.primary : colors.border,
                  backgroundColor: isActive ? colors.bgCard : colors.bgElevated,
                },
              ]}
            >
              <View style={styles.cardHeader}>
                <Pill
                  label={e.chaos_pack ? 'CHAOS PACK' : 'EVENT'}
                  color={e.chaos_pack ? colors.questChaos : colors.primary}
                  textColor={e.chaos_pack ? '#0B1020' : colors.text}
                />
                <QCText variant="caption" color="textDim">
                  {(e.quests?.length ?? 0)} QUESTS
                </QCText>
              </View>
              <QCText variant="h2" numberOfLines={2} style={{ marginTop: spacing.sm }}>
                {e.title}
              </QCText>
              {e.description && (
                <QCText variant="bodySm" color="textMuted" numberOfLines={3} style={{ marginTop: spacing.xs }}>
                  {e.description}
                </QCText>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xs,
  },
  row: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  card: {
    width: 260,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
