import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  FadeIn,
  FadeInDown,
  ZoomIn,
} from 'react-native-reanimated';
import { colors, radius, spacing } from '../../src/theme';
import { QCText } from '../../src/components/ui/Text';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { Pill } from '../../src/components/ui/Badge';
import { usePlayerStore } from '../../src/stores/playerStore';

export default function QuestCompleteScreen() {
  const router = useRouter();
  const { xp = '0', leveledUp = '0', title = 'Quest' } = useLocalSearchParams<{
    xp?: string;
    leveledUp?: string;
    title?: string;
  }>();
  const profile = usePlayerStore((s) => s.profile);
  const consumeXp = usePlayerStore((s) => s.consumeXpDelta);
  const consumeLevel = usePlayerStore((s) => s.consumeLevelUp);

  useEffect(() => {
    return () => {
      consumeXp();
      consumeLevel();
    };
  }, [consumeXp, consumeLevel]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Animated.View entering={ZoomIn.duration(420)}>
          <View style={styles.medal}>
            <QCText variant="display" style={{ color: '#0B1020' }}>
              +{xp}
            </QCText>
            <QCText variant="caption" style={{ color: '#0B1020' }}>
              XP EARNED
            </QCText>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200)}>
          <QCText variant="h1" style={{ marginTop: spacing.xl, textAlign: 'center' }}>
            {title}
          </QCText>
          <QCText variant="bodySm" color="textMuted" style={{ textAlign: 'center', marginTop: spacing.xs }}>
            Complete. Add it to your legend.
          </QCText>
        </Animated.View>

        {leveledUp === '1' && (
          <Animated.View entering={FadeIn.delay(420)} style={{ marginTop: spacing.xl }}>
            <Card style={{ alignItems: 'center' }}>
              <Pill label="LEVEL UP" color={colors.xp} textColor="#0B1020" />
              <QCText variant="h2" style={{ marginTop: spacing.sm }}>
                You are now Level {profile.level}
              </QCText>
            </Card>
          </Animated.View>
        )}

        <View style={{ marginTop: spacing.xxxl, alignSelf: 'stretch', paddingHorizontal: spacing.xl, gap: spacing.sm }}>
          <Button title="Find another quest" onPress={() => router.replace('/(tabs)')} size="lg" />
          <Button
            title="Share my run"
            variant="secondary"
            onPress={() => {
              // TODO Phase 7: real share card generation
              router.replace('/(tabs)');
            }}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  medal: {
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colors.xp,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 6,
    borderColor: '#FFA500',
  },
});
