import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../../src/theme';
import { QCText } from '../../src/components/ui/Text';
import { Button } from '../../src/components/ui/Button';
import { Pill } from '../../src/components/ui/Badge';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { usePlayerStore } from '../../src/stores/playerStore';
import {
  isAnonymousMode,
  signInWithGoogle,
  signInWithMagicLink,
  onAuthStateChange,
} from '../../src/lib/auth';

interface Slide {
  title: string;
  body: string;
  accent: string;
}

const SLIDES: Slide[] = [
  {
    title: 'Your city is the game board',
    body:
      'NomadGo turns your streets into a live RPG map. Walk close to a quest pin to unlock it.',
    accent: colors.primary,
  },
  {
    title: 'Six quest types, infinite combos',
    body:
      'Scan, Trivia, Photo, Puzzle, Social and Boss quests. Each earns XP that levels you up.',
    accent: colors.accent,
  },
  {
    title: 'Streaks, badges and chaos',
    body:
      'Daily streaks multiply your XP. Chaos Mode drops absurd joke quests. Climb the city leaderboard.',
    accent: colors.questChaos,
  },
];

type AuthMethod = 'anonymous' | 'magic' | 'google';

export default function OnboardingScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [city, setCity] = useState('Bishkek');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [authMethod, setAuthMethod] = useState<AuthMethod>(isAnonymousMode ? 'anonymous' : 'magic');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const completeOnboarding = useSettingsStore((s) => s.completeOnboarding);
  const hydrateProfile = usePlayerStore((s) => s.hydrateProfile);
  const syncFromRemote = usePlayerStore((s) => s.syncFromRemote);

  // When Supabase finalizes a magic-link / OAuth session, auto-advance into the app.
  useEffect(() => {
    const unsub = onAuthStateChange(async (session) => {
      if (!session) return;
      const finalName = username.trim() || session.user.email?.split('@')[0] || 'nomad';
      hydrateProfile({ username: finalName, city, id: session.user.id });
      await syncFromRemote().catch(() => undefined);
      completeOnboarding(city);
      router.replace('/(tabs)');
    });
    return unsub;
  }, [username, city, hydrateProfile, syncFromRemote, completeOnboarding, router]);

  const goAnonymous = () => {
    const finalName = username.trim() || `nomad_${Math.floor(Math.random() * 1_000)}`;
    hydrateProfile({ username: finalName, city });
    completeOnboarding(city);
    router.replace('/(tabs)');
  };

  const sendMagicLink = async () => {
    if (!email.trim()) {
      setStatusMsg('Enter your email first.');
      return;
    }
    setBusy(true);
    setStatusMsg(null);
    const res = await signInWithMagicLink(email);
    setStatusMsg(res.message);
    setBusy(false);
  };

  const doGoogle = async () => {
    setBusy(true);
    setStatusMsg(null);
    const res = await signInWithGoogle();
    setStatusMsg(res.message);
    setBusy(false);
  };

  const onContinue = () => {
    if (index < SLIDES.length) {
      setIndex(index + 1);
    } else if (authMethod === 'anonymous') {
      goAnonymous();
    } else if (authMethod === 'magic') {
      sendMagicLink();
    } else {
      doGoogle();
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }} />
          <Pressable
            onPress={() => {
              if (index < SLIDES.length) {
                setIndex(SLIDES.length);
              } else {
                goAnonymous();
              }
            }}
            hitSlop={12}
            style={styles.skipBtn}
          >
            <QCText variant="bodySm" color="primary">
              {index < SLIDES.length ? 'Skip intro' : 'Play now'}
            </QCText>
          </Pressable>
        </View>
        <QCText variant="caption" color="textMuted">
          NOMADGO
        </QCText>
        <QCText variant="bodySm" color="textDim">
          Walk the city. Complete the quests. Become legend.
        </QCText>
      </View>

      {index < SLIDES.length ? (
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: index * width, y: 0 }}
          scrollEnabled={false}
        >
          {SLIDES.map((slide, i) => (
            <View key={i} style={[styles.slide, { width }]}>
              <View style={[styles.dot, { backgroundColor: slide.accent }]} />
              <QCText variant="display" style={styles.slideTitle}>
                {slide.title}
              </QCText>
              <QCText variant="body" color="textMuted" style={{ textAlign: 'center', marginTop: spacing.md }}>
                {slide.body}
              </QCText>
            </View>
          ))}
        </ScrollView>
      ) : (
        <ScrollView style={styles.formWrap} contentContainerStyle={{ paddingBottom: spacing.xxxl }}>
          <QCText variant="h1">One more thing.</QCText>
          <QCText variant="body" color="textMuted" style={{ marginTop: spacing.xs }}>
            Pick a username + city. Sign in to sync XP across devices, or jump straight in anonymously.
          </QCText>

          <View style={{ marginTop: spacing.xl }}>
            <QCText variant="caption" color="textMuted">
              USERNAME
            </QCText>
            <TextInput
              placeholder="street_legend"
              placeholderTextColor={colors.textDim}
              autoCapitalize="none"
              value={username}
              onChangeText={setUsername}
              style={styles.input}
            />
          </View>

          <View style={{ marginTop: spacing.lg }}>
            <QCText variant="caption" color="textMuted">
              CITY
            </QCText>
            <TextInput
              placeholder="Bishkek"
              placeholderTextColor={colors.textDim}
              value={city}
              onChangeText={setCity}
              style={styles.input}
            />
          </View>

          <View style={{ marginTop: spacing.xl }}>
            <QCText variant="caption" color="textMuted">
              HOW DO YOU WANT TO SIGN IN?
            </QCText>
            <View style={styles.authRow}>
              <Pressable onPress={() => setAuthMethod('magic')} disabled={isAnonymousMode}>
                <Pill
                  label="MAGIC LINK"
                  color={authMethod === 'magic' ? colors.primary : colors.bgElevated}
                  textColor={authMethod === 'magic' ? colors.text : colors.textMuted}
                />
              </Pressable>
              <Pressable onPress={() => setAuthMethod('google')} disabled={isAnonymousMode}>
                <Pill
                  label="GOOGLE"
                  color={authMethod === 'google' ? colors.primary : colors.bgElevated}
                  textColor={authMethod === 'google' ? colors.text : colors.textMuted}
                />
              </Pressable>
              <Pressable onPress={() => setAuthMethod('anonymous')}>
                <Pill
                  label="ANONYMOUS"
                  color={authMethod === 'anonymous' ? colors.primary : colors.bgElevated}
                  textColor={authMethod === 'anonymous' ? colors.text : colors.textMuted}
                />
              </Pressable>
            </View>
            {isAnonymousMode && (
              <QCText variant="caption" color="textDim" style={{ marginTop: spacing.xs }}>
                No Supabase keys detected — only anonymous mode is available.
              </QCText>
            )}
          </View>

          {authMethod === 'magic' && (
            <View style={{ marginTop: spacing.lg }}>
              <QCText variant="caption" color="textMuted">
                EMAIL
              </QCText>
              <TextInput
                placeholder="you@example.com"
                placeholderTextColor={colors.textDim}
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                style={styles.input}
              />
            </View>
          )}

          {statusMsg && (
            <View style={{ marginTop: spacing.md }}>
              <Pill label={statusMsg.toUpperCase()} color={colors.bgElevated} textColor={colors.text} />
            </View>
          )}
        </ScrollView>
      )}

      <View style={styles.footer}>
        {index > 0 && index < SLIDES.length && (
          <Pressable onPress={() => setIndex(index - 1)} style={styles.backLink}>
            <QCText variant="bodySm" color="textMuted">
              Back
            </QCText>
          </Pressable>
        )}
        <View style={styles.pager}>
          {SLIDES.concat([{ title: 'form' } as Slide]).map((_, i) => (
            <Pressable
              key={i}
              onPress={() => setIndex(i)}
              style={[
                styles.pagerDot,
                {
                  backgroundColor: i === index ? colors.primary : colors.border,
                  width: i === index ? 24 : 8,
                },
              ]}
            />
          ))}
        </View>
        <Button
          title={
            index < SLIDES.length
              ? 'Continue'
              : authMethod === 'anonymous'
                ? 'Start playing'
                : authMethod === 'magic'
                  ? 'Send magic link'
                  : 'Continue with Google'
          }
          onPress={onContinue}
          loading={busy}
          size="lg"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: spacing.xl,
  },
  header: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    width: '100%',
    marginBottom: spacing.sm,
  },
  skipBtn: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  slide: {
    paddingVertical: spacing.xxxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideTitle: {
    textAlign: 'center',
    marginTop: spacing.xl,
  },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  formWrap: {
    flex: 1,
    paddingTop: spacing.lg,
  },
  input: {
    marginTop: spacing.xs,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    color: colors.text,
    fontSize: 16,
  },
  authRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  footer: {
    paddingBottom: spacing.xl,
  },
  backLink: {
    alignSelf: 'flex-start',
    marginBottom: spacing.sm,
    paddingVertical: spacing.xs,
  },
  pager: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    gap: spacing.xs,
  },
  pagerDot: {
    height: 8,
    borderRadius: 4,
  },
});
